import type { HttpClient } from "../core/http-client";
import { ProductCatalogue } from "./product-catalogue";

/**
 * Typed client for the Afya Connect terminology service.
 *
 * The terminology service is hosted on a different base URL from the main DHA
 * API (`config.terminologyBaseUrl`, or the documented default when unset).
 * Requests on this client are made with a terminology-scoped `HttpClient`
 * constructed by `DhaClient`.
 *
 * Accessed as `client.terminologyService`.
 */
export class TerminologyService {
	readonly productCatalogue: ProductCatalogue;

	constructor(http: HttpClient) {
		this.productCatalogue = new ProductCatalogue(http);
	}
}
