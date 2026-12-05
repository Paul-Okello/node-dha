import { z } from "zod";
import { integerLike, numericLike } from "../shared/numeric";

export const registryErrorSchema = z.looseObject({
	error: z.string().optional(),
	message: z.string().optional(),
	trace_id: z.string().optional(),
});

export const registryText = z.string().nullable().optional();

export const registryNumber = numericLike.nullable().optional();

export const registryInteger = integerLike.nullable().optional();

export const registryFlag = z.boolean().nullable().optional();
