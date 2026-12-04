import type { HttpClient } from "../../core/http-client";
import {
	bundleAcceptanceResponseSchema,
	submitBundleErrorSchema,
	type BundleAcceptanceResponse,
	type BundleType,
} from "../../schemas/shr/records";
import type { ShrResourceType } from "../../schemas/shr/shared";
import { createHeaders } from "../shared/request-utils";
import type { JsonValue, ShrRequestOptions } from "../shared/types";

/**
 * One FHIR resource inside a submitted bundle.
 *
 * Each entry is the resource itself, carrying its own `resourceType` and `id`. The
 * `resourceType` is limited to the twelve resource types the Shared Health Record
 * accepts. Every other member is forwarded as JSON, because the reference does not
 * expand the content of individual resources. DHA validates the contents.
 */
export type FhirBundleEntry = {
	resourceType: ShrResourceType;
	id: string;
} & { [key: string]: JsonValue };

/**
 * A FHIR `collection` bundle as submitted to the Shared Health Record.
 *
 * `resourceType` must be `Bundle`. `id` should be a UUID, and it is echoed back as
 * `mediator_id`. Keep every resource `id` in `entry`. It is how the resource is
 * looked up later, because processing is asynchronous.
 */
export type FhirCollectionBundle = {
	resourceType: "Bundle";
	id: string;
	type: BundleType;
	entry: ReadonlyArray<FhirBundleEntry>;
};

/**
 * Parameters for submitting a FHIR bundle to the Shared Health Record.
 */
export interface SubmitBundleParams extends ShrRequestOptions {
	/**
	 * Per-visit consent token issued on verification, or refreshed for an open visit.
	 *
	 * Sent as the `X-Consent-Token` header.
	 */
	consentToken: string;

	/**
	 * URL called with the outcome after processing. It must be a POST endpoint that
	 * accepts both JSON and `application/fhir+json` bodies.
	 *
	 * Sent as the `X-HIE-Callback` header.
	 */
	callbackUrl?: string;

	/**
	 * The FHIR collection bundle to persist.
	 *
	 * Sent as the JSON request body. The `Encounter` must reference the visit's
	 * `EpisodeOfCare`, and every clinical resource must reference that `Encounter`.
	 */
	bundle: FhirCollectionBundle;
}

/**
 * Submits a FHIR bundle to the Shared Health Record.
 *
 * This function calls `POST /api/v1/shr/bundles`. The middleware only checks that
 * the body is a Bundle. DHA validates the contents, and rejects them with `400` when
 * a required element is missing or an entry is malformed. Processing is
 * asynchronous. A success response means the bundle was accepted and queued, not
 * that every resource was stored. Confirm through `X-HIE-Callback`, or look up the
 * resource identifiers with `getPatientRecords`.
 *
 * Documented success status: `200`.
 * Documented error statuses: `400`, `401`, `403` (tenant context required), and
 * `500`. Error responses use the `{ error, message, trace_id }` object shape.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, optional callback URL, and the
 * collection bundle, plus optional headers and an abort signal.
 * @returns The validated acknowledgement, including the echoed `mediator_id`.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function submitBundle(
	http: HttpClient,
	params: SubmitBundleParams,
): Promise<BundleAcceptanceResponse> {
	return http.request(
		"/api/v1/shr/bundles",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createHeaders(
				[
					["X-Consent-Token", params.consentToken],
					["X-HIE-Callback", params.callbackUrl],
				],
				params.headers,
			),
			body: params.bundle,
			signal: params.signal,
		},
		bundleAcceptanceResponseSchema,
		submitBundleErrorSchema,
	);
}
