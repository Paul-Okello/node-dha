/**
 * Base URL the terminology service is documented under when no
 * `terminologyBaseUrl` is configured.
 *
 * The published reference serves the API from
 * `https://ilm-dev.dha.go.ke/adapter/facade/hie` with endpoints at
 * `/api/v1/terminology-service/...`. That host is a `-dev` environment; set
 * `DhaConfig.terminologyBaseUrl` for UAT and production.
 */
export const DEFAULT_TERMINOLOGY_BASE_URL =
	"https://ilm-dev.dha.go.ke/adapter/facade/hie";

/**
 * Request controls shared by every terminology-service operation.
 *
 * The published reference documents only `Authorization: Bearer <token>` for
 * these endpoints; there are no facility headers and no request bodies.
 */
export interface TerminologyRequestOptions {
	/**
	 * OAuth2 bearer token used for the `Authorization` header.
	 *
	 * Use `client.auth.authenticate()` and pass `access_token` here.
	 */
	accessToken: string;

	/**
	 * Additional endpoint-specific headers merged after the configured headers.
	 */
	headers?: Record<string, string>;

	/**
	 * Optional abort signal forwarded to the underlying `fetch` call.
	 */
	signal?: AbortSignal;
}
