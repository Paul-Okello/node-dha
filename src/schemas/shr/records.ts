import { z } from "zod";
import { opaqueJsonObjectSchema } from "../shared/json";
import { shrErrorSchema } from "./shared";

/**
 * Bundle types accepted when submitting a FHIR bundle.
 */
export const bundleTypes = ["collection", "transaction", "batch"] as const;

/**
 * Union of the bundle types accepted by the Shared Health Record.
 */
export type BundleType = (typeof bundleTypes)[number];

/**
 * Status values accepted by the referral query's `status` filter.
 */
export const serviceRequestStatuses = [
	"draft",
	"active",
	"on-hold",
	"revoked",
	"completed",
	"entered-in-error",
	"unknown",
] as const;

/**
 * Union of the referral statuses accepted by the referral query.
 */
export type ServiceRequestStatus = (typeof serviceRequestStatuses)[number];

/**
 * Success body of the submit bundle operation.
 *
 * Processing is asynchronous. A success response means the bundle was accepted
 * and queued, not that every resource was stored. `mediator_id` echoes the
 * bundle `id`, so keep it for follow-up.
 */
export const bundleAcceptanceResponseSchema = z.looseObject({
	mediator_id: z.string().optional(),
	message: z.string().optional(),
	status: z.string().optional(),
});

/**
 * Inferred success response type for the submit bundle operation.
 */
export type BundleAcceptanceResponse = z.infer<
	typeof bundleAcceptanceResponseSchema
>;

/**
 * Error statuses documented for the submit bundle operation.
 */
export const submitBundleErrorStatuses = [400, 401, 403, 500] as const;

/**
 * Union of the error statuses documented for the submit bundle operation.
 */
