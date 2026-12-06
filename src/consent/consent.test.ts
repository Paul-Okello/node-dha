import { describe, expect, it } from "bun:test";
import {
	Authorizations,
	ConsentApi,
	DhaApiError,
	DhaResponseValidationError,
	GetOtpContact,
	MinorBiometrics,
	MinorBiometricsEnrollment,
	OtpWhitelist,
	SendOtp,
	StatusCallbacks,
	consentSchemas,
	createDhaClient,
	type GetAuthorizationsParams,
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

const sampleAuthorization = {
	authCode: "AUTH-001",
	authorizationReason: "Outpatient visit",
	authorizationType: ["OTP"],
	authorizingDeviceOs: null,
	beneficiary: "42",
	beneficiaryCode: "BEN-42",
	beneficiaryJoinDate: "2024-01-01",
	beneficiaryName: "Jane Doe",
	beneficiaryNumber: "CR2594484249725-2",
	beneficiaryScheme: "SHA",
	benefitType: "OUTPATIENT",
	biometricMatchLogId: null,
	created_by: "system",
	dateAuthorized: "2026-12-06T10:00:00Z",
	ekycToken: null,
	endDate: null,
	expiry: "2026-12-07T10:00:00Z",
	guardian: null,
	guid: "guid-123",
	id: 101,
	isBiometricsDischargeAuthorization: false,
	isComplete: false,
	isElective: false,
	isEmergency: false,
	isOpen: true,
	label: "OP",
	needsPreauth: false,
	notes: null,
	overallPreauthFinalised: false,
	parentAuthorization: null,
	parentType: null,
	provider: 7,
	providerFid: "FID-47-115307-8",
	providerName: "Test Hospital",
	requestedBy: "Dr. Jane",
	sessionType: "OUTPATIENT",
	shaGuid: "sha-guid-123",
	shaVerificationRequest: {
		embedExpiry: "3600",
		embededToken: "embed-tok",
		requestId: "req-1",
		requestUrl: "https://example.test/verify",
	},
	shaVerificationRequestId: "req-1",
	status: "APPROVED",
	token: "CONSENT-TOK-1",
	updated_by: "system",
	workStationId: null,
	extraUpstreamField: "preserved",
};

const sampleEndpoint = {
	endpoint_id: "ep-1",
	tenant_id: "ten-1",
	name: "Claims status",
	entity_type: "claim",
	environment: "sandbox",
	base_url: "https://example.org/callbacks",
	auth_type: "none",
	headers: { "X-Trace": "1" },
	timeout_ms: "60000",
	retry_config: { max_attempts: 3 },
	is_active: true,
	operations: [],
	created_at: "2026-12-06T10:00:00Z",
	updated_at: "2026-12-06T10:00:00Z",
};

const sampleOperation = {
	operation_id: "op-1",
	id: 10,
	endpoint_id: "ep-1",
	name: "status-changed",
	action: "status_changed",
	method: "POST",
	path: "/claims/status",
	path_url_override: null,
	request_content_type: "application/json",
	headers: {},
	timeout_ms: 60000,
	retry_config: { max_attempts: 3 },
	is_active: true,
	created_at: "2026-12-06T10:00:00Z",
	updated_at: "2026-12-06T10:00:00Z",
};

describe("consent", () => {
	it("exposes all consent API groups on the consent namespace", () => {
		const { client } = createMockClient(() => jsonResponse({}));

		expect(client.consent).toBeInstanceOf(ConsentApi);
		expect(client.consent.authorizations).toBeInstanceOf(Authorizations);
		expect(client.consent.statusCallbacks).toBeInstanceOf(StatusCallbacks);
		expect(client.consent.sendOtp).toBeInstanceOf(SendOtp);
		expect(client.consent.getOtpContact).toBeInstanceOf(GetOtpContact);
		expect(client.consent.otpWhitelist).toBeInstanceOf(OtpWhitelist);
		expect(client.consent.minorBiometrics).toBeInstanceOf(MinorBiometrics);
		expect(client.consent.minorBiometricsEnrollment).toBeInstanceOf(
			MinorBiometricsEnrollment,
		);
	});
});

describe("consent.authorizations", () => {
	it("creates an OTP authorization, coerces numeric strings, keeps nulls and extra fields", async () => {
		const issues: DhaResponseValidationError[] = [];
		const { client, requests } = createMockClient(
			() => jsonResponse(sampleAuthorization),
			(issue) => issues.push(issue),
		);

		const result = await client.consent.authorizations.createAuthorization({
			accessToken: "access-token",
			patientId: "CR2594484249725-2",
			serviceType: "OUTPATIENT",
			otp: "123456",
			interventions: ["SHA-19-404"],
		});

		expect(requests[0]?.method).toBe("POST");
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/authorize",
		);
		expect(requests[0]?.headers.get("Authorization")).toBe(
			"Bearer access-token",
		);
		expect(requests[0]?.body).toEqual({
			patient_id: "CR2594484249725-2",
			service_type: "OUTPATIENT",
			otp: "123456",
			interventions: ["SHA-19-404"],
		});
		expect(issues).toHaveLength(0);
		expect(result.beneficiary).toBe(42);
		expect(result.shaVerificationRequest?.embedExpiry).toBe(3600);
		expect(result.shaVerificationRequest?.embededToken).toBe("embed-tok");
		expect(result.extraUpstreamField).toBe("preserved");
	});

	it("supports typed biometrics and minors-biometrics payloads on createAuthorization", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse(sampleAuthorization),
		);

		await client.consent.authorizations.createAuthorization({
			accessToken: "access-token",
			mode: "biometrics",
			patientId: "CR2594484249725-2",
			serviceType: "OUTPATIENT",
			interventions: ["SHA-19-404"],
			agentId: "agent-1",
			authorizingDeviceOs: "android",
			ekycProviderId: "ekyc-1",
			workstationId: "ws-1",
			deviceId: "FP-01",
		});

		expect(requests[0]?.body).toEqual({
			patient_id: "CR2594484249725-2",
			service_type: "OUTPATIENT",
			interventions: ["SHA-19-404"],
			agent_id: "agent-1",
			authorizing_device_os: "android",
			ekyc_provider_id: "ekyc-1",
			workstation_id: "ws-1",
			device_id: "FP-01",
		});

		await client.consent.authorizations.createAuthorization({
			accessToken: "access-token",
			mode: "minors-biometrics",
			patientId: "CR2594484249725-2",
			interventions: ["SHA-19-404"],
			matchId: "match-1",
			isBiometricsDischargeAuthorization: false,
			isEmergency: false,
		});

		expect(requests[1]?.body).toEqual({
			patient_id: "CR2594484249725-2",
			interventions: ["SHA-19-404"],
			match_id: "match-1",
			is_biometrics_discharge_authorization: false,
			is_emergency: false,
		});
	});

	it("accepts custom identification types such as Passport on Eligibility", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse({
				requestIdNumber: "A1234567",
				requestIdType: 1,
				isAlive: true,
			}),
		);

		const eligibility =
			await client.claimsAndPreAuths.eligibility.checkPatientShaEligibility({
				accessToken: "access-token",
				identificationNumber: "A1234567",
				identificationType: "Passport",
			});

		expect(requests[0]?.url).toContain("identification_type=Passport");
		expect(eligibility.requestIdNumber).toBe("A1234567");
	});

	it("supports raw biometrics payloads on createAuthorization", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse(sampleAuthorization),
		);

		await client.consent.authorizations.createAuthorization({
			accessToken: "access-token",
			body: {
				agent_id: "agent-1",
				authorizing_device_os: "android",
				ekyc_provider_id: "ekyc-1",
				interventions: ["SHA-19-404"],
			},
		});

		expect(requests[0]?.body).toEqual({
			agent_id: "agent-1",
			authorizing_device_os: "android",
			ekyc_provider_id: "ekyc-1",
			interventions: ["SHA-19-404"],
		});
	});

	it("retrieves authorizations by token, patientId, or guid and accepts object or array responses", async () => {
		const { client, requests } = createMockClient((req) => {
			if (req.url.includes("patient_id=")) {
				return jsonResponse([sampleAuthorization]);
			}
			return jsonResponse(sampleAuthorization);
		});

		const byToken = await client.consent.authorizations.getAuthorizations({
			accessToken: "access-token",
			token: "CONSENT-TOK-1",
			facility: { id: "FID-47-999999-1", type: "fr-code" },
		});

		const byPatient = await client.consent.authorizations.getAuthorizations({
			accessToken: "access-token",
			patientId: "CR2594484249725-2",
		});

		const byGuid = await client.consent.authorizations.getAuthorizations({
			accessToken: "access-token",
			guid: "guid-123",
		});

		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/authorizations?token=CONSENT-TOK-1",
		);
		expect(requests[0]?.headers.get("X-Facility-Id")).toBe("FID-47-999999-1");
		expect(Array.isArray(byToken)).toBe(false);

		expect(requests[1]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/authorizations?patient_id=CR2594484249725-2",
		);
		expect(Array.isArray(byPatient)).toBe(true);

		expect(requests[2]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/authorizations?guid=guid-123",
		);
		expect(Array.isArray(byGuid)).toBe(false);
	});

	it("rejects a pending biometrics authorization with an encoded consent token and no body", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse({ message: "Authorization rejected" }),
		);

		const result = await client.consent.authorizations.rejectAuthorization({
			accessToken: "access-token",
			consentToken: "TOK/123+45",
		});

		expect(requests[0]?.method).toBe("POST");
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/authorizations/TOK%2F123%2B45/reject",
		);
		expect(requests[0]?.body).toBeUndefined();
		expect(result.message).toBe("Authorization rejected");
	});

	it("rejects ambiguous authorization lookups at compile time", () => {
		// @ts-expect-error must supply at least one identifier
		const missing: GetAuthorizationsParams = {
			accessToken: "access-token",
		};

		// @ts-expect-error cannot supply both token and patientId
		const both: GetAuthorizationsParams = {
			accessToken: "access-token",
			token: "tok",
			patientId: "CR-1",
		};

		expect(missing).toBeDefined();
		expect(both).toBeDefined();
	});
});

