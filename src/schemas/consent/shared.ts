import { z } from "zod";
import { integerLike, numericLike } from "../shared/numeric";

/**
 * Loose string field that tolerates `null` or omission in DHA responses.
 */
export const consentText = z.string().nullable().optional();

/**
 * Loose numeric field that coerces numeric strings and tolerates `null` or omission.
 */
export const consentNumber = numericLike.nullable().optional();

/**
 * Loose integer field that coerces integer strings and tolerates `null` or omission.
 */
export const consentInteger = integerLike.nullable().optional();

/**
 * Loose boolean field that tolerates `null` or omission.
 */
export const consentFlag = z.boolean().nullable().optional();

/**
 * Shared error body for Consent Authorizations and Status Callbacks operations.
 *
 * The Afya Connect portal lists error statuses for these endpoints without
 * exposing example error bodies. Keeping every field optional and allowing
 * unknown properties lets the SDK parse whichever DHA error envelope is
 * returned (`{ error, message }`, `{ error, message, trace_id }`, or the
 * detailed `{ code, details, error, message, source }` shape).
 */
export const consentErrorSchema = z.looseObject({
	code: consentInteger,
	details: z.array(z.string()).nullable().optional(),
	error: consentText,
	message: consentText,
	source: consentText,
	trace_id: consentText,
});

export type ConsentErrorResponse = z.infer<typeof consentErrorSchema>;
