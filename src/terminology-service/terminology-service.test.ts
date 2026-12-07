import { describe, expect, it } from "bun:test";
import {
	DhaApiError,
	DhaResponseValidationError,
	ProductCatalogue,
	createDhaClient,
	type DhaConfig,
} from "../index";

type FetchInput = Parameters<typeof fetch>[0];

interface RecordedRequest {
	url: string;
	method: string;
	headers: Headers;
	body: unknown;
}

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			"Content-Type": "application/json",
		},
	});
}

function createMockClient(
	handler: (request: RecordedRequest) => Response | Promise<Response>,
	config: Partial<DhaConfig> = {},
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
		...config,
	});

	return { client, requests };
}

const sampleGenericConcept = {
	generic_concept_id: 2,
	generic_concept_code: "GE10002",
	component_description: "Metformin",
	strength_amount: "500",
	strength_unit: "mg",
	denominator_strength_display: "denominator_strength_display",
	route_description: "Oral",
	form_description: "Tablet",
	display_name: "Metformin 500 mg Oral Tablet",
	brand_strength_display: "500 mg",
	active_component_id: 1,
	active_component_code: "AC10001",
	route_id: 25,
	route_code: "RT10025",
	form_id: 501,
	form_code: "DF10501",
	atc_code: "A10BA02",
	synonyms: ["Glucophage"],
	creation_date: "2024-12-20T19:47:30.060Z",
	update_date: "2024-12-20T19:47:30.060Z",
	termination_date: "termination_date",
};

const envelope = (data: unknown) => ({
	IsSuccess: true,
	Message: "Success",
	Errors: [],
	Data: data,
});

