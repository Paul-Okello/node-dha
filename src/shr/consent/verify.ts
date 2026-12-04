import type { HttpClient } from "../../core/http-client";
import {
	consentVerificationResponseSchema,
	verifyConsentErrorSchema,
	type ConsentVerificationResponse,
} from "../../schemas/shr/consent";
import type { ShrRequestOptions } from "../shared/types";

/**
 * Fields shared by every verify-consent request, whatever its decision.
 */
export interface VerifyConsentBase extends ShrRequestOptions {
	/**
	 * Consent identifier returned by the consent request.
	 *
	 * Sent as the `consent_id` path parameter. Each closure response also returns the
	 * consent identifier of the visit it closes.
	 */
	consentId: string;

	/**
	 * Identifier of the agent or channel performing the verification.
	 *
	 * Serialized as `agent`. When omitted, the reference reads the `X-HIE-HEADER`
	 * request header. Set that header through the `headers` option if you rely on it.
	 */
	agent?: string;

	/**
	 * Latitude where consent was captured.
	 *
	 * Serialized as `geo_lat`. Captured on the Afyayangu channel only.
	 */
	geoLat?: number;

	/**
	 * Longitude where consent was captured.
	 *
	 * Serialized as `geo_lon`. Captured on the Afyayangu channel only.
	 */
	geoLon?: number;

	/**
	 * Distance in kilometres between where consent was captured and the facility.
	 *
	 * Serialized as `geo_distance_km`. Captured on the Afyayangu channel only.
	 */
	geoDistanceKm?: number;
}

/**
 * An approval verified with the one-time password. The same shape completes an
 * OTP-gated visit closure.
 *
 * `otp` and `otpRecord` are both required on the OTP channel. `otpRecord` must be
 * the value from the consent request, or the value from a closure response.
 */
export interface OtpVerification {
	/**
	 * The patient's decision. Omitting it approves the consent. `Approve` and `1`
	 * are the only approving values on this route.
	 *
	 * Serialized as `consent_decision`.
	 */
	consentDecision?: "Approve" | "1";

	/**
	 * One-time password the patient received from DHA.
	 *
	 * Serialized as `otp`.
	 */
	otp: string;

	/**
	 * OTP record reference returned by the consent request, or by a closure.
	 *
	 * Serialized as `otp_record`.
	 */
	otpRecord: string;

	rejectionReason?: never;
}

/**
 * A refusal. No token is issued, and the reason is kept on the audit trail.
 *
 * Refusals do not carry an OTP. Abandoned requests remain `Pending`, so send a
 * refusal to leave an explicit record.
 */
export interface RefusalVerification {
	/**
	 * The patient's decision. `Reject` and `0` refuse the consent.
	 *
	 * Serialized as `consent_decision`.
	 */
	consentDecision: "Reject" | "0";

	/**
	 * Why the patient refused.
	 *
	 * Serialized as `rejection_reason`.
	 */
	rejectionReason: string;

	otp?: never;
	otpRecord?: never;
}

/**
 * Parameters for verifying patient consent with an OTP, or for recording a refusal.
 *
 * The approval branch needs `otp` and `otpRecord`. The refusal branch needs
 * `rejectionReason`. Mixing the two is a compile-time error.
 */
export type VerifyConsentParams = VerifyConsentBase &
	(OtpVerification | RefusalVerification);

/**
 * Verifies patient consent with a one-time password, or records a refusal.
 *
 * This function calls `POST /api/v1/shr/consents/{consent_id}/verify`. An approval
 * opens a visit and returns `visit_id` and `consent_token`, and the token is sent as
 * `X-Consent-Token` on the records operations. The same endpoint also completes an
 * OTP-gated visit closure, which returns `end_date` and no token.
 *
 * Documented success status: `200`. Documented error statuses: `400`, `401`, `403`,
 * `409`, and `500`, all using the `{ error, message, trace_id }` body. A `409` means
 * the consent was already approved or rejected.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent identifier, and either the OTP fields or the
 * refusal fields, plus any optional capture details.
 * @returns The validated verification outcome.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function verifyConsent(
	http: HttpClient,
	params: VerifyConsentParams,
): Promise<ConsentVerificationResponse> {
	return http.request(
		`/api/v1/shr/consents/${encodeURIComponent(params.consentId)}/verify`,
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: params.headers,
			body: {
				agent: params.agent,
				consent_decision: params.consentDecision,
				geo_distance_km: params.geoDistanceKm,
				geo_lat: params.geoLat,
				geo_lon: params.geoLon,
				otp: params.otp,
				otp_record: params.otpRecord,
				rejection_reason: params.rejectionReason,
			},
			signal: params.signal,
		},
		consentVerificationResponseSchema,
		verifyConsentErrorSchema,
	);
}
