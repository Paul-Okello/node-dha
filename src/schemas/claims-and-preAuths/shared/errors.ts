import { z } from "zod";

/**
 * Standard error body documented by the Afya Connect eClaims API reference.
 *
 * The portal describes this as the standard error response format for error
 * conditions. Both properties are strings. The portal's schema metadata marks
 * both properties as not required, so they are optional here even though real
 * responses will normally contain them.
 *
 * Keeping this schema in one place reflects the upstream standard shape. Each
 * endpoint still exports its own endpoint-specific alias and status union, so a
 * future endpoint-level divergence can be narrowed without changing every
 * endpoint contract.
 */
export const standardClaimsErrorSchema = z.looseObject({
	error: z.string(),
	message: z.string(),
});

export type StandardClaimsErrorResponse = z.infer<
	typeof standardClaimsErrorSchema
>;

/**
 * Detailed error body documented for patient-scoped eClaims endpoints.
 *
 * The portal exposes this shape on the documented error responses of the
 * Eligibility patient endpoints and of the Billing POMSF tariff and rate
 * lookups. Every property is marked as not required in the portal metadata, so
 * every property is optional here.
 *
 * The shape is a superset of the standard error body. It adds an integer
 * `code`, string-array `details`, and string `source` while retaining `error`
 * and `message`.
 */
export const detailedClaimsErrorSchema = z.looseObject({
	code: z.number().int().optional(),
	details: z.array(z.string()).optional(),
	error: z.string().optional(),
	message: z.string().optional(),
	source: z.string().optional(),
});

export type DetailedClaimsErrorResponse = z.infer<
	typeof detailedClaimsErrorSchema
>;
