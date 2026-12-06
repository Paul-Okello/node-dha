import { z } from "zod";
import { integerLike } from "../shared/numeric";
import { consentErrorSchema, consentInteger, consentText } from "./shared";

/**
 * Dispatch acknowledgement returned by `POST /api/v1/biometrics/enrollments`
 * and `POST /api/v1/biometrics/verifications`.
 */
export const biometricsDispatchResponseSchema = z.looseObject({
	job_id: consentText,
	next_action: consentText,
	status: consentText,
});

export type BiometricsDispatchResponse = z.infer<
	typeof biometricsDispatchResponseSchema
>;

export const enrollMinorFingerprintResponseSchema =
	biometricsDispatchResponseSchema;

export type EnrollMinorFingerprintResponse = BiometricsDispatchResponse;

export const enrollMinorFingerprintErrorStatuses = [
	400, 401, 403, 422, 500, 503,
] as const;

export type EnrollMinorFingerprintErrorStatus =
	(typeof enrollMinorFingerprintErrorStatuses)[number];

export const enrollMinorFingerprintErrorDescriptions = {
	400: "Bad Request - Missing required capture fields",
	401: "Unauthorized",
	403: "Forbidden",
	422: "Unprocessable Entity - Missing callback prerequisite or invalid state",
	500: "Internal Server Error",
	503: "Service Unavailable",
} as const satisfies Record<EnrollMinorFingerprintErrorStatus, string>;

export const enrollMinorFingerprintErrorSchema = consentErrorSchema;

export type EnrollMinorFingerprintErrorResponse = z.infer<
	typeof enrollMinorFingerprintErrorSchema
>;

export const verifyMinorFingerprintResponseSchema =
	biometricsDispatchResponseSchema;

export type VerifyMinorFingerprintResponse = BiometricsDispatchResponse;

export const verifyMinorFingerprintErrorStatuses = [
	400, 401, 403, 422, 500, 503,
] as const;

export type VerifyMinorFingerprintErrorStatus =
	(typeof verifyMinorFingerprintErrorStatuses)[number];

export const verifyMinorFingerprintErrorDescriptions = {
	400: "Bad Request",
	401: "Unauthorized",
	403: "Forbidden",
	422: "Unprocessable Entity - Missing callback prerequisite or invalid state",
	500: "Internal Server Error",
	503: "Service Unavailable",
} as const satisfies Record<VerifyMinorFingerprintErrorStatus, string>;

export const verifyMinorFingerprintErrorSchema = consentErrorSchema;

export type VerifyMinorFingerprintErrorResponse = z.infer<
	typeof verifyMinorFingerprintErrorSchema
>;

/**
 * Enrollment status returned by `GET /api/v1/biometrics/enrollment-status`.
 */
export const minorEnrollmentStatusResponseSchema = z.looseObject({
	enrollment_status: consentText,
	non_verified: z.array(integerLike).nullable().optional(),
	total: consentInteger,
	verified: z.array(integerLike).nullable().optional(),
});

export type MinorEnrollmentStatusResponse = z.infer<
	typeof minorEnrollmentStatusResponseSchema
>;

export const getMinorEnrollmentStatusErrorStatuses = [
	400, 401, 403, 500,
] as const;

export type GetMinorEnrollmentStatusErrorStatus =
	(typeof getMinorEnrollmentStatusErrorStatuses)[number];

export const getMinorEnrollmentStatusErrorDescriptions = {
	400: "Bad Request",
	401: "Unauthorized",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<GetMinorEnrollmentStatusErrorStatus, string>;

export const getMinorEnrollmentStatusErrorSchema = consentErrorSchema;

export type GetMinorEnrollmentStatusErrorResponse = z.infer<
	typeof getMinorEnrollmentStatusErrorSchema
>;
