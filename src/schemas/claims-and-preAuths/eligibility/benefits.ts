import { z } from "zod";
import {
	createPaginatedResponseSchema,
	detailedEligibilityErrorSchema,
} from "./shared";

/**
 * One parent benefit package returned in the patient's benefit coverage.
 */
export const patientParentBenefitSchema = z.looseObject({
	parentBenefit: z.string().optional(),
	parentBenefitCode: z.string().optional(),
});

/**
 * Success response returned by `GET /patients/benefits`.
 *
 * The response uses the shared pagination envelope. `next` and `previous` may
 * be `null`, as shown in the populated workflow example.
 */
export const patientBenefitsCoverageSchema = createPaginatedResponseSchema(
	patientParentBenefitSchema,
);

/**
 * Error statuses documented for the patient benefits coverage operation.
 */
export const patientBenefitsCoverageErrorStatuses = [400, 403] as const;

/**
 * Union of error statuses documented for the patient benefits coverage operation.
 */
export type PatientBenefitsCoverageErrorStatus =
	(typeof patientBenefitsCoverageErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the
 * patient benefits coverage operation.
 *
 * The `satisfies` constraint gives compile-time exhaustiveness: adding a
 * documented status without adding its description, or documenting a
 * description for an unsupported status, is a type error.
 */
export const patientBenefitsCoverageErrorDescriptions = {
	400: "Bad Request - Missing query parameters or invalid request input",
	403: "Forbidden - Tenant context required",
} as const satisfies Record<PatientBenefitsCoverageErrorStatus, string>;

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
export const patientBenefitsCoverageErrorSchema =
	detailedEligibilityErrorSchema;

export type PatientParentBenefit = z.infer<typeof patientParentBenefitSchema>;

export type PatientBenefitsCoverageResponse = z.infer<
	typeof patientBenefitsCoverageSchema
>;

export type PatientBenefitsCoverageErrorResponse = z.infer<
	typeof patientBenefitsCoverageErrorSchema
>;
