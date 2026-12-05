import { numericLike } from "../../shared/numeric";
import { z } from "zod";
import { standardClaimsErrorSchema } from "../shared/errors";
import { opaqueJsonObjectSchema } from "../shared/json";

/**
 * Provider-side preview of a virtual claim.
 *
 * The portal marks every property as not required. `claim_attachments`,
 * `claim_diagnoses`, `claim_doctors`, `interventions`, and `invoices` are arrays
 * whose item members the reference does not expand. `invoices` contains the
 * claim lines whose `line_guid` values are required by the line-removal
 * operation.
 */
export const claimPreviewSchema = z.looseObject({
	authorization_code: z.string().optional(),
	claim_attachments: z.array(opaqueJsonObjectSchema).optional(),
	claim_attachments_count: z.number().int().optional(),
	claim_auth_status: z.string().optional(),
	claim_diagnoses: z.array(opaqueJsonObjectSchema).optional(),
	claim_doctors: z.array(opaqueJsonObjectSchema).optional(),
	created_by_name: z.string().optional(),
	diagnoses_count: z.number().int().optional(),
	id: z.string().optional(),
	interventions: z.array(opaqueJsonObjectSchema).optional(),
	invoice_attachments_count: z.number().int().optional(),
	invoices: z.array(opaqueJsonObjectSchema).optional(),
	is_negative: z.boolean().optional(),
	is_zero: z.boolean().optional(),
	member_number: z.string().optional(),
	number_of_invoices: z.number().int().optional(),
	patient_name: z.string().optional(),
	patient_number: z.string().optional(),
	provider_name: z.string().optional(),
	scheme_code: z.string().optional(),
	scheme_name: z.string().optional(),
	service_type: z.string().optional(),
	total_claim_amount: numericLike.optional(),
	total_claim_copay: numericLike.optional(),
	total_claim_discount: numericLike.optional(),
	total_claim_net_amount: numericLike.optional(),
	total_claim_splits: numericLike.optional(),
	visit_end: z.string().optional(),
	visit_start: z.string().optional(),
	workflow_state: z.string().optional(),
});

/**
 * Inferred success response type for the provider claim preview operation.
 */
export type ClaimPreviewResponse = z.infer<typeof claimPreviewSchema>;

/**
 * Error statuses documented for the provider claim preview operation.
 */
export const previewProviderClaimErrorStatuses = [400, 403, 500] as const;

/**
 * Union of the error statuses documented for the provider claim preview
 * operation.
 */
export type PreviewProviderClaimErrorStatus =
	(typeof previewProviderClaimErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the provider
 * claim preview operation.
 */
export const previewProviderClaimErrorDescriptions = {
	400: "Bad Request - Invalid request",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Service error occurred",
} as const satisfies Record<PreviewProviderClaimErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the provider claim preview operation.
 *
 * The portal documents the standard `{ error, message }` body for every error
 * status of this operation.
 */
export const previewProviderClaimErrorSchema = standardClaimsErrorSchema;

/**
 * Inferred error response type for the provider claim preview operation.
 */
export type PreviewProviderClaimErrorResponse = z.infer<
	typeof previewProviderClaimErrorSchema
>;

/**
 * Payer-side preview of a claim after it has reached the payer.
 *
 * `results` contains payer claim records. The portal does not expand the members
 * of each record, so each record is a JSON object.
 */
export const payerClaimPreviewSchema = z.looseObject({
	pageSize: z.number().int().optional(),
	results: z.array(opaqueJsonObjectSchema).optional(),
});

/**
 * Inferred success response type for the payer claim preview operation.
 */
export type PayerClaimPreviewResponse = z.infer<typeof payerClaimPreviewSchema>;

/**
 * Error statuses documented for the payer claim preview operation.
 */
export const previewPayerClaimErrorStatuses = [400, 403, 500] as const;

/**
 * Union of the error statuses documented for the payer claim preview operation.
 */
export type PreviewPayerClaimErrorStatus =
	(typeof previewPayerClaimErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the payer
 * claim preview operation.
 */
export const previewPayerClaimErrorDescriptions = {
	400: "Bad Request - Invalid request",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Service error occurred",
} as const satisfies Record<PreviewPayerClaimErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the payer claim preview operation.
 *
 * The portal documents the standard `{ error, message }` body for every error
 * status of this operation.
 */
export const previewPayerClaimErrorSchema = standardClaimsErrorSchema;

/**
 * Inferred error response type for the payer claim preview operation.
 */
export type PreviewPayerClaimErrorResponse = z.infer<
	typeof previewPayerClaimErrorSchema
>;
