import { z } from "zod";
import {
	consentErrorSchema,
	consentFlag,
	consentInteger,
	consentText,
} from "./shared";

/**
 * Documented entity types for callback endpoints.
 */
export const callbackEntityTypes = [
	"claim",
	"preauth",
	"authorization",
] as const;

export type CallbackEntityType = (typeof callbackEntityTypes)[number];

/**
 * Documented deployment environments for callback endpoints.
 */
export const callbackEnvironments = ["production", "sandbox"] as const;

export type CallbackEnvironment = (typeof callbackEnvironments)[number];

/**
 * Documented HTTP methods for callback operations.
 */
export const callbackOperationMethods = [
	"GET",
	"POST",
	"PUT",
	"PATCH",
	"DELETE",
] as const;

export type CallbackOperationMethod = (typeof callbackOperationMethods)[number];

/**
 * Documented actions for callback operations.
 */
export const callbackOperationActions = ["status_changed"] as const;

export type CallbackOperationAction = (typeof callbackOperationActions)[number];

/**
 * Retry policy object attached to a callback endpoint or operation.
 */
export const callbackRetryConfigSchema = z.looseObject({
	max_attempts: consentInteger,
});

export type CallbackRetryConfig = z.infer<typeof callbackRetryConfigSchema>;

/**
 * Tenant object returned by `POST /api/v1/tenants`.
 */
export const tenantSchema = z.looseObject({
	tenant_id: consentText,
	name: consentText,
	tenant_code: consentText,
	type: consentText,
	primaryEmail: consentText,
	primaryPhone: consentText,
});

export type TenantResponse = z.infer<typeof tenantSchema>;

export const createTenantErrorStatuses = [400, 401, 409] as const;

export type CreateTenantErrorStatus =
	(typeof createTenantErrorStatuses)[number];

export const createTenantErrorDescriptions = {
	400: "Bad Request - Validation failed",
	401: "Unauthorized - Missing or invalid token",
	409: "Conflict - Tenant already exists",
} as const satisfies Record<CreateTenantErrorStatus, string>;

export const createTenantErrorSchema = consentErrorSchema;

export type CreateTenantErrorResponse = z.infer<typeof createTenantErrorSchema>;

/**
 * Callback operation object returned by the Status Callbacks API.
 */
export const callbackOperationSchema = z.looseObject({
	operation_id: consentText,
	id: consentInteger,
	endpoint_id: consentText,
	name: consentText,
	action: consentText,
	method: consentText,
	path: consentText,
	path_url_override: consentText,
	request_content_type: consentText,
	headers: z.record(z.string(), z.unknown()).nullable().optional(),
	timeout_ms: consentInteger,
	retry_config: callbackRetryConfigSchema.nullable().optional(),
	is_active: consentFlag,
	created_at: consentText,
	updated_at: consentText,
});

export type CallbackOperation = z.infer<typeof callbackOperationSchema>;

/**
 * Callback endpoint object returned by the Status Callbacks API.
 */
export const callbackEndpointSchema = z.looseObject({
	endpoint_id: consentText,
	tenant_id: consentText,
	name: consentText,
	entity_type: consentText,
	environment: consentText,
	base_url: consentText,
	auth_type: consentText,
	facility_fr_code: consentText,
	tenant_code: consentText,
	secret_ref: consentText,
	headers: z.record(z.string(), z.unknown()).nullable().optional(),
	timeout_ms: consentInteger,
	retry_config: callbackRetryConfigSchema.nullable().optional(),
	is_active: consentFlag,
	operations: z.array(callbackOperationSchema).nullable().optional(),
	created_at: consentText,
	updated_at: consentText,
});

export type CallbackEndpoint = z.infer<typeof callbackEndpointSchema>;

/**
 * Response returned by `GET /api/v1/tenants/{tenant_id}/endpoints`.
 */
export const listCallbackEndpointsResponseSchema = z.array(
	callbackEndpointSchema,
);

export type ListCallbackEndpointsResponse = z.infer<
	typeof listCallbackEndpointsResponseSchema
>;

/**
 * Response returned by
 * `GET /api/v1/tenants/{tenant_id}/endpoints/{endpoint_id}/operations`.
 */
export const listCallbackOperationsResponseSchema = z.array(
	callbackOperationSchema,
);

export type ListCallbackOperationsResponse = z.infer<
	typeof listCallbackOperationsResponseSchema
>;

/**
 * Response returned when deleting a callback endpoint or operation.
 */
export const deleteCallbackResourceResponseSchema = z.looseObject({
	message: consentText,
	data: z.unknown().optional(),
});

export type DeleteCallbackResourceResponse = z.infer<
	typeof deleteCallbackResourceResponseSchema
>;

export const registerCallbackEndpointErrorStatuses = [400, 404, 500] as const;

export type RegisterCallbackEndpointErrorStatus =
	(typeof registerCallbackEndpointErrorStatuses)[number];

export const registerCallbackEndpointErrorDescriptions = {
	400: "Bad Request - Validation failed",
	404: "Not Found",
	500: "Internal Server Error",
} as const satisfies Record<RegisterCallbackEndpointErrorStatus, string>;

export const registerCallbackEndpointErrorSchema = consentErrorSchema;

export type RegisterCallbackEndpointErrorResponse = z.infer<
	typeof registerCallbackEndpointErrorSchema
