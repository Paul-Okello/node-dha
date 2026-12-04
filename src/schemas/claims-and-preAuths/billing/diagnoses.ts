import { z } from "zod";
import { standardClaimsErrorSchema } from "../shared/errors";
import { claimOperationResultSchema } from "./shared";

/**
 * Diagnosis record returned after an ICD-11 diagnosis is added to a claim.
 *
 * The portal marks every property as not required. `claim_diagnosis_id` is the
 * only integer property and the flags are booleans; the rest are strings.
 */
export const claimDiagnosisSchema = z.looseObject({
	claim: z.string().optional(),
	claim_diagnosis_id: z.number().int().optional(),
	diagnosis: z.string().optional(),
	diagnosis_code: z.string().optional(),
	diagnosis_name: z.string().optional(),
	edi_claim_diagnosis_guid: z.string().optional(),
	edi_claim_diagnosis_replicated: z.string().optional(),
	intervention_code: z.string().optional(),
	is_flagged_diagnosis: z.boolean().optional(),
	is_inpatient: z.boolean().optional(),
	original_visit_date: z.string().optional(),
	patient_number: z.string().optional(),
	recorded_on: z.string().optional(),
	site_code: z.string().optional(),
	site_code_type: z.string().optional(),
	visit_number: z.string().optional(),
});

/**
 * Inferred success response type for the add claim diagnosis operation.
 */
export type ClaimDiagnosisResponse = z.infer<typeof claimDiagnosisSchema>;

/**
 * Error statuses documented for the add claim diagnosis operation.
 */
export const addClaimDiagnosisErrorStatuses = [400, 403, 500] as const;

/**
 * Union of the error statuses documented for the add claim diagnosis operation.
 */
export type AddClaimDiagnosisErrorStatus =
	(typeof addClaimDiagnosisErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the add claim
 * diagnosis operation.
 */
export const addClaimDiagnosisErrorDescriptions = {
	400: "Bad Request - Missing required fields",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Service error occurred",
} as const satisfies Record<AddClaimDiagnosisErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the add claim diagnosis operation.
 *
 * The portal documents the standard `{ error, message }` body for every error
 * status of this operation.
 */
export const addClaimDiagnosisErrorSchema = standardClaimsErrorSchema;

/**
 * Inferred error response type for the add claim diagnosis operation.
 */
export type AddClaimDiagnosisErrorResponse = z.infer<
	typeof addClaimDiagnosisErrorSchema
>;

/**
 * Success body for the remove claim diagnosis operation.
 */
export const removeClaimDiagnosisSchema = claimOperationResultSchema;

/**
 * Inferred success response type for the remove claim diagnosis operation.
 */
export type RemoveClaimDiagnosisResponse = z.infer<
	typeof removeClaimDiagnosisSchema
>;

/**
 * Error statuses documented for the remove claim diagnosis operation.
 */
export const removeClaimDiagnosisErrorStatuses = [400, 403, 500] as const;

/**
 * Union of the error statuses documented for the remove claim diagnosis
 * operation.
 */
export type RemoveClaimDiagnosisErrorStatus =
	(typeof removeClaimDiagnosisErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the remove
 * claim diagnosis operation.
 */
export const removeClaimDiagnosisErrorDescriptions = {
	400: "Bad Request - Invalid request",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Service error occurred",
} as const satisfies Record<RemoveClaimDiagnosisErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the remove claim diagnosis operation.
 *
 * The portal documents the standard `{ error, message }` body for every error
 * status of this operation.
 */
export const removeClaimDiagnosisErrorSchema = standardClaimsErrorSchema;

/**
 * Inferred error response type for the remove claim diagnosis operation.
 */
export type RemoveClaimDiagnosisErrorResponse = z.infer<
	typeof removeClaimDiagnosisErrorSchema
>;
