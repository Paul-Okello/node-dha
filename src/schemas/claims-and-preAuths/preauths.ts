import { z } from "zod";
import {
	claimFlag,
	claimInteger,
	claimNumber,
	claimText,
	looseClaimsErrorSchema,
} from "./shared/claim";

export const preauthAttachmentSchema = z.looseObject({
	attachment: claimInteger,
	attachmentType: claimText,
	author: claimText,
	authorEmail: claimText,
	authorName: claimText,
	contentType: claimText,
	description: claimText,
	guid: claimText,
	id: claimInteger,
	interventionCode: claimText,
	organisationName: claimText,
	source: claimText,
	title: claimText,
	uploadedFile: claimText,
});

export const preauthDiagnosisSchema = z.looseObject({
	authorizationIntervention: claimText,
	description: claimText,
	guid: claimText,
	id: claimInteger,
	interventionCode: claimText,
	interventionName: claimText,
	name: claimText,
	preauthDiagnosisType: claimText,
	requestedBy: claimText,
	requestedByName: claimText,
	requestedOn: claimText,
	respondedBy: claimText,
	respondedByName: claimText,
	respondedOn: claimText,
	responseNote: claimText,
	siteCode: claimText,
	siteCodeType: claimText,
	status: claimText,
});

export const preauthDoctorSchema = z.looseObject({
	doctorProfile: z.looseObject({}).nullable().optional(),
	doctorReviewStatus: claimText,
	doctorType: claimText,
	guid: claimText,
	hospitalDoctorName: claimText,
	id: claimInteger,
	isHospitalDoctor: claimFlag,
	name: claimText,
	notes: claimText,
	requestedBy: claimText,
	requestedByName: claimText,
	requestedOn: claimText,
	respondedBy: claimText,
	respondedByName: claimText,
	respondedOn: claimText,
	responseNote: claimText,
	sladeCode: claimInteger,
	status: claimText,
});

export const preauthItemSchema = z.looseObject({
	approvedAmount: claimNumber,
	approvedBy: claimText,
	approvedByName: claimText,
	approvedQuantity: z.union([z.string(), z.number()]).nullable().optional(),
	approvedUnitPrice: claimNumber,
	category: claimText,
	chargeDate: claimText,
	cmCode: claimText,
	description: claimText,
	estimatedAmount: claimNumber,
	guid: claimText,
	id: claimInteger,
	intervention: claimText,
	interventionCode: claimText,
	interventionName: claimText,
	name: claimText,
	payerInvoiceLineNo: claimText,
	providerCurrency: claimText,
	quantity: z.union([z.string(), z.number()]).nullable().optional(),
	requestedBy: claimText,
	requestedByName: claimText,
	requestedOn: claimText,
	respondedBy: claimText,
	respondedByName: claimText,
	respondedOn: claimText,
	responseNote: claimText,
	schemeCode: claimText,
	schemeName: claimText,
	status: claimText,
	unitPrice: claimNumber,
});

export const preauthNoteSchema = z.looseObject({
	author: claimText,
	authorEmail: claimText,
	authorName: claimText,
	guid: claimText,
	id: claimInteger,
	note: claimText,
	organisationName: claimText,
	source: claimText,
});

export const preauthInterventionDataSchema = z.looseObject({
	code: claimText,
	fallBackKephLevelTariff: claimNumber,
	guid: claimText,
	id: claimInteger,
	kephLevelTarrif: claimNumber,
	name: claimText,
	numberOfDaysToFallback: claimInteger,
	overallTariff: claimNumber,
	paymentMechanism: claimText,
	status: claimText,
});

/**
 * Preauthorization object returned by fetch, create, and cancel operations.
 *
 * Preserves published wire names including `submissionDateIn_EAT` and
 * `kephLevelTarrif`.
 */
