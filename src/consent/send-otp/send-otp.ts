import type { HttpClient } from "../../core/http-client";
import {
	sendDischargeOtpErrorSchema,
	sendDischargeOtpResponseSchema,
	sendVisitOtpErrorSchema,
	sendVisitOtpResponseSchema,
	type SendDischargeOtpResponse,
	type SendVisitOtpResponse,
} from "../../schemas/consent/send-otp";
import { compactObject, createRequestHeaders } from "../shared/request-utils";
import type { FacilityScopedConsentRequestOptions } from "../shared/types";

/**
 * Parameters for sending a visit authorization OTP to a beneficiary.
 */
export interface SendVisitOtpParams
	extends FacilityScopedConsentRequestOptions {
	/**
	 * Beneficiary's Client Registry identifier.
	 *
	 * Serialized as `patient_id`.
	 */
	patientId: string;

	/**
	 * SHA intervention codes for services authorized in the visit.
	 *
	 * Serialized as `intervention_codes`.
	 */
	interventionCodes: ReadonlyArray<string>;

	/**
	 * Optional contact ID from `GET /api/v1/patients/contacts`. When omitted,
	 * DHA uses the beneficiary's primary confirmed contact.
	 *
	 * Serialized as `contact_id`.
	 */
	contactId?: number;
}

/**
 * Parameters for sending a discharge OTP to a beneficiary.
 */
export interface SendDischargeOtpParams
	extends FacilityScopedConsentRequestOptions {
	/**
	 * Consent token issued when the visit was authorized.
	 *
	 * Serialized as `consent_token`.
	 */
	consentToken: string;

	/**
	 * Beneficiary's Client Registry identifier.
	 *
	 * Serialized as `patient_id`.
	 */
	patientId: string;
}

/**
 * Sends a one-time password (OTP) to a beneficiary's registered contact to
 * authorize starting a visit.
 *
 * Calls `POST /api/v1/claims/otp`.
 */
export async function sendVisitOtp(
	http: HttpClient,
	params: SendVisitOtpParams,
): Promise<SendVisitOtpResponse> {
	return http.request(
		"/api/v1/claims/otp",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: compactObject({
				contact_id: params.contactId,
				intervention_codes: [...params.interventionCodes],
				patient_id: params.patientId,
			}),
			signal: params.signal,
		},
		sendVisitOtpResponseSchema,
		sendVisitOtpErrorSchema,
	);
}

/**
 * Sends a discharge OTP to a beneficiary's registered contact.
 *
 * Calls `POST /api/v1/claims/otp/discharge`.
 */
export async function sendDischargeOtp(
	http: HttpClient,
	params: SendDischargeOtpParams,
): Promise<SendDischargeOtpResponse> {
	return http.request(
		"/api/v1/claims/otp/discharge",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				patient_id: params.patientId,
			},
			signal: params.signal,
		},
		sendDischargeOtpResponseSchema,
		sendDischargeOtpErrorSchema,
	);
}

/**
 * Typed client for the DHA Send OTP API.
 *
 * Instances are normally created through `DhaClient` and accessed as
 * `client.consent.sendOtp`.
 */
export class SendOtp {
	constructor(private readonly http: HttpClient) {}

	/**
	 * Sends a visit authorization OTP.
	 *
	 * Calls `POST /api/v1/claims/otp`.
	 */
	async sendVisitOtp(
		params: SendVisitOtpParams,
	): Promise<SendVisitOtpResponse> {
		return sendVisitOtp(this.http, params);
	}

	/**
	 * Sends a discharge OTP.
	 *
	 * Calls `POST /api/v1/claims/otp/discharge`.
	 */
	async sendDischargeOtp(
		params: SendDischargeOtpParams,
	): Promise<SendDischargeOtpResponse> {
		return sendDischargeOtp(this.http, params);
	}
}
