export { Consent } from "./consent";

export {
	requestConsent,
	type ConsentRequestBase,
	type EmergencyConsentRequest,
	type IncapacitatedConsentRequest,
	type RepresentedConsentRequest,
	type RequestConsentParams,
	type StandardConsentRequest,
} from "./request";
export {
	verifyConsent,
	type OtpVerification,
	type RefusalVerification,
	type VerifyConsentBase,
	type VerifyConsentParams,
} from "./verify";
export { getConsentStatus, type GetConsentStatusParams } from "./status";
export { resendConsentOtp, type ResendConsentOtpParams } from "./otp";
export {
	closeVisit,
	listOpenVisits,
	refreshVisitConsent,
	type CloseVisitBase,
	type CloseVisitParams,
	type IncapableClosure,
	type ListOpenVisitsParams,
	type NormalClosure,
	type RefreshVisitConsentParams,
} from "./visits";
