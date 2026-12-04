import { z } from "zod";
import { detailedClaimsErrorSchema } from "../shared/errors";
import { opaqueJsonObjectSchema } from "../shared/json";
import { practitionerSpecialities } from "./shared";

/**
 * Bundle-aware POMSF tariff resolution for a facility and its interventions.
 *
 * The portal does not mark any property as required, so every property is
 * optional. `bundles` and `interventions` are objects whose members the
 * reference does not expand.
 */
export const pomsfTariffResolutionSchema = z.looseObject({
	bundles: opaqueJsonObjectSchema.optional(),
	date_uploaded: z.string().optional(),
	eligible_to_bill: z.boolean().optional(),
	facility_level: z.number().int().optional(),
	facility_name: z.string().optional(),
	fr_code: z.string().optional(),
	has_negotiated_tariff: z.boolean().optional(),
	interventions: opaqueJsonObjectSchema.optional(),
	is_contracted: z.boolean().optional(),
	speciality: z.enum(practitionerSpecialities).optional(),
	unmatched_codes: z.array(z.string()).optional(),
	without_negotiated_rate: z.array(z.string()).optional(),
});

/**
 * Inferred success response type for the POMSF tariff resolution operation.
 */
export type PomsfTariffResolutionResponse = z.infer<
	typeof pomsfTariffResolutionSchema
>;

/**
 * Error statuses documented for the POMSF tariff resolution operation.
 *
 * `501` is returned when the terminology-backed resolver is disabled by the
 * `POMSF_RATES_SOURCE` feature flag.
 */
export const resolvePomsfTariffsErrorStatuses = [400, 401, 500, 501] as const;

/**
 * Union of the error statuses documented for the POMSF tariff resolution
 * operation.
 */
export type ResolvePomsfTariffsErrorStatus =
	(typeof resolvePomsfTariffsErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the POMSF
 * tariff resolution operation.
 */
export const resolvePomsfTariffsErrorDescriptions = {
	400: "Bad Request",
	401: "Unauthorized",
	500: "Internal Server Error",
	501: "Not Implemented",
} as const satisfies Record<ResolvePomsfTariffsErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the POMSF tariff resolution operation.
 *
 * The portal documents the detailed `{ code, details, error, message, source }`
 * body for every error status of this operation.
 */
export const resolvePomsfTariffsErrorSchema = detailedClaimsErrorSchema;

/**
 * Inferred error response type for the POMSF tariff resolution operation.
 */
export type ResolvePomsfTariffsErrorResponse = z.infer<
	typeof resolvePomsfTariffsErrorSchema
>;

/**
 * Success body for the POMSF rates evaluation operation.
 *
 * `results` contains parsed tariff entries. The portal exposes the array but
 * not the members of each entry, so each entry is a JSON object.
 */
export const pomsfRatesEvaluationSchema = z.looseObject({
	fr_code: z.string().optional(),
	has_negotiated_rates: z.boolean().optional(),
	intervention_codes: z.array(z.string()).optional(),
	is_contracted: z.boolean().optional(),
	results: z.array(opaqueJsonObjectSchema).optional(),
	speciality: z.enum(practitionerSpecialities).optional(),
});

/**
 * Inferred success response type for the POMSF rates evaluation operation.
 */
export type PomsfRatesEvaluationResponse = z.infer<
	typeof pomsfRatesEvaluationSchema
>;

/**
 * Error statuses documented for the POMSF rates evaluation operation.
 */
export const evaluatePomsfRatesErrorStatuses = [400, 401, 404, 500] as const;

/**
 * Union of the error statuses documented for the POMSF rates evaluation
 * operation.
 */
export type EvaluatePomsfRatesErrorStatus =
	(typeof evaluatePomsfRatesErrorStatuses)[number];

/**
 * Human-readable descriptions documented for each error status of the POMSF
 * rates evaluation operation.
 */
export const evaluatePomsfRatesErrorDescriptions = {
	400: "Bad Request",
	401: "Unauthorized",
	404: "Not Found",
	500: "Internal Server Error",
} as const satisfies Record<EvaluatePomsfRatesErrorStatus, string>;

/**
 * Endpoint-specific error-body schema for the POMSF rates evaluation operation.
 *
 * The portal documents the detailed `{ code, details, error, message, source }`
 * body for every error status of this operation.
 */
export const evaluatePomsfRatesErrorSchema = detailedClaimsErrorSchema;

/**
 * Inferred error response type for the POMSF rates evaluation operation.
 */
export type EvaluatePomsfRatesErrorResponse = z.infer<
	typeof evaluatePomsfRatesErrorSchema
>;
