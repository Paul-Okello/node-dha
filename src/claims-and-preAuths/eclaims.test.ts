import { describe, expect, it } from "bun:test";
import {
	DhaApiError,
	type DhaResponseValidationError,
	EPrescriptions,
	Eclaims,
	EclaimsEmergency,
	Interventions,
	Preauths,
	createDhaClient,
} from "../index";

type FetchInput = Parameters<typeof fetch>[0];

interface RecordedRequest {
	url: string;
	method: string;
	headers: Headers;
	body: unknown;
}

function jsonResponse(body: unknown, status = 200): Response {
	if (status === 204) {
		return new Response(null, { status: 204 });
	}
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			"Content-Type": "application/json",
		},
	});
}

function createMockClient(
	handler: (request: RecordedRequest) => Response | Promise<Response>,
	onResponseIssue?: (issue: DhaResponseValidationError) => void,
) {
	const requests: RecordedRequest[] = [];

	const fetcher = (async (
		input: FetchInput,
		init?: RequestInit,
	): Promise<Response> => {
		const url = typeof input === "string" ? input : input.toString();
		const headers = new Headers(init?.headers);
		let body: unknown = init?.body;
		if (typeof init?.body === "string") {
			try {
				body = JSON.parse(init.body);
			} catch {
				body = init.body;
			}
		}

		const recorded: RecordedRequest = {
			url,
			method: init?.method ?? "GET",
			headers,
			body,
		};
		requests.push(recorded);

		return handler(recorded);
	}) as typeof fetch;

	const client = createDhaClient({
		baseUrl: "https://example.test/uat-middleware",
		clientId: "client-id",
		clientSecret: "client-secret",
		facility: { id: "FID-47-115307-8", type: "fr-code" },
		onResponseIssue,
		fetch: fetcher,
	});

	return { client, requests };
}

const sampleClaim = {
	authorization_code: "K5HLPJVDNV",
	claim_id: "101",
	invoice_number: "INV-0001",
	total_claim_amount: "1500.50",
	workflow_state: "OPEN",
	extraField: "kept",
};

describe("claimsAndPreAuths new groups", () => {
	it("exposes ePrescriptions, interventions, preauths, emergency, and eclaims on DhaClient", () => {
		const { client } = createMockClient(() => jsonResponse({}));

		expect(client.claimsAndPreAuths.ePrescriptions).toBeInstanceOf(
			EPrescriptions,
		);
		expect(client.claimsAndPreAuths.interventions).toBeInstanceOf(
			Interventions,
		);
		expect(client.claimsAndPreAuths.preauths).toBeInstanceOf(Preauths);
		expect(client.claimsAndPreAuths.emergency).toBeInstanceOf(EclaimsEmergency);
		expect(client.claimsAndPreAuths.eclaims).toBeInstanceOf(Eclaims);
	});
});

