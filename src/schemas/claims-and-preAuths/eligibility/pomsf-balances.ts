import { numericLike } from "../../shared/numeric";
import { z } from "zod";
import { detailedEligibilityErrorSchema } from "./shared";

/**
 * A family member attached to the POMSF member's household or policy.
 */
export const pomsfFamilyMemberSchema = z.looseObject({
	dateOfBirth: z.string().optional(),
	email: z.string().optional(),
	firstName: z.string().optional(),
	gender: z.string().optional(),
	householdId: z.string().optional(),
	isActive: z.boolean().optional(),
	lastName: z.string().optional(),
	memberNumber: z.string().optional(),
	middleName: z.string().optional(),
	nationalId: z.string().optional(),
	parentNumber: z.string().optional(),
	phone: z.string().optional(),
	phoneCode: z.string().optional(),
	relationshipType: z.string().optional(),
	schemeCount: z.number().int().optional(),
	shaNumber: z.string().optional(),
	title: z.string().optional(),
});

/**
 * Benefit balance attributed to one member.
 */
export const pomsfBenefitBalanceEntrySchema = z.looseObject({
	balance: numericLike.optional(),
	member: z.string().optional(),
});

/**
 * Opaque waiting-period metadata for a POMSF sub-benefit.
 *
 * The published example contains an empty object and does not define the fields
 * inside it. A string-keyed record of JSON values is therefore the most precise
 * schema that can be claimed without inventing a contract.
 */
export const pomsfSubBenefitWaitingPeriodSchema = z.record(
	z.string(),
	z.json(),
);

/**
 * One POMSF sub-benefit and its balance metadata.
 *
 * The published example contains `null` inside the sub-benefit balance array.
 * The schema intentionally preserves that observed possibility rather than
 * narrowing it away before the live contract is confirmed.
 */
export const pomsfSubBenefitSchema = z.looseObject({
	balance: z.array(pomsfBenefitBalanceEntrySchema.nullable()).optional(),
	description: z.string().optional(),
	limit: numericLike.optional(),
	name: z.string().optional(),
	subBenefitCode: z.string().optional(),
	subBenefitGender: z.array(z.string()).optional(),
	subBenefitId: z.number().int().optional(),
	subBenefitRelation: z.array(z.string()).optional(),
	subBenefitShared: z.string().optional(),
	subBenefitWaitingPeriod: z
		.union([pomsfSubBenefitWaitingPeriodSchema, z.tuple([])])
		.nullable()
		.optional(),
	type: z.string().optional(),
});

/**
 * One POMSF parent benefit with balance and sub-benefit detail.
 */
export const pomsfBenefitSchema = z.looseObject({
	balance: z.array(pomsfBenefitBalanceEntrySchema).optional(),
	benefitCode: z.string().optional(),
	benefitGender: z.array(z.string()).optional(),
	benefitId: z.number().int().optional(),
	benefitRelation: z.array(z.string()).optional(),
	benefitShared: z.string().optional(),
	description: z.string().optional(),
	limit: numericLike.optional(),
	name: z.string().optional(),
	subBenefit: z.array(pomsfSubBenefitSchema).optional(),
	type: z.string().optional(),
});

/**
 * Policy metadata associated with one POMSF member policy.
 *
 * The uppercase `PolicyYear` and mixed-case boolean names are intentional and
 * preserve the exact published response field names.
 */
