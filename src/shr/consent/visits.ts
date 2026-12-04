import type { HttpClient } from "../../core/http-client";
import { createQueryString } from "../../core/query-string";
import {
	closeVisitErrorSchema,
	listOpenVisitsErrorSchema,
	openVisitsResponseSchema,
	refreshVisitConsentErrorSchema,
	visitClosureResponseSchema,
	visitConsentRefreshResponseSchema,
	type OpenVisitsResponse,
	type VisitClosureResponse,
	type VisitConsentRefreshResponse,
} from "../../schemas/shr/consent";
import type { ShrRequestOptions } from "../shared/types";

/**
 * Parameters for refreshing the consent token of an open visit.
 */
export interface RefreshVisitConsentParams extends ShrRequestOptions {
	/**
	 * Identifier of the open visit.
	 *
	 * Sent as the `visit_id` path parameter.
	 */
	visitId: string;
}

/**
 * Fields shared by every close-visit request.
 */
export interface CloseVisitBase extends ShrRequestOptions {
	/**
	 * Identifier of the visit to close.
	 *
	 * Sent as the `visit_id` path parameter.
	 */
	visitId: string;
}

/**
 * A normal closure. The request has no body.
 *
 * The visit closes only after its closure OTP is verified, unless OTP-gated
 * closure is switched off or the consent came from a healthcare proxy. In those
 * cases the response carries `end_date` instead.
 */
export interface NormalClosure {
	patientIncapable?: 0;
	incapacityReason?: undefined;
}

/**
 * A closure for a patient who cannot consent to it, such as an unconscious or
 * deceased patient. The visit closes immediately, and no OTP is sent or required.
 */
export interface IncapableClosure {
	/**
	 * Set to `1` when the patient cannot consent to closing the visit.
	 *
	 * Serialized as `patient_incapable`.
	 */
	patientIncapable: 1;

	/**
	 * Why the patient cannot consent to the closure.
	 *
	 * Serialized as `incapacity_reason`. Required when `patientIncapable` is `1`.
	 */
	incapacityReason: string;
}

/**
 * Parameters for closing an SHR visit.
 *
 * Omit the body for a normal closure. Set `patientIncapable` to `1` with an
 * incapacity reason to close immediately for a patient who cannot consent.
 */
export type CloseVisitParams = CloseVisitBase &
	(NormalClosure | IncapableClosure);

/**
 * Parameters for listing visits with an open consent at a facility.
 */
export interface ListOpenVisitsParams extends ShrRequestOptions {
	/**
	 * Client Registry (CR) identifier of the patient.
	 *
	 * Serialized as the `patient_id` query parameter.
	 */
	patientId: string;

	/**
	 * Facility Registry (FR) code of the facility the visits belong to.
	 *
	 * Serialized as the `facility_id` query parameter.
	 */
	facilityId: string;
}

/**
 * Refreshes the consent token of an open visit.
 *
 * This function calls `POST /api/v1/shr/visits/{visit_id}/refresh`. Use it when a
 * token has expired but the visit is still open. The returned token replaces the old
 * one. Closed visits cannot be refreshed. Documented success status: `200`.
 * Documented error statuses: `400`, `401`, `403`, and `500`, all using the
 * `{ error, message, trace_id }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, visit identifier, and an optional abort signal.
 * @returns The validated refresh outcome, including the replacement token.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function refreshVisitConsent(
	http: HttpClient,
	params: RefreshVisitConsentParams,
): Promise<VisitConsentRefreshResponse> {
	return http.request(
		`/api/v1/shr/visits/${encodeURIComponent(params.visitId)}/refresh`,
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		visitConsentRefreshResponseSchema,
		refreshVisitConsentErrorSchema,
	);
}

/**
 * Closes an SHR visit once the encounter is complete.
 *
 * This function calls `POST /api/v1/shr/visits/{visit_id}/close`. The consent token
 * cannot be refreshed after closure. A normal closure returns `otp_record`, which is
 * completed by verifying the closure OTP with `verifyConsent`. An immediate closure
 * returns `end_date`. Documented success status: `200`. Documented error statuses:
 * `400`, `401`, `403`, and `500`, all using the `{ error, message, trace_id }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, visit identifier, and the optional incapable-patient
 * fields.
 * @returns The validated closure outcome.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function closeVisit(
	http: HttpClient,
	params: CloseVisitParams,
): Promise<VisitClosureResponse> {
	return http.request(
		`/api/v1/shr/visits/${encodeURIComponent(params.visitId)}/close`,
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: params.headers,
			body:
				params.patientIncapable === 1
					? {
							patient_incapable: 1,
							incapacity_reason: params.incapacityReason,
						}
					: undefined,
			signal: params.signal,
		},
		visitClosureResponseSchema,
		closeVisitErrorSchema,
	);
}

/**
 * Lists visits at a facility that still hold an open consent.
 *
 * This function calls `GET /api/v1/shr/open-visits`. Call it before requesting fresh
 * consent. If a visit is open, refresh its token with `refreshVisitConsent` instead.
 * The response carries visit identifiers only.
 *
 * The reference documents both an empty `visits` array and a `404` for a patient
 * with no open visit. An empty array is returned as a success. A `404` is thrown as
 * a `DhaApiError` with status `404`. Handle both.
 *
 * Documented success status: `200`. Documented error statuses: `400`, `401`, `403`,
 * `404`, and `500`, all using the `{ error, message, trace_id }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, patient CR identifier, facility FR code, and an
 * optional abort signal.
 * @returns The validated list of open visits.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function listOpenVisits(
	http: HttpClient,
	params: ListOpenVisitsParams,
): Promise<OpenVisitsResponse> {
	const queryString = createQueryString([
		["patient_id", params.patientId],
		["facility_id", params.facilityId],
	]);

	return http.request(
		`/api/v1/shr/open-visits${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		openVisitsResponseSchema,
		listOpenVisitsErrorSchema,
	);
}
