import { z } from "zod";
import { opaqueJsonObjectSchema } from "../shared/json";

/**
 * Identifier types documented for attending practitioners (doctors).
 *
 * Used when attaching a practitioner to a claim diagnosis or claim line.
 */
export const practitionerIdentificationTypes = [
	"registration_number",
	"National ID",
	"Alien ID",
	"Refugee ID",
] as const;

/**
 * Union of the practitioner identifier types documented by the Billing API.
 */
export type PractitionerIdentificationType =
	(typeof practitionerIdentificationTypes)[number];

/**
 * Regulatory bodies documented for practitioners and health care workers.
 *
 * The portal repeats some values in its enum listing for diagnosis requests.
 * This constant contains each documented value exactly once.
 */
export const practitionerRegulationBodies = [
	"KMPDC",
	"COC",
	"NCK",
	"PPB",
] as const;

/**
 * Union of the regulatory bodies documented by the Billing API.
 */
export type PractitionerRegulationBody =
	(typeof practitionerRegulationBodies)[number];

/**
 * Identifier types documented for health care workers in POMSF tariff and rate
 * lookups.
 *
 * The portal lists both `hcw_puid` and `hwc_puid`. Both are kept exactly as
 * published. The spelling difference should be confirmed in UAT before either
 * value is relied on.
 */
export const healthWorkerIdentifierTypes = [
	"registration_number",
	"National ID",
	"Alien ID",
	"Refugee ID",
	"hcw_puid",
	"hwc_puid",
] as const;

/**
 * Union of the health care worker identifier types documented by the Billing
 * API.
 */
export type HealthWorkerIdentifierType =
	(typeof healthWorkerIdentifierTypes)[number];

/**
 * Practitioner specialities documented for POMSF tariff and rate lookups.
 */
export const practitionerSpecialities = ["GP", "SPECIALIST"] as const;

/**
 * Union of the practitioner specialities documented by the Billing API.
 */
export type PractitionerSpeciality = (typeof practitionerSpecialities)[number];

/**
 * Success body shared by the operations that remove a claim attachment,
 * diagnosis, or line item.
 *
 * The portal documents `data` as an object, with `{"status":"success"}` as its
 * example, and does not expand its members. `message` is a human-readable
 * description of the result.
 */
export const claimOperationResultSchema = z.looseObject({
	data: opaqueJsonObjectSchema.optional(),
	message: z.string().optional(),
});

/**
 * Inferred response type for the claim removal operations.
 */
export type ClaimOperationResultResponse = z.infer<
	typeof claimOperationResultSchema
>;
