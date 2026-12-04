import type { HttpClient } from "../../core/http-client";
import {
	claimPreviewSchema,
	payerClaimPreviewSchema,
	previewPayerClaimErrorSchema,
	previewProviderClaimErrorSchema,
	type ClaimPreviewResponse,
	type PayerClaimPreviewResponse,
} from "../../schemas/claims-and-preAuths/billing/preview";
import {
	createQueryString,
	createRequestHeaders,
} from "../shared/request-utils";
import type { FacilityScopedClaimsRequestOptions } from "../shared/types";

/**
 * Parameters for previewing a provider-side virtual claim.
 */
export interface PreviewProviderClaimParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Consent token from the authorization or visit step, identifying the claim
	 * to preview.
	 *
	 * Serialized as `consent_token`.
	 */
	consentToken: string;
}

/**
 * Identifies a payer-side claim by its claim GUID.
 *
 * Serialized as the `guid` query parameter. Supply exactly one identifier;
 * {@link PayerClaimByProviderClaimNo} is the other option.
 */
export interface PayerClaimByGuid {
	/**
	 * Claim invoice GUID, in UUID-like form.
	 */
	guid: string;

	/**
	 * Never supplied alongside `guid`.
	 */
	providerClaimNo?: never;
}

/**
 * Identifies a payer-side claim by the provider claim number.
 *
 * Serialized as the `provider_claim_no` query parameter. The value is the invoice
 * number supplied when the claim was submitted, for example `IP/783/33956`.
 * Supply exactly one identifier; {@link PayerClaimByGuid} is the other option.
 */
export interface PayerClaimByProviderClaimNo {
	/**
	 * Invoice number supplied when submitting the claim.
	 */
	providerClaimNo: string;

	/**
	 * Never supplied alongside `providerClaimNo`.
	 */
	guid?: never;
}

/**
 * Parameters for previewing a payer-side claim.
 *
 * The claim is identified by exactly one of `guid` or `providerClaimNo`. The
 * union makes supplying both, or neither, a compile-time error.
 */
export type PreviewPayerClaimParams = FacilityScopedClaimsRequestOptions &
	(PayerClaimByGuid | PayerClaimByProviderClaimNo);

/**
 * Previews a virtual claim as the provider before submission.
 *
 * This function calls `POST /api/v1/claims/preview`. Use it to review the
 * assembled claim before submission. Its `invoices` array carries the line GUIDs
 * used by line removal, and the payer preview is only usable after this
 * endpoint reports the claim as `SUBMITTED`. Documented success status: `200`.
 * Documented error statuses: `400`, `403`, and `500`, all using the standard
 * `{ error, message }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, optional facility context, and an
 * optional abort signal.
 * @returns The validated claim preview.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function previewProviderClaim(
	http: HttpClient,
	params: PreviewProviderClaimParams,
): Promise<ClaimPreviewResponse> {
	return http.request(
		"/api/v1/claims/preview",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
			},
			signal: params.signal,
		},
		claimPreviewSchema,
		previewProviderClaimErrorSchema,
	);
}

/**
 * Previews how a claim appears to the payer once it has reached them.
 *
 * This function calls `GET /api/v1/claims/preview/payer`. The claim must already
 * have reached the payer, which the provider preview reports as `SUBMITTED`.
 * Documented success status: `200`. Documented error statuses: `400`, `403`, and
 * `500`, all using the standard `{ error, message }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, exactly one of `guid` or `providerClaimNo`,
 * optional facility context, and an optional abort signal.
 * @returns The validated payer claim preview.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function previewPayerClaim(
	http: HttpClient,
	params: PreviewPayerClaimParams,
): Promise<PayerClaimPreviewResponse> {
	const queryString = createQueryString([
		["guid", params.guid],
		["provider_claim_no", params.providerClaimNo],
	]);

	return http.request(
		`/api/v1/claims/preview/payer${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			signal: params.signal,
		},
		payerClaimPreviewSchema,
		previewPayerClaimErrorSchema,
	);
}