describe("consent.statusCallbacks", () => {
	it("creates a tenant with documented wire fields", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse({
				tenant_id: "ten-1",
				name: "My HMIS",
				tenant_code: "my-hmis",
				type: "organization",
			}),
		);

		const result = await client.consent.statusCallbacks.createTenant({
			accessToken: "access-token",
			name: "My HMIS",
			tenantCode: "my-hmis",
			type: "organization",
			primaryEmail: "ops@example.org",
			primaryPhone: "+254700000000",
		});

		expect(requests[0]?.method).toBe("POST");
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/tenants",
		);
		expect(requests[0]?.body).toEqual({
			name: "My HMIS",
			tenant_code: "my-hmis",
			type: "organization",
			primaryEmail: "ops@example.org",
			primaryPhone: "+254700000000",
		});
		expect(result.tenant_id).toBe("ten-1");
	});

	it("registers, lists, updates, and deletes callback endpoints", async () => {
		const { client, requests } = createMockClient((req) => {
			if (req.method === "POST") return jsonResponse(sampleEndpoint, 201);
			if (req.method === "GET") return jsonResponse([sampleEndpoint]);
			if (req.method === "PATCH")
				return jsonResponse({ ...sampleEndpoint, is_active: false });
			return jsonResponse({ message: "Endpoint deleted", data: {} });
		});

		const created =
			await client.consent.statusCallbacks.registerCallbackEndpoint({
				accessToken: "access-token",
				tenantId: "ten-1",
				name: "Claims status",
				entityType: "claim",
				environment: "sandbox",
				baseUrl: "https://example.org/callbacks",
				authType: "none",
				callbackHeaders: { "X-Routing": "hmis" },
				headers: { "X-Request-Id": "req-123" },
				timeoutMs: 60000,
			});

		expect(requests[0]?.method).toBe("POST");
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/tenants/ten-1/endpoints",
		);
		expect(requests[0]?.headers.get("X-Request-Id")).toBe("req-123");
		expect(requests[0]?.body).toEqual({
			auth_type: "none",
			base_url: "https://example.org/callbacks",
			entity_type: "claim",
			environment: "sandbox",
			name: "Claims status",
			headers: { "X-Routing": "hmis" },
			timeout_ms: 60000,
		});
		expect(created.timeout_ms).toBe(60000);

		const listed = await client.consent.statusCallbacks.listCallbackEndpoints({
			accessToken: "access-token",
			tenantId: "ten-1",
			entityType: "claim",
		});

		expect(requests[1]?.method).toBe("GET");
		expect(requests[1]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/tenants/ten-1/endpoints?entity_type=claim",
		);
		expect(listed).toHaveLength(1);

		const updated = await client.consent.statusCallbacks.updateCallbackEndpoint(
			{
				accessToken: "access-token",
				endpointId: "ep-1",
				isActive: false,
			},
		);

		expect(requests[2]?.method).toBe("PATCH");
		expect(requests[2]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/tenants/endpoints/ep-1",
		);
		expect(requests[2]?.body).toEqual({ is_active: false });
		expect(updated.is_active).toBe(false);

		const deleted = await client.consent.statusCallbacks.deleteCallbackEndpoint(
			{
				accessToken: "access-token",
				endpointId: "ep-1",
			},
		);

		expect(requests[3]?.method).toBe("DELETE");
		expect(requests[3]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/tenants/endpoints/ep-1",
		);
		expect(deleted.message).toBe("Endpoint deleted");
	});

	it("registers, lists, reads, updates, and deletes callback operations", async () => {
		const { client, requests } = createMockClient((req) => {
			if (req.method === "POST") return jsonResponse(sampleOperation, 201);
			if (req.method === "GET" && req.url.includes("/operations?"))
				return jsonResponse([sampleOperation]);
			if (req.method === "GET") return jsonResponse(sampleOperation);
			if (req.method === "PATCH")
				return jsonResponse({ ...sampleOperation, is_active: false });
			return jsonResponse({ message: "Operation deleted", data: {} });
		});

		const created =
			await client.consent.statusCallbacks.registerCallbackOperation({
				accessToken: "access-token",
				endpointId: "ep-1",
				name: "status-changed",
				action: "status_changed",
				method: "POST",
				path: "/claims/status",
			});

		expect(requests[0]?.method).toBe("POST");
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/tenants/_/endpoints/ep-1/operations",
		);
		expect(created.operation_id).toBe("op-1");

		const listed = await client.consent.statusCallbacks.listCallbackOperations({
			accessToken: "access-token",
			endpointId: "ep-1",
			action: "status_changed",
		});

		expect(requests[1]?.method).toBe("GET");
		expect(requests[1]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/tenants/_/endpoints/ep-1/operations?action=status_changed",
		);
		expect(listed).toHaveLength(1);

		const fetched = await client.consent.statusCallbacks.getCallbackOperation({
			accessToken: "access-token",
			operationId: "op-1",
		});

		expect(requests[2]?.method).toBe("GET");
		expect(requests[2]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/tenants/endpoints/operations/op-1",
		);
		expect(fetched.operation_id).toBe("op-1");

		const updated =
			await client.consent.statusCallbacks.updateCallbackOperation({
				accessToken: "access-token",
				operationId: "op-1",
				isActive: false,
			});

		expect(requests[3]?.method).toBe("PATCH");
		expect(requests[3]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/tenants/endpoints/operations/op-1",
		);
		expect(requests[3]?.body).toEqual({ is_active: false });
		expect(updated.is_active).toBe(false);

		const deleted =
			await client.consent.statusCallbacks.deleteCallbackOperation({
				accessToken: "access-token",
				operationId: "op-1",
			});

		expect(requests[4]?.method).toBe("DELETE");
		expect(requests[4]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/tenants/endpoints/operations/op-1",
		);
		expect(deleted.message).toBe("Operation deleted");
	});

	it("returns successful responses despite schema mismatches and reports them via onResponseIssue", async () => {
		const issues: DhaResponseValidationError[] = [];
		const malformed = { ...sampleOperation, is_active: "yes" };
		const { client } = createMockClient(
			() => jsonResponse(malformed),
			(issue) => issues.push(issue),
		);

		const result = await client.consent.statusCallbacks.getCallbackOperation({
			accessToken: "access-token",
			operationId: "op-1",
		});

		expect(result).toEqual(malformed as unknown as typeof result);
		expect(issues).toHaveLength(1);
		expect(issues[0]).toBeInstanceOf(DhaResponseValidationError);
	});

	it("parses error bodies into DhaApiError.parsedError and exposes error metadata", async () => {
		const { client } = createMockClient(() =>
			jsonResponse(
				{
					error: "Conflict",
					message: "Tenant already exists",
					trace_id: "trace-99",
				},
				409,
			),
		);

		try {
			await client.consent.statusCallbacks.createTenant({
				accessToken: "access-token",
				name: "My HMIS",
				tenantCode: "my-hmis",
			});
			expect.unreachable("Expected createTenant to throw DhaApiError");
		} catch (error) {
			expect(error).toBeInstanceOf(DhaApiError);
			const apiError = error as DhaApiError;
			expect(apiError.status).toBe(409);
			expect(apiError.parsedError).toEqual({
				error: "Conflict",
				message: "Tenant already exists",
				trace_id: "trace-99",
			});
		}

		expect(consentSchemas.createTenantErrorStatuses).toEqual([400, 401, 409]);
		expect(consentSchemas.createAuthorizationErrorStatuses).toEqual([
			400, 403, 500,
		]);
	});
});

