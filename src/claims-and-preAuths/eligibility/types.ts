import type {
	ClaimsRequestOptions,
	FacilityScopedClaimsRequestOptions,
} from "../shared/types";

export type { FacilityContext } from "../shared/types";

/**
 * Request controls shared by every Eligibility API operation.
 *
 * These options intentionally do not include query or path parameters. Each
 * endpoint extends this type with its own documented inputs.
 */
export type EligibilityRequestOptions = ClaimsRequestOptions;

/**
 * Request controls for Eligibility operations whose reference documentation
 * lists facility context headers.
 *
 * Facility context is serialized to `X-Facility-Id` and `X-Facility-Id-Type`.
 */
export type FacilityScopedEligibilityRequestOptions =
	FacilityScopedClaimsRequestOptions;
