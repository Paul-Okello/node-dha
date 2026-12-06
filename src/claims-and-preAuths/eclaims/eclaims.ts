import type { HttpClient } from "../../core/http-client";
import {
	closeVirtualClaimErrorSchema,
	closeVirtualClaimResponseSchema,
	createVirtualClaimErrorSchema,
	createVirtualClaimResponseSchema,
	dischargePatientErrorSchema,
	dischargePatientResponseSchema,
	submitVirtualClaimErrorSchema,
	submitVirtualClaimResponseSchema,
	type ClaimCancelReasonType,
	type ClaimDischargeStatus,
	type ClaimServiceType,
	type CloseVirtualClaimResponse,
	type CreateVirtualClaimResponse,
	type DischargePatientResponse,
	type InpatientDischargeReason,
	type OutpatientDischargeReason,
	type SubmitVirtualClaimResponse,
} from "../../schemas/claims-and-preAuths/eclaims";
import { createPractitionerFields } from "../billing/request-utils";
import type { PractitionerAttribution } from "../billing/types";
import { compactObject, createRequestHeaders } from "../shared/request-utils";
import type { FacilityScopedClaimsRequestOptions } from "../shared/types";

/**
 * Parameters for creating a new virtual claim (`POST /api/v1/claims/visit`).
 */
export interface CreateVirtualClaimParams
	extends FacilityScopedClaimsRequestOptions {
	interventionCodes: ReadonlyArray<string>;
	patientId: string;
	serviceType: ClaimServiceType | (string & {});
	/**
	 * One-time password for the OTP strategy. Omit when using biometrics via
	 * `extra`.
	 */
	otp?: string;
	/**
	 * Optional attending practitioner (serialized as all three
	 * `practitioner_*` fields together).
	 */
	practitioner?: PractitionerAttribution;
	/**
	 * Additional wire fields (for example the biometrics strategy authorization
	 * GUID field not named on the portal page).
	 */
	extra?: Record<string, unknown>;
}

/**
 * Parameters for closing/cancelling a virtual claim (`POST /api/v1/claims/close`).
 */
export interface CloseVirtualClaimParams
	extends FacilityScopedClaimsRequestOptions {
	cancelReasonText: string;
	cancelReasonType: ClaimCancelReasonType | (string & {});
	consentToken: string;
	extra?: Record<string, unknown>;
}

/**
 * Parameters for discharging an inpatient (`POST /api/v1/claims/discharge`).
 */
export interface DischargePatientParams
	extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
	dischargeAuthGuid?: string;
	dischargeDate?: string;
	dischargeReason?: InpatientDischargeReason | (string & {});
	invoiceNumber?: string;
	otp?: string;
	extra?: Record<string, unknown>;
}

/**
 * Parameters for submitting an outpatient or emergency virtual claim
 * (`POST /api/v1/claims/submit`).
 */
export interface SubmitVirtualClaimParams
	extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
	invoiceNumber?: string;
	dischargeReason?: OutpatientDischargeReason | (string & {});
	dischargeStatus?: ClaimDischargeStatus | (string & {});
	notes?: string;
	otp?: string;
	beneficiaryContactId?: string;
	dischargeAuthGuid?: string;
	reasonForUnknownPatient?: string;
	extra?: Record<string, unknown>;
}

/**
 * Creates a new virtual claim for a beneficiary after verifying consent.
 *
 * Calls `POST /api/v1/claims/visit`.
 */
export async function createVirtualClaim(
	http: HttpClient,
	params: CreateVirtualClaimParams,
): Promise<CreateVirtualClaimResponse> {
	return http.request(
		"/api/v1/claims/visit",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: compactObject({
				...params.extra,
				intervention_codes: [...params.interventionCodes],
				patient_id: params.patientId,
				service_type: params.serviceType,
				otp: params.otp,
				...createPractitionerFields(params.practitioner),
			}),
			signal: params.signal,
		},
		createVirtualClaimResponseSchema,
		createVirtualClaimErrorSchema,
	);
}

/**
 * Closes an existing virtual claim, preventing further modifications.
 *
 * Calls `POST /api/v1/claims/close`.
 */
export async function closeVirtualClaim(
	http: HttpClient,
	params: CloseVirtualClaimParams,
): Promise<CloseVirtualClaimResponse> {
	return http.request(
		"/api/v1/claims/close",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: compactObject({
				...params.extra,
				cancel_reason_text: params.cancelReasonText,
				cancel_reason_type: params.cancelReasonType,
				consent_token: params.consentToken,
			}),
			signal: params.signal,
		},
		closeVirtualClaimResponseSchema,
		closeVirtualClaimErrorSchema,
	);
}

/**
 * Discharges an inpatient, dispatching the inpatient claim.
 *
 * Calls `POST /api/v1/claims/discharge`.
 */
export async function dischargePatient(
	http: HttpClient,
	params: DischargePatientParams,
): Promise<DischargePatientResponse> {
	return http.request(
		"/api/v1/claims/discharge",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: compactObject({
				...params.extra,
				consent_token: params.consentToken,
				discharge_auth_guid: params.dischargeAuthGuid,
				discharge_date: params.dischargeDate,
				discharge_reason: params.dischargeReason,
				invoice_number: params.invoiceNumber,
				otp: params.otp,
			}),
			signal: params.signal,
		},
		dischargePatientResponseSchema,
		dischargePatientErrorSchema,
	);
}

/**
 * Submits an outpatient or emergency virtual claim (including partial and final
 * discharge flows).
 *
 * Calls `POST /api/v1/claims/submit`.
 */
export async function submitVirtualClaim(
	http: HttpClient,
	params: SubmitVirtualClaimParams,
): Promise<SubmitVirtualClaimResponse> {
	return http.request(
		"/api/v1/claims/submit",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: compactObject({
				...params.extra,
				consent_token: params.consentToken,
				invoice_number: params.invoiceNumber,
				discharge_reason: params.dischargeReason,
				discharge_status: params.dischargeStatus,
				notes: params.notes,
				otp: params.otp,
				beneficiary_contact_id: params.beneficiaryContactId,
				discharge_auth_guid: params.dischargeAuthGuid,
				reason_for_unknown_patient: params.reasonForUnknownPatient,
			}),
			signal: params.signal,
		},
		submitVirtualClaimResponseSchema,
		submitVirtualClaimErrorSchema,
	);
}

/**
 * Typed client for the general DHA eClaims lifecycle operations (start visit
 * consent and claim dispatch: close, discharge, submit).
 *
 * Accessed as `client.claimsAndPreAuths.eclaims`.
 */
export class Eclaims {
	constructor(private readonly http: HttpClient) {}

	async createVirtualClaim(
		params: CreateVirtualClaimParams,
	): Promise<CreateVirtualClaimResponse> {
		return createVirtualClaim(this.http, params);
	}

	async closeVirtualClaim(
		params: CloseVirtualClaimParams,
	): Promise<CloseVirtualClaimResponse> {
		return closeVirtualClaim(this.http, params);
	}

	async dischargePatient(
		params: DischargePatientParams,
	): Promise<DischargePatientResponse> {
		return dischargePatient(this.http, params);
	}

	async submitVirtualClaim(
		params: SubmitVirtualClaimParams,
	): Promise<SubmitVirtualClaimResponse> {
		return submitVirtualClaim(this.http, params);
	}
}
