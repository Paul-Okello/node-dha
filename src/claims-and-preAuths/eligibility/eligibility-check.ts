import type { HttpClient } from "../../core/http-client";
import {
	patientShaEligibilityErrorSchema,
	patientShaEligibilitySchema,
	type PatientShaEligibilityResponse,
} from "../../schemas/claims-and-preAuths/eligibility/eligibility-check";
import { createQueryString, createRequestHeaders } from "./request-utils";
import type { FacilityScopedEligibilityRequestOptions } from "./types";

/**
 * Identification types accepted by the patient SHA eligibility endpoint.
 *
 * `ClientRegistry ID` is the preferred value whenever the patient's CR ID is
 * already known. The other values are fallback identification types that the
 * upstream workflow resolves to a CR ID before coverage is checked.
 */
export const patientIdentificationTypes = [
	"National ID",
	"ClientRegistry ID",
	"Birth Notification",
	"Birth Certificate",
	"Alien ID",
	"Refugee ID",
	"Mandate Number",
] as const;

/**
 * Union of the exact identification-type strings documented by the API.
 */
export type PatientIdentificationType =
	(typeof patientIdentificationTypes)[number];

/**
 * Parameters for checking whether a patient is eligible for SHA services.
 */
export interface CheckPatientShaEligibilityParams
	extends FacilityScopedEligibilityRequestOptions {
	/**
	 * Patient identification number or identifier value.
	 *
	 * Serialized as `identification_number`. The meaning of the value depends on
	 * {@link CheckPatientShaEligibilityParams.identificationType}.
	 */
	identificationNumber: string;

	/**
	 * Type of patient identifier supplied.
	 *
	 * Serialized as `identification_type`. Prefer `ClientRegistry ID` whenever
	 * the CR ID is available. Accepts any of {@link patientIdentificationTypes}
	 * as well as additional strings supported in UAT/production (such as
	 * `"Passport"`).
	 */
	identificationType: PatientIdentificationType | (string & {});
}

/**
 * Checks whether a patient is eligible for Social Health Authority services.
 *
 * This function calls `GET /api/v1/patients/eligibility`. The response includes
 * patient demographic details, consent-related flags, and the schemes the
 * patient qualifies for. The documentation names schemes such as `POMSF`,
 * `TSC`, and `USALAMA`; POMSF schemes may carry suffixes such as `POMSF-047`,
 * so consumers should match the `POMSF` prefix rather than requiring exact
 * equality when deciding whether to call the POMSF balance endpoint.
 *
 * Prefer `ClientRegistry ID` as `identificationType` whenever the CR ID is
 * already available. Other identification types are documented as fallbacks and
 * are resolved to a CR ID in the upstream workflow.
 *
 * Two response fields have especially important workflow implications:
 *
 * - `isAlive: false` means the patient is recorded as deceased and subsequent
 *   transactions must be blocked.
 * - `facilityBiometricsEnforced: true` means the facility requires biometric
 *   consent; OTP is then only a fallback for patients whitelisted for OTP.
 *
 * The client's `facility` is sent by default. Pass `params.facility` to use a
 * different facility for this call.
 *
 * Documented success status: `200`.
 *
 * Documented error status: `400` (missing query parameters or invalid request
 * input). Error responses use the detailed documented object shape with
 * optional integer `code`, optional string-array `details`, and optional
 * string `error`, `message`, and `source` properties. The parsed body is
 * available as `DhaApiError.parsedError`, while the original unmodified
 * payload remains available as `DhaApiError.responseBody`.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, identification value and type, optional
 * facility context, optional headers, and optional abort signal.
 * @returns The validated patient eligibility status, demographic details,
 * consent-related flags, and qualifying schemes.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 *
 * @example
 * ```ts
 * const eligibility = await client.claimsAndPreAuths.eligibility
 *   .checkPatientShaEligibility({
 *     accessToken: token.access_token,
 *     identificationNumber: "CR2594484249725-2",
 *     identificationType: "ClientRegistry ID",
 *     facility: {
 *       id: "FID-47-115307-8",
 *       type: "fr-code",
 *     },
 *   });
 *
 * if (eligibility.isAlive === false) {
 *   throw new Error("Patient is recorded as deceased; stop the workflow.");
 * }
 *
 * const isPomsfMember = eligibility.schemes?.some((scheme) =>
 *   scheme.schemeName?.startsWith("POMSF"),
 * );
 * ```
 */
export async function checkPatientShaEligibility(
	http: HttpClient,
	params: CheckPatientShaEligibilityParams,
): Promise<PatientShaEligibilityResponse> {
	const queryString = createQueryString([
		["identification_number", params.identificationNumber],
		["identification_type", params.identificationType],
	]);

	return http.request(
		`/api/v1/patients/eligibility${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			signal: params.signal,
		},
		patientShaEligibilitySchema,
		patientShaEligibilityErrorSchema,
	);
}
