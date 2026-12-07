import { Authentication } from "./auth/authentication";
import { ClaimsAndPreAuths } from "./claims-and-preAuths/claims-and-pre-auths";
import type { DhaConfig } from "./config";
import { defineConfig } from "./config";
import { ConsentApi } from "./consent/consent";
import { HttpClient } from "./core/http-client";
import { Registries } from "./registries";
import { SharedHealthRecord } from "./shr/shared-health-record";
import { DEFAULT_TERMINOLOGY_BASE_URL } from "./terminology-service/shared";
import { TerminologyService } from "./terminology-service/terminology-service";

export class DhaClient {
	readonly http: HttpClient;
	readonly auth: Authentication;
	readonly claimsAndPreAuths: ClaimsAndPreAuths;
	readonly consent: ConsentApi;
	readonly shr: SharedHealthRecord;
	readonly registries: Registries;
	readonly terminologyService: TerminologyService;

	constructor(input: DhaConfig) {
		const config = defineConfig(input);

		this.http = new HttpClient(config);

		const terminologyHttp = new HttpClient({
			...config,
			baseUrl: config.terminologyBaseUrl ?? DEFAULT_TERMINOLOGY_BASE_URL,
		});

		this.auth = new Authentication(this.http, config);
		this.claimsAndPreAuths = new ClaimsAndPreAuths(this.http);
		this.consent = new ConsentApi(this.http);
		this.shr = new SharedHealthRecord(this.http);
		this.registries = new Registries(this.http);
		this.terminologyService = new TerminologyService(terminologyHttp);
	}
}