describe("terminologyService.productCatalogue", () => {
	it("is exposed as a namespace on DhaClient", () => {
		const { client } = createMockClient(() => jsonResponse(envelope({})));

		expect(client.terminologyService.productCatalogue).toBeInstanceOf(
			ProductCatalogue,
		);
	});

	it("calls the terminology-service host, not the main base URL", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse(envelope({ gc: [sampleGenericConcept], count: 1 })),
		);

		await client.terminologyService.productCatalogue.getGenericConcepts({
			accessToken: "access-token",
		});

		expect(requests[0]?.url).toBe(
			"https://ilm-dev.dha.go.ke/adapter/facade/hie/api/v1/terminology-service/generic-concept",
		);
		expect(requests[0]?.headers.get("Authorization")).toBe(
			"Bearer access-token",
		);
	});

	it("honours a configured terminologyBaseUrl", async () => {
		const { client, requests } = createMockClient(
			() => jsonResponse(envelope({ gc: [], count: 0 })),
			{ terminologyBaseUrl: "https://ts.example.test/facade" },
		);

		await client.terminologyService.productCatalogue.getGenericConcepts({
			accessToken: "access-token",
		});

		expect(requests[0]?.url).toBe(
			"https://ts.example.test/facade/api/v1/terminology-service/generic-concept",
		);
	});

	it("serializes every documented generic-concept query parameter", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse(envelope({ gc: [sampleGenericConcept], count: 1 })),
		);

		const response =
			await client.terminologyService.productCatalogue.getGenericConcepts({
				accessToken: "access-token",
				page: 1,
				limit: 10,
				search: "metformin",
				genericConceptId: "2",
				genericConceptCode: "GE10002",
				activeComponentId: "1",
				activeComponentCode: "AC10001",
				formId: "501",
				formCode: "DF10501",
				routeId: "25",
				routeCode: "RT10025",
				atcCode: "A10BA02",
			});

		const url = new URL(requests[0]!.url);

		const expectedParams: Record<string, string> = {
			page: "1",
			limit: "10",
			search: "metformin",
			generic_concept_id: "2",
			generic_concept_code: "GE10002",
			active_component_id: "1",
			active_component_code: "AC10001",
			form_id: "501",
			form_code: "DF10501",
			route_id: "25",
			route_code: "RT10025",
			atc_code: "A10BA02",
		};

		for (const [key, value] of Object.entries(expectedParams)) {
			expect(url.searchParams.get(key)).toBe(value);
		}

		const concept = response.Data?.gc?.[0];
		expect(concept?.generic_concept_id).toBe(2);
		expect(concept?.strength_amount).toBe(500);
		expect(concept?.display_name).toBe("Metformin 500 mg Oral Tablet");
		expect(response.IsSuccess).toBe(true);
	});

	it("serializes product filters including keml_status", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse(envelope({ products: [], count: 0 })),
		);

		await client.terminologyService.productCatalogue.getProducts({
			accessToken: "access-token",
			genericConceptCode: "GE10002",
			kemlStatus: "Yes",
			levelOfUse: "6",
			ppbRegistrationCode: "77",
			page: 1,
			limit: 10,
		});

		const url = new URL(requests[0]!.url);
		expect(url.searchParams.get("generic_concept_code")).toBe("GE10002");
		expect(url.searchParams.get("keml_status")).toBe("Yes");
		expect(url.searchParams.get("level_of_use")).toBe("6");
		expect(url.searchParams.get("ppb_registration_code")).toBe("77");
	});

	it("requires page on the catalogue call and sends scan_code", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse(envelope({ catalog: [], count: 0 })),
		);

		await client.terminologyService.productCatalogue.getProductCatalog({
			accessToken: "access-token",
			page: 1,
			limit: 10,
			scanCode: "06123456789012",
		});

		const url = new URL(requests[0]!.url);
		expect(url.searchParams.get("page")).toBe("1");
		expect(url.searchParams.get("limit")).toBe("10");
		expect(url.searchParams.get("scan_code")).toBe("06123456789012");
	});

	it("serializes package, unit, form, and route filters", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse(envelope({})),
		);

		const catalogue = client.terminologyService.productCatalogue;

		await catalogue.getProductPackages({
			accessToken: "access-token",
			search: "metformin",
			etcdProductId: "4855",
			packageCode: "PK10001",
			scanCode: "06123456789012",
			adminUnitId: "7",
		});
		await catalogue.getUnitsOfMeasure({
			accessToken: "access-token",
			search: "milli",
			unitCode: "mg",
			ucumCode: "mg",
		});
		await catalogue.getDosageForms({
			accessToken: "access-token",
			search: "tablet",
			formCode: "DF10501",
		});
		await catalogue.getRoutesOfAdministration({
			accessToken: "access-token",
			search: "oral",
			routeCode: "RT10025",
		});

		const paths = requests.map((request) => new URL(request.url).pathname);
		expect(paths).toEqual([
			"/adapter/facade/hie/api/v1/terminology-service/package",
			"/adapter/facade/hie/api/v1/terminology-service/unit",
			"/adapter/facade/hie/api/v1/terminology-service/form",
			"/adapter/facade/hie/api/v1/terminology-service/route",
		]);

		const packageUrl = new URL(requests[0]!.url);
		expect(packageUrl.searchParams.get("etcd_product_id")).toBe("4855");
		expect(packageUrl.searchParams.get("package_code")).toBe("PK10001");
		expect(packageUrl.searchParams.get("scan_code")).toBe("06123456789012");
		expect(packageUrl.searchParams.get("admin_unit_id")).toBe("7");

		expect(new URL(requests[1]!.url).searchParams.get("ucum_code")).toBe("mg");
		expect(new URL(requests[2]!.url).searchParams.get("form_code")).toBe(
			"DF10501",
		);
		expect(new URL(requests[3]!.url).searchParams.get("route_code")).toBe(
			"RT10025",
		);
	});

	it("keeps envelope fields and unknown Data keys as DHA sends them", async () => {
		const { client } = createMockClient(() =>
			jsonResponse({
				IsSuccess: true,
				Message: "Success",
				Errors: [],
				Data: {
					gc: [{ ...sampleGenericConcept, extra_field: "kept" }],
					count: 1,
					undocumented_key: "preserved",
				},
			}),
		);

		const response =
			await client.terminologyService.productCatalogue.getGenericConcepts({
				accessToken: "access-token",
			});

		expect(
			(response.Data?.gc?.[0] as Record<string, unknown>)?.extra_field,
		).toBe("kept");
		expect((response.Data as Record<string, unknown>)?.undocumented_key).toBe(
			"preserved",
		);
	});

	it("returns successful responses whose schema mismatches and reports them", async () => {
		const issues: DhaResponseValidationError[] = [];
		const { client } = createMockClient(
			() => jsonResponse("unexpected text"),
			{},
			(issue) => issues.push(issue),
		);

		const response =
			await client.terminologyService.productCatalogue.getGenericConcepts({
				accessToken: "access-token",
			});

		expect(response as unknown).toBe("unexpected text");
		expect(issues).toHaveLength(1);
	});

	it("throws DhaApiError with parsedError on a 401 envelope", async () => {
		const { client } = createMockClient(() =>
			jsonResponse(
				{ IsSuccess: false, Message: "Unauthorized", Errors: ["bad token"] },
				401,
			),
		);

		const error = await client.terminologyService.productCatalogue
			.getGenericConcepts({ accessToken: "expired" })
			.catch((e: unknown) => e);

		expect(error).toBeInstanceOf(DhaApiError);
		expect((error as DhaApiError).status).toBe(401);
		expect(
			(error as DhaApiError<{ Message?: string }>).parsedError?.Message,
		).toBe("Unauthorized");
	});
});
