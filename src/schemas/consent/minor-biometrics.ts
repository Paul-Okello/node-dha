import { z } from "zod";
import { consentErrorSchema, consentFlag, consentText } from "./shared";

/**
 * Documented lifecycle statuses for a minor's fingerprint match.
 */
export const minorBiometricsMatchStatuses = [
	"pending",
	"matched",
	"no_match",
	"failed",
] as const;

export type MinorBiometricsMatchStatus =
	(typeof minorBiometricsMatchStatuses)[number];

/**
 * Next-action descriptor returned on a minor's fingerprint match response.
 */
export const minorBiometricsNextActionSchema = z.looseObject({
	type: consentText,
});

export type MinorBiometricsNextAction = z.infer<
	typeof minorBiometricsNextActionSchema
>;

/**
 * Match record returned by `POST /api/v1/biometrics/matches` and
 * `GET /api/v1/biometrics/matches/{match_id}`.
 */
export const minorBiometricsMatchSchema = z.looseObject({
	authorization_id: consentText,
	error_code: consentText,
	error_detail: consentText,
	expires_at: consentText,
	match_id: consentText,
	matched: consentFlag,
	next_action: minorBiometricsNextActionSchema.nullable().optional(),
	status: consentText,
});

export type MinorBiometricsMatch = z.infer<typeof minorBiometricsMatchSchema>;

export const requestMinorFingerprintMatchErrorStatuses = [
	400, 401, 403, 422, 500, 503,
] as const;

export type RequestMinorFingerprintMatchErrorStatus =
	(typeof requestMinorFingerprintMatchErrorStatuses)[number];

export const requestMinorFingerprintMatchErrorDescriptions = {
	400: "Bad Request - Missing required capture identifiers or invalid input",
	401: "Unauthorized",
	403: "Forbidden",
	422: "Unprocessable Entity",
	500: "Internal Server Error",
	503: "Service Unavailable",
} as const satisfies Record<RequestMinorFingerprintMatchErrorStatus, string>;

export const requestMinorFingerprintMatchErrorSchema = consentErrorSchema;

export type RequestMinorFingerprintMatchErrorResponse = z.infer<
	typeof requestMinorFingerprintMatchErrorSchema
>;

export const getMinorFingerprintMatchErrorStatuses = [
	400, 401, 403, 404, 500,
] as const;

export type GetMinorFingerprintMatchErrorStatus =
	(typeof getMinorFingerprintMatchErrorStatuses)[number];

export const getMinorFingerprintMatchErrorDescriptions = {
	400: "Bad Request",
	401: "Unauthorized",
	403: "Forbidden",
	404: "Not Found - Match not found",
	500: "Internal Server Error",
} as const satisfies Record<GetMinorFingerprintMatchErrorStatus, string>;

export const getMinorFingerprintMatchErrorSchema = consentErrorSchema;

export type GetMinorFingerprintMatchErrorResponse = z.infer<
	typeof getMinorFingerprintMatchErrorSchema
>;
