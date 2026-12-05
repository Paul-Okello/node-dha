import { DhaApiError, DhaNetworkError } from "../core/errors";

export const DEFAULT_REGISTRY_TIMEOUT_MS = 10_000;

export interface RegistryRequestOptions {
	accessToken: string;
	signal?: AbortSignal;
	timeoutMs?: number;
}

export type RegistryOutcome<T> =
	| { status: "found"; value: T }
	| { status: "not_found"; message?: string; traceId?: string }
	| { status: "invalid_request"; message?: string; traceId?: string }
	| { status: "identifier_mismatch"; traceId?: string }
	| { status: "regulator_mismatch"; licensingBody?: string }
	| {
			status: "unavailable";
			reason: "timeout" | "network" | "server_error";
			message?: string;
			traceId?: string;
	  };

const UPSTREAM_FAILURE =
	/"status_code"\s*:\s*5\d\d|unexpected error occurred|verify jwt/i;

export function registrySignal({
	signal,
	timeoutMs = DEFAULT_REGISTRY_TIMEOUT_MS,
}: RegistryRequestOptions): AbortSignal {
	const timeout = AbortSignal.timeout(timeoutMs);

	return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

export async function settleRegistryRequest<T>(
	options: RegistryRequestOptions,
	request: () => Promise<RegistryOutcome<T>>,
	notFoundPattern?: RegExp,
): Promise<RegistryOutcome<T>> {
	try {
		return await request();
	} catch (error) {
		return classifyRegistryError(error, options.signal, notFoundPattern);
	}
}

function classifyRegistryError(
	error: unknown,
	callerSignal: AbortSignal | undefined,
	notFoundPattern?: RegExp,
): RegistryOutcome<never> {
	if (error instanceof DhaNetworkError) {
		if (callerSignal?.aborted) {
			throw error;
		}

		const timedOut =
			(error.originalError as { name?: string } | undefined)?.name ===
			"TimeoutError";

		return { status: "unavailable", reason: timedOut ? "timeout" : "network" };
	}

	if (error instanceof DhaApiError) {
		const body = (error.parsedError ?? {}) as {
			message?: unknown;
			trace_id?: unknown;
		};
		const message = typeof body.message === "string" ? body.message : undefined;
		const traceId =
			typeof body.trace_id === "string" ? body.trace_id : undefined;

		if (
			error.status === 400 &&
			message !== undefined &&
			UPSTREAM_FAILURE.test(message)
		) {
			return {
				status: "unavailable",
				reason: "server_error",
				message,
				traceId,
			};
		}

		if (error.status === 400) {
			return notFoundPattern?.test(message ?? "")
				? { status: "not_found", message, traceId }
				: { status: "invalid_request", message, traceId };
		}

		if (error.status >= 500) {
			return {
				status: "unavailable",
				reason: "server_error",
				message,
				traceId,
			};
		}
	}

	throw error;
}
