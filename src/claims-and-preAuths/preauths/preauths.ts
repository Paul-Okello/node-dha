import type { HttpClient } from "../../core/http-client";
import {
	cancelPreauthErrorSchema,
	createPreauthErrorSchema,
	getPreauthErrorSchema,
	preauthDeletionResponseSchema,
	preauthSchema,
	removePreauthDiagnosisErrorSchema,
	removePreauthDoctorErrorSchema,
	type Preauth,
	type PreauthDeletionResponse,
} from "../../schemas/claims-and-preAuths/preauths";
import {
	createQueryString,
	createRequestHeaders,
} from "../shared/request-utils";
import type { FacilityScopedClaimsRequestOptions } from "../shared/types";

export interface GetPreauthParams extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
}

export interface PreauthAttachmentInput {
	fileBlob: Blob;
	fileName?: string;
	fieldName?: string;
}

export interface CreatePreauthStructuredParams
	extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
	interventionCode: string;
	serviceStart: string;
	serviceEnd: string;
	providerNotificationEmail: string;
	items: string | ReadonlyArray<Record<string, unknown>>;
	diagnoses: string | ReadonlyArray<Record<string, unknown>>;
	doctors: string | ReadonlyArray<Record<string, unknown>>;
	attachments: ReadonlyArray<Blob | PreauthAttachmentInput>;
	extraFields?: Record<string, string>;
	formData?: never;
}

export interface CreatePreauthRawFormDataParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Raw multipart `FormData` payload for full control over undocumented
	 * preauthorization fields or attachment parts.
	 */
	formData: FormData;
	consentToken?: never;
}

export type CreatePreauthParams =
	| CreatePreauthStructuredParams
	| CreatePreauthRawFormDataParams;

export interface CancelPreauthParams
	extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
	interventionCode: string;
}

export interface RemovePreauthDiagnosisParams
	extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
	icdCode: string;
	interventionCode: string;
}

export interface RemovePreauthDoctorParams
	extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
	interventionCode: string;
	practitionerRegistrationNumber: string;
}

/**
 * Fetches an existing preauthorization linked to a consent token.
 *
 * Calls `GET /api/v1/preauths`.
 */
export async function getPreauth(
	http: HttpClient,
	params: GetPreauthParams,
): Promise<Preauth> {
	const queryString = createQueryString([
		["consent_token", params.consentToken],
	]);

	return http.request(
		`/api/v1/preauths${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			signal: params.signal,
		},
		preauthSchema,
		getPreauthErrorSchema,
	);
}

/**
 * Creates a new preauthorization using `multipart/form-data`.
 *
 * Calls `POST /api/v1/preauths`.
 */
export async function createPreauth(
	http: HttpClient,
	params: CreatePreauthParams,
): Promise<Preauth> {
	let body: FormData;

	if (params.formData !== undefined) {
		body = params.formData;
	} else {
		body = new FormData();
		body.append("consent_token", params.consentToken);
		body.append("intervention_code", params.interventionCode);
		body.append("service_start", params.serviceStart);
		body.append("service_end", params.serviceEnd);
		body.append(
			"provider_notification_email",
			params.providerNotificationEmail,
		);
		body.append(
			"items",
			typeof params.items === "string"
				? params.items
				: JSON.stringify(params.items),
		);
		body.append(
			"diagnoses",
			typeof params.diagnoses === "string"
				? params.diagnoses
				: JSON.stringify(params.diagnoses),
		);
		body.append(
			"doctors",
			typeof params.doctors === "string"
				? params.doctors
				: JSON.stringify(params.doctors),
		);

		for (const attachment of params.attachments) {
			if (attachment instanceof Blob) {
				body.append("attachments", attachment);
			} else {
				body.append(
					attachment.fieldName ?? "attachments",
					attachment.fileBlob,
					attachment.fileName,
				);
			}
		}

		if (params.extraFields) {
			for (const [key, value] of Object.entries(params.extraFields)) {
				body.append(key, value);
			}
		}
	}

	return http.request(
		"/api/v1/preauths",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body,
			signal: params.signal,
		},
		preauthSchema,
		createPreauthErrorSchema,
	);
}

/**
 * Cancels an existing preauthorization.
 *
 * Calls `POST /api/v1/preauths/cancel`.
 */
export async function cancelPreauth(
	http: HttpClient,
	params: CancelPreauthParams,
): Promise<Preauth> {
	return http.request(
		"/api/v1/preauths/cancel",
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
		preauthSchema,
		cancelPreauthErrorSchema,
	);
}

/**
 * Removes a diagnosis from an existing preauthorization.
 *
 * Calls `DELETE /api/v1/preauths/diagnoses/{icd_code}`.
 */
export async function removePreauthDiagnosis(
	http: HttpClient,
	params: RemovePreauthDiagnosisParams,
): Promise<PreauthDeletionResponse> {
	const encodedIcdCode = encodeURIComponent(params.icdCode);

	return http.request(
		`/api/v1/preauths/diagnoses/${encodedIcdCode}`,
		{
			method: "DELETE",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				icd_code: params.icdCode,
				intervention_code: params.interventionCode,
			},
			signal: params.signal,
		},
		preauthDeletionResponseSchema,
		removePreauthDiagnosisErrorSchema,
	);
}

/**
 * Removes a doctor from an existing preauthorization.
 *
 * Calls `DELETE /api/v1/preauths/doctors`.
 */
export async function removePreauthDoctor(
	http: HttpClient,
	params: RemovePreauthDoctorParams,
): Promise<PreauthDeletionResponse> {
	return http.request(
		"/api/v1/preauths/doctors",
		{
			method: "DELETE",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				intervention_code: params.interventionCode,
				practitioner_registration_number: params.practitionerRegistrationNumber,
			},
			signal: params.signal,
		},
		preauthDeletionResponseSchema,
		removePreauthDoctorErrorSchema,
	);
}

/**
 * Typed client for the DHA eClaims Preauths API.
 *
 * Accessed as `client.claimsAndPreAuths.preauths`.
 */
export class Preauths {
	constructor(private readonly http: HttpClient) {}

	async getPreauth(params: GetPreauthParams): Promise<Preauth> {
		return getPreauth(this.http, params);
	}

	async createPreauth(params: CreatePreauthParams): Promise<Preauth> {
		return createPreauth(this.http, params);
	}

	async cancelPreauth(params: CancelPreauthParams): Promise<Preauth> {
		return cancelPreauth(this.http, params);
	}

	async removePreauthDiagnosis(
		params: RemovePreauthDiagnosisParams,
	): Promise<PreauthDeletionResponse> {
		return removePreauthDiagnosis(this.http, params);
	}

	async removePreauthDoctor(
		params: RemovePreauthDoctorParams,
	): Promise<PreauthDeletionResponse> {
		return removePreauthDoctor(this.http, params);
	}
}
