import { numericLike } from "../../shared/numeric";
import { z } from "zod";
import { standardClaimsErrorSchema } from "../shared/errors";
import { claimOperationResultSchema } from "./shared";

/**
 * Claim line item returned by the add and edit line operations.
 *
 * Both operations document the same response shape. The portal marks every
 * property as not required, so every property is optional here. Note that
 * `quantity` and `unit_price` are numbers in responses even though the add
 * operation accepts them as numeric strings.
 */
export const claimLineItemSchema = z.looseObject({
	attributes: z.string().optional(),
	bill_from: z.string().optional(),
	bill_to: z.string().optional(),
	charge_date: z.string().optional(),
	discount: numericLike.optional(),
	discount_reason: z.string().optional(),
	doctor_code: z.string().optional(),
	doctor_name: z.string().optional(),
	id: z.string().optional(),
	intervention_code: z.string().optional(),
	invoice: z.string().optional(),
	is_active: z.boolean().optional(),
	is_cancellation: z.boolean().optional(),
	is_return: z.boolean().optional(),
	item_code: z.string().optional(),
	item_name: z.string().optional(),
	line_copay: numericLike.optional(),
	line_net_amount: numericLike.optional(),
	line_number: z.string().optional(),
	line_total_amount: numericLike.optional(),
	linked_invoice_line: z.string().optional(),
	map_request: z.string().optional(),
	map_request_description: z.string().optional(),
	mapped_slade_code: z.string().optional(),
	nhif_rebate_amount: numericLike.optional(),
	patient_discount_amount: numericLike.optional(),
	patient_net_price: numericLike.optional(),
	pmf_line_status: z.string().optional(),
	quantity: numericLike.optional(),
	scheme_code: z.string().optional(),
	scheme_name: z.string().optional(),
	sponsor_net_price: numericLike.optional(),
	uhc_exceeded: z.boolean().optional(),
	unit: z.string().optional(),
	unit_price: numericLike.optional(),
});

/**
 * Inferred success response type for the claim line item operations.
 */
export type ClaimLineItem = z.infer<typeof claimLineItemSchema>;

/**
 * Error statuses documented for the add claim line operation.
 */
export const addClaimLineErrorStatuses = [400, 403, 500] as const;

/**
 * Union of the error statuses documented for the add claim line operation.
 */
export type AddClaimLineErrorStatus =
	(typeof addClaimLineErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the add claim
 * line operation.
 */
export const addClaimLineErrorDescriptions = {
	400: "Bad Request - Missing required fields or invalid request",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Service error occurred",
} as const satisfies Record<AddClaimLineErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the add claim line operation.
 *
 * The portal documents the standard `{ error, message }` body for every error
 * status of this operation.
 */
export const addClaimLineErrorSchema = standardClaimsErrorSchema;

/**
 * Inferred error response type for the add claim line operation.
 */
export type AddClaimLineErrorResponse = z.infer<typeof addClaimLineErrorSchema>;

/**
 * Error statuses documented for the edit claim line operation.
 */
export const editClaimLineErrorStatuses = [400, 403, 500] as const;

/**
 * Union of the error statuses documented for the edit claim line operation.
 */
export type EditClaimLineErrorStatus =
	(typeof editClaimLineErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the edit
 * claim line operation.
 */
export const editClaimLineErrorDescriptions = {
	400: "Bad Request - Invalid request",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Service error occurred",
} as const satisfies Record<EditClaimLineErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the edit claim line operation.
 *
 * The portal documents the standard `{ error, message }` body for every error
 * status of this operation.
 */
export const editClaimLineErrorSchema = standardClaimsErrorSchema;

/**
 * Inferred error response type for the edit claim line operation.
 */
export type EditClaimLineErrorResponse = z.infer<
	typeof editClaimLineErrorSchema
>;

/**
 * Success body for the remove claim line operation.
 */
export const removeClaimLineSchema = claimOperationResultSchema;

/**
 * Inferred success response type for the remove claim line operation.
 */
export type RemoveClaimLineResponse = z.infer<typeof removeClaimLineSchema>;

/**
 * Error statuses documented for the remove claim line operation.
 */
export const removeClaimLineErrorStatuses = [400, 403, 500] as const;

/**
 * Union of the error statuses documented for the remove claim line operation.
 */
export type RemoveClaimLineErrorStatus =
	(typeof removeClaimLineErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the remove
 * claim line operation.
 */
export const removeClaimLineErrorDescriptions = {
	400: "Bad Request - Invalid request",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Service error occurred",
} as const satisfies Record<RemoveClaimLineErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the remove claim line operation.
 *
 * The portal documents the standard `{ error, message }` body for every error
 * status of this operation.
 */
export const removeClaimLineErrorSchema = standardClaimsErrorSchema;

/**
 * Inferred error response type for the remove claim line operation.
 */
export type RemoveClaimLineErrorResponse = z.infer<
	typeof removeClaimLineErrorSchema
>;

/**
 * Status record returned after a rejected or failed claim line is resubmitted.
 *
 * The portal does not specify the date-time format of `resubmitted_at` or the
 * allowed values of `status`, so both are plain strings.
 */
export const claimLineResubmissionSchema = z.looseObject({
	line_id: z.string().optional(),
	message: z.string().optional(),
	resubmitted_at: z.string().optional(),
	status: z.string().optional(),
});

/**
 * Inferred success response type for the resubmit claim line operation.
 */
export type ClaimLineResubmissionResponse = z.infer<
	typeof claimLineResubmissionSchema
>;

/**
 * Error statuses documented for the resubmit claim line operation.
 */
export const resubmitClaimLineErrorStatuses = [400, 403, 500] as const;

/**
 * Union of the error statuses documented for the resubmit claim line operation.
 */
export type ResubmitClaimLineErrorStatus =
	(typeof resubmitClaimLineErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the resubmit
 * claim line operation.
 */
export const resubmitClaimLineErrorDescriptions = {
	400: "Bad Request - Invalid request",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Service error occurred",
} as const satisfies Record<ResubmitClaimLineErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the resubmit claim line operation.
 *
 * The portal documents the standard `{ error, message }` body for every error
 * status of this operation.
 */
export const resubmitClaimLineErrorSchema = standardClaimsErrorSchema;

/**
 * Inferred error response type for the resubmit claim line operation.
 */
export type ResubmitClaimLineErrorResponse = z.infer<
	typeof resubmitClaimLineErrorSchema
>;
