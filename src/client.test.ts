import { describe, expect, it } from "bun:test";
import type { FacilityContext } from "./claims-and-preAuths/shared/types";
import type { DhaConfig } from "./config";
import { createDhaClient } from "./index";

type FetchInput = Parameters<typeof fetch>[0];

function jsonResponse(body: unknown): Response {
	return new Response(JSON.stringify(body), {
		status: 200,
		headers: {
			"Content-Type": "application/json",
		},
	});
}

function createMockFetch(responseBody: unknown) {
	const requestHeaders: Headers[] = [];

	const fetcher = (async (
		_input: FetchInput,
		init?: RequestInit,
	): Promise<Response> => {
		requestHeaders.push(new Headers(init?.headers));

		return jsonResponse(responseBody);
	}) as typeof fetch;

	return { requestHeaders, fetcher };
}

function createClient(fetcher: typeof fetch, facility: FacilityContext) {
	return createDhaClient({
		baseUrl: "https://example.test/uat-middleware",
		clientId: "client-id",
		clientSecret: "client-secret",
		facility,
		fetch: fetcher,
	});
}

const paginatedBody = {
	count: 1,
	currentPage: 1,
	endIndex: 1,
	next: null,
	pageSize: 20,
	previous: null,
	results: [],
	startIndex: 1,
	totalPages: 1,
};

describe("createDhaClient facility", () => {
	it("sends the client facility on facility-scoped eligibility calls", async () => {
		const { requestHeaders, fetcher } = createMockFetch(paginatedBody);
		const client = createClient(fetcher, {
			id: "FID-47-115307-8",
			type: "fr-code",
		});

		await client.claimsAndPreAuths.eligibility.getPatientBenefitInterventions({
			accessToken: "access-token",
			patientId: "CR2594484249725-2",
		});

		expect(requestHeaders[0]?.get("X-Facility-Id")).toBe("FID-47-115307-8");
		expect(requestHeaders[0]?.get("X-Facility-Id-Type")).toBe("fr-code");
	});

	it("sends the client facility on billing calls", async () => {
		const { requestHeaders, fetcher } = createMockFetch({
			consent_token: "MJD3MYN5R7",
			policy_number: "POL-POMSF-0098231",
			principal_cr_id: "CR2594484249725-2",
		});
		const client = createClient(fetcher, {
			id: "FID-47-115307-8",
			type: "fr-code",
		});

		await client.claimsAndPreAuths.billing.setEffectiveCoverage({
			accessToken: "access-token",
			consentToken: "MJD3MYN5R7",
			policyNumber: "POL-POMSF-0098231",
			principalCrId: "CR2594484249725-2",
		});

		expect(requestHeaders[0]?.get("X-Facility-Id")).toBe("FID-47-115307-8");
		expect(requestHeaders[0]?.get("X-Facility-Id-Type")).toBe("fr-code");
	});

	it("lets a per-call facility override the client facility", async () => {
		const { requestHeaders, fetcher } = createMockFetch(paginatedBody);
		const client = createClient(fetcher, {
			id: "FID-47-115307-8",
			type: "fr-code",
		});

		await client.claimsAndPreAuths.eligibility.getPatientBenefitInterventions({
			accessToken: "access-token",
			patientId: "CR2594484249725-2",
			facility: { id: "FID-47-108576-7", type: "fr-code" },
		});

		expect(requestHeaders[0]?.get("X-Facility-Id")).toBe("FID-47-108576-7");
	});

	it("sends the client facility on the token request", async () => {
		const { requestHeaders, fetcher } = createMockFetch({
			access_token: "access-token",
			expires_in: 3600,
			token_type: "Bearer",
		});
		const client = createClient(fetcher, {
			id: "FID-47-115307-8",
			type: "fr-code",
		});

		await client.auth.authenticate();

		expect(requestHeaders[0]?.get("X-Facility-Id")).toBe("FID-47-115307-8");
		expect(requestHeaders[0]?.get("X-Facility-Id-Type")).toBe("fr-code");
	});

	it("sends the client facility on operations that do not document it", async () => {
		const { requestHeaders, fetcher } = createMockFetch([]);
		const client = createClient(fetcher, {
			id: "FID-47-115307-8",
			type: "fr-code",
		});

		await client.claimsAndPreAuths.eligibility.getPatientUtilizationBalances({
			accessToken: "access-token",
			patientId: "CR2594484249725-2",
			interventionCode: "SHA-18-005",
		});

		expect(requestHeaders[0]?.get("X-Facility-Id")).toBe("FID-47-115307-8");
	});

	it("requires a facility with an id", () => {
		expect(() =>
			createDhaClient({
				baseUrl: "https://example.test/uat-middleware",
				clientId: "client-id",
				clientSecret: "client-secret",
			} as unknown as DhaConfig),
		).toThrow("requires a facility");
	});
});
