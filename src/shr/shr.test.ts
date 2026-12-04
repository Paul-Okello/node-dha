import { describe, expect, it } from "bun:test";
import { createDhaClient, shrSchemas } from "../index";
import { DhaApiError, DhaResponseValidationError } from "../core/errors";

type FetchInput = Parameters<typeof fetch>[0];

interface FetchCall {
	url: string;
	init?: RequestInit;
}

function requestUrl(input: FetchInput): string {
	if (typeof input === "string") {
		return input;
	}

	if (input instanceof URL) {
		return input.toString();
	}

	return input.url;
}

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			"Content-Type": "application/json",
		},
	});
}

function createMockFetch(responseBody: unknown, status = 200) {
	const calls: FetchCall[] = [];

	const fetcher = (async (
		input: FetchInput,
		init?: RequestInit,
	): Promise<Response> => {
		calls.push({
			url: requestUrl(input),
			init,
		});

		return jsonResponse(responseBody, status);
	}) as typeof fetch;

	return { calls, fetcher };
}

function createClient(fetcher: typeof fetch) {
	return createDhaClient({
		baseUrl: "https://example.test/uat-middleware",
		clientId: "client-id",
		clientSecret: "client-secret",
		facility: { id: "FID-47-115477-9", type: "fr-code" },
		fetch: fetcher,
	});
}

function callAt(calls: FetchCall[], index: number): FetchCall {
	const call = calls[index];

	if (!call) {
		throw new Error(
			`Expected the mock fetch to have a call at index ${index}.`,
		);
	}

	return call;
}

function jsonRequestBody(call: FetchCall): Record<string, unknown> {
	if (typeof call.init?.body !== "string") {
		throw new Error("Expected a JSON request body.");
	}

	return JSON.parse(call.init.body) as Record<string, unknown>;
}

const shrErrorBody = {
	error: "Bad Request",
	message: "consent_id path parameter is required",
	trace_id: "4bf92f3577b34da6a3ce929d0e0e4736",
};

