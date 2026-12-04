import { z, type ZodType } from "zod";
import {
	detailedClaimsErrorSchema,
	standardClaimsErrorSchema,
	type DetailedClaimsErrorResponse,
	type StandardClaimsErrorResponse,
} from "../shared/errors";

/**
 * Creates the pagination envelope used by several Eligibility API endpoints.
 *
 * The API reference lists the envelope fields but does not mark them as
 * required. For that reason every field is optional in the runtime schema and
 * in the inferred TypeScript type. The `next` and `previous` links are also
 * nullable because the workflow documentation contains populated examples in
 * which both values are `null`.
 *
 * @typeParam TResultSchema - Zod schema used to validate one `results[]` item.
 * @param resultSchema - Schema for the endpoint-specific result item.
 * @returns A Zod object schema for the paginated response envelope.
 */
export function createPaginatedResponseSchema<TResultSchema extends ZodType>(
	resultSchema: TResultSchema,
) {
	return z.looseObject({
		count: z.number().int().optional(),
		currentPage: z.number().int().optional(),
		endIndex: z.number().int().optional(),
		next: z.string().nullable().optional(),
		pageSize: z.number().int().optional(),
		previous: z.string().nullable().optional(),
		results: z.array(resultSchema).optional(),
		startIndex: z.number().int().optional(),
		totalPages: z.number().int().optional(),
	});
}

/**
 * Standard error body documented for Eligibility facility bed occupancy.
 *
 * This is an alias of the shared standard claims error schema. It is kept as a
 * separate export so the Eligibility module's public names do not change.
 */
export const standardEligibilityErrorSchema = standardClaimsErrorSchema;

export type StandardEligibilityErrorResponse = StandardClaimsErrorResponse;

/**
 * Detailed error body documented for the patient-scoped Eligibility endpoints.
 *
 * This is an alias of the shared detailed claims error schema. The shape is a
 * superset of the standard error body and adds `code`, `details`, and `source`.
 */
export const detailedEligibilityErrorSchema = detailedClaimsErrorSchema;

export type DetailedEligibilityErrorResponse = DetailedClaimsErrorResponse;
