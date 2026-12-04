import type { HttpClient } from "../../core/http-client";
import {
	getFacilityBedOccupancy,
	type GetFacilityBedOccupancyParams,
} from "./bed-occupancy";
import {
	getPatientBenefitsCoverage,
	type GetPatientBenefitsCoverageParams,
} from "./benefits";
import {
	checkPatientShaEligibility,
	type CheckPatientShaEligibilityParams,
} from "./eligibility-check";
import {
	getPatientBenefitInterventions,
	type GetPatientBenefitInterventionsParams,
} from "./interventions";
import {
	getPatientPomsfBalances,
	type GetPatientPomsfBalancesParams,
} from "./pomsf-balances";
import {
	getPatientSubBenefitsCoverage,
	type GetPatientSubBenefitsCoverageParams,
} from "./sub-benefits";
import {
	getPatientUtilizationBalances,
	type GetPatientUtilizationBalancesParams,
} from "./utilization";
import type {
	FacilityBedOccupancyResponse,
	PatientBenefitInterventionsResponse,
	PatientBenefitsCoverageResponse,
	PatientShaEligibilityResponse,
	PatientSubBenefitsCoverageResponse,
	PatientUtilizationBalancesResponse,
	PomsfBalancesResponse,
} from "../../schemas/claims-and-preAuths/eligibility";

/**
 * Typed client for the Afya Connect eClaims Eligibility API.
 *
 * The class groups all seven operations documented in the Eligibility section:
 * facility bed occupancy, SHA eligibility, parent benefits, sub-benefits,
 * interventions, utilization balances, and POMSF balances. It intentionally
 * does not store bearer tokens. This mirrors the current authentication design:
 * call `client.auth.authenticate()`, then pass `token.access_token` into the
 * operation being invoked. That keeps token lifetime and refresh policy explicit
 * instead of hiding stale-token behavior inside the client.
 *
 * Instances are normally created through `DhaClient` and accessed as
 * `client.claimsAndPreAuths.eligibility`.
 */
export class Eligibility {
	constructor(private readonly http: HttpClient) {}

	/**
	 * Retrieves total bed capacity and current inpatient occupancy for a facility.
	 *
	 * This method calls `GET /api/v1/facilities/{facilityCode}/beds/occupancy`.
	 * Use it immediately before admission or ward-allocation decisions because
	 * occupancy changes as patients are admitted and discharged. The response can
	 * include total capacity and active inpatient visits for normal, ICU, HDU,
	 * dialysis, and newborn-cot ward types.
	 *
	 * The endpoint identifies the facility through `params.facilityCode`; unlike
	 * several patient endpoints, it does not document facility context headers. The
	 * client's facility is still sent with the request.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing facility code or upstream lookup
	 * failed), `401` (invalid or missing authentication token), and `403` (not
	 * enough permissions).
	 *
	 * Error responses use the standard documented object shape with optional string
	 * `error` and `message` properties. The parsed body is available as
	 * `DhaApiError.parsedError`, while the original unmodified payload remains
	 * available as `DhaApiError.responseBody`.
	 *
	 * @param params - Bearer token, facility FR code, optional headers, and an
	 * optional abort signal.
	 * @returns A validated {@link FacilityBedOccupancyResponse} containing the
	 * facility name, business-partner / KEPH level, and bed occupancy counts.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not
	 * match the documented schema.
	 *
	 * @example
	 * ```ts
	 * const occupancy = await client.claimsAndPreAuths.eligibility
	 *   .getFacilityBedOccupancy({
	 *     accessToken: token.access_token,
	 *     facilityCode: "FID-47-108521-3",
	 *   });
	 *
	 * console.log(occupancy.bed_occupancy_rate?.total_ip_visits);
	 * ```
	 */
	async getFacilityBedOccupancy(
		params: GetFacilityBedOccupancyParams,
	): Promise<FacilityBedOccupancyResponse> {
		return getFacilityBedOccupancy(this.http, params);
	}

