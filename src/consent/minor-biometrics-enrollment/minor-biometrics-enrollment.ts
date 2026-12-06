import type { HttpClient } from "../../core/http-client";
import {
	enrollMinorFingerprintErrorSchema,
	enrollMinorFingerprintResponseSchema,
	getMinorEnrollmentStatusErrorSchema,
	minorEnrollmentStatusResponseSchema,
	verifyMinorFingerprintErrorSchema,
	verifyMinorFingerprintResponseSchema,
	type EnrollMinorFingerprintResponse,
	type MinorEnrollmentStatusResponse,
	type VerifyMinorFingerprintResponse,
} from "../../schemas/consent/minor-biometrics-enrollment";
import { compactObject, createQueryString } from "../shared/request-utils";
import type { ConsentRequestOptions } from "../shared/types";

/**
 * Shared capture parameters for enrolling or verifying a minor's fingerprint.
 */
export interface MinorFingerprintCaptureParams extends ConsentRequestOptions {
	/**
	 * ID number of the biometrics agent signed into the workstation
	 * hardware-server application.
	 *
	 * Serialized as `agent_id`.
	 */
	agentId: string;

	/**
	 * Minor's beneficiary Client Registry code, including dependant suffix.
	 *
	 * Serialized as `beneficiary_code`.
	 */
	beneficiaryCode: string;

	/**
	 * Capture-device serial number/identifier from the local agent's device list.
	 *
	 * Serialized as `device_id`.
	 */
	deviceId: string;

	/**
	 * Finger position (`1` through `10`).
	 *
	 * Serialized as `position`.
	 */
	position: number;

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
}

export type EnrollMinorFingerprintParams = MinorFingerprintCaptureParams;

export type VerifyMinorFingerprintParams = MinorFingerprintCaptureParams;

/**
 * Parameters for retrieving a beneficiary's fingerprint enrollment status.
 */
export interface GetMinorEnrollmentStatusParams extends ConsentRequestOptions {
	/**
	 * Beneficiary's Client Registry code, including dependant suffix where
	 * applicable.
	 *
	 * Serialized as `beneficiary_code`.
	 */
	beneficiaryCode: string;
}

function createCaptureBody(
	params: MinorFingerprintCaptureParams,
): Record<string, unknown> {
	return compactObject({
		agent_id: params.agentId,
		beneficiary_code: params.beneficiaryCode,
		deadline_seconds: params.deadlineSeconds,
		device_id: params.deviceId,
		position: params.position,
		workstation_id: params.workstationId,
	});
}

/**
 * Dispatches an asynchronous first-capture fingerprint enrollment for a minor.
 *
 * Calls `POST /api/v1/biometrics/enrollments`.
 */
export async function enrollMinorFingerprint(
	http: HttpClient,
	params: EnrollMinorFingerprintParams,
): Promise<EnrollMinorFingerprintResponse> {
	return http.request(
		"/api/v1/biometrics/enrollments",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: params.headers,
			body: createCaptureBody(params),
			signal: params.signal,
		},
		enrollMinorFingerprintResponseSchema,
		enrollMinorFingerprintErrorSchema,
	);
}

/**
 * Dispatches an asynchronous second-capture verification for an already
 * enrolled minor fingerprint position.
 *
 * Calls `POST /api/v1/biometrics/verifications`.
 */
export async function verifyMinorFingerprint(
	http: HttpClient,
	params: VerifyMinorFingerprintParams,
): Promise<VerifyMinorFingerprintResponse> {
	return http.request(
		"/api/v1/biometrics/verifications",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: params.headers,
			body: createCaptureBody(params),
			signal: params.signal,
		},
		verifyMinorFingerprintResponseSchema,
		verifyMinorFingerprintErrorSchema,
	);
}

/**
 * Retrieves a beneficiary's fingerprint enrollment status.
 *
 * Calls `GET /api/v1/biometrics/enrollment-status`.
 */
export async function getMinorEnrollmentStatus(
	http: HttpClient,
	params: GetMinorEnrollmentStatusParams,
): Promise<MinorEnrollmentStatusResponse> {
	const queryString = createQueryString([
		["beneficiary_code", params.beneficiaryCode],
	]);

	return http.request(
		`/api/v1/biometrics/enrollment-status${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		minorEnrollmentStatusResponseSchema,
		getMinorEnrollmentStatusErrorSchema,
	);
}

/**
 * Typed client for the DHA Minors Biometrics Enrollment API.
 *
 * Instances are normally created through `DhaClient` and accessed as
 * `client.consent.minorBiometricsEnrollment`.
 */
export class MinorBiometricsEnrollment {
	constructor(private readonly http: HttpClient) {}

	/**
	 * Dispatches a first-capture fingerprint enrollment for a minor.
	 *
	 * Calls `POST /api/v1/biometrics/enrollments`.
	 */
	async enrollFingerprint(
		params: EnrollMinorFingerprintParams,
	): Promise<EnrollMinorFingerprintResponse> {
		return enrollMinorFingerprint(this.http, params);
	}

	/**
	 * Dispatches a second-capture fingerprint verification for a minor.
	 *
	 * Calls `POST /api/v1/biometrics/verifications`.
	 */
	async verifyFingerprint(
		params: VerifyMinorFingerprintParams,
	): Promise<VerifyMinorFingerprintResponse> {
		return verifyMinorFingerprint(this.http, params);
	}

	/**
	 * Retrieves a beneficiary's fingerprint enrollment status.
	 *
	 * Calls `GET /api/v1/biometrics/enrollment-status`.
	 */
	async getEnrollmentStatus(
		params: GetMinorEnrollmentStatusParams,
	): Promise<MinorEnrollmentStatusResponse> {
		return getMinorEnrollmentStatus(this.http, params);
	}
}
