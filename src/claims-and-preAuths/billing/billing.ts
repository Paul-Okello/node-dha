import type { HttpClient } from "../../core/http-client";
import type { EffectiveCoverageResponse } from "../../schemas/claims-and-preAuths/billing/coverage";
import type {
	PomsfRatesEvaluationResponse,
	PomsfTariffResolutionResponse,
} from "../../schemas/claims-and-preAuths/billing/pomsf";
import type {
	ClaimAttachmentResponse,
	RemoveClaimAttachmentResponse,
} from "../../schemas/claims-and-preAuths/billing/attachments";
import type {
	ClaimDiagnosisResponse,
	RemoveClaimDiagnosisResponse,
} from "../../schemas/claims-and-preAuths/billing/diagnoses";
import type {
	ClaimLineItem,
	ClaimLineResubmissionResponse,
	RemoveClaimLineResponse,
} from "../../schemas/claims-and-preAuths/billing/lines";
import type {
	ClaimPreviewResponse,
	PayerClaimPreviewResponse,
} from "../../schemas/claims-and-preAuths/billing/preview";
import {
	addClaimAttachment,
	removeClaimAttachment,
	type AddClaimAttachmentParams,
	type RemoveClaimAttachmentParams,
} from "./attachments";
import {
	addClaimDiagnosis,
	removeClaimDiagnosis,
	type AddClaimDiagnosisParams,
	type RemoveClaimDiagnosisParams,
} from "./diagnoses";
import {
	setEffectiveCoverage,
	type SetEffectiveCoverageParams,
} from "./coverage";
import {
	addClaimLine,
	editClaimLine,
	removeClaimLine,
	resubmitClaimLine,
	type AddClaimLineParams,
	type EditClaimLineParams,
	type RemoveClaimLineParams,
	type ResubmitClaimLineParams,
} from "./lines";
import {
	evaluatePomsfRates,
	resolvePomsfTariffs,
	type EvaluatePomsfRatesParams,
	type ResolvePomsfTariffsParams,
} from "./pomsf";
import {
	previewPayerClaim,
	previewProviderClaim,
	type PreviewPayerClaimParams,
	type PreviewProviderClaimParams,
} from "./preview";

/**
 * Typed client for the Afya Connect eClaims Billing API.
 *
 * The class groups the thirteen operations documented in the Billing section:
 * POMSF coverage selection, POMSF tariff and rate lookups, claim attachments,
 * claim diagnoses, claim line items, and provider and payer claim previews.
 *
 * Like the Eligibility client, it does not store bearer tokens. Obtain a token
 * with `client.auth.authenticate()` and pass `access_token` into each operation.
 * That keeps token lifetime and refresh policy explicit instead of hiding stale
 * token behaviour inside the client.
 *
 * Most operations read or change a virtual claim that is identified by the
 * visit's consent token. Call them in the documented workflow order: eligibility,
 * then coverage selection, then claim preparation, then preview and payer checks.
 * The Billing README describes that order in detail.
 *
 * Instances are normally created through `DhaClient` and accessed as
 * `client.claimsAndPreAuths.billing`.
 */
export class Billing {
	constructor(private readonly http: HttpClient) {}

	/**
	 * Sets the effective POMSF cover that a visit is billed against.
	 *
	 * Use this operation when a household has more than one POMSF cover available
	 * to the patient. For example, a child may be billed under either parent's
	 * principal cover, or a spouse who is a POMSF principal in her own right may
	 * also be billed under her husband's cover. Call it after the eligibility
	 * check and before billing. The response echoes back the selection that was
	 * applied.
	 *
	 * This operation applies only to POMSF covers. It does not apply to general SHA
	 * or UHC covers. Read `policyNumber` from the eligibility response by selecting
	 * the scheme in `schemes[]` whose `schemeName` is the POMSF cover, then taking
	 * `policy.number` from that scheme object.
	 *
	 * This method calls `POST /api/v1/authorizations/covers`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing required fields or invalid
	 * request), `403` (tenant context required), and `500` (service error).
	 * Error responses use the standard `{ error, message }` object shape, which is
	 * available as `DhaApiError.parsedError` when validation succeeds.
	 *
	 * @param params - Bearer token, consent token, POMSF policy number, principal
	 * CR number, optional facility context, optional headers, and optional abort
	 * signal.
	 * @returns The validated coverage selection that was applied.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 *
	 * @example
	 * ```ts
	 * const coverage = await client.claimsAndPreAuths.billing.setEffectiveCoverage({
	 *   accessToken: token.access_token,
	 *   consentToken: "MJD3MYN5R7",
	 *   policyNumber: "POL-POMSF-0098231",
	 *   principalCrId: "CR2594484249725-2",
	 *   facility: { id: "FID-47-115307-8", type: "fr-code" },
	 * });
	 * ```
	 */
	async setEffectiveCoverage(
		params: SetEffectiveCoverageParams,
	): Promise<EffectiveCoverageResponse> {
		return setEffectiveCoverage(this.http, params);
	}

