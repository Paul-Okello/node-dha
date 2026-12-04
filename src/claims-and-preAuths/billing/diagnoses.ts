import type { HttpClient } from "../../core/http-client";
import {
	addClaimDiagnosisErrorSchema,
	claimDiagnosisSchema,
	removeClaimDiagnosisErrorSchema,
	removeClaimDiagnosisSchema,
	type ClaimDiagnosisResponse,
	type RemoveClaimDiagnosisResponse,
} from "../../schemas/claims-and-preAuths/billing/diagnoses";
import { createRequestHeaders } from "../shared/request-utils";
import type { FacilityScopedClaimsRequestOptions } from "../shared/types";
import { createPractitionerFields } from "./request-utils";
import type { PractitionerAttribution } from "./types";

/**
 * Parameters for adding an ICD-11 diagnosis to an existing virtual claim.
 */
export interface AddClaimDiagnosisParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Beneficiary consent token authorising the diagnosis to be added.
	 *
	 * Serialized as `consent_token`.
	 */
	consentToken: string;

	/**
	 * ICD-11 diagnosis code being added to the claim.
	 *
	 * Serialized as `icd_code`.
	 */
	icdCode: string;

	/**
	 * SHA intervention (benefit package) code the diagnosis is associated with.
	 *
	 * Serialized as `intervention_code`.
	 */
	interventionCode: string;

	/**
	 * Attending practitioner to attach to the claim if they were not added before.
	 *
	 * Serialized as the three `practitioner_*` fields, all together. The same
	 * details can be supplied through Create Virtual Claim, Add Diagnosis, or Add
	 * Billable Line Item.
	 */
	practitioner?: PractitionerAttribution;
}

/**
 * Parameters for removing a diagnosis from an existing virtual claim.
 */
export interface RemoveClaimDiagnosisParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Patient consent token authorising the change.
	 *
	 * Serialized as `consent_token`.
	 */
	consentToken: string;

	/**
	 * ICD-11 code of the diagnosis to remove from the claim.
	 *
	 * Serialized as `icd_code`.
	 */
	icdCode: string;

	/**
	 * SHA intervention code the diagnosis is linked to.
	 *
	 * Serialized as `intervention_code`.
	 */
	interventionCode: string;
}

/**
 * Adds an ICD-11 diagnosis to an existing virtual claim for one intervention.
 *
 * This function calls `POST /api/v1/claims/diagnoses`. It targets a claim only.
 * Diagnoses on a preauthorization are supplied when the preauthorization is
 * created at `POST /preauths`. Documented success status: `200`. Documented error
 * statuses: `400`, `403`, and `500`, all using the standard `{ error, message }`
 * body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, ICD-11 code, intervention code,
 * optional practitioner, optional facility context, and an optional abort signal.
 * @returns The validated diagnosis record.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function addClaimDiagnosis(
	http: HttpClient,
	params: AddClaimDiagnosisParams,
): Promise<ClaimDiagnosisResponse> {
	return http.request(
		"/api/v1/claims/diagnoses",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				icd_code: params.icdCode,
				intervention_code: params.interventionCode,
				...createPractitionerFields(params.practitioner),
			},
			signal: params.signal,
		},
		claimDiagnosisSchema,
		addClaimDiagnosisErrorSchema,
	);
}

/**
 * Removes a diagnosis from an existing virtual claim.
 *
 * This function calls `PATCH /api/v1/claims/diagnoses`. Documented success
 * status: `200`. Documented error statuses: `400`, `403`, and `500`, all using
 * the standard `{ error, message }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, consent token, ICD-11 code, intervention code,
 * optional facility context, and an optional abort signal.
 * @returns The validated operation result.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function removeClaimDiagnosis(
	http: HttpClient,
	params: RemoveClaimDiagnosisParams,
): Promise<RemoveClaimDiagnosisResponse> {
	return http.request(
		"/api/v1/claims/diagnoses",
		{
			method: "PATCH",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				icd_code: params.icdCode,
				intervention_code: params.interventionCode,
			},
			signal: params.signal,
		},
		removeClaimDiagnosisSchema,
		removeClaimDiagnosisErrorSchema,
	);
}
