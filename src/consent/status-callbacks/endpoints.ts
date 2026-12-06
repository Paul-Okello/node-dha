import type { HttpClient } from "../../core/http-client";
import {
	callbackEndpointSchema,
	deleteCallbackEndpointErrorSchema,
	deleteCallbackEndpointResponseSchema,
	listCallbackEndpointsErrorSchema,
	listCallbackEndpointsResponseSchema,
	registerCallbackEndpointErrorSchema,
	updateCallbackEndpointErrorSchema,
	type CallbackEndpoint,
	type CallbackEntityType,
	type CallbackEnvironment,
	type DeleteCallbackEndpointResponse,
	type ListCallbackEndpointsResponse,
} from "../../schemas/consent/status-callbacks";
import { compactObject, createQueryString } from "../shared/request-utils";
import type { ConsentRequestOptions } from "../shared/types";

/**
 * Parameters for registering a callback endpoint under a tenant.
 */
export interface RegisterCallbackEndpointParams extends ConsentRequestOptions {
	/**
	 * Tenant ID (a `tenant_code` is also accepted by DHA).
	 */
	tenantId: string;

	/**
	 * Authentication type (`none` is the only value you can set yourself;
	 * other values require an out-of-band `secretRef`).
	 *
	 * Serialized as `auth_type`.
	 */
	authType: string;

	/**
	 * Absolute base URL the HIE calls when status changes.
	 *
	 * Serialized as `base_url`.
	 */
	baseUrl: string;

	/**
	 * Entity type (`claim`, `preauth`, or `authorization`).
	 *
	 * Serialized as `entity_type`.
	 */
	entityType: CallbackEntityType | (string & {});

	/**
	 * Deployment environment (`production` or `sandbox`).
	 *
	 * Serialized as `environment`.
	 */
	environment: CallbackEnvironment | (string & {});

	/**
	 * Display label for the endpoint (need not be unique).
	 *
	 * Serialized as `name`.
	 */
	name: string;

	/**
	 * Optional Facility Registry code used as a fallback selector at delivery time.
	 *
	 * Serialized as `facility_fr_code`.
	 */
	facilityFrCode?: string;

	/**
	 * Optional tenant code (normally your client ID).
	 *
	 * Serialized as `tenant_code`.
	 */
	tenantCode?: string;

	/**
	 * Optional routing or tracing headers sent by the HIE on callback delivery.
	 *
	 * Serialized as `headers` in the JSON body (distinct from HTTP request
	 * `headers` on {@link ConsentRequestOptions}).
	 */
	callbackHeaders?: Record<string, string>;

	/**
	 * Secret reference issued by the HIE out of band. Required when `authType`
	 * is not `none`.
	 *
	 * Serialized as `secret_ref`.
	 */
	secretRef?: string;

	/**
	 * Optional retry policy configuration.
	 *
	 * Serialized as `retry_config`.
	 */
	retryConfig?: Record<string, unknown>;

	/**
	 * Optional delivery timeout in milliseconds (default `60000`).
	 *
	 * Serialized as `timeout_ms`.
	 */
	timeoutMs?: number;
}

/**
 * Parameters for listing active callback endpoints under a tenant.
 */
export interface ListCallbackEndpointsParams extends ConsentRequestOptions {
	/**
	 * Tenant ID or `facility_fr_code`.
	 */
	tenantId: string;

	/**
	 * Optional entity type filter (`claim`, `preauth`, or `authorization`).
	 *
	 * Serialized as `entity_type`.
	 */
	entityType?: CallbackEntityType | (string & {});
}

/**
 * Parameters for partially updating a callback endpoint.
 *
 * Omitted fields remain unchanged; an empty update body returns `400`.
 */
export interface UpdateCallbackEndpointParams extends ConsentRequestOptions {
	/**
	 * Identifier of the endpoint to update.
	 */
	endpointId: string;

	authType?: string;
	baseUrl?: string;
	entityType?: CallbackEntityType | (string & {});
	environment?: CallbackEnvironment | (string & {});

