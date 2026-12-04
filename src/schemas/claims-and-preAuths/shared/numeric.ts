import { z } from "zod";

export const numericLike = z.preprocess(
	(value) =>
		typeof value === "string" &&
		value.trim() !== "" &&
		Number.isFinite(Number(value))
			? Number(value)
			: value,
	z.number(),
);
