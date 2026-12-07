import { z } from "zod";
import { integerLike, numericLike } from "../shared/numeric";
import { terminologyEnvelope } from "./shared";

const catalogueText = z.string().nullable().optional();
const catalogueInteger = integerLike.nullable().optional();
const catalogueNumber = numericLike.nullable().optional();

/**
 * A non-branded medicine concept from `GET /generic-concept`.
 *
 * Field names and types follow the published 200 sample: identifiers are
 * numbers, `strength_amount` arrives as a numeric string, and
 * `termination_date` is documented as a string placeholder rather than a date.
 */
export const genericConceptSchema = z.looseObject({
	generic_concept_id: catalogueInteger,
	generic_concept_code: catalogueText,
	component_description: catalogueText,
	strength_amount: catalogueNumber,
	strength_unit: catalogueText,
	denominator_strength_display: catalogueText,
	route_description: catalogueText,
	form_description: catalogueText,
	display_name: catalogueText,
	brand_strength_display: catalogueText,
	active_component_id: catalogueInteger,
	active_component_code: catalogueText,
	route_id: catalogueInteger,
	route_code: catalogueText,
	form_id: catalogueInteger,
	form_code: catalogueText,
	atc_code: catalogueText,
	synonyms: z.array(z.string()).nullable().optional(),
	creation_date: catalogueText,
	update_date: catalogueText,
	termination_date: catalogueText,
});

export const genericConceptsDataSchema = z.looseObject({
	gc: z.array(genericConceptSchema).nullable().optional(),
	count: catalogueInteger,
});

export const genericConceptsResponseSchema = terminologyEnvelope(
	genericConceptsDataSchema,
);

/**
 * A branded product from `GET /product`.
 *
 * The current documentation does not publish this endpoint's response body.
 * These fields come from the older referenced DHA document (`updation_date`
 * keeps that document's spelling); the object is loose so whatever the live
 * endpoint actually returns is preserved.
 */
export const productSchema = z.looseObject({
	product_id: catalogueInteger,
	etcd_product_id: catalogueInteger,
	generic_concept_id: catalogueInteger,
	generic_concept_code: catalogueText,
	brand_display_name: catalogueText,
	generic_display_name: catalogueText,
	brand_name: catalogueText,
	generic_name: catalogueText,
	strength_amount: catalogueNumber,
	strength_unit: catalogueText,
	route_id: catalogueInteger,
	route_code: catalogueText,
	route_description: catalogueText,
	form_id: catalogueInteger,
	form_code: catalogueText,
	form_description: catalogueText,
	active_component_id: catalogueInteger,
	active_component_code: catalogueText,
	atc_code: catalogueText,
	ppb_registration_code: catalogueText,
	etcd: catalogueText,
	knhts_concept_id: catalogueText,
	level_of_use: catalogueText,
	keml_status: catalogueText,
	updation_date: catalogueText,
});

export const productsDataSchema = z.looseObject({
	products: z.array(productSchema).nullable().optional(),
	count: catalogueInteger,
});

export const productsResponseSchema = terminologyEnvelope(productsDataSchema);

/**
 * A package-level catalogue entry from `GET /catalog`.
 *
 * Provisional: no 200 body was published for this endpoint. The fields below
 * combine the documented attributes (package, product, generic concept,
 * strength, form, route, ATC code, regulatory attributes and active
 * ingredients); unknown fields are preserved by the loose object.
 */
export const catalogEntrySchema = z.looseObject({
	catalog_id: catalogueInteger,
	package_id: catalogueInteger,
	package_code: catalogueText,
	package_name: catalogueText,
	scan_code: catalogueText,
	etcd_product_id: catalogueInteger,
	generic_concept_id: catalogueInteger,
	generic_concept_code: catalogueText,
	brand_display_name: catalogueText,
	generic_display_name: catalogueText,
	strength_amount: catalogueNumber,
	strength_unit: catalogueText,
	route_id: catalogueInteger,
	route_code: catalogueText,
	route_description: catalogueText,
	form_id: catalogueInteger,
	form_code: catalogueText,
	form_description: catalogueText,
	atc_code: catalogueText,
	ppb_registration_code: catalogueText,
	level_of_use: catalogueText,
	keml_status: catalogueText,
	active_ingredients: z.array(z.looseObject({})).nullable().optional(),
});

export const catalogDataSchema = z.looseObject({
	catalog: z.array(catalogEntrySchema).nullable().optional(),
	count: catalogueInteger,
});

export const productCatalogResponseSchema =
	terminologyEnvelope(catalogDataSchema);

