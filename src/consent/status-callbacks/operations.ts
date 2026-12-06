import type { HttpClient } from "../../core/http-client";
import {
	callbackOperationSchema,
	deleteCallbackOperationErrorSchema,
	deleteCallbackOperationResponseSchema,
	getCallbackOperationErrorSchema,
	listCallbackOperationsErrorSchema,
	listCallbackOperationsResponseSchema,
	registerCallbackOperationErrorSchema,
	updateCallbackOperationErrorSchema,
	type CallbackOperation,
	type CallbackOperationAction,
	type CallbackOperationMethod,
	type DeleteCallbackOperationResponse,
	type ListCallbackOperationsResponse,
} from "../../schemas/consent/status-callbacks";
import { compactObject, createQueryString } from "../shared/request-utils";
import type { ConsentRequestOptions } from "../shared/types";

/**
 * Parameters for registering a callback operation on an endpoint.
 */
export interface RegisterCallbackOperationParams extends ConsentRequestOptions {
	/**
	 * Endpoint identifier the operation belongs to.
	 */
	endpointId: string;

	/**
	 * Tenant path segment. Defaults to the documented literal `_`.
	 */
	tenantId?: string;

	/**
	 * Trigger action. Documented value is `status_changed`.
	 *
	 * Serialized as `action`.
	 */
	action: CallbackOperationAction | (string & {});

	/**
	 * HTTP method (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`). DHA recommends
	 * `POST`.
	 *
	 * Serialized as `method`.
	 */
	method: CallbackOperationMethod | (string & {});

	/**
	 * Display name for the operation.
	 *
	 * Serialized as `name`.
	 */
	name: string;

	/**
	 * Relative path appended to the endpoint's `base_url`. Required unless
	 * `pathUrlOverride` is provided.
	 *
	 * Serialized as `path`.
	 */
	path?: string;

	/**
	 * Optional absolute URL replacing `base_url` + `path`.
	 *
	 * Serialized as `path_url_override`.
	 */
	pathUrlOverride?: string;

	/**
	 * Optional request content type (default `application/json`).
	 *
	 * Serialized as `request_content_type`.
	 */
	requestContentType?: string;

	/**
	 * Optional headers sent by the HIE on callback delivery.
	 *
	 * Serialized as `headers` in the JSON body.
	 */
	callbackHeaders?: Record<string, string>;

	/**
	 * Optional retry policy configuration.
	 *
	 * Serialized as `retry_config`.
	 */
	retryConfig?: Record<string, unknown>;

	/**
	 * Optional delivery timeout in milliseconds.
	 *
	 * Serialized as `timeout_ms`.
	 */
	timeoutMs?: number;
}

/**
 * Parameters for listing active operations under an endpoint.
 */
export interface ListCallbackOperationsParams extends ConsentRequestOptions {
	/**
	 * Endpoint identifier to list operations for.
	 */
	endpointId: string;

	/**
	 * Non-empty tenant path segment ignored by DHA. Defaults to `_`.
	 */
	tenantId?: string;

	/**
	 * Optional action filter, e.g. `status_changed`.
	 *
	 * Serialized as `action`.
	 */
	action?: CallbackOperationAction | (string & {});
}

/**
 * Parameters for reading a single callback operation by ID.
 */
export interface GetCallbackOperationParams extends ConsentRequestOptions {
	/**
	 * Operation identifier.
	 */
	operationId: string;
}

/**
 * Parameters for partially updating a callback operation.
 */
export interface UpdateCallbackOperationParams extends ConsentRequestOptions {
	/**
	 * Operation identifier.
	 */
	operationId: string;

	action?: CallbackOperationAction | (string & {});

	/**
	 * Replaces the entire stored callback header map on the operation.
	 *
	 * Serialized as `headers` in the JSON body.
	 */
	callbackHeaders?: Record<string, string>;

	isActive?: boolean;
	method?: CallbackOperationMethod | (string & {});
	name?: string;
	path?: string;
	pathUrlOverride?: string | null;
	requestContentType?: string;
	timeoutMs?: number;
}

/**
 * Parameters for deleting a callback operation while keeping its parent endpoint.
 */
