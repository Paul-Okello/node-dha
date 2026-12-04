import { describe, expect, it } from "bun:test";
import { createDhaClient } from "../../index";
import { DhaApiError, DhaResponseValidationError } from "../../core/errors";
import {
	facilityBedOccupancyErrorDescriptions,
	facilityBedOccupancyErrorSchema,
} from "../../schemas/claims-and-preAuths/eligibility/bed-occupancy";
import {
	patientBenefitsCoverageErrorDescriptions,
	patientBenefitsCoverageErrorSchema,
} from "../../schemas/claims-and-preAuths/eligibility/benefits";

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

function firstCall(calls: FetchCall[]): FetchCall {
	const [call] = calls;

	if (!call) {
		throw new Error("Expected the mock fetch to be called.");
	}

	return call;
}

describe("claimsAndPreAuths.eligibility", () => {
	it("is exposed as a namespace on DhaClient", () => {
		const { fetcher } = createMockFetch({});
		const client = createClient(fetcher);

		expect(client.claimsAndPreAuths).toBeDefined();
		expect(client.claimsAndPreAuths.eligibility).toBeDefined();
	});

	it("serializes every documented intervention query parameter and facility header", async () => {
		const responseBody = {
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
		const { calls, fetcher } = createMockFetch(responseBody);
		const client = createClient(fetcher);

		await client.claimsAndPreAuths.eligibility.getPatientBenefitInterventions({
			accessToken: "access-token",
			patientId: "CR2594484249725-2",
			subBenefitCode: "SHA-19-SC-13",
			parentIntervention: "SHA-19",
			page: "1",
			pageSize: "20",
			subInterventions: "true",
			excludeCapitation: "true",
			accessPoint: "OP",
			search: "consultation",
			code: "SHA-19-404",
			facility: {
				id: "FID-47-115307-8",
				type: "fr-code",
			},
		});

		const call = firstCall(calls);
		const url = new URL(call.url);
		const headers = new Headers(call.init?.headers);

		expect(url.pathname).toBe(
			"/uat-middleware/api/v1/patients/benefits/interventions",
		);
		expect(url.searchParams.get("patient_id")).toBe("CR2594484249725-2");
		expect(url.searchParams.get("sub_benefit_code")).toBe("SHA-19-SC-13");
		expect(url.searchParams.get("parent_intervention")).toBe("SHA-19");
		expect(url.searchParams.get("page")).toBe("1");
		expect(url.searchParams.get("page_size")).toBe("20");
		expect(url.searchParams.get("sub_interventions")).toBe("true");
		expect(url.searchParams.get("exclude_capitation")).toBe("true");
		expect(url.searchParams.get("access_point")).toBe("OP");
		expect(url.searchParams.get("search")).toBe("consultation");
		expect(url.searchParams.get("code")).toBe("SHA-19-404");
		expect(headers.get("Authorization")).toBe("Bearer access-token");
		expect(headers.get("X-Facility-Id")).toBe("FID-47-115307-8");
		expect(headers.get("X-Facility-Id-Type")).toBe("fr-code");
		expect(call.init?.method).toBe("GET");
	});

	it("serializes the SHA eligibility identification contract", async () => {
		const responseBody = {
			requestIdNumber: "CR2594484249725-2",
			requestIdType: 1,
			schemes: [],
		};
		const { calls, fetcher } = createMockFetch(responseBody);
		const client = createClient(fetcher);

		await client.claimsAndPreAuths.eligibility.checkPatientShaEligibility({
			accessToken: "access-token",
			identificationNumber: "CR2594484249725-2",
			identificationType: "ClientRegistry ID",
			facility: {
				id: "FID-47-115307-8",
				type: "fr-code",
			},
		});

		const call = firstCall(calls);
		const url = new URL(call.url);
		const headers = new Headers(call.init?.headers);

		expect(url.pathname).toBe("/uat-middleware/api/v1/patients/eligibility");
		expect(url.searchParams.get("identification_number")).toBe(
			"CR2594484249725-2",
		);
		expect(url.searchParams.get("identification_type")).toBe(
			"ClientRegistry ID",
		);
		expect(headers.get("X-Facility-Id")).toBe("FID-47-115307-8");
		expect(headers.get("X-Facility-Id-Type")).toBe("fr-code");
	});

	it("uses the utilization endpoint's top-level array response contract", async () => {
		const responseBody = [
			{
				code: "SHA-18-005",
				crId: "CR2594484249725-2",
				individualMaxLimit: 4,
				individualUtilisedLimit: 1,
			},
		];
		const { calls, fetcher } = createMockFetch(responseBody);
		const client = createClient(fetcher);

		const result =
			await client.claimsAndPreAuths.eligibility.getPatientUtilizationBalances({
				accessToken: "access-token",
				patientId: "CR2594484249725-2",
				interventionCode: "SHA-18-005",
			});

		const call = firstCall(calls);
		const url = new URL(call.url);

		expect(url.pathname).toBe(
			"/uat-middleware/api/v1/patients/benefits/utilization",
		);
		expect(url.searchParams.get("patient_id")).toBe("CR2594484249725-2");
		expect(url.searchParams.get("intervention_code")).toBe("SHA-18-005");
		expect(result).toHaveLength(1);
		expect(result[0]?.individualMaxLimit).toBe(4);
	});

	it("encodes the facility code path parameter for bed occupancy", async () => {
		const responseBody = {
			bed_occupancy_rate: {
				total_number_of_bed: 10,
				total_ip_visits: 4,
			},
			bp_level: "Level 4",
			name: "Example Facility",
		};
		const { calls, fetcher } = createMockFetch(responseBody);
		const client = createClient(fetcher);

		await client.claimsAndPreAuths.eligibility.getFacilityBedOccupancy({
			accessToken: "access-token",
			facilityCode: "FID/47/108521/3",
		});

		const call = firstCall(calls);
		const url = new URL(call.url);

		expect(url.pathname).toBe(
			"/uat-middleware/api/v1/facilities/FID%2F47%2F108521%2F3/beds/occupancy",
		);
	});

	it("parses the documented detailed patient-endpoint error body shape", async () => {
		const upstreamErrorBody = {
			code: 1001,
			details: ["patient_id is required"],
			error: "Bad Request",
			message: "Missing query parameters or invalid request input",
			source: "patients/benefits",
		};
		const { fetcher } = createMockFetch(upstreamErrorBody, 400);
		const client = createClient(fetcher);

		let caught: unknown;

		try {
			await client.claimsAndPreAuths.eligibility.getPatientBenefitsCoverage({
				accessToken: "access-token",
				patientId: "CR2594484249725-2",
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

	it("validates deterministic error schemas and exposes exact status descriptions", () => {
		const facilityError = {
			error: "Unauthorized",
			message: "Invalid or missing authentication token",
		};
		const patientError = {
			code: 1001,
			details: ["patient_id is required"],
			error: "Bad Request",
			message: "Missing query parameters or invalid request input",
			source: "patients/benefits",
		};

		expect(facilityBedOccupancyErrorSchema.parse(facilityError)).toEqual(
			facilityError,
		);
		expect(patientBenefitsCoverageErrorSchema.parse(patientError)).toEqual(
			patientError,
		);
		expect(facilityBedOccupancyErrorDescriptions[401]).toBe(
			"Unauthorized - Invalid or missing authentication token",
		);
		expect(patientBenefitsCoverageErrorDescriptions[400]).toBe(
			"Bad Request - Missing query parameters or invalid request input",
		);
	});

	it("keeps fields DHA adds to eligibility responses at every level", async () => {
		const issues: DhaResponseValidationError[] = [];
		const body = {
			count: 1,
			dha_new_top_level_field: "added by DHA",
			results: [
				{
					code: "SHA-12-SC-01",
					fallBackLevel2Tariff: 1500,
					dha_new_item_field: { nested: true },
				},
			],
		};
		const { fetcher } = createMockFetch(body);
		const client = createDhaClient({
			baseUrl: "https://example.test/uat-middleware",
			clientId: "client-id",
			clientSecret: "client-secret",
			facility: { id: "FID-47-115307-8", type: "fr-code" },
			fetch: fetcher,
			onResponseIssue: (issue) => issues.push(issue),
		});

		const result =
			await client.claimsAndPreAuths.eligibility.getPatientBenefitInterventions(
				{
					accessToken: "access-token",
					patientId: "CR2594484249725-2",
				},
			);

		expect(result as unknown).toEqual(body);
		expect(issues).toHaveLength(0);
	});

	it("returns a non-JSON 200 body as text and reports it", async () => {
		const issues: DhaResponseValidationError[] = [];
		const fetcher = (async () =>
			new Response("<html>maintenance</html>", {
				status: 200,
				headers: { "Content-Type": "text/html" },
			})) as unknown as typeof fetch;
		const client = createDhaClient({
			baseUrl: "https://example.test/uat-middleware",
			clientId: "client-id",
			clientSecret: "client-secret",
			facility: { id: "FID-47-115307-8", type: "fr-code" },
			fetch: fetcher,
			onResponseIssue: (issue) => issues.push(issue),
		});

		const result =
			await client.claimsAndPreAuths.eligibility.getPatientBenefitsCoverage({
				accessToken: "access-token",
				patientId: "CR2594484249725-2",
			});

		expect(result as unknown).toBe("<html>maintenance</html>");
		expect(issues).toHaveLength(1);
	});

	it("returns an empty 200 body as undefined and reports it", async () => {
		const issues: DhaResponseValidationError[] = [];
		const fetcher = (async () =>
			new Response(null, { status: 200 })) as unknown as typeof fetch;
		const client = createDhaClient({
			baseUrl: "https://example.test/uat-middleware",
			clientId: "client-id",
			clientSecret: "client-secret",
			facility: { id: "FID-47-115307-8", type: "fr-code" },
			fetch: fetcher,
			onResponseIssue: (issue) => issues.push(issue),
		});

		const result =
			await client.claimsAndPreAuths.eligibility.getPatientBenefitsCoverage({
				accessToken: "access-token",
				patientId: "CR2594484249725-2",
			});

		expect(result as unknown).toBeUndefined();
		expect(issues).toHaveLength(1);
	});

	it("accepts the null leave date and empty-array waiting period DHA sends for POMSF balances", async () => {
		const issues: DhaResponseValidationError[] = [];
		const { fetcher } = createMockFetch({
			memberPolicies: [
				{
					leaveDate: null,
					benefit: [{ subBenefit: [{ subBenefitWaitingPeriod: [] }] }],
				},
			],
		});
		const client = createDhaClient({
			baseUrl: "https://example.test/uat-middleware",
			clientId: "client-id",
			clientSecret: "client-secret",
			facility: { id: "FID-47-115307-8", type: "fr-code" },
			fetch: fetcher,
			onResponseIssue: (issue) => issues.push(issue),
		});

		const result =
			await client.claimsAndPreAuths.eligibility.getPatientPomsfBalances({
				accessToken: "access-token",
				patientId: "CR2594484249725-2",
			});

		expect(result.memberPolicies?.[0]?.leaveDate).toBeNull();
		expect(
			result.memberPolicies?.[0]?.benefit?.[0]?.subBenefit?.[0]
				?.subBenefitWaitingPeriod,
		).toEqual([]);
		expect(issues).toHaveLength(0);
	});

	it("returns numeric-string tariffs as numbers without reporting an issue", async () => {
		const issues: DhaResponseValidationError[] = [];
		const { fetcher } = createMockFetch({
			count: 1,
			results: [{ code: "SHA-12-SC-01", fallBackLevel2Tariff: "1500.50" }],
		});
		const client = createDhaClient({
			baseUrl: "https://example.test/uat-middleware",
			clientId: "client-id",
			clientSecret: "client-secret",
			facility: { id: "FID-47-115307-8", type: "fr-code" },
			fetch: fetcher,
			onResponseIssue: (issue) => issues.push(issue),
		});

		const result =
			await client.claimsAndPreAuths.eligibility.getPatientBenefitInterventions(
				{
					accessToken: "access-token",
					patientId: "CR2594484249725-2",
				},
			);

		expect(result.results?.[0]?.fallBackLevel2Tariff).toBe(1500.5);
		expect(issues).toHaveLength(0);
	});

	it("accepts a null subBenefitWaitingPeriod without reporting an issue", async () => {
		const issues: DhaResponseValidationError[] = [];
		const { fetcher } = createMockFetch({
			memberPolicies: [
				{ benefit: [{ subBenefit: [{ subBenefitWaitingPeriod: null }] }] },
			],
		});
		const client = createDhaClient({
			baseUrl: "https://example.test/uat-middleware",
			clientId: "client-id",
			clientSecret: "client-secret",
			facility: { id: "FID-47-115307-8", type: "fr-code" },
			fetch: fetcher,
			onResponseIssue: (issue) => issues.push(issue),
		});

		const result =
			await client.claimsAndPreAuths.eligibility.getPatientPomsfBalances({
				accessToken: "access-token",
				patientId: "CR2594484249725-2",
			});

		expect(
			result.memberPolicies?.[0]?.benefit?.[0]?.subBenefit?.[0]
				?.subBenefitWaitingPeriod,
		).toBeNull();
		expect(issues).toHaveLength(0);
	});

	it("returns successful responses whose fields do not match the schema and reports them", async () => {
		const issues: DhaResponseValidationError[] = [];
		const invalidSuccessBody = {
			count: "not-a-number",
			results: [],
		};
		const { fetcher } = createMockFetch(invalidSuccessBody);
		const client = createDhaClient({
			baseUrl: "https://example.test/uat-middleware",
			clientId: "client-id",
			clientSecret: "client-secret",
			facility: { id: "FID-47-115307-8", type: "fr-code" },
			fetch: fetcher,
			onResponseIssue: (issue) => issues.push(issue),
		});

		const result =
			await client.claimsAndPreAuths.eligibility.getPatientBenefitsCoverage({
				accessToken: "access-token",
				patientId: "CR2594484249725-2",
			});

		expect(result as unknown).toEqual(invalidSuccessBody);
		expect(issues).toHaveLength(1);
		expect(issues[0]).toBeInstanceOf(DhaResponseValidationError);
	});
});