describe("consent.sendOtp", () => {
	it("sends visit OTP with optional contact_id and facility override, and sends discharge OTP", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse({
				data: { status: "success" },
				message: "OTP sent",
			}),
		);

		const visit = await client.consent.sendOtp.sendVisitOtp({
			accessToken: "access-token",
			patientId: "CR2594484249725-2",
			interventionCodes: ["SHA-18-005"],
			contactId: 1,
			facility: { id: "FID-47-108521-3", type: "fr-code" },
		});

		expect(requests[0]?.method).toBe("POST");
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/otp",
		);
		expect(requests[0]?.headers.get("X-Facility-Id")).toBe("FID-47-108521-3");
		expect(requests[0]?.body).toEqual({
			contact_id: 1,
			intervention_codes: ["SHA-18-005"],
			patient_id: "CR2594484249725-2",
		});
		expect(visit.data?.status).toBe("success");

		const discharge = await client.consent.sendOtp.sendDischargeOtp({
			accessToken: "access-token",
			consentToken: "TOK-1",
			patientId: "CR2594484249725-2",
		});

		expect(requests[1]?.method).toBe("POST");
		expect(requests[1]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/claims/otp/discharge",
		);
		expect(requests[1]?.body).toEqual({
			consent_token: "TOK-1",
			patient_id: "CR2594484249725-2",
		});
		expect(discharge.message).toBe("OTP sent");
	});
});

