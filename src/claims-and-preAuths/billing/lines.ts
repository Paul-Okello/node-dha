import type { HttpClient } from "../../core/http-client";
import {
	addClaimLineErrorSchema,
	claimLineItemSchema,
	claimLineResubmissionSchema,
	editClaimLineErrorSchema,
	removeClaimLineErrorSchema,
	removeClaimLineSchema,
	resubmitClaimLineErrorSchema,
	type ClaimLineItem,
	type ClaimLineResubmissionResponse,
	type RemoveClaimLineResponse,
} from "../../schemas/claims-and-preAuths/billing/lines";
import { createRequestHeaders } from "../shared/request-utils";
import type { FacilityScopedClaimsRequestOptions } from "../shared/types";
import { createPractitionerFields } from "./request-utils";
import type { PractitionerAttribution } from "./types";

/**
 * Parameters for adding a billable line item to an existing virtual claim.
 */
export interface AddClaimLineParams extends FacilityScopedClaimsRequestOptions {
	/**
	 * Authorization code from claim creation, signifying an authorised claim.
	 *
	 * Serialized as `consent_token`.
	 */
	consentToken: string;

	/**
	 * Intervention code for the service being billed.
	 *
	 * Serialized as `intervention_code`.
	 */
	interventionCode: string;

	/**
	 * Unit price of the service, as a numeric string.
	 *
	 * Serialized as `unit_price`. The portal requires this property and sends it
	 * as a string, unlike the number returned in the response.
	 */
	unitPrice: string;

	/**
	 * Quantity billed, as a numeric string.
	 *
	 * Serialized as `quantity`. The portal requires this property and sends it as
	 * a string.
	 */
	quantity: string;

	/**
	 * Human-readable name of the service being billed.
	 *
	 * Serialized as `service_name`.
	 */
	serviceName?: string;

	/**
	 * Facility's own identifier for the service.
	 *
	 * Serialized as `service_identifier`.
	 */
	serviceIdentifier?: string;

	/**
	 * Attending practitioner to attach to the claim if they were not added before.
	 *
	 * Serialized as the three `practitioner_*` fields, all together.
	 */
	practitioner?: PractitionerAttribution;
}

/**
 * Parameters for editing an existing claim line item.
 */
export interface EditClaimLineParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Patient consent token authorising the claim line edit.
	 *
	 * Serialized as `consent_token`.
	 */
	consentToken: string;

	/**
	 * Identifier of the claim line item to edit, taken from the claim's
	 * `invoices.lines`.
	 *
	 * Serialized as `line_id`.
	 */
	lineId: string;

	/**
	 * Updated quantity, as an integer.
	 *
	 * Serialized as `quantity`. The portal types this property as an integer,
	 * unlike the numeric string accepted by {@link AddClaimLineParams.quantity}.
	 */
	quantity?: number;

	/**
	 * Updated unit price in KES, as a numeric string.
	 *
	 * Serialized as `unit_price`.
	 */
	unitPrice?: string;
}

/**
 * Parameters for removing a line item from an existing virtual claim.
 */
export interface RemoveClaimLineParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Patient consent token authorising the change.
	 *
	 * Serialized as `consent_token`.
	 */
	consentToken: string;

	/**
	 * GUID of the claim line item to remove, taken from the claim's
	 * `invoices.lines`.
	 *
	 * Serialized as `line_guid`.
	 */
	lineGuid: string;
}

/**
 * Parameters for resubmitting a rejected or failed claim line.
 */
export interface ResubmitClaimLineParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Consent token authorising resubmission of the claim line.
	 *
	 * Serialized as `consent_token`.
	 */
	consentToken: string;
}

/**
 * Adds a billable line item to an existing virtual claim.
 *
 * This function calls `POST /api/v1/claims/lines` and sends the single
 * line-item JSON shape. The portal's combined-billing shape, which uses
 * multipart form-data to carry diagnoses and attachments with a line item, is
 * not implemented because the portal does not publish the fields of that
 * variant. Documented success status: `200`. Documented error statuses: `400`,
 * `403`, and `500`, all using the standard `{ error, message }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, intervention code, unit price,
 * quantity, optional service details, optional practitioner, optional facility
 * context, and an optional abort signal.
 * @returns The validated claim line item.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function addClaimLine(
	http: HttpClient,
	params: AddClaimLineParams,
): Promise<ClaimLineItem> {
	return http.request(
		"/api/v1/claims/lines",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				intervention_code: params.interventionCode,
				unit_price: params.unitPrice,
				quantity: params.quantity,
				service_name: params.serviceName,
				service_identifier: params.serviceIdentifier,
				...createPractitionerFields(params.practitioner),
			},
			signal: params.signal,
		},
		claimLineItemSchema,
		addClaimLineErrorSchema,
	);
}

/**
 * Edits an existing line item in a virtual claim.
 *
 * This function calls `PATCH /api/v1/claims/lines/edit`. The portal restricts
 * the operation to claims in `RESUBMISSION`, and an edit may only adjust an
 * amount downward. Documented success status: `200`. Documented error statuses:
 * `400`, `403`, and `500`, all using the standard `{ error, message }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, line identifier, optional updated
 * quantity or unit price, optional facility context, and an optional abort
 * signal.
 * @returns The validated, updated claim line item.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function editClaimLine(
	http: HttpClient,
	params: EditClaimLineParams,
): Promise<ClaimLineItem> {
	return http.request(
		"/api/v1/claims/lines/edit",
		{
			method: "PATCH",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				line_id: params.lineId,
				quantity: params.quantity,
				unit_price: params.unitPrice,
			},
			signal: params.signal,
		},
		claimLineItemSchema,
		editClaimLineErrorSchema,
	);
}

/**
 * Removes a line item from an existing virtual claim.
 *
 * This function calls `PATCH /api/v1/claims/lines`. Documented success status:
 * `200`. Documented error statuses: `400`, `403`, and `500`, all using the
 * standard `{ error, message }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, line GUID, optional facility
 * context, and an optional abort signal.
 * @returns The validated operation result.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function removeClaimLine(
	http: HttpClient,
	params: RemoveClaimLineParams,
): Promise<RemoveClaimLineResponse> {
	return http.request(
		"/api/v1/claims/lines",
		{
			method: "PATCH",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				line_guid: params.lineGuid,
			},
			signal: params.signal,
		},
		removeClaimLineSchema,
		removeClaimLineErrorSchema,
	);
}

/**
 * Resubmits a previously rejected or failed claim line so that it can be
 * reprocessed.
 *
 * This function calls `POST /api/v1/claims/lines/resubmit`. Documented success
 * status: `200`. Documented error statuses: `400`, `403`, and `500`, all using
 * the standard `{ error, message }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, optional facility context, and an
 * optional abort signal.
 * @returns The validated resubmission status.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function resubmitClaimLine(
	http: HttpClient,
	params: ResubmitClaimLineParams,
): Promise<ClaimLineResubmissionResponse> {
	return http.request(
		"/api/v1/claims/lines/resubmit",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
			},
			signal: params.signal,
		},
		claimLineResubmissionSchema,
		resubmitClaimLineErrorSchema,
	);
}