	/**
	 * Resolves bundle-aware POMSF tariffs for a facility and its SHA interventions.
	 *
	 * The request is forwarded to the terminology-service tariff resolver. When
	 * health care worker identifier details are supplied, the practitioner
	 * speciality is derived from the health worker registry and normalised to `GP`
	 * or `SPECIALIST` before forwarding.
	 *
	 * The resolver is enabled only when the deployment sets
	 * `POMSF_RATES_SOURCE=terminology`. When that flag is unset or has another
	 * value, the endpoint responds `501 Not Implemented`, which this method
	 * surfaces as a {@link DhaApiError} with `status` `501`.
	 *
	 * This method calls `POST /api/v1/benefits/pmf-tariffs/resolve`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (Bad Request), `401` (Unauthorized), `500`
	 * (Internal Server Error), and `501` (Not Implemented). Error responses use the
	 * detailed `{ code, details, error, message, source }` object shape.
	 *
	 * @param params - Bearer token, facility registry code, intervention codes,
	 * optional health care worker details, optional scheme and speciality, optional
	 * facility context, optional headers, and optional abort signal.
	 * @returns The validated tariff resolution, including unmatched codes and codes
	 * without a negotiated rate.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 *
	 * @example
	 * ```ts
	 * const tariffs = await client.claimsAndPreAuths.billing.resolvePomsfTariffs({
	 *   accessToken: token.access_token,
	 *   frCode: "FID-47-115307-8",
	 *   interventionCodes: ["SHA-19-404"],
	 *   hcwIdentifierType: "registration_number",
	 *   hcwIdentifier: "A-12345",
	 *   hcwRegulator: "KMPDC",
	 * });
	 *
	 * console.log(tariffs.unmatched_codes, tariffs.without_negotiated_rate);
	 * ```
	 */
	async resolvePomsfTariffs(
		params: ResolvePomsfTariffsParams,
	): Promise<PomsfTariffResolutionResponse> {
		return resolvePomsfTariffs(this.http, params);
	}

	/**
	 * Evaluates the published POMSF rates rule set for a facility and interventions.
	 *
	 * The health care worker is looked up in the health worker registry to derive
	 * their speciality. The published rates are then evaluated against the facility
	 * and the interventions, and the parsed tariff entries are returned.
	 *
	 * This method calls `POST /api/v1/benefits/pomsf-rates`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (Bad Request), `401` (Unauthorized), `404`
	 * (Not Found), and `500` (Internal Server Error). Error responses use the
	 * detailed `{ code, details, error, message, source }` object shape.
	 *
	 * @param params - Bearer token, facility registry code, intervention codes,
	 * optional health care worker details, optional facility context, optional
	 * headers, and optional abort signal.
	 * @returns The validated rates evaluation, including parsed tariff entries.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async evaluatePomsfRates(
		params: EvaluatePomsfRatesParams,
	): Promise<PomsfRatesEvaluationResponse> {
		return evaluatePomsfRates(this.http, params);
	}

	/**
	 * Adds a supporting document to an existing virtual claim for one intervention.
	 *
	 * The file is uploaded as a `multipart/form-data` binary part alongside the
	 * consent token, document type, and intervention code. The portal's document
	 * type enum has 31 values, exported as `claimDocumentTypes`. All four form
	 * fields are required by this SDK even though the portal marks them as not
	 * required, because an upload without a file or document type cannot be
	 * meaningful.
	 *
	 * This method calls `POST /api/v1/claims/attachments`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (Bad Request), `403` (Forbidden), and `500`
	 * (Internal Server Error). Error responses use the standard `{ error, message }`
	 * object shape.
	 *
	 * @param params - Bearer token, consent token, binary file content, optional
	 * filename, document type, intervention code, optional facility context, and
	 * optional abort signal.
	 * @returns The validated attachment record returned by DHA.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 *
	 * @example
	 * ```ts
	 * const file = new File([await Bun.file("./discharge.pdf").arrayBuffer()], "discharge.pdf", {
	 *   type: "application/pdf",
	 * });
	 *
	 * const attachment = await client.claimsAndPreAuths.billing.addClaimAttachment({
	 *   accessToken: token.access_token,
	 *   consentToken: "MJD3MYN5R7",
	 *   fileBlob: file,
	 *   documentType: "DISCHARGE_SUMMARY",
	 *   interventionCode: "SHA-19-404",
	 * });
	 * ```
	 */
	async addClaimAttachment(
		params: AddClaimAttachmentParams,
	): Promise<ClaimAttachmentResponse> {
		return addClaimAttachment(this.http, params);
	}

