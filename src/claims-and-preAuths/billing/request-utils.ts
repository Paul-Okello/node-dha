import type {
	PractitionerIdentificationType,
	PractitionerRegulationBody,
} from "../../schemas/claims-and-preAuths/billing/shared";
import type { PractitionerAttribution } from "./types";

/**
 * Wire fields that attach an attending practitioner to a diagnosis or claim line.
 */
export interface PractitionerFields {
	practitioner_identification_number?: string;
	practitioner_identification_type?: PractitionerIdentificationType;
	practitioner_regulation_body?: PractitionerRegulationBody;
}

/**
 * Serializes an optional attending practitioner into its documented wire fields.
 *
 * The three fields are produced together or not at all. When no practitioner is
 * supplied, the function returns an empty object, so the fields are omitted from
 * both JSON bodies and multipart forms.
 *
 * @param practitioner - Optional attending practitioner.
 * @returns Wire fields to spread into a request body.
 */
export function createPractitionerFields(
	practitioner?: PractitionerAttribution,
): PractitionerFields {
	if (!practitioner) {
		return {};
	}

	return {
		practitioner_identification_number: practitioner.identificationNumber,
		practitioner_identification_type: practitioner.identificationType,
		practitioner_regulation_body: practitioner.regulationBody,
	};
}
