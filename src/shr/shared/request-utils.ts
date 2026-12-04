/**
 * Builds the complete header object for one Shared Health Record request.
 *
 * Documented headers whose value is `undefined` are omitted. Otherwise `fetch`
 * would send the literal text `undefined`. Caller-supplied headers are applied
 * last, so advanced callers can override generated values deliberately.
 *
 * @param documented - Documented header names and their values, in order.
 * @param overrides - Caller-supplied headers applied after the documented ones.
 * @returns A plain header record suitable for `HttpClient`.
 */
export function createHeaders(
	documented: ReadonlyArray<readonly [name: string, value: string | undefined]>,
	overrides?: Record<string, string>,
): Record<string, string> {
	const headers: Record<string, string> = {};

	for (const [name, value] of documented) {
		if (value !== undefined) {
			headers[name] = value;
		}
	}

	return { ...headers, ...overrides };
}
