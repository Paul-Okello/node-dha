# AfyaConnect HIE: Product Catalogue API

Source: <https://afyaconnect.dha.go.ke/hie-api/terminologyService/product-catalogue>
Retrieved: 7 December 2026

## How to read this file

| Label            | Meaning                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| **Published**    | Taken from the DHA page                                                                          |
| **Constructed**  | Request example I built from the published parameters. Not tested                                |
| **Not captured** | The content retrieved from the page did not include it. Nothing has been made up to fill the gap |

- All seven endpoints are `GET`. **None has a request body**; inputs go in the query string.
- The page lists only **200** and **401** for each endpoint. It lists no 400, 403, 404, 429 or 500. Your client should still handle them.
- The only full example response retrieved is the 200 for generic concepts. No 401 body was retrieved.

## Common details (Published)

**Base URL**

```
https://ilm-dev.dha.go.ke/adapter/facade/hie/api/v1/terminology-service
```

This is a `-dev` host. Confirm the UAT and production URLs with DHA.

**Header**

```
Authorization: Bearer <token>
```

**200 response envelope (all endpoints)**

| Field       | Type     | Required | Description             |
| ----------- | -------- | -------- | ----------------------- |
| `IsSuccess` | boolean  | yes      | Response status         |
| `Message`   | string   | yes      | Response message        |
| `Errors`    | string[] | yes      | Response errors, if any |
| `Data`      | object   | yes      | Payload                 |

**401:** listed for every endpoint. It means the bearer token was not accepted (missing, invalid or expired is the usual cause).

## Endpoint summary

| #   | Endpoint                 | Path               | Purpose                                |
| --- | ------------------------ | ------------------ | -------------------------------------- |
| 1   | Generic concepts         | `/generic-concept` | Non-branded medicine concepts          |
| 2   | Products                 | `/product`         | Branded products                       |
| 3   | Product catalogue        | `/catalog`         | Package-level entries with full detail |
| 4   | Product packages         | `/package`         | Packs, prices and scan codes           |
| 5   | Units of measure         | `/unit`            | Units and UCUM codes                   |
| 6   | Dosage forms             | `/form`            | Tablet, aerosol and so on              |
| 7   | Routes of administration | `/route`           | Oral, buccal, dental and so on         |

---

## 1. Fetch generic concepts

`GET /generic-concept`

**Explanation:** Returns generic medicine concepts: active component, strength, form and route, with the ATC code and known synonyms. Pagination applies when both `page` and `limit` are sent.

**Query parameters**

| Name                    | Type   | Notes                                                            |
| ----------------------- | ------ | ---------------------------------------------------------------- |
| `page`                  | number | Use with `limit`                                                 |
| `limit`                 | number | Use with `page`                                                  |
| `search`                | string | Matches component, route, form, ATC code, display name, synonyms |
| `generic_concept_id`    | string |                                                                  |
| `generic_concept_code`  | string |                                                                  |
| `active_component_id`   | string |                                                                  |
| `active_component_code` | string |                                                                  |
| `form_id`               | string |                                                                  |
| `form_code`             | string |                                                                  |
| `route_id`              | string |                                                                  |
| `route_code`            | string |                                                                  |
| `atc_code`              | string |                                                                  |

**Sample request (Constructed)**

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/adapter/facade/hie/api/v1/terminology-service/generic-concept?search=metformin&page=1&limit=10' \
  --header 'Authorization: Bearer <token>'
```

**200 sample response (Published)**

```json
{
	"IsSuccess": true,
	"Message": "Success",
	"Errors": [],
	"Data": {
		"gc": [
			{
				"generic_concept_id": 2,
				"generic_concept_code": "GE10002",
				"component_description": "Metformin",
				"strength_amount": "500",
				"strength_unit": "mg",
				"denominator_strength_display": "denominator_strength_display",
				"route_description": "Oral",
				"form_description": "Tablet",
				"display_name": "Metformin 500 mg Oral Tablet",
				"brand_strength_display": "500 mg",
				"active_component_id": 1,
				"active_component_code": "AC10001",
				"route_id": 25,
				"route_code": "RT10025",
				"form_id": 501,
				"form_code": "DF10501",
				"atc_code": "A10BA02",
				"synonyms": ["string"],
				"creation_date": "2024-12-20T19:47:30.060Z",
				"update_date": "2024-12-20T19:47:30.060Z",
				"termination_date": "termination_date"
			}
		],
		"count": 1
	}
}
```

**401:** body not captured.

---

## 2. Fetch products

`GET /product`

**Explanation:** Returns branded products (ETCD products) with their generic concept, PPB registration code, strength, form, route, active component, level of use and KEML status. Pagination applies when both `page` and `limit` are sent.

**Query parameters**

| Name                    | Type   | Notes                                                                |
| ----------------------- | ------ | -------------------------------------------------------------------- |
| `page`                  | number | Use with `limit`                                                     |
| `limit`                 | number | Use with `page`                                                      |
| `search`                | string | Matches brand name, generic name, route, form, PPB registration code |
| `etcd_product_id`       | string |                                                                      |
| `generic_concept_id`    | string |                                                                      |
| `generic_concept_code`  | string |                                                                      |
| `form_id`               | string |                                                                      |
| `form_code`             | string |                                                                      |
| `route_id`              | string |                                                                      |
| `route_code`            | string |                                                                      |
| `ppb_registration_code` | string |                                                                      |
| `level_of_use`          | string | Allowed values not listed                                            |
| `keml_status`           | string | `Yes` or `No`                                                        |

**Sample request (Constructed)**

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/adapter/facade/hie/api/v1/terminology-service/product?generic_concept_code=GE10002&keml_status=Yes&page=1&limit=10' \
  --header 'Authorization: Bearer <token>'
```

