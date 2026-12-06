import { z } from "zod";
import { consentErrorSchema, consentInteger, consentText } from "./shared";

/**
 * Reason types visibly published by the DHA portal for OTP whitelist requests.
 *
 * The portal indicates additional values exist in its expandable enum list, so
 * request inputs also accept arbitrary strings.
 */
export const otpWhitelistReasonTypes = [
	"OTHER",
	"OLD",
	"AMPUTEE",
	"EXPIRED",
	"MEDICAL_CONDITION",
	"BIOMETRIC_FAILURE",
] as const;

export type OtpWhitelistReasonType = (typeof otpWhitelistReasonTypes)[number];

/**
 * Uploaded attachment record returned on an OTP whitelist request.
 */
export const otpWhitelistAttachmentSchema = z.looseObject({
	contentType: consentText,
	description: consentText,
	guid: consentText,
	uploadedFile: consentText,
});

export type OtpWhitelistAttachment = z.infer<
	typeof otpWhitelistAttachmentSchema
>;

/**
 * OTP whitelist request record returned by create and list operations.
 */
export const otpWhitelistRequestSchema = z.looseObject({
	attachments: z.array(otpWhitelistAttachmentSchema).nullable().optional(),
	beneficiaryCrId: consentText,
	beneficiaryName: consentText,
	facilityFrCode: consentText,
	facilityName: consentText,
	guid: consentText,
	reason: consentText,
	reasonType: consentText,
	reviewedByUser: consentText,
	reviewerResponseNotes: z.array(z.unknown()).nullable().optional(),
	status: consentText,
});

export type OtpWhitelistRequest = z.infer<typeof otpWhitelistRequestSchema>;

export const createOtpWhitelistResponseSchema = otpWhitelistRequestSchema;

export type CreateOtpWhitelistResponse = OtpWhitelistRequest;

export const createOtpWhitelistErrorStatuses = [400, 403, 500] as const;

export type CreateOtpWhitelistErrorStatus =
	(typeof createOtpWhitelistErrorStatuses)[number];

export const createOtpWhitelistErrorDescriptions = {
	400: "Bad Request",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<CreateOtpWhitelistErrorStatus, string>;

export const createOtpWhitelistErrorSchema = consentErrorSchema;

export type CreateOtpWhitelistErrorResponse = z.infer<
	typeof createOtpWhitelistErrorSchema
>;

/**
 * Paginated response returned by `GET /api/v1/patients/otp-whitelists/callback`.
 */
export const getOtpWhitelistsResponseSchema = z.looseObject({
	count: consentInteger,
	currentPage: consentInteger,
	endIndex: consentInteger,
	next: consentText,
	pageSize: consentInteger,
	previous: consentText,
	results: z.array(otpWhitelistRequestSchema).nullable().optional(),
	startIndex: consentInteger,
	totalPages: consentInteger,
});

export type GetOtpWhitelistsResponse = z.infer<
	typeof getOtpWhitelistsResponseSchema
>;

export const getOtpWhitelistsErrorStatuses = [400, 403] as const;

export type GetOtpWhitelistsErrorStatus =
	(typeof getOtpWhitelistsErrorStatuses)[number];

export const getOtpWhitelistsErrorDescriptions = {
	400: "Bad Request",
	403: "Forbidden",
} as const satisfies Record<GetOtpWhitelistsErrorStatus, string>;

export const getOtpWhitelistsErrorSchema = consentErrorSchema;

export type GetOtpWhitelistsErrorResponse = z.infer<
	typeof getOtpWhitelistsErrorSchema
>;
