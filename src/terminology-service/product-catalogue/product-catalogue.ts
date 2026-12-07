import type { HttpClient } from "../../core/http-client";
import { createQueryString } from "../../core/query-string";
import {
	dosageFormsResponseSchema,
	genericConceptsResponseSchema,
	productCatalogResponseSchema,
	productPackagesResponseSchema,
	productsResponseSchema,
	routesOfAdministrationResponseSchema,
	unitsOfMeasureResponseSchema,
	type DosageFormsResponse,
	type GenericConceptsResponse,
	type ProductCatalogResponse,
	type ProductPackagesResponse,
	type ProductsResponse,
	type RoutesOfAdministrationResponse,
	type UnitsOfMeasureResponse,
} from "../../schemas/terminology-service/product-catalogue";
import { terminologyServiceErrorSchema } from "../../schemas/terminology-service/shared";
import type { TerminologyRequestOptions } from "../shared";

/**
 * KEML (Kenya Essential Medicines List) status values documented for the
 * `keml_status` product filter.
 */
export const kemlStatuses = ["Yes", "No"] as const;

export type KemlStatus = (typeof kemlStatuses)[number];

/**
 * Parameters shared by the paginated product-catalogue lookups.
 *
 * `page` and `limit` are documented as numbers and are serialized to the query
 * string. Pagination only applies when both are sent.
 */
interface ProductCataloguePageParams {
	page?: number;
	limit?: number;
}

/**
 * Parameters for `GET /generic-concept`.
 */
export interface GetGenericConceptsParams
	extends TerminologyRequestOptions,
		ProductCataloguePageParams {
	/**
	 * Free-text filter matching component, route, form, ATC code, display name
	 * and synonyms.
	 */
	search?: string;
	genericConceptId?: string;
	genericConceptCode?: string;
	activeComponentId?: string;
	activeComponentCode?: string;
	formId?: string;
	formCode?: string;
	routeId?: string;
	routeCode?: string;
	atcCode?: string;
}

/**
 * Fetches non-branded medicine concepts: active component, strength, form and
 * route, with the ATC code and known synonyms.
 *
 * This function calls `GET /api/v1/terminology-service/generic-concept` on the
 * terminology-service base URL. Pagination applies when both `page` and
 * `limit` are sent.
 *
 * The response uses the shared envelope `{ IsSuccess, Message, Errors, Data }`
 * where `Data.gc` is the array of {@link GenericConcept} records and
 * `Data.count` is the total.
 *
 * Documented statuses: `200` and `401` (invalid or missing bearer token).
 *
 * @param http - Terminology-scoped HTTP client.
 * @param params - Bearer token plus optional search, filter and pagination
 * parameters.
 */
