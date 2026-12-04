import type { HttpClient } from "../../core/http-client";
import type {
	ConsentRequestResponse,
	ConsentStatusResponse,
	ConsentVerificationResponse,
	OpenVisitsResponse,
	OtpResendResponse,
	VisitClosureResponse,
	VisitConsentRefreshResponse,
} from "../../schemas/shr/consent";
import {
	closeVisit,
	listOpenVisits,
	refreshVisitConsent,
	type CloseVisitParams,
	type ListOpenVisitsParams,
	type RefreshVisitConsentParams,
} from "./visits";
import { requestConsent, type RequestConsentParams } from "./request";
import { resendConsentOtp, type ResendConsentOtpParams } from "./otp";
import { getConsentStatus, type GetConsentStatusParams } from "./status";
import { verifyConsent, type VerifyConsentParams } from "./verify";

/**
 * Typed client for the Shared Health Record consent lifecycle.
 *
 * The class groups the seven consent operations documented in the SHR Consent
 * section: requesting consent, verifying it with a one-time password, polling its
 * status, resending the OTP, refreshing the token of an open visit, closing the
 * visit, and listing open visits.
 *
 * Like the other clients, it does not store bearer tokens. Pass `access_token` from
 * `client.auth.authenticate()` into each operation. The per-visit consent token is
 * separate. `verifyConsent` issues it, `refreshVisitConsent` replaces it, and the
 * records operations send it in the `X-Consent-Token` header.
 *
 * Instances are normally created through `DhaClient` and accessed as
 * `client.shr.consent`.
 */
export class Consent {
	constructor(private readonly http: HttpClient) {}

	/**
	 * Requests patient consent for an SHR visit.
	 *
	 * Check for an open visit first with {@link Consent.listOpenVisits}. A patient
	 * with an open visit at the facility cannot start another, and that case is
	 * reported as `409`.
	 *
	 * The request has three routes. A standard request asks the patient directly, and
	 * DHA sends an OTP. An emergency request is approved immediately and returns
	 * `visit_id` and `consent_token`. A dependant request names a representative, who
	 * receives the OTP in place of the patient.
	 *
	 * This method calls `POST /api/v1/shr/consents`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing or invalid fields), `401`, `403`
	 * (tenant context required), `409` (an open visit already exists), and `500`.
	 * Error responses use the `{ error, message, trace_id }` object shape, which is
	 * available as `DhaApiError.parsedError` when validation succeeds.
	 *
	 * @param params - Bearer token, patient and facility identifiers, visit type,
	 * requester, the route-specific fields, optional headers, and optional abort
	 * signal.
	 * @returns The validated consent request outcome.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 *
	 * @example
	 * ```ts
	 * const consent = await client.shr.consent.requestConsent({
	 *   accessToken: token.access_token,
	 *   crId: "CR08244412xxx-5",
	 *   facilityId: "FID-47-115477-9",
	 *   visitType: "OP",
	 *   practitionerId: "PUID-0000443-3",
	 *   requestedBy: "Dr. Job",
	 * });
	 *
	 * console.log(consent.consent_id, consent.otp_record);
	 * ```
	 */
	async requestConsent(
		params: RequestConsentParams,
	): Promise<ConsentRequestResponse> {
		return requestConsent(this.http, params);
	}

	/**
	 * Verifies patient consent with the one-time password, or records a refusal.
	 *
	 * An approval sends `otp` and `otpRecord`. It opens a visit and returns
	 * `visit_id` and `consent_token`. The same operation completes an OTP-gated visit
	 * closure, using the `otp_record` returned by {@link Consent.closeVisit} and
	 * returning `end_date`.
	 *
	 * A refusal sends `consentDecision: "Reject"` and a `rejectionReason`. No token is
	 * issued, and the refusal stays on the audit trail.
	 *
	 * This method calls `POST /api/v1/shr/consents/{consent_id}/verify`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400`, `401`, `403`, `409` (the consent was already
	 * approved or rejected), and `500`. Error responses use the
	 * `{ error, message, trace_id }` object shape.
	 *
	 * @param params - Bearer token, consent identifier, and either the OTP fields or
	 * the refusal fields, plus any optional capture details.
	 * @returns The validated verification outcome.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 *
	 * @example
	 * ```ts
	 * const verified = await client.shr.consent.verifyConsent({
	 *   accessToken: token.access_token,
	 *   consentId: consent.consent_id!,
	 *   otp: "90701",
	 *   otpRecord: consent.otp_record!,
	 * });
	 *
	 * const consentToken = verified.consent_token;
	 * ```
	 */
	async verifyConsent(
		params: VerifyConsentParams,
	): Promise<ConsentVerificationResponse> {
		return verifyConsent(this.http, params);
	}

