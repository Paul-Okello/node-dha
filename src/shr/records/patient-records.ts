import type { HttpClient } from "../../core/http-client";
import { createQueryString } from "../../core/query-string";
import {
	getPatientRecordsErrorSchema,
	patientRecordsResponseSchema,
	type PatientRecordsResponse,
} from "../../schemas/shr/records";
import type { ShrResourceType } from "../../schemas/shr/shared";
import { createHeaders } from "../shared/request-utils";
import type { ShrRequestOptions } from "../shared/types";

/**
 * Media types accepted by the patient-records read.
 *
 * `application/fhir+json` is the documented default. `application/json` returns the
 * plain JSON shape.
 */
export const patientRecordsMediaTypes = [
	"application/fhir+json",
	"application/json",
] as const;

/**
 * Union of the media types accepted by the patient-records read.
 */
export type PatientRecordsMediaType = (typeof patientRecordsMediaTypes)[number];

/**
 * Parameters for reading a patient's clinical records from the Shared Health Record.
 */
export interface GetPatientRecordsParams extends ShrRequestOptions {
	/**
	 * Per-visit consent token issued on verification, or refreshed for an open visit.
	 *
	 * Sent as the `X-Consent-Token` header.
	 */
	consentToken: string;

	/**
	 * Client Registry (CR) identifier of the patient whose records are read.
	 *
	 * Serialized as `cr_id`.
	 */
	crId: string;

	/**
	 * Health Worker Registry identifier of the requesting practitioner.
	 *
	 * Serialized as `practitioner_id`.
	 */
	practitionerId: string;

	/**
	 * Resource types to return. The list must not be empty, and fewer types make the
	 * read faster.
	 *
	 * Serialized as a comma-separated `resources` query parameter.
	 */
	resources: readonly [ShrResourceType, ...ShrResourceType[]];

	/**
	 * Filter to one resource instance by its FHIR logical identifier.
	 *
	 * Serialized as the `_id` query parameter.
	 */
	resourceId?: string;

	/**
	 * Pagination token from a previous response. Omit it for the first page.
	 *
	 * Serialized as `page_token`.
	 */
	pageToken?: string;

	/**
	 * Response media type. Defaults to `application/fhir+json`, the documented
	 * default, rather than the HTTP client's plain JSON default.
	 *
	 * Sent as the `Accept` header.
	 */
	accept?: PatientRecordsMediaType;
}

/**
 * Fetches a patient's clinical records from the Shared Health Record.
 *
 * This function calls `GET /api/v1/shr/patient-records`. The response is the FHIR
 * search result that DHA returns, passed through unchanged, so the SDK does not type
 * its resources. Any extra FHIR search parameters are not supported by this function.
 * Use `queryObservations` or `queryServiceRequests` for typed FHIR `searchset`
 * results.
 *
 * Documented success status: `200`.
 * Documented error statuses: `400` (missing identifiers or consent token), `401`,
 * `403` (token invalid or expired, or tenant context missing), `404` (patient not
 * found), and `500`. Error responses use the `{ error, message, trace_id }` object
 * shape.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, patient and practitioner identifiers,
 * resource types, optional paging and media type, and an optional abort signal.
 * @returns The records as returned by DHA.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function getPatientRecords(
	http: HttpClient,
	params: GetPatientRecordsParams,
): Promise<PatientRecordsResponse> {
	const queryString = createQueryString([
		["cr_id", params.crId],
		["practitioner_id", params.practitionerId],
		["resources", params.resources.join(",")],
		["_id", params.resourceId],
		["page_token", params.pageToken],
	]);

	return http.request(
		`/api/v1/shr/patient-records${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createHeaders(
				[
					["Accept", params.accept ?? "application/fhir+json"],
					["X-Consent-Token", params.consentToken],
				],
				params.headers,
			),
			signal: params.signal,
		},
		patientRecordsResponseSchema,
		getPatientRecordsErrorSchema,
	);
}
