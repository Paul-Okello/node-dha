import { z } from "zod";

/**
 * Builds the response envelope documented for every terminology-service
 * endpoint: `{ IsSuccess, Message, Errors, Data }`.
 *
 * The PascalCase property names are the wire names DHA publishes and are kept
 * verbatim. `Data` carries the endpoint-specific payload.
 */
export function terminologyEnvelope<T extends z.ZodTypeAny>(dataSchema: T) {
	return z.looseObject({
		IsSuccess: z.boolean().nullable().optional(),
		Message: z.string().nullable().optional(),
		Errors: z.array(z.string()).nullable().optional(),
		Data: dataSchema.nullable().optional(),
	});
}

/**
 * Error responses are not documented beyond HTTP 401, which lists no body.
 * The same envelope shape is accepted when DHA sends one.
 */
export const terminologyServiceErrorSchema = z.looseObject({
	IsSuccess: z.boolean().optional(),
	Message: z.string().nullable().optional(),
	Errors: z.array(z.string()).nullable().optional(),
	error: z.string().optional(),
	message: z.string().optional(),
});

export type TerminologyServiceError = z.infer<
	typeof terminologyServiceErrorSchema
>;
