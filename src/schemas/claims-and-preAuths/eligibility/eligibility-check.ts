import { z } from "zod";
import { detailedEligibilityErrorSchema } from "./shared";

/**
 * Coverage period and explanatory status information for one scheme.
 */
export const shaSchemeCoverageSchema = z.looseObject({
	endDate: z.string().optional(),
	message: z.string().optional(),
	possibleSolution: z.string().optional(),
	reason: z.string().optional(),
	startDate: z.string().optional(),
	status: z.string().optional(),
});

/**
 * Policy period and policy number associated with one scheme.
 */
export const shaSchemePolicySchema = z.looseObject({
	endDate: z.string().optional(),
	number: z.string().optional(),
	startDate: z.string().optional(),
});

/**
 * Employer details for the principal contributor.
 */
export const shaPrincipalContributorEmployerDetailsSchema = z.looseObject({
	jobGroup: z.string().optional(),
	name: z.string().optional(),
});

/**
 * Principal contributor associated with one scheme.
 */
export const shaPrincipalContributorSchema = z.looseObject({
	crNumber: z.string().optional(),
	employerDetails: shaPrincipalContributorEmployerDetailsSchema.optional(),
	employmentType: z.string().optional(),
	idNumber: z.string().optional(),
	idType: z.string().optional(),
	name: z.string().optional(),
	relationship: z.string().optional(),
});

/**
 * One scheme for which the patient qualifies.
 */
export const shaEligibilitySchemeSchema = z.looseObject({
	coverage: shaSchemeCoverageSchema.optional(),
	memberType: z.string().optional(),
	policy: shaSchemePolicySchema.optional(),
	principalContributor: shaPrincipalContributorSchema.optional(),
	schemeId: z.number().int().optional(),
	schemeName: z.string().optional(),
});

/**
 * Success response returned by `GET /patients/eligibility`.
 *
 * Only `requestIdNumber` and `requestIdType` are explicitly marked as required
 * in the API reference. The other documented fields are therefore optional in
 * both the runtime schema and the inferred TypeScript type.
 */
export const patientShaEligibilitySchema = z.looseObject({
	requestIdNumber: z.string(),
	requestIdType: z.number().int(),
	age: z.number().int().optional(),
	dateOfBirth: z.string().optional(),
	facilityBiometricsEnforced: z.boolean().optional(),
	fullName: z.string().optional(),
	gender: z.string().optional(),
	isAlive: z.boolean().optional(),
	memberCrNumber: z.string().optional(),
	schemes: z.array(shaEligibilitySchemeSchema).optional(),
	statusCode: z.string().optional(),
	statusDesc: z.string().optional(),
	whitelistedForOTP: z.boolean().optional(),
});

/**
 * Error statuses documented for the patient SHA eligibility operation.
 */
export const patientShaEligibilityErrorStatuses = [400] as const;

/**
 * Union of error statuses documented for the patient SHA eligibility operation.
 */
export type PatientShaEligibilityErrorStatus =
	(typeof patientShaEligibilityErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the
 * patient SHA eligibility operation.
 *
 * The `satisfies` constraint gives compile-time exhaustiveness: adding a
 * documented status without adding its description, or documenting a
 * description for an unsupported status, is a type error.
 */
export const patientShaEligibilityErrorDescriptions = {
	400: "Bad Request - Missing query parameters or invalid request input",
} as const satisfies Record<PatientShaEligibilityErrorStatus, string>;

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
export const patientShaEligibilityErrorSchema = detailedEligibilityErrorSchema;

export type ShaSchemeCoverage = z.infer<typeof shaSchemeCoverageSchema>;

export type ShaSchemePolicy = z.infer<typeof shaSchemePolicySchema>;

export type ShaPrincipalContributorEmployerDetails = z.infer<
	typeof shaPrincipalContributorEmployerDetailsSchema
>;

export type ShaPrincipalContributor = z.infer<
	typeof shaPrincipalContributorSchema
>;

export type ShaEligibilityScheme = z.infer<typeof shaEligibilitySchemeSchema>;

export type PatientShaEligibilityResponse = z.infer<
	typeof patientShaEligibilitySchema
>;

export type PatientShaEligibilityErrorResponse = z.infer<
	typeof patientShaEligibilityErrorSchema
>;
