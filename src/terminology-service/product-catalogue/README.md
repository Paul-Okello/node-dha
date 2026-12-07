# Product Catalogue API

`client.terminologyService.productCatalogue` implements all **seven GET
endpoints** documented in the Afya Connect **Terminology Service → Product
Catalogue** section. The raw contract is in `product-catalogue-api.md`.

The terminology service is hosted on its own base URL — set
`terminologyBaseUrl` when creating the client:

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	terminologyBaseUrl: "https://ilm-dev.dha.go.ke/adapter/facade/hie",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115307-8", type: "fr-code" },
});

const token = await client.auth.authenticate();
```

When `terminologyBaseUrl` is omitted it defaults to the documented
`https://ilm-dev.dha.go.ke/adapter/facade/hie`. Set it explicitly for UAT and
production — the documented host is a `-dev` environment.

## Endpoint inventory

| SDK method                  | Path (under `{terminologyBaseUrl}`)               | `Data` payload                    |
| --------------------------- | ------------------------------------------------- | --------------------------------- |
| `getGenericConcepts`        | `GET /api/v1/terminology-service/generic-concept` | `gc: GenericConcept[]`            |
| `getProducts`               | `GET /api/v1/terminology-service/product`         | `products: Product[]`             |
| `getProductCatalog`         | `GET /api/v1/terminology-service/catalog`         | `catalog: CatalogEntry[]`         |
| `getProductPackages`        | `GET /api/v1/terminology-service/package`         | `packages: ProductPackage[]`      |
| `getUnitsOfMeasure`         | `GET /api/v1/terminology-service/unit`            | `units: UnitOfMeasure[]`          |
| `getDosageForms`            | `GET /api/v1/terminology-service/form`            | `forms: DosageForm[]`             |
| `getRoutesOfAdministration` | `GET /api/v1/terminology-service/route`           | `routes: RouteOfAdministration[]` |

All endpoints are `GET` with query parameters only — none takes a request
body. The only documented statuses are `200` and `401`; a `401` is thrown as
`DhaApiError` (refresh the token and retry), while a `200` body that does not
match the schema is still returned and reported via `onResponseIssue`.

## Response envelope

Every endpoint returns the shared envelope, with PascalCase wire names kept
verbatim:

```ts
const response =
	await client.terminologyService.productCatalogue.getGenericConcepts({
		accessToken: token.access_token,
		search: "metformin",
		page: 1,
		limit: 10,
	});

response.IsSuccess; // boolean
response.Message; // string
response.Errors; // string[]
response.Data?.gc; // GenericConcept[]
response.Data?.count; // number
```

Each `Data` payload is a typed object — `gc`, `products`, `catalog`,
`packages`, `units`, `forms`, `routes` arrays plus `count` — not a bare
`object`. Item schemas are loose, so fields DHA adds are preserved.

## Generic concepts

```ts
const response =
	await client.terminologyService.productCatalogue.getGenericConcepts({
		accessToken: token.access_token,
		atcCode: "A10BA02",
	});

for (const concept of response.Data?.gc ?? []) {
	concept.display_name; // "Metformin 500 mg Oral Tablet"
	concept.strength_amount; // 500 — numeric strings are coerced
	concept.component_description; // "Metformin"
	concept.atc_code; // "A10BA02"
}
```

Filters: `search` (component, route, form, ATC code, display name, synonyms),
`genericConceptId`, `genericConceptCode`, `activeComponentId`,
`activeComponentCode`, `formId`, `formCode`, `routeId`, `routeCode`,
`atcCode`, plus `page`/`limit` (both must be sent for pagination to apply).

## Products

```ts
const products = await client.terminologyService.productCatalogue.getProducts({
	accessToken: token.access_token,
	genericConceptCode: "GE10002",
	kemlStatus: "Yes", // kemlStatuses: "Yes" | "No"
});
```

Filters: `search`, `etcdProductId`, `genericConceptId`,
`genericConceptCode`, `formId`, `formCode`, `routeId`, `routeCode`,
`ppbRegistrationCode`, `levelOfUse` (allowed values not documented),
`kemlStatus`, plus `page`/`limit`.

## Catalogue, packages, units, forms, routes

```ts
// Barcode (GTIN) resolution — page is required per the docs.
const catalogue =
	await client.terminologyService.productCatalogue.getProductCatalog({
		accessToken,
		page: 1,
		scanCode: "06123456789012",
	});

// Packs, prices and scan codes for one product.
const packs =
	await client.terminologyService.productCatalogue.getProductPackages({
		accessToken,
		etcdProductId: "4855",
	});

// Reference vocabularies — no pagination documented.
const units =
	await client.terminologyService.productCatalogue.getUnitsOfMeasure({
		accessToken,
		ucumCode: "mg",
	});
const forms = await client.terminologyService.productCatalogue.getDosageForms({
	accessToken,
	search: "tablet",
});
const routes =
	await client.terminologyService.productCatalogue.getRoutesOfAdministration({
		accessToken,
		routeCode: "RT10025",
	});
```

## Provisional response schemas

Only the `/generic-concept` response body was published. The `product` fields
come from the older referenced DHA document (note `updation_date` keeps that
document's spelling), and `catalog`/`package`/`unit`/`form`/`route` item
fields are inferred from the documented attributes. Because validation is
non-strict, real responses are returned as-is even where they differ — verify
against captured UAT responses (the capture script is at the end of
`product-catalogue-api.md`) before depending on provisional field names.