	/**
	 * Returns the current status of a consent request.
	 *
	 * Poll this operation while the patient completes the OTP step. Once the consent
	 * is approved, the response also carries `visit_id`, which is needed to refresh
	 * the token or close the visit.
	 *
	 * This method calls `GET /api/v1/shr/consents/{consent_id}/status`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing consent id), `401`, `403` (tenant
	 * context required), and `500`. Error responses use the
	 * `{ error, message, trace_id }` object shape.
	 *
	 * @param params - Bearer token, consent identifier, and an optional abort signal.
	 * @returns The validated consent status.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async getConsentStatus(
		params: GetConsentStatusParams,
	): Promise<ConsentStatusResponse> {
		return getConsentStatus(this.http, params);
	}

	/**
	 * Resends the OTP of a pending consent request.
	 *
	 * The response carries a fresh `otp_record`. Verify with that value, not the
	 * original one, because the earlier value no longer applies.
	 *
	 * This method calls `POST /api/v1/shr/consents/{consent_id}/resend-otp`. The
	 * reference publishes no example response for it.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing consent id), `401`, `403` (tenant
	 * context required), and `500`. Error responses use the
	 * `{ error, message, trace_id }` object shape.
	 *
	 * @param params - Bearer token, consent identifier, and an optional abort signal.
	 * @returns The validated OTP resend outcome.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async resendConsentOtp(
		params: ResendConsentOtpParams,
	): Promise<OtpResendResponse> {
		return resendConsentOtp(this.http, params);
	}

	/**
	 * Refreshes the consent token of an open visit.
	 *
	 * Use it when a token has expired but the visit is still open. The response
	 * replaces the previous token, which should then be discarded. A closed visit
	 * cannot be refreshed.
	 *
	 * This method calls `POST /api/v1/shr/visits/{visit_id}/refresh`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing visit id), `401`, `403` (tenant
	 * context required), and `500`. Error responses use the
	 * `{ error, message, trace_id }` object shape.
	 *
	 * @param params - Bearer token, visit identifier, and an optional abort signal.
	 * @returns The validated refresh outcome, including the replacement token.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async refreshVisitConsent(
		params: RefreshVisitConsentParams,
	): Promise<VisitConsentRefreshResponse> {
		return refreshVisitConsent(this.http, params);
	}

	/**
	 * Closes an SHR visit once the encounter is complete.
	 *
	 * A normal closure sends an OTP to whoever gave consent. The response then carries
	 * `otp_record`, which is completed by calling {@link Consent.verifyConsent} with
	 * the patient's password. Where OTP-gated closure is switched off, or consent came
	 * from a healthcare proxy, the visit closes immediately and the response carries
	 * `end_date`.
	 *
	 * For a patient who cannot consent to the closure, such as an unconscious or
	 * deceased patient, pass `patientIncapable: 1` and an `incapacityReason`. The visit
	 * closes at once, with no OTP.
	 *
	 * This method calls `POST /api/v1/shr/visits/{visit_id}/close`. Closing makes the
	 * consent token impossible to refresh.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing visit id), `401`, `403` (tenant context
	 * required), and `500`. Error responses use the `{ error, message, trace_id }`
	 * object shape.
	 *
	 * @param params - Bearer token, visit identifier, and the optional incapable-patient
	 * fields. Omit the optional fields for a normal closure.
	 * @returns The validated closure outcome.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 *
	 * @example
	 * ```ts
	 * const closure = await client.shr.consent.closeVisit({
	 *   accessToken: token.access_token,
	 *   visitId: visit.visit_id,
	 * });
	 *
	 * if (closure.otp_record) {
	 *   await client.shr.consent.verifyConsent({
	 *     accessToken: token.access_token,
	 *     consentId: closure.consent_id!,
	 *     otp: performerOtp,
	 *     otpRecord: closure.otp_record,
	 *   });
	 * }
	 * ```
	 */
	async closeVisit(params: CloseVisitParams): Promise<VisitClosureResponse> {
		return closeVisit(this.http, params);
	}

	/**
	 * Lists visits at a facility that still hold an open consent.
	 *
	 * Call it before requesting fresh consent. If the patient already has an open
	 * visit here, refresh its token with {@link Consent.refreshVisitConsent} instead of
	 * sending the patient through another OTP. The response carries visit identifiers
	 * only.
	 *
	 * The reference documents both an empty `visits` array and a `404` for a patient
	 * with no open visit. An empty array is returned as a success. A `404` throws a
	 * `DhaApiError` whose `status` is `404`, so both cases must be handled.
	 *
	 * This method calls `GET /api/v1/shr/open-visits`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing identifiers), `401`, `403` (tenant
	 * context required), `404` (no open visit, so request fresh consent), and `500`.
	 * Error responses use the `{ error, message, trace_id }` object shape.
	 *
	 * @param params - Bearer token, patient CR identifier, facility FR code, and an
	 * optional abort signal.
	 * @returns The validated list of open visits.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async listOpenVisits(
		params: ListOpenVisitsParams,
	): Promise<OpenVisitsResponse> {
		return listOpenVisits(this.http, params);
	}
}
