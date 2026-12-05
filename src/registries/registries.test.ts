import { describe, expect, it } from "bun:test";
import { DhaApiError } from "../core/errors";
import { createDhaClient } from "../index";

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
		calls.push({ url: requestUrl(input), init });

		return jsonResponse(responseBody, status);
	}) as typeof fetch;

	return { calls, fetcher };
}

function createClient(fetcher: typeof fetch) {
	return createDhaClient({
		baseUrl: "https://example.test/uat-middleware",
		clientId: "client-id",
		clientSecret: "client-secret",
		facility: { id: "FID-44-109510-8", type: "fr-code" },
		fetch: fetcher,
	});
}

const nationalId = "40150936";

const patientRecord = {
	id: "CR4438900374060-2",
	resourceType: "Patient",
	first_name: "Test",
	last_name: "Patient",
	gender: "Female",
	date_of_birth: "1990-01-01",
	identification_type: "National ID",
	identification_number: nationalId,
	gross_income: "120000",
	is_agent: 0,
	dependants: [
		{
			relationship: "Spouse",
			total: "2",
			date_added: "2026-01-07",
			result: [{}],
		},
	],
	other_identifications: [
		{
			identification_type: "Birth Certificate",
			identification_number: "31415161",
		},
	],
	new_registry_field: "added by DHA",
};

const facilityRecord = {
	frCode: "FID-44-109510-8",
	officialName: "Test Facility",
	kephLevel: "Level 4",
	isHub: true,
	shaContractedServices: ["CARDIOLOGY"],
	bedOccupancy: { totalBeds: "120", icuBeds: 4 },
	SHAOperationStatus: { operationalStatus: "Active" },
};

const patientLookup = {
	accessToken: "access-token",
	identificationNumber: nationalId,
	identificationType: "National ID" as const,
};

