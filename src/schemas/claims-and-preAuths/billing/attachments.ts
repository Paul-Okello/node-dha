import { z } from "zod";
import { standardClaimsErrorSchema } from "../shared/errors";
import { claimOperationResultSchema } from "./shared";

/**
 * Document types accepted when attaching a supporting document to a claim.
 *
 * The complete enum is taken from the portal's machine-readable page, where the
 * markdown reference collapses 26 of the 31 values behind "show more".
 */
export const claimDocumentTypes = [
	"BIO_DETAILS",
	"BIRTH_NOTIFICATION",
	"CARE_PLAN",
	"CASE_NOTE",
	"CASE_SUMMARY",
	"CERTIFIED_BURIAL_PERMIT",
	"CERTIFIED_COPY_OF_DECEASED_ID",
	"CLAIM_FORM",
	"COVER_LETTER_FROM_EMPLOYER",
	"CRITICAL_CARE_UNIT_CASE",
	"CT_SCAN",
	"DEATH_NOTICE",
	"DIALYSIS_CHART",
	"DISCHARGE_SUMMARY",
	"ENTRY_EXIT_VISA_STAMP",
	"FINAL_BILL",
	"IMAGING_ORDER",
	"IMAGING_REPORT",
	"INVOICE",
	"LAB_ORDER",
	"LAB_RESULTS",
	"MAGNETIC_RESONANCE_IMAGING",
	"MEDICAL_REPORT",
	"OTHER",
	"POST_SERVICE_IMAGING_REPORT",
	"PRE_SERVICE_IMAGING_REPORT",
	"PREAUTH_FORM",
	"PRESCRIPTION",
	"REQUEST_FORM_BY_RELEVANT_CONSULTANT",
	"RHESUS_FACTOR",
	"THEATRE_NOTES",
] as const;

/**
 * Union of the document types documented for claim attachments.
 */
export type ClaimDocumentType = (typeof claimDocumentTypes)[number];

/**
 * Attachment record returned after a claim attachment is added.
 *
 * The portal marks every property as not required. `last_retry` is a string
 * whose exact date-time format is not specified by the reference.
 */
export const claimAttachmentSchema = z.looseObject({
	attachment: z.string().optional(),
	attachment_type: z.string().optional(),
	claim: z.string().optional(),
	data: z.string().optional(),
	debug_data: z.string().optional(),
	description: z.string().optional(),
	id: z.string().optional(),
	intervention_code: z.string().optional(),
	last_retry: z.string().optional(),
	retry_count: z.number().int().optional(),
	title: z.string().optional(),
});

/**
 * Inferred success response type for the add claim attachment operation.
 */
export type ClaimAttachmentResponse = z.infer<typeof claimAttachmentSchema>;

/**
 * Error statuses documented for the add claim attachment operation.
 */
export const addClaimAttachmentErrorStatuses = [400, 403, 500] as const;

/**
 * Union of the error statuses documented for the add claim attachment operation.
 */
export type AddClaimAttachmentErrorStatus =
	(typeof addClaimAttachmentErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the add claim
 * attachment operation.
 */
export const addClaimAttachmentErrorDescriptions = {
	400: "Bad Request - Invalid request",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Service error occurred",
} as const satisfies Record<AddClaimAttachmentErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the add claim attachment operation.
 *
 * The portal documents the standard `{ error, message }` body for every error
 * status of this operation.
 */
export const addClaimAttachmentErrorSchema = standardClaimsErrorSchema;

/**
 * Inferred error response type for the add claim attachment operation.
 */
export type AddClaimAttachmentErrorResponse = z.infer<
	typeof addClaimAttachmentErrorSchema
>;

/**
 * Success body for the remove claim attachment operation.
 */
export const removeClaimAttachmentSchema = claimOperationResultSchema;

/**
 * Inferred success response type for the remove claim attachment operation.
 */
export type RemoveClaimAttachmentResponse = z.infer<
	typeof removeClaimAttachmentSchema
>;

/**
 * Error statuses documented for the remove claim attachment operation.
 */
export const removeClaimAttachmentErrorStatuses = [400, 403, 500] as const;

/**
 * Union of the error statuses documented for the remove claim attachment
 * operation.
 */
export type RemoveClaimAttachmentErrorStatus =
	(typeof removeClaimAttachmentErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the remove
 * claim attachment operation.
 */
export const removeClaimAttachmentErrorDescriptions = {
	400: "Bad Request - Invalid request",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Service error occurred",
} as const satisfies Record<RemoveClaimAttachmentErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the remove claim attachment operation.
 *
 * The portal documents the standard `{ error, message }` body for every error
 * status of this operation.
 */
export const removeClaimAttachmentErrorSchema = standardClaimsErrorSchema;

/**
 * Inferred error response type for the remove claim attachment operation.
 */
export type RemoveClaimAttachmentErrorResponse = z.infer<
	typeof removeClaimAttachmentErrorSchema
>;
