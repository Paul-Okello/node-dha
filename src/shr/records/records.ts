import type { HttpClient } from "../../core/http-client";
import type {
	BundleAcceptanceResponse,
	PatientRecordsResponse,
	ResourceLabelsResponse,
	SecurityLabelCatalogueResponse,
} from "../../schemas/shr/records";
import type { FhirSearchsetBundle } from "../../schemas/shr/shared";
import { submitBundle, type SubmitBundleParams } from "./bundles";
import {
	getPatientRecords,
	type GetPatientRecordsParams,
} from "./patient-records";
import {
	queryObservations,
	queryServiceRequests,
	type QueryObservationsParams,
	type QueryServiceRequestsParams,
} from "./fhir-queries";
import {
	getResourceLabels,
	getSecurityLabels,
	type GetResourceLabelsParams,
	type GetSecurityLabelsParams,
} from "./labels";

/**
 * Typed client for the Shared Health Record records API.
 *
 * The class groups the six records operations documented in the SHR Records section:
 * writing a FHIR bundle, reading a patient's records, querying observations and
 * referrals with FHIR search, and looking up security labels.
 *
 * Like the other clients, it does not store bearer tokens. Records reads and writes
 * also need a per-visit consent token, which is passed explicitly in each call and
 * obtained from {@link Consent.verifyConsent} or {@link Consent.refreshVisitConsent}.
 *
 * Instances are normally created through `DhaClient` and accessed as
 * `client.shr.records`.
 */
export class Records {
	constructor(private readonly http: HttpClient) {}

	/**
	 * Submits a FHIR collection bundle to the Shared Health Record.
	 *
	 * The bundle's `Encounter` must reference the visit's `EpisodeOfCare`, and every
	 * clinical resource must reference that `Encounter`. The entries are the resources
	 * themselves, and each carries its own `resourceType` and `id`. The twelve accepted
	 * resource types are enforced by the type of each entry.
	 *
	 * Processing is asynchronous. A `200` means the bundle was accepted and queued, not
	 * that every resource was stored. Confirm the outcome through `callbackUrl`, or by
	 * looking up the resource identifiers with {@link Records.getPatientRecords}.
	 *
	 * This method calls `POST /api/v1/shr/bundles`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (validation failed, for example a missing
	 * `Bundle.id`, a missing `resourceType`, or a malformed entry), `401`, `403`
	 * (tenant context required), and `500`. Error responses use the
	 * `{ error, message, trace_id }` object shape.
	 *
	 * @param params - Bearer token, consent token, optional callback URL, and the
	 * collection bundle.
	 * @returns The validated acknowledgement, including the echoed `mediator_id`.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 *
	 * @example
	 * ```ts
	 * const accepted = await client.shr.records.submitBundle({
	 *   accessToken: token.access_token,
	 *   consentToken: verified.consent_token!,
	 *   bundle: {
	 *     resourceType: "Bundle",
	 *     id: crypto.randomUUID(),
	 *     type: "collection",
	 *     entry: [
	 *       {
	 *         resourceType: "Encounter",
	 *         id: "ENC-2026-06-26-001",
	 *         status: "finished",
	 *       },
	 *     ],
	 *   },
	 * });
	 * ```
	 */
	async submitBundle(
		params: SubmitBundleParams,
	): Promise<BundleAcceptanceResponse> {
		return submitBundle(this.http, params);
	}

	/**
	 * Fetches a patient's clinical records from the Shared Health Record.
	 *
	 * The response is the FHIR search result that DHA returns, passed through
	 * unchanged. Its resources are not typed by the SDK. Use
	 * {@link Records.queryObservations} or {@link Records.queryServiceRequests} for
	 * typed FHIR `searchset` results.
	 *
	 * The `resources` list must not be empty. Narrow it to the types you need, because
	 * fewer types make the read faster. The `Accept` header defaults to
	 * `application/fhir+json`, the documented default.
	 *
	 * This method calls `GET /api/v1/shr/patient-records`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing identifiers or consent token), `401`,
	 * `403` (the token is invalid or expired, or the tenant context is missing), `404`
	 * (patient not found), and `500`. Error responses use the
	 * `{ error, message, trace_id }` object shape.
	 *
	 * @param params - Bearer token, consent token, patient and practitioner
	 * identifiers, resource types, optional paging and media type, and an optional
	 * abort signal.
	 * @returns The records as returned by DHA.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 *
	 * @example
	 * ```ts
	 * const records = await client.shr.records.getPatientRecords({
	 *   accessToken: token.access_token,
	 *   consentToken: consentToken,
	 *   crId: "CR71830534XXXX-2",
	 *   practitionerId: "PUID-0000443-3",
	 *   resources: ["Observation", "Condition"],
	 * });
	 * ```
	 */
	async getPatientRecords(
		params: GetPatientRecordsParams,
	): Promise<PatientRecordsResponse> {
		return getPatientRecords(this.http, params);
	}

