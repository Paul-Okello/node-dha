import type { HttpClient } from "../../core/http-client";
import type {
	CallbackEndpoint,
	CallbackOperation,
	DeleteCallbackEndpointResponse,
	DeleteCallbackOperationResponse,
	ListCallbackEndpointsResponse,
	ListCallbackOperationsResponse,
	TenantResponse,
} from "../../schemas/consent/status-callbacks";
import {
	deleteCallbackEndpoint,
	listCallbackEndpoints,
	registerCallbackEndpoint,
	updateCallbackEndpoint,
	type DeleteCallbackEndpointParams,
	type ListCallbackEndpointsParams,
	type RegisterCallbackEndpointParams,
	type UpdateCallbackEndpointParams,
} from "./endpoints";
import {
	deleteCallbackOperation,
	getCallbackOperation,
	listCallbackOperations,
	registerCallbackOperation,
	updateCallbackOperation,
	type DeleteCallbackOperationParams,
	type GetCallbackOperationParams,
	type ListCallbackOperationsParams,
	type RegisterCallbackOperationParams,
	type UpdateCallbackOperationParams,
} from "./operations";
import { createTenant, type CreateTenantParams } from "./tenants";

/**
 * Typed client for the DHA Status Callbacks API.
 *
 * Setup order: create a tenant, register an endpoint under it, then register an
 * operation on that endpoint. Deliveries start only after the operation exists.
 *
 * Instances are normally created through `DhaClient` and accessed as
 * `client.consent.statusCallbacks`.
 */
export class StatusCallbacks {
	constructor(private readonly http: HttpClient) {}

	/**
	 * Creates a tenant on the HIE.
	 *
	 * Calls `POST /api/v1/tenants`.
	 */
	async createTenant(params: CreateTenantParams): Promise<TenantResponse> {
		return createTenant(this.http, params);
	}

	/**
	 * Registers a callback endpoint under a tenant.
	 *
	 * Calls `POST /api/v1/tenants/{tenant_id}/endpoints`.
	 */
	async registerCallbackEndpoint(
		params: RegisterCallbackEndpointParams,
	): Promise<CallbackEndpoint> {
		return registerCallbackEndpoint(this.http, params);
	}

	/**
	 * Registers a callback operation on an endpoint.
	 *
	 * Calls `POST /api/v1/tenants/{tenant_id}/endpoints/{endpoint_id}/operations`.
	 */
	async registerCallbackOperation(
		params: RegisterCallbackOperationParams,
	): Promise<CallbackOperation> {
		return registerCallbackOperation(this.http, params);
	}

	/**
	 * Lists active callback endpoints under a tenant.
	 *
	 * Calls `GET /api/v1/tenants/{tenant_id}/endpoints`.
	 */
	async listCallbackEndpoints(
		params: ListCallbackEndpointsParams,
	): Promise<ListCallbackEndpointsResponse> {
		return listCallbackEndpoints(this.http, params);
	}

	/**
	 * Lists active callback operations under an endpoint.
	 *
	 * Calls `GET /api/v1/tenants/{tenant_id}/endpoints/{endpoint_id}/operations`.
	 */
	async listCallbackOperations(
		params: ListCallbackOperationsParams,
	): Promise<ListCallbackOperationsResponse> {
		return listCallbackOperations(this.http, params);
	}

	/**
	 * Partially updates a callback endpoint.
	 *
	 * Calls `PATCH /api/v1/tenants/endpoints/{endpoint_id}`.
	 */
	async updateCallbackEndpoint(
		params: UpdateCallbackEndpointParams,
	): Promise<CallbackEndpoint> {
		return updateCallbackEndpoint(this.http, params);
	}

	/**
	 * Deletes a callback endpoint and all of its operations.
	 *
	 * Calls `DELETE /api/v1/tenants/endpoints/{endpoint_id}`.
	 */
	async deleteCallbackEndpoint(
		params: DeleteCallbackEndpointParams,
	): Promise<DeleteCallbackEndpointResponse> {
		return deleteCallbackEndpoint(this.http, params);
	}

	/**
	 * Reads a single callback operation, including inactive ones.
	 *
	 * Calls `GET /api/v1/tenants/endpoints/operations/{operation_id}`.
	 */
	async getCallbackOperation(
		params: GetCallbackOperationParams,
	): Promise<CallbackOperation> {
		return getCallbackOperation(this.http, params);
	}

	/**
	 * Partially updates a callback operation.
	 *
	 * Calls `PATCH /api/v1/tenants/endpoints/operations/{operation_id}`.
	 */
	async updateCallbackOperation(
		params: UpdateCallbackOperationParams,
	): Promise<CallbackOperation> {
		return updateCallbackOperation(this.http, params);
	}

	/**
	 * Deletes a callback operation while keeping its parent endpoint.
	 *
	 * Calls `DELETE /api/v1/tenants/endpoints/operations/{operation_id}`.
	 */
	async deleteCallbackOperation(
		params: DeleteCallbackOperationParams,
	): Promise<DeleteCallbackOperationResponse> {
		return deleteCallbackOperation(this.http, params);
	}
}