	/**
	 * Removes a previously uploaded attachment from an existing virtual claim.
	 *
	 * This method calls `PATCH /api/v1/claims/attachments`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (Bad Request), `403` (Forbidden), and `500`
	 * (Internal Server Error). Error responses use the standard `{ error, message }`
	 * object shape.
	 *
	 * @param params - Bearer token, attachment identifier, consent token,
	 * intervention code, optional facility context, optional headers, and optional
	 * abort signal.
	 * @returns The validated operation result.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async removeClaimAttachment(
		params: RemoveClaimAttachmentParams,
	): Promise<RemoveClaimAttachmentResponse> {
		return removeClaimAttachment(this.http, params);
	}

	/**
	 * Adds an ICD-11 diagnosis to an existing virtual claim for one intervention.
	 *
	 * This operation targets a claim only. Diagnoses on a preauthorization are
	 * supplied when the preauthorization is created, at `POST /preauths`.
	 *
	 * The attending practitioner is optional, but the portal says its identification
	 * number, identification type, and regulation body are intended to be supplied
	 * together. This SDK therefore models them as one `practitioner` object, so a
	 * partial attribution is a compile-time error. The same practitioner details can
	 * also be supplied through Create Virtual Claim or Add Billable Line Item.
	 *
	 * This method calls `POST /api/v1/claims/diagnoses`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (Bad Request), `403` (Forbidden), and `500`
	 * (Internal Server Error). Error responses use the standard `{ error, message }`
	 * object shape.
	 *
	 * @param params - Bearer token, consent token, ICD-11 code, intervention code,
	 * optional practitioner, optional facility context, optional headers, and
	 * optional abort signal.
	 * @returns The validated diagnosis record.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 *
	 * @example
	 * ```ts
	 * const diagnosis = await client.claimsAndPreAuths.billing.addClaimDiagnosis({
	 *   accessToken: token.access_token,
	 *   consentToken: "MJD3MYN5R7",
	 *   icdCode: "BA00",
	 *   interventionCode: "SHA-19-404",
	 *   practitioner: {
	 *     identificationNumber: "A-12345",
	 *     identificationType: "registration_number",
	 *     regulationBody: "KMPDC",
	 *   },
	 * });
	 * ```
	 */
	async addClaimDiagnosis(
		params: AddClaimDiagnosisParams,
	): Promise<ClaimDiagnosisResponse> {
		return addClaimDiagnosis(this.http, params);
	}

