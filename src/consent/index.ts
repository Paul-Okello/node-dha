export { ConsentApi } from "./consent";
export * from "./authorizations";
export * from "./status-callbacks";
export * from "./send-otp";
export * from "./get-otp-contact";
export * from "./otp-whitelist";
export * from "./minor-biometrics";
export * from "./minor-biometrics-enrollment";
export type {
	ConsentRequestOptions,
	FacilityScopedConsentRequestOptions,
} from "./shared/types";
export type { ConsentErrorResponse } from "../schemas/consent/shared";
