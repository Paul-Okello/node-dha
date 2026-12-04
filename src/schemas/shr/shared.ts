import { z } from "zod";

/**
 * Error body returned by every Shared Health Record operation.
 *
 * The portal documents the same three properties for every error status.
 * `error` is the HTTP status text, `message` explains what went wrong, and
 * `trace_id` identifies the request. Quote `trace_id` when reporting an issue.
 * The portal marks all three properties as not required, so all three are
 * optional here.
 */
export const shrErrorSchema = z.looseObject({
	error: z.string().optional(),
	message: z.string().optional(),
	trace_id: z.string().optional(),
});

/**
 * Inferred error body type shared by every Shared Health Record operation.
 */
export type ShrErrorResponse = z.infer<typeof shrErrorSchema>;

/**
 * FHIR resource types the Shared Health Record accepts in a submitted bundle and
 * holds for patient-record reads.
 */
export const shrResourceTypes = [
	"Encounter",
	"EpisodeOfCare",
	"Observation",
	"Condition",
	"Procedure",
	"Medication",
	"MedicationRequest",
	"MedicationDispense",
	"MedicationAdministration",
	"Immunization",
	"ServiceRequest",
	"AllergyIntolerance",
] as const;

/**
 * Union of the FHIR resource types documented for the Shared Health Record.
 */
export type ShrResourceType = (typeof shrResourceTypes)[number];

/**
 * A FHIR resource returned inside a search result.
 *
 * `id` and `resourceType` are standard FHIR fields. Every other member is kept
 * as JSON, so fields the SDK does not name are preserved rather than stripped.
 * The middleware passes search results through largely unchanged.
 */
export const fhirResourceSchema = z
	.object({
		id: z.string().optional(),
		resourceType: z.string().optional(),
	})
	.catchall(z.json());

/**
 * Inferred type of a FHIR resource returned inside a search result.
 */
export type FhirResource = z.infer<typeof fhirResourceSchema>;

/**
 * One entry of a FHIR `searchset` bundle.
 *
 * `resource` is the matched resource. `search.mode` is `match` for matched
 * resources. Unknown members are preserved.
 */
export const fhirSearchsetEntrySchema = z
	.object({
		resource: fhirResourceSchema.optional(),
		search: z
			.object({
				mode: z.string().optional(),
			})
			.catchall(z.json())
			.optional(),
	})
	.catchall(z.json());

/**
 * A FHIR `searchset` bundle, as returned by the observation and referral
 * queries.
 *
 * The typed members are the ones shown by the reference examples: `resourceType`,
 * `type`, `total`, `entry`, and `link`. The portal does not expand these
 * members, so each is optional. Pagination continues through the `next` link,
 * whose `relation` is `next`. Unknown members are preserved.
 */
export const fhirSearchsetBundleSchema = z
	.object({
		entry: z.array(fhirSearchsetEntrySchema).optional(),
		link: z
			.array(
				z
					.object({
						relation: z.string().optional(),
						url: z.string().optional(),
					})
					.catchall(z.json()),
			)
			.optional(),
		resourceType: z.string().optional(),
		total: z.number().int().optional(),
		type: z.string().optional(),
	})
	.catchall(z.json());

/**
 * Inferred type of a FHIR `searchset` bundle returned by the SDK.
 */
export type FhirSearchsetBundle = z.infer<typeof fhirSearchsetBundleSchema>;
