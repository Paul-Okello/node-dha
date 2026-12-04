import type { HttpClient } from "../core/http-client";
import { Billing } from "./billing/billing";
import { Eligibility } from "./eligibility/eligibility";

/**
 * Namespace for Afya Connect eClaims and pre-authorization APIs.
 *
 * The namespace mirrors the documentation structure. It exposes the Eligibility
 * and Billing API groups and provides a stable location for the remaining claims
 * and pre-authorization API groups as they are implemented.
 */
export class ClaimsAndPreAuths {
	/**
	 * Client for the seven operations in the eClaims Eligibility API section.
	 */
	readonly eligibility: Eligibility;

	/**
	 * Client for the thirteen operations in the eClaims Billing API section.
	 */
	readonly billing: Billing;

	constructor(http: HttpClient) {
		this.eligibility = new Eligibility(http);
		this.billing = new Billing(http);
	}
}
