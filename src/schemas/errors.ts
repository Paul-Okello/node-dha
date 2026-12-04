import { z } from "zod";

export const dhaErrorResponseSchema = z.looseObject({
	error: z.string(),
	message: z.string(),
});

export type DhaErrorResponse = z.infer<typeof dhaErrorResponseSchema>;
