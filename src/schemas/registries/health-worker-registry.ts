import { z } from "zod";
import { registryInteger, registryText } from "./shared";

const contactsSchema = z.looseObject({
	email: registryText,
	phone: registryText,
	postal_address: registryText,
});

const identifiersSchema = z.looseObject({
	client_registry_id: registryText,
	identification_number: registryText,
	identification_type: registryText,
	student_id: registryText,
});

const licenseSchema = z.looseObject({
	external_reference_id: registryText,
	id: registryText,
	license_end: registryText,
	license_start: registryText,
	license_type: registryText,
});

const membershipSchema = z.looseObject({
	external_reference_id: registryText,
	first_name: registryText,
	full_name: registryText,
	gender: registryText,
	id: registryText,
	is_active: registryInteger,
	last_name: registryText,
	licensing_body: registryText,
	middle_name: registryText,
	registration_id: registryText,
	specialty: registryText,
});

const professionalDetailsSchema = z.looseObject({
	discipline_name: registryText,
	educational_qualifications: registryText,
	practice_type: registryText,
	professional_cadre: registryText,
	specialty: registryText,
	subspecialty: registryText,
});

export const practitionerRecordSchema = z.looseObject({
	message: z
		.looseObject({
			contacts: contactsSchema.nullable().optional(),
			identifiers: identifiersSchema.nullable().optional(),
			licenses: z.array(licenseSchema).nullable().optional(),
			membership: membershipSchema.nullable().optional(),
			professional_details: professionalDetailsSchema.nullable().optional(),
		})
		.nullable()
		.optional(),
});

export type PractitionerRecord = z.infer<typeof practitionerRecordSchema>;

export const practitionerErrorStatuses = [400, 401, 403, 500] as const;

export type PractitionerErrorStatus =
	(typeof practitionerErrorStatuses)[number];

export const practitionerErrorDescriptions = {
	400: "Bad Request - the identifier type or regulator is invalid, or no practitioner membership was returned",
	401: "Unauthorized - the bearer token is missing, invalid, or expired",
	403: "Forbidden - the caller is not permitted to use this operation",
	500: "Internal Server Error - the Health Worker Registry could not complete the request",
} as const satisfies Record<PractitionerErrorStatus, string>;