	/**
	 * Retrieves the parent SHA benefit packages available to a patient.
	 *
	 * This method calls `GET /api/v1/patients/benefits` and represents the first
	 * benefit-coverage lookup in the documented hierarchy:
	 * parent benefit → sub-benefit → intervention. The returned parent benefit
	 * codes are inputs to {@link Eligibility.getPatientSubBenefitsCoverage}.
	 *
	 * The workflow documentation says the result is influenced by patient
	 * attributes, facility ownership, KEPH level, licensure, SHA contract status,
	 * and related eligibility rules. The returned parent benefit list should be
	 * treated as the boundary of what is billable for this patient at this
	 * facility.
	 *
	 * The client's `facility` is sent by default. To use a different facility for this
	 * call, pass `params.facility`; it is serialized to `X-Facility-Id` and
	 * `X-Facility-Id-Type`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing query parameters or invalid request
	 * input) and `403` (tenant context required).
	 *
	 * Error responses use the detailed documented object shape with optional integer
	 * `code`, optional string-array `details`, and optional string `error`,
	 * `message`, and `source` properties. The parsed body is available as
	 * `DhaApiError.parsedError`, while the original unmodified payload remains
	 * available as `DhaApiError.responseBody`.
	 *
	 * @param params - Bearer token, patient CR identifier, optional facility
	 * context, optional headers, and an optional abort signal.
	 * @returns A validated paginated {@link PatientBenefitsCoverageResponse}
	 * whose results contain parent benefit names and codes.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not
	 * match the documented schema.
	 *
	 * @example
	 * ```ts
	 * const benefits = await client.claimsAndPreAuths.eligibility
	 *   .getPatientBenefitsCoverage({
	 *     accessToken: token.access_token,
	 *     patientId: "CR2594484249725-2",
	 *     facility: { id: "FID-47-115307-8", type: "fr-code" },
	 *   });
	 *
	 * const parentCodes = benefits.results?.map(
	 *   (benefit) => benefit.parentBenefitCode,
	 * );
	 * ```
	 */
	async getPatientBenefitsCoverage(
		params: GetPatientBenefitsCoverageParams,
	): Promise<PatientBenefitsCoverageResponse> {
		return getPatientBenefitsCoverage(this.http, params);
	}

	/**
	 * Retrieves the granular benefit interventions available to a patient.
	 *
	 * This method calls `GET /api/v1/patients/benefits/interventions` and reads
	 * the final, most detailed level of the coverage hierarchy. Results can
	 * include tariff values, authorization requirements, pre-authorization
	 * requirements, applicable schemes, diagnosis constraints, age limits,
	 * gender applicability, facility-level applicability, usage-frequency limits,
	 * and other intervention metadata.
	 *
	 * Optional filters can narrow by sub-benefit, parent intervention, access
	 * point, search text, or exact intervention code. Pagination and boolean-like
	 * filters are intentionally strings because the published API reference types
	 * them as strings; the SDK does not silently convert them to numbers or
	 * booleans.
	 *
	 * The client's `facility` is sent by default. To use a different facility for this
	 * call, pass `params.facility`; it is serialized to `X-Facility-Id` and
	 * `X-Facility-Id-Type`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing query parameters or invalid request
	 * input) and `403` (tenant context required).
	 *
	 * Error responses use the detailed documented object shape with optional integer
	 * `code`, optional string-array `details`, and optional string `error`,
	 * `message`, and `source` properties. The parsed body is available as
	 * `DhaApiError.parsedError`, while the original unmodified payload remains
	 * available as `DhaApiError.responseBody`.
	 *
	 * @param params - Bearer token, patient CR identifier, optional filters,
	 * optional facility context, optional headers, and an optional abort signal.
	 * @returns A validated paginated {@link PatientBenefitInterventionsResponse}
	 * whose results contain detailed intervention objects.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not
	 * match the documented schema.
	 *
	 * @example
	 * ```ts
	 * const interventions = await client.claimsAndPreAuths.eligibility
	 *   .getPatientBenefitInterventions({
	 *     accessToken: token.access_token,
	 *     patientId: "CR2594484249725-2",
	 *     subBenefitCode: "SHA-19-SC-13",
	 *     page: "1",
	 *     pageSize: "20",
	 *   });
	 * ```
	 */
	async getPatientBenefitInterventions(
		params: GetPatientBenefitInterventionsParams,
	): Promise<PatientBenefitInterventionsResponse> {
		return getPatientBenefitInterventions(this.http, params);
	}