describe("sharedHealthRecord", () => {
	it("exposes consent and records groups on the shr namespace", () => {
		const { fetcher } = createMockFetch({});
		const client = createClient(fetcher);

		expect(client.shr.consent).toBeDefined();
		expect(client.shr.records).toBeDefined();
	});

	it("requests a standard consent with documented wire names", async () => {
		const { calls, fetcher } = createMockFetch({
			consent_id: "VCR-20260717-0701E017",
			consent_status: "Pending",
			message: "Consent request created and dispatched via OTP.",
			otp_record: "5ub40ghd1l",
			status: "success",
			visit_type: "OP",
		});
		const client = createClient(fetcher);

		const consent = await client.shr.consent.requestConsent({
			accessToken: "access-token",
			crId: "CR08244412xxx-5",
			facilityId: "FID-47-115477-9",
			visitType: "OP",
			practitionerId: "PUID-0000443-3",
			requestedBy: "Dr. Job",
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("POST");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/shr/consents",
		);
		expect(new Headers(call.init?.headers).get("Authorization")).toBe(
			"Bearer access-token",
		);
		expect(jsonRequestBody(call)).toEqual({
			cr_id: "CR08244412xxx-5",
			facility_id: "FID-47-115477-9",
			visit_type: "OP",
			practitioner_id: "PUID-0000443-3",
			requested_by: "Dr. Job",
		});
		expect(consent.otp_record).toBe("5ub40ghd1l");
	});

	it("sends an emergency consent with its incapacity reason and parses the immediate approval", async () => {
		const { calls, fetcher } = createMockFetch({
			consent_status: "Approved",
			consent_token: "emergency-token",
			emergency: true,
			visit_id: "visit-emergency",
			visit_type: "IP",
		});
		const client = createClient(fetcher);

		const consent = await client.shr.consent.requestConsent({
			accessToken: "access-token",
			crId: "CR08244412xxx-5",
			facilityId: "FID-47-115477-9",
			visitType: "IP",
			practitionerId: "PUID-0000443-3",
			requestedBy: "Dr. Job",
			emergency: 1,
			incapacityReason: "Unconscious",
		});

		expect(jsonRequestBody(callAt(calls, 0))).toEqual({
			cr_id: "CR08244412xxx-5",
			facility_id: "FID-47-115477-9",
			visit_type: "IP",
			practitioner_id: "PUID-0000443-3",
			requested_by: "Dr. Job",
			emergency: 1,
			incapacity_reason: "Unconscious",
		});
		expect(consent.consent_token).toBe("emergency-token");
		expect(consent.emergency).toBe(true);
	});

	it("routes a dependant consent to the representative with its relationship", async () => {
		const { calls, fetcher } = createMockFetch({ consent_id: "VCR-MINOR-1" });
		const client = createClient(fetcher);

		await client.shr.consent.requestConsent({
			accessToken: "access-token",
			crId: "CR-MINOR-1",
			facilityId: "FID-47-115477-9",
			visitType: "OP",
			practitionerId: "PUID-0000443-3",
			requestedBy: "Dr. Job",
			representativeCrId: "CR-PARENT-1",
			representativeRelationship: "Principal",
		});

		expect(jsonRequestBody(callAt(calls, 0))).toEqual({
			cr_id: "CR-MINOR-1",
			facility_id: "FID-47-115477-9",
			visit_type: "OP",
			practitioner_id: "PUID-0000443-3",
			requested_by: "Dr. Job",
			representative_cr_id: "CR-PARENT-1",
			representative_relationship: "Principal",
		});
	});

	it("sends an incapacitated patient's consent with patient_capable 0 and the incapacity reason", async () => {
		const { calls, fetcher } = createMockFetch({ consent_id: "VCR-ADULT-1" });
		const client = createClient(fetcher);

		await client.shr.consent.requestConsent({
			accessToken: "access-token",
			crId: "CR-ADULT-1",
			facilityId: "FID-47-115477-9",
			visitType: "IP",
			practitionerId: "PUID-0000443-3",
			requestedBy: "Dr. Job",
			patientCapable: 0,
			representativeCrId: "CR-PROXY-1",
			representativeRelationship: "Healthcare Proxy",
			incapacityReason: "Stroke",
		});

		const body = jsonRequestBody(callAt(calls, 0));

		expect(body.patient_capable).toBe(0);
		expect(body.representative_relationship).toBe("Healthcare Proxy");
		expect(body.incapacity_reason).toBe("Stroke");
	});

	it("verifies consent with the OTP and sends only the approval fields", async () => {
		const { calls, fetcher } = createMockFetch({
			consent_status: "Approved",
			consent_token: "approved-token",
			status: "success",
			visit_id: "visit-approved",
		});
		const client = createClient(fetcher);

		const verified = await client.shr.consent.verifyConsent({
			accessToken: "access-token",
			consentId: "VCR-20260717-0701E017",
			otp: "44012",
			otpRecord: "5ub40ghd1l",
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("POST");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/shr/consents/VCR-20260717-0701E017/verify",
		);
		expect(jsonRequestBody(call)).toEqual({
			otp: "44012",
			otp_record: "5ub40ghd1l",
		});
		expect(verified.consent_token).toBe("approved-token");
		expect(verified.visit_id).toBe("visit-approved");
	});

	it("records a refusal with the rejection reason and no OTP fields", async () => {
		const { calls, fetcher } = createMockFetch({
			consent_id: "VCR-20260717-0701E017",
			consent_status: "Rejected",
		});
		const client = createClient(fetcher);

		await client.shr.consent.verifyConsent({
			accessToken: "access-token",
			consentId: "VCR-20260717-0701E017",
			consentDecision: "Reject",
			rejectionReason: "Patient declined to share",
		});

		expect(jsonRequestBody(callAt(calls, 0))).toEqual({
			consent_decision: "Reject",
			rejection_reason: "Patient declined to share",
		});
	});

	it("encodes consent identifiers in the status path and polls with a GET", async () => {
		const { calls, fetcher } = createMockFetch({
			consent_id: "VCR/20260717 01",
			consent_status: "Pending",
		});
		const client = createClient(fetcher);

		const status = await client.shr.consent.getConsentStatus({
			accessToken: "access-token",
			consentId: "VCR/20260717 01",
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("GET");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/shr/consents/VCR%2F20260717%2001/status",
		);
		expect(call.init?.body).toBeUndefined();
		expect(status.consent_status).toBe("Pending");
	});

	it("resends the consent OTP without a request body", async () => {
		const { calls, fetcher } = createMockFetch({
			consent_id: "VCR-1",
			otp_record: "new-otp-record",
			visit_type: "OP",
		});
		const client = createClient(fetcher);

		const resent = await client.shr.consent.resendConsentOtp({
			accessToken: "access-token",
			consentId: "VCR-1",
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("POST");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/shr/consents/VCR-1/resend-otp",
		);
		expect(call.init?.body).toBeUndefined();
		expect(resent.otp_record).toBe("new-otp-record");
	});

	it("refreshes the visit consent token with a POST and no request body", async () => {
		const { calls, fetcher } = createMockFetch({
			consent_token: "refreshed-token",
			message: "Consent token refreshed successfully",
			status: "success",
		});
		const client = createClient(fetcher);

		const refreshed = await client.shr.consent.refreshVisitConsent({
			accessToken: "access-token",
			visitId: "visit-1",
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("POST");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/shr/visits/visit-1/refresh",
		);
		expect(call.init?.body).toBeUndefined();
		expect(refreshed.consent_token).toBe("refreshed-token");
	});

	it("closes a visit normally without a request body", async () => {
		const { calls, fetcher } = createMockFetch({
			consent_id: "VCR-1",
			otp_record: "closure-otp-record",
			status: "success",
			visit_id: "visit-1",
		});
		const client = createClient(fetcher);

		const closure = await client.shr.consent.closeVisit({
			accessToken: "access-token",
			visitId: "visit-1",
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("POST");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/shr/visits/visit-1/close",
		);
		expect(call.init?.body).toBeUndefined();
		expect(closure.otp_record).toBe("closure-otp-record");
	});

	it("closes an incapable patient's visit with the incapacity reason", async () => {
		const { calls, fetcher } = createMockFetch({
			end_date: "2026-07-17",
			status: "success",
			visit_id: "visit-1",
		});
		const client = createClient(fetcher);

		const closure = await client.shr.consent.closeVisit({
			accessToken: "access-token",
			visitId: "visit-1",
			patientIncapable: 1,
			incapacityReason: "Unconscious",
		});

		expect(jsonRequestBody(callAt(calls, 0))).toEqual({
			patient_incapable: 1,
			incapacity_reason: "Unconscious",
		});
		expect(closure.end_date).toBe("2026-07-17");
	});

	it("lists open visits with query parameters and accepts an empty visits array", async () => {
		const { calls, fetcher } = createMockFetch({
			message: "Visit(s) fetched successfully.",
			status: "success",
			visits: [],
		});
		const client = createClient(fetcher);

		const open = await client.shr.consent.listOpenVisits({
			accessToken: "access-token",
			patientId: "CR08244412xxx-5",
			facilityId: "FID-47-115477-9",
		});

		const call = callAt(calls, 0);
		const url = new URL(call.url);

		expect(call.init?.method).toBe("GET");
		expect(url.pathname).toBe("/uat-middleware/api/v1/shr/open-visits");
		expect(url.searchParams.get("patient_id")).toBe("CR08244412xxx-5");
		expect(url.searchParams.get("facility_id")).toBe("FID-47-115477-9");
		expect(open.visits).toEqual([]);
	});

	it("surfaces the documented 404 for open visits with the trace id", async () => {
		const notFoundBody = {
			error: "Not Found",
			message: "No open visits for this patient at this facility",
			trace_id: "9a1c2e3f4b5d6e7f8a9b0c1d2e3f4a5b",
		};
		const { fetcher } = createMockFetch(notFoundBody, 404);
		const client = createClient(fetcher);

		let caught: unknown;

		try {
			await client.shr.consent.listOpenVisits({
				accessToken: "access-token",
				patientId: "CR08244412xxx-5",
				facilityId: "FID-47-115477-9",
			});
		} catch (error) {
			caught = error;
		}

		expect(caught).toBeInstanceOf(DhaApiError);

		if (caught instanceof DhaApiError) {
			expect(caught.status).toBe(404);
			expect(caught.parsedError).toEqual(notFoundBody);
		}
	});

	it("submits a FHIR bundle with the consent token and callback header", async () => {
		const { calls, fetcher } = createMockFetch({
			mediator_id: "07c06203-d3a0-4126-a4a1-4f24c97158de",
			message: "Bundle received and queued for processing.",
			status: "success",
		});
		const client = createClient(fetcher);
		const bundle = {
			resourceType: "Bundle" as const,
			id: "07c06203-d3a0-4126-a4a1-4f24c97158de",
			type: "collection" as const,
			entry: [
				{
					resourceType: "Encounter" as const,
					id: "ENC-2026-06-26-001",
					status: "finished",
					period: { start: "2026-03-25T10:00:00Z" },
				},
			],
		};

		const accepted = await client.shr.records.submitBundle({
			accessToken: "access-token",
			consentToken: "consent-token",
			callbackUrl: "https://example.test/callbacks/shr",
			bundle,
		});

		const call = callAt(calls, 0);
		const headers = new Headers(call.init?.headers);

		expect(call.init?.method).toBe("POST");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/shr/bundles",
		);
		expect(headers.get("X-Consent-Token")).toBe("consent-token");
		expect(headers.get("X-HIE-Callback")).toBe(
			"https://example.test/callbacks/shr",
		);
		expect(jsonRequestBody(call)).toEqual(bundle);
		expect(accepted.mediator_id).toBe("07c06203-d3a0-4126-a4a1-4f24c97158de");
	});

	it("omits the callback header when no callback URL is supplied", async () => {
		const { calls, fetcher } = createMockFetch({ status: "success" });
		const client = createClient(fetcher);

		await client.shr.records.submitBundle({
			accessToken: "access-token",
			consentToken: "consent-token",
			bundle: {
				resourceType: "Bundle",
				id: "07c06203-d3a0-4126-a4a1-4f24c97158de",
				type: "collection",
				entry: [],
			},
		});

		const headers = new Headers(callAt(calls, 0).init?.headers);

		expect(headers.get("X-Consent-Token")).toBe("consent-token");
		expect(headers.has("X-HIE-Callback")).toBe(false);
	});

	it("reads patient records with comma-separated resources and the FHIR media type by default", async () => {
		const { calls, fetcher } = createMockFetch({
			Observation: [{ id: "obs-1", resourceType: "Observation" }],
		});
		const client = createClient(fetcher);

		const records = await client.shr.records.getPatientRecords({
			accessToken: "access-token",
			consentToken: "consent-token",
			crId: "CR71830534XXXX-2",
			practitionerId: "PUID-0000443-3",
			resources: ["Observation", "Condition"],
			pageToken: "page-2",
		});

		const call = callAt(calls, 0);
		const url = new URL(call.url);
		const headers = new Headers(call.init?.headers);

		expect(call.init?.method).toBe("GET");
		expect(url.pathname).toBe("/uat-middleware/api/v1/shr/patient-records");
		expect(url.searchParams.get("cr_id")).toBe("CR71830534XXXX-2");
		expect(url.searchParams.get("practitioner_id")).toBe("PUID-0000443-3");
		expect(url.searchParams.get("resources")).toBe("Observation,Condition");
		expect(url.searchParams.get("page_token")).toBe("page-2");
		expect(headers.get("X-Consent-Token")).toBe("consent-token");
		expect(headers.get("Accept")).toBe("application/fhir+json");
		expect(records.Observation).toBeDefined();
	});

	it("honours an explicit plain JSON accept header for patient records", async () => {
		const { calls, fetcher } = createMockFetch({});
		const client = createClient(fetcher);

		await client.shr.records.getPatientRecords({
			accessToken: "access-token",
			consentToken: "consent-token",
			crId: "CR71830534XXXX-2",
			practitionerId: "PUID-0000443-3",
			resources: ["Condition"],
			accept: "application/json",
		});

		expect(new Headers(callAt(calls, 0).init?.headers).get("Accept")).toBe(
			"application/json",
		);
	});

	it("queries observations with the subject, page token, consent token, and PUID", async () => {
		const { calls, fetcher } = createMockFetch({
			entry: [
				{
					resource: {
						id: "obs-12345",
						meta: { versionId: "1" },
						resourceType: "Observation",
						status: "final",
					},
					search: { mode: "match" },
				},
			],
			link: [
				{
					relation: "next",
					url: "https://shr.sha.go.ke?page_token=Bnm8Qm7w4Sngv-4W_GpOfrNn",
				},
			],
			resourceType: "Bundle",
			total: 15,
			type: "searchset",
		});
		const client = createClient(fetcher);

		const bundle = await client.shr.records.queryObservations({
			accessToken: "access-token",
			consentToken: "consent-token",
			puid: "PUID-0000443-3",
			subject: "CR71830534XXXX-2",
			pageToken: "page-2",
		});

		const call = callAt(calls, 0);
		const url = new URL(call.url);
		const headers = new Headers(call.init?.headers);

		expect(url.pathname).toBe("/uat-middleware/api/v1/shr/Observation");
		expect(url.searchParams.get("subject")).toBe("CR71830534XXXX-2");
		expect(url.searchParams.get("page_token")).toBe("page-2");
		expect(headers.get("X-Consent-Token")).toBe("consent-token");
		expect(headers.get("X-PUID")).toBe("PUID-0000443-3");
		expect(bundle.total).toBe(15);
		expect(bundle.entry?.[0]?.resource?.id).toBe("obs-12345");
		expect(bundle.entry?.[0]?.resource?.meta).toEqual({ versionId: "1" });
	});

	it("queries referrals with performer, requester, status, and count parameters", async () => {
		const { calls, fetcher } = createMockFetch({
			resourceType: "Bundle",
			total: 0,
			type: "searchset",
		});
		const client = createClient(fetcher);

		await client.shr.records.queryServiceRequests({
			accessToken: "access-token",
			consentToken: "consent-token",
			performerOrganization: "FID-17-116073-1",
			requesterOrganization: "FID-17-107960-0",
			status: "active",
			count: 10,
		});

		const url = new URL(callAt(calls, 0).url);

		expect(url.pathname).toBe("/uat-middleware/api/v1/shr/ServiceRequest");
		expect(url.searchParams.get("performer:Organization")).toBe(
			"FID-17-116073-1",
		);
		expect(url.searchParams.get("requester:Organization")).toBe(
			"FID-17-107960-0",
		);
		expect(url.searchParams.get("status")).toBe("active");
		expect(url.searchParams.get("count")).toBe("10");
		expect(url.searchParams.has("performer:Practitioner")).toBe(false);
	});

	it("looks up resource labels by resource name or by code", async () => {
		const { calls, fetcher } = createMockFetch({
			status: "success",
			status_code: 200,
		});
		const client = createClient(fetcher);

		await client.shr.records.getResourceLabels({
			accessToken: "access-token",
			consentToken: "consent-token",
			resourceName: "Condition",
		});
		await client.shr.records.getResourceLabels({
			accessToken: "access-token",
			consentToken: "consent-token",
			code: "HIV",
		});

		const byName = new URL(callAt(calls, 0).url);
		const byCode = new URL(callAt(calls, 1).url);

		expect(byName.pathname).toBe("/uat-middleware/api/v1/shr/resource-labels");
		expect(byName.searchParams.get("resource_name")).toBe("Condition");
		expect(byName.searchParams.has("code")).toBe(false);
		expect(byCode.searchParams.get("code")).toBe("HIV");
		expect(byCode.searchParams.has("resource_name")).toBe(false);
	});

	it("returns the security label catalogue with typed labels and pagination", async () => {
		const { calls, fetcher } = createMockFetch({
			data: [
				{
					description:
						"Substance use disorder conditions, medications, related observations",
					display: "Substance Use Disorder",
					label: "SUD",
					sensitivity_level: "Restricted",
					system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
				},
			],
			message: "Security labels fetched successfully",
			pagination: {
				current_page: 1,
				per_page: 20,
				total_count: 11,
				total_pages: 1,
			},
			status: "success",
			status_code: 200,
		});
		const client = createClient(fetcher);

		const catalogue = await client.shr.records.getSecurityLabels({
			accessToken: "access-token",
			consentToken: "consent-token",
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("GET");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/shr/security-labels",
		);
		expect(new Headers(call.init?.headers).get("X-Consent-Token")).toBe(
			"consent-token",
		);
		expect(catalogue.data?.[0]?.label).toBe("SUD");
		expect(catalogue.pagination?.total_count).toBe(11);
	});

	it("parses the shared SHR error body, including trace_id", async () => {
		const { fetcher } = createMockFetch(shrErrorBody, 400);
		const client = createClient(fetcher);

		let caught: unknown;

		try {
			await client.shr.records.submitBundle({
				accessToken: "access-token",
				consentToken: "consent-token",
				bundle: {
					resourceType: "Bundle",
					id: "07c06203-d3a0-4126-a4a1-4f24c97158de",
					type: "collection",
					entry: [],
				},
			});
		} catch (error) {
			caught = error;
		}

		expect(caught).toBeInstanceOf(DhaApiError);

		if (caught instanceof DhaApiError) {
			expect(caught.status).toBe(400);
			expect(caught.responseBody).toEqual(shrErrorBody);
			expect(caught.parsedError).toEqual(shrErrorBody);
		}
	});

	it("keeps fields DHA adds to SHR responses", async () => {
		const issues: DhaResponseValidationError[] = [];
		const body = {
			consent_id: "VCR-1",
			visit_type: "OP",
			dha_new_field: "added by DHA",
		};
		const { fetcher } = createMockFetch(body);
		const client = createDhaClient({
			baseUrl: "https://example.test/uat-middleware",
			clientId: "client-id",
			clientSecret: "client-secret",
			facility: { id: "FID-47-115477-9", type: "fr-code" },
			fetch: fetcher,
			onResponseIssue: (issue) => issues.push(issue),
		});

		const result = await client.shr.consent.requestConsent({
			accessToken: "access-token",
			crId: "CR08244412xxx-5",
			facilityId: "FID-47-115477-9",
			visitType: "OP",
			practitionerId: "PUID-0000443-3",
			requestedBy: "Dr. Job",
		});

		expect(result as unknown).toEqual(body);
		expect(issues).toHaveLength(0);
	});

	it("returns successful responses whose enumerations are invalid and reports them", async () => {
		const issues: DhaResponseValidationError[] = [];
		const invalidSuccessBody = { consent_id: "VCR-1", visit_type: "ER" };
		const { fetcher } = createMockFetch(invalidSuccessBody);
		const client = createDhaClient({
			baseUrl: "https://example.test/uat-middleware",
			clientId: "client-id",
			clientSecret: "client-secret",
			facility: { id: "FID-47-115477-9", type: "fr-code" },
			fetch: fetcher,
			onResponseIssue: (issue) => issues.push(issue),
		});

		const result = await client.shr.consent.requestConsent({
			accessToken: "access-token",
			crId: "CR08244412xxx-5",
			facilityId: "FID-47-115477-9",
			visitType: "OP",
			practitionerId: "PUID-0000443-3",
			requestedBy: "Dr. Job",
		});

		expect(result as unknown).toEqual(invalidSuccessBody);
		expect(issues).toHaveLength(1);
		expect(issues[0]).toBeInstanceOf(DhaResponseValidationError);
	});

	it("rejects incomplete consent routes, decisions, closures, and lookups at compile time", async () => {
		const { calls, fetcher } = createMockFetch({});
		const shr = createClient(fetcher).shr;
		const base = {
			accessToken: "access-token",
			crId: "CR08244412xxx-5",
			facilityId: "FID-47-115477-9",
			visitType: "OP",
			practitionerId: "PUID-0000443-3",
			requestedBy: "Dr. Job",
		} as const;

		const emergencyWithoutReason = { ...base, emergency: 1 } as const;
		// @ts-expect-error an emergency consent requires incapacityReason
		await shr.consent.requestConsent(emergencyWithoutReason);

		const representedWithoutRelationship = {
			...base,
			representativeCrId: "CR-PARENT-1",
		} as const;
		// @ts-expect-error a representative requires a relationship
		await shr.consent.requestConsent(representedWithoutRelationship);

		const incapacitatedWithoutRepresentative = {
			...base,
			patientCapable: 0,
		} as const;
		// @ts-expect-error an incapacitated patient requires a representative
		await shr.consent.requestConsent(incapacitatedWithoutRepresentative);

		const refusalWithoutReason = {
			accessToken: "access-token",
			consentId: "VCR-1",
			consentDecision: "Reject",
		} as const;
		// @ts-expect-error a refusal requires a rejection reason
		await shr.consent.verifyConsent(refusalWithoutReason);

		const incapableClosureWithoutReason = {
			accessToken: "access-token",
			visitId: "visit-1",
			patientIncapable: 1,
		} as const;
		// @ts-expect-error an incapable closure requires an incapacity reason
		await shr.consent.closeVisit(incapableClosureWithoutReason);

		const labelsWithoutFilter = {
			accessToken: "access-token",
			consentToken: "consent-token",
		};
		// @ts-expect-error resource labels need a resource name or a code
		await shr.records.getResourceLabels(labelsWithoutFilter);

		const noResourceTypes = {
			accessToken: "access-token",
			consentToken: "consent-token",
			crId: "CR71830534XXXX-2",
			practitionerId: "PUID-0000443-3",
			resources: [] as const,
		};
		// @ts-expect-error at least one resource type is required
		await shr.records.getPatientRecords(noResourceTypes);

		expect(calls).toHaveLength(7);
	});

	it("exposes exact per-operation error contracts and descriptions", () => {
		expect(shrSchemas.getSecurityLabelsErrorStatuses).toEqual([401, 403, 500]);
		expect(shrSchemas.listOpenVisitsErrorStatuses).toEqual([
			400, 401, 403, 404, 500,
		]);
		expect(shrSchemas.requestConsentErrorDescriptions[409]).toBe(
			"Conflict - the patient already has an open visit at this facility. Close it, or keep using it and refresh its consent token, before starting a new one.",
		);
		expect(shrSchemas.getResourceLabelsErrorDescriptions[400]).toBe(
			"Bad request - neither `resource_name` nor `code` was provided.",
		);

		const forbiddenBody = {
			error: "Forbidden",
			message: "Tenant context required",
			trace_id: "abc123",
		};

		expect(
			shrSchemas.getSecurityLabelsErrorSchema.parse(forbiddenBody),
		).toEqual(forbiddenBody);
	});
});
