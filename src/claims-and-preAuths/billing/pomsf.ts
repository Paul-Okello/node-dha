import type { HttpClient } from "../../core/http-client";
import {
	evaluatePomsfRatesErrorSchema,
	pomsfRatesEvaluationSchema,
	pomsfTariffResolutionSchema,
	resolvePomsfTariffsErrorSchema,
	type PomsfRatesEvaluationResponse,
	type PomsfTariffResolutionResponse,
} from "../../schemas/claims-and-preAuths/billing/pomsf";
import type {
	HealthWorkerIdentifierType,
	PractitionerRegulationBody,
	PractitionerSpeciality,
} from "../../schemas/claims-and-preAuths/billing/shared";
import { createRequestHeaders } from "../shared/request-utils";
import type { FacilityScopedClaimsRequestOptions } from "../shared/types";

/**
 * Parameters for resolving bundle-aware POMSF tariffs.
 */
export interface ResolvePomsfTariffsParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Effective date used to resolve tariffs.
	 *
	 * Serialized as `as_of`. The reference documents a string and does not
	 * specify its date format.
	 */
	asOf?: string;

	/**
	 * Facility Registry (FR) code of the facility the tariffs are requested for.
	 *
	 * Serialized as `fr_code`. Required.
	 */
	frCode: string;

	/**
	 * Identifier of the health care worker, matching
	 * {@link ResolvePomsfTariffsParams.hcwIdentifierType}.
	 *
	 * Serialized as `hcw_identifier`. The portal's examples are dummy data.
	 */
	hcwIdentifier?: string;

	/**
	 * Type of identifier supplied in {@link ResolvePomsfTariffsParams.hcwIdentifier}.
	 *
	 * Serialized as `hcw_identifier_type`.
	 */
	hcwIdentifierType?: HealthWorkerIdentifierType;

	/**
	 * Regulatory body that registered the health care worker.
	 *
	 * Serialized as `hcw_regulator`.
	 */
	hcwRegulator?: PractitionerRegulationBody;

	/**
	 * SHA intervention codes to resolve tariffs for.
	 *
	 * Serialized as `intervention_codes`. Required.
	 */
	interventionCodes: readonly string[];

	/**
	 * KEPH level of the facility used to resolve tariffs.
	 *
	 * Serialized as `keph_level`.
	 */
	kephLevel?: string;

	/**
	 * Benefit scheme the tariffs are resolved under.
	 *
	 * Serialized as `scheme`.
	 */
	scheme?: string;

	/**
	 * Practitioner speciality the tariffs apply to.
	 *
	 * Serialized as `speciality`. The portal documents that speciality is derived
	 * from the health worker registry when health care worker details are
	 * supplied, and normalised to `GP` or `SPECIALIST` before forwarding.
	 */
	speciality?: PractitionerSpeciality;
}

/**
 * Parameters for evaluating published POMSF rates.
 */
export interface EvaluatePomsfRatesParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Facility Registry (FR) code of the facility the rates are requested for.
	 *
	 * Serialized as `fr_code`. Required.
	 */
	frCode: string;

	/**
	 * Identifier of the health care worker, matching
	 * {@link EvaluatePomsfRatesParams.hcwIdentifierType}.
	 *
	 * Serialized as `hcw_identifier`. The portal's examples are dummy data.
	 */
	hcwIdentifier?: string;

	/**
	 * Type of identifier supplied in {@link EvaluatePomsfRatesParams.hcwIdentifier}.
	 *
	 * Serialized as `hcw_identifier_type`.
	 */
	hcwIdentifierType?: HealthWorkerIdentifierType;

	/**
	 * Regulatory body that registered the health care worker.
	 *
	 * Serialized as `hcw_regulator`.
	 */
	hcwRegulator?: PractitionerRegulationBody;

	/**
	 * SHA intervention codes to resolve rates for.
	 *
	 * Serialized as `intervention_codes`. Required.
	 */
	interventionCodes: readonly string[];
}

/**
 * Resolves bundle-aware POMSF tariffs for a facility and its interventions.
 *
 * This function calls `POST /api/v1/benefits/pmf-tariffs/resolve`. The resolver
 * is enabled only when the deployment sets `POMSF_RATES_SOURCE=terminology`.
 * Otherwise the endpoint responds `501 Not Implemented`.
 *
 * Documented success status: `200`. Documented error statuses: `400`, `401`,
 * `500`, and `501`, all using the detailed `{ code, details, error, message,
 * source }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, facility and intervention inputs, optional
 * health care worker details, and an optional abort signal.
 * @returns The validated tariff resolution.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function resolvePomsfTariffs(
	http: HttpClient,
	params: ResolvePomsfTariffsParams,
): Promise<PomsfTariffResolutionResponse> {
	return http.request(
		"/api/v1/benefits/pmf-tariffs/resolve",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				as_of: params.asOf,
				fr_code: params.frCode,
				hcw_identifier: params.hcwIdentifier,
				hcw_identifier_type: params.hcwIdentifierType,
				hcw_regulator: params.hcwRegulator,
				intervention_codes: params.interventionCodes,
				keph_level: params.kephLevel,
				scheme: params.scheme,
				speciality: params.speciality,
			},
			signal: params.signal,
		},
		pomsfTariffResolutionSchema,
		resolvePomsfTariffsErrorSchema,
	);
}

/**
 * Evaluates the published POMSF rates rule set for a facility and interventions.
 *
 * The health care worker is looked up in the health worker registry to derive
 * their speciality. The rates rule set is then evaluated against the facility
 * and interventions, and the parsed tariff entries are returned.
 *
 * This function calls `POST /api/v1/benefits/pomsf-rates`. Documented success
 * status: `200`. Documented error statuses: `400`, `401`, `404`, and `500`, all
 * using the detailed `{ code, details, error, message, source }` body.
 *
 * @param http - Shared HTTP client used to execute the request.
 * @param params - Bearer token, facility and intervention inputs, optional
 * health care worker details, and an optional abort signal.
 * @returns The validated rates evaluation.
 *
 * @throws {DhaApiError} When DHA returns an unsuccessful HTTP response.
 * @throws {DhaNetworkError} When the request cannot reach DHA.
 * @throws {DhaResponseValidationError} When a successful response does not match
 * the documented success schema.
 */
export async function evaluatePomsfRates(
	http: HttpClient,
	params: EvaluatePomsfRatesParams,
): Promise<PomsfRatesEvaluationResponse> {
	return http.request(
		"/api/v1/benefits/pomsf-rates",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				fr_code: params.frCode,
				hcw_identifier: params.hcwIdentifier,
				hcw_identifier_type: params.hcwIdentifierType,
				hcw_regulator: params.hcwRegulator,
				intervention_codes: params.interventionCodes,
			},
			signal: params.signal,
		},
		pomsfRatesEvaluationSchema,
		evaluatePomsfRatesErrorSchema,
	);
}