**200 sample response:** not captured for this version.

For reference only, an **older** DHA document on [Apidog](https://share.apidog.com/8b76f465-ff80-4fb5-8b8e-99d6744f7b1e/api-14325787) describes a different URL (`https://uat.dha.go.ke/terminology/v1/product`). Do not assume the current endpoint uses the same field names.

```json
{
	"IsSuccess": true,
	"Message": "Success",
	"Errors": [],
	"Data": {
		"products": [
			{
				"product_id": 4855,
				"generic_concept_id": 2,
				"brand_display_name": "Glucodeal 500 mg Oral Tablet",
				"generic_display_name": "Metformin 500 mg Oral Tablet",
				"brand_name": "Glucodeal",
				"generic_name": "Metformin",
				"strength_amount": "500",
				"strength_unit": "mg",
				"route_description": "Oral",
				"form_description": "Tablet",
				"ppb_registration_code": "77",
				"etcd": "3913",
				"knhts_concept_id": "10-03913-01",
				"updation_date": "2024-12-21T04:56:04.243Z"
			}
		],
		"count": 1
	}
}
```

**401:** body not captured.

---

## 3. Fetch the product catalogue

`GET /catalog`

**Explanation:** Returns package-level entries. Each combines the package with its product, generic concept, strength, form, route, ATC code, regulatory attributes and active ingredients. Use `scan_code` to resolve a barcode.

**Query parameters**

| Name        | Type   | Notes                                                              |
| ----------- | ------ | ------------------------------------------------------------------ |
| `page`      | number | Marked **required**, though its description says optional. Send it |
| `limit`     | number | Use with `page`                                                    |
| `scan_code` | string | Barcode lookup                                                     |

**Sample request (Constructed)**

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/adapter/facade/hie/api/v1/terminology-service/catalog?page=1&limit=10' \
  --header 'Authorization: Bearer <token>'
```

**200 sample response:** not captured. See the common envelope.

**401:** body not captured.

---

## 4. Fetch product packages

`GET /package`

**Explanation:** Returns the packs a product is supplied in, including administration unit, maximum recommended price and printed scan codes such as GTIN. Pagination applies when both `page` and `limit` are sent.

**Query parameters**

| Name              | Type   | Notes                                            |
| ----------------- | ------ | ------------------------------------------------ |
| `page`            | number | Use with `limit`                                 |
| `limit`           | number | Use with `page`                                  |
| `search`          | string | Matches `package_name`, `admin_unit_description` |
| `etcd_product_id` | string |                                                  |
| `package_code`    | string |                                                  |
| `scan_code`       | string | Barcode lookup                                   |
| `admin_unit_id`   | string |                                                  |

**Sample request (Constructed)** (replace the placeholder with a real barcode)

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/adapter/facade/hie/api/v1/terminology-service/package?scan_code=<gtin>' \
  --header 'Authorization: Bearer <token>'
```

**200 sample response:** not captured. See the common envelope.

**401:** body not captured.

---

## 5. Units of measure

`GET /unit`

**Explanation:** Returns units with unit code, description, denominator unit and UCUM code. No pagination is documented.

**Query parameters**

| Name        | Type   | Notes                    |
| ----------- | ------ | ------------------------ |
| `search`    | string | Matches unit description |
| `unit_code` | string |                          |
| `ucum_code` | string |                          |

**Sample request (Constructed)**

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/adapter/facade/hie/api/v1/terminology-service/unit?ucum_code=mg' \
  --header 'Authorization: Bearer <token>'
```

**200 sample response:** not captured. See the common envelope.

**401:** body not captured.

---

## 6. Dosage forms

`GET /form`

**Explanation:** Returns pharmaceutical dosage forms with form ID and code. No pagination is documented.

**Query parameters**

| Name        | Type   | Notes                    |
| ----------- | ------ | ------------------------ |
| `search`    | string | Matches form description |
| `form_code` | string |                          |

**Sample request (Constructed)**

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/adapter/facade/hie/api/v1/terminology-service/form?search=tablet' \
  --header 'Authorization: Bearer <token>'
```

**200 sample response:** not captured. See the common envelope.

**401:** body not captured.

---

## 7. Routes of administration

`GET /route`

**Explanation:** Returns routes of administration with route ID and code. No pagination is documented.

**Query parameters**

| Name         | Type   | Notes                     |
| ------------ | ------ | ------------------------- |
| `search`     | string | Matches route description |
| `route_code` | string |                           |

**Sample request (Constructed)**

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/adapter/facade/hie/api/v1/terminology-service/route?search=oral' \
  --header 'Authorization: Bearer <token>'
```

**200 sample response:** not captured. See the common envelope.

**401:** body not captured.

---

## Capturing the missing responses

With a valid token, this saves the real 200 and 401 responses for all seven endpoints. It has not been run.

```bash
#!/usr/bin/env bash
# Usage: TOKEN=your_token bash capture.sh
BASE='https://ilm-dev.dha.go.ke/adapter/facade/hie/api/v1/terminology-service'
mkdir -p samples
for ep in generic-concept product catalog package unit form route; do
  echo "$ep 200-check: $(curl -s -o "samples/$ep.json" -w '%{http_code}' \
    -H "Authorization: Bearer $TOKEN" "$BASE/$ep?page=1&limit=2")"
  echo "$ep 401-check: $(curl -s -o "samples/$ep.401.json" -w '%{http_code}' \
    "$BASE/$ep?page=1&limit=2")"
done
```
