import type { HttpClient } from "../../core/http-client";
import {
	getPatientContactsErrorSchema,
	patientContactsResponseSchema,
	type PatientContactsResponse,
} from "../../schemas/consent/get-otp-contact";
import { createQueryString } from "../shared/request-utils";
import type { ConsentRequestOptions } from "../shared/types";

/**
 * Parameters for retrieving a beneficiary's registered contacts.
 */
export interface GetPatientContactsParams extends ConsentRequestOptions {
	/**
	 * Beneficiary's Client Registry identifier.
	 *
	 * Serialized as `patient_id`.
	 */
	patientId: string;
}

/**
 * Retrieves the contacts associated with a beneficiary so a valid `contact_id`
 * can be passed when requesting an OTP.
 *
 * Calls `GET /api/v1/patients/contacts`.
 */
export async function getPatientContacts(
	http: HttpClient,
	params: GetPatientContactsParams,
): Promise<PatientContactsResponse> {
	const queryString = createQueryString([["patient_id", params.patientId]]);

	return http.request(
		`/api/v1/patients/contacts${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		patientContactsResponseSchema,
		getPatientContactsErrorSchema,
	);
}

/**
 * Typed client for the DHA Get OTP Contact / Patient Contacts API.
 *
 * Instances are normally created through `DhaClient` and accessed as
 * `client.consent.getOtpContact`.
 */
export class GetOtpContact {
	constructor(private readonly http: HttpClient) {}

	/**
	 * Retrieves registered contacts for a beneficiary.
	 *
	 * Calls `GET /api/v1/patients/contacts`.
	 */
	async getPatientContacts(
		params: GetPatientContactsParams,
	): Promise<PatientContactsResponse> {
		return getPatientContacts(this.http, params);
	}
}
