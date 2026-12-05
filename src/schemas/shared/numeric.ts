import { z } from "zod";

const toNumber = (value: unknown) =>
	typeof value === "string" &&
	value.trim() !== "" &&
	Number.isFinite(Number(value))
		? Number(value)
		: value;

export const numericLike = z.preprocess(toNumber, z.number());

export const integerLike = z.preprocess(toNumber, z.number().int());
