import type { HttpClient } from "../../core/http-client";
import { createQueryString } from "../../core/query-string";
import {
	getResourceLabelsErrorSchema,
	getSecurityLabelsErrorSchema,
	resourceLabelsResponseSchema,
	securityLabelCatalogueResponseSchema,
	type ResourceLabelsResponse,
	type SecurityLabelCatalogueResponse,
} from "../../schemas/shr/records";
import { createHeaders } from "../shared/request-utils";
import type { ShrRequestOptions } from "../shared/types";

/**
 * Parameters for looking up the security labels of a resource type or code.
 *
 * At least one of `resourceName` or `code` is required. A lookup with neither is
 * rejected with `400`, so the type requires one of them.
 */
export type GetResourceLabelsParams = ShrRequestOptions & {
	/**
	 * Per-visit consent token issued on verification, or refreshed for an open visit.
	 *
	 * Sent as the `X-Consent-Token` header.
	 */
	consentToken: string;
} & (
		| {
				/**
				 * FHIR resource type to look up, such as `Condition`.
				 *
				 * Serialized as `resource_name`.
				 */
				resourceName: string;

				/**
				 * Specific code to look up.
				 *
				 * Serialized as `code`.
				 */
				code?: string;
		  }
		| {
				/**
				 * Specific code to look up.
				 *
				 * Serialized as `code`.
				 */
				code: string;

				/**
				 * FHIR resource type to look up.
				 *
				 * Serialized as `resource_name`.
				 */
				resourceName?: string;
		  }
	);

/**
 * Parameters for reading the security label catalogue.
 */
export interface GetSecurityLabelsParams extends ShrRequestOptions {
	/**
	 * Per-visit consent token issued on verification, or refreshed for an open visit.
	 *
	 * Sent as the `X-Consent-Token` header.
	 */
	consentToken: string;
}

/**
 * Returns the security labels the Shared Health Record supports for a resource type
 * and/or code.
 *
 * This function calls `GET /api/v1/shr/resource-labels`. Labels determine what a
 * consent grants access to, so read them before building a consent request or
 * interpreting records.
 *
 * Documented success status: `200`.
 * Documented error statuses: `400` (neither `resource_name` nor `code` was provided),
 * `401`, `403` (tenant context required), and `500`. Error responses use the
 * `{ error, message, trace_id }` object shape.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, and at least one of `resourceName` or
 * `code`, plus an optional abort signal.
 * @returns The validated label lookup, including `data` and `pagination`.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function getResourceLabels(
	http: HttpClient,
	params: GetResourceLabelsParams,
): Promise<ResourceLabelsResponse> {
	const queryString = createQueryString([
		["resource_name", params.resourceName],
		["code", params.code],
	]);

	return http.request(
		`/api/v1/shr/resource-labels${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createHeaders(
				[["X-Consent-Token", params.consentToken]],
				params.headers,
			),
			signal: params.signal,
		},
		resourceLabelsResponseSchema,
		getResourceLabelsErrorSchema,
	);
}

/**
 * Returns every security and confidentiality label the Shared Health Record
 * recognises.
 *
 * This function calls `GET /api/v1/shr/security-labels`. Read it once and cache the
 * result. These labels are attached to resources when a bundle is submitted, and they
 * appear on resources read back. Confidentiality labels `N` and `R` come from the HL7
 * v3 Confidentiality system. Sensitivity labels such as `HIV`, `PSY`, and `SUD` come
 * from the HL7 v3 ActCode system.
 *
 * Documented success status: `200`.
 * Documented error statuses: `401`, `403` (tenant context required), and `500`.
 * Error responses use the `{ error, message, trace_id }` object shape.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, optional headers, and an optional
 * abort signal.
 * @returns The validated label catalogue.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function getSecurityLabels(
	http: HttpClient,
	params: GetSecurityLabelsParams,
): Promise<SecurityLabelCatalogueResponse> {
	return http.request(
		"/api/v1/shr/security-labels",
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createHeaders(
				[["X-Consent-Token", params.consentToken]],
				params.headers,
			),
			signal: params.signal,
		},
		securityLabelCatalogueResponseSchema,
		getSecurityLabelsErrorSchema,
	);
}
