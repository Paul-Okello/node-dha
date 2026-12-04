import { describe, expect, it } from "bun:test";
import { billingSchemas, createDhaClient } from "../../index";
import { DhaApiError, DhaResponseValidationError } from "../../core/errors";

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
		facility: { id: "FID-47-115307-8", type: "fr-code" },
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

describe("claimsAndPreAuths.billing", () => {
	it("is exposed as a namespace on DhaClient", () => {
		const { fetcher } = createMockFetch({});
		const client = createClient(fetcher);

		expect(client.claimsAndPreAuths.billing).toBeDefined();
	});

	it("serializes effective coverage as a JSON POST with facility headers", async () => {
		const responseBody = {
			consent_token: "MJD3MYN5R7",
			policy_number: "POL-POMSF-0098231",
			principal_cr_id: "CR2594484249725-2",
		};
		const { calls, fetcher } = createMockFetch(responseBody);
		const client = createClient(fetcher);

		const result = await client.claimsAndPreAuths.billing.setEffectiveCoverage({
			accessToken: "access-token",
			consentToken: "MJD3MYN5R7",
			policyNumber: "POL-POMSF-0098231",
			principalCrId: "CR2594484249725-2",
			facility: { id: "FID-47-115307-8", type: "fr-code" },
		});

		const call = callAt(calls, 0);
		const url = new URL(call.url);
		const headers = new Headers(call.init?.headers);

		expect(call.init?.method).toBe("POST");
		expect(url.pathname).toBe("/uat-middleware/api/v1/authorizations/covers");
		expect(headers.get("Authorization")).toBe("Bearer access-token");
		expect(headers.get("Content-Type")).toBe("application/json");
		expect(headers.get("X-Facility-Id")).toBe("FID-47-115307-8");
		expect(headers.get("X-Facility-Id-Type")).toBe("fr-code");
		expect(jsonRequestBody(call)).toEqual({
			consent_token: "MJD3MYN5R7",
			policy_number: "POL-POMSF-0098231",
			principal_cr_id: "CR2594484249725-2",
		});
		expect(result).toEqual(responseBody);
	});

	it("sends POMSF tariff inputs with documented wire names and parses the resolution", async () => {
		const { calls, fetcher } = createMockFetch({
			eligible_to_bill: true,
			facility_level: 4,
			fr_code: "FID-47-115307-8",
			speciality: "GP",
			unmatched_codes: ["SHA-00-000"],
			without_negotiated_rate: [],
		});
		const client = createClient(fetcher);

		const result = await client.claimsAndPreAuths.billing.resolvePomsfTariffs({
			accessToken: "access-token",
			frCode: "FID-47-115307-8",
			interventionCodes: ["SHA-19-404"],
			hcwIdentifierType: "hcw_puid",
			hcwIdentifier: "HCW-1",
			hcwRegulator: "KMPDC",
			speciality: "GP",
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("POST");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/benefits/pmf-tariffs/resolve",
		);
		expect(jsonRequestBody(call)).toEqual({
			fr_code: "FID-47-115307-8",
			hcw_identifier: "HCW-1",
			hcw_identifier_type: "hcw_puid",
			hcw_regulator: "KMPDC",
			intervention_codes: ["SHA-19-404"],
			speciality: "GP",
		});
		expect(result.eligible_to_bill).toBe(true);
		expect(result.unmatched_codes).toEqual(["SHA-00-000"]);
	});

	it("sends POMSF rate evaluation inputs with documented wire names", async () => {
		const { calls, fetcher } = createMockFetch({
			fr_code: "FID-47-115307-8",
			has_negotiated_rates: false,
			intervention_codes: ["SHA-19-404"],
			is_contracted: true,
			results: [{ tariff: 1200 }],
			speciality: "SPECIALIST",
		});
		const client = createClient(fetcher);

		const result = await client.claimsAndPreAuths.billing.evaluatePomsfRates({
			accessToken: "access-token",
			frCode: "FID-47-115307-8",
			hcwIdentifierType: "National ID",
			hcwIdentifier: "12345678",
			hcwRegulator: "COC",
			interventionCodes: ["SHA-19-404"],
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("POST");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/benefits/pomsf-rates",
		);
		expect(jsonRequestBody(call)).toEqual({
			fr_code: "FID-47-115307-8",
			hcw_identifier: "12345678",
			hcw_identifier_type: "National ID",
			hcw_regulator: "COC",
			intervention_codes: ["SHA-19-404"],
		});
		expect(result.results).toEqual([{ tariff: 1200 }]);
	});

	it("parses the detailed error body returned by POMSF rate evaluation", async () => {
		const upstreamErrorBody = {
			code: 404,
			details: ["facility registry code is unknown"],
			error: "Not Found",
			message: "No facility matches the supplied FR code",
			source: "benefits/pomsf-rates",
		};
		const { fetcher } = createMockFetch(upstreamErrorBody, 404);
		const client = createClient(fetcher);

		let caught: unknown;

		try {
			await client.claimsAndPreAuths.billing.evaluatePomsfRates({
				accessToken: "access-token",
				frCode: "FID-00-000000-0",
				interventionCodes: ["SHA-19-404"],
			});
		} catch (error) {
			caught = error;
		}

		expect(caught).toBeInstanceOf(DhaApiError);

		if (caught instanceof DhaApiError) {
			expect(caught.status).toBe(404);
			expect(caught.responseBody).toEqual(upstreamErrorBody);
			expect(caught.parsedError).toEqual(upstreamErrorBody);
		}
	});

	it("uploads attachments as multipart form data without a manual content type", async () => {
		const { calls, fetcher } = createMockFetch({
			claim: "CLM-1",
			id: "ATT-1",
			retry_count: 0,
			title: "Discharge summary",
		});
		const client = createClient(fetcher);
		const fileBlob = new Blob(["discharge summary"], {
			type: "application/pdf",
		});

		const attachment =
			await client.claimsAndPreAuths.billing.addClaimAttachment({
				accessToken: "access-token",
				consentToken: "MJD3MYN5R7",
				fileBlob,
				fileName: "discharge.pdf",
				documentType: "DISCHARGE_SUMMARY",
				interventionCode: "SHA-19-404",
			});

		const call = callAt(calls, 0);
		const headers = new Headers(call.init?.headers);
		const body = call.init?.body;

		expect(call.init?.method).toBe("POST");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/claims/attachments",
		);
		expect(headers.get("Content-Type")).toBeNull();
		expect(body).toBeInstanceOf(FormData);

		if (body instanceof FormData) {
			expect(body.get("consent_token")).toBe("MJD3MYN5R7");
			expect(body.get("document_type")).toBe("DISCHARGE_SUMMARY");
			expect(body.get("intervention_code")).toBe("SHA-19-404");

			const uploaded = body.get("file_blob");

			expect(uploaded).toBeInstanceOf(File);

			if (uploaded instanceof File) {
				expect(uploaded.name).toBe("discharge.pdf");
				expect(await uploaded.text()).toBe("discharge summary");
			}
		}

		expect(attachment.id).toBe("ATT-1");
	});

	it("removes claim attachments with a PATCH JSON body", async () => {
		const { calls, fetcher } = createMockFetch({
			data: { status: "success" },
			message: "Claim attachment removed",
		});
		const client = createClient(fetcher);

		const result = await client.claimsAndPreAuths.billing.removeClaimAttachment(
			{
				accessToken: "access-token",
				attachmentId: "ATT-1",
				consentToken: "MJD3MYN5R7",
				interventionCode: "SHA-19-404",
			},
		);

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("PATCH");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/claims/attachments",
		);
		expect(jsonRequestBody(call)).toEqual({
			attachment_id: "ATT-1",
			consent_token: "MJD3MYN5R7",
			intervention_code: "SHA-19-404",
		});
		expect(result.data).toEqual({ status: "success" });
	});

	it("attaches a practitioner to a diagnosis using all three wire fields together", async () => {
		const { calls, fetcher } = createMockFetch({
			claim_diagnosis_id: 9,
			is_inpatient: false,
		});
		const client = createClient(fetcher);

		await client.claimsAndPreAuths.billing.addClaimDiagnosis({
			accessToken: "access-token",
			consentToken: "MJD3MYN5R7",
			icdCode: "BA00",
			interventionCode: "SHA-19-404",
			practitioner: {
				identificationNumber: "A-12345",
				identificationType: "registration_number",
				regulationBody: "KMPDC",
			},
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("POST");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/claims/diagnoses",
		);
		expect(jsonRequestBody(call)).toEqual({
			consent_token: "MJD3MYN5R7",
			icd_code: "BA00",
			intervention_code: "SHA-19-404",
			practitioner_identification_number: "A-12345",
			practitioner_identification_type: "registration_number",
			practitioner_regulation_body: "KMPDC",
		});
	});

	it("omits practitioner fields from a diagnosis when no practitioner is supplied", async () => {
		const { calls, fetcher } = createMockFetch({});
		const client = createClient(fetcher);

		await client.claimsAndPreAuths.billing.addClaimDiagnosis({
			accessToken: "access-token",
			consentToken: "MJD3MYN5R7",
			icdCode: "BA00",
			interventionCode: "SHA-19-404",
		});

		expect(Object.keys(jsonRequestBody(callAt(calls, 0))).sort()).toEqual([
			"consent_token",
			"icd_code",
			"intervention_code",
		]);
	});

	it("removes diagnoses with a PATCH request", async () => {
		const { calls, fetcher } = createMockFetch({ data: { status: "success" } });
		const client = createClient(fetcher);

		await client.claimsAndPreAuths.billing.removeClaimDiagnosis({
			accessToken: "access-token",
			consentToken: "MJD3MYN5R7",
			icdCode: "BA00",
			interventionCode: "SHA-19-404",
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("PATCH");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/claims/diagnoses",
		);
		expect(jsonRequestBody(call)).toEqual({
			consent_token: "MJD3MYN5R7",
			icd_code: "BA00",
			intervention_code: "SHA-19-404",
		});
	});

	it("adds claim lines with numeric strings for unit price and quantity", async () => {
		const { calls, fetcher } = createMockFetch({
			id: "LINE-1",
			quantity: 2,
			unit_price: 150,
		});
		const client = createClient(fetcher);

		const line = await client.claimsAndPreAuths.billing.addClaimLine({
			accessToken: "access-token",
			consentToken: "MJD3MYN5R7",
			interventionCode: "SHA-19-404",
			unitPrice: "150",
			quantity: "2",
			serviceName: "Consultation",
			serviceIdentifier: "SVC-001",
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("POST");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/claims/lines",
		);
		expect(jsonRequestBody(call)).toEqual({
			consent_token: "MJD3MYN5R7",
			intervention_code: "SHA-19-404",
			unit_price: "150",
			quantity: "2",
			service_name: "Consultation",
			service_identifier: "SVC-001",
		});
		expect(line.unit_price).toBe(150);
	});

	it("edits claim lines with an integer quantity and a string unit price", async () => {
		const { calls, fetcher } = createMockFetch({ id: "LINE-1", quantity: 1 });
		const client = createClient(fetcher);

		await client.claimsAndPreAuths.billing.editClaimLine({
			accessToken: "access-token",
			consentToken: "MJD3MYN5R7",
			lineId: "LINE-1",
			quantity: 1,
			unitPrice: "120",
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("PATCH");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/claims/lines/edit",
		);
		expect(jsonRequestBody(call)).toEqual({
			consent_token: "MJD3MYN5R7",
			line_id: "LINE-1",
			quantity: 1,
			unit_price: "120",
		});
	});

	it("removes claim lines by GUID with a PATCH request", async () => {
		const { calls, fetcher } = createMockFetch({ data: { status: "success" } });
		const client = createClient(fetcher);

		await client.claimsAndPreAuths.billing.removeClaimLine({
			accessToken: "access-token",
			consentToken: "MJD3MYN5R7",
			lineGuid: "0d7e6f5a-1b2c-4d3e-8f90-a1b2c3d4e5f6",
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("PATCH");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/claims/lines",
		);
		expect(jsonRequestBody(call)).toEqual({
			consent_token: "MJD3MYN5R7",
			line_guid: "0d7e6f5a-1b2c-4d3e-8f90-a1b2c3d4e5f6",
		});
	});

	it("resubmits claim lines with a POST body containing only the consent token", async () => {
		const { calls, fetcher } = createMockFetch({
			line_id: "LINE-1",
			status: "RESUBMITTED",
		});
		const client = createClient(fetcher);

		const result = await client.claimsAndPreAuths.billing.resubmitClaimLine({
			accessToken: "access-token",
			consentToken: "MJD3MYN5R7",
		});

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("POST");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/claims/lines/resubmit",
		);
		expect(jsonRequestBody(call)).toEqual({ consent_token: "MJD3MYN5R7" });
		expect(result.status).toBe("RESUBMITTED");
	});

	it("previews provider claims with a POST body containing the consent token", async () => {
		const { calls, fetcher } = createMockFetch({
			claim_attachments_count: 1,
			patient_name: "Test Patient",
			total_claim_amount: 2500.5,
		});
		const client = createClient(fetcher);

		const preview = await client.claimsAndPreAuths.billing.previewProviderClaim(
			{
				accessToken: "access-token",
				consentToken: "MJD3MYN5R7",
			},
		);

		const call = callAt(calls, 0);

		expect(call.init?.method).toBe("POST");
		expect(new URL(call.url).pathname).toBe(
			"/uat-middleware/api/v1/claims/preview",
		);
		expect(jsonRequestBody(call)).toEqual({ consent_token: "MJD3MYN5R7" });
		expect(preview.total_claim_amount).toBe(2500.5);
	});

	it("previews payer claims by exactly one identifier query parameter", async () => {
		const { calls, fetcher } = createMockFetch({ pageSize: 20, results: [] });
		const client = createClient(fetcher);

		await client.claimsAndPreAuths.billing.previewPayerClaim({
			accessToken: "access-token",
			providerClaimNo: "IP/783/33956",
		});
		await client.claimsAndPreAuths.billing.previewPayerClaim({
			accessToken: "access-token",
			guid: "3f1c2b8e-7a9d-4c1f-9e2b-5d6a7b8c9d0e",
		});

		const byProviderClaimNo = new URL(callAt(calls, 0).url);
		const byGuid = new URL(callAt(calls, 1).url);

		expect(callAt(calls, 0).init?.method).toBe("GET");
		expect(byProviderClaimNo.pathname).toBe(
			"/uat-middleware/api/v1/claims/preview/payer",
		);
		expect(byProviderClaimNo.searchParams.get("provider_claim_no")).toBe(
			"IP/783/33956",
		);
		expect(byProviderClaimNo.searchParams.has("guid")).toBe(false);
		expect(byGuid.searchParams.get("guid")).toBe(
			"3f1c2b8e-7a9d-4c1f-9e2b-5d6a7b8c9d0e",
		);
		expect(byGuid.searchParams.has("provider_claim_no")).toBe(false);
	});

	it("rejects invalid inputs and partial practitioners at compile time", async () => {
		const { calls, fetcher } = createMockFetch({});
		const billing = createClient(fetcher).claimsAndPreAuths.billing;

		const bothIdentifiers = {
			accessToken: "access-token",
			guid: "3f1c2b8e-7a9d-4c1f-9e2b-5d6a7b8c9d0e",
			providerClaimNo: "IP/783/33956",
		};
		// @ts-expect-error exactly one of guid or providerClaimNo may be supplied
		await billing.previewPayerClaim(bothIdentifiers);

		const partialDiagnosis = {
			accessToken: "access-token",
			consentToken: "MJD3MYN5R7",
			icdCode: "BA00",
			interventionCode: "SHA-19-404",
			practitioner: { identificationNumber: "A-12345" },
		};
		// @ts-expect-error a practitioner must include all three attribution fields
		await billing.addClaimDiagnosis(partialDiagnosis);

		const unknownDocument = {
			accessToken: "access-token",
			consentToken: "MJD3MYN5R7",
			fileBlob: new Blob(["x"]),
			documentType: "NOT_A_DOCUMENT_TYPE",
			interventionCode: "SHA-19-404",
		};
		// @ts-expect-error documentType must be one of the documented values
		await billing.addClaimAttachment(unknownDocument);

		expect(calls).toHaveLength(3);
	});

	it("parses the standard error body documented for billing operations", async () => {
		const upstreamErrorBody = {
			error: "Bad Request",
			message: "token missing required tenant_id claim",
		};
		const { fetcher } = createMockFetch(upstreamErrorBody, 400);
		const client = createClient(fetcher);

		let caught: unknown;

		try {
			await client.claimsAndPreAuths.billing.previewProviderClaim({
				accessToken: "access-token",
				consentToken: "MJD3MYN5R7",
			});
		} catch (error) {
			caught = error;
		}

		expect(caught).toBeInstanceOf(DhaApiError);

		if (caught instanceof DhaApiError) {
			expect(caught.status).toBe(400);
			expect(caught.responseBody).toEqual(upstreamErrorBody);
			expect(caught.parsedError).toEqual(upstreamErrorBody);
		}
	});

	it("keeps fields DHA adds to billing responses", async () => {
		const issues: DhaResponseValidationError[] = [];
		const body = { id: "ATT-1", retry_count: 3, dha_new_field: "added by DHA" };
		const { fetcher } = createMockFetch(body);
		const client = createDhaClient({
			baseUrl: "https://example.test/uat-middleware",
			clientId: "client-id",
			clientSecret: "client-secret",
			facility: { id: "FID-47-115307-8", type: "fr-code" },
			fetch: fetcher,
			onResponseIssue: (issue) => issues.push(issue),
		});

		const result = await client.claimsAndPreAuths.billing.addClaimAttachment({
			accessToken: "access-token",
			consentToken: "MJD3MYN5R7",
			fileBlob: new Blob(["x"]),
			documentType: "CLAIM_FORM",
			interventionCode: "SHA-19-404",
		});

		expect(result as unknown).toEqual(body);
		expect(issues).toHaveLength(0);
	});

	it("returns successful billing responses whose fields do not match the schema and reports them", async () => {
		const issues: DhaResponseValidationError[] = [];
		const invalidSuccessBody = { id: "ATT-1", retry_count: "three" };
		const { fetcher } = createMockFetch(invalidSuccessBody);
		const client = createDhaClient({
			baseUrl: "https://example.test/uat-middleware",
			clientId: "client-id",
			clientSecret: "client-secret",
			facility: { id: "FID-47-115307-8", type: "fr-code" },
			fetch: fetcher,
			onResponseIssue: (issue) => issues.push(issue),
		});

		const result = await client.claimsAndPreAuths.billing.addClaimAttachment({
			accessToken: "access-token",
			consentToken: "MJD3MYN5R7",
			fileBlob: new Blob(["x"]),
			documentType: "CLAIM_FORM",
			interventionCode: "SHA-19-404",
		});

		expect(result as unknown).toEqual(invalidSuccessBody);
		expect(issues).toHaveLength(1);
		expect(issues[0]).toBeInstanceOf(DhaResponseValidationError);
	});

	it("exposes exact per-endpoint error contracts and descriptions", () => {
		expect(billingSchemas.resolvePomsfTariffsErrorStatuses).toEqual([
			400, 401, 500, 501,
		]);
		expect(billingSchemas.resolvePomsfTariffsErrorDescriptions[501]).toBe(
			"Not Implemented",
		);
		expect(billingSchemas.evaluatePomsfRatesErrorDescriptions[404]).toBe(
			"Not Found",
		);
		expect(billingSchemas.setEffectiveCoverageErrorDescriptions[403]).toBe(
			"Forbidden - Tenant context required",
		);
		expect(billingSchemas.addClaimLineErrorDescriptions[400]).toBe(
			"Bad Request - Missing required fields or invalid request",
		);
		expect(billingSchemas.previewPayerClaimErrorStatuses).toEqual([
			400, 403, 500,
		]);

		const detailedBody = {
			code: 501,
			details: ["POMSF_RATES_SOURCE is not set"],
			error: "Not Implemented",
			message: "The terminology resolver is disabled",
			source: "benefits/pmf-tariffs/resolve",
		};
		const standardBody = {
			error: "Forbidden",
			message: "Tenant context required",
		};

		expect(
			billingSchemas.resolvePomsfTariffsErrorSchema.parse(detailedBody),
		).toEqual(detailedBody);
		expect(
			billingSchemas.setEffectiveCoverageErrorSchema.parse(standardBody),
		).toEqual(standardBody);
	});
});
