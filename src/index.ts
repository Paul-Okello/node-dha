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
	Eclaims,
	EclaimsEmergency,
	EPrescriptions,
	Eligibility,
	Interventions,
	Preauths,
	addClaimAttachment,
	addClaimDiagnosis,
	addClaimIntervention,
	addClaimLine,
	addEmergencyDoctor,
	addEmergencyProtocol,
	cancelPreauth,
	checkPatientShaEligibility,
	claimCancelReasonTypes,
	claimDischargeStatuses,
	claimServiceTypes,
	closeVirtualClaim,
	createDispense,
	createEmergencyClaim,
	createPreauth,
	createPrescription,
	createVirtualClaim,
	dischargePatient,
	editClaimLine,
	emergencyBroughtByValues,
	emergencyDoctorIdTypes,
	emergencyModesOfArrival,
	emergencyRegulationBodies,
	evaluatePomsfRates,
	getEmergencyProtocols,
	getFacilityBedOccupancy,
	getPatientBenefitInterventions,
	getPatientBenefitsCoverage,
	getPatientPomsfBalances,
	getPatientSubBenefitsCoverage,
	getPatientUtilizationBalances,
	getPreauth,
	inpatientDischargeReasons,
	outpatientDischargeReasons,
	patientIdentificationTypes,
	prescriptionPrescriberIdTypes,
	prescriptionRegulationBodies,
	previewPayerClaim,
	previewPrescription,
	previewProviderClaim,
	removeClaimAttachment,
	removeClaimDiagnosis,
	removeClaimLine,
	removeEmergencyDoctor,
	removePreauthDiagnosis,
	removePreauthDoctor,
	removePrescriptionDoctor,
	resolvePomsfTariffs,
	restoreClaimIntervention,
	resubmitClaimLine,
	retireClaimIntervention,
	setEffectiveCoverage,
	submitVirtualClaim,
	switchClaimIntervention,
} from "./claims-and-preAuths";

export type * from "./claims-and-preAuths";

export * as eligibilitySchemas from "./schemas/claims-and-preAuths/eligibility";

export * as billingSchemas from "./schemas/claims-and-preAuths/billing";

export * as ePrescriptionsSchemas from "./schemas/claims-and-preAuths/ePrescriptions";

export * as interventionsSchemas from "./schemas/claims-and-preAuths/interventions";

export * as preauthsSchemas from "./schemas/claims-and-preAuths/preauths";

export * as eclaimsEmergencySchemas from "./schemas/claims-and-preAuths/eclaims-emergency";

export * as eclaimsSchemas from "./schemas/claims-and-preAuths/eclaims";

export {
	Authorizations,
	ConsentApi,
	GetOtpContact,
	MinorBiometrics,
	MinorBiometricsEnrollment,
	OtpWhitelist,
	SendOtp,
	StatusCallbacks,
	authorizationServiceTypes,
	callbackEntityTypes,
	callbackEnvironments,
	callbackOperationActions,
	callbackOperationMethods,
	createAuthorization,
	createOtpWhitelist,
	createTenant,
	deleteCallbackEndpoint,
	deleteCallbackOperation,
	enrollMinorFingerprint,
	getAuthorizations,
	getCallbackOperation,
	getMinorEnrollmentStatus,
	getMinorFingerprintMatch,
	getOtpWhitelists,
	getPatientContacts,
	listCallbackEndpoints,
	listCallbackOperations,
	minorBiometricsMatchStatuses,
	otpWhitelistReasonTypes,
	registerCallbackEndpoint,
	registerCallbackOperation,
	rejectAuthorization,
	requestMinorFingerprintMatch,
	sendDischargeOtp,
	sendVisitOtp,
	updateCallbackEndpoint,
	updateCallbackOperation,
	verifyMinorFingerprint,
} from "./consent";

export type * from "./consent";

export * as consentSchemas from "./schemas/consent";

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
	DEFAULT_TERMINOLOGY_BASE_URL,
	getDosageForms,
	getGenericConcepts,
	getProductCatalog,
	getProductPackages,
	getProducts,
	getRoutesOfAdministration,
	getUnitsOfMeasure,
	kemlStatuses,
	ProductCatalogue,
	TerminologyService,
} from "./terminology-service";

export type * from "./terminology-service";

export * as terminologyServiceSchemas from "./schemas/terminology-service";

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
