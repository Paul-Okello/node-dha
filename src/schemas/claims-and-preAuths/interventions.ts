import type { z } from "zod";
import {
	claimInterventionRecordSchema,
	claimOperationAckSchema,
	looseClaimsErrorSchema,
	type ClaimInterventionRecord,
	type ClaimOperationAckResponse,
} from "./shared/claim";

export const addClaimInterventionResponseSchema = claimInterventionRecordSchema;
export type AddClaimInterventionResponse = ClaimInterventionRecord;

export const addClaimInterventionErrorStatuses = [400, 403, 500] as const;
export type AddClaimInterventionErrorStatus =
	(typeof addClaimInterventionErrorStatuses)[number];
export const addClaimInterventionErrorDescriptions = {
	400: "Bad Request",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<AddClaimInterventionErrorStatus, string>;
export const addClaimInterventionErrorSchema = looseClaimsErrorSchema;
export type AddClaimInterventionErrorResponse = z.infer<
	typeof addClaimInterventionErrorSchema
>;

export const restoreClaimInterventionResponseSchema = claimOperationAckSchema;
export type RestoreClaimInterventionResponse = ClaimOperationAckResponse;

export const restoreClaimInterventionErrorStatuses = [400, 403, 500] as const;
export type RestoreClaimInterventionErrorStatus =
	(typeof restoreClaimInterventionErrorStatuses)[number];
export const restoreClaimInterventionErrorDescriptions = {
	400: "Bad Request",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<RestoreClaimInterventionErrorStatus, string>;
export const restoreClaimInterventionErrorSchema = looseClaimsErrorSchema;
export type RestoreClaimInterventionErrorResponse = z.infer<
	typeof restoreClaimInterventionErrorSchema
>;

export const retireClaimInterventionResponseSchema = claimOperationAckSchema;
export type RetireClaimInterventionResponse = ClaimOperationAckResponse;

export const retireClaimInterventionErrorStatuses = [400, 403, 500] as const;
export type RetireClaimInterventionErrorStatus =
	(typeof retireClaimInterventionErrorStatuses)[number];
export const retireClaimInterventionErrorDescriptions = {
	400: "Bad Request",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<RetireClaimInterventionErrorStatus, string>;
export const retireClaimInterventionErrorSchema = looseClaimsErrorSchema;
export type RetireClaimInterventionErrorResponse = z.infer<
	typeof retireClaimInterventionErrorSchema
>;

export const switchClaimInterventionResponseSchema = claimOperationAckSchema;
export type SwitchClaimInterventionResponse = ClaimOperationAckResponse;

export const switchClaimInterventionErrorStatuses = [
	400, 401, 403, 500,
] as const;
export type SwitchClaimInterventionErrorStatus =
	(typeof switchClaimInterventionErrorStatuses)[number];
export const switchClaimInterventionErrorDescriptions = {
	400: "Bad Request",
	401: "Unauthorized",
	403: "Forbidden",
	500: "Internal Server Error",
} as const satisfies Record<SwitchClaimInterventionErrorStatus, string>;
export const switchClaimInterventionErrorSchema = looseClaimsErrorSchema;
export type SwitchClaimInterventionErrorResponse = z.infer<
	typeof switchClaimInterventionErrorSchema
>;
