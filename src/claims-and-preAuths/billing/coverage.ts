import type { HttpClient } from "../../core/http-client";
import {
	effectiveCoverageSchema,
	setEffectiveCoverageErrorSchema,
	type EffectiveCoverageResponse,
} from "../../schemas/claims-and-preAuths/billing/coverage";
import { createRequestHeaders } from "../shared/request-utils";
import type { FacilityScopedClaimsRequestOptions } from "../shared/types";

/**
 * Parameters for setting the effective POMSF cover of a visit.
 */
export interface SetEffectiveCoverageParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Consent token for the visit whose coverage is being set.
	 *
	 * Serialized as `consent_token`.
	 */
	consentToken: string;

	/**
	 * POMSF policy number of the cover to bill the visit against.
	 *
	 * Serialized as `policy_number`. Read it from the eligibility response by
	 * selecting the scheme in `schemes[]` whose `schemeName` is the POMSF cover,
	 * then taking `policy.number` from that scheme object.
	 */
	policyNumber: string;

	/**
	 * Client Registry (CR) number of the POMSF principal whose cover is applied.
	 *
	 * Serialized as `principal_cr_id`. This is the principal member, not
	 * necessarily the patient.
	 */
	principalCrId: string;
}

/**
 * Sets the effective POMSF cover that a visit is billed against.
 *
 * This function calls `POST /api/v1/authorizations/covers`. Documented success
 * status: `200`. Documented error statuses: `400`, `403`, and `500`, all using
 * the standard `{ error, message }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, policy number, principal CR
 * number, optional facility context, and an optional abort signal.
 * @returns The validated coverage selection that was applied.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function setEffectiveCoverage(
	http: HttpClient,
	params: SetEffectiveCoverageParams,
): Promise<EffectiveCoverageResponse> {
	return http.request(
		"/api/v1/authorizations/covers",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				policy_number: params.policyNumber,
				principal_cr_id: params.principalCrId,
			},
			signal: params.signal,
		},
		effectiveCoverageSchema,
		setEffectiveCoverageErrorSchema,
	);
}
