import type { HttpClient } from "../../core/http-client";
import {
	addClaimInterventionErrorSchema,
	addClaimInterventionResponseSchema,
	restoreClaimInterventionErrorSchema,
	restoreClaimInterventionResponseSchema,
	retireClaimInterventionErrorSchema,
	retireClaimInterventionResponseSchema,
	switchClaimInterventionErrorSchema,
	switchClaimInterventionResponseSchema,
	type AddClaimInterventionResponse,
	type RestoreClaimInterventionResponse,
	type RetireClaimInterventionResponse,
	type SwitchClaimInterventionResponse,
} from "../../schemas/claims-and-preAuths/interventions";
import { compactObject, createRequestHeaders } from "../shared/request-utils";
import type { FacilityScopedClaimsRequestOptions } from "../shared/types";

export interface ClaimInterventionActionParams
	extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
	interventionCode: string;
}

export type AddClaimInterventionParams = ClaimInterventionActionParams;
export type RestoreClaimInterventionParams = ClaimInterventionActionParams;
export type RetireClaimInterventionParams = ClaimInterventionActionParams;

export interface SwitchClaimInterventionParams
	extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
	existingInterventionCode: string;
	newInterventionCode: string;
	retainBillItems: boolean;
	billFrom?: string;
	billTo?: string;
}

/**
 * Adds a new intervention to an existing authorized claim in the active state.
 *
 * Calls `POST /api/v1/claims/interventions`.
 */
export async function addClaimIntervention(
	http: HttpClient,
	params: AddClaimInterventionParams,
): Promise<AddClaimInterventionResponse> {
	return http.request(
		"/api/v1/claims/interventions",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				intervention_code: params.interventionCode,
			},
			signal: params.signal,
		},
		addClaimInterventionResponseSchema,
		addClaimInterventionErrorSchema,
	);
}

/**
 * Restores a previously retired intervention on a claim.
 *
 * Calls `POST /api/v1/claims/interventions/restore`.
 */
export async function restoreClaimIntervention(
	http: HttpClient,
	params: RestoreClaimInterventionParams,
): Promise<RestoreClaimInterventionResponse> {
	return http.request(
		"/api/v1/claims/interventions/restore",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				intervention_code: params.interventionCode,
			},
			signal: params.signal,
		},
		restoreClaimInterventionResponseSchema,
		restoreClaimInterventionErrorSchema,
	);
}

/**
 * Retires an active intervention on a claim.
 *
 * Calls `POST /api/v1/claims/interventions/retire`.
 */
export async function retireClaimIntervention(
	http: HttpClient,
	params: RetireClaimInterventionParams,
): Promise<RetireClaimInterventionResponse> {
	return http.request(
		"/api/v1/claims/interventions/retire",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				intervention_code: params.interventionCode,
			},
			signal: params.signal,
		},
		retireClaimInterventionResponseSchema,
		retireClaimInterventionErrorSchema,
	);
}

/**
 * Switches one intervention on a claim for another, optionally retaining
 * existing bill items.
 *
 * Calls `POST /api/v1/claims/interventions/switch`.
 */
export async function switchClaimIntervention(
	http: HttpClient,
	params: SwitchClaimInterventionParams,
): Promise<SwitchClaimInterventionResponse> {
	return http.request(
		"/api/v1/claims/interventions/switch",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: compactObject({
				consent_token: params.consentToken,
				existing_intervention_code: params.existingInterventionCode,
				new_intervention_code: params.newInterventionCode,
				retain_bill_items: params.retainBillItems,
				bill_from: params.billFrom,
				bill_to: params.billTo,
			}),
			signal: params.signal,
		},
		switchClaimInterventionResponseSchema,
		switchClaimInterventionErrorSchema,
	);
}

/**
 * Typed client for the DHA eClaims Interventions API.
 *
 * Accessed as `client.claimsAndPreAuths.interventions`.
 */
export class Interventions {
	constructor(private readonly http: HttpClient) {}

	async addClaimIntervention(
		params: AddClaimInterventionParams,
	): Promise<AddClaimInterventionResponse> {
		return addClaimIntervention(this.http, params);
	}

	async restoreClaimIntervention(
		params: RestoreClaimInterventionParams,
	): Promise<RestoreClaimInterventionResponse> {
		return restoreClaimIntervention(this.http, params);
	}

	async retireClaimIntervention(
		params: RetireClaimInterventionParams,
	): Promise<RetireClaimInterventionResponse> {
		return retireClaimIntervention(this.http, params);
	}

	async switchClaimIntervention(
		params: SwitchClaimInterventionParams,
	): Promise<SwitchClaimInterventionResponse> {
		return switchClaimIntervention(this.http, params);
	}
}