describe("claimsAndPreAuths.ePrescriptions", () => {
	it("previews, creates, dispenses, and removes doctors from prescriptions", async () => {
		const issues: DhaResponseValidationError[] = [];
		const { client, requests } = createMockClient(
			(req) => {
				if (req.method === "DELETE") return jsonResponse({});
				if (req.url.endsWith("/prescriptions/dispense")) {
					return jsonResponse({
						id: "12",
						status: "DISPENSED",
						dispenseDosages: [{ id: 1, medicationPrice: "1500" }],
						dispensingDoctors: [{ dispense: 12, id: 1 }],
					});
				}
				return jsonResponse({
					id: "5",
					code: "RX-001",
					status: "ACTIVE",
					dosage: [{ id: 1, medicationPrice: "250" }],
				});
			},
			(issue) => issues.push(issue),
		);

		const preview =
			await client.claimsAndPreAuths.ePrescriptions.previewPrescription({
				accessToken: "access-token",
				consentToken: "K5HLPJVDNV",
			});
		expect(requests[0]?.method).toBe("GET");
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/prescriptions?consent_token=K5HLPJVDNV",
		);
		expect(preview.id).toBe(5);

		const created =
			await client.claimsAndPreAuths.ePrescriptions.createPrescription({
				accessToken: "access-token",
				consentToken: "K5HLPJVDNV",
				interventionCode: "SHA-18-005",
				identificationNumber: "A00000",
				identificationType: "registration_number",
				regulationBody: "KMPDC",
				items: [
					{
						genericConceptCode: "387517004",
						doseQuantity: 1,
						doseUnit: "tablet",
						duration: 7,
						durationUnit: "day",
						frequency: 3,
						periodUnit: "day",
						needsRefill: false,
						patientInstruction: "Take after meals.",
					},
				],
			});
		expect(requests[1]?.method).toBe("POST");
		expect(requests[1]?.body).toEqual({
			consent_token: "K5HLPJVDNV",
			identification_number: "A00000",
			identification_type: "registration_number",
			intervention_code: "SHA-18-005",
			items: [
				{
					dose_quantity: 1,
					dose_unit: "tablet",
					duration: 7,
					duration_unit: "day",
					frequency: 3,
					generic_concept_code: "387517004",
					needs_refill: false,
					patient_instruction: "Take after meals.",
					period_unit: "day",
				},
			],
			regulation_body: "KMPDC",
		});
		expect(created.code).toBe("RX-001");

		const dispensed =
			await client.claimsAndPreAuths.ePrescriptions.createDispense({
				accessToken: "access-token",
				consentToken: "K5HLPJVDNV",
				interventionCode: "SHA-18-005",
				actualProducts: [
					{
						actualProductCode: "PROD-1",
						medicationPrice: 1500,
						totalQuantity: 30,
					},
				],
				doctors: [
					{
						identificationNumber: "A00000",
						identificationType: "registration_number",
					},
				],
			});
		expect(requests[2]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/prescriptions/dispense",
		);
		expect(dispensed.id).toBe(12);

		const removed =
			await client.claimsAndPreAuths.ePrescriptions.removePrescriptionDoctor({
				accessToken: "access-token",
				consentToken: "K5HLPJVDNV",
				interventionCode: "SHA-18-005",
				practitionerRegistrationNumber: "A00000",
			});
		expect(requests[3]?.method).toBe("DELETE");
		expect(requests[3]?.body).toEqual({
			consent_token: "K5HLPJVDNV",
			intervention_code: "SHA-18-005",
			practitioner_registration_number: "A00000",
		});
		expect(removed).toEqual({});
		expect(issues).toHaveLength(0);
	});
});

describe("claimsAndPreAuths.interventions", () => {
	it("adds, restores, retires, and switches claim interventions", async () => {
		const { client, requests } = createMockClient((req) => {
			if (req.url.endsWith("/claims/interventions")) {
				return jsonResponse({
					intervention_code: "SHA-18-005",
					keph_level_tarrif: "2500",
					workflow_state: "ACTIVE",
				});
			}
			return jsonResponse({
				data: { status: "success" },
				message: "Operation completed",
			});
		});

		const added =
			await client.claimsAndPreAuths.interventions.addClaimIntervention({
				accessToken: "access-token",
				consentToken: "K5HLPJVDNV",
				interventionCode: "SHA-18-005",
			});
		expect(added.keph_level_tarrif).toBe(2500);

		await client.claimsAndPreAuths.interventions.restoreClaimIntervention({
			accessToken: "access-token",
			consentToken: "K5HLPJVDNV",
			interventionCode: "SHA-18-005",
		});
		expect(requests[1]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/interventions/restore",
		);

		await client.claimsAndPreAuths.interventions.retireClaimIntervention({
			accessToken: "access-token",
			consentToken: "K5HLPJVDNV",
			interventionCode: "SHA-18-005",
		});
		expect(requests[2]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/interventions/retire",
		);

		await client.claimsAndPreAuths.interventions.switchClaimIntervention({
			accessToken: "access-token",
			consentToken: "K5HLPJVDNV",
			existingInterventionCode: "SHA-18-005",
			newInterventionCode: "SHA-19-404",
			retainBillItems: true,
			billFrom: "2026-01-01T08:00:00Z",
			billTo: "2026-01-03T08:00:00Z",
		});
		expect(requests[3]?.body).toEqual({
			consent_token: "K5HLPJVDNV",
			existing_intervention_code: "SHA-18-005",
			new_intervention_code: "SHA-19-404",
			retain_bill_items: true,
			bill_from: "2026-01-01T08:00:00Z",
			bill_to: "2026-01-03T08:00:00Z",
		});
	});
});

