import { z } from "zod";
import { shrErrorSchema } from "./shared";

/**
 * Visit types a consent can open: `OP` for outpatient and `IP` for inpatient.
 */
export const consentVisitTypes = ["OP", "IP"] as const;

/**
 * Union of the visit types documented for SHR consent.
 */
export type ConsentVisitType = (typeof consentVisitTypes)[number];

/**
 * Decision values accepted by the verify operation.
 *
 * `Approve` and `1` approve the consent. `Reject` and `0` refuse it. The
 * reference accepts both spellings. Omitting the decision approves.
 */
export const consentDecisions = ["Approve", "Reject", "1", "0"] as const;

/**
 * Union of the decision values accepted by the verify operation.
 */
export type ConsentDecision = (typeof consentDecisions)[number];

/**
 * How a representative relates to the patient.
 */
export const representativeRelationships = [
	"Healthcare Proxy",
	"Sibling",
	"Principal",
	"Other",
] as const;

/**
 * Union of the representative relationships documented for SHR consent.
 */
export type RepresentativeRelationship =
	(typeof representativeRelationships)[number];

/**
 * Success body of the request consent operation.
 *
 * `otp_record` is absent on an emergency consent, and `consent_token` and
 * `visit_id` are returned only on an emergency consent, which is approved
 * without a password. The portal marks every property as not required.
 */
export const consentRequestResponseSchema = z.looseObject({
	consent_id: z.string().optional(),
	consent_status: z.string().optional(),
	consent_token: z.string().optional(),
	emergency: z.boolean().optional(),
	message: z.string().optional(),
	otp_record: z.string().optional(),
	status: z.string().optional(),
	visit_id: z.string().optional(),
	visit_type: z.enum(consentVisitTypes).optional(),
});

/**
 * Inferred success response type for the request consent operation.
 */
export type ConsentRequestResponse = z.infer<
	typeof consentRequestResponseSchema
>;

/**
 * Error statuses documented for the request consent operation.
 */
export const requestConsentErrorStatuses = [400, 401, 403, 409, 500] as const;

/**
 * Union of the error statuses documented for the request consent operation.
 */
