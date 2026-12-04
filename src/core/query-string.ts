/**
 * Creates a URL query string from documented query parameter entries.
 *
 * Undefined values are omitted. Defined values are serialized exactly as
 * strings, because the Afya Connect references type every documented query
 * parameter as a string, including pagination, counts, and boolean-like filters.
 * Callers convert numbers themselves so the wire format stays explicit.
 *
 * @param entries - Tuples containing the wire parameter name and value.
 * @returns An empty string or a query string beginning with `?`.
 */
export function createQueryString(
	entries: ReadonlyArray<readonly [name: string, value: string | undefined]>,
): string {
	const searchParams = new URLSearchParams();

	for (const [name, value] of entries) {
		if (value !== undefined) {
			searchParams.set(name, value);
		}
	}

	const queryString = searchParams.toString();

	return queryString.length > 0 ? `?${queryString}` : "";
}
