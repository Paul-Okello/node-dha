import { z } from "zod";

export const accessTokenSchema = z.looseObject({
	access_token: z.string().min(1),
	expires_in: z.number().int().nonnegative(),
	token_type: z.string().min(1),
});

export const tokenErrorSchema = z.looseObject({
	error: z.string(),
	message: z.string(),
});

export type AccessTokenResponse = z.infer<typeof accessTokenSchema>;

export type TokenErrorResponse = z.infer<typeof tokenErrorSchema>;
