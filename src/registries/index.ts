export {
	ClientRegistry,
	clientRegistryIdentificationTypes,
	type ClientRegistryIdentificationType,
	type GetPatientRecordParams,
} from "./client-registry";
export {
	FacilityRegistry,
	facilityIdentifierTypes,
	type FacilityIdentifierType,
	type FacilitySearchParams,
} from "./facility-registry";
export {
	HealthWorkerRegistry,
	practitionerIdentificationTypes,
	practitionerRegulators,
	type GetPractitionerRecordParams,
	type PractitionerIdentificationType,
	type PractitionerRegulator,
} from "./health-worker-registry";
export { Registries } from "./registries";
export type { RegistryOutcome, RegistryRequestOptions } from "./shared";
