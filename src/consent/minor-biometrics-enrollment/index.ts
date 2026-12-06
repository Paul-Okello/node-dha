export {
	MinorBiometricsEnrollment,
	enrollMinorFingerprint,
	getMinorEnrollmentStatus,
	verifyMinorFingerprint,
	type EnrollMinorFingerprintParams,
	type GetMinorEnrollmentStatusParams,
	type MinorFingerprintCaptureParams,
	type VerifyMinorFingerprintParams,
} from "./minor-biometrics-enrollment";
export type {
	BiometricsDispatchResponse,
	EnrollMinorFingerprintErrorResponse,
	EnrollMinorFingerprintErrorStatus,
	EnrollMinorFingerprintResponse,
	GetMinorEnrollmentStatusErrorResponse,
	GetMinorEnrollmentStatusErrorStatus,
	MinorEnrollmentStatusResponse,
	VerifyMinorFingerprintErrorResponse,
	VerifyMinorFingerprintErrorStatus,
	VerifyMinorFingerprintResponse,
} from "../../schemas/consent/minor-biometrics-enrollment";
