import type { HttpClient } from "../../core/http-client";
import type {
	CreateAuthorizationResponse,
	GetAuthorizationsResponse,
	RejectAuthorizationResponse,
} from "../../schemas/consent/authorizations";
import { createAuthorization, type CreateAuthorizationParams } from "./create";
import { rejectAuthorization, type RejectAuthorizationParams } from "./reject";
import { getAuthorizations, type GetAuthorizationsParams } from "./retrieve";

/**
 * Typed client for the DHA Consent Authorizations API.
 *
 * Groups the three authorization operations: creating an authorization (OTP or
 * biometrics), retrieving existing authorizations, and rejecting a pending
 * biometrics authorization.
 *
 * Instances are normally created through `DhaClient` and accessed as
 * `client.consent.authorizations`.
 */
export class Authorizations {
	constructor(private readonly http: HttpClient) {}

	/**
	 * Creates a new authorization via OTP, biometrics, or minors biometrics.
	 *
	 * Calls `POST /api/v1/claims/authorize`.
	 */
	async createAuthorization(
		params: CreateAuthorizationParams,
	): Promise<CreateAuthorizationResponse> {
		return createAuthorization(this.http, params);
	}

	/**
	 * Retrieves existing authorizations by consent token, patient ID, or GUID.
	 *
	 * Calls `GET /api/v1/claims/authorizations`.
	 */
	async getAuthorizations(
		params: GetAuthorizationsParams,
	): Promise<GetAuthorizationsResponse> {
		return getAuthorizations(this.http, params);
	}

	/**
	 * Rejects a pending biometrics authorization.
	 *
	 * Calls `POST /api/v1/claims/authorizations/{consent_token}/reject`.
	 */
	async rejectAuthorization(
		params: RejectAuthorizationParams,
	): Promise<RejectAuthorizationResponse> {
		return rejectAuthorization(this.http, params);
	}
}
