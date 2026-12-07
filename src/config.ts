import { createFacilityHeaders } from "./claims-and-preAuths/shared/request-utils";
import type { DhaResponseValidationError } from "./core/errors";
import type { FacilityContext } from "./claims-and-preAuths/shared/types";

export interface DhaConfig {
	/**
	 * Base URL for the main DHA API.
	 *
	 * Example:
	 * https://ilm-dev.dha.go.ke/uat-middleware
	 */
	baseUrl: string;

	/**
	 * Optional base URL for the separate terminology service.
	 *
	 * Endpoints are called under
	 * `{terminologyBaseUrl}/api/v1/terminology-service/...`. Defaults to the
	 * documented `https://ilm-dev.dha.go.ke/adapter/facade/hie` when unset —
	 * set it explicitly for UAT and production.
	 */
	terminologyBaseUrl?: string;

	/**
	 * OAuth2 client credentials.
	 */
	clientId: string;
	clientSecret: string;

	/**
	 * Additional headers sent with API requests.
	 *
	 * Sent with every request. Values here override the headers generated from
	 * `facility`.
	 */
	headers?: Record<string, string>;

	/**
	 * Facility this integration acts for. Required.
	 *
	 * Sent as `X-Facility-Id` and `X-Facility-Id-Type` on every request,
	 * including the token request. A `facility` passed to an individual claims or
	 * pre-authorization call overrides it for that call.
	 */
	facility: FacilityContext;

	onResponseIssue?: (issue: DhaResponseValidationError) => void;

	/**
	 * Optional fetch implementation for testing.
	 */
	fetch?: typeof fetch;
}

/**
 * Normalizes SDK configuration.
 */
export function defineConfig(config: DhaConfig): DhaConfig {
	if (!config.facility?.id) {
		throw new Error("createDhaClient requires a facility with an id.");
	}

	return {
		...config,
		baseUrl: config.baseUrl.replace(/\/+$/, ""),
		terminologyBaseUrl: config.terminologyBaseUrl?.replace(/\/+$/, ""),
		headers: { ...createFacilityHeaders(config.facility), ...config.headers },
	};
}
