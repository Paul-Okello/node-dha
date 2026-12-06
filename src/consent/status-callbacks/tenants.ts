import type { HttpClient } from "../../core/http-client";
import {
	createTenantErrorSchema,
	tenantSchema,
	type TenantResponse,
} from "../../schemas/consent/status-callbacks";
import { compactObject } from "../shared/request-utils";
import type { ConsentRequestOptions } from "../shared/types";

/**
 * Parameters for creating a tenant on the HIE for status callbacks.
 */
export interface CreateTenantParams extends ConsentRequestOptions {
	/**
	 * Your system's display name.
	 *
	 * Serialized as `name`.
	 */
	name: string;

	/**
	 * Unique lowercase hyphenated code identifying you in callbacks, e.g.
	 * `ilm-a1-health-hmis`.
	 *
	 * Serialized as `tenant_code`.
	 */
	tenantCode: string;

	/**
	 * Tenant type. Documented default is `organization`.
	 *
	 * Serialized as `type`.
	 */
	type?: string;

	/**
	 * Optional primary contact email.
	 *
	 * Serialized as `primaryEmail`.
	 */
	primaryEmail?: string;

	/**
	 * Optional primary contact phone in international format.
	 *
	 * Serialized as `primaryPhone`.
	 */
	primaryPhone?: string;
}

/**
 * Creates a tenant on the HIE and returns a `tenant_id` for registering
 * callback endpoints.
 *
 * This function calls `POST /api/v1/tenants`.
 *
 * Documented success status: `200`.
 * Documented error statuses: `400` (validation failed), `401` (missing or
 * invalid token), and `409` (conflict / already exists).
 */
export async function createTenant(
	http: HttpClient,
	params: CreateTenantParams,
): Promise<TenantResponse> {
	return http.request(
		"/api/v1/tenants",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: params.headers,
			body: compactObject({
				name: params.name,
				tenant_code: params.tenantCode,
				type: params.type,
				primaryEmail: params.primaryEmail,
				primaryPhone: params.primaryPhone,
			}),
			signal: params.signal,
		},
		tenantSchema,
		createTenantErrorSchema,
	);
}