/**
 * A product package from `GET /package`.
 *
 * Provisional: no 200 body was published. Field names are inferred from the
 * documented query parameters and the endpoint description (packs, prices and
 * scan codes such as GTIN).
 */
export const productPackageSchema = z.looseObject({
	package_id: catalogueInteger,
	package_code: catalogueText,
	package_name: catalogueText,
	etcd_product_id: catalogueInteger,
	admin_unit_id: catalogueInteger,
	admin_unit_code: catalogueText,
	admin_unit_description: catalogueText,
	scan_code: catalogueText,
	gtin: catalogueText,
	maximum_recommended_price: catalogueNumber,
});

export const productPackagesDataSchema = z.looseObject({
	packages: z.array(productPackageSchema).nullable().optional(),
	count: catalogueInteger,
});

export const productPackagesResponseSchema = terminologyEnvelope(
	productPackagesDataSchema,
);

/**
 * A unit of measure from `GET /unit`.
 *
 * Provisional: no 200 body was published. Field names follow the documented
 * attributes (unit code, description, denominator unit and UCUM code).
 */
export const unitOfMeasureSchema = z.looseObject({
	unit_id: catalogueInteger,
	unit_code: catalogueText,
	unit_description: catalogueText,
	denominator_unit: catalogueText,
	denominator_unit_code: catalogueText,
	denominator_unit_description: catalogueText,
	ucum_code: catalogueText,
});

export const unitsOfMeasureDataSchema = z.looseObject({
	units: z.array(unitOfMeasureSchema).nullable().optional(),
	count: catalogueInteger,
});

export const unitsOfMeasureResponseSchema = terminologyEnvelope(
	unitsOfMeasureDataSchema,
);

/**
 * A pharmaceutical dosage form from `GET /form`.
 *
 * Provisional: no 200 body was published. Field names follow the documented
 * attributes (form ID and code) plus the description used by `search`.
 */
export const dosageFormSchema = z.looseObject({
	form_id: catalogueInteger,
	form_code: catalogueText,
	form_description: catalogueText,
});

export const dosageFormsDataSchema = z.looseObject({
	forms: z.array(dosageFormSchema).nullable().optional(),
	count: catalogueInteger,
});

export const dosageFormsResponseSchema = terminologyEnvelope(
	dosageFormsDataSchema,
);

/**
 * A route of administration from `GET /route`.
 *
 * Provisional: no 200 body was published. Field names follow the documented
 * attributes (route ID and code) plus the description used by `search`.
 */
export const routeOfAdministrationSchema = z.looseObject({
	route_id: catalogueInteger,
	route_code: catalogueText,
	route_description: catalogueText,
});

export const routesOfAdministrationDataSchema = z.looseObject({
	routes: z.array(routeOfAdministrationSchema).nullable().optional(),
	count: catalogueInteger,
});

export const routesOfAdministrationResponseSchema = terminologyEnvelope(
	routesOfAdministrationDataSchema,
);

export type GenericConcept = z.infer<typeof genericConceptSchema>;
export type GenericConceptsData = z.infer<typeof genericConceptsDataSchema>;
export type GenericConceptsResponse = z.infer<
	typeof genericConceptsResponseSchema
>;

export type Product = z.infer<typeof productSchema>;
export type ProductsData = z.infer<typeof productsDataSchema>;
export type ProductsResponse = z.infer<typeof productsResponseSchema>;

export type CatalogEntry = z.infer<typeof catalogEntrySchema>;
export type CatalogData = z.infer<typeof catalogDataSchema>;
export type ProductCatalogResponse = z.infer<
	typeof productCatalogResponseSchema
>;

export type ProductPackage = z.infer<typeof productPackageSchema>;
export type ProductPackagesData = z.infer<typeof productPackagesDataSchema>;
export type ProductPackagesResponse = z.infer<
	typeof productPackagesResponseSchema
>;

export type UnitOfMeasure = z.infer<typeof unitOfMeasureSchema>;
export type UnitsOfMeasureData = z.infer<typeof unitsOfMeasureDataSchema>;
export type UnitsOfMeasureResponse = z.infer<
	typeof unitsOfMeasureResponseSchema
>;

export type DosageForm = z.infer<typeof dosageFormSchema>;
export type DosageFormsData = z.infer<typeof dosageFormsDataSchema>;
export type DosageFormsResponse = z.infer<typeof dosageFormsResponseSchema>;

export type RouteOfAdministration = z.infer<typeof routeOfAdministrationSchema>;
export type RoutesOfAdministrationData = z.infer<
	typeof routesOfAdministrationDataSchema
>;
export type RoutesOfAdministrationResponse = z.infer<
	typeof routesOfAdministrationResponseSchema
>;