describe("claimsAndPreAuths.preauths", () => {
	it("fetches, creates (multipart), cancels, removes diagnosis, and removes doctor", async () => {
		const { client, requests } = createMockClient((req) => {
			if (req.method === "DELETE") return jsonResponse({ ok: true });
			return jsonResponse({
				id: "7",
				guid: "pa-guid",
				status: "DRAFT",
				submissionDateIn_EAT: "2026-12-06T12:00:00+03:00",
			});
		});

		const fetched = await client.claimsAndPreAuths.preauths.getPreauth({
			accessToken: "access-token",
			consentToken: "K5HLPJVDNV",
		});
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/preauths?consent_token=K5HLPJVDNV",
		);
		expect(fetched.id).toBe(7);

		await client.claimsAndPreAuths.preauths.createPreauth({
			accessToken: "access-token",
			consentToken: "K5HLPJVDNV",
			interventionCode: "SHA-19-404",
			serviceStart: "2026-01-01T08:00:00Z",
			serviceEnd: "2026-01-03T08:00:00Z",
			providerNotificationEmail: "claims@example.org",
			items: [{ name: "CT Scan" }],
			diagnoses: [{ code: "A09" }],
			doctors: [{ registration_number: "A00000" }],
			attachments: [
				{
					fileBlob: new Blob(["pdf"], { type: "application/pdf" }),
					fileName: "report.pdf",
				},
			],
		});
		expect(requests[1]?.headers.get("Content-Type")).toBeNull();
		expect(requests[1]?.body).toBeInstanceOf(FormData);
		const form = requests[1]?.body as FormData;
		expect(form.get("consent_token")).toBe("K5HLPJVDNV");
		expect(form.get("provider_notification_email")).toBe("claims@example.org");

		await client.claimsAndPreAuths.preauths.cancelPreauth({
			accessToken: "access-token",
			consentToken: "K5HLPJVDNV",
			interventionCode: "SHA-19-404",
		});
		expect(requests[2]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/preauths/cancel",
		);

		await client.claimsAndPreAuths.preauths.removePreauthDiagnosis({
			accessToken: "access-token",
			consentToken: "K5HLPJVDNV",
			icdCode: "A09/1",
			interventionCode: "SHA-19-404",
		});
		expect(requests[3]?.method).toBe("DELETE");
		expect(requests[3]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/preauths/diagnoses/A09%2F1",
		);
		expect(requests[3]?.body).toEqual({
			consent_token: "K5HLPJVDNV",
			icd_code: "A09/1",
			intervention_code: "SHA-19-404",
		});

		await client.claimsAndPreAuths.preauths.removePreauthDoctor({
			accessToken: "access-token",
			consentToken: "K5HLPJVDNV",
			interventionCode: "SHA-19-404",
			practitionerRegistrationNumber: "A00000",
		});
		expect(requests[4]?.method).toBe("DELETE");
		expect(requests[4]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/preauths/doctors",
		);
	});
});

describe("claimsAndPreAuths.emergency", () => {
	it("handles all five emergency claim operations including 204 and multipart protocols", async () => {
		const { client, requests } = createMockClient((req) => {
			if (req.method === "DELETE") return jsonResponse(null, 204);
			if (req.url.endsWith("/claims/doctors")) {
				return jsonResponse({ status: "success" });
			}
			if (req.url.endsWith("/claims/emergency")) {
				return jsonResponse(sampleClaim);
			}
			if (req.method === "GET") {
				return jsonResponse({
					count: 1,
					currentPage: 1,
					endIndex: 1,
					next: null,
					pageSize: 10,
					previous: null,
					results: [{ protocol_code: "EM-1" }],
					startIndex: 1,
					totalPages: 1,
				});
			}
			return jsonResponse({ id: "line-1", unit_price: "1500", quantity: "1" });
		});

		await client.claimsAndPreAuths.emergency.removeEmergencyDoctor({
			accessToken: "access-token",
			consentToken: "K5HLPJVDNV",
		});
		expect(requests[0]?.method).toBe("DELETE");
		expect(requests[0]?.body).toEqual({ consent_token: "K5HLPJVDNV" });

		const addedDoc =
			await client.claimsAndPreAuths.emergency.addEmergencyDoctor({
				accessToken: "access-token",
				consentToken: "K5HLPJVDNV",
				identificationNumber: "A00000",
				identificationType: "registration_number",
				regulationBody: "KMPDC",
			});
		expect(addedDoc.status).toBe("success");

		const claim = await client.claimsAndPreAuths.emergency.createEmergencyClaim(
			{
				accessToken: "access-token",
				interventions: ["SHA-01-001"],
				modeOfArrival: "AMBULANCE",
				broughtBy: "RELATIVE",
				referenceNumber: "REF-0001",
				identificationNumber: "A00000",
				identificationType: "registration_number",
				regulationBody: "KMPDC",
				beneficiaryCrId: "CR2594484249725-2",
				otp: "123456",
			},
		);
		expect(claim.claim_id).toBe(101);
		expect(claim.total_claim_amount).toBe(1500.5);

		const protocols =
			await client.claimsAndPreAuths.emergency.getEmergencyProtocols({
				accessToken: "access-token",
				interventionCode: "SHA-01-001",
				active: "true",
			});
		expect(requests[3]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/emergency/protocols?active=true&intervention_code=SHA-01-001",
		);
		expect(protocols.results).toHaveLength(1);

		const line = await client.claimsAndPreAuths.emergency.addEmergencyProtocol({
			accessToken: "access-token",
			consentToken: "K5HLPJVDNV",
			protocolCode: "EM-1",
			interventionCode: "SHA-01-001",
			unitPrice: "1500",
			quantity: "1",
		});
		expect(line.unit_price).toBe(1500);
		expect(line.quantity).toBe(1);
	});
});

