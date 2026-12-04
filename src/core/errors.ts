import type { ZodError } from "zod";

export class DhaApiError<TError = unknown> extends Error {
	readonly status: number;
	readonly responseBody: unknown;
	readonly parsedError: TError | undefined;

	constructor(status: number, responseBody: unknown, parsedError?: TError) {
		super(`DHA API request failed with HTTP status ${status}.`);

		this.name = "DhaApiError";
		this.status = status;
		this.responseBody = responseBody;
		this.parsedError = parsedError;

		Object.setPrototypeOf(this, DhaApiError.prototype);
	}
}

export class DhaNetworkError extends Error {
	readonly originalError: unknown;

	constructor(originalError: unknown) {
		super("Unable to communicate with the DHA API.");

		this.name = "DhaNetworkError";
		this.originalError = originalError;

		Object.setPrototypeOf(this, DhaNetworkError.prototype);
	}
}

export class DhaResponseValidationError extends Error {
	readonly validationError: ZodError;
	readonly responseBody: unknown;

	constructor(validationError: ZodError, responseBody: unknown) {
		super(
			"DHA returned a successful response that did not match the expected schema.",
		);

		this.name = "DhaResponseValidationError";
		this.validationError = validationError;
		this.responseBody = responseBody;

		Object.setPrototypeOf(this, DhaResponseValidationError.prototype);
	}
}