export type RequestConsentErrorStatus =
	(typeof requestConsentErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the request
 * consent operation.
 *
 * The `satisfies` constraint gives compile-time exhaustiveness: adding a
 * documented status without a description, or describing an undocumented
 * status, is a type error.
 */
export const requestConsentErrorDescriptions = {
	400: "Bad Request - Missing or invalid fields",
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - Tenant context required",
	409: "Conflict - the patient already has an open visit at this facility. Close it, or keep using it and refresh its consent token, before starting a new one.",
	500: "Internal Server Error - Upstream failure",
} as const satisfies Record<RequestConsentErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the request consent operation.
 *
 * The portal documents the `{ error, message, trace_id }` body for every error
 * status of this operation.
 */
export const requestConsentErrorSchema = shrErrorSchema;

/**
 * Inferred error response type for the request consent operation.
 */
export type RequestConsentErrorResponse = z.infer<
	typeof requestConsentErrorSchema
>;

/**
 * Success body of the verify consent operation.
 *
 * `consent_token` is issued when an OTP approval opens a visit. `end_date` is
 * returned only when the verification completes an OTP-gated visit closure. A
 * closure verification does not issue a token.
 */
export const consentVerificationResponseSchema = z.looseObject({
	consent_id: z.string().optional(),
	consent_status: z.string().optional(),
	consent_token: z.string().optional(),
	end_date: z.string().optional(),
	message: z.string().optional(),
	status: z.string().optional(),
	visit_id: z.string().optional(),
});

/**
 * Inferred success response type for the verify consent operation.
 */
export type ConsentVerificationResponse = z.infer<
	typeof consentVerificationResponseSchema
>;

/**
 * Error statuses documented for the verify consent operation.
 */
export const verifyConsentErrorStatuses = [400, 401, 403, 409, 500] as const;

/**
 * Union of the error statuses documented for the verify consent operation.
 */
export type VerifyConsentErrorStatus =
	(typeof verifyConsentErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the verify
 * consent operation.
 */
export const verifyConsentErrorDescriptions = {
	400: "Bad Request - Missing or invalid fields",
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - Tenant context required",
	409: "Conflict - this consent has already been approved or rejected.",
	500: "Internal Server Error - Upstream failure",
} as const satisfies Record<VerifyConsentErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the verify consent operation.
 */
export const verifyConsentErrorSchema = shrErrorSchema;

/**
 * Inferred error response type for the verify consent operation.
 */
export type VerifyConsentErrorResponse = z.infer<
	typeof verifyConsentErrorSchema
>;

/**
 * Success body of the poll consent status operation.
 *
 * `visit_id` is present once the consent has been approved.
 */
export const consentStatusResponseSchema = z.looseObject({
	consent_id: z.string().optional(),
	consent_status: z.string().optional(),
	message: z.string().optional(),
	status: z.string().optional(),
	visit_id: z.string().optional(),
});

/**
 * Inferred success response type for the poll consent status operation.
 */
export type ConsentStatusResponse = z.infer<typeof consentStatusResponseSchema>;

/**
 * Error statuses documented for the poll consent status operation.
 */
export const getConsentStatusErrorStatuses = [400, 401, 403, 500] as const;

/**
 * Union of the error statuses documented for the poll consent status operation.
 */
export type GetConsentStatusErrorStatus =
	(typeof getConsentStatusErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the poll
 * consent status operation.
 */
export const getConsentStatusErrorDescriptions = {
	400: "Bad Request - Missing consent id",
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Upstream failure",
} as const satisfies Record<GetConsentStatusErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the poll consent status operation.
 */
export const getConsentStatusErrorSchema = shrErrorSchema;

/**
 * Inferred error response type for the poll consent status operation.
 */
export type GetConsentStatusErrorResponse = z.infer<
	typeof getConsentStatusErrorSchema
>;

/**
 * Success body of the resend consent OTP operation.
 *
 * `otp_record` identifies the newly issued OTP. Verify with this value, not the
 * one from the original consent request.
 */
export const otpResendResponseSchema = z.looseObject({
	consent_id: z.string().optional(),
	consent_status: z.string().optional(),
	message: z.string().optional(),
	otp_record: z.string().optional(),
	status: z.string().optional(),
	visit_type: z.enum(consentVisitTypes).optional(),
});

/**
 * Inferred success response type for the resend consent OTP operation.
 */
export type OtpResendResponse = z.infer<typeof otpResendResponseSchema>;

/**
 * Error statuses documented for the resend consent OTP operation.
 */
export const resendConsentOtpErrorStatuses = [400, 401, 403, 500] as const;

/**
 * Union of the error statuses documented for the resend consent OTP operation.
 */
export type ResendConsentOtpErrorStatus =
	(typeof resendConsentOtpErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the resend
 * consent OTP operation.
 */
export const resendConsentOtpErrorDescriptions = {
	400: "Bad Request - Missing consent id",
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Upstream failure",
} as const satisfies Record<ResendConsentOtpErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the resend consent OTP operation.
 */
export const resendConsentOtpErrorSchema = shrErrorSchema;

/**
 * Inferred error response type for the resend consent OTP operation.
 */
export type ResendConsentOtpErrorResponse = z.infer<
	typeof resendConsentOtpErrorSchema
>;

/**
 * Success body of the refresh visit consent operation.
 */
export const visitConsentRefreshResponseSchema = z.looseObject({
	consent_token: z.string().optional(),
	message: z.string().optional(),
	status: z.string().optional(),
});

/**
 * Inferred success response type for the refresh visit consent operation.
 */
export type VisitConsentRefreshResponse = z.infer<
	typeof visitConsentRefreshResponseSchema
>;

/**
 * Error statuses documented for the refresh visit consent operation.
 */
export const refreshVisitConsentErrorStatuses = [400, 401, 403, 500] as const;

/**
 * Union of the error statuses documented for the refresh visit consent
 * operation.
 */
export type RefreshVisitConsentErrorStatus =
	(typeof refreshVisitConsentErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the refresh
 * visit consent operation.
 */
export const refreshVisitConsentErrorDescriptions = {
	400: "Bad Request - Missing visit id",
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Upstream failure",
} as const satisfies Record<RefreshVisitConsentErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the refresh visit consent operation.
 */
export const refreshVisitConsentErrorSchema = shrErrorSchema;

/**
 * Inferred error response type for the refresh visit consent operation.
 */
export type RefreshVisitConsentErrorResponse = z.infer<
	typeof refreshVisitConsentErrorSchema
>;

/**
 * Success body of the close visit operation.
 *
 * Closing an OTP-gated visit returns `otp_record`, which must be verified to
 * complete the closure. An immediate closure returns `end_date` instead.
 */
export const visitClosureResponseSchema = z.looseObject({
	consent_id: z.string().optional(),
	end_date: z.string().optional(),
	message: z.string().optional(),
	otp_record: z.string().optional(),
	status: z.string().optional(),
	visit_id: z.string().optional(),
});

/**
 * Inferred success response type for the close visit operation.
 */
export type VisitClosureResponse = z.infer<typeof visitClosureResponseSchema>;

/**
 * Error statuses documented for the close visit operation.
 */
export const closeVisitErrorStatuses = [400, 401, 403, 500] as const;

/**
 * Union of the error statuses documented for the close visit operation.
 */
export type CloseVisitErrorStatus = (typeof closeVisitErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the close
 * visit operation.
 */
export const closeVisitErrorDescriptions = {
	400: "Bad Request - Missing visit id",
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Upstream failure",
} as const satisfies Record<CloseVisitErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the close visit operation.
 */
export const closeVisitErrorSchema = shrErrorSchema;

/**
 * Inferred error response type for the close visit operation.
 */
export type CloseVisitErrorResponse = z.infer<typeof closeVisitErrorSchema>;

/**
 * One open-consent visit.
 *
 * The reference documents `visit_id` as the only identifier in the list. Other
 * members are kept as JSON, so none is stripped.
 */
export const openVisitSchema = z
	.object({
		visit_id: z.string().optional(),
	})
	.catchall(z.json());

/**
 * Inferred type of one open-consent visit.
 */
export type OpenVisit = z.infer<typeof openVisitSchema>;

/**
 * Success body of the list open visits operation.
 *
 * An empty `visits` array means the patient has no open visit at the facility.
 * The reference also documents a `404` for that case, so both are handled.
 */
export const openVisitsResponseSchema = z.looseObject({
	message: z.string().optional(),
	status: z.string().optional(),
	visits: z.array(openVisitSchema).optional(),
});

/**
 * Inferred success response type for the list open visits operation.
 */
export type OpenVisitsResponse = z.infer<typeof openVisitsResponseSchema>;

/**
 * Error statuses documented for the list open visits operation.
 */
export const listOpenVisitsErrorStatuses = [400, 401, 403, 404, 500] as const;

/**
 * Union of the error statuses documented for the list open visits operation.
 */
export type ListOpenVisitsErrorStatus =
	(typeof listOpenVisitsErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the list open
 * visits operation.
 */
export const listOpenVisitsErrorDescriptions = {
	400: "Bad Request - Missing identifiers",
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - Tenant context required",
	404: "No open visits for this patient at this facility - request fresh consent.",
	500: "Internal Server Error - Upstream failure",
} as const satisfies Record<ListOpenVisitsErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the list open visits operation.
 */
export const listOpenVisitsErrorSchema = shrErrorSchema;

/**
 * Inferred error response type for the list open visits operation.
 */
export type ListOpenVisitsErrorResponse = z.infer<
	typeof listOpenVisitsErrorSchema
>;