export interface DeleteCallbackOperationParams extends ConsentRequestOptions {
	/**
	 * Operation identifier.
	 */
	operationId: string;
}

/**
 * Registers a callback operation on an endpoint.
 *
 * Calls `POST /api/v1/tenants/{tenant_id}/endpoints/{endpoint_id}/operations`
 * with `tenant_id` defaulting to `_`.
 */
export async function registerCallbackOperation(
	http: HttpClient,
	params: RegisterCallbackOperationParams,
): Promise<CallbackOperation> {
	const encodedTenantId = encodeURIComponent(params.tenantId ?? "_");
	const encodedEndpointId = encodeURIComponent(params.endpointId);

	return http.request(
		`/api/v1/tenants/${encodedTenantId}/endpoints/${encodedEndpointId}/operations`,
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: params.headers,
			body: compactObject({
				action: params.action,
				method: params.method,
				name: params.name,
				path: params.path,
				path_url_override: params.pathUrlOverride,
				request_content_type: params.requestContentType,
				headers: params.callbackHeaders,
				retry_config: params.retryConfig,
				timeout_ms: params.timeoutMs,
			}),
			signal: params.signal,
		},
		callbackOperationSchema,
		registerCallbackOperationErrorSchema,
	);
}

/**
 * Lists active callback operations under an endpoint.
 *
 * Calls `GET /api/v1/tenants/{tenant_id}/endpoints/{endpoint_id}/operations`
 * with `tenant_id` defaulting to `_`.
 */
export async function listCallbackOperations(
	http: HttpClient,
	params: ListCallbackOperationsParams,
): Promise<ListCallbackOperationsResponse> {
	const encodedTenantId = encodeURIComponent(params.tenantId ?? "_");
	const encodedEndpointId = encodeURIComponent(params.endpointId);
	const queryString = createQueryString([["action", params.action]]);

	return http.request(
		`/api/v1/tenants/${encodedTenantId}/endpoints/${encodedEndpointId}/operations${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		listCallbackOperationsResponseSchema,
		listCallbackOperationsErrorSchema,
	);
}

/**
 * Reads a single callback operation, including inactive ones.
 *
 * Calls `GET /api/v1/tenants/endpoints/operations/{operation_id}`.
 */
export async function getCallbackOperation(
	http: HttpClient,
	params: GetCallbackOperationParams,
): Promise<CallbackOperation> {
	const encodedOperationId = encodeURIComponent(params.operationId);

	return http.request(
		`/api/v1/tenants/endpoints/operations/${encodedOperationId}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		callbackOperationSchema,
		getCallbackOperationErrorSchema,
	);
}

/**
 * Partially updates a callback operation.
 *
 * Calls `PATCH /api/v1/tenants/endpoints/operations/{operation_id}`.
 */
export async function updateCallbackOperation(
	http: HttpClient,
	params: UpdateCallbackOperationParams,
): Promise<CallbackOperation> {
	const encodedOperationId = encodeURIComponent(params.operationId);

	return http.request(
		`/api/v1/tenants/endpoints/operations/${encodedOperationId}`,
		{
			method: "PATCH",
			accessToken: params.accessToken,
			headers: params.headers,
			body: compactObject({
				action: params.action,
				headers: params.callbackHeaders,
				is_active: params.isActive,
				method: params.method,
				name: params.name,
				path: params.path,
				path_url_override: params.pathUrlOverride,
				request_content_type: params.requestContentType,
				timeout_ms: params.timeoutMs,
			}),
			signal: params.signal,
		},
		callbackOperationSchema,
		updateCallbackOperationErrorSchema,
	);
}

/**
 * Deletes a callback operation while keeping its parent endpoint.
 *
 * Calls `DELETE /api/v1/tenants/endpoints/operations/{operation_id}`.
 */
export async function deleteCallbackOperation(
	http: HttpClient,
	params: DeleteCallbackOperationParams,
): Promise<DeleteCallbackOperationResponse> {
	const encodedOperationId = encodeURIComponent(params.operationId);

	return http.request(
		`/api/v1/tenants/endpoints/operations/${encodedOperationId}`,
		{
			method: "DELETE",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		deleteCallbackOperationResponseSchema,
		deleteCallbackOperationErrorSchema,
	);
}
