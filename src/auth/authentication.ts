import type { DhaConfig } from "../config";
import type { HttpClient } from "../core/http-client";
import { getAccessToken, type TokenCredentials } from "./token";
import type { AccessTokenResponse } from "../schemas/auth/token";

export class Authentication {
	private readonly credentials: TokenCredentials;

	constructor(
		private readonly http: HttpClient,
		config: DhaConfig,
	) {
		this.credentials = {
			clientId: config.clientId,
			clientSecret: config.clientSecret,
		};
	}

	/**
	 * Obtains an access token from DHA.
	 */
	async authenticate(): Promise<AccessTokenResponse> {
		return getAccessToken(this.http, this.credentials);
	}
}
