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
export const patientBenefitInterventionSchema = z.object({
	accessPoint: z.string().optional(),
	active: z.boolean().optional(),
	annualLimitValue: z.number().optional(),
	annualQuantityLimit: z.number().optional(),
	annualQuantityLimitChoice: z.string().optional(),
	annualQuantityLimitType: z.string().optional(),
	applicableDocumentTypes: z.array(z.string()).optional(),
	applicableFacilityOwnership: z.string().optional(),
	applicableGender: z.string().optional(),
	applicableSchemes: z.array(z.string()).optional(),
	benefit: z.number().optional(),
	benefitCode: z.string().optional(),
	benefitName: z.string().optional(),
	code: z.string().optional(),
	comment: z.string().optional(),
	complexity: z.string().optional(),
	coverageLevel: z.string().optional(),
	diagnosisBlock: z.array(z.string()).optional(),
	diagnosisList: z.array(z.string()).optional(),
	fallBackLevel2Tariff: z.number().optional(),
	fallBackLevel3Tariff: z.number().optional(),
	fallBackLevel4Tariff: z.number().optional(),
	fallBackLevel5Tariff: z.number().optional(),
	fallBackLevel6Tariff: z.number().optional(),
	fallBackOverallTariff: z.number().optional(),
	fund: z.string().optional(),
	guid: z.string().optional(),
	id: z.number().int().optional(),
	investigationTariff: z.number().optional(),
	investigationTariffHasLimit: z.boolean().optional(),
	isIntraMetro: z.boolean().optional(),
	kephLevelTarriff: z.number().optional(),
	level2Tariff: z.number().optional(),
	level3Tariff: z.number().optional(),
	level4Tariff: z.number().optional(),
	level5Tariff: z.number().optional(),
	level6Tariff: z.number().optional(),
	levelsApplicable: z.array(z.string()).optional(),
	lowerAgeLimit: z.number().optional(),
	managementTariff: z.number().optional(),
	managementTariffHasLimit: z.boolean().optional(),
	name: z.string().optional(),
	needApprovalBeforeClaimSubmission: z.boolean().optional(),
	needsDoctorAuthorization: z.boolean().optional(),
	needsManualPreauthApproval: z.boolean().optional(),
	needsMemberAuthorization: z.boolean().optional(),
	needsPreauth: z.boolean().optional(),
	numberOfDaysToFallback: z.number().optional(),
	numberOfDoctorsRequired: z.number().optional(),
	optionalDocumentTypes: z.array(z.string()).optional(),
	optionalPreauthDocumentTypes: z.array(z.string()).optional(),
	overallTariff: z.number().optional(),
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
	tariffLimitPerIndividual: z.number().optional(),
	tariffPerAdditionalKilometer: z.number().optional(),
	upperAgeLimit: z.number().optional(),
	usageFrequencyLimit: z.number().optional(),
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