export type SubmitBundleErrorStatus =
	(typeof submitBundleErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the submit
 * bundle operation.
 */
export const submitBundleErrorDescriptions = {
	400: "Bad request - the payload failed validation, for example a missing `Bundle.id`, a missing `resourceType` or a malformed entry.",
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Upstream failure",
} as const satisfies Record<SubmitBundleErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the submit bundle operation.
 */
export const submitBundleErrorSchema = shrErrorSchema;

/**
 * Inferred error response type for the submit bundle operation.
 */
export type SubmitBundleErrorResponse = z.infer<typeof submitBundleErrorSchema>;

/**
 * Success body of the fetch patient records operation.
 *
 * The reference returns FHIR resources keyed by resource type and does not
 * expand them, so the response is a JSON object whose members are JSON values.
 */
export const patientRecordsResponseSchema = opaqueJsonObjectSchema;

/**
 * Inferred success response type for the fetch patient records operation.
 */
export type PatientRecordsResponse = z.infer<
	typeof patientRecordsResponseSchema
>;

/**
 * Error statuses documented for the fetch patient records operation.
 */
export const getPatientRecordsErrorStatuses = [
	400, 401, 403, 404, 500,
] as const;

/**
 * Union of the error statuses documented for the fetch patient records
 * operation.
 */
export type GetPatientRecordsErrorStatus =
	(typeof getPatientRecordsErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the fetch
 * patient records operation.
 */
export const getPatientRecordsErrorDescriptions = {
	400: "Bad Request - Missing identifiers or consent token",
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - the consent token is invalid or has expired (refresh it for the open visit), or the tenant context is missing.",
	404: "Patient not found.",
	500: "Internal Server Error - Upstream failure",
} as const satisfies Record<GetPatientRecordsErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the fetch patient records operation.
 */
export const getPatientRecordsErrorSchema = shrErrorSchema;

/**
 * Inferred error response type for the fetch patient records operation.
 */
export type GetPatientRecordsErrorResponse = z.infer<
	typeof getPatientRecordsErrorSchema
>;

/**
 * Error statuses documented for the observation query.
 */
export const queryObservationsErrorStatuses = [400, 401, 403, 500] as const;

/**
 * Union of the error statuses documented for the observation query.
 */
export type QueryObservationsErrorStatus =
	(typeof queryObservationsErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the
 * observation query.
 */
export const queryObservationsErrorDescriptions = {
	400: "Bad Request - Missing subject, consent token or PUID, or the consent token is not valid for this patient",
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Upstream failure",
} as const satisfies Record<QueryObservationsErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the observation query.
 */
export const queryObservationsErrorSchema = shrErrorSchema;

/**
 * Inferred error response type for the observation query.
 */
export type QueryObservationsErrorResponse = z.infer<
	typeof queryObservationsErrorSchema
>;

/**
 * Error statuses documented for the referral query.
 */
export const queryServiceRequestsErrorStatuses = [400, 401, 403, 500] as const;

/**
 * Union of the error statuses documented for the referral query.
 */
export type QueryServiceRequestsErrorStatus =
	(typeof queryServiceRequestsErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the referral
 * query.
 */
export const queryServiceRequestsErrorDescriptions = {
	400: "Bad Request - Upstream rejected the query",
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Upstream failure",
} as const satisfies Record<QueryServiceRequestsErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the referral query.
 */
export const queryServiceRequestsErrorSchema = shrErrorSchema;

/**
 * Inferred error response type for the referral query.
 */
export type QueryServiceRequestsErrorResponse = z.infer<
	typeof queryServiceRequestsErrorSchema
>;

/**
 * Success body of the resource security labels operation.
 *
 * `data` and `pagination` are objects whose members the reference does not
 * expand. No example is published, so they are typed as JSON objects.
 */
export const resourceLabelsResponseSchema = z.looseObject({
	data: opaqueJsonObjectSchema.optional(),
	message: z.string().optional(),
	pagination: opaqueJsonObjectSchema.optional(),
	status: z.string().optional(),
	status_code: z.number().int().optional(),
});

/**
 * Inferred success response type for the resource security labels operation.
 */
export type ResourceLabelsResponse = z.infer<
	typeof resourceLabelsResponseSchema
>;

/**
 * Error statuses documented for the resource security labels operation.
 */
export const getResourceLabelsErrorStatuses = [400, 401, 403, 500] as const;

/**
 * Union of the error statuses documented for the resource security labels
 * operation.
 */
export type GetResourceLabelsErrorStatus =
	(typeof getResourceLabelsErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the resource
 * security labels operation.
 */
export const getResourceLabelsErrorDescriptions = {
	400: "Bad request - neither `resource_name` nor `code` was provided.",
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Upstream failure",
} as const satisfies Record<GetResourceLabelsErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the resource security labels
 * operation.
 */
export const getResourceLabelsErrorSchema = shrErrorSchema;

/**
 * Inferred error response type for the resource security labels operation.
 */
export type GetResourceLabelsErrorResponse = z.infer<
	typeof getResourceLabelsErrorSchema
>;

/**
 * One security label in the catalogue.
 *
 * The reference example shows these five members. The portal does not expand
 * the item schema, so unknown members are preserved as JSON.
 */
export const securityLabelSchema = z
	.object({
		description: z.string().optional(),
		display: z.string().optional(),
		label: z.string().optional(),
		sensitivity_level: z.string().optional(),
		system: z.string().optional(),
	})
	.catchall(z.json());

/**
 * Inferred type of one security label.
 */
export type SecurityLabel = z.infer<typeof securityLabelSchema>;

/**
 * Pagination block of the security label catalogue, as shown by the reference
 * example.
 */
export const securityLabelPaginationSchema = z
	.object({
		current_page: z.number().int().optional(),
		per_page: z.number().int().optional(),
		total_count: z.number().int().optional(),
		total_pages: z.number().int().optional(),
	})
	.catchall(z.json());

/**
 * Success body of the security label catalogue operation.
 */
export const securityLabelCatalogueResponseSchema = z.looseObject({
	data: z.array(securityLabelSchema).optional(),
	message: z.string().optional(),
	pagination: securityLabelPaginationSchema.optional(),
	status: z.string().optional(),
	status_code: z.number().int().optional(),
});

/**
 * Inferred success response type for the security label catalogue operation.
 */
export type SecurityLabelCatalogueResponse = z.infer<
	typeof securityLabelCatalogueResponseSchema
>;

/**
 * Error statuses documented for the security label catalogue operation.
 */
export const getSecurityLabelsErrorStatuses = [401, 403, 500] as const;

/**
 * Union of the error statuses documented for the security label catalogue
 * operation.
 */
export type GetSecurityLabelsErrorStatus =
	(typeof getSecurityLabelsErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the security
 * label catalogue operation.
 */
export const getSecurityLabelsErrorDescriptions = {
	401: "Unauthorized - Invalid or missing authentication token",
	403: "Forbidden - Tenant context required",
	500: "Internal Server Error - Upstream failure",
} as const satisfies Record<GetSecurityLabelsErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the security label catalogue
 * operation.
 */
export const getSecurityLabelsErrorSchema = shrErrorSchema;

/**
 * Inferred error response type for the security label catalogue operation.
 */
export type GetSecurityLabelsErrorResponse = z.infer<
	typeof getSecurityLabelsErrorSchema
>;
