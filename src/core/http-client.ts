import type { ZodType } from "zod";
import type { DhaConfig } from "../config";
import {
	DhaApiError,
	DhaNetworkError,
	DhaResponseValidationError,
} from "./errors";
import { parseResponse } from "./response";
import type { RequestOptions } from "./types";
import type { BodyInit } from "bun";

export class HttpClient {
	private readonly fetcher: typeof fetch;

	constructor(private readonly config: DhaConfig) {
		this.fetcher = config.fetch ?? fetch;
	}

	/**
	 * Sends an HTTP request and validates its response.
	 *
	 * Successful responses are validated against responseSchema. A mismatch never
	 * fails the call: the body is returned unchanged and reported to
	 * `onResponseIssue` when that option is set.
	 * Unsuccessful responses are optionally validated against errorSchema.
	 *
	 * The original error body is always preserved.
	 */
	async request<TResponse, TError = unknown>(
		path: string,
		options: RequestOptions,
		responseSchema: ZodType<TResponse>,
		errorSchema?: ZodType<TError>,
	): Promise<TResponse> {
		const {
			method = "GET",
			headers = {},
			body,
			accessToken,
			auth = "required",
			signal,
			baseUrl,
		} = options;

		if (auth === "required" && !accessToken) {
			throw new Error("An access token is required.");
		}

		const requestHeaders = new Headers({
			Accept: "application/json",
			...this.config.headers,
			...headers,
		});

		if (accessToken) {
			requestHeaders.set("Authorization", `Bearer ${accessToken}`);
		}

		const requestBody = this.createBody(body, requestHeaders);

		const requestUrl = this.createUrl(path, baseUrl);

		let response: Response;
		let responseData: unknown;

		try {
			response = await this.fetcher(requestUrl, {
				method,
				headers: requestHeaders,
				body: requestBody,
				signal,
			});

			responseData = await parseResponse(response);
		} catch (error: unknown) {
			throw new DhaNetworkError(error);
		}

		if (!response.ok) {
			throw this.createApiError(response.status, responseData, errorSchema);
		}

		const parsedResponse = responseSchema.safeParse(responseData);

		if (!parsedResponse.success) {
			this.config.onResponseIssue?.(
				new DhaResponseValidationError(parsedResponse.error, responseData),
			);

			return responseData as TResponse;
		}

		return parsedResponse.data;
	}

	private createUrl(path: string, baseUrl?: string): string {
		const origin = (baseUrl ?? this.config.baseUrl).replace(/\/+$/, "");

		return `${origin}/${path.replace(/^\/+/, "")}`;
	}

	private createBody(
		body: RequestOptions["body"],
		headers: Headers,
	): BodyInit | undefined {
		if (body === undefined) {
			return undefined;
		}

		if (body instanceof FormData) {
			// fetch supplies the multipart boundary automatically.
			return body;
		}

		if (body instanceof URLSearchParams) {
			headers.set("Content-Type", "application/x-www-form-urlencoded");

			return body;
		}

		if (typeof body === "string") {
			return body;
		}

		headers.set("Content-Type", "application/json");

		return JSON.stringify(body);
	}

	private createApiError<TError>(
		status: number,
		responseBody: unknown,
		errorSchema?: ZodType<TError>,
	): DhaApiError<TError> {
		if (!errorSchema) {
			return new DhaApiError<TError>(status, responseBody);
		}

		const parsedError = errorSchema.safeParse(responseBody);

		return new DhaApiError<TError>(
			status,
			responseBody,
			parsedError.success ? parsedError.data : undefined,
		);
	}
}
