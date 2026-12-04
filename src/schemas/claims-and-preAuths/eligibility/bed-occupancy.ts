import { z } from "zod";
import { standardEligibilityErrorSchema } from "./shared";

/**
 * Bed capacity and active inpatient-visit counts grouped by ward type.
 *
 * The API reference lists these fields but does not explicitly mark them as
 * required, so the schema validates their types when present without claiming
 * undocumented requiredness.
 */
export const bedOccupancyRateSchema = z.looseObject({
	total_number_of_bed: z.number().int().optional(),
	number_of_normal_bed: z.number().int().optional(),
	number_of_icu_bed: z.number().int().optional(),
	number_of_hdu_bed: z.number().int().optional(),
	number_of_dialysis_bed: z.number().int().optional(),
	number_of_baby_cot: z.number().int().optional(),
	total_ip_visits: z.number().int().optional(),
	normal_ip_visits: z.number().int().optional(),
	icu_visits: z.number().int().optional(),
	hdu_visits: z.number().int().optional(),
	dialysis_visits: z.number().int().optional(),
	newborn_visits: z.number().int().optional(),
});

/**
 * Success response returned by `GET /facilities/{facilityCode}/beds/occupancy`.
 */
export const facilityBedOccupancySchema = z.looseObject({
	bed_occupancy_rate: bedOccupancyRateSchema.optional(),
	bp_level: z.string().optional(),
	name: z.string().optional(),
});

/**
 * Error statuses documented for the facility bed occupancy operation.
 */
export const facilityBedOccupancyErrorStatuses = [400, 401, 403] as const;

/**
 * Union of error statuses documented for the facility bed occupancy operation.
 */
export type FacilityBedOccupancyErrorStatus =
	(typeof facilityBedOccupancyErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the
 * facility bed occupancy operation.
 *
 * The `satisfies` constraint gives compile-time exhaustiveness: adding a
 * documented status without adding its description, or documenting a
 * description for an unsupported status, is a type error.
 */
export const facilityBedOccupancyErrorDescriptions = {
	400: "Bad Request - Missing facility code or upstream lookup failed",
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - Not enough permissions",
} as const satisfies Record<FacilityBedOccupancyErrorStatus, string>;

/**
 * Endpoint-specific error-body schema.
 *
 * The Afya Connect reference documents a standard error body for this operation:
 * optional string `error` and `message` properties. The schema implementation is
 * shared because the upstream contract is standard, while this endpoint-specific
 * alias keeps the operation boundary explicit and allows the endpoint to diverge
 * later without changing the other contracts.
 */
export const facilityBedOccupancyErrorSchema = standardEligibilityErrorSchema;

export type BedOccupancyRate = z.infer<typeof bedOccupancyRateSchema>;

export type FacilityBedOccupancyResponse = z.infer<
	typeof facilityBedOccupancySchema
>;

export type FacilityBedOccupancyErrorResponse = z.infer<
	typeof facilityBedOccupancyErrorSchema
>;
