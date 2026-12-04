import type { HttpClient } from "../core/http-client";
import {
	accessTokenSchema,
	tokenErrorSchema,
	type AccessTokenResponse,
} from "../schemas/auth/token";

export interface TokenCredentials {
	clientId: string;
	clientSecret: string;
}

/**
 * Obtains an OAuth2 access token using client credentials.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When the success response is invalid.
 */
export async function getAccessToken(
	http: HttpClient,
	credentials: TokenCredentials,
): Promise<AccessTokenResponse> {
	const body = new URLSearchParams({
		client_id: credentials.clientId,
		client_secret: credentials.clientSecret,
	});

	return http.request(
		"/api/v1/tenants/token",
		{
			method: "POST",
			body,
			auth: "none",
		},
		accessTokenSchema,
		tokenErrorSchema,
	);
}
