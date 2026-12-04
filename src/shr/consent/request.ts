import type { HttpClient } from "../../core/http-client";
import {
	consentRequestResponseSchema,
	requestConsentErrorSchema,
	type ConsentRequestResponse,
	type ConsentVisitType,
	type RepresentativeRelationship,
} from "../../schemas/shr/consent";
import type { ShrRequestOptions } from "../shared/types";

/**
 * Fields shared by every consent request, whatever its route.
 */
export interface ConsentRequestBase extends ShrRequestOptions {
	/**
	 * Client Registry (CR) identifier of the patient whose records the consent
	 * covers.
	 *
	 * Serialized as `cr_id`. For a dependant request this stays the dependant's
	 * identifier. The representative is named separately.
	 */
	crId: string;

	/**
	 * Facility Registry (FR) code of the facility requesting consent.
	 *
	 * Serialized as `facility_id`.
	 */
	facilityId: string;

	/**
	 * Type of visit the consent is requested for: `OP` for outpatient or `IP` for
	 * inpatient.
	 *
	 * Serialized as `visit_type`.
	 */
	visitType: ConsentVisitType;

	/**
	 * Practitioner Unique Identifier (PUID) of the requesting clinician, from the
	 * Health Worker Registry.
	 *
	 * Serialized as `practitioner_id`.
	 */
	practitionerId: string;

	/**
	 * Name or role of the person requesting consent. It is kept on the consent
	 * audit trail.
	 *
	 * Serialized as `requested_by`.
	 */
	requestedBy: string;

	/**
	 * Date the visit starts, as `YYYY-MM-DD`. Defaults to the creation date upstream.
	 *
	 * Serialized as `start_date`.
	 */
	startDate?: string;
}

/**
 * A standard consent. The patient consents for themselves and receives an OTP.
 *
 * `emergency` and `patient_capable` take their documented defaults when they are
 * omitted. Representative and incapacity fields are not allowed on this route.
 */
export interface StandardConsentRequest {
	emergency?: 0;
	patientCapable?: 1;
	incapacityReason?: undefined;
	representativeCrId?: undefined;
	representativeRelationship?: undefined;
}

/**
 * An emergency consent for a patient who cannot consent at the point of care.
 *
 * The consent is approved immediately, so the response carries `visit_id` and
 * `consent_token` in place of an OTP record. `incapacityReason` is required.
 */
export interface EmergencyConsentRequest {
	emergency: 1;
	incapacityReason: string;
	patientCapable?: undefined;
	representativeCrId?: undefined;
	representativeRelationship?: undefined;
}

/**
 * A dependant whose patient can consent, such as a minor. The consent request and
 * its OTP are routed to a representative, who becomes the principal on the record.
 *
 * `representativeCrId` and `representativeRelationship` are required together.
 * `incapacityReason` is optional on this route, because the reference requires it
 * only for incapacitated adults.
 */
export interface RepresentedConsentRequest {
	emergency?: 0;
	patientCapable?: 1;
	representativeCrId: string;
	representativeRelationship: RepresentativeRelationship;
	incapacityReason?: string;
}

/**
 * An incapacitated patient, such as an adult who cannot consent. The consent is
 * routed to a representative, such as a healthcare proxy.
 *
 * `patientCapable` is `0`, so the representative is required. The reference
 * requires the incapacity reason only for adults. The SDK cannot tell an adult from
 * a minor, so it requires the reason in every case where the patient cannot
 * consent. A minor may therefore need to supply a reason that the reference does
 * not require.
 */
export interface IncapacitatedConsentRequest {
	emergency?: 0;
	patientCapable: 0;
	representativeCrId: string;
	representativeRelationship: RepresentativeRelationship;
	incapacityReason: string;
}

/**
 * Parameters for requesting patient consent for an SHR visit.
 *
 * The route is determined by the consent fields. A standard request needs none of
 * the conditional fields. An emergency needs `incapacityReason`. A representative
 * needs both `representativeCrId` and `representativeRelationship`. An incapacitated
 * patient needs a representative and an incapacity reason. A partial combination
 * is a compile-time error.
 */
export type RequestConsentParams = ConsentRequestBase &
	(
		| StandardConsentRequest
		| EmergencyConsentRequest
		| RepresentedConsentRequest
		| IncapacitatedConsentRequest
	);

/**
 * Requests patient consent for an SHR visit.
 *
 * This function calls `POST /api/v1/shr/consents`. It starts a consent request on
 * the DHA Consent Management Platform and returns a `consent_id` for the verify,
 * status, and resend-OTP calls. The patient must not already have an open visit at
 * the facility; that case returns `409`.
 *
 * Documented success status: `200`. Documented error statuses: `400`, `401`, `403`,
 * `409`, and `500`, all using the `{ error, message, trace_id }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, patient and facility identifiers, visit type,
 * requester details, the route-specific fields, and an optional abort signal.
 * @returns The validated consent request outcome.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function requestConsent(
	http: HttpClient,
	params: RequestConsentParams,
): Promise<ConsentRequestResponse> {
	return http.request(
		"/api/v1/shr/consents",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: params.headers,
			body: {
				cr_id: params.crId,
				facility_id: params.facilityId,
				visit_type: params.visitType,
				practitioner_id: params.practitionerId,
				requested_by: params.requestedBy,
				start_date: params.startDate,
				emergency: params.emergency,
				patient_capable: params.patientCapable,
				incapacity_reason: params.incapacityReason,
				representative_cr_id: params.representativeCrId,
				representative_relationship: params.representativeRelationship,
			},
			signal: params.signal,
		},
		consentRequestResponseSchema,
		requestConsentErrorSchema,
	);
}
