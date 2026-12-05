import { numericLike } from "../../shared/numeric";
import { z } from "zod";
import {
	createPaginatedResponseSchema,
	detailedEligibilityErrorSchema,
} from "./shared";

/**
 * One granular SHA benefit intervention.
 *
 * The field names intentionally preserve the published API spelling, including
 * `kephLevelTarriff`, because renaming wire fields would make the runtime data
 * diverge from the upstream contract. The reference does not explicitly mark
 * these response fields as required, so they are optional while still being
 * strictly type-checked whenever present.
 */
export const patientBenefitInterventionSchema = z.looseObject({
	accessPoint: z.string().optional(),
	active: z.boolean().optional(),
	annualLimitValue: numericLike.optional(),
	annualQuantityLimit: numericLike.optional(),
	annualQuantityLimitChoice: z.string().optional(),
	annualQuantityLimitType: z.string().optional(),
	applicableDocumentTypes: z.array(z.string()).optional(),
	applicableFacilityOwnership: z.string().optional(),
	applicableGender: z.string().optional(),
	applicableSchemes: z.array(z.string()).optional(),
	benefit: numericLike.optional(),
	benefitCode: z.string().optional(),
	benefitName: z.string().optional(),
	code: z.string().optional(),
	comment: z.string().optional(),
	complexity: z.string().optional(),
	coverageLevel: z.string().optional(),
	diagnosisBlock: z.array(z.string()).optional(),
	diagnosisList: z.array(z.string()).optional(),
	fallBackLevel2Tariff: numericLike.optional(),
	fallBackLevel3Tariff: numericLike.optional(),
	fallBackLevel4Tariff: numericLike.optional(),
	fallBackLevel5Tariff: numericLike.optional(),
	fallBackLevel6Tariff: numericLike.optional(),
	fallBackOverallTariff: numericLike.optional(),
	fund: z.string().optional(),
	guid: z.string().optional(),
	id: z.number().int().optional(),
	investigationTariff: numericLike.optional(),
	investigationTariffHasLimit: z.boolean().optional(),
	isIntraMetro: z.boolean().optional(),
	kephLevelTarriff: numericLike.optional(),
	level2Tariff: numericLike.optional(),
	level3Tariff: numericLike.optional(),
	level4Tariff: numericLike.optional(),
	level5Tariff: numericLike.optional(),
	level6Tariff: numericLike.optional(),
	levelsApplicable: z.array(z.string()).optional(),
	lowerAgeLimit: numericLike.optional(),
	managementTariff: numericLike.optional(),
	managementTariffHasLimit: z.boolean().optional(),
	name: z.string().optional(),
	needApprovalBeforeClaimSubmission: z.boolean().optional(),
	needsDoctorAuthorization: z.boolean().optional(),
	needsManualPreauthApproval: z.boolean().optional(),
	needsMemberAuthorization: z.boolean().optional(),
	needsPreauth: z.boolean().optional(),
	numberOfDaysToFallback: numericLike.optional(),
	numberOfDoctorsRequired: numericLike.optional(),
	optionalDocumentTypes: z.array(z.string()).optional(),
	optionalPreauthDocumentTypes: z.array(z.string()).optional(),
	overallTariff: numericLike.optional(),
	overallTariffHasLimit: z.boolean().optional(),
	parentBenefitCode: z.string().optional(),
	parentBenefitName: z.string().optional(),
	paymentMechanism: z.string().optional(),
	preauthFinalised: z.boolean().optional(),
	protocolUsed: z.string().optional(),
	requiredPreauthDocumentTypes: z.array(z.string()).optional(),
	requiresOncologyPreauth: z.boolean().optional(),
	requiresOpticalPreauth: z.boolean().optional(),
	requiresRadiologyPreauth: z.boolean().optional(),
	requiresRenalPreauth: z.boolean().optional(),
	requiresSurgicalPreauth: z.boolean().optional(),
	status: z.string().optional(),
	supportedScheme: z.string().optional(),
	tariffLimitPerIndividual: numericLike.optional(),
	tariffPerAdditionalKilometer: numericLike.optional(),
	upperAgeLimit: numericLike.optional(),
	usageFrequencyLimit: numericLike.optional(),
	usageFrequencyType: z.string().optional(),
});

/**
 * Success response returned by `GET /patients/benefits/interventions`.
 */
export const patientBenefitInterventionsSchema = createPaginatedResponseSchema(
	patientBenefitInterventionSchema,
);

/**
 * Error statuses documented for the patient benefit interventions operation.
 */
export const patientBenefitInterventionsErrorStatuses = [400, 403] as const;

/**
 * Union of error statuses documented for the patient benefit interventions operation.
 */
export type PatientBenefitInterventionsErrorStatus =
	(typeof patientBenefitInterventionsErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the
 * patient benefit interventions operation.
 *
 * The `satisfies` constraint gives compile-time exhaustiveness: adding a
 * documented status without adding its description, or documenting a
 * description for an unsupported status, is a type error.
 */
export const patientBenefitInterventionsErrorDescriptions = {
	400: "Bad Request - Missing query parameters or invalid request input",
	403: "Forbidden - Tenant context required",
} as const satisfies Record<PatientBenefitInterventionsErrorStatus, string>;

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
export const patientBenefitInterventionsErrorSchema =
	detailedEligibilityErrorSchema;

export type PatientBenefitIntervention = z.infer<
	typeof patientBenefitInterventionSchema
>;

export type PatientBenefitInterventionsResponse = z.infer<
	typeof patientBenefitInterventionsSchema
>;

export type PatientBenefitInterventionsErrorResponse = z.infer<
	typeof patientBenefitInterventionsErrorSchema
>;