describe("claimsAndPreAuths.eclaims", () => {
	it("creates, closes, discharges, and submits virtual claims", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse(sampleClaim),
		);

		const started = await client.claimsAndPreAuths.eclaims.createVirtualClaim({
			accessToken: "access-token",
			interventionCodes: ["SHA-12-001"],
			patientId: "CR2594484249725-2",
			serviceType: "OUTPATIENT",
			otp: "123456",
			practitioner: {
				identificationNumber: "A00000",
				identificationType: "registration_number",
				regulationBody: "KMPDC",
			},
		});
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/visit",
		);
		expect(requests[0]?.body).toEqual({
			intervention_codes: ["SHA-12-001"],
			patient_id: "CR2594484249725-2",
			service_type: "OUTPATIENT",
			otp: "123456",
			practitioner_identification_number: "A00000",
			practitioner_identification_type: "registration_number",
			practitioner_regulation_body: "KMPDC",
		});
		expect(started.authorization_code).toBe("K5HLPJVDNV");
		expect(started.extraField).toBe("kept");

		await client.claimsAndPreAuths.eclaims.closeVirtualClaim({
			accessToken: "access-token",
			consentToken: "K5HLPJVDNV",
			cancelReasonType: "WRONG_PATIENT",
			cancelReasonText: "Patient did not attend.",
		});
		expect(requests[1]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/close",
		);

		await client.claimsAndPreAuths.eclaims.dischargePatient({
			accessToken: "access-token",
			consentToken: "K5HLPJVDNV",
			otp: "123456",
			dischargeReason: "RECOVERED",
			dischargeDate: "2026-01-03T10:00:00Z",
			invoiceNumber: "INV-0001",
		});
		expect(requests[2]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/discharge",
		);

		await client.claimsAndPreAuths.eclaims.submitVirtualClaim({
			accessToken: "access-token",
			consentToken: "K5HLPJVDNV",
			invoiceNumber: "INV-0001",
			dischargeReason: "RECOVERED",
			dischargeStatus: "PARTIAL",
			otp: "123456",
		});
		expect(requests[3]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/submit",
		);
		expect(requests[3]?.body).toEqual({
			consent_token: "K5HLPJVDNV",
			invoice_number: "INV-0001",
			discharge_reason: "RECOVERED",
			discharge_status: "PARTIAL",
			otp: "123456",
		});
	});

	it("surfaces DhaApiError with parsedError on unsuccessful responses", async () => {
		const { client } = createMockClient(() =>
			jsonResponse({ error: "Forbidden", message: "Tenant required" }, 403),
		);

		try {
			await client.claimsAndPreAuths.eclaims.closeVirtualClaim({
				accessToken: "access-token",
				consentToken: "K5HLPJVDNV",
				cancelReasonType: "WRONG_PATIENT",
				cancelReasonText: "Cancelled",
			});
			expect.unreachable("Expected DhaApiError");
		} catch (error) {
			expect(error).toBeInstanceOf(DhaApiError);
			const apiError = error as DhaApiError;
			expect(apiError.status).toBe(403);
			expect(apiError.parsedError).toEqual({
				error: "Forbidden",
				message: "Tenant required",
			});
		}
	});
});