describe("consent.getOtpContact", () => {
	it("retrieves beneficiary contacts and coerces numeric strings", async () => {
		const issues: DhaResponseValidationError[] = [];
		const { client, requests } = createMockClient(
			() =>
				jsonResponse({
					count: "1",
					results: [
						{
							active: true,
							contactType: "MOBILE",
							contactValue: "+254700000000",
							id: "1",
							isConfirmed: true,
						},
					],
				}),
			(issue) => issues.push(issue),
		);

		const contacts = await client.consent.getOtpContact.getPatientContacts({
			accessToken: "access-token",
			patientId: "CR2594484249725-2",
		});

		expect(requests[0]?.method).toBe("GET");
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/patients/contacts?patient_id=CR2594484249725-2",
		);
		expect(issues).toHaveLength(0);
		expect(contacts.count).toBe(1);
		expect(contacts.results?.[0]?.id).toBe(1);
	});
});

describe("consent.otpWhitelist", () => {
	it("submits a multipart OTP whitelist request with JSON attachment metadata and binary parts", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse({
				attachments: [
					{
						contentType: "application/pdf",
						description: "Support doc",
						guid: "att-1",
						uploadedFile: "file-ref",
					},
				],
				beneficiaryCrId: "CR2594484249725-2",
				beneficiaryName: "Jane Doe",
				facilityFrCode: "FID-47-108521-3",
				facilityName: "Test Hospital",
				guid: "wl-1",
				reason: "Fingerprints could not be captured",
				reasonType: "BIOMETRIC_FAILURE",
				reviewedByUser: "",
				reviewerResponseNotes: [],
				status: "PENDING",
			}),
		);

		const created = await client.consent.otpWhitelist.createOtpWhitelist({
			accessToken: "access-token",
			beneficiaryCrId: "CR2594484249725-2",
			reasonType: "BIOMETRIC_FAILURE",
			reason: "Fingerprints could not be captured",
			biometricAttempts: 3,
			facilityFrCode: "FID-47-108521-3",
			attachments: [
				{
					documentTitle: "Support doc",
					documentType: "SUPPORT_DOCUMENT",
					fileBlob: new Blob(["pdf-bytes"], { type: "application/pdf" }),
					fileName: "support-document.pdf",
				},
			],
		});

		expect(requests[0]?.method).toBe("POST");
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/patients/otp-whitelists",
		);
		expect(requests[0]?.headers.get("Content-Type")).toBeNull();
		expect(requests[0]?.body).toBeInstanceOf(FormData);
		const formData = requests[0]?.body as FormData;
		expect(formData.get("beneficiary_cr_id")).toBe("CR2594484249725-2");
		expect(formData.get("biometric_attempts")).toBe("3");
		expect(JSON.parse(String(formData.get("attachments")))).toEqual([
			{
				document_title: "Support doc",
				document_type: "SUPPORT_DOCUMENT",
				file_field_name: "attachments_file_blob",
			},
		]);
		expect(formData.get("attachments_file_blob")).toBeInstanceOf(Blob);
		expect(created.guid).toBe("wl-1");
	});

	it("retrieves paginated OTP whitelist requests with query filters", async () => {
		const { client, requests } = createMockClient(() =>
			jsonResponse({
				count: 1,
				currentPage: 1,
				endIndex: 1,
				next: "",
				pageSize: 10,
				previous: "",
				results: [
					{
						beneficiaryCrId: "CR2594484249725-2",
						guid: "wl-1",
						status: "APPROVED",
					},
				],
				startIndex: 1,
				totalPages: 1,
			}),
		);

		const result = await client.consent.otpWhitelist.getOtpWhitelists({
			accessToken: "access-token",
			beneficiaryCrId: "CR2594484249725-2",
			facilityFrCode: "FID-47-108521-3",
		});

		expect(requests[0]?.method).toBe("GET");
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/patients/otp-whitelists/callback?beneficiary_cr_id=CR2594484249725-2&facility_fr_code=FID-47-108521-3",
		);
		expect(result.results?.[0]?.status).toBe("APPROVED");
	});
});

