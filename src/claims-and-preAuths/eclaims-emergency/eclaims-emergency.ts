import type { HttpClient } from "../../core/http-client";
import {
	addEmergencyDoctorErrorSchema,
	addEmergencyDoctorResponseSchema,
	addEmergencyProtocolErrorSchema,
	createEmergencyClaimErrorSchema,
	createEmergencyClaimResponseSchema,
	emergencyProtocolLineSchema,
	emergencyProtocolsResponseSchema,
	getEmergencyProtocolsErrorSchema,
	removeEmergencyDoctorErrorSchema,
	removeEmergencyDoctorResponseSchema,
	type AddEmergencyDoctorResponse,
	type CreateEmergencyClaimResponse,
	type EmergencyBroughtBy,
	type EmergencyDoctorIdType,
	type EmergencyModeOfArrival,
	type EmergencyProtocolLine,
	type EmergencyProtocolsResponse,
	type EmergencyRegulationBody,
	type RemoveEmergencyDoctorResponse,
} from "../../schemas/claims-and-preAuths/eclaims-emergency";
import {
	compactObject,
	createQueryString,
	createRequestHeaders,
} from "../shared/request-utils";
import type { FacilityScopedClaimsRequestOptions } from "../shared/types";

export interface RemoveEmergencyDoctorParams
	extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
}

export interface AddEmergencyDoctorParams
	extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
	identificationNumber: string;
	identificationType: EmergencyDoctorIdType | (string & {});
	regulationBody: EmergencyRegulationBody | (string & {});
}

export interface CreateEmergencyClaimParams
	extends FacilityScopedClaimsRequestOptions {
	interventions: ReadonlyArray<string>;
	modeOfArrival: EmergencyModeOfArrival | (string & {});
	broughtBy: EmergencyBroughtBy | (string & {});
	referenceNumber: string;
	identificationNumber: string;
	identificationType: EmergencyDoctorIdType | (string & {});
	regulationBody: EmergencyRegulationBody | (string & {});
	notes?: string;
	beneficiaryCrId?: string;
	otp?: string;
	consentToken?: string;
	extra?: Record<string, unknown>;
}

export interface GetEmergencyProtocolsParams
	extends FacilityScopedClaimsRequestOptions {
	interventionCode: string;
	active?: string;
}

export interface AddEmergencyProtocolJsonParams
	extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
	protocolCode: string;
	interventionCode: string;
	unitPrice: string;
	quantity: string;
	formData?: never;
}

export interface AddEmergencyProtocolFormDataParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Multipart `FormData` payload for the combined shape (protocol plus
	 * diagnoses and document attachments).
	 */
	formData: FormData;
	consentToken?: never;
}

export type AddEmergencyProtocolParams =
	| AddEmergencyProtocolJsonParams
	| AddEmergencyProtocolFormDataParams;

/**
 * Removes a doctor from an authorized emergency-case claim (`204 No Content`).
 *
 * Calls `DELETE /api/v1/claims/doctors`.
 */
export async function removeEmergencyDoctor(
	http: HttpClient,
	params: RemoveEmergencyDoctorParams,
): Promise<RemoveEmergencyDoctorResponse> {
	return http.request(
		"/api/v1/claims/doctors",
		{
			method: "DELETE",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
			},
			signal: params.signal,
		},
		removeEmergencyDoctorResponseSchema,
		removeEmergencyDoctorErrorSchema,
	);
}

/**
 * Adds an attending doctor to an emergency-case claim.
 *
 * Calls `POST /api/v1/claims/doctors`.
 */
export async function addEmergencyDoctor(
	http: HttpClient,
	params: AddEmergencyDoctorParams,
): Promise<AddEmergencyDoctorResponse> {
	return http.request(
		"/api/v1/claims/doctors",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				identification_number: params.identificationNumber,
				identification_type: params.identificationType,
				regulation_body: params.regulationBody,
			},
			signal: params.signal,
		},
		addEmergencyDoctorResponseSchema,
		addEmergencyDoctorErrorSchema,
	);
}

/**
 * Creates an emergency claim (identified, unidentified, or identify-unknown).
 *
 * Calls `POST /api/v1/claims/emergency`.
 */
export async function createEmergencyClaim(
	http: HttpClient,
	params: CreateEmergencyClaimParams,
): Promise<CreateEmergencyClaimResponse> {
	return http.request(
		"/api/v1/claims/emergency",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: compactObject({
				...params.extra,
				interventions: [...params.interventions],
				mode_of_arrival: params.modeOfArrival,
				brought_by: params.broughtBy,
				reference_number: params.referenceNumber,
				identification_number: params.identificationNumber,
				identification_type: params.identificationType,
				regulation_body: params.regulationBody,
				notes: params.notes,
				beneficiary_cr_id: params.beneficiaryCrId,
				otp: params.otp,
				consent_token: params.consentToken,
			}),
			signal: params.signal,
		},
		createEmergencyClaimResponseSchema,
		createEmergencyClaimErrorSchema,
	);
}

/**
 * Fetches emergency-care protocols available for a given intervention code.
 *
 * Calls `GET /api/v1/claims/emergency/protocols`.
 */
export async function getEmergencyProtocols(
	http: HttpClient,
	params: GetEmergencyProtocolsParams,
): Promise<EmergencyProtocolsResponse> {
	const queryString = createQueryString([
		["active", params.active],
		["intervention_code", params.interventionCode],
	]);

	return http.request(
		`/api/v1/claims/emergency/protocols${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			signal: params.signal,
		},
		emergencyProtocolsResponseSchema,
		getEmergencyProtocolsErrorSchema,
	);
}

/**
 * Adds an emergency-care protocol line to an emergency claim (JSON protocol-only
 * shape or multipart `FormData` combined shape).
 *
 * Calls `POST /api/v1/claims/emergency/protocols`.
 */
export async function addEmergencyProtocol(
	http: HttpClient,
	params: AddEmergencyProtocolParams,
): Promise<EmergencyProtocolLine> {
	const body =
		params.formData !== undefined
			? params.formData
			: {
					consent_token: params.consentToken,
					protocol_code: params.protocolCode,
					intervention_code: params.interventionCode,
					unit_price: params.unitPrice,
					quantity: params.quantity,
				};

	return http.request(
		"/api/v1/claims/emergency/protocols",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body,
			signal: params.signal,
		},
		emergencyProtocolLineSchema,
		addEmergencyProtocolErrorSchema,
	);
}

/**
 * Typed client for the DHA eClaims Emergency API.
 *
 * Accessed as `client.claimsAndPreAuths.emergency`.
 */
export class EclaimsEmergency {
	constructor(private readonly http: HttpClient) {}

	async removeEmergencyDoctor(
		params: RemoveEmergencyDoctorParams,
	): Promise<RemoveEmergencyDoctorResponse> {
		return removeEmergencyDoctor(this.http, params);
	}

	async addEmergencyDoctor(
		params: AddEmergencyDoctorParams,
	): Promise<AddEmergencyDoctorResponse> {
		return addEmergencyDoctor(this.http, params);
	}

	async createEmergencyClaim(
		params: CreateEmergencyClaimParams,
	): Promise<CreateEmergencyClaimResponse> {
		return createEmergencyClaim(this.http, params);
	}

	async getEmergencyProtocols(
		params: GetEmergencyProtocolsParams,
	): Promise<EmergencyProtocolsResponse> {
		return getEmergencyProtocols(this.http, params);
	}

	async addEmergencyProtocol(
		params: AddEmergencyProtocolParams,
	): Promise<EmergencyProtocolLine> {
		return addEmergencyProtocol(this.http, params);
	}
}
