import type { HttpClient } from "../../core/http-client";
import {
	patientBenefitInterventionsErrorSchema,
	patientBenefitInterventionsSchema,
	type PatientBenefitInterventionsResponse,
} from "../../schemas/claims-and-preAuths/eligibility/interventions";
import { createQueryString, createRequestHeaders } from "./request-utils";
import type { FacilityScopedEligibilityRequestOptions } from "./types";

/**
 * Parameters for retrieving granular patient benefit interventions.
 *
 * The API reference types every query parameter as a string, including
 * pagination and boolean-like filters. The SDK preserves that contract instead
 * of silently converting values to numbers or booleans.
 */
export interface GetPatientBenefitInterventionsParams
	extends FacilityScopedEligibilityRequestOptions {
	/**
	 * Patient's Client Registry (CR) identifier.
	 *
	 * Serialized as `patient_id`.
	 */
	patientId: string;

	/**
	 * Optional sub-benefit code used to narrow interventions.
	 *
	 * Serialized as `sub_benefit_code`. Example: `SHA-19-SC-13`.
	 */
	subBenefitCode?: string;

	/**
	 * Optional parent intervention code filter.
	 *
	 * Serialized as `parent_intervention`. Example: `SHA-19`.
	 */
	parentIntervention?: string;

	/**
	 * Optional pagination page number as a string.
	 *
	 * Serialized as `page`. The reference explicitly types this as a string.
	 */
	page?: string;

	/**
	 * Optional pagination page size as a string.
	 *
	 * Serialized as `page_size`. The reference explicitly types this as a string.
	 */
	pageSize?: string;

	/**
	 * Optional string flag requesting sub-interventions only.
	 *
	 * Serialized as `sub_interventions`. The documentation example uses `true`,
	 * but still declares the query parameter type as string.
	 */
	subInterventions?: string;

	/**
	 * Optional string flag excluding capitation interventions.
	 *
	 * Serialized as `exclude_capitation`. The documentation example uses `true`,
	 * but still declares the query parameter type as string.
	 */
	excludeCapitation?: string;

	/**
	 * Optional access-point filter.
	 *
	 * Serialized as `access_point`. Example: `OP`.
	 */
	accessPoint?: string;

	/**
	 * Optional search term matched across interventions.
	 *
	 * Serialized as `search`. Example: `consultation`.
	 */
	search?: string;

	/**
	 * Optional intervention code filter.
	 *
	 * Serialized as `code`. Example: `SHA-19-404`.
	 */
	code?: string;
}

/**
 * Retrieves the granular interventions a patient is eligible to receive.
 *
 * This function calls `GET /api/v1/patients/benefits/interventions`.
 * Interventions are the final and most detailed level of the benefit hierarchy:
 * parent benefit → sub-benefit → intervention. They carry billing, tariff,
 * authorization, pre-authorization, age, gender, facility-level, scheme, and
 * usage-frequency metadata that can be used before selecting a billable service.
 *
 * Omitting the optional filters returns all of the patient's benefit
 * interventions, subject to server-side pagination. Supplying `subBenefitCode`,
 * `parentIntervention`, `accessPoint`, `search`, or `code` narrows the result.
 * Pagination and boolean-like filters remain strings because that is the type
 * published by the API reference.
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
 * @param params - Bearer token, patient identifier, optional filters, optional
 * facility context, optional headers, and optional abort signal.
 * @returns A paginated response whose `results` entries contain detailed
 * intervention coverage, tariff, authorization, and pre-authorization metadata.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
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
 *     facility: {
 *       id: "FID-47-115307-8",
 *       type: "fr-code",
 *     },
 *   });
 *
 * for (const intervention of interventions.results ?? []) {
 *   console.log(intervention.code, intervention.name, intervention.needsPreauth);
 * }
 * ```
 */
export async function getPatientBenefitInterventions(
	http: HttpClient,
	params: GetPatientBenefitInterventionsParams,
): Promise<PatientBenefitInterventionsResponse> {
	const queryString = createQueryString([
		["patient_id", params.patientId],
		["sub_benefit_code", params.subBenefitCode],
		["parent_intervention", params.parentIntervention],
		["page", params.page],
		["page_size", params.pageSize],
		["sub_interventions", params.subInterventions],
		["exclude_capitation", params.excludeCapitation],
		["access_point", params.accessPoint],
		["search", params.search],
		["code", params.code],
	]);

	return http.request(
		`/api/v1/patients/benefits/interventions${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			signal: params.signal,
		},
		patientBenefitInterventionsSchema,
		patientBenefitInterventionsErrorSchema,
	);
}
