import { z } from "zod";
import { consentErrorSchema, consentText } from "./shared";

/**
 * Success response returned by `POST /api/v1/claims/otp` and
 * `POST /api/v1/claims/otp/discharge`.
 */
export const sendOtpResponseSchema = z.looseObject({
	data: z.looseObject({ status: consentText }).nullable().optional(),
	message: consentText,
});

export type SendOtpResponse = z.infer<typeof sendOtpResponseSchema>;

export const sendVisitOtpResponseSchema = sendOtpResponseSchema;

export type SendVisitOtpResponse = SendOtpResponse;

export const sendVisitOtpErrorStatuses = [400, 401, 403, 500] as const;

export type SendVisitOtpErrorStatus =
	(typeof sendVisitOtpErrorStatuses)[number];

export const sendVisitOtpErrorDescriptions = {
	400: "Bad Request",
	401: "Unauthorized",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<SendVisitOtpErrorStatus, string>;

export const sendVisitOtpErrorSchema = consentErrorSchema;

export type SendVisitOtpErrorResponse = z.infer<typeof sendVisitOtpErrorSchema>;

export const sendDischargeOtpResponseSchema = sendOtpResponseSchema;

export type SendDischargeOtpResponse = SendOtpResponse;

export const sendDischargeOtpErrorStatuses = [400, 401, 403, 500] as const;

export type SendDischargeOtpErrorStatus =
	(typeof sendDischargeOtpErrorStatuses)[number];

export const sendDischargeOtpErrorDescriptions = {
	400: "Bad Request",
	401: "Unauthorized",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<SendDischargeOtpErrorStatus, string>;

export const sendDischargeOtpErrorSchema = consentErrorSchema;

export type SendDischargeOtpErrorResponse = z.infer<
	typeof sendDischargeOtpErrorSchema
>;
