import type { HttpClient } from "../../core/http-client";
import {
	rejectAuthorizationErrorSchema,
	rejectAuthorizationResponseSchema,
	type RejectAuthorizationResponse,
} from "../../schemas/consent/authorizations";
import { createRequestHeaders } from "../shared/request-utils";
import type { FacilityScopedConsentRequestOptions } from "../shared/types";

/**
 * Parameters for rejecting a pending biometrics authorization.
 */
export interface RejectAuthorizationParams
	extends FacilityScopedConsentRequestOptions {
	/**
	 * Consent token returned when the authorization was created.
	 */
	consentToken: string;
}

/**
 * Rejects an authorization stuck in `PENDING`, allowing a new authorization to
 * be created for the same context.
 *
 * This function calls `POST /api/v1/claims/authorizations/{consent_token}/reject`.
 *
 * Documented success status: `200`.
 * Documented error statuses: `400` (validation failed), `403` (forbidden), and
 * `500` (server error).
 */
export async function rejectAuthorization(
	http: HttpClient,
	params: RejectAuthorizationParams,
): Promise<RejectAuthorizationResponse> {
	const encodedToken = encodeURIComponent(params.consentToken);

	return http.request(
		`/api/v1/claims/authorizations/${encodedToken}/reject`,
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			signal: params.signal,
		},
		rejectAuthorizationResponseSchema,
		rejectAuthorizationErrorSchema,
	);
}
