import type {
	ClaimsRequestOptions,
	FacilityScopedClaimsRequestOptions,
} from "./types";

export { createQueryString } from "../../core/query-string";

/**
 * Serializes documented facility context into HTTP headers.
 *
 * The SDK does not infer whether the caller is using a service-account token. The
 * client's facility is sent on every request, and a per-call facility overrides it.
 *
 * @param facility - Optional facility context supplied by the caller.
 * @returns Header entries, or an empty object when no facility was supplied.
 */
export function createFacilityHeaders(
	facility?: FacilityScopedClaimsRequestOptions["facility"],
): Record<string, string> {
	if (!facility) {
		return {};
	}

	return {
		"X-Facility-Id": facility.id,
		"X-Facility-Id-Type": facility.type ?? "fr-code",
	};
}

/**
 * Builds the complete header object for one endpoint call.
 *
 * Generated facility headers are applied first and caller-supplied headers are
 * applied second. This ordering lets advanced callers override generated values
 * deliberately while keeping the typed `facility` API as the normal path.
 *
 * @param options - Endpoint request options containing facility and headers.
 * @returns A merged plain header record suitable for `HttpClient`.
 */
export function createRequestHeaders(
	options: Pick<ClaimsRequestOptions, "headers"> &
		Pick<FacilityScopedClaimsRequestOptions, "facility">,
): Record<string, string> {
	return {
		...createFacilityHeaders(options.facility),
		...options.headers,
	};
}

/**
 * Returns a copy of `entries` with all `undefined` values omitted.
 */
export function compactObject(
	entries: Record<string, unknown>,
): Record<string, unknown> {
	const body: Record<string, unknown> = {};

	for (const [key, value] of Object.entries(entries)) {
		if (value !== undefined) {
			body[key] = value;
		}
	}

	return body;
}
