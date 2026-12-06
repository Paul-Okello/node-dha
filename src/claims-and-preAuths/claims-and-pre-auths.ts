import type { HttpClient } from "../core/http-client";
import { Billing } from "./billing/billing";
import { Eclaims } from "./eclaims/eclaims";
import { EclaimsEmergency } from "./eclaims-emergency/eclaims-emergency";
import { EPrescriptions } from "./ePrescriptions/e-prescriptions";
import { Eligibility } from "./eligibility/eligibility";
import { Interventions } from "./interventions/interventions";
import { Preauths } from "./preauths/preauths";

/**
 * Namespace for Afya Connect eClaims and pre-authorization APIs.
 *
 * Mirrors the Afya Connect documentation structure: Eligibility, Billing,
 * general eClaims (visit start and claim dispatch), Interventions, Preauths,
 * Emergency, and ePrescriptions.
 */
export class ClaimsAndPreAuths {
	readonly eligibility: Eligibility;
	readonly billing: Billing;
	readonly eclaims: Eclaims;
	readonly interventions: Interventions;
	readonly preauths: Preauths;
	readonly emergency: EclaimsEmergency;
	readonly ePrescriptions: EPrescriptions;

	constructor(http: HttpClient) {
		this.eligibility = new Eligibility(http);
		this.billing = new Billing(http);
		this.eclaims = new Eclaims(http);
		this.interventions = new Interventions(http);
		this.preauths = new Preauths(http);
		this.emergency = new EclaimsEmergency(http);
		this.ePrescriptions = new EPrescriptions(http);
	}
}
