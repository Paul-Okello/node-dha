import { z } from "zod";
import { registryInteger, registryNumber, registryText } from "./shared";

const otherIdentificationSchema = z.looseObject({
	identification_number: registryText,
	identification_type: registryText,
});

const dependantSchema = z.looseObject({
	date_added: registryText,
	relationship: registryText,
	total: registryNumber,
	result: z.array(z.looseObject({})).nullable().optional(),
});

const unconfirmedDependantSchema = z.looseObject({
	agent: registryText,
	citizenship: registryText,
	county: registryText,
	date_of_birth: registryText,
	email: registryText,
	first_name: registryText,
	gender: registryText,
	id: registryText,
	identification_number: registryText,
	identification_type: registryText,
	last_name: registryText,
	learning_institution_code: registryText,
	learning_institution_name: registryText,
	middle_name: registryText,
	phone: registryText,
	related_to: registryText,
	relationship: registryText,
	sub_county: registryText,
});

export const clientRegistryPatientSchema = z.looseObject({
	admission_number: registryText,
	admission_remand_number: registryText,
	agent_id: registryText,
	building_house_no: registryText,
	citizenship: registryText,
	city: registryText,
	civil_status: registryText,
	country: registryText,
	county: registryText,
	date_of_birth: registryText,
	deceased_datetime: registryText,
	disability_category: registryText,
	disability_cause: registryText,
	disability_subcategory: registryText,
	domestic_worker_type: registryText,
	employer_name: registryText,
	employer_pin: registryText,
	employment_type: registryText,
	first_name: registryText,
	gender: registryText,
	grade_level: registryText,
	gross_income: registryNumber,
	gross_income_currency: registryText,
	id: registryText,
	id_serial: registryText,
	identification_number: registryText,
	identification_residence: registryText,
	identification_type: registryText,
	is_agent: registryInteger,
	kra_pin: registryText,
	last_name: registryText,
	latitude: registryText,
	learning_institution_code: registryText,
	learning_institution_name: registryText,
	longitude: registryText,
	middle_name: registryText,
	phone: registryText,
	place_of_birth: registryText,
	postal_address: registryText,
	preferred_primary_care_network: registryText,
	province_state_country: registryText,
	resourceType: registryText,
	sub_county: registryText,
	title: registryText,
	village_estate: registryText,
	ward: registryText,
	zip_code: registryText,
	dependants: z.array(dependantSchema).nullable().optional(),
	other_identifications: z
		.array(otherIdentificationSchema)
		.nullable()
		.optional(),
	unconfirmed_dependants: z
		.array(unconfirmedDependantSchema)
		.nullable()
		.optional(),
	meta: z
		.looseObject({
			creationTime: registryText,
			lastUpdated: registryText,
			source: registryText,
			versionId: registryText,
		})
		.nullable()
		.optional(),
	originSystem: z
		.looseObject({
			record_id: registryText,
			system: registryText,
		})
		.nullable()
		.optional(),
});

export type ClientRegistryPatient = z.infer<typeof clientRegistryPatientSchema>;

export const clientRegistryErrorStatuses = [400, 401] as const;

export type ClientRegistryErrorStatus =
	(typeof clientRegistryErrorStatuses)[number];

export const clientRegistryErrorDescriptions = {
	400: "Bad Request - the identification type is invalid, or no patient matches the identifier",
	401: "Unauthorized - the bearer token is missing, invalid, or expired",
} as const satisfies Record<ClientRegistryErrorStatus, string>;
