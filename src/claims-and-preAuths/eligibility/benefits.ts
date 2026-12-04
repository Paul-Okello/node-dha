import type { HttpClient } from "../../core/http-client";
import {
	patientBenefitsCoverageErrorSchema,
	patientBenefitsCoverageSchema,
	type PatientBenefitsCoverageResponse,
} from "../../schemas/claims-and-preAuths/eligibility/benefits";
import { createQueryString, createRequestHeaders } from "./request-utils";
import type { FacilityScopedEligibilityRequestOptions } from "./types";

/**
 * Parameters for retrieving the patient's parent-benefit coverage.
 */
export interface GetPatientBenefitsCoverageParams
	extends FacilityScopedEligibilityRequestOptions {
	/**
	 * Patient's Client Registry (CR) identifier.
	 *
	 * This is serialized as the documented `patient_id` query parameter.
	 *
	 * Example: `CR2594484249725-2`.
	 */
	patientId: string;
}

/**
 * Retrieves the parent SHA benefit packages available to a patient.
 *
 * This function calls `GET /api/v1/patients/benefits`. Parent benefits are the
 * top level of the benefit hierarchy described by the eligibility workflow:
 * parent benefit → sub-benefit → intervention. The returned
 * `parentBenefitCode` values can be passed to
 * {@link getPatientSubBenefitsCoverage} as `parentBenefitCode` to narrow the
 * next level of the hierarchy.
 *
 * The workflow guide explains that the parent-benefit list is calculated using
 * patient attributes and facility capability/rules. It represents the boundary
 * of what may be billable for this patient at the selected facility. The client's
 * `facility` is sent by default. Pass `params.facility` to use a different facility
 * for this call.
 *
 * Documented success status: `200`.
 *
 * Documented error statuses: `400` (missing query parameters or invalid request
 * input) and `403` (tenant context required). Error responses use the detailed
 * documented object shape with optional integer `code`, optional string-array
 * `details`, and optional string `error`, `message`, and `source` properties.
 * The parsed body is available as `DhaApiError.parsedError`, while the original
 * unmodified payload remains available as `DhaApiError.responseBody`.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, patient CR identifier, optional facility
 * context, optional headers, and optional abort signal.
 * @returns A paginated response whose `results` entries contain parent benefit
 * names and parent benefit codes.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 *
 * @example
 * ```ts
 * const benefits = await client.claimsAndPreAuths.eligibility
 *   .getPatientBenefitsCoverage({
 *     accessToken: token.access_token,
 *     patientId: "CR2594484249725-2",
 *     facility: {
 *       id: "FID-47-115307-8",
 *       type: "fr-code",
 *     },
 *   });
 *
 * for (const benefit of benefits.results ?? []) {
 *   console.log(benefit.parentBenefitCode, benefit.parentBenefit);
 * }
 * ```
 */
export async function getPatientBenefitsCoverage(
	http: HttpClient,
	params: GetPatientBenefitsCoverageParams,
): Promise<PatientBenefitsCoverageResponse> {
	const queryString = createQueryString([["patient_id", params.patientId]]);

	return http.request(
		`/api/v1/patients/benefits${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			signal: params.signal,
		},
		patientBenefitsCoverageSchema,
		patientBenefitsCoverageErrorSchema,
	);
}