	/**
	 * Retrieves utilization and remaining limits for one patient intervention.
	 *
	 * This method calls `GET /api/v1/patients/benefits/utilization`. The response
	 * is a top-level array rather than a paginated object. It can contain
	 * individual limits, household-shared limits, fund-specific monetary limits,
	 * coverage computation details, next availability dates, and utilization-day
	 * information.
	 *
	 * Use this method before delivering a service that consumes a limited
	 * intervention. Consider both individual and household utilization because a
	 * household-shared limit can be exhausted even when an individual balance
	 * appears available.
	 *
	 * The endpoint does not document facility context headers, but the client's facility
	 * is still sent with the request. Patient identity and intervention code are both
	 * required query parameters.
	 *
	 * Documented success status: `200`.
	 * Documented error status: `400` (missing query parameters or invalid request
	 * input).
	 *
	 * Error responses use the detailed documented object shape with optional integer
	 * `code`, optional string-array `details`, and optional string `error`,
	 * `message`, and `source` properties. The parsed body is available as
	 * `DhaApiError.parsedError`, while the original unmodified payload remains
	 * available as `DhaApiError.responseBody`.
	 *
	 * @param params - Bearer token, patient CR identifier, intervention code,
	 * optional headers, and an optional abort signal.
	 * @returns A validated {@link PatientUtilizationBalancesResponse} array.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not
	 * match the documented schema.
	 *
	 * @example
	 * ```ts
	 * const balances = await client.claimsAndPreAuths.eligibility
	 *   .getPatientUtilizationBalances({
	 *     accessToken: token.access_token,
	 *     patientId: "CR2594484249725-2",
	 *     interventionCode: "SHA-18-005",
	 *   });
	 * ```
	 */
	async getPatientUtilizationBalances(
		params: GetPatientUtilizationBalancesParams,
	): Promise<PatientUtilizationBalancesResponse> {
		return getPatientUtilizationBalances(this.http, params);
	}

	/**
	 * Checks whether a patient is eligible for Social Health Authority services.
	 *
	 * This method calls `GET /api/v1/patients/eligibility`. It returns the
	 * patient details and schemes used to decide whether and how the patient can
	 * proceed through the eClaims workflow. Prefer `ClientRegistry ID` as the
	 * identification type whenever a CR ID is already known; the other documented
	 * identification types are fallbacks.
	 *
	 * Important workflow rules from the reference:
	 *
	 * - If `isAlive` is `false`, the patient is recorded as deceased and
	 *   subsequent transactions must be blocked.
	 * - If `facilityBiometricsEnforced` is `true`, biometric consent is required
	 *   and OTP is available only as a fallback for whitelisted patients.
	 * - POMSF scheme names can be suffixed, so use a `startsWith("POMSF")` style
	 *   prefix check instead of exact equality.
	 *
	 * The client's `facility` is sent by default. To use a different facility for this
	 * call, pass `params.facility`; it is serialized to `X-Facility-Id` and
	 * `X-Facility-Id-Type`.
	 *
	 * Documented success status: `200`.
	 * Documented error status: `400` (missing query parameters or invalid request
	 * input).
	 *
	 * Error responses use the detailed documented object shape with optional integer
	 * `code`, optional string-array `details`, and optional string `error`,
	 * `message`, and `source` properties. The parsed body is available as
	 * `DhaApiError.parsedError`, while the original unmodified payload remains
	 * available as `DhaApiError.responseBody`.
	 *
	 * @param params - Bearer token, identification number, identification type,
	 * optional facility context, optional headers, and an optional abort signal.
	 * @returns A validated {@link PatientShaEligibilityResponse} containing
	 * patient status, consent flags, demographics, and qualifying schemes.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not
	 * match the documented schema.
	 *
	 * @example
	 * ```ts
	 * const eligibility = await client.claimsAndPreAuths.eligibility
	 *   .checkPatientShaEligibility({
	 *     accessToken: token.access_token,
	 *     identificationNumber: "CR2594484249725-2",
	 *     identificationType: "ClientRegistry ID",
	 *   });
	 * ```
	 */
	async checkPatientShaEligibility(
		params: CheckPatientShaEligibilityParams,
	): Promise<PatientShaEligibilityResponse> {
		return checkPatientShaEligibility(this.http, params);
	}

