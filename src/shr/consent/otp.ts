import type { HttpClient } from "../../core/http-client";
import {
	otpResendResponseSchema,
	resendConsentOtpErrorSchema,
	type OtpResendResponse,
} from "../../schemas/shr/consent";
import type { ShrRequestOptions } from "../shared/types";

/**
 * Parameters for resending the OTP of a pending consent request.
 */
export interface ResendConsentOtpParams extends ShrRequestOptions {
	/**
	 * Consent identifier returned by the consent request.
	 *
	 * Sent as the `consent_id` path parameter.
	 */
	consentId: string;
}

/**
 * Asks DHA to resend the OTP of a pending consent request.
 *
 * This function calls `POST /api/v1/shr/consents/{consent_id}/resend-otp`. The
 * response carries a fresh `otp_record`. Verify the consent with that value, not
 * with the one from the original request. The reference publishes no example
 * response for this operation.
 *
 * Documented success status: `200`. Documented error statuses: `400`, `401`, `403`,
 * and `500`, all using the `{ error, message, trace_id }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent identifier, and an optional abort signal.
 * @returns The validated OTP resend outcome, including the new `otp_record`.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function resendConsentOtp(
	http: HttpClient,
	params: ResendConsentOtpParams,
): Promise<OtpResendResponse> {
	return http.request(
		`/api/v1/shr/consents/${encodeURIComponent(params.consentId)}/resend-otp`,
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		otpResendResponseSchema,
		resendConsentOtpErrorSchema,
	);
}
