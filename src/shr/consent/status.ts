import type { HttpClient } from "../../core/http-client";
import {
	consentStatusResponseSchema,
	getConsentStatusErrorSchema,
	type ConsentStatusResponse,
} from "../../schemas/shr/consent";
import type { ShrRequestOptions } from "../shared/types";

/**
 * Parameters for polling the status of a consent request.
 */
export interface GetConsentStatusParams extends ShrRequestOptions {
	/**
	 * Consent identifier returned by the consent request.
	 *
	 * Sent as the `consent_id` path parameter.
	 */
	consentId: string;
}

/**
 * Returns the current status of a consent request.
 *
 * This function calls `GET /api/v1/shr/consents/{consent_id}/status`. Poll it while
 * the patient completes the OTP step. Once the consent is approved, the response also
 * carries `visit_id`. Documented success status: `200`. Documented error statuses:
 * `400`, `401`, `403`, and `500`, all using the `{ error, message, trace_id }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent identifier, and an optional abort signal.
 * @returns The validated consent status.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function getConsentStatus(
	http: HttpClient,
	params: GetConsentStatusParams,
): Promise<ConsentStatusResponse> {
	return http.request(
		`/api/v1/shr/consents/${encodeURIComponent(params.consentId)}/status`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		consentStatusResponseSchema,
		getConsentStatusErrorSchema,
	);
}