	/**
	 * Removes a diagnosis from an existing virtual claim.
	 *
	 * This method calls `PATCH /api/v1/claims/diagnoses`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (Bad Request), `403` (Forbidden), and `500`
	 * (Internal Server Error). Error responses use the standard `{ error, message }`
	 * object shape.
	 *
	 * @param params - Bearer token, consent token, ICD-11 code, intervention code,
	 * optional facility context, optional headers, and optional abort signal.
	 * @returns The validated operation result.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async removeClaimDiagnosis(
		params: RemoveClaimDiagnosisParams,
	): Promise<RemoveClaimDiagnosisResponse> {
		return removeClaimDiagnosis(this.http, params);
	}

	/**
	 * Adds a billable line item to an existing virtual claim.
	 *
	 * `unitPrice` and `quantity` are required and are sent as numeric strings,
	 * which is how the portal documents them. The response returns them as numbers.
	 *
	 * The portal describes two request shapes for this endpoint. This method sends
	 * the single line-item JSON shape. The combined-billing shape, which carries
	 * diagnoses and document attachments in `multipart/form-data`, is not
	 * implemented because the portal does not publish the fields of that variant.
	 *
	 * This method calls `POST /api/v1/claims/lines`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (missing required fields or invalid
	 * request), `403` (Forbidden), and `500` (Internal Server Error). Error
	 * responses use the standard `{ error, message }` object shape.
	 *
	 * @param params - Bearer token, consent token, intervention code, unit price,
	 * quantity, optional service details, optional practitioner, optional facility
	 * context, optional headers, and optional abort signal.
	 * @returns The validated claim line item.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async addClaimLine(params: AddClaimLineParams): Promise<ClaimLineItem> {
		return addClaimLine(this.http, params);
	}

	/**
	 * Edits an existing line item in a virtual claim.
	 *
	 * The portal restricts this operation in two ways. It is allowed only when the
	 * claim is in `RESUBMISSION`, and an edit may only adjust an amount downward.
	 * Note that `quantity` is an integer here, while
	 * {@link Billing.addClaimLine} accepts `quantity` as a numeric string.
	 *
	 * `lineId` is the ID of the line taken from the claim's `invoices.lines`.
	 *
	 * This method calls `PATCH /api/v1/claims/lines/edit`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (Bad Request), `403` (Forbidden), and `500`
	 * (Internal Server Error). Error responses use the standard `{ error, message }`
	 * object shape.
	 *
	 * @param params - Bearer token, consent token, line identifier, optional
	 * updated quantity or unit price, optional facility context, optional headers,
	 * and optional abort signal.
	 * @returns The validated, updated claim line item.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async editClaimLine(params: EditClaimLineParams): Promise<ClaimLineItem> {
		return editClaimLine(this.http, params);
	}

	/**
	 * Removes a line item from an existing virtual claim.
	 *
	 * `lineGuid` is the GUID of the claim line item to remove. Obtain it from the
	 * claim's `invoices.lines` in the claim data, for example from
	 * {@link Billing.previewProviderClaim}.
	 *
	 * This method calls `PATCH /api/v1/claims/lines`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (Bad Request), `403` (Forbidden), and `500`
	 * (Internal Server Error). Error responses use the standard `{ error, message }`
	 * object shape.
	 *
	 * @param params - Bearer token, consent token, line GUID, optional facility
	 * context, optional headers, and optional abort signal.
	 * @returns The validated operation result.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async removeClaimLine(
		params: RemoveClaimLineParams,
	): Promise<RemoveClaimLineResponse> {
		return removeClaimLine(this.http, params);
	}

	/**
	 * Resubmits a previously rejected or failed claim line so that it can be
	 * reprocessed.
	 *
	 * This method calls `POST /api/v1/claims/lines/resubmit`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (Bad Request), `403` (Forbidden), and `500`
	 * (Internal Server Error). Error responses use the standard `{ error, message }`
	 * object shape.
	 *
	 * @param params - Bearer token, consent token, optional facility context,
	 * optional headers, and optional abort signal.
	 * @returns The validated resubmission status. The portal does not specify the
	 * allowed values of `status` or the date-time format of `resubmitted_at`.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async resubmitClaimLine(
		params: ResubmitClaimLineParams,
	): Promise<ClaimLineResubmissionResponse> {
		return resubmitClaimLine(this.http, params);
	}

	/**
	 * Previews a virtual claim as the provider before submission.
	 *
	 * Use this operation to review the assembled claim before it is submitted. Its
	 * response includes the invoice lines whose `line_guid` values are required by
	 * {@link Billing.removeClaimLine}. The nested arrays (`claim_attachments`,
	 * `claim_diagnoses`, `claim_doctors`, `interventions`, and `invoices`) are
	 * exposed by the portal without item schemas, so their items are typed as JSON
	 * objects.
	 *
	 * The payer preview is only usable after this operation reports the claim as
	 * `SUBMITTED`. See {@link Billing.previewPayerClaim}.
	 *
	 * This method calls `POST /api/v1/claims/preview`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (Bad Request), `403` (Forbidden), and `500`
	 * (Internal Server Error). Error responses use the standard `{ error, message }`
	 * object shape.
	 *
	 * @param params - Bearer token, consent token, optional facility context,
	 * optional headers, and optional abort signal.
	 * @returns The validated claim preview.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 */
	async previewProviderClaim(
		params: PreviewProviderClaimParams,
	): Promise<ClaimPreviewResponse> {
		return previewProviderClaim(this.http, params);
	}

	/**
	 * Previews how a claim appears to the payer once it has reached them.
	 *
	 * Identify the claim by exactly one of `guid` or `providerClaimNo`. The
	 * `providerClaimNo` value is the invoice number supplied when the claim was
	 * submitted, for example `IP/783/33956`. The types reject supplying both, or
	 * neither.
	 *
	 * The claim must already have reached the payer. Check this with
	 * {@link Billing.previewProviderClaim} first. This operation is only usable once
	 * that operation reports the claim as `SUBMITTED`.
	 *
	 * This method calls `GET /api/v1/claims/preview/payer`.
	 *
	 * Documented success status: `200`.
	 * Documented error statuses: `400` (Bad Request), `403` (Forbidden), and `500`
	 * (Internal Server Error). Error responses use the standard `{ error, message }`
	 * object shape.
	 *
	 * @param params - Bearer token, exactly one of `guid` or `providerClaimNo`,
	 * optional facility context, optional headers, and optional abort signal.
	 * @returns The validated payer claim preview, including its page size and
	 * result records.
	 *
	 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
	 * @throws {DhaNetworkError} When the request cannot reach DHA.
	 * @throws {DhaResponseValidationError} When a successful response does not match
	 * the documented success schema.
	 *
	 * @example
	 * ```ts
	 * const payerView = await client.claimsAndPreAuths.billing.previewPayerClaim({
	 *   accessToken: token.access_token,
	 *   providerClaimNo: "IP/783/33956",
	 * });
	 * ```
	 */
	async previewPayerClaim(
		params: PreviewPayerClaimParams,
	): Promise<PayerClaimPreviewResponse> {
		return previewPayerClaim(this.http, params);
	}
}
