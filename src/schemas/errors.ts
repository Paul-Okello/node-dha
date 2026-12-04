import { z } from "zod";

export const dhaErrorResponseSchema = z.object({
	error: z.string(),
	message: z.string(),
});

export type DhaErrorResponse = z.infer<typeof dhaErrorResponseSchema>;
