import type { z } from "zod";
import {
	looseClaimsErrorSchema,
	virtualClaimSchema,
	type VirtualClaim,
} from "./shared/claim";

export const claimServiceTypes = [
	"CAPITATION",
	"OUTPATIENT",
	"INPATIENT",
	"EMERGENCY",
] as const;

export type ClaimServiceType = (typeof claimServiceTypes)[number];

/**
 * Visible `cancel_reason_type` enum values on `POST /api/v1/claims/close`.
 *
 * The portal notes 9 additional hidden values, so inputs also accept arbitrary strings.
 */
export const claimCancelReasonTypes = [
	"WRONG_PATIENT",
	"NO_SERVICE_GIVEN",
	"WRONG_BENEFIT",
	"EXPIRED_VISIT",
	"EXHAUSTED_BENEFIT",
] as const;

export type ClaimCancelReasonType = (typeof claimCancelReasonTypes)[number];

export const inpatientDischargeReasons = [
	"RECOVERED",
	"REFERRED",
	"DECEASED",
	"ABSCONDED",
	"OTHER",
] as const;

export type InpatientDischargeReason =
	(typeof inpatientDischargeReasons)[number];

export const outpatientDischargeReasons = [
	"RECOVERED",
	"REFERRED",
	"ABSCONDED",
	"OTHER",
] as const;

export type OutpatientDischargeReason =
	(typeof outpatientDischargeReasons)[number];

export const claimDischargeStatuses = ["FULL", "PARTIAL"] as const;

export type ClaimDischargeStatus = (typeof claimDischargeStatuses)[number];

export const createVirtualClaimResponseSchema = virtualClaimSchema;
export type CreateVirtualClaimResponse = VirtualClaim;

export const closeVirtualClaimResponseSchema = virtualClaimSchema;
export type CloseVirtualClaimResponse = VirtualClaim;

export const dischargePatientResponseSchema = virtualClaimSchema;
export type DischargePatientResponse = VirtualClaim;

export const submitVirtualClaimResponseSchema = virtualClaimSchema;
export type SubmitVirtualClaimResponse = VirtualClaim;

export const eclaimsBasicErrorStatuses = [400, 403, 500] as const;
export type EclaimsBasicErrorStatus =
	(typeof eclaimsBasicErrorStatuses)[number];
export const eclaimsBasicErrorDescriptions = {
	400: "Bad Request",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<EclaimsBasicErrorStatus, string>;

export const submitVirtualClaimErrorStatuses = [400, 401, 403, 500] as const;
export type SubmitVirtualClaimErrorStatus =
	(typeof submitVirtualClaimErrorStatuses)[number];
export const submitVirtualClaimErrorDescriptions = {
	400: "Bad Request",
	401: "Unauthorized",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<SubmitVirtualClaimErrorStatus, string>;

export const createVirtualClaimErrorSchema = looseClaimsErrorSchema;
export const closeVirtualClaimErrorSchema = looseClaimsErrorSchema;
export const dischargePatientErrorSchema = looseClaimsErrorSchema;
export const submitVirtualClaimErrorSchema = looseClaimsErrorSchema;

export type CreateVirtualClaimErrorResponse = z.infer<
	typeof createVirtualClaimErrorSchema
>;
export type CloseVirtualClaimErrorResponse = z.infer<
	typeof closeVirtualClaimErrorSchema
>;
export type DischargePatientErrorResponse = z.infer<
	typeof dischargePatientErrorSchema
>;
export type SubmitVirtualClaimErrorResponse = z.infer<
	typeof submitVirtualClaimErrorSchema
>;
