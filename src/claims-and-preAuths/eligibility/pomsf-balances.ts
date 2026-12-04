import type { HttpClient } from "../../core/http-client";
import {
	pomsfBalancesErrorSchema,
	pomsfBalancesSchema,
	type PomsfBalancesResponse,
} from "../../schemas/claims-and-preAuths/eligibility/pomsf-balances";
import { createQueryString, createRequestHeaders } from "./request-utils";
import type { FacilityScopedEligibilityRequestOptions } from "./types";

/**
 * Parameters for retrieving POMSF policy, family-member, and benefit balances.
 */
export interface GetPatientPomsfBalancesParams
	extends FacilityScopedEligibilityRequestOptions {
	/**
	 * Patient's POMSF member number, represented by their CR number.
	 *
	 * Serialized as the required `patient_id` query parameter.
	 */
	patientId: string;

	/**
	 * Optional policy year used to scope the lookup.
	 *
	 * Serialized as `policy_year`. When omitted, the documentation says the
	 * service defaults to the current policy year. Example: `2026`.
	 */
	policyYear?: string;

	/**
	 * Optional principal POMSF member's CR number.
	 *
	 * Serialized as `principal_member_number`. Supply this when the patient is a
	 * dependent drawing against a principal member's policy.
	 */
	principalMemberNumber?: string;
}

/**
 * Retrieves Public Officers Medical Scheme Fund balances for a patient.
 *
 * This function calls `GET /api/v1/patients/pomsf-balances`. The response can
 * include member identity details, family members, member policies, parent
 * benefits, sub-benefits, balances, and policy metadata for the policy year.
 * A principal member holds the policy; dependents draw against the same policy.
 *
 * The workflow guide recommends checking the SHA eligibility response before
 * calling this operation. Because POMSF scheme names may be suffixed (for
 * example `POMSF-047` or `POMSF-SHA`), determine POMSF membership with a prefix
 * check such as `scheme.schemeName?.startsWith("POMSF")` rather than exact
 * string equality.
 *
 * Use `principalMemberNumber` when the patient is a dependent and the lookup
 * must be scoped to the principal member. Use `policyYear` when balances for a
 * specific policy year are required; omit it to use the service's current-policy
 * year default.
 *
 * The client's `facility` is sent by default. Pass `params.facility` to use a
 * different facility for this call.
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
 * @param params - Bearer token, patient member number, optional policy-year and
 * principal-member scoping, optional facility context, optional headers, and an
 * optional abort signal.
 * @returns The validated POMSF member object containing family members,
 * policies, benefits, sub-benefits, and balance metadata.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 *
 * @example
 * ```ts
 * const pomsf = await client.claimsAndPreAuths.eligibility
 *   .getPatientPomsfBalances({
 *     accessToken: token.access_token,
 *     patientId: "CR2594484249725-2",
 *     policyYear: "2026",
 *     facility: {
 *       id: "FID-47-115307-8",
 *       type: "fr-code",
 *     },
 *   });
 *
 * for (const policy of pomsf.memberPolicies ?? []) {
 *   for (const benefit of policy.benefit ?? []) {
 *     console.log(benefit.benefitCode, benefit.balance);
 *   }
 * }
 * ```
 */
export async function getPatientPomsfBalances(
	http: HttpClient,
	params: GetPatientPomsfBalancesParams,
): Promise<PomsfBalancesResponse> {
	const queryString = createQueryString([
		["patient_id", params.patientId],
		["policy_year", params.policyYear],
		["principal_member_number", params.principalMemberNumber],
	]);

	return http.request(
		`/api/v1/patients/pomsf-balances${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			signal: params.signal,
		},
		pomsfBalancesSchema,
		pomsfBalancesErrorSchema,
	);
}
