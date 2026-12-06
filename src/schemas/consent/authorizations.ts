import { z } from "zod";
import {
	consentErrorSchema,
	consentFlag,
	consentInteger,
	consentNumber,
	consentText,
} from "./shared";

/**
 * Documented service types for OTP authorization requests.
 */
export const authorizationServiceTypes = ["OUTPATIENT", "INPATIENT"] as const;

/**
 * Union of the documented authorization service types.
 */
export type AuthorizationServiceType =
	(typeof authorizationServiceTypes)[number];

/**
 * Nested SHA verification request object returned on an authorization.
 *
 * The wire spelling `embededToken` is preserved as published by DHA.
 */
export const shaVerificationRequestSchema = z.looseObject({
	embedExpiry: consentNumber,
	embededToken: consentText,
	requestId: consentText,
	requestUrl: consentText,
});

export type ShaVerificationRequest = z.infer<
	typeof shaVerificationRequestSchema
>;

/**
 * Authorization object returned by the Consent Authorizations API.
 *
 * Every field is optional and nullable, and unknown properties are preserved,
 * so upstream additions or nullable fields do not cause validation mismatches.
 */
export const authorizationSchema = z.looseObject({
	authCode: consentText,
	authorizationReason: consentText,
	authorizationType: z.array(z.string()).nullable().optional(),
	authorizingDeviceOs: consentText,
	beneficiary: consentInteger,
	beneficiaryCode: consentText,
	beneficiaryJoinDate: consentText,
	beneficiaryName: consentText,
	beneficiaryNumber: consentText,
	beneficiaryScheme: consentText,
	benefitType: consentText,
	biometricMatchLogId: consentText,
	created_by: consentText,
	dateAuthorized: consentText,
	ekycToken: consentText,
	endDate: consentText,
	expiry: consentText,
	guardian: consentInteger,
	guid: consentText,
	id: consentInteger,
	isBiometricsDischargeAuthorization: consentFlag,
	isComplete: consentFlag,
	isElective: consentFlag,
	isEmergency: consentFlag,
	isOpen: consentFlag,
	label: consentText,
	needsPreauth: consentFlag,
	notes: consentText,
	overallPreauthFinalised: consentFlag,
	parentAuthorization: consentInteger,
	parentType: consentText,
	provider: consentInteger,
	providerFid: consentText,
	providerName: consentText,
	requestedBy: consentText,
	sessionType: consentText,
	shaGuid: consentText,
	shaVerificationRequest: shaVerificationRequestSchema.nullable().optional(),
	shaVerificationRequestId: consentText,
	status: consentText,
	token: consentText,
	updated_by: consentText,
	workStationId: consentText,
});

export type Authorization = z.infer<typeof authorizationSchema>;

/**
 * Success response returned by `POST /api/v1/claims/authorize`.
 */
export const createAuthorizationResponseSchema = authorizationSchema;

export type CreateAuthorizationResponse = z.infer<
	typeof createAuthorizationResponseSchema
>;

export const createAuthorizationErrorStatuses = [400, 403, 500] as const;

export type CreateAuthorizationErrorStatus =
	(typeof createAuthorizationErrorStatuses)[number];

export const createAuthorizationErrorDescriptions = {
	400: "Bad Request - Validation failed",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<CreateAuthorizationErrorStatus, string>;

export const createAuthorizationErrorSchema = consentErrorSchema;

export type CreateAuthorizationErrorResponse = z.infer<
	typeof createAuthorizationErrorSchema
>;

/**
 * Success response returned by `GET /api/v1/claims/authorizations`.
 *
 * The portal does not publish a sample body for this endpoint. Accepting either
 * a single authorization object or an array of authorization objects handles
 * both single-record and list responses without reporting a schema mismatch.
 */
export const getAuthorizationsResponseSchema = z.union([
	z.array(authorizationSchema),
	authorizationSchema,
]);

export type GetAuthorizationsResponse = z.infer<
	typeof getAuthorizationsResponseSchema
>;

export const getAuthorizationsErrorStatuses = [400, 403, 500] as const;

export type GetAuthorizationsErrorStatus =
	(typeof getAuthorizationsErrorStatuses)[number];

export const getAuthorizationsErrorDescriptions = {
	400: "Bad Request - Validation failed",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<GetAuthorizationsErrorStatus, string>;

export const getAuthorizationsErrorSchema = consentErrorSchema;

export type GetAuthorizationsErrorResponse = z.infer<
	typeof getAuthorizationsErrorSchema
>;

/**
 * Success response returned by
 * `POST /api/v1/claims/authorizations/{consent_token}/reject`.
 */
export const rejectAuthorizationResponseSchema = z.looseObject({
	message: consentText,
});

export type RejectAuthorizationResponse = z.infer<
	typeof rejectAuthorizationResponseSchema
>;

export const rejectAuthorizationErrorStatuses = [400, 403, 500] as const;

export type RejectAuthorizationErrorStatus =
	(typeof rejectAuthorizationErrorStatuses)[number];

export const rejectAuthorizationErrorDescriptions = {
	400: "Bad Request - Validation failed",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<RejectAuthorizationErrorStatus, string>;

export const rejectAuthorizationErrorSchema = consentErrorSchema;

export type RejectAuthorizationErrorResponse = z.infer<
	typeof rejectAuthorizationErrorSchema
>;
