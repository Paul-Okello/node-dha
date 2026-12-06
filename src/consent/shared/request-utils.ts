export { createQueryString } from "../../core/query-string";
export {
	createFacilityHeaders,
	createRequestHeaders,
} from "../../claims-and-preAuths/shared/request-utils";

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
