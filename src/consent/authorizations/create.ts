import type { HttpClient } from "../../core/http-client";
import {
	createAuthorizationErrorSchema,
	createAuthorizationResponseSchema,
	type AuthorizationServiceType,
	type CreateAuthorizationResponse,
} from "../../schemas/consent/authorizations";
import { createRequestHeaders } from "../shared/request-utils";
import type { FacilityScopedConsentRequestOptions } from "../shared/types";

/**
 * OTP variant payload for creating a patient consent authorization.
 */
export interface CreateOtpAuthorizationParams
	extends FacilityScopedConsentRequestOptions {
	/**
	 * Client Registry ID from the Patient Search API.
	 *
	 * Serialized as `patient_id`.
	 */
	patientId: string;

	/**
	 * Service type for the visit (`OUTPATIENT` or `INPATIENT`).
	 *
	 * Serialized as `service_type`.
	 */
	serviceType: AuthorizationServiceType | (string & {});

	/**
	 * One-time password sent to the patient's registered phone.
	 *
	 * Serialized as `otp`.
	 */
	otp: string;

	/**
	 * Intervention codes for the visit's services.
	 *
	 * Serialized as `interventions`.
	 */
	interventions: ReadonlyArray<string>;

	/**
	 * Additional wire properties merged into the JSON body.
	 */
	extra?: Record<string, unknown>;

	body?: never;
}

/**
 * Raw payload variant for creating a Biometrics or Minors Biometrics
 * authorization whose full property list is not published by the portal.
 */
export interface CreateRawAuthorizationParams
	extends FacilityScopedConsentRequestOptions {
	/**
	 * Raw wire JSON body sent directly to `POST /api/v1/claims/authorize`.
	 */
	body: Record<string, unknown>;

	patientId?: never;
	serviceType?: never;
	otp?: never;
	interventions?: never;
	extra?: never;
}

/**
 * Parameters for creating a new authorization (OTP, Biometrics, or Minors Biometrics).
 */
export type CreateAuthorizationParams =
	| CreateOtpAuthorizationParams
	| CreateRawAuthorizationParams;

/**
 * Creates a new patient consent authorization via OTP or biometrics.
 *
 * This function calls `POST /api/v1/claims/authorize`.
 *
 * Documented success status: `200`.
 * Documented error statuses: `400` (validation failed), `403` (forbidden), and
 * `500` (server error).
 */
export async function createAuthorization(
	http: HttpClient,
	params: CreateAuthorizationParams,
): Promise<CreateAuthorizationResponse> {
	const body =
		params.body !== undefined
			? params.body
			: {
					...params.extra,
					patient_id: params.patientId,
					service_type: params.serviceType,
					otp: params.otp,
					interventions: [...params.interventions],
				};

	return http.request(
		"/api/v1/claims/authorize",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body,
			signal: params.signal,
		},
		createAuthorizationResponseSchema,
		createAuthorizationErrorSchema,
	);
}