>;

export const listCallbackEndpointsErrorStatuses = [400, 500] as const;

export type ListCallbackEndpointsErrorStatus =
	(typeof listCallbackEndpointsErrorStatuses)[number];

export const listCallbackEndpointsErrorDescriptions = {
	400: "Bad Request - Validation failed",
	500: "Internal Server Error",
} as const satisfies Record<ListCallbackEndpointsErrorStatus, string>;

export const listCallbackEndpointsErrorSchema = consentErrorSchema;

export type ListCallbackEndpointsErrorResponse = z.infer<
	typeof listCallbackEndpointsErrorSchema
>;

export const updateCallbackEndpointErrorStatuses = [400, 404, 500] as const;

export type UpdateCallbackEndpointErrorStatus =
	(typeof updateCallbackEndpointErrorStatuses)[number];

export const updateCallbackEndpointErrorDescriptions = {
	400: "Bad Request - Validation failed",
	404: "Not Found",
	500: "Internal Server Error",
} as const satisfies Record<UpdateCallbackEndpointErrorStatus, string>;

export const updateCallbackEndpointErrorSchema = consentErrorSchema;

export type UpdateCallbackEndpointErrorResponse = z.infer<
	typeof updateCallbackEndpointErrorSchema
>;

export const deleteCallbackEndpointResponseSchema =
	deleteCallbackResourceResponseSchema;

export type DeleteCallbackEndpointResponse = DeleteCallbackResourceResponse;

export const deleteCallbackEndpointErrorStatuses = [400, 404, 500] as const;

export type DeleteCallbackEndpointErrorStatus =
	(typeof deleteCallbackEndpointErrorStatuses)[number];

export const deleteCallbackEndpointErrorDescriptions = {
	400: "Bad Request - Validation failed",
	404: "Not Found",
	500: "Internal Server Error",
} as const satisfies Record<DeleteCallbackEndpointErrorStatus, string>;

export const deleteCallbackEndpointErrorSchema = consentErrorSchema;

export type DeleteCallbackEndpointErrorResponse = z.infer<
	typeof deleteCallbackEndpointErrorSchema
>;

export const registerCallbackOperationErrorStatuses = [400, 500] as const;

export type RegisterCallbackOperationErrorStatus =
	(typeof registerCallbackOperationErrorStatuses)[number];

export const registerCallbackOperationErrorDescriptions = {
	400: "Bad Request - Validation failed",
	500: "Internal Server Error",
} as const satisfies Record<RegisterCallbackOperationErrorStatus, string>;

export const registerCallbackOperationErrorSchema = consentErrorSchema;

export type RegisterCallbackOperationErrorResponse = z.infer<
	typeof registerCallbackOperationErrorSchema
>;

export const listCallbackOperationsErrorStatuses = [400, 500] as const;

export type ListCallbackOperationsErrorStatus =
	(typeof listCallbackOperationsErrorStatuses)[number];

export const listCallbackOperationsErrorDescriptions = {
	400: "Bad Request - Validation failed",
	500: "Internal Server Error",
} as const satisfies Record<ListCallbackOperationsErrorStatus, string>;

export const listCallbackOperationsErrorSchema = consentErrorSchema;

export type ListCallbackOperationsErrorResponse = z.infer<
	typeof listCallbackOperationsErrorSchema
>;

export const getCallbackOperationErrorStatuses = [400, 404, 500] as const;

export type GetCallbackOperationErrorStatus =
	(typeof getCallbackOperationErrorStatuses)[number];

export const getCallbackOperationErrorDescriptions = {
	400: "Bad Request - Validation failed",
	404: "Not Found",
	500: "Internal Server Error",
} as const satisfies Record<GetCallbackOperationErrorStatus, string>;

export const getCallbackOperationErrorSchema = consentErrorSchema;

export type GetCallbackOperationErrorResponse = z.infer<
	typeof getCallbackOperationErrorSchema
>;

export const updateCallbackOperationErrorStatuses = [400, 404, 500] as const;

export type UpdateCallbackOperationErrorStatus =
	(typeof updateCallbackOperationErrorStatuses)[number];

export const updateCallbackOperationErrorDescriptions = {
	400: "Bad Request - Validation failed",
	404: "Not Found",
	500: "Internal Server Error",
} as const satisfies Record<UpdateCallbackOperationErrorStatus, string>;

export const updateCallbackOperationErrorSchema = consentErrorSchema;

export type UpdateCallbackOperationErrorResponse = z.infer<
	typeof updateCallbackOperationErrorSchema
>;

export const deleteCallbackOperationResponseSchema =
	deleteCallbackResourceResponseSchema;

export type DeleteCallbackOperationResponse = DeleteCallbackResourceResponse;

export const deleteCallbackOperationErrorStatuses = [400, 404, 500] as const;

export type DeleteCallbackOperationErrorStatus =
	(typeof deleteCallbackOperationErrorStatuses)[number];

export const deleteCallbackOperationErrorDescriptions = {
	400: "Bad Request - Validation failed",
	404: "Not Found",
	500: "Internal Server Error",
} as const satisfies Record<DeleteCallbackOperationErrorStatus, string>;

export const deleteCallbackOperationErrorSchema = consentErrorSchema;

export type DeleteCallbackOperationErrorResponse = z.infer<
	typeof deleteCallbackOperationErrorSchema
>;