export const preauthSchema = z.looseObject({
	accessPoint: claimText,
	anaesthesiaType: claimText,
	authorization: claimInteger,
	authorizationDetails: z.looseObject({}).nullable().optional(),
	beneficiaryDetails: z.looseObject({}).nullable().optional(),
	carcinomaStaging: claimText,
	clinicalIndications: claimText,
	comorbidity: claimText,
	conditionCause: claimText,
	conditionEmploymentRelated: claimFlag,
	conditionOtherRelated: claimFlag,
	costPerSession: z.union([z.string(), z.number()]).nullable().optional(),
	countdown: claimInteger,
	createdByName: claimText,
	description: claimText,
	doctorApproved: claimFlag,
	doctorReviewStatus: claimText,
	finalApprovedAmount: claimNumber,
	guid: claimText,
	id: claimInteger,
	interventionCode: claimText,
	interventionData: preauthInterventionDataSchema.nullable().optional(),
	isElective: claimFlag,
	isEmergency: claimFlag,
	isHmisPreauth: claimFlag,
	isOncology: claimFlag,
	isOptical: claimFlag,
	isRadiology: claimFlag,
	isRenal: claimFlag,
	isRequestPhase: claimFlag,
	isResponsePhase: claimFlag,
	isSurgical: claimFlag,
	lengthOfStay: claimInteger,
	memberIdentifier: claimText,
	memberIsVip: claimFlag,
	memberIsVvip: claimFlag,
	memberName: claimText,
	memberScheme: claimText,
	metastases: claimText,
	needsDoctorApproval: claimFlag,
	numberOfPreauthDoctorsRequired: claimInteger,
	otherMetastases: claimText,
	payerIdentifier: claimText,
	payerInvoiceNo: claimText,
	payerName: claimText,
	preauthAttachments: z.array(preauthAttachmentSchema).nullable().optional(),
	preauthDiagnoses: z.array(preauthDiagnosisSchema).nullable().optional(),
	preauthDoctors: z.array(preauthDoctorSchema).nullable().optional(),
	preauthFlags: z.array(z.unknown()).nullable().optional(),
	preauthItems: z.array(preauthItemSchema).nullable().optional(),
	preauthNotes: z.array(preauthNoteSchema).nullable().optional(),
	preauthType: claimText,
	providerConsent: claimFlag,
	providerCurrency: claimText,
	providerDetails: z.looseObject({}).nullable().optional(),
	providerName: claimText,
	providerNotificationEmail: claimText,
	reasonForAcuteDialysis: claimText,
	reasonForSelectingOther: claimText,
	requestExtraData: z.looseObject({}).nullable().optional(),
	responseExtraData: z.looseObject({}).nullable().optional(),
	serviceEnd: claimText,
	serviceStart: claimText,
	sessionExpectedDate: claimText,
	sessionType: claimText,
	sessionsFrequency: claimText,
	sessionsRequired: claimInteger,
	status: claimText,
	submissionDateIn_EAT: claimText,
	token: claimText,
	totalEstimatedAmountForPreauth: claimNumber,
	totalInterimApprovedAmountForPreauth: claimNumber,
	updatedByName: claimText,
});

export type Preauth = z.infer<typeof preauthSchema>;

/**
 * Response schema for `DELETE /preauths/diagnoses/{icd_code}` and
 * `DELETE /preauths/doctors`, for which DHA documents no response body.
 */
export const preauthDeletionResponseSchema = z.unknown();

export type PreauthDeletionResponse = z.infer<
	typeof preauthDeletionResponseSchema
>;

export const preauthBasicErrorStatuses = [400, 403, 500] as const;
export type PreauthBasicErrorStatus =
	(typeof preauthBasicErrorStatuses)[number];
export const preauthBasicErrorDescriptions = {
	400: "Bad Request",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<PreauthBasicErrorStatus, string>;

export const preauthDeleteErrorStatuses = [400, 401, 403, 500] as const;
export type PreauthDeleteErrorStatus =
	(typeof preauthDeleteErrorStatuses)[number];
export const preauthDeleteErrorDescriptions = {
	400: "Bad Request",
	401: "Unauthorized",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<PreauthDeleteErrorStatus, string>;

export const getPreauthErrorSchema = looseClaimsErrorSchema;
export const createPreauthErrorSchema = looseClaimsErrorSchema;
export const cancelPreauthErrorSchema = looseClaimsErrorSchema;
export const removePreauthDiagnosisErrorSchema = looseClaimsErrorSchema;
export const removePreauthDoctorErrorSchema = looseClaimsErrorSchema;

export type GetPreauthErrorResponse = z.infer<typeof getPreauthErrorSchema>;
export type CreatePreauthErrorResponse = z.infer<
	typeof createPreauthErrorSchema
>;
export type CancelPreauthErrorResponse = z.infer<
	typeof cancelPreauthErrorSchema
>;
export type RemovePreauthDiagnosisErrorResponse = z.infer<
	typeof removePreauthDiagnosisErrorSchema
>;
export type RemovePreauthDoctorErrorResponse = z.infer<
	typeof removePreauthDoctorErrorSchema
>;
