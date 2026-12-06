import type { HttpClient } from "../core/http-client";
import { Authorizations } from "./authorizations/authorizations";
import { GetOtpContact } from "./get-otp-contact/get-otp-contact";
import { MinorBiometrics } from "./minor-biometrics/minor-biometrics";
import { MinorBiometricsEnrollment } from "./minor-biometrics-enrollment/minor-biometrics-enrollment";
import { OtpWhitelist } from "./otp-whitelist/otp-whitelist";
import { SendOtp } from "./send-otp/send-otp";
import { StatusCallbacks } from "./status-callbacks/status-callbacks";

/**
 * Namespace for DHA Consent APIs.
 *
 * Mirrors the Afya Connect Consent section (`authorizations`,
 * `status-callbacks`, `send-otp`, `get-otp-contact`, `otp-whitelist`,
 * `minor-biometrics`, and `minor-biometrics-enrollment`). Instances are
 * created through `DhaClient` and accessed as `client.consent`.
 */
export class ConsentApi {
	/**
	 * Client for the three operations in the Consent Authorizations API.
	 */
	readonly authorizations: Authorizations;

	/**
	 * Client for the ten operations in the Status Callbacks API.
	 */
	readonly statusCallbacks: StatusCallbacks;

	/**
	 * Client for sending visit and discharge OTPs.
	 */
	readonly sendOtp: SendOtp;

	/**
	 * Client for retrieving registered beneficiary OTP contacts.
	 */
	readonly getOtpContact: GetOtpContact;

	/**
	 * Client for creating and querying OTP whitelist requests.
	 */
	readonly otpWhitelist: OtpWhitelist;

	/**
	 * Client for dispatching and reading minor fingerprint matches.
	 */
	readonly minorBiometrics: MinorBiometrics;

	/**
	 * Client for enrolling, verifying, and checking minor fingerprint enrollment status.
	 */
	readonly minorBiometricsEnrollment: MinorBiometricsEnrollment;

	constructor(http: HttpClient) {
		this.authorizations = new Authorizations(http);
		this.statusCallbacks = new StatusCallbacks(http);
		this.sendOtp = new SendOtp(http);
		this.getOtpContact = new GetOtpContact(http);
		this.otpWhitelist = new OtpWhitelist(http);
		this.minorBiometrics = new MinorBiometrics(http);
		this.minorBiometricsEnrollment = new MinorBiometricsEnrollment(http);
	}
}
