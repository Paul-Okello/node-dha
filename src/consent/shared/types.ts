import type { FacilityContext } from "../../claims-and-preAuths/shared/types";

/**
 * Request controls shared by Consent API operations.
 */
export interface ConsentRequestOptions {
	/**
	 * OAuth2 bearer token used for the `Authorization` header.
	 *
	 * Obtain one with `client.auth.authenticate()` and pass `access_token` here.
	 */
	accessToken: string;

	/**
	 * Additional endpoint-specific headers merged after any generated headers.
	 */
	headers?: Record<string, string>;

	/**
	 * Optional abort signal forwarded to the underlying `fetch` call.
	 */
	signal?: AbortSignal;
}

/**
 * Request controls for Consent operations that accept facility context headers.
 *
 * The client's `facility` is sent by default. Supplying `facility` here
 * overrides it for this call only.
 */
export interface FacilityScopedConsentRequestOptions
	extends ConsentRequestOptions {
	/**
	 * Facility context serialized to `X-Facility-Id` and `X-Facility-Id-Type`.
	 */
	facility?: FacilityContext;
}
