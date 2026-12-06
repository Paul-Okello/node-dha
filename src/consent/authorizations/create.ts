import type { HttpClient } from "../../core/http-client";
import {
	createAuthorizationErrorSchema,
	createAuthorizationResponseSchema,
	type AuthorizationServiceType,
	type CreateAuthorizationResponse,
} from "../../schemas/consent/authorizations";
import { compactObject, createRequestHeaders } from "../shared/request-utils";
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

	mode?: never;
	body?: never;
}

/**
 * Typed Biometrics / Minors Biometrics variant payload for creating a patient
 * consent authorization.
 *
 * Includes the known biometric fields documented across the DHA portal plus an
 * `extra` escape hatch for any additional facility- or UAT-specific wire fields.
 */
export interface CreateBiometricsAuthorizationParams
	extends FacilityScopedConsentRequestOptions {
	mode: "biometrics" | "minors-biometrics";

	/**
	 * Client Registry ID of the beneficiary.
	 *
	 * Serialized as `patient_id`.
	 */
	patientId: string;

	/**
	 * Service type for the visit (`OUTPATIENT` or `INPATIENT`).
	 *
	 * Serialized as `service_type`.
	 */
	serviceType?: AuthorizationServiceType | (string & {});

	/**
	 * Intervention codes for the visit's services.
	 *
	 * Serialized as `interventions`.
	 */
	interventions: ReadonlyArray<string>;

	/**
	 * Biometrics agent identifier signed into the hardware workstation.
	 *
	 * Serialized as `agent_id`.
	 */
	agentId?: string;

	/**
	 * Operating system of the authorizing device.
	 *
	 * Serialized as `authorizing_device_os`.
	 */
	authorizingDeviceOs?: string;

	/**
	 * eKYC provider identifier.
	 *
	 * Serialized as `ekyc_provider_id`.
	 */
	ekycProviderId?: string;

	/**
	 * Workstation identifier from the hardware-server application.
	 *
	 * Serialized as `workstation_id`.
	 */
	workstationId?: string;

	/**
	 * Capture device serial number / identifier.
	 *
	 * Serialized as `device_id`.
	 */
	deviceId?: string;

	/**
	 * Match identifier from minor fingerprint matching (`POST /biometrics/matches`).
	 *
	 * Serialized as `match_id`.
	 */
	matchId?: string;

	/**
	 * Whether this authorization is a biometrics discharge authorization.
	 *
	 * Serialized as `is_biometrics_discharge_authorization`.
	 */
	isBiometricsDischargeAuthorization?: boolean;

	/**
	 * Whether this authorization is for an emergency encounter.
	 *
	 * Serialized as `is_emergency`.
	 */
	isEmergency?: boolean;

	/**
	 * Additional wire properties merged into the JSON body.
	 */
	extra?: Record<string, unknown>;

	otp?: never;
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

	mode?: never;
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
	| CreateBiometricsAuthorizationParams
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
	let body: Record<string, unknown>;

	if (params.body !== undefined) {
		body = params.body;
	} else if (params.mode !== undefined) {
		body = compactObject({
			...params.extra,
			patient_id: params.patientId,
			service_type: params.serviceType,
			interventions: [...params.interventions],
			agent_id: params.agentId,
			authorizing_device_os: params.authorizingDeviceOs,
			ekyc_provider_id: params.ekycProviderId,
			workstation_id: params.workstationId,
			device_id: params.deviceId,
			match_id: params.matchId,
			is_biometrics_discharge_authorization:
				params.isBiometricsDischargeAuthorization,
			is_emergency: params.isEmergency,
		});
	} else {
		body = {
			...params.extra,
			patient_id: params.patientId,
			service_type: params.serviceType,
			otp: params.otp,
			interventions: [...params.interventions],
		};
	}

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