	/**
	 * Queries a patient's observations with FHIR search.
	 *
	 * Use this when {@link Records.getPatientRecords} returns too much data. The result
	 * is a FHIR `searchset` bundle with a stable pagination token. Pass the `next`
	 * link's `page_token` to fetch the next page.
	 *
	 * The clinician is identified through `puid`, which is sent as `X-PUID`.
	 *
	 * This method calls `GET /api/v1/shr/Observation`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing subject, consent token, or PUID, or a
	 * token that is not valid for this patient), `401`, `403` (tenant context required),
	 * and `500`. Error responses use the `{ error, message, trace_id }` object shape.
	 *
	 * @param params - Bearer token, consent token, PUID, patient subject, optional page
	 * token, and an optional abort signal.
	 * @returns The validated FHIR `searchset` bundle.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async queryObservations(
		params: QueryObservationsParams,
	): Promise<FhirSearchsetBundle> {
		return queryObservations(this.http, params);
	}

	/**
	 * Queries referrals with FHIR search.
	 *
	 * Filter by `performerOrganization` to find referrals addressed to your facility,
	 * or by `requesterOrganization` to track referrals your facility raised. The
	 * practitioner filters `performerPractitioner` and `requesterPractitioner` are also
	 * accepted, as the reference's description documents.
	 *
	 * Although the reference describes referrals as not scoped by a consent token, its
	 * metadata marks `X-Consent-Token` as required, so this method requires it too.
	 *
	 * This method calls `GET /api/v1/shr/ServiceRequest`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (upstream rejected the query), `401`, `403`
	 * (tenant context required), and `500`. Error responses use the
	 * `{ error, message, trace_id }` object shape.
	 *
	 * @param params - Bearer token, consent token, optional filters and paging, and an
	 * optional abort signal.
	 * @returns The validated FHIR `searchset` bundle of referrals.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async queryServiceRequests(
		params: QueryServiceRequestsParams,
	): Promise<FhirSearchsetBundle> {
		return queryServiceRequests(this.http, params);
	}

	/**
	 * Looks up the security labels the Shared Health Record supports for a FHIR
	 * resource type and/or a code.
	 *
	 * At least one of `resourceName` or `code` is required. The type rejects a lookup
	 * with neither. Labels determine what a consent grants, so read them before
	 * building a consent request or interpreting a records response.
	 *
	 * This method calls `GET /api/v1/shr/resource-labels`. The reference publishes no
	 * valid example response, so `data` and `pagination` are typed as JSON objects.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (neither `resource_name` nor `code` was
	 * provided), `401`, `403` (tenant context required), and `500`. Error responses use
	 * the `{ error, message, trace_id }` object shape.
	 *
	 * @param params - Bearer token, consent token, at least one of `resourceName` or
	 * `code`, and an optional abort signal.
	 * @returns The validated label lookup.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async getResourceLabels(
		params: GetResourceLabelsParams,
	): Promise<ResourceLabelsResponse> {
		return getResourceLabels(this.http, params);
	}

	/**
	 * Returns every security and confidentiality label the Shared Health Record
	 * recognises.
	 *
	 * Read the catalogue once and cache it. The labels are what you attach to resources
	 * when submitting a bundle, and what you will see on resources read back.
	 *
	 * This method calls `GET /api/v1/shr/security-labels`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `401`, `403` (tenant context required), and `500`.
	 * Error responses use the `{ error, message, trace_id }` object shape.
	 *
	 * @param params - Bearer token, consent token, optional headers, and an optional
	 * abort signal.
	 * @returns The validated label catalogue, including its typed `data` and
	 * `pagination`.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 *
	 * @example
	 * ```ts
	 * const catalogue = await client.shr.records.getSecurityLabels({
	 *   accessToken: token.access_token,
	 *   consentToken: consentToken,
	 * });
	 *
	 * const restricted = catalogue.data?.filter(
	 *   (label) => label.sensitivity_level === "Restricted",
	 * );
	 * ```
	 */
	async getSecurityLabels(
		params: GetSecurityLabelsParams,
	): Promise<SecurityLabelCatalogueResponse> {
		return getSecurityLabels(this.http, params);
	}
}
