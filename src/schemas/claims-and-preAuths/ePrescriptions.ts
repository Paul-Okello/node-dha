import { z } from "zod";
import {
	claimFlag,
	claimInteger,
	claimNumber,
	claimText,
	looseClaimsErrorSchema,
} from "./shared/claim";

export const prescriptionPrescriberIdTypes = [
	"registration_number",
	"National ID",
	"Alien ID",
	"Refugee ID",
] as const;

export type PrescriptionPrescriberIdType =
	(typeof prescriptionPrescriberIdTypes)[number];

export const prescriptionRegulationBodies = [
	"KMPDC",
	"COC",
	"NCK",
	"PPB",
] as const;

export type PrescriptionRegulationBody =
	(typeof prescriptionRegulationBodies)[number];

export const prescriptionAuthorizationSchema = z.looseObject({
	authCode: claimText,
	beneficiaryCode: claimText,
	beneficiaryName: claimText,
	beneficiaryNumber: claimText,
	expiry: claimText,
	guid: claimText,
	id: claimInteger,
	payerName: claimText,
	providerName: claimText,
	replicated: claimText,
	status: claimText,
	token: claimText,
});

export const prescriptionBeneficiaryContactSchema = z.looseObject({
	active: claimFlag,
	contactType: claimText,
	contactValue: claimText,
	id: claimInteger,
	isMainContact: claimFlag,
	ownerType: claimText,
});

export const prescriptionBeneficiaryIdentifierSchema = z.looseObject({
	id: claimInteger,
	identifier: claimText,
	identifierType: claimText,
	isMainIdentifier: claimFlag,
});

export const prescriptionBeneficiarySchema = z.looseObject({
	age: claimInteger,
	beneficiaryCode: claimText,
	contacts: z.array(prescriptionBeneficiaryContactSchema).nullable().optional(),
	dob: claimText,
	gender: claimText,
	guid: claimText,
	id: claimInteger,
	identifiers: z
		.array(prescriptionBeneficiaryIdentifierSchema)
		.nullable()
		.optional(),
	isPrincipal: claimFlag,
	mainIdentifier: claimText,
	names: claimText,
});

export const prescriptionDosageSchema = z.looseObject({
	doseQuantity: z.union([z.string(), z.number()]).nullable().optional(),
	doseUnit: claimText,
	duration: z.union([z.string(), z.number()]).nullable().optional(),
	durationUnit: claimText,
	endDate: claimText,
	frequency: claimInteger,
	guid: claimText,
	id: claimInteger,
	medication: claimText,
	medicationIdentifier: claimText,
	medicationPrice: claimNumber,
	patientInstruction: claimText,
	periodUnit: claimText,
	practitionerId: claimText,
	prescription: claimInteger,
	replicated: claimText,
	route: claimText,
	routeCode: claimText,
	startDate: claimText,
});

export const prescriptionInterventionSchema = z.looseObject({
	accessPoint: claimText,
	active: claimFlag,
	activeForUhc: claimFlag,
	applicableFacilityOwnership: claimText,
	applicableGender: claimText,
	applicableSchemes: z.array(z.string()).nullable().optional(),
	benefit: claimInteger,
	benefitCode: claimText,
	benefitName: claimText,
	code: claimText,
	coverageLevel: claimText,
	fund: claimText,
	guid: claimText,
	id: claimInteger,
	levelsApplicable: z.array(z.string()).nullable().optional(),
	name: claimText,
	packageCombinations: z.array(z.string()).nullable().optional(),
	parentBenefitCode: claimText,
	parentBenefitName: claimText,
	paymentMechanism: claimText,
	replicated: claimText,
	status: claimText,
	supportedScheme: claimText,
});

export const prescriptionSchema = z.looseObject({
	authorization: prescriptionAuthorizationSchema.nullable().optional(),
	beneficiary: prescriptionBeneficiarySchema.nullable().optional(),
	code: claimText,
	doctorReviewStatus: claimText,
	dosage: z.array(prescriptionDosageSchema).nullable().optional(),
	guid: claimText,
	id: claimInteger,
	intervention: prescriptionInterventionSchema.nullable().optional(),
	replicated: claimText,
	status: claimText,
});

export type Prescription = z.infer<typeof prescriptionSchema>;

export const dispenseDosageSchema = z.looseObject({
	dispense: claimInteger,
	doseQuantity: z.union([z.string(), z.number()]).nullable().optional(),
	doseUnit: claimText,
	duration: z.union([z.string(), z.number()]).nullable().optional(),
	durationUnit: claimText,
	endDate: claimText,
	frequency: claimInteger,
	genericDosageInstruction: claimInteger,
	guid: claimText,
	id: claimInteger,
	medication: claimText,
	medicationIdentifier: claimText,
	medicationPrice: z.union([z.string(), z.number()]).nullable().optional(),
	medicationRequestId: claimText,
	periodUnit: claimText,
	practitionerId: claimText,
	route: claimText,
	routeCode: claimText,
	startDate: claimText,
	status: claimText,
	totalQuantity: z.union([z.string(), z.number()]).nullable().optional(),
});

export const dispensingDoctorSchema = z.looseObject({
	dispense: claimInteger,
	id: claimInteger,
});

export const dispenseSchema = z.looseObject({
	dispenseDosages: z.array(dispenseDosageSchema).nullable().optional(),
	dispensingDoctors: z.array(dispensingDoctorSchema).nullable().optional(),
	id: claimInteger,
	prescription: prescriptionSchema.nullable().optional(),
	status: claimText,
});

export type Dispense = z.infer<typeof dispenseSchema>;

/**
 * The portal declares `string` for `DELETE /prescriptions/doctors` while its
 * published sample is `{}`. Accept either without reporting a schema mismatch.
 */
export const removePrescriptionDoctorResponseSchema = z
	.union([z.string(), z.looseObject({})])
	.nullable()
	.optional();

export type RemovePrescriptionDoctorResponse = z.infer<
	typeof removePrescriptionDoctorResponseSchema
>;

export const ePrescriptionsErrorStatuses = [400, 401, 403, 500] as const;

export type EPrescriptionsErrorStatus =
	(typeof ePrescriptionsErrorStatuses)[number];

export const ePrescriptionsErrorDescriptions = {
	400: "Bad Request",
	401: "Unauthorized - Missing or invalid token",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<EPrescriptionsErrorStatus, string>;

export const previewPrescriptionErrorSchema = looseClaimsErrorSchema;
export const createPrescriptionErrorSchema = looseClaimsErrorSchema;
export const createDispenseErrorSchema = looseClaimsErrorSchema;
export const removePrescriptionDoctorErrorSchema = looseClaimsErrorSchema;

export type PreviewPrescriptionErrorResponse = z.infer<
	typeof previewPrescriptionErrorSchema
>;
export type CreatePrescriptionErrorResponse = z.infer<
	typeof createPrescriptionErrorSchema
>;
export type CreateDispenseErrorResponse = z.infer<
	typeof createDispenseErrorSchema
>;
export type RemovePrescriptionDoctorErrorResponse = z.infer<
	typeof removePrescriptionDoctorErrorSchema
>;
