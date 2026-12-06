import { z } from "zod";
import {
	claimFlag,
	claimInteger,
	claimNumber,
	claimText,
	looseClaimsErrorSchema,
	virtualClaimSchema,
	type VirtualClaim,
} from "./shared/claim";

export const emergencyModesOfArrival = [
	"AMBULANCE",
	"WALK-IN",
	"OTHER",
] as const;

export type EmergencyModeOfArrival = (typeof emergencyModesOfArrival)[number];

export const emergencyBroughtByValues = [
	"RELATIVE",
	"UNKNOWN",
	"SAMARITAN",
	"PARAMEDICS",
] as const;

export type EmergencyBroughtBy = (typeof emergencyBroughtByValues)[number];

export const emergencyDoctorIdTypes = [
	"registration_number",
	"National ID",
	"Alien ID",
	"Refugee ID",
] as const;

export type EmergencyDoctorIdType = (typeof emergencyDoctorIdTypes)[number];

export const emergencyRegulationBodies = [
	"KMPDC",
	"COC",
	"NCK",
	"PPB",
] as const;

export type EmergencyRegulationBody =
	(typeof emergencyRegulationBodies)[number];

/**
 * Response for `DELETE /api/v1/claims/doctors` (`204 No Content`).
 */
export const removeEmergencyDoctorResponseSchema = z.unknown();

export type RemoveEmergencyDoctorResponse = z.infer<
	typeof removeEmergencyDoctorResponseSchema
>;

/**
 * Response for `POST /api/v1/claims/doctors`.
 *
 * The portal states only that a JSON object with the request status is returned.
 */
export const addEmergencyDoctorResponseSchema = z.looseObject({
	status: claimText,
	message: claimText,
});

export type AddEmergencyDoctorResponse = z.infer<
	typeof addEmergencyDoctorResponseSchema
>;

export const createEmergencyClaimResponseSchema = virtualClaimSchema;
export type CreateEmergencyClaimResponse = VirtualClaim;

/**
 * Paginated response returned by `GET /api/v1/claims/emergency/protocols`.
 */
export const emergencyProtocolsResponseSchema = z.looseObject({
	count: claimInteger,
	currentPage: claimInteger,
	endIndex: claimInteger,
	next: claimText,
	pageSize: claimInteger,
	previous: claimText,
	results: z.array(z.looseObject({})).nullable().optional(),
	startIndex: claimInteger,
	totalPages: claimInteger,
});

export type EmergencyProtocolsResponse = z.infer<
	typeof emergencyProtocolsResponseSchema
>;

/**
 * Billed protocol line returned by `POST /api/v1/claims/emergency/protocols`.
 */
export const emergencyProtocolLineSchema = z.looseObject({
	attributes: claimText,
	bill_from: claimText,
	bill_to: claimText,
	charge_date: claimText,
	discount: claimNumber,
	discount_reason: claimText,
	doctor_code: claimText,
	doctor_name: claimText,
	id: z.unknown().optional(),
	intervention_code: claimText,
	invoice: claimText,
	is_active: claimFlag,
	is_cancellation: claimFlag,
	is_return: claimFlag,
	item_code: claimText,
	item_name: claimText,
	line_copay: claimNumber,
	line_net_amount: claimNumber,
	line_number: claimText,
	line_total_amount: claimNumber,
	linked_invoice_line: claimText,
	map_request: claimText,
	map_request_description: claimText,
	mapped_slade_code: claimText,
	nhif_rebate_amount: claimNumber,
	patient_discount_amount: claimNumber,
	patient_net_price: claimNumber,
	pmf_line_status: claimText,
	quantity: claimNumber,
	scheme_code: claimText,
	scheme_name: claimText,
	sponsor_net_price: claimNumber,
	uhc_exceeded: claimFlag,
	unit: claimText,
	unit_price: claimNumber,
});

export type EmergencyProtocolLine = z.infer<typeof emergencyProtocolLineSchema>;

export const emergencyAuthErrorStatuses = [400, 401, 403, 500] as const;
export type EmergencyAuthErrorStatus =
	(typeof emergencyAuthErrorStatuses)[number];
export const emergencyAuthErrorDescriptions = {
	400: "Bad Request",
	401: "Unauthorized",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<EmergencyAuthErrorStatus, string>;

export const createEmergencyClaimErrorStatuses = [400, 403, 500] as const;
export type CreateEmergencyClaimErrorStatus =
	(typeof createEmergencyClaimErrorStatuses)[number];
export const createEmergencyClaimErrorDescriptions = {
	400: "Bad Request",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<CreateEmergencyClaimErrorStatus, string>;

export const removeEmergencyDoctorErrorSchema = looseClaimsErrorSchema;
export const addEmergencyDoctorErrorSchema = looseClaimsErrorSchema;
export const createEmergencyClaimErrorSchema = looseClaimsErrorSchema;
export const getEmergencyProtocolsErrorSchema = looseClaimsErrorSchema;
export const addEmergencyProtocolErrorSchema = looseClaimsErrorSchema;

export type RemoveEmergencyDoctorErrorResponse = z.infer<
	typeof removeEmergencyDoctorErrorSchema
>;
export type AddEmergencyDoctorErrorResponse = z.infer<
	typeof addEmergencyDoctorErrorSchema
>;
export type CreateEmergencyClaimErrorResponse = z.infer<
	typeof createEmergencyClaimErrorSchema
>;
export type GetEmergencyProtocolsErrorResponse = z.infer<
	typeof getEmergencyProtocolsErrorSchema
>;
export type AddEmergencyProtocolErrorResponse = z.infer<
	typeof addEmergencyProtocolErrorSchema
>;
