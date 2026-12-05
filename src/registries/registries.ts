import type { HttpClient } from "../core/http-client";
import { ClientRegistry } from "./client-registry";
import { FacilityRegistry } from "./facility-registry";
import { HealthWorkerRegistry } from "./health-worker-registry";

export class Registries {
	readonly clientRegistry: ClientRegistry;
	readonly healthWorkerRegistry: HealthWorkerRegistry;
	readonly facilityRegistry: FacilityRegistry;

	constructor(http: HttpClient) {
		this.clientRegistry = new ClientRegistry(http);
		this.healthWorkerRegistry = new HealthWorkerRegistry(http);
		this.facilityRegistry = new FacilityRegistry(http);
	}
}
