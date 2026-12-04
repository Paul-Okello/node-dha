import { z } from "zod";
import { standardClaimsErrorSchema } from "../shared/errors";

/**
 * Effective POMSF coverage applied to a visit.
 *
 * The response echoes the selection that was applied. The portal marks every
 * property as not required, so every property is optional here.
 */
export const effectiveCoverageSchema = z.looseObject({
	consent_token: z.string().optional(),
	policy_number: z.string().optional(),
	principal_cr_id: z.string().optional(),
});

/**
 * Inferred success response type for the set effective coverage operation.
 */
export type EffectiveCoverageResponse = z.infer<typeof effectiveCoverageSchema>;

/**
 * Error statuses documented for the set effective coverage operation.
 */
export const setEffectiveCoverageErrorStatuses = [400, 403, 500] as const;

/**
 * Union of the error statuses documented for the set effective coverage
 * operation.
 */
export type SetEffectiveCoverageErrorStatus =
	(typeof setEffectiveCoverageErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the set
 * effective coverage operation.
 *
 * The `satisfies` constraint gives compile-time exhaustiveness: adding a
 * documented status without a description, or describing an undocumented
 * status, is a type error.
 */
export const setEffectiveCoverageErrorDescriptions = {
	400: "Bad Request - Missing required fields or invalid request",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Service error occurred",
} as const satisfies Record<SetEffectiveCoverageErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the set effective coverage operation.
 *
 * The portal documents the standard `{ error, message }` body for every error
 * status of this operation.
 */
export const setEffectiveCoverageErrorSchema = standardClaimsErrorSchema;

/**
 * Inferred error response type for the set effective coverage operation.
 */
export type SetEffectiveCoverageErrorResponse = z.infer<
	typeof setEffectiveCoverageErrorSchema
>;