describe("consent.minorBiometrics", () => {
	it("dispatches a minor fingerprint match and reads its state", async () => {
		const matchRecord = {
			authorization_id: null,
			error_code: null,
			error_detail: null,
			expires_at: null,
			match_id: "9f2c1d4e-6b8a-4c37-9f10-2a5b7c3d8e41",
			matched: false,
			next_action: { type: "await_callback" },
			status: "pending",
		};
		const { client, requests } = createMockClient((req) =>
			jsonResponse(matchRecord, req.method === "POST" ? 202 : 200),
		);

		const dispatched = await client.consent.minorBiometrics.requestMatch({
			accessToken: "access-token",
			agentId: "12345678",
			deadlineSeconds: 60,
			deviceId: "FP-READER-01",
			healthId: "CR2594484249725-2",
			position: 0,
			workstationId: "ws-1",
		});

		expect(requests[0]?.method).toBe("POST");
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/biometrics/matches",
		);
		expect(requests[0]?.body).toEqual({
			agent_id: "12345678",
			deadline_seconds: 60,
			device_id: "FP-READER-01",
			health_id: "CR2594484249725-2",
			position: 0,
			workstation_id: "ws-1",
		});
		expect(dispatched.next_action?.type).toBe("await_callback");

		const fetched = await client.consent.minorBiometrics.getMatch({
			accessToken: "access-token",
			matchId: "match/123",
		});

		expect(requests[1]?.method).toBe("GET");
		expect(requests[1]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/biometrics/matches/match%2F123",
		);
		expect(fetched.status).toBe("pending");
	});
});