	/**
	 * Retrieves POMSF member policies, dependents, benefits, and balances.
	 *
	 * This method calls `GET /api/v1/patients/pomsf-balances`. It is intended for
	 * civil-servant patients who are members of the Public Officers Medical
	 * Scheme Fund. The response can include the member's identity details,
	 * household/family members, policy metadata, parent benefits, sub-benefits,
	 * and member-specific balances.
	 *
	 * Before calling this endpoint, the workflow recommends checking the schemes
	 * returned by {@link Eligibility.checkPatientShaEligibility}. Because scheme
	 * names may be suffixed, use a `startsWith("POMSF")` prefix check instead of
	 * exact equality.
	 *
	 * `params.policyYear` optionally scopes the lookup; when omitted, the service
	 * defaults to the current policy year. `params.principalMemberNumber` can be
	 * supplied when the patient is a dependent drawing on a principal member's
	 * policy.
	 *
	 * The client's `facility` is sent by default. To use a different facility for this
	 * call, pass `params.facility`; it is serialized to `X-Facility-Id` and
	 * `X-Facility-Id-Type`.
	 *
	 * Documented success status: `200`.
	 * Documented error status: `400` (missing query parameters or invalid request
	 * input).
	 *
	 * Error responses use the detailed documented object shape with optional integer
	 * `code`, optional string-array `details`, and optional string `error`,
	 * `message`, and `source` properties. The parsed body is available as
	 * `DhaApiError.parsedError`, while the original unmodified payload remains
	 * available as `DhaApiError.responseBody`.
	 *
	 * @param params - Bearer token, patient POMSF member number, optional policy
	 * year, optional principal member number, optional facility context, optional
	 * headers, and an optional abort signal.
	 * @returns A validated {@link PomsfBalancesResponse} containing member,
	 * policy, family, benefit, sub-benefit, and balance metadata.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not
	 * match the documented schema.
	 *
	 * @example
	 * ```ts
	 * const pomsf = await client.claimsAndPreAuths.eligibility
	 *   .getPatientPomsfBalances({
	 *     accessToken: token.access_token,
	 *     patientId: "CR2594484249725-2",
	 *     policyYear: "2026",
	 *   });
	 * ```
	 */
	async getPatientPomsfBalances(
		params: GetPatientPomsfBalancesParams,
	): Promise<PomsfBalancesResponse> {
		return getPatientPomsfBalances(this.http, params);
	}

	/**
	 * Retrieves the sub-benefits available beneath a patient's parent benefits.
	 *
	 * This method calls `GET /api/v1/patients/sub-benefits` and represents the
	 * middle level of the documented hierarchy:
	 * parent benefit → sub-benefit → intervention. Use the parent benefit codes
	 * returned by {@link Eligibility.getPatientBenefitsCoverage} to narrow this
	 * lookup to a particular package.
	 *
	 * The response can include access point, coverage/policy information,
	 * intervention combinations, package combinations, standalone interventions,
	 * parent-benefit details, status, and other sub-benefit metadata. The
	 * optional `fields` parameter is a comma-separated string as documented by
	 * the API reference. The workflow explicitly says there is no `service_type`
	 * query parameter for this endpoint, so none is exposed by this SDK.
	 *
	 * The client's `facility` is sent by default. To use a different facility for this
	 * call, pass `params.facility`; it is serialized to `X-Facility-Id` and
	 * `X-Facility-Id-Type`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing query parameters or invalid request
	 * input) and `403` (tenant context required).
	 *
	 * Error responses use the detailed documented object shape with optional integer
	 * `code`, optional string-array `details`, and optional string `error`,
	 * `message`, and `source` properties. The parsed body is available as
	 * `DhaApiError.parsedError`, while the original unmodified payload remains
	 * available as `DhaApiError.responseBody`.
	 *
	 * @param params - Bearer token, patient CR identifier, optional parent benefit
	 * code, optional field selection, optional facility context, optional
	 * headers, and an optional abort signal.
	 * @returns A validated paginated {@link PatientSubBenefitsCoverageResponse}
	 * whose results contain sub-benefit objects.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not
	 * match the documented schema.
	 *
	 * @example
	 * ```ts
	 * const subBenefits = await client.claimsAndPreAuths.eligibility
	 *   .getPatientSubBenefitsCoverage({
	 *     accessToken: token.access_token,
	 *     patientId: "CR2594484249725-2",
	 *     parentBenefitCode: "SHA-19",
	 *   });
	 * ```
	 */
	async getPatientSubBenefitsCoverage(
		params: GetPatientSubBenefitsCoverageParams,
	): Promise<PatientSubBenefitsCoverageResponse> {
		return getPatientSubBenefitsCoverage(this.http, params);
	}
}