describe("registries.clientRegistry", () => {
	it("looks up a patient by identifier, sends the bearer token, and keeps the fields DHA sends", async () => {
		const { calls, fetcher } = createMockFetch(patientRecord);

		const outcome =
			await createClient(fetcher).registries.clientRegistry.findPatient(
				patientLookup,
			);

		expect(calls[0]?.url).toContain(
			"/api/v1/patients?identification_number=40150936&identification_type=National+ID",
		);
		expect(new Headers(calls[0]?.init?.headers).get("Authorization")).toBe(
			"Bearer access-token",
		);
		expect(outcome.status).toBe("found");
		if (outcome.status !== "found") {
			throw new Error("Expected a found outcome.");
		}
		expect(outcome.value.new_registry_field).toBe("added by DHA");
		expect(outcome.value.dependants?.[0]?.total).toBe(2);
		expect(outcome.value.gross_income).toBe(120000);
		expect(outcome.value.is_agent).toBe(0);
	});

	it("reports identifier_mismatch when the record does not carry the searched number", async () => {
		const { fetcher } = createMockFetch({
			...patientRecord,
			identification_number: "99999999",
			other_identifications: [],
		});

		const outcome =
			await createClient(fetcher).registries.clientRegistry.findPatient(
				patientLookup,
			);

		expect(outcome.status).toBe("identifier_mismatch");
	});

	it("maps the registry's zero-results 400 to not_found", async () => {
		const message =
			"failed to get patient record: zero results found in client registry fetch patient search response";
		const { fetcher } = createMockFetch(
			{ error: "Bad Request", message, trace_id: "trace-1" },
			400,
		);

		const outcome =
			await createClient(fetcher).registries.clientRegistry.findPatient(
				patientLookup,
			);

		expect(outcome).toEqual({
			status: "not_found",
			message,
			traceId: "trace-1",
		});
	});

	it("maps other 400 responses to invalid_request with the message and trace id", async () => {
		const message =
			"error validating request input: invalid identification type 'Bogus'";
		const { fetcher } = createMockFetch(
			{ error: "Bad Request", message, trace_id: "trace-2" },
			400,
		);

		const outcome =
			await createClient(fetcher).registries.clientRegistry.findPatient(
				patientLookup,
			);

		expect(outcome).toEqual({
			status: "invalid_request",
			message,
			traceId: "trace-2",
		});
	});

	it("maps a 400 that reports an upstream verification failure to unavailable", async () => {
		const message =
			'failed to get patient record: {"message":"failed to verify jwt"}';
		const { fetcher } = createMockFetch(
			{ error: "Bad Request", message, trace_id: "trace-5" },
			400,
		);

		const outcome =
			await createClient(fetcher).registries.clientRegistry.findPatient(
				patientLookup,
			);

		expect(outcome).toEqual({
			status: "unavailable",
			reason: "server_error",
			message,
			traceId: "trace-5",
		});
	});

	it("maps server errors to unavailable with reason server_error", async () => {
		const { fetcher } = createMockFetch(
			{
				error: "Internal Server Error",
				message: "registry down",
				trace_id: "trace-3",
			},
			500,
		);

		const outcome =
			await createClient(fetcher).registries.clientRegistry.findPatient(
				patientLookup,
			);

		expect(outcome).toEqual({
			status: "unavailable",
			reason: "server_error",
			message: "registry down",
			traceId: "trace-3",
		});
	});

	it("maps a lookup that exceeds timeoutMs to unavailable with reason timeout", async () => {
		const fetcher = ((_input: FetchInput, init?: RequestInit) =>
			new Promise<Response>((_resolve, reject) => {
				const signal = init?.signal;
				signal?.addEventListener("abort", () => reject(signal.reason));
			})) as unknown as typeof fetch;

		const outcome = await createClient(
			fetcher,
		).registries.clientRegistry.findPatient({
			...patientLookup,
			timeoutMs: 5,
		});

		expect(outcome).toEqual({ status: "unavailable", reason: "timeout" });
	});

	it("rethrows credential errors instead of returning an outcome", async () => {
		const { fetcher } = createMockFetch(
			{
				error: "Unauthorized",
				message: "Invalid or expired token: token is not active",
			},
			401,
		);

		await expect(
			createClient(fetcher).registries.clientRegistry.findPatient(
				patientLookup,
			),
		).rejects.toBeInstanceOf(DhaApiError);
	});
});

describe("registries.healthWorkerRegistry", () => {
	it("sends the regulator with the lookup and returns the practitioner record", async () => {
		const { calls, fetcher } = createMockFetch({
			message: {
				identifiers: {
					identification_number: "A00000",
					identification_type: "registration_number",
				},
				membership: { full_name: "Test Practitioner", is_active: "1" },
				licenses: [{ id: "1", license_type: "Practising" }],
			},
		});

		const outcome = await createClient(
			fetcher,
		).registries.healthWorkerRegistry.findPractitioner({
			accessToken: "access-token",
			identificationNumber: "A00000",
			identificationType: "registration_number",
			regulator: "KMPDC",
		});

		expect(calls[0]?.url).toContain(
			"/api/v1/professionals?identification_number=A00000&identification_type=registration_number&regulator=KMPDC",
		);
		expect(outcome.status).toBe("found");
		if (outcome.status !== "found") {
			throw new Error("Expected a found outcome.");
		}
		expect(outcome.value.message?.membership?.is_active).toBe(1);
	});

	it("maps a 400 that wraps an upstream 500 to unavailable", async () => {
		const message =
			'failed to fetch practitioner: {"status": "error", "status_code": 500, "message": "Unexpected error occurred."}';
		const { fetcher } = createMockFetch(
			{ error: "Bad Request", message, trace_id: "trace-6" },
			400,
		);

		const outcome = await createClient(
			fetcher,
		).registries.healthWorkerRegistry.findPractitioner({
			accessToken: "access-token",
			identificationNumber: "80000785",
			identificationType: "registration_number",
			regulator: "PPB",
		});

		expect(outcome).toEqual({
			status: "unavailable",
			reason: "server_error",
			message,
			traceId: "trace-6",
		});
	});

	it("reports regulator_mismatch when the record is licensed by another regulator", async () => {
		const { fetcher } = createMockFetch({
			message: { membership: { licensing_body: "KMPDC" } },
		});

		const outcome = await createClient(
			fetcher,
		).registries.healthWorkerRegistry.findPractitioner({
			accessToken: "access-token",
			identificationNumber: "80000781",
			identificationType: "National ID",
			regulator: "PPB",
		});

		expect(outcome).toEqual({
			status: "regulator_mismatch",
			licensingBody: "KMPDC",
		});
	});

	it("accepts the full licensing body name for the requested regulator", async () => {
		const { fetcher } = createMockFetch({
			message: { membership: { licensing_body: "Pharmacy and Poisons Board" } },
		});

		const outcome = await createClient(
			fetcher,
		).registries.healthWorkerRegistry.findPractitioner({
			accessToken: "access-token",
			identificationNumber: "80000787",
			identificationType: "National ID",
			regulator: "PPB",
		});

		expect(outcome.status).toBe("found");
	});

	it("maps 'no practitioner membership' to not_found", async () => {
		const message =
			"failed to fetch practitioner: no practitioner membership returned from health worker registry";
		const { fetcher } = createMockFetch(
			{ error: "Bad Request", message, trace_id: "trace-4" },
			400,
		);

		const outcome = await createClient(
			fetcher,
		).registries.healthWorkerRegistry.findPractitioner({
			accessToken: "access-token",
			identificationNumber: "A00000",
			identificationType: "registration_number",
			regulator: "KMPDC",
		});

		expect(outcome).toEqual({
			status: "not_found",
			message,
			traceId: "trace-4",
		});
	});
});

