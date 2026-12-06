import type { HttpClient } from "../../core/http-client";
import {
	getMinorFingerprintMatchErrorSchema,
	minorBiometricsMatchSchema,
	requestMinorFingerprintMatchErrorSchema,
	type MinorBiometricsMatch,
} from "../../schemas/consent/minor-biometrics";
import { compactObject } from "../shared/request-utils";
import type { ConsentRequestOptions } from "../shared/types";

/**
 * Parameters for dispatching an asynchronous fingerprint match for a minor.
 */
export interface RequestMinorFingerprintMatchParams
	extends ConsentRequestOptions {
	/**
	 * ID number of the biometrics agent signed into the workstation
	 * hardware-server application.
	 *
	 * Serialized as `agent_id`.
	 */
	agentId: string;

	/**
	 * Specific capture-device identifier/serial number from the workstation
	 * agent's device list.
	 *
	 * Serialized as `device_id`.
	 */
	deviceId: string;

	/**
	 * Minor's own beneficiary Client Registry code, including dependant suffix.
	 *
	 * Serialized as `health_id`.
	 */
	healthId: string;

	/**
	 * Workstation identifier from the hardware-server application.
	 *
	 * Serialized as `workstation_id`.
	 */
	workstationId: string;

	/**
	 * Optional capture-window duration in seconds.
	 *
	 * Serialized as `deadline_seconds`.
	 */
	deadlineSeconds?: number;

	/**
	 * Optional finger position to match (defaults to `0` on the server, meaning
	 * any enrolled finger for the minor).
	 *
	 * Serialized as `position`.
	 */
	position?: number;
}

/**
 * Parameters for reading the state of a minor's fingerprint match.
 */
export interface GetMinorFingerprintMatchParams extends ConsentRequestOptions {
	/**
	 * Match identifier returned by {@link requestMinorFingerprintMatch}.
	 */
	matchId: string;
}

/**
 * Dispatches an asynchronous fingerprint match for a minor to a registered
 * workstation. The final verdict is delivered to the facility's registered
 * callback endpoint.
 *
 * Calls `POST /api/v1/biometrics/matches`.
 */
export async function requestMinorFingerprintMatch(
	http: HttpClient,
	params: RequestMinorFingerprintMatchParams,
): Promise<MinorBiometricsMatch> {
	return http.request(
		"/api/v1/biometrics/matches",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: params.headers,
			body: compactObject({
				agent_id: params.agentId,
				deadline_seconds: params.deadlineSeconds,
				device_id: params.deviceId,
				health_id: params.healthId,
				position: params.position,
				workstation_id: params.workstationId,
			}),
			signal: params.signal,
		},
		minorBiometricsMatchSchema,
		requestMinorFingerprintMatchErrorSchema,
	);
}

/**
 * Reads the current state of a minor's fingerprint match (reconciliation read
 * for a missed callback, not for polling in a loop).
 *
 * Calls `GET /api/v1/biometrics/matches/{match_id}`.
 */
export async function getMinorFingerprintMatch(
	http: HttpClient,
	params: GetMinorFingerprintMatchParams,
): Promise<MinorBiometricsMatch> {
	const encodedMatchId = encodeURIComponent(params.matchId);

	return http.request(
		`/api/v1/biometrics/matches/${encodedMatchId}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		minorBiometricsMatchSchema,
		getMinorFingerprintMatchErrorSchema,
	);
}

/**
 * Typed client for the DHA Minors Biometrics API.
 *
 * Instances are normally created through `DhaClient` and accessed as
 * `client.consent.minorBiometrics`.
 */
export class MinorBiometrics {
	constructor(private readonly http: HttpClient) {}

	/**
	 * Dispatches a fingerprint match for a minor.
	 *
	 * Calls `POST /api/v1/biometrics/matches`.
	 */
	async requestMatch(
		params: RequestMinorFingerprintMatchParams,
	): Promise<MinorBiometricsMatch> {
		return requestMinorFingerprintMatch(this.http, params);
	}

	/**
	 * Reads the current state of a minor's fingerprint match.
	 *
	 * Calls `GET /api/v1/biometrics/matches/{match_id}`.
	 */
	async getMatch(
		params: GetMinorFingerprintMatchParams,
	): Promise<MinorBiometricsMatch> {
		return getMinorFingerprintMatch(this.http, params);
	}
}
