import type { HttpClient } from "../../core/http-client";
import {
	getAuthorizationsErrorSchema,
	getAuthorizationsResponseSchema,
	type GetAuthorizationsResponse,
} from "../../schemas/consent/authorizations";
import {
	createQueryString,
	createRequestHeaders,
} from "../shared/request-utils";
import type { FacilityScopedConsentRequestOptions } from "../shared/types";

/**
 * Look up an authorization by consent token.
 *
 * Serialized as the `token` query parameter.
 */
export interface AuthorizationByToken {
	token: string;
	patientId?: never;
	guid?: never;
}

/**
 * Look up authorizations by beneficiary Client Registry ID.
 *
 * Serialized as the `patient_id` query parameter.
 */
export interface AuthorizationByPatientId {
	patientId: string;
	token?: never;
	guid?: never;
}

/**
 * Look up an authorization by authorization GUID.
 *
 * Serialized as the `guid` query parameter.
 */
export interface AuthorizationByGuid {
	guid: string;
	token?: never;
	patientId?: never;
}

/**
 * Parameters for retrieving an existing authorization.
 *
 * Supply exactly one of `token`, `patientId`, or `guid`.
 */
export type GetAuthorizationsParams = FacilityScopedConsentRequestOptions &
	(AuthorizationByToken | AuthorizationByPatientId | AuthorizationByGuid);

/**
 * Retrieves one or more existing authorizations by consent token, patient ID,
 * or authorization GUID.
 *
 * This function calls `GET /api/v1/claims/authorizations`.
 *
 * Documented success status: `200`.
 * Documented error statuses: `400` (validation failed), `403` (forbidden), and
 * `500` (server error).
 */
export async function getAuthorizations(
	http: HttpClient,
	params: GetAuthorizationsParams,
): Promise<GetAuthorizationsResponse> {
	const queryString = createQueryString([
		["token", params.token],
		["patient_id", params.patientId],
		["guid", params.guid],
	]);

	return http.request(
		`/api/v1/claims/authorizations${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			signal: params.signal,
		},
		getAuthorizationsResponseSchema,
		getAuthorizationsErrorSchema,
	);
}
