export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export type AuthenticationMode = "required" | "none";

export type JsonBody = Record<string, unknown> | unknown[];

export type RequestBody = JsonBody | URLSearchParams | FormData | string;

export interface RequestOptions {
	method?: HttpMethod;
	headers?: Record<string, string>;
	body?: RequestBody;
	accessToken?: string;
	auth?: AuthenticationMode;
	signal?: AbortSignal;

	/**
	 * Overrides the configured base URL for this request.
	 *
	 * Useful for services hosted on a different origin,
	 * such as the terminology service.
	 */
	baseUrl?: string;
}
