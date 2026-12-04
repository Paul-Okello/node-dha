import type { HttpClient } from "../../core/http-client";
import {
	addClaimAttachmentErrorSchema,
	claimAttachmentSchema,
	removeClaimAttachmentErrorSchema,
	removeClaimAttachmentSchema,
	type ClaimAttachmentResponse,
	type ClaimDocumentType,
	type RemoveClaimAttachmentResponse,
} from "../../schemas/claims-and-preAuths/billing/attachments";
import { createRequestHeaders } from "../shared/request-utils";
import type { FacilityScopedClaimsRequestOptions } from "../shared/types";

/**
 * Parameters for adding a supporting document to an existing virtual claim.
 */
export interface AddClaimAttachmentParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Authorization code from claim creation, signifying an authorised claim.
	 *
	 * Serialized as the `consent_token` form field.
	 */
	consentToken: string;

	/**
	 * Binary content of the attachment.
	 *
	 * Serialized as the `file_blob` multipart part. The request is sent as
	 * `multipart/form-data`.
	 */
	fileBlob: Blob;

	/**
	 * Filename sent with the `file_blob` multipart part.
	 *
	 * Optional. When omitted the SDK does not invent a filename, so the runtime
	 * default applies unless `fileBlob` is a `File` that already has a name.
	 */
	fileName?: string;

	/**
	 * Type of supporting document being attached.
	 *
	 * Serialized as the `document_type` form field. The portal's enum has 31
	 * values; see {@link claimDocumentTypes}.
	 */
	documentType: ClaimDocumentType;

	/**
	 * SHA intervention code the attachment is associated with.
	 *
	 * Serialized as the `intervention_code` form field.
	 */
	interventionCode: string;
}

/**
 * Parameters for removing an attachment from an existing virtual claim.
 */
export interface RemoveClaimAttachmentParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Identifier of the attachment to remove from the claim.
	 *
	 * Serialized as `attachment_id`.
	 */
	attachmentId: string;

	/**
	 * Patient consent token authorising the change.
	 *
	 * Serialized as `consent_token`.
	 */
	consentToken: string;

	/**
	 * SHA intervention code the attachment is linked to.
	 *
	 * Serialized as `intervention_code`.
	 */
	interventionCode: string;
}

/**
 * Adds a supporting attachment to an existing virtual claim for one intervention.
 *
 * This function calls `POST /api/v1/claims/attachments` with a
 * `multipart/form-data` body, because the file content is carried as a binary
 * field. The runtime sets the multipart boundary, so no `Content-Type` header is
 * written by the SDK. Documented success status: `200`. Documented error
 * statuses: `400`, `403`, and `500`, all using the standard `{ error, message }`
 * body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, binary file content, document
 * type, intervention code, optional facility context, and an optional abort
 * signal.
 * @returns The validated attachment record.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function addClaimAttachment(
	http: HttpClient,
	params: AddClaimAttachmentParams,
): Promise<ClaimAttachmentResponse> {
	const body = new FormData();

	body.append("consent_token", params.consentToken);
	body.append("file_blob", params.fileBlob, params.fileName);
	body.append("document_type", params.documentType);
	body.append("intervention_code", params.interventionCode);

	return http.request(
		"/api/v1/claims/attachments",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body,
			signal: params.signal,
		},
		claimAttachmentSchema,
		addClaimAttachmentErrorSchema,
	);
}

/**
 * Removes a previously uploaded attachment from an existing virtual claim.
 *
 * This function calls `PATCH /api/v1/claims/attachments`. Documented success
 * status: `200`. Documented error statuses: `400`, `403`, and `500`, all using
 * the standard `{ error, message }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, attachment identifier, consent token,
 * intervention code, optional facility context, and an optional abort signal.
 * @returns The validated operation result.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function removeClaimAttachment(
	http: HttpClient,
	params: RemoveClaimAttachmentParams,
): Promise<RemoveClaimAttachmentResponse> {
	return http.request(
		"/api/v1/claims/attachments",
		{
			method: "PATCH",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				attachment_id: params.attachmentId,
				consent_token: params.consentToken,
				intervention_code: params.interventionCode,
			},
			signal: params.signal,
		},
		removeClaimAttachmentSchema,
		removeClaimAttachmentErrorSchema,
	);
}
