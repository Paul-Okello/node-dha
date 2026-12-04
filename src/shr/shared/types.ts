/**
 * Request controls shared by every Shared Health Record operation.
 *
 * SHR operations do not document the facility headers, so no facility context
 * is accepted. Operation-specific headers, such as `X-Consent-Token`, are typed
 * on the operations that require them.
 */
export interface ShrRequestOptions {
	/**
	 * OAuth2 bearer token used for the `Authorization` header.
	 *
	 * The SDK does not cache or refresh tokens. Obtain one with
	 * `client.auth.authenticate()` and pass `access_token` here.
	 */
	accessToken: string;

	/**
	 * Additional headers merged after the documented headers, so advanced callers
	 * can override a generated value deliberately.
	 */
	headers?: Record<string, string>;

	/**
	 * Optional abort signal forwarded to the underlying `fetch` call.
	 */
	signal?: AbortSignal;
}

/**
 * Any JSON value.
 *
 * FHIR resources are forwarded unchanged, so their members are typed as JSON
 * values. This type accepts plain objects and arrays, and rejects values such as
 * `undefined` or functions that JSON cannot represent.
 */
export type JsonValue =
	| string
	| number
	| boolean
	| null
	| ReadonlyArray<JsonValue>
	| { [key: string]: JsonValue };
