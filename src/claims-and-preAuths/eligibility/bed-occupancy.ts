import type { HttpClient } from "../../core/http-client";
import {
	facilityBedOccupancyErrorSchema,
	facilityBedOccupancySchema,
	type FacilityBedOccupancyResponse,
} from "../../schemas/claims-and-preAuths/eligibility/bed-occupancy";
import type { EligibilityRequestOptions } from "./types";

/**
 * Parameters for the facility bed occupancy lookup.
 */
export interface GetFacilityBedOccupancyParams
	extends EligibilityRequestOptions {
	/**
	 * Facility Registry (FR) code identifying the facility whose occupancy is
	 * being read.
	 *
	 * This value is interpolated into the path parameter documented as
	 * `facilityCode`. It is URI-encoded by the SDK before the request is sent.
	 *
	 * Example: `FID-47-108521-3`.
	 */
	facilityCode: string;
}

/**
 * Retrieves total bed capacity and current inpatient occupancy for a facility.
 *
 * This function calls `GET /api/v1/facilities/{facilityCode}/beds/occupancy`.
 * The response is intended to be time-sensitive operational data: occupancy can
 * change whenever a patient is admitted, transferred, or discharged. Read it
 * close to the admission or ward-allocation decision rather than relying on a
 * stale cached copy.
 *
 * The endpoint identifies the facility through the path. The reference does not
 * document `X-Facility-Id` or `X-Facility-Id-Type` for this operation, so this
 * parameter type deliberately does not accept a `facility` context object. The
 * client's facility is still sent with the request.
 *
 * Documented success status: `200`.
 *
 * Documented error statuses: `400` (missing facility code or upstream lookup
 * failed), `401` (invalid or missing authentication token), and `403` (not
 * enough permissions). Error responses use the standard documented object
 * shape with optional string `error` and `message` properties. The parsed
 * body is available as `DhaApiError.parsedError`, while the original
 * unmodified payload remains available as `DhaApiError.responseBody`.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, path parameter, optional headers, and optional
 * abort signal.
 * @returns The validated facility name, business-partner / KEPH level, and bed
 * occupancy counts grouped by ward type.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 *
 * @example
 * ```ts
 * const occupancy = await client.claimsAndPreAuths.eligibility
 *   .getFacilityBedOccupancy({
 *     accessToken: token.access_token,
 *     facilityCode: "FID-47-108521-3",
 *   });
 *
 * console.log(occupancy.bed_occupancy_rate?.total_number_of_bed);
 * console.log(occupancy.bed_occupancy_rate?.icu_visits);
 * ```
 */
export async function getFacilityBedOccupancy(
	http: HttpClient,
	params: GetFacilityBedOccupancyParams,
): Promise<FacilityBedOccupancyResponse> {
	const facilityCode = encodeURIComponent(params.facilityCode);

	return http.request(
		`/api/v1/facilities/${facilityCode}/beds/occupancy`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		facilityBedOccupancySchema,
		facilityBedOccupancyErrorSchema,
	);
}
