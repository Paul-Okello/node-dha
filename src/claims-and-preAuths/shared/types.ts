/**
 * Facility-identifying context, sent as the `X-Facility-Id` and
 * `X-Facility-Id-Type` headers.
 *
 * The reference currently documents `fr-code` as the only supported identifier
 * type. The property is optional because `fr-code` is also the sensible default
 * when a facility identifier is supplied.
 */
export interface FacilityContext {
	/**
	 * Facility Registry (FR) code identifying the facility.
	 *
	 * Example: `FID-47-115307-8`.
	 */
	id: string;

	/**
	 * Type of identifier supplied in {@link FacilityContext.id}.
	 *
	 * Only `fr-code` is currently documented as supported. When omitted, the
	 * SDK sends `fr-code`.
	 */
	type?: "fr-code";
}

/**
 * Request controls shared by every eClaims and pre-authorization operation.
 *
 * These options intentionally do not include query or path parameters. Each
 * endpoint extends this interface with its own documented inputs.
 */
export interface ClaimsRequestOptions {
	/**
	 * OAuth2 bearer token used for the `Authorization` header.
	 *
	 * This SDK does not currently cache or refresh tokens automatically. Use
	 * `client.auth.authenticate()` and pass `access_token` here.
	 */
	accessToken: string;

	/**
	 * Additional endpoint-specific headers.
	 *
	 * These headers are merged after generated facility headers, so they can be
	 * used as an explicit escape hatch in unusual integrations. Prefer
	 * {@link FacilityScopedClaimsRequestOptions.facility} for documented facility
	 * context instead of handwriting facility headers.
	 */
	headers?: Record<string, string>;

	/**
	 * Optional abort signal forwarded to the underlying `fetch` call.
	 */
	signal?: AbortSignal;
}

/**
 * Request controls for endpoints whose reference documentation lists facility
 * context headers.
 *
 * The client's `facility` is sent by default. Supplying `facility` here overrides it
 * for this call only.
 */
export interface FacilityScopedClaimsRequestOptions
	extends ClaimsRequestOptions {
	/**
	 * Facility context serialized to `X-Facility-Id` and `X-Facility-Id-Type`.
	 */
	facility?: FacilityContext;
}