describe("registries.facilityRegistry", () => {
	it("searches by identifier and identifier type", async () => {
		const { calls, fetcher } = createMockFetch([facilityRecord]);

		const outcome = await createClient(
			fetcher,
		).registries.facilityRegistry.findFacilities({
			accessToken: "access-token",
			identifier: "FID-44-109510-8",
			identifierType: "fr-code",
		});

		expect(calls[0]?.url).toContain(
			"/api/v1/facilities/search?identifier=FID-44-109510-8&identifier-type=fr-code",
		);
		expect(outcome.status).toBe("found");
	});

	it("searches by name", async () => {
		const { calls, fetcher } = createMockFetch([facilityRecord]);

		await createClient(fetcher).registries.facilityRegistry.findFacilities({
			accessToken: "access-token",
			name: "Kenyatta National Hospital",
		});

		expect(calls[0]?.url).toContain(
			"/api/v1/facilities/search?name=Kenyatta+National+Hospital",
		);
	});

	it("keeps null contract and suspension fields as DHA sends them", async () => {
		const { fetcher } = createMockFetch([
			{ ...facilityRecord, shaContractedServices: null, suspension: null },
		]);

		const outcome = await createClient(
			fetcher,
		).registries.facilityRegistry.findFacilities({
			accessToken: "access-token",
			name: "Test Facility",
		});

		if (outcome.status !== "found") {
			throw new Error("Expected a found outcome.");
		}
		expect(outcome.value[0]?.shaContractedServices).toBeNull();
		expect(outcome.value[0]?.isHub).toBe(true);
	});

	it("returns not_found for an empty result", async () => {
		const { fetcher } = createMockFetch([]);

		const outcome = await createClient(
			fetcher,
		).registries.facilityRegistry.findFacilities({
			accessToken: "access-token",
			identifier: "FID-00-000000-0",
			identifierType: "fr-code",
		});

		expect(outcome).toEqual({ status: "not_found" });
	});

	it("rejects a search with neither an identifier nor a name before calling DHA", async () => {
		const { calls, fetcher } = createMockFetch([]);

		await expect(
			createClient(fetcher).registries.facilityRegistry.findFacilities({
				accessToken: "access-token",
			} as never),
		).rejects.toThrow("Facility search requires");
		expect(calls).toHaveLength(0);
	});
});
