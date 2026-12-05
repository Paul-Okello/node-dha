import { numericLike } from "../../shared/numeric";
import { z } from "zod";
import { detailedEligibilityErrorSchema } from "./shared";

/**
 * Usage within an intermediate utilization period.
 */
export const intermediatePeriodUsageSchema = z.looseObject({
	individualMaxDuringPeriod: z.number().int().optional(),
	individualUtilisedDuringPeriod: z.number().int().optional(),
	lastUsageDate: z.string().optional(),
	period: z.string().optional(),
});

/**
 * Detailed computation metadata for an intervention utilization balance.
 */
export const utilizationComputationalDetailSchema = z.looseObject({
	coverageEndDate: z.string().optional(),
	coverageStartDate: z.string().optional(),
	eligibility: z.boolean().optional(),
	householdLimitAvailableCount: z.number().int().optional(),
	individualLimitAvailableCount: z.number().int().optional(),
	intermediatePeriodUsage: intermediatePeriodUsageSchema.optional(),
	limitAvailableAmount: numericLike.optional(),
	nextAvailableDate: z.string().optional(),
});

/**
 * Monetary utilization and remaining capacity for one fund type.
 */
export const fundUtilizationLimitSchema = z.looseObject({
	availableAmount: numericLike.optional(),
	fundType: z.string().optional(),
	maxAmount: numericLike.optional(),
	utilisedAmount: numericLike.optional(),
});

/**
 * One patient's utilization balance for a requested intervention.
 */
export const patientUtilizationBalanceSchema = z.looseObject({
	code: z.string().optional(),
	computationalDetail: utilizationComputationalDetailSchema.optional(),
	crId: z.string().optional(),
	fundUtilizationLimit: z.array(fundUtilizationLimitSchema).optional(),
	householdMaxLimit: z.number().int().optional(),
	householdUtilisedLimit: z.number().int().optional(),
	individualMaxLimit: z.number().int().optional(),
	individualUtilisedLimit: z.number().int().optional(),
	limitScope: z.string().optional(),
	nextAvailability: z.string().optional(),
	utilizationDays: z.number().int().optional(),
});

/**
 * Success response returned by `GET /patients/benefits/utilization`.
 *
 * Unlike the benefit lookup endpoints, this operation returns a top-level array
 * rather than a pagination envelope.
 */
export const patientUtilizationBalancesSchema = z.array(
	patientUtilizationBalanceSchema,
);

/**
 * Error statuses documented for the patient utilization balances operation.
 */
export const patientUtilizationBalancesErrorStatuses = [400] as const;

/**
 * Union of error statuses documented for the patient utilization balances operation.
 */
export type PatientUtilizationBalancesErrorStatus =
	(typeof patientUtilizationBalancesErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the
 * patient utilization balances operation.
 *
 * The `satisfies` constraint gives compile-time exhaustiveness: adding a
 * documented status without adding its description, or documenting a
 * description for an unsupported status, is a type error.
 */
export const patientUtilizationBalancesErrorDescriptions = {
	400: "Bad Request - Missing query parameters or invalid request input",
} as const satisfies Record<PatientUtilizationBalancesErrorStatus, string>;

/**
 * Endpoint-specific error-body schema.
 *
 * The Afya Connect reference documents a detailed error body for this operation
 * with optional integer `code`, optional string-array `details`, and optional
 * string `error`, `message`, and `source` properties. The schema implementation
 * is shared because these patient-scoped operations publish the same detailed
 * shape, while this endpoint-specific alias keeps the operation boundary
 * explicit and allows the endpoint to diverge later without changing the other
 * contracts.
 */
export const patientUtilizationBalancesErrorSchema =
	detailedEligibilityErrorSchema;

export type IntermediatePeriodUsage = z.infer<
	typeof intermediatePeriodUsageSchema
>;

export type UtilizationComputationalDetail = z.infer<
	typeof utilizationComputationalDetailSchema
>;

export type FundUtilizationLimit = z.infer<typeof fundUtilizationLimitSchema>;

export type PatientUtilizationBalance = z.infer<
	typeof patientUtilizationBalanceSchema
>;

export type PatientUtilizationBalancesResponse = z.infer<
	typeof patientUtilizationBalancesSchema
>;

export type PatientUtilizationBalancesErrorResponse = z.infer<
	typeof patientUtilizationBalancesErrorSchema
>;