export async function getGenericConcepts(
	http: HttpClient,
	params: GetGenericConceptsParams,
): Promise<GenericConceptsResponse> {
	const queryString = createQueryString([
		["page", params.page?.toString()],
		["limit", params.limit?.toString()],
		["search", params.search],
		["generic_concept_id", params.genericConceptId],
		["generic_concept_code", params.genericConceptCode],
		["active_component_id", params.activeComponentId],
		["active_component_code", params.activeComponentCode],
		["form_id", params.formId],
		["form_code", params.formCode],
		["route_id", params.routeId],
		["route_code", params.routeCode],
		["atc_code", params.atcCode],
	]);

	return http.request(
		`/api/v1/terminology-service/generic-concept${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		genericConceptsResponseSchema,
		terminologyServiceErrorSchema,
	);
}

/**
 * Parameters for `GET /product`.
 */
export interface GetProductsParams
	extends TerminologyRequestOptions,
		ProductCataloguePageParams {
	/**
	 * Free-text filter matching brand name, generic name, route, form and PPB
	 * registration code.
	 */
	search?: string;
	etcdProductId?: string;
	genericConceptId?: string;
	genericConceptCode?: string;
	formId?: string;
	formCode?: string;
	routeId?: string;
	routeCode?: string;
	ppbRegistrationCode?: string;
	/**
	 * Serialized as `level_of_use`. The documentation does not list allowed
	 * values.
	 */
	levelOfUse?: string;
	/**
	 * Serialized as `keml_status`. Documented values: `"Yes"`, `"No"`.
	 */
	kemlStatus?: KemlStatus;
}

/**
 * Fetches branded products (ETCD products) with their generic concept, PPB
 * registration code, strength, form, route, active component, level of use and
 * KEML status.
 *
 * This function calls `GET /api/v1/terminology-service/product`. Pagination
 * applies when both `page` and `limit` are sent.
 *
 * The response uses the shared envelope; `Data.products` is the array of
 * {@link Product} records. No 200 body was published for this endpoint, so the
 * schema is provisional and loose.
 */
export async function getProducts(
	http: HttpClient,
	params: GetProductsParams,
): Promise<ProductsResponse> {
	const queryString = createQueryString([
		["page", params.page?.toString()],
		["limit", params.limit?.toString()],
		["search", params.search],
		["etcd_product_id", params.etcdProductId],
		["generic_concept_id", params.genericConceptId],
		["generic_concept_code", params.genericConceptCode],
		["form_id", params.formId],
		["form_code", params.formCode],
		["route_id", params.routeId],
		["route_code", params.routeCode],
		["ppb_registration_code", params.ppbRegistrationCode],
		["level_of_use", params.levelOfUse],
		["keml_status", params.kemlStatus],
	]);

	return http.request(
		`/api/v1/terminology-service/product${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		productsResponseSchema,
		terminologyServiceErrorSchema,
	);
}

/**
 * Parameters for `GET /catalog`.
 *
 * `page` is marked required by the documentation (though its description says
 * optional) so the SDK requires it.
 */
export interface GetProductCatalogParams extends TerminologyRequestOptions {
	page: number;
	limit?: number;
	/**
	 * Barcode (such as a GTIN) to resolve a single package-level entry.
	 */
	scanCode?: string;
}

/**
 * Fetches package-level catalogue entries combining the package with its
 * product, generic concept, strength, form, route, ATC code, regulatory
 * attributes and active ingredients.
 *
 * This function calls `GET /api/v1/terminology-service/catalog`. Use
 * `scanCode` to resolve a barcode.
 *
 * The response uses the shared envelope; `Data.catalog` is the array of
 * {@link CatalogEntry} records. No 200 body was published for this endpoint,
 * so the schema is provisional and loose.
 */
export async function getProductCatalog(
	http: HttpClient,
	params: GetProductCatalogParams,
): Promise<ProductCatalogResponse> {
	const queryString = createQueryString([
		["page", params.page.toString()],
		["limit", params.limit?.toString()],
		["scan_code", params.scanCode],
	]);

	return http.request(
		`/api/v1/terminology-service/catalog${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		productCatalogResponseSchema,
		terminologyServiceErrorSchema,
	);
}

/**
 * Parameters for `GET /package`.
 */
export interface GetProductPackagesParams
	extends TerminologyRequestOptions,
		ProductCataloguePageParams {
	/**
	 * Free-text filter matching `package_name` and `admin_unit_description`.
	 */
	search?: string;
	etcdProductId?: string;
	packageCode?: string;
	/**
	 * Barcode lookup, such as a printed GTIN.
	 */
	scanCode?: string;
	adminUnitId?: string;
}

/**
 * Fetches the packs a product is supplied in, including administration unit,
 * maximum recommended price and printed scan codes such as GTIN.
 *
 * This function calls `GET /api/v1/terminology-service/package`. Pagination
 * applies when both `page` and `limit` are sent.
 *
 * The response uses the shared envelope; `Data.packages` is the array of
 * {@link ProductPackage} records. No 200 body was published for this endpoint,
 * so the schema is provisional and loose.
 */
export async function getProductPackages(
	http: HttpClient,
	params: GetProductPackagesParams,
): Promise<ProductPackagesResponse> {
	const queryString = createQueryString([
		["page", params.page?.toString()],
		["limit", params.limit?.toString()],
		["search", params.search],
		["etcd_product_id", params.etcdProductId],
		["package_code", params.packageCode],
		["scan_code", params.scanCode],
		["admin_unit_id", params.adminUnitId],
	]);

	return http.request(
		`/api/v1/terminology-service/package${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		productPackagesResponseSchema,
		terminologyServiceErrorSchema,
	);
}

/**
 * Parameters for `GET /unit`.
 */
export interface GetUnitsOfMeasureParams extends TerminologyRequestOptions {
	/**
	 * Free-text filter matching the unit description.
	 */
	search?: string;
	unitCode?: string;
	ucumCode?: string;
}

/**
 * Fetches units of measure with unit code, description, denominator unit and
 * UCUM code.
 *
 * This function calls `GET /api/v1/terminology-service/unit`. No pagination is
 * documented.
 *
 * The response uses the shared envelope; `Data.units` is the array of
 * {@link UnitOfMeasure} records. No 200 body was published for this endpoint,
 * so the schema is provisional and loose.
 */
export async function getUnitsOfMeasure(
	http: HttpClient,
	params: GetUnitsOfMeasureParams,
): Promise<UnitsOfMeasureResponse> {
	const queryString = createQueryString([
		["search", params.search],
		["unit_code", params.unitCode],
		["ucum_code", params.ucumCode],
	]);

	return http.request(
		`/api/v1/terminology-service/unit${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		unitsOfMeasureResponseSchema,
		terminologyServiceErrorSchema,
	);
}

/**
 * Parameters for `GET /form`.
 */
export interface GetDosageFormsParams extends TerminologyRequestOptions {
	/**
	 * Free-text filter matching the form description.
	 */
	search?: string;
	formCode?: string;
}

/**
 * Fetches pharmaceutical dosage forms (tablet, aerosol, and so on) with form
 * ID and code.
 *
 * This function calls `GET /api/v1/terminology-service/form`. No pagination is
 * documented.
 *
 * The response uses the shared envelope; `Data.forms` is the array of
 * {@link DosageForm} records. No 200 body was published for this endpoint, so
 * the schema is provisional and loose.
 */
export async function getDosageForms(
	http: HttpClient,
	params: GetDosageFormsParams,
): Promise<DosageFormsResponse> {
	const queryString = createQueryString([
		["search", params.search],
		["form_code", params.formCode],
	]);

	return http.request(
		`/api/v1/terminology-service/form${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		dosageFormsResponseSchema,
		terminologyServiceErrorSchema,
	);
}

/**
 * Parameters for `GET /route`.
 */
export interface GetRoutesOfAdministrationParams
	extends TerminologyRequestOptions {
	/**
	 * Free-text filter matching the route description.
	 */
	search?: string;
	routeCode?: string;
}

/**
 * Fetches routes of administration (oral, buccal, dental, and so on) with
 * route ID and code.
 *
 * This function calls `GET /api/v1/terminology-service/route`. No pagination
 * is documented.
 *
 * The response uses the shared envelope; `Data.routes` is the array of
 * {@link RouteOfAdministration} records. No 200 body was published for this
 * endpoint, so the schema is provisional and loose.
 */
export async function getRoutesOfAdministration(
	http: HttpClient,
	params: GetRoutesOfAdministrationParams,
): Promise<RoutesOfAdministrationResponse> {
	const queryString = createQueryString([
		["search", params.search],
		["route_code", params.routeCode],
	]);

	return http.request(
		`/api/v1/terminology-service/route${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: params.headers,
			signal: params.signal,
		},
		routesOfAdministrationResponseSchema,
		terminologyServiceErrorSchema,
	);
}

/**
 * Typed client for the Afya Connect terminology-service Product Catalogue API.
 *
 * Groups the seven documented GET lookups: generic concepts, products, the
 * package-level catalogue, product packages, units of measure, dosage forms,
 * and routes of administration. Instances are created through `DhaClient` and
 * accessed as `client.terminologyService.productCatalogue`; they use the
 * terminology-scoped HTTP client whose base URL comes from
 * `config.terminologyBaseUrl` (or the documented default).
 */
export class ProductCatalogue {
	constructor(private readonly http: HttpClient) {}

	/** Calls `GET /generic-concept`. */
	getGenericConcepts(
		params: GetGenericConceptsParams,
	): Promise<GenericConceptsResponse> {
		return getGenericConcepts(this.http, params);
	}

	/** Calls `GET /product`. */
	getProducts(params: GetProductsParams): Promise<ProductsResponse> {
		return getProducts(this.http, params);
	}

	/** Calls `GET /catalog`. */
	getProductCatalog(
		params: GetProductCatalogParams,
	): Promise<ProductCatalogResponse> {
		return getProductCatalog(this.http, params);
	}

	/** Calls `GET /package`. */
	getProductPackages(
		params: GetProductPackagesParams,
	): Promise<ProductPackagesResponse> {
		return getProductPackages(this.http, params);
	}

	/** Calls `GET /unit`. */
	getUnitsOfMeasure(
		params: GetUnitsOfMeasureParams,
	): Promise<UnitsOfMeasureResponse> {
		return getUnitsOfMeasure(this.http, params);
	}

	/** Calls `GET /form`. */
	getDosageForms(params: GetDosageFormsParams): Promise<DosageFormsResponse> {
		return getDosageForms(this.http, params);
	}

	/** Calls `GET /route`. */
	getRoutesOfAdministration(
		params: GetRoutesOfAdministrationParams,
	): Promise<RoutesOfAdministrationResponse> {
		return getRoutesOfAdministration(this.http, params);
	}
}
