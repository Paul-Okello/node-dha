import type {
	PractitionerIdentificationType,
	PractitionerRegulationBody,
} from "../../schemas/claims-and-preAuths/billing/shared";

/**
 * Attending practitioner (doctor) attached to a claim diagnosis or claim line.
 *
 * The portal states that the identification number, identification type, and
 * regulation body are intended to be supplied together. All three properties
 * are therefore required whenever a practitioner is supplied, so a partial
 * attribution is a compile-time error.
 */
export interface PractitionerAttribution {
	/**
	 * Attending practitioner's identification number.
	 *
	 * Serialized as `practitioner_identification_number`. The portal's examples
	 * are dummy data.
	 */
	identificationNumber: string;

	/**
	 * Identifier type used for the practitioner's identification number.
	 *
	 * Serialized as `practitioner_identification_type`.
	 */
	identificationType: PractitionerIdentificationType;

	/**
	 * Regulatory body that registered the practitioner.
	 *
	 * Serialized as `practitioner_regulation_body`.
	 */
	regulationBody: PractitionerRegulationBody;
}
