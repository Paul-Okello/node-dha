import type { HttpClient } from "../../core/http-client";
import {
	patientUtilizationBalancesErrorSchema,
	patientUtilizationBalancesSchema,
	type PatientUtilizationBalancesResponse,
} from "../../schemas/claims-and-preAuths/eligibility/utilization";
import { createQueryString } from "./request-utils";
import type { EligibilityRequestOptions } from "./types";

/**
 * Parameters for reading patient utilization balances for one intervention.
 */
export interface GetPatientUtilizationBalancesParams
	extends EligibilityRequestOptions {
	/**
	 * Patient's Client Registry (CR) number.
	 *
	 * Serialized as the required `patient_id` query parameter.
	 */
	patientId: string;

	/**
	 * Intervention code for which utilization and remaining limits are read.
	 *
	 * Serialized as the required `intervention_code` query parameter.
	 * Example: `SHA-18-005`.
	 */
	interventionCode: string;
}

/**
 * Retrieves utilization and remaining limits for one patient intervention.
 *
 * This function calls `GET /api/v1/patients/benefits/utilization`. The response
 * is a top-level array containing individual utilization, household-shared
 * utilization, fund-level utilization, and computational detail such as coverage
 * dates and next availability.
 *
 * Use this operation before delivering a service whose benefit or intervention
 * has a quantity, frequency, or monetary limit. Check both individual and
 * household values where applicable; a patient can appear to have individual
 * capacity while the household-shared limit has already been consumed.
 *
 * The endpoint reference does not list `X-Facility-Id` or `X-Facility-Id-Type`
 * for this operation, so this parameter type deliberately does not accept a
 * `facility` context object. The client's facility is still sent with the request.
 *
 * Documented success status: `200`.
 *
 * Documented error status: `400` (missing query parameters or invalid request
 * input). Error responses use the detailed documented object shape with
 * optional integer `code`, optional string-array `details`, and optional
 * string `error`, `message`, and `source` properties. The parsed body is
 * available as `DhaApiError.parsedError`, while the original unmodified
 * payload remains available as `DhaApiError.responseBody`.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, patient CR identifier, intervention code,
 * optional headers, and optional abort signal.
 * @returns An array of validated utilization balance objects for the requested
 * patient and intervention.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 *
 * @example
 * ```ts
 * const balances = await client.claimsAndPreAuths.eligibility
 *   .getPatientUtilizationBalances({
 *     accessToken: token.access_token,
 *     patientId: "CR2594484249725-2",
 *     interventionCode: "SHA-18-005",
 *   });
 *
 * for (const balance of balances) {
 *   console.log(
 *     balance.individualUtilisedLimit,
 *     balance.individualMaxLimit,
 *     balance.computationalDetail?.limitAvailableAmount,
 *   );
 * }
 * ```
 */
export async function getPatientUtilizationBalances(
	http: HttpClient,
	params: GetPatientUtilizationBalancesParams,
): Promise<PatientUtilizationBalancesResponse> {
	const queryString = createQueryString([
		["patient_id", params.patientId],
		["intervention_code", params.interventionCode],
	]);

	return http.request(
		`/api/v1/patients/benefits/utilization${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		patientUtilizationBalancesSchema,
		patientUtilizationBalancesErrorSchema,
	);
}