describe("consent.minorBiometricsEnrollment", () => {
	it("enrolls, verifies, and checks minor fingerprint enrollment status", async () => {
		const { client, requests } = createMockClient((req) => {
			if (req.method === "GET") {
				return jsonResponse({
					enrollment_status: "partially_enrolled",
					non_verified: ["3"],
					total: "2",
					verified: [1],
				});
			}
			return jsonResponse(
				{
					job_id: "job-1",
					next_action: "await_callback",
					status: "dispatched",
				},
				202,
			);
		});

		const enrolled =
			await client.consent.minorBiometricsEnrollment.enrollFingerprint({
				accessToken: "access-token",
				agentId: "12345678",
				beneficiaryCode: "CR2594484249725-2",
				deadlineSeconds: 60,
				deviceId: "FP-READER-01",
				position: 3,
				workstationId: "ws-1",
			});

		expect(requests[0]?.method).toBe("POST");
		expect(requests[0]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/biometrics/enrollments",
		);
		expect(requests[0]?.body).toEqual({
			agent_id: "12345678",
			beneficiary_code: "CR2594484249725-2",
			deadline_seconds: 60,
			device_id: "FP-READER-01",
			position: 3,
			workstation_id: "ws-1",
		});
		expect(enrolled.job_id).toBe("job-1");

		const verified =
			await client.consent.minorBiometricsEnrollment.verifyFingerprint({
				accessToken: "access-token",
				agentId: "12345678",
				beneficiaryCode: "CR2594484249725-2",
				deviceId: "FP-READER-01",
				position: 3,
				workstationId: "ws-1",
			});

		expect(requests[1]?.method).toBe("POST");
		expect(requests[1]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/biometrics/verifications",
		);
		expect(verified.status).toBe("dispatched");

		const status =
			await client.consent.minorBiometricsEnrollment.getEnrollmentStatus({
				accessToken: "access-token",
				beneficiaryCode: "CR2594484249725-2",
			});

		expect(requests[2]?.method).toBe("GET");
		expect(requests[2]?.url).toBe(
			"https://example.test/uat-middleware/api/v1/biometrics/enrollment-status?beneficiary_code=CR2594484249725-2",
		);
		expect(status.total).toBe(2);
		expect(status.non_verified).toEqual([3]);
		expect(status.verified).toEqual([1]);
	});
});
