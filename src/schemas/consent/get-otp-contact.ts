import { z } from "zod";
import {
	consentErrorSchema,
	consentFlag,
	consentInteger,
	consentText,
} from "./shared";

/**
 * One contact record associated with a beneficiary.
 */
export const patientContactSchema = z.looseObject({
	active: consentFlag,
	contactType: consentText,
	contactValue: consentText,
	id: consentInteger,
	isConfirmed: consentFlag,
});

export type PatientContact = z.infer<typeof patientContactSchema>;

/**
 * Success response returned by `GET /api/v1/patients/contacts`.
 */
export const patientContactsResponseSchema = z.looseObject({
	count: consentInteger,
	results: z.array(patientContactSchema).nullable().optional(),
});

export type PatientContactsResponse = z.infer<
	typeof patientContactsResponseSchema
>;

export const getPatientContactsErrorStatuses = [400] as const;

export type GetPatientContactsErrorStatus =
	(typeof getPatientContactsErrorStatuses)[number];

export const getPatientContactsErrorDescriptions = {
	400: "Bad Request",
} as const satisfies Record<GetPatientContactsErrorStatus, string>;

export const getPatientContactsErrorSchema = consentErrorSchema;

export type GetPatientContactsErrorResponse = z.infer<
	typeof getPatientContactsErrorSchema
>;