	/**
	 * Replaces the entire stored callback header map on the endpoint.
	 *
	 * Serialized as `headers` in the JSON body.
	 */
	callbackHeaders?: Record<string, string>;

	/**
	 * Set to `false` to pause deliveries without deleting the endpoint.
	 *
	 * Serialized as `is_active`.
	 */
	isActive?: boolean;

	name?: string;
	secretRef?: string;
	tenantCode?: string;
	timeoutMs?: number;
}

/**
 * Parameters for deleting a callback endpoint and all of its operations.
 */
export interface DeleteCallbackEndpointParams extends ConsentRequestOptions {
	/**
	 * Identifier of the endpoint to delete.
	 */
	endpointId: string;
}

/**
 * Registers a callback endpoint under a tenant.
 *
 * Calls `POST /api/v1/tenants/{tenant_id}/endpoints`.
 */
export async function registerCallbackEndpoint(
	http: HttpClient,
	params: RegisterCallbackEndpointParams,
): Promise<CallbackEndpoint> {
	const encodedTenantId = encodeURIComponent(params.tenantId);

	return http.request(
		`/api/v1/tenants/${encodedTenantId}/endpoints`,
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: params.headers,
			body: compactObject({
				auth_type: params.authType,
				base_url: params.baseUrl,
				entity_type: params.entityType,
				environment: params.environment,
				name: params.name,
				facility_fr_code: params.facilityFrCode,
				tenant_code: params.tenantCode,
				headers: params.callbackHeaders,
				secret_ref: params.secretRef,
				retry_config: params.retryConfig,
				timeout_ms: params.timeoutMs,
			}),
			signal: params.signal,
		},
		callbackEndpointSchema,
		registerCallbackEndpointErrorSchema,
	);
}

/**
 * Lists active callback endpoints under a tenant.
 *
 * Calls `GET /api/v1/tenants/{tenant_id}/endpoints`.
 */
export async function listCallbackEndpoints(
	http: HttpClient,
	params: ListCallbackEndpointsParams,
): Promise<ListCallbackEndpointsResponse> {
	const encodedTenantId = encodeURIComponent(params.tenantId);
	const queryString = createQueryString([["entity_type", params.entityType]]);

	return http.request(
		`/api/v1/tenants/${encodedTenantId}/endpoints${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		listCallbackEndpointsResponseSchema,
		listCallbackEndpointsErrorSchema,
	);
}

/**
 * Partially updates a callback endpoint.
 *
 * Calls `PATCH /api/v1/tenants/endpoints/{endpoint_id}`.
 */
export async function updateCallbackEndpoint(
	http: HttpClient,
	params: UpdateCallbackEndpointParams,
): Promise<CallbackEndpoint> {
	const encodedEndpointId = encodeURIComponent(params.endpointId);

	return http.request(
		`/api/v1/tenants/endpoints/${encodedEndpointId}`,
		{
			method: "PATCH",
			accessToken: params.accessToken,
			headers: params.headers,
			body: compactObject({
				auth_type: params.authType,
				base_url: params.baseUrl,
				entity_type: params.entityType,
				environment: params.environment,
				headers: params.callbackHeaders,
				is_active: params.isActive,
				name: params.name,
				secret_ref: params.secretRef,
				tenant_code: params.tenantCode,
				timeout_ms: params.timeoutMs,
			}),
			signal: params.signal,
		},
		callbackEndpointSchema,
		updateCallbackEndpointErrorSchema,
	);
}

/**
 * Deletes a callback endpoint and all of its operations.
 *
 * Calls `DELETE /api/v1/tenants/endpoints/{endpoint_id}`.
 */
export async function deleteCallbackEndpoint(
	http: HttpClient,
	params: DeleteCallbackEndpointParams,
): Promise<DeleteCallbackEndpointResponse> {
	const encodedEndpointId = encodeURIComponent(params.endpointId);

	return http.request(
		`/api/v1/tenants/endpoints/${encodedEndpointId}`,
		{
			method: "DELETE",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		deleteCallbackEndpointResponseSchema,
		deleteCallbackEndpointErrorSchema,
	);
}
