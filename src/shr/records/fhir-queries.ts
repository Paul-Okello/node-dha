import type { HttpClient } from "../../core/http-client";
import { createQueryString } from "../../core/query-string";
import {
	queryObservationsErrorSchema,
	queryServiceRequestsErrorSchema,
	type ServiceRequestStatus,
} from "../../schemas/shr/records";
import {
	fhirSearchsetBundleSchema,
	type FhirSearchsetBundle,
} from "../../schemas/shr/shared";
import { createHeaders } from "../shared/request-utils";
import type { ShrRequestOptions } from "../shared/types";

/**
 * Parameters for querying a patient's observations with FHIR search.
 */
export interface QueryObservationsParams extends ShrRequestOptions {
	/**
	 * Per-visit consent token issued when the patient's consent was verified.
	 *
	 * Sent as the `X-Consent-Token` header.
	 */
	consentToken: string;

	/**
	 * Practitioner Unique Identifier (PUID) of the clinician making the request.
	 *
	 * Sent as the `X-PUID` header.
	 */
	puid: string;

	/**
	 * Client Registry (CR) identifier of the patient whose observations are read.
	 *
	 * Serialized as the FHIR `subject` query parameter.
	 */
	subject: string;

	/**
	 * Pagination token from the `next` link of a previous response. Omit it for the
	 * first page.
	 *
	 * Serialized as `page_token`.
	 */
	pageToken?: string;
}

/**
 * Parameters for querying referrals with FHIR search.
 *
 * The reference describes this query as not scoped by a per-visit consent token,
 * but its metadata marks `X-Consent-Token` as required. This SDK follows the
 * metadata and requires the token.
 */
export interface QueryServiceRequestsParams extends ShrRequestOptions {
	/**
	 * Per-visit consent token issued on verification, or refreshed for an open visit.
	 *
	 * Sent as the `X-Consent-Token` header.
	 */
	consentToken: string;

	/**
	 * Facility Registry code of the organisation the referral is addressed to.
	 *
	 * Serialized as `performer:Organization`. Filters referrals sent to you.
	 */
	performerOrganization?: string;

	/**
	 * Practitioner identifier of the clinician the referral is addressed to.
	 *
	 * Serialized as `performer:Practitioner`. The reference documents this filter in
	 * its description.
	 */
	performerPractitioner?: string;

	/**
	 * Facility Registry code of the organisation that raised the referral.
	 *
	 * Serialized as `requester:Organization`. Filters referrals you raised.
	 */
	requesterOrganization?: string;

	/**
	 * Practitioner identifier of the clinician who raised the referral.
	 *
	 * Serialized as `requester:Practitioner`. The reference documents this filter in
	 * its description.
	 */
	requesterPractitioner?: string;

	/**
	 * FHIR `ServiceRequest` status to filter by.
	 *
	 * Serialized as `status`.
	 */
	status?: ServiceRequestStatus;

	/**
	 * Number of referrals to return per page.
	 *
	 * Serialized as `count`. The reference types it as an integer.
	 */
	count?: number;

	/**
	 * Pagination token from the `next` link of a previous response.
	 *
	 * Serialized as `page_token`.
	 */
	pageToken?: string;
}

/**
 * Queries a patient's observations with FHIR search.
 *
 * This function calls `GET /api/v1/shr/Observation`. Use it when the broader
 * patient-records read returns too much data. The result is a FHIR `searchset`
 * bundle with a stable pagination token. Continue paging with the `next` link's
 * `page_token`.
 *
 * The read is scoped by consent exactly as patient-records is. The clinician is
 * identified separately through `X-PUID`.
 *
 * Documented success status: `200`.
 * Documented error statuses: `400` (missing subject, consent token or PUID, or the
 * token is not valid for this patient), `401`, `403` (tenant context required), and
 * `500`. Error responses use the `{ error, message, trace_id }` object shape.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, PUID, patient subject, optional page
 * token, and an optional abort signal.
 * @returns The validated FHIR `searchset` bundle.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function queryObservations(
	http: HttpClient,
	params: QueryObservationsParams,
): Promise<FhirSearchsetBundle> {
	const queryString = createQueryString([
		["subject", params.subject],
		["page_token", params.pageToken],
	]);

	return http.request(
		`/api/v1/shr/Observation${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createHeaders(
				[
					["X-Consent-Token", params.consentToken],
					["X-PUID", params.puid],
				],
				params.headers,
			),
			signal: params.signal,
		},
		fhirSearchsetBundleSchema,
		queryObservationsErrorSchema,
	);
}

/**
 * Queries referrals with FHIR search.
 *
 * This function calls `GET /api/v1/shr/ServiceRequest`. Filter by
 * `performerOrganization` to find referrals addressed to your facility, or by
 * `requesterOrganization` to track referrals you raised. Referrals are written to the
 * record as `ServiceRequest` entries in a submitted bundle.
 *
 * Documented success status: `200`.
 * Documented error statuses: `400` (upstream rejected the query), `401`, `403` (tenant
 * context required), and `500`. Error responses use the `{ error, message, trace_id }`
 * object shape.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, optional filters and paging, and an
 * optional abort signal.
 * @returns The validated FHIR `searchset` bundle of referrals.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function queryServiceRequests(
	http: HttpClient,
	params: QueryServiceRequestsParams,
): Promise<FhirSearchsetBundle> {
	const queryString = createQueryString([
		["performer:Organization", params.performerOrganization],
		["performer:Practitioner", params.performerPractitioner],
		["requester:Organization", params.requesterOrganization],
		["requester:Practitioner", params.requesterPractitioner],
		["status", params.status],
		["count", params.count === undefined ? undefined : String(params.count)],
		["page_token", params.pageToken],
	]);

	return http.request(
		`/api/v1/shr/ServiceRequest${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createHeaders(
				[["X-Consent-Token", params.consentToken]],
				params.headers,
			),
			signal: params.signal,
		},
		fhirSearchsetBundleSchema,
		queryServiceRequestsErrorSchema,
	);
}
