import type { HttpClient } from "../core/http-client";
import { Consent } from "./consent/consent";
import { Records } from "./records/records";

/**
 * Namespace for the Afya Connect Shared Health Record (SHR) APIs.
 *
 * The namespace mirrors the SHR documentation, which has two groups: the consent
 * lifecycle and the records API. Each group is exposed as its own client, and both
 * share the same HTTP client and error handling.
 */
export class SharedHealthRecord {
	/**
	 * Client for the seven operations in the SHR Consent section: requesting consent,
	 * verifying it, polling its status, resending the OTP, refreshing and closing a
	 * visit, and listing open visits.
	 */
	readonly consent: Consent;

	/**
	 * Client for the six operations in the SHR Records section: submitting bundles,
	 * reading patient records, querying observations and referrals, and looking up
	 * security labels.
	 */
	readonly records: Records;

	constructor(http: HttpClient) {
		this.consent = new Consent(http);
		this.records = new Records(http);
	}
}
