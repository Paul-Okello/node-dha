import { z } from "zod";
import {
	createPaginatedResponseSchema,
	detailedEligibilityErrorSchema,
} from "./shared";

/**
 * Coverage and policy context attached to one sub-benefit.
 */
export const patientSubBenefitCoverSchema = z.looseObject({
	category: z.string().optional(),
	categoryCode: z.string().optional(),
	effectivePolicyNumber: z.string().optional(),
	group: z.string().optional(),
	groupCode: z.string().optional(),
	groupType: z.string().optional(),
	isEmployerGroup: z.boolean().optional(),
	jobGroup: z.string().optional(),
	policyNumber: z.string().optional(),
	validFrom: z.string().optional(),
	validTo: z.string().optional(),
});

/**
 * One sub-benefit in the parent-benefit → sub-benefit → intervention hierarchy.
 */
export const patientSubBenefitSchema = z.looseObject({
	accessPoint: z.string().optional(),
	active: z.boolean().optional(),
	allowedInterventions: z.array(z.string()).optional(),
	applicableLimit: z.string().optional(),
	code: z.string().optional(),
	cover: patientSubBenefitCoverSchema.optional(),
	fund: z.string().optional(),
	guid: z.string().optional(),
	id: z.number().int().optional(),
	interventionCombination: z.array(z.string()).optional(),
	name: z.string().optional(),
	packageCombination: z.array(z.string()).optional(),
	parentBenefit: z.string().optional(),
	parentBenefitCode: z.string().optional(),
	standaloneInterventions: z.array(z.string()).optional(),
	status: z.string().optional(),
});

/**
 * Success response returned by `GET /patients/sub-benefits`.
 */
export const patientSubBenefitsCoverageSchema = createPaginatedResponseSchema(
	patientSubBenefitSchema,
);

/**
 * Error statuses documented for the patient sub-benefits coverage operation.
 */
export const patientSubBenefitsCoverageErrorStatuses = [400, 403] as const;

/**
 * Union of error statuses documented for the patient sub-benefits coverage operation.
 */
export type PatientSubBenefitsCoverageErrorStatus =
	(typeof patientSubBenefitsCoverageErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the
 * patient sub-benefits coverage operation.
 *
 * The `satisfies` constraint gives compile-time exhaustiveness: adding a
 * documented status without adding its description, or documenting a
 * description for an unsupported status, is a type error.
 */
export const patientSubBenefitsCoverageErrorDescriptions = {
	400: "Bad Request - Missing query parameters or invalid request input",
	403: "Forbidden - Tenant context required",
} as const satisfies Record<PatientSubBenefitsCoverageErrorStatus, string>;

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
export const patientSubBenefitsCoverageErrorSchema =
	detailedEligibilityErrorSchema;

export type PatientSubBenefitCover = z.infer<
	typeof patientSubBenefitCoverSchema
>;

export type PatientSubBenefit = z.infer<typeof patientSubBenefitSchema>;

export type PatientSubBenefitsCoverageResponse = z.infer<
	typeof patientSubBenefitsCoverageSchema
>;

export type PatientSubBenefitsCoverageErrorResponse = z.infer<
	typeof patientSubBenefitsCoverageErrorSchema
>;
