import type { HttpClient } from "../../core/http-client";
import {
	patientSubBenefitsCoverageErrorSchema,
	patientSubBenefitsCoverageSchema,
	type PatientSubBenefitsCoverageResponse,
} from "../../schemas/claims-and-preAuths/eligibility/sub-benefits";
import { createQueryString, createRequestHeaders } from "./request-utils";
import type { FacilityScopedEligibilityRequestOptions } from "./types";

/**
 * Parameters for retrieving the patient's sub-benefit coverage.
 */
export interface GetPatientSubBenefitsCoverageParams
	extends FacilityScopedEligibilityRequestOptions {
	/**
	 * Patient's Client Registry (CR) identifier.
	 *
	 * Serialized as the required `patient_id` query parameter.
	 */
	patientId: string;

	/**
	 * Optional parent benefit code used to narrow the returned sub-benefits.
	 *
	 * Serialized as `parent_benefit_code`. Use a `parentBenefitCode` returned by
	 * the parent-benefits endpoint. Example: `SHA-19`.
	 */
	parentBenefitCode?: string;

	/**
	 * Optional comma-separated list of fields to include in the response.
	 *
	 * Serialized as `fields`. Example: `code,name,tariff`. The reference defines
	 * this as a string and does not publish a closed list of accepted field
	 * names, so the SDK preserves the string contract rather than inventing a
	 * restrictive union type.
	 */
	fields?: string;
}

/**
 * Retrieves the sub-benefits available beneath a patient's parent benefits.
 *
 * This function calls `GET /api/v1/patients/sub-benefits`. Sub-benefits are the
 * middle level of the benefit hierarchy: parent benefit → sub-benefit →
 * intervention. They expose coverage, policy, access-point, intervention
 * combination, package combination, and parent-benefit metadata.
 *
 * Pass `parentBenefitCode` to narrow the result to sub-benefits underneath one
 * parent benefit returned by {@link getPatientBenefitsCoverage}. Omit it to
 * retrieve sub-benefits across the patient's parent-benefit coverage, subject
 * to server-side pagination. The workflow documentation explicitly says there
 * is no `service_type` query parameter for this endpoint; accordingly, this SDK
 * does not expose one.
 *
 * The client's `facility` is sent by default. Pass `params.facility` to use a
 * different facility for this call.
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
 * @param params - Bearer token, patient CR identifier, optional parent-benefit
 * filter, optional field selection, optional facility context, optional headers,
 * and optional abort signal.
 * @returns A paginated response whose `results` entries contain sub-benefit
 * coverage objects.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 *
 * @example
 * ```ts
 * const subBenefits = await client.claimsAndPreAuths.eligibility
 *   .getPatientSubBenefitsCoverage({
 *     accessToken: token.access_token,
 *     patientId: "CR2594484249725-2",
 *     parentBenefitCode: "SHA-19",
 *     facility: {
 *       id: "FID-47-115307-8",
 *       type: "fr-code",
 *     },
 *   });
 *
 * for (const subBenefit of subBenefits.results ?? []) {
 *   console.log(subBenefit.code, subBenefit.name);
 * }
 * ```
 */
export async function getPatientSubBenefitsCoverage(
	http: HttpClient,
	params: GetPatientSubBenefitsCoverageParams,
): Promise<PatientSubBenefitsCoverageResponse> {
	const queryString = createQueryString([
		["patient_id", params.patientId],
		["parent_benefit_code", params.parentBenefitCode],
		["fields", params.fields],
	]);

	return http.request(
		`/api/v1/patients/sub-benefits${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			signal: params.signal,
		},
		patientSubBenefitsCoverageSchema,
		patientSubBenefitsCoverageErrorSchema,
	);
}
