import { DhaClient } from "./client";
import type { DhaConfig } from "./config";

export function createDhaClient(config: DhaConfig): DhaClient {
	return new DhaClient(config);
}

export { DhaClient } from "./client";

export { HttpClient } from "./core/http-client";

export {
	DhaApiError,
	DhaNetworkError,
	DhaResponseValidationError,
} from "./core/errors";

export {
	Authentication,
	getAccessToken,
} from "./auth";

export {
	Billing,
	ClaimsAndPreAuths,
	Eligibility,
	addClaimAttachment,
	addClaimDiagnosis,
	addClaimLine,
	checkPatientShaEligibility,
	editClaimLine,
	evaluatePomsfRates,
	getFacilityBedOccupancy,
	getPatientBenefitInterventions,
	getPatientBenefitsCoverage,
	getPatientPomsfBalances,
	getPatientSubBenefitsCoverage,
	getPatientUtilizationBalances,
	patientIdentificationTypes,
	previewPayerClaim,
	previewProviderClaim,
	removeClaimAttachment,
	removeClaimDiagnosis,
	removeClaimLine,
	resolvePomsfTariffs,
	resubmitClaimLine,
	setEffectiveCoverage,
} from "./claims-and-preAuths";

export type * from "./claims-and-preAuths";

export * as eligibilitySchemas from "./schemas/claims-and-preAuths/eligibility";

export * as billingSchemas from "./schemas/claims-and-preAuths/billing";

export {
	Consent,
	Records,
	SharedHealthRecord,
	closeVisit,
	getConsentStatus,
	getPatientRecords,
	getResourceLabels,
	getSecurityLabels,
	listOpenVisits,
	queryObservations,
	queryServiceRequests,
	refreshVisitConsent,
	requestConsent,
	resendConsentOtp,
	submitBundle,
	verifyConsent,
} from "./shr";

export type * from "./shr";

export * as shrSchemas from "./schemas/shr";

export {
	ClientRegistry,
	FacilityRegistry,
	HealthWorkerRegistry,
	Registries,
	clientRegistryIdentificationTypes,
	facilityIdentifierTypes,
	practitionerIdentificationTypes,
	practitionerRegulators,
} from "./registries";

export type * from "./registries";

export * as registriesSchemas from "./schemas/registries";

export {
	accessTokenSchema,
	tokenErrorSchema,
} from "./schemas/auth/token";

export { defineConfig } from "./config";

export type { DhaConfig } from "./config";

export type {
	RequestOptions,
	RequestBody,
	HttpMethod,
	AuthenticationMode,
} from "./core/types";

export type {
	AccessTokenResponse,
	TokenCredentials,
	TokenErrorResponse,
} from "./auth";