export const pomsfPolicySchema = z.looseObject({
	PolicyYear: z.string().optional(),
	activeDate: z.string().optional(),
	companyName: z.string().optional(),
	description: z.string().optional(),
	endDate: z.string().optional(),
	hasHospitalCodes: z.boolean().optional(),
	hasICD10Code: z.boolean().optional(),
	hasImagingServices: z.boolean().optional(),
	hasIncludeandExclude: z.boolean().optional(),
	hasLabtests: z.boolean().optional(),
	hasMedicalprocedures: z.boolean().optional(),
	hasMedicines: z.boolean().optional(),
	hasOpticalServices: z.boolean().optional(),
	iCD10Type: z.string().optional(),
	medicalproceduresType: z.string().optional(),
	name: z.string().optional(),
	policyCode: z.string().optional(),
	policyGroup: z.string().optional(),
	policyId: z.string().optional(),
	schemeCode: z.string().optional(),
	schemeName: z.string().optional(),
	status: z.string().optional(),
	terminationDate: z.string().optional(),
	totalBenefit: numericLike.optional(),
	type: z.string().optional(),
});

/**
 * One policy held by the principal POMSF member, including benefit balances.
 */
export const pomsfMemberPolicySchema = z.looseObject({
	benefit: z.array(pomsfBenefitSchema).optional(),
	dependentCount: z.array(z.string()).optional(),
	joinDate: z.string().optional(),
	leaveDate: z.string().nullable().optional(),
	memberOriginalJoinDate: z.string().optional(),
	parentMemberNumber: z.string().optional(),
	policy: pomsfPolicySchema.optional(),
	policyJoinDate: z.string().optional(),
	spouseCount: z.array(z.string()).optional(),
	status: z.string().optional(),
});

/**
 * Success response returned by `GET /patients/pomsf-balances`.
 */
export const pomsfBalancesSchema = z.looseObject({
	dateOfBirth: z.string().optional(),
	email: z.string().optional(),
	familyMembers: z.array(pomsfFamilyMemberSchema).optional(),
	firstName: z.string().optional(),
	gender: z.string().optional(),
	householdId: z.string().optional(),
	id: z.string().optional(),
	lastName: z.string().optional(),
	memberNumber: z.string().optional(),
	memberPolicies: z.array(pomsfMemberPolicySchema).optional(),
	middleName: z.string().optional(),
	nationalId: z.string().optional(),
	parentNumber: z.string().optional(),
	phone: z.string().optional(),
	phoneCode: z.string().optional(),
	policyCount: z.number().int().optional(),
	registeredOn: z.string().optional(),
	relationshipType: z.string().optional(),
	schemeCount: z.number().int().optional(),
	shaNumber: z.string().optional(),
	title: z.string().optional(),
});

/**
 * Error statuses documented for the POMSF balances operation.
 */
export const pomsfBalancesErrorStatuses = [400] as const;

/**
 * Union of error statuses documented for the POMSF balances operation.
 */
export type PomsfBalancesErrorStatus =
	(typeof pomsfBalancesErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the
 * POMSF balances operation.
 *
 * The `satisfies` constraint gives compile-time exhaustiveness: adding a
 * documented status without adding its description, or documenting a
 * description for an unsupported status, is a type error.
 */
export const pomsfBalancesErrorDescriptions = {
	400: "Bad Request - Missing query parameters or invalid request input",
} as const satisfies Record<PomsfBalancesErrorStatus, string>;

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
export const pomsfBalancesErrorSchema = detailedEligibilityErrorSchema;

export type PomsfFamilyMember = z.infer<typeof pomsfFamilyMemberSchema>;

export type PomsfBenefitBalanceEntry = z.infer<
	typeof pomsfBenefitBalanceEntrySchema
>;

export type PomsfSubBenefitWaitingPeriod = z.infer<
	typeof pomsfSubBenefitWaitingPeriodSchema
>;

export type PomsfSubBenefit = z.infer<typeof pomsfSubBenefitSchema>;

export type PomsfBenefit = z.infer<typeof pomsfBenefitSchema>;

export type PomsfPolicy = z.infer<typeof pomsfPolicySchema>;

export type PomsfMemberPolicy = z.infer<typeof pomsfMemberPolicySchema>;

export type PomsfBalancesResponse = z.infer<typeof pomsfBalancesSchema>;

export type PomsfBalancesErrorResponse = z.infer<
	typeof pomsfBalancesErrorSchema
>;
