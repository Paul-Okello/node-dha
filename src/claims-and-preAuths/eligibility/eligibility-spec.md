# AfyaConnect E-Claims Eligibility API Reference

**Digital Health Agency (DHA) — AfyaConnect HIE API**

| Property       | Value                                                     |
| -------------- | --------------------------------------------------------- |
| API Category   | E-Claims / Eligibility                                    |
| Provider       | Digital Health Agency (DHA), Kenya                        |
| Environment    | UAT / Development                                         |
| Base URL       | `https://ilm-dev.dha.go.ke/uat-middleware/api/v1`         |
| Authentication | Bearer Token                                              |
| Content Type   | `application/json`                                        |
| Documentation  | https://afyaconnect.dha.go.ke/hie-api/eclaims/eligibility |
| HTTP Methods   | GET                                                       |

---

# Table of Contents

1. [Introduction](#1-introduction)
2. [Authentication and Common Headers](#2-authentication-and-common-headers)
3. [Get Facility Bed Occupancy](#3-get-facility-bed-occupancy)
4. [Get Patient Benefits Coverage](#4-get-patient-benefits-coverage)
5. [Get Patient Benefit Interventions](#5-get-patient-benefit-interventions)
6. [Get Patient Utilization Balances](#6-get-patient-utilization-balances)
7. [Check Patient SHA Eligibility](#7-check-patient-sha-eligibility)
8. [Get POMSF Balances for a Patient](#8-get-pomsf-balances-for-a-patient)
9. [Get Patient Sub-Benefits Coverage](#9-get-patient-sub-benefits-coverage)
10. [HTTP Status Codes and Error Handling](#10-http-status-codes-and-error-handling)
11. [Recommended API Integration Workflow](#11-recommended-api-integration-workflow)
12. [Integration Considerations for HMIS Systems](#12-integration-considerations-for-hmis-systems)
13. [Documentation Limitations and Verification Notes](#13-documentation-limitations-and-verification-notes)

---

# 1. Introduction

The AfyaConnect E-Claims Eligibility API provides healthcare facilities and Health Management Information Systems (HMIS) with endpoints for checking patient eligibility, determining SHA benefit coverage, identifying available interventions, checking utilization balances, and retrieving facility bed occupancy information.

The APIs are intended to help healthcare facilities establish whether a patient qualifies for a particular SHA-funded service before initiating billing, service delivery, preauthorization, or claim submission.

The eligibility APIs expose seven endpoints:

| #   | Endpoint                                    | Method | Purpose                                            |
| --- | ------------------------------------------- | ------ | -------------------------------------------------- |
| 1   | `/facilities/{facilityCode}/beds/occupancy` | GET    | Retrieve facility bed occupancy                    |
| 2   | `/patients/benefits`                        | GET    | Retrieve patient parent-benefit coverage           |
| 3   | `/patients/benefits/interventions`          | GET    | Retrieve covered benefit interventions             |
| 4   | `/patients/benefits/utilization`            | GET    | Retrieve patient intervention utilization balances |
| 5   | `/patients/eligibility`                     | GET    | Check patient SHA eligibility                      |
| 6   | `/patients/pomsf-balances`                  | GET    | Retrieve POMSF member balances                     |
| 7   | `/patients/sub-benefits`                    | GET    | Retrieve patient sub-benefit coverage              |

## 1.1 General API Characteristics

- All seven documented endpoints use HTTP GET.
- All require bearer-token authentication.
- Some endpoints require facility identification headers.
- Patient identifiers are generally obtained from the DHA Client Registry (CR).
- Most patient-related endpoints accept query parameters.
- The facility bed occupancy endpoint accepts a path parameter.
- Responses use JSON.
- GET requests do not require JSON request bodies.

## 1.2 Important Identifier Consideration

The Client Registry ID (CR ID) is the preferred identifier when interacting with SHA eligibility and benefits services.

The eligibility endpoint explicitly recommends using `ClientRegistry ID` as the default identification type.

Other identification types can be used as fallbacks when the CR ID is not yet available. These identifiers should be resolved through the Patient Search API, after which the CR ID should be used for subsequent operations.

---

# 2. Authentication and Common Headers

All endpoints require an access token.

## 2.1 Authorization Header

```http
Authorization: Bearer <token>
```

The token must be obtained through the DHA authentication mechanism.

## 2.2 Facility Identification Headers

Several endpoints support or require facility identification headers, particularly when using service-account authentication.

| Header               | Type   | Required condition                          | Description                          |
| -------------------- | ------ | ------------------------------------------- | ------------------------------------ |
| `Authorization`      | string | Required                                    | Bearer access token                  |
| `X-Facility-Id`      | string | Required for service-account authentication | Facility Registry (FR) code          |
| `X-Facility-Id-Type` | string | Used with facility identification           | Identifier type; currently `fr-code` |

Example:

```http
Authorization: Bearer eyJhbGciOi...
X-Facility-Id: FID-44-109510-8
X-Facility-Id-Type: fr-code
Accept: application/json
```

**Important:** The documentation specifies that `X-Facility-Id` is required when authenticating with a service-account token. The headers should be included consistently in the HMIS integration where applicable.

---

# 3. Get Facility Bed Occupancy

## 3.1 Overview

| Property              | Value                                       |
| --------------------- | ------------------------------------------- |
| Endpoint Name         | Get facility bed occupancy                  |
| HTTP Method           | GET                                         |
| Endpoint              | `/facilities/{facilityCode}/beds/occupancy` |
| Authentication        | Bearer Token                                |
| Request Content Type  | Not applicable                              |
| Response Content Type | application/json                            |

### Full URL

```http
GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/facilities/{facilityCode}/beds/occupancy
```

## 3.2 Purpose

This endpoint retrieves the facility's total bed capacity and current bed occupancy information.

The response contains facility-level information and occupancy statistics for different categories of beds and inpatient visits.

The information can be used by HMIS systems to understand the facility's reported inpatient capacity and utilization.

## 3.3 Path Parameters

| Parameter      | Type   | Required | Description                                          |
| -------------- | ------ | -------- | ---------------------------------------------------- |
| `facilityCode` | string | Yes      | Facility Registry (FR) code identifying the facility |

Example:

```text
facilityCode=FID-44-109510-8
```

## 3.4 Request Headers

```http
Authorization: Bearer <token>
Accept: application/json
```

## 3.5 Request Body

There is no request body because this is a GET endpoint.

## 3.6 Sample cURL Request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/facilities/FID-44-109510-8/beds/occupancy' \
  --header 'Authorization: Bearer <token>' \
  --header 'Accept: application/json'
```

## 3.7 HTTP Responses

| HTTP Status | Description                               |
| ----------- | ----------------------------------------- |
| 200         | Facility occupancy retrieved successfully |
| 400         | Bad Request                               |
| 401         | Unauthorized                              |
| 403         | Forbidden                                 |

## 3.8 Response Schema — HTTP 200

The documented response contains three top-level properties:

| Property             | Type   | Description                                        |
| -------------------- | ------ | -------------------------------------------------- |
| `bed_occupancy_rate` | object | Bed capacity and inpatient utilization information |
| `bp_level`           | string | Facility BP level                                  |
| `name`               | string | Facility name                                      |

### Nested `bed_occupancy_rate` properties

| Property                 | Type    | Description                     |
| ------------------------ | ------- | ------------------------------- |
| `dialysis_visits`        | integer | Dialysis visits                 |
| `hdu_visits`             | integer | High Dependency Unit visits     |
| `icu_visits`             | integer | Intensive Care Unit visits      |
| `newborn_visits`         | integer | Newborn-related visits          |
| `normal_ip_visits`       | integer | Normal inpatient visits         |
| `number_of_baby_cot`     | integer | Number of baby cots             |
| `number_of_dialysis_bed` | integer | Number of dialysis beds         |
| `number_of_hdu_bed`      | integer | Number of HDU beds              |
| `number_of_icu_bed`      | integer | Number of ICU beds              |
| `number_of_normal_bed`   | integer | Number of normal inpatient beds |
| `total_ip_visits`        | integer | Total inpatient visits          |
| `total_number_of_bed`    | integer | Total number of beds            |

## 3.9 Sample Successful Response

The following reproduces the documented example structure:

```json
{
	"bed_occupancy_rate": {
		"dialysis_visits": 0,
		"hdu_visits": 0,
		"icu_visits": 0,
		"newborn_visits": 0,
		"normal_ip_visits": 0,
		"number_of_baby_cot": 0,
		"number_of_dialysis_bed": 0,
		"number_of_hdu_bed": 0,
		"number_of_icu_bed": 0,
		"number_of_normal_bed": 0,
		"total_ip_visits": 0,
		"total_number_of_bed": 0
	},
	"bp_level": "bp_level",
	"name": "name"
}
```

## 3.10 Integration Considerations

An HMIS can use this endpoint to:

1. Retrieve the facility's reported bed capacity.
2. Display bed statistics in facility dashboards.
3. Compare facility inpatient activity with reported capacity.
4. Support operational reporting.

The endpoint is facility-oriented rather than patient-oriented. It does not accept a patient identifier.

---

# 4. Get Patient Benefits Coverage

## 4.1 Overview

| Property              | Value                         |
| --------------------- | ----------------------------- |
| Endpoint Name         | Get patient benefits coverage |
| HTTP Method           | GET                           |
| Endpoint              | `/patients/benefits`          |
| Authentication        | Bearer Token                  |
| Response Content Type | application/json              |

### Full URL

```http
GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/benefits
```

## 4.2 Purpose

This endpoint retrieves the SHA benefit coverage associated with a patient.

It returns the parent benefits that the patient is entitled to.

Parent benefits represent the broader categories of healthcare benefits available to a patient under their SHA coverage.

This endpoint is useful when an HMIS needs to establish which benefit categories are available before retrieving the more detailed interventions and sub-benefits.

Related documentation:

- Benefits Coverage
- Benefit Matrix
- Understanding Benefits and Intervention Codes

## 4.3 Request Headers

| Header               | Type   | Required    | Description                                                         |
| -------------------- | ------ | ----------- | ------------------------------------------------------------------- |
| `Authorization`      | string | Yes         | Bearer token                                                        |
| `X-Facility-Id`      | string | Conditional | Facility Registry code; required for service-account authentication |
| `X-Facility-Id-Type` | string | Conditional | Currently supports `fr-code`                                        |

## 4.4 Query Parameters

| Parameter    | Type   | Required | Description                       |
| ------------ | ------ | -------- | --------------------------------- |
| `patient_id` | string | Yes      | Patient's Client Registry (CR) ID |

The API documentation specifies that the patient identifier should be obtained from the Patient Search API.

Example:

```text
patient_id=CR-123456789
```

The value above is illustrative and should be replaced with a valid CR ID.

## 4.5 Request Body

No request body is required.

## 4.6 Sample cURL Request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/benefits?patient_id=CR-123456789' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Facility-Id: FID-44-109510-8' \
  --header 'X-Facility-Id-Type: fr-code' \
  --header 'Accept: application/json'
```

## 4.7 HTTP Responses

| HTTP Status | Description                      |
| ----------- | -------------------------------- |
| 200         | OK — benefits coverage retrieved |
| 400         | Bad Request                      |
| 403         | Forbidden                        |

## 4.8 Response Schema — HTTP 200

The documented response uses a paginated structure.

| Property      | Type     | Description                |
| ------------- | -------- | -------------------------- |
| `count`       | integer  | Number of results          |
| `currentPage` | integer  | Current page number        |
| `endIndex`    | integer  | Ending result index        |
| `next`        | string   | Next-page reference        |
| `pageSize`    | integer  | Number of records per page |
| `previous`    | string   | Previous-page reference    |
| `results`     | object[] | Returned benefit records   |
| `startIndex`  | integer  | Starting result index      |
| `totalPages`  | integer  | Total number of pages      |

### Results Array

`results` contains the patient benefit records.

The public endpoint reference identifies the property as an array of objects but does not expose the complete nested object schema in the page's response-field listing.

Consequently, the nested fields should be verified against an actual successful response before defining a strict response validator.

## 4.9 Sample Successful Response

The following illustrates the documented pagination envelope. The nested benefit record is illustrative rather than a verbatim DHA example.

```json
{
	"count": 1,
	"currentPage": 1,
	"endIndex": 1,
	"next": null,
	"pageSize": 10,
	"previous": null,
	"results": [
		{
			"code": "BENEFIT-CODE",
			"name": "Illustrative parent benefit",
			"description": "Illustrative benefit description"
		}
	],
	"startIndex": 0,
	"totalPages": 1
}
```

## 4.10 Integration Considerations

This endpoint should generally be called after identifying the patient and obtaining their CR ID.

Recommended use:

1. Retrieve the patient from the Client Registry.
2. Obtain the patient's CR ID.
3. Call the benefits endpoint.
4. Store or display the available parent benefits.
5. Use the returned parent benefit codes when retrieving related sub-benefits or interventions.

The returned benefit records should be treated as DHA-managed coverage information rather than locally configured HMIS benefit definitions.

---

# 5. Get Patient Benefit Interventions

## 5.1 Overview

| Property              | Value                              |
| --------------------- | ---------------------------------- |
| Endpoint Name         | Get patient benefit interventions  |
| HTTP Method           | GET                                |
| Endpoint              | `/patients/benefits/interventions` |
| Authentication        | Bearer Token                       |
| Response Content Type | application/json                   |

### Full URL

```http
GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/benefits/interventions
```

## 5.2 Purpose

This endpoint retrieves the SHA benefit interventions available to a patient.

Unlike the parent-benefits endpoint, which returns broader benefit categories, this endpoint provides access to the interventions associated with the patient's benefits.

The endpoint supports optional filters that allow an HMIS to narrow the returned interventions.

If the optional filters are omitted, the endpoint returns all the patient's benefit interventions.

This is particularly useful when determining whether a specific healthcare intervention is covered before processing a claim.

Related documentation:

- Interventions Coverage
- Benefit Matrix
- Understanding Benefits and Intervention Codes

## 5.3 Request Headers

| Header               | Type   | Required    | Description                          |
| -------------------- | ------ | ----------- | ------------------------------------ |
| `Authorization`      | string | Yes         | Bearer access token                  |
| `X-Facility-Id`      | string | Conditional | Facility Registry code               |
| `X-Facility-Id-Type` | string | Conditional | Identifier type; currently `fr-code` |

## 5.4 Query Parameters

| Parameter             | Type   | Required | Description                                 |
| --------------------- | ------ | -------- | ------------------------------------------- |
| `patient_id`          | string | Yes      | Patient's Client Registry ID                |
| `sub_benefit_code`    | string | No       | Filters interventions by sub-benefit code   |
| `parent_intervention` | string | No       | Filters by parent intervention code         |
| `page`                | string | No       | Pagination page number                      |
| `page_size`           | string | No       | Pagination page size                        |
| `sub_interventions`   | string | No       | When set, returns sub-interventions only    |
| `exclude_capitation`  | string | No       | When set, excludes capitation interventions |
| `access_point`        | string | No       | Filters interventions by access point       |
| `search`              | string | No       | Searches across interventions               |
| `code`                | string | No       | Filters by intervention code                |

### Parameter explanations

**patient_id**

The patient's CR identifier. This is mandatory.

**sub_benefit_code**

Allows the consumer to restrict the results to interventions belonging to a particular sub-benefit.

**parent_intervention**

Allows filtering using a parent intervention code.

**page**

Specifies the page number to retrieve.

**page_size**

Specifies the number of results to return per page.

**sub_interventions**

When set, the endpoint returns sub-interventions only.

The documentation does not specify the exact accepted values for this parameter. Confirm its expected representation with the API implementation before hardcoding a boolean or string value.

**exclude_capitation**

When set, capitation interventions are excluded.

The accepted values are not explicitly documented.

**access_point**

Allows filtering interventions according to the access point.

**search**

Allows searching across intervention records.

**code**

Restricts the result to a specific intervention code.

## 5.5 Request Body

No request body is required.

## 5.6 Sample cURL Request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/benefits/interventions?patient_id=CR-123456789' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Facility-Id: FID-44-109510-8' \
  --header 'X-Facility-Id-Type: fr-code' \
  --header 'Accept: application/json'
```

### Sample Request With Filters

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/benefits/interventions?patient_id=CR-123456789&sub_benefit_code=SUB-BENEFIT-001&page=1&page_size=20&search=consultation' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Facility-Id: FID-44-109510-8' \
  --header 'X-Facility-Id-Type: fr-code' \
  --header 'Accept: application/json'
```

## 5.7 HTTP Responses

| HTTP Status | Description                  |
| ----------- | ---------------------------- |
| 200         | OK — interventions retrieved |
| 400         | Bad Request                  |
| 403         | Forbidden                    |

## 5.8 Response Schema — HTTP 200

The response uses a paginated structure.

| Property      | Type     | Description                |
| ------------- | -------- | -------------------------- |
| `count`       | integer  | Number of returned records |
| `currentPage` | integer  | Current page               |
| `endIndex`    | integer  | Ending index               |
| `next`        | string   | Next-page reference        |
| `pageSize`    | integer  | Page size                  |
| `previous`    | string   | Previous-page reference    |
| `results`     | object[] | Intervention records       |
| `startIndex`  | integer  | Starting index             |
| `totalPages`  | integer  | Total pages                |

### Results

The `results` array contains intervention objects.

The endpoint reference exposes the array type but does not provide the complete nested intervention schema in its response-field listing.

Do not assume the fields of an intervention record without examining the actual API response.

## 5.9 Sample Successful Response

The following illustrates the documented response envelope. The intervention record is illustrative.

```json
{
	"count": 1,
	"currentPage": 1,
	"endIndex": 1,
	"next": null,
	"pageSize": 20,
	"previous": null,
	"results": [
		{
			"code": "INTERVENTION-001",
			"name": "Illustrative healthcare intervention",
			"description": "Illustrative intervention description"
		}
	],
	"startIndex": 0,
	"totalPages": 1
}
```

## 5.10 Integration Considerations

This endpoint is particularly important for mapping SHA coverage to the clinical services configured in an HMIS.

Recommended integration:

1. Retrieve patient benefits.
2. Retrieve the relevant sub-benefits.
3. Retrieve the interventions associated with the patient's coverage.
4. Match the intervention codes against the DHA intervention codes used in the HMIS.
5. Determine whether the intervention is available to the patient.
6. Retrieve utilization balances where applicable.

The HMIS should use DHA intervention codes as the authoritative external identifiers.

Avoid matching interventions exclusively by their display names because names may be changed or shared by different interventions.

---

# 6. Get Patient Utilization Balances

## 6.1 Overview

| Property              | Value                            |
| --------------------- | -------------------------------- |
| Endpoint Name         | Get patient utilization balances |
| HTTP Method           | GET                              |
| Endpoint              | `/patients/benefits/utilization` |
| Authentication        | Bearer Token                     |
| Response Content Type | application/json                 |

### Full URL

```http
GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/benefits/utilization
```

## 6.2 Purpose

This endpoint retrieves a patient's utilization balances for a specific benefit intervention.

It provides information about:

- Benefit usage so far.
- The patient's remaining available limits.
- Utilization associated with the requested intervention.

This endpoint is important when an HMIS needs to determine how much of a patient's available benefit has already been consumed.

For example, a patient may be entitled to a particular intervention but may have already exhausted some or all of the applicable benefit limit.

Eligibility and available utilization are therefore different considerations.

## 6.3 Query Parameters

| Parameter           | Type   | Required | Description                                        |
| ------------------- | ------ | -------- | -------------------------------------------------- |
| `patient_id`        | string | Yes      | Patient's Client Registry number                   |
| `intervention_code` | string | Yes      | Intervention code for which balances are requested |

### patient_id

The CR number identifying the patient.

The documentation recommends obtaining a valid identifier from the Patient Search API.

### intervention_code

The intervention code whose utilization balances should be retrieved.

This should correspond to the DHA intervention code being evaluated.

## 6.4 Request Headers

```http
Authorization: Bearer <token>
Accept: application/json
```

Facility identification headers should also be supplied when required by the authentication context.

## 6.5 Request Body

No request body is required.

## 6.6 Sample cURL Request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/benefits/utilization?patient_id=CR-123456789&intervention_code=INTERVENTION-001' \
  --header 'Authorization: Bearer <token>' \
  --header 'Accept: application/json'
```

## 6.7 HTTP Responses

| HTTP Status | Description                         |
| ----------- | ----------------------------------- |
| 200         | OK — utilization balances retrieved |
| 400         | Bad Request                         |

## 6.8 Response Schema — HTTP 200

The API reference confirms a successful response but does not expose the individual response properties in the endpoint's schema listing.

The exact property names, data types, nesting and monetary representation must therefore be confirmed using a successful UAT response.

### Suggested response inspection

When implementing the SDK, inspect the response for:

- Patient identifier.
- Intervention identifier.
- Benefit limit.
- Amount or quantity utilized.
- Remaining balance.
- Applicable policy or benefit period.
- Currency or unit, where applicable.

These are inspection targets, not confirmed DHA property names.

## 6.9 Illustrative Successful Response

The following is a conceptual example only. It is not a verbatim DHA response or a confirmed response schema.

```json
{
	"patient_id": "CR-123456789",
	"intervention_code": "INTERVENTION-001",
	"utilization": {
		"total_limit": 100000,
		"utilized_amount": 25000,
		"remaining_balance": 75000
	}
}
```

Do not implement a strict Zod schema based on this illustrative structure.

## 6.10 Integration Considerations

This endpoint should be called when the HMIS needs to establish how much of an intervention's benefit remains available.

A recommended workflow is:

1. Identify the patient.
2. Retrieve the patient's benefits.
3. Retrieve the patient's interventions.
4. Identify the intervention relevant to the planned service.
5. Call the utilization endpoint with the patient's CR ID and intervention code.
6. Evaluate the returned balance according to the actual DHA response schema.
7. Present the available utilization information to the billing or claims workflow.

The utilization endpoint should not be treated as a replacement for the eligibility endpoint.

A patient may have an active SHA membership while having limited or exhausted utilization for a particular intervention.

---

# 7. Check Patient SHA Eligibility

## 7.1 Overview

| Property              | Value                         |
| --------------------- | ----------------------------- |
| Endpoint Name         | Check patient SHA eligibility |
| HTTP Method           | GET                           |
| Endpoint              | `/patients/eligibility`       |
| Authentication        | Bearer Token                  |
| Response Content Type | application/json              |

### Full URL

```http
GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/eligibility
```

## 7.2 Purpose

This endpoint checks whether a patient is eligible for services under the Social Health Authority (SHA).

It evaluates the patient's current payment standing and returns the schemes under which the patient qualifies.

This is one of the most important endpoints in the eligibility workflow because it establishes the patient's eligibility status before the facility proceeds with SHA-related service and billing operations.

The endpoint also returns patient demographic and identification information, as well as information about biometric consent enforcement and OTP whitelisting.

## 7.3 Important Identification Rule

The DHA documentation explicitly recommends using `ClientRegistry ID` by default.

The CR ID is the identifier SHA works with.

When another identification type is supplied, it is resolved to the CR ID before the eligibility check is performed.

Other identification types are intended as fallbacks when the CR ID is not yet known.

The recommended workflow is:

1. Obtain the patient's CR ID through Patient Search.
2. Use `ClientRegistry ID` for eligibility checks.
3. Avoid repeatedly submitting alternative identification types when the CR ID is already available.

## 7.4 Request Headers

| Header               | Type   | Required    | Description                                                         |
| -------------------- | ------ | ----------- | ------------------------------------------------------------------- |
| `Authorization`      | string | Yes         | Bearer token                                                        |
| `X-Facility-Id`      | string | Conditional | Facility Registry code; required for service-account authentication |
| `X-Facility-Id-Type` | string | Conditional | Currently supports `fr-code`                                        |

## 7.5 Query Parameters

| Parameter               | Type   | Required | Description                   |
| ----------------------- | ------ | -------- | ----------------------------- |
| `identification_number` | string | Yes      | Patient identification number |
| `identification_type`   | string | Yes      | Identification type           |

### identification_number

The actual identification number belonging to the patient.

Examples include:

- Client Registry ID.
- National ID.
- Birth Notification number.
- Birth Certificate number.
- Alien ID.

The documentation uses dummy example values. Real patient identifiers must be obtained from the appropriate registry.

### identification_type

Specifies the type of identification number being supplied.

The documented values include:

| Value                | Description                    |
| -------------------- | ------------------------------ |
| `National ID`        | National identification number |
| `ClientRegistry ID`  | Client Registry identifier     |
| `Birth Notification` | Birth Notification identifier  |
| `Birth Certificate`  | Birth Certificate identifier   |
| `Alien ID`           | Alien identification number    |

The documentation indicates that two additional enum values are available, but they are not exposed in the retrieved page text. They should be verified against the live API specification before implementation.

**Recommendation:** Use `ClientRegistry ID` whenever possible.

## 7.6 Request Body

No request body is required.

## 7.7 Sample cURL Request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/eligibility?identification_number=CR-123456789&identification_type=ClientRegistry%20ID' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Facility-Id: FID-44-109510-8' \
  --header 'X-Facility-Id-Type: fr-code' \
  --header 'Accept: application/json'
```

## 7.8 HTTP Responses

| HTTP Status | Description                            |
| ----------- | -------------------------------------- |
| 200         | OK — eligibility information retrieved |
| 400         | Bad Request                            |

The endpoint reference lists HTTP 200 and 400.

## 7.9 Response Schema — HTTP 200

The documented response exposes the following fields.

| Property                     | Type     | Description                                                            |
| ---------------------------- | -------- | ---------------------------------------------------------------------- |
| `age`                        | integer  | Patient's age                                                          |
| `dateOfBirth`                | string   | Patient's date of birth                                                |
| `facilityBiometricsEnforced` | boolean  | Indicates whether the facility must use biometrics for patient consent |
| `fullName`                   | string   | Patient's full name                                                    |
| `gender`                     | string   | Patient's gender                                                       |
| `isAlive`                    | boolean  | Indicates whether the patient is recorded as alive                     |
| `memberCrNumber`             | string   | Patient's member CR number                                             |
| `requestIdNumber`            | string   | Identification number supplied in the request                          |
| `requestIdType`              | integer  | Identification type associated with the request                        |
| `schemes`                    | object[] | SHA schemes for which the patient qualifies                            |
| `statusCode`                 | string   | Eligibility response status code                                       |
| `statusDesc`                 | string   | Eligibility response description                                       |
| `whitelistedForOTP`          | boolean  | Indicates whether the patient is whitelisted to use OTP for consent    |

### 7.9.1 schemes

The `schemes` property is an array of objects.

It contains the schemes for which the patient qualifies.

The documentation specifically identifies the following scheme names:

- `POMSF`
- `TSC`
- `USALAMA`

A critical implementation detail concerns POMSF scheme variants.

POMSF scheme names can have suffixes.

For example:

```text
POMSF-047
```

Therefore, the HMIS must match POMSF as a prefix rather than requiring exact string equality.

Conceptually:

```typescript
const isPomsfEligible = schemes.some((scheme) =>
	scheme.schemeName.startsWith("POMSF"),
);
```

This is an illustrative implementation. The actual TypeScript type should follow the complete returned `schemes` object schema.

### 7.9.2 facilityBiometricsEnforced

This property determines whether the facility is required to use biometric authentication for patient consent.

When:

```json
{
	"facilityBiometricsEnforced": true
}
```

OTP is only available to patients who are whitelisted.

This is an important integration rule because it determines which consent methods may be offered by the HMIS.

### 7.9.3 isAlive

This property indicates whether the patient is recorded as alive.

When:

```json
{
	"isAlive": false
}
```

The patient is recorded as deceased.

The DHA documentation explicitly instructs integrators to block all subsequent transactions for such a patient.

The HMIS should therefore enforce this restriction before proceeding with any further patient-related transaction.

### 7.9.4 whitelistedForOTP

This property indicates whether the patient is permitted to use OTP as a consent method.

OTP is the fallback consent method when biometrics cannot be used.

When biometric enforcement applies at the facility, OTP is available only to whitelisted patients.

## 7.10 Sample Successful Response

The following example illustrates the documented top-level properties. The nested `schemes` object is illustrative; verify its exact fields against a real DHA response.

```json
{
	"age": 35,
	"dateOfBirth": "1991-01-15",
	"facilityBiometricsEnforced": true,
	"fullName": "John Doe",
	"gender": "Male",
	"isAlive": true,
	"memberCrNumber": "CR-123456789",
	"requestIdNumber": "CR-123456789",
	"requestIdType": 1,
	"schemes": [
		{
			"schemeName": "POMSF-047"
		},
		{
			"schemeName": "TSC"
		}
	],
	"statusCode": "200",
	"statusDesc": "Eligible",
	"whitelistedForOTP": true
}
```

**Note:** The sample is illustrative, not a verbatim published response. In particular, the numeric mapping for `requestIdType` and the nested `schemes` schema must be verified from the live response.

## 7.11 Integration Considerations

This endpoint should be one of the first eligibility checks performed during the patient billing and claims workflow.

The HMIS should use the response to establish:

1. Whether the patient qualifies for SHA schemes.
2. Which schemes the patient belongs to.
3. Whether the patient is recorded as alive.
4. Whether the facility enforces biometric consent.
5. Whether OTP consent is permitted.

### Recommended validation sequence

```text
Patient Identification
        |
        v
Retrieve Client Registry ID
        |
        v
Check SHA Eligibility
        |
        v
Check isAlive
        |
        +---- false ---> Block further transactions
        |
        v
Inspect schemes[]
        |
        v
Determine applicable scheme
        |
        v
Inspect facilityBiometricsEnforced
        |
        v
Determine permitted consent method
        |
        v
Continue eligibility and billing workflow
```

### Important business rules

**Rule 1: Deceased patients**

If `isAlive` is false, block subsequent transactions.

**Rule 2: POMSF scheme detection**

Match `schemeName` using a prefix check:

```typescript
schemeName.startsWith("POMSF");
```

Do not use exact equality against `POMSF`.

**Rule 3: Biometric enforcement**

When `facilityBiometricsEnforced` is true, OTP consent is available only when `whitelistedForOTP` is true.

**Rule 4: Preferred patient identifier**

Use the CR ID as the default identifier.

---

# 8. Get POMSF Balances for a Patient

## 8.1 Overview

| Property              | Value                            |
| --------------------- | -------------------------------- |
| Endpoint Name         | Get POMSF balances for a patient |
| HTTP Method           | GET                              |
| Endpoint              | `/patients/pomsf-balances`       |
| Authentication        | Bearer Token                     |
| Response Content Type | application/json                 |

### Full URL

```http
GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/pomsf-balances
```

## 8.2 Purpose

This endpoint retrieves Public Officers Medical Scheme Fund (POMSF) benefit balances for a civil-servant patient.

It provides information about the patient's available cover for a specified policy year.

The endpoint is particularly relevant when dealing with patients covered under POMSF, including principal members and their dependants.

It can be used to establish the patient's POMSF membership details and retrieve the related family and policy information.

Related documentation:

- POMSF Balance
- PMF Tariffs Guide

## 8.3 Request Headers

| Header               | Type   | Required    | Description                  |
| -------------------- | ------ | ----------- | ---------------------------- |
| `Authorization`      | string | Yes         | Bearer access token          |
| `X-Facility-Id`      | string | Conditional | Facility Registry code       |
| `X-Facility-Id-Type` | string | Conditional | Currently supports `fr-code` |

## 8.4 Query Parameters

| Parameter                 | Type   | Required | Description                                                        |
| ------------------------- | ------ | -------- | ------------------------------------------------------------------ |
| `patient_id`              | string | Yes      | Patient's POMSF member CR number                                   |
| `policy_year`             | string | No       | Policy year for which balances should be retrieved                 |
| `principal_member_number` | string | No       | Principal POMSF member's CR number when the patient is a dependent |

### patient_id

The POMSF member's CR number.

This parameter is required.

### policy_year

Specifies the policy year for which the balance should be retrieved.

If omitted, the endpoint defaults to the current policy year.

### principal_member_number

The principal POMSF member's CR number.

This is relevant when the patient is a dependent rather than the principal member.

It allows the endpoint to identify the principal membership associated with the dependent.

## 8.5 Request Body

No request body is required.

## 8.6 Sample cURL Request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/pomsf-balances?patient_id=CR-123456789' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Facility-Id: FID-44-109510-8' \
  --header 'X-Facility-Id-Type: fr-code' \
  --header 'Accept: application/json'
```

### Request With Policy Year

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/pomsf-balances?patient_id=CR-123456789&policy_year=2026' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Facility-Id: FID-44-109510-8' \
  --header 'X-Facility-Id-Type: fr-code' \
  --header 'Accept: application/json'
```

### Request For A Dependent

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/pomsf-balances?patient_id=CR-987654321&principal_member_number=CR-123456789' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Facility-Id: FID-44-109510-8' \
  --header 'X-Facility-Id-Type: fr-code' \
  --header 'Accept: application/json'
```

## 8.7 HTTP Responses

| HTTP Status | Description                   |
| ----------- | ----------------------------- |
| 200         | OK — POMSF balances retrieved |
| 400         | Bad Request                   |

## 8.8 Response Schema — HTTP 200

The documented response exposes the following fields.

| Property           | Type     | Description                       |
| ------------------ | -------- | --------------------------------- |
| `dateOfBirth`      | string   | Member's date of birth            |
| `email`            | string   | Member's email address            |
| `familyMembers`    | object[] | Family member records             |
| `firstName`        | string   | First name                        |
| `gender`           | string   | Gender                            |
| `householdId`      | string   | Household identifier              |
| `id`               | string   | Record identifier                 |
| `lastName`         | string   | Last name                         |
| `memberNumber`     | string   | Member number                     |
| `memberPolicies`   | object[] | Member policy records             |
| `middleName`       | string   | Middle name                       |
| `nationalId`       | string   | National identification number    |
| `parentNumber`     | string   | Principal or parent member number |
| `phone`            | string   | Phone number                      |
| `phoneCode`        | string   | Phone country code                |
| `policyCount`      | integer  | Number of policies                |
| `registeredOn`     | string   | Registration date                 |
| `relationshipType` | string   | Relationship to principal member  |
| `schemeCount`      | integer  | Number of schemes                 |
| `shaNumber`        | string   | SHA number                        |
| `title`            | string   | Member title                      |

### 8.8.1 familyMembers

This is an array of objects representing family members associated with the membership.

The endpoint reference identifies the property as an array of objects but does not expose its complete nested field schema.

### 8.8.2 memberPolicies

This is an array of objects containing policy records associated with the member.

The exact nested policy structure should be established using an actual successful response.

**Important:** The response-field listing exposes member and policy information, but it does not expose a complete nested monetary balance schema. Do not assume that `memberPolicies` has particular balance fields without inspecting the live response.

## 8.9 Sample Successful Response

The following is an illustrative response structure based on the documented fields. Nested arrays are representative placeholders, not verbatim DHA response objects.

```json
{
	"dateOfBirth": "1990-01-15",
	"email": "member@example.com",
	"familyMembers": [],
	"firstName": "John",
	"gender": "Male",
	"householdId": "HOUSEHOLD-001",
	"id": "MEMBER-001",
	"lastName": "Doe",
	"memberNumber": "CR-123456789",
	"memberPolicies": [],
	"middleName": "Michael",
	"nationalId": "12345678",
	"parentNumber": "CR-123456789",
	"phone": "712345678",
	"phoneCode": "+254",
	"policyCount": 1,
	"registeredOn": "2026-01-01",
	"relationshipType": "Principal",
	"schemeCount": 1,
	"shaNumber": "SHA-123456789",
	"title": "Mr"
}
```

## 8.10 Integration Considerations

This endpoint should be called when the eligibility response indicates that the patient belongs to a POMSF scheme.

Recommended workflow:

1. Check patient SHA eligibility.
2. Inspect the `schemes` array.
3. Detect POMSF using a prefix check.
4. Retrieve the patient's POMSF balances.
5. Supply the policy year when a specific year is required.
6. If the patient is a dependent, supply the principal member number where applicable.
7. Display the available POMSF membership and policy information in the billing workflow.

The HMIS should distinguish between principal members and dependants when managing POMSF information.

---

# 9. Get Patient Sub-Benefits Coverage

## 9.1 Overview

| Property              | Value                             |
| --------------------- | --------------------------------- |
| Endpoint Name         | Get patient sub-benefits coverage |
| HTTP Method           | GET                               |
| Endpoint              | `/patients/sub-benefits`          |
| Authentication        | Bearer Token                      |
| Response Content Type | application/json                  |

### Full URL

```http
GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/sub-benefits
```

## 9.2 Purpose

This endpoint retrieves a patient's SHA sub-benefit coverage.

It returns the sub-benefits associated with the patient's parent benefits.

Sub-benefits provide a more granular representation of the coverage available to the patient.

The endpoint can be used when an HMIS needs to identify which specific sub-benefits are available under a broader benefit category.

Related documentation:

- Sub-Benefits Coverage
- Benefit Matrix
- Understanding Benefits and Intervention Codes

## 9.3 Request Headers

| Header               | Type   | Required    | Description                  |
| -------------------- | ------ | ----------- | ---------------------------- |
| `Authorization`      | string | Yes         | Bearer access token          |
| `X-Facility-Id`      | string | Conditional | Facility Registry code       |
| `X-Facility-Id-Type` | string | Conditional | Currently supports `fr-code` |

## 9.4 Query Parameters

| Parameter             | Type   | Required | Description                                               |
| --------------------- | ------ | -------- | --------------------------------------------------------- |
| `patient_id`          | string | Yes      | Patient's Client Registry ID                              |
| `parent_benefit_code` | string | No       | Filters sub-benefits by parent benefit code               |
| `fields`              | string | No       | Comma-separated list of fields to include in the response |

### patient_id

Identifies the patient whose sub-benefit coverage should be retrieved.

This parameter is mandatory.

### parent_benefit_code

Allows the consumer to retrieve sub-benefits associated with a particular parent benefit.

When omitted, the endpoint can return sub-benefits without restricting the result to a particular parent benefit.

### fields

Allows the consumer to request specific response fields.

Multiple fields should be supplied as a comma-separated list.

Example:

```text
fields=code,name,description
```

The actual supported field names must be verified against the API implementation.

## 9.5 Request Body

No request body is required.

## 9.6 Sample cURL Request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/sub-benefits?patient_id=CR-123456789' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Facility-Id: FID-44-109510-8' \
  --header 'X-Facility-Id-Type: fr-code' \
  --header 'Accept: application/json'
```

### Request With Parent Benefit Filter

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/sub-benefits?patient_id=CR-123456789&parent_benefit_code=PARENT-BENEFIT-001' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Facility-Id: FID-44-109510-8' \
  --header 'X-Facility-Id-Type: fr-code' \
  --header 'Accept: application/json'
```

### Request With Field Selection

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/sub-benefits?patient_id=CR-123456789&fields=code,name,description' \
  --header 'Authorization: Bearer <token>' \
  --header 'Accept: application/json'
```

## 9.7 HTTP Responses

| HTTP Status | Description                         |
| ----------- | ----------------------------------- |
| 200         | OK — sub-benefit coverage retrieved |
| 400         | Bad Request                         |
| 403         | Forbidden                           |

## 9.8 Response Schema — HTTP 200

The response uses a paginated structure.

| Property      | Type     | Description             |
| ------------- | -------- | ----------------------- |
| `count`       | integer  | Number of results       |
| `currentPage` | integer  | Current page            |
| `endIndex`    | integer  | Ending result index     |
| `next`        | string   | Next-page reference     |
| `pageSize`    | integer  | Page size               |
| `previous`    | string   | Previous-page reference |
| `results`     | object[] | Sub-benefit records     |
| `startIndex`  | integer  | Starting index          |
| `totalPages`  | integer  | Total pages             |

### Results Array

The `results` array contains the sub-benefit coverage records.

The endpoint reference identifies this as an array of objects but does not expose the complete nested sub-benefit schema.

The exact properties should be established using an actual successful response.

## 9.9 Sample Successful Response

The following is an illustrative example of the pagination envelope and a representative sub-benefit record.

```json
{
	"count": 1,
	"currentPage": 1,
	"endIndex": 1,
	"next": null,
	"pageSize": 10,
	"previous": null,
	"results": [
		{
			"code": "SUB-BENEFIT-001",
			"name": "Illustrative sub-benefit",
			"description": "Illustrative sub-benefit description"
		}
	],
	"startIndex": 0,
	"totalPages": 1
}
```

## 9.10 Integration Considerations

The sub-benefits endpoint should be used to retrieve more granular coverage information.

A recommended workflow:

1. Retrieve the patient's parent benefits.
2. Identify the relevant parent benefit.
3. Retrieve sub-benefits using the patient's CR ID.
4. Apply `parent_benefit_code` where filtering is necessary.
5. Map the returned sub-benefits to the HMIS service catalogue.
6. Use the intervention endpoint to retrieve corresponding interventions.

---

# 10. HTTP Status Codes and Error Handling

The documentation exposes different HTTP response codes depending on the endpoint.

## 10.1 Consolidated Status Code Matrix

| Endpoint                      | 200 | 400 | 401 | 403 |
| ----------------------------- | --: | --: | --: | --: |
| Facility Bed Occupancy        | Yes | Yes | Yes | Yes |
| Patient Benefits              | Yes | Yes |  No | Yes |
| Patient Benefit Interventions | Yes | Yes |  No | Yes |
| Patient Utilization           | Yes | Yes |  No |  No |
| Patient SHA Eligibility       | Yes | Yes |  No |  No |
| POMSF Balances                | Yes | Yes |  No |  No |
| Patient Sub-Benefits          | Yes | Yes |  No | Yes |

**Important:** A missing status code in this table means that the supplied endpoint reference does not list it. It does not prove that the underlying service can never return that status.

## 10.2 HTTP 200 — Successful Request

Indicates that the request was processed successfully.

The response contains the requested information.

Examples:

- Patient eligibility information.
- Parent benefit coverage.
- Sub-benefit coverage.
- Intervention information.
- Facility bed occupancy.

## 10.3 HTTP 400 — Bad Request

Indicates that the server could not process the request because of an invalid or unacceptable request.

Possible causes to investigate include:

- Missing required query parameters.
- Invalid identification number.
- Invalid identification type.
- Malformed query values.
- Invalid facility code.
- Unsupported filter values.
- Incorrect parameter formatting.

These are troubleshooting possibilities, not a published exhaustive list of DHA error conditions.

Recommended handling:

1. Capture the HTTP status.
2. Capture the response body.
3. Validate required query parameters.
4. Verify the patient identifier.
5. Verify the parameter format.
6. Return an appropriate validation error to the HMIS user.

## 10.4 HTTP 401 — Unauthorized

The facility bed occupancy endpoint explicitly lists HTTP 401.

This indicates that the request is not authenticated.

Possible causes to investigate:

- Missing bearer token.
- Invalid token.
- Expired token.
- Incorrect authorization header.

Recommended handling:

1. Check whether a token is available.
2. Verify that the token has not expired.
3. Obtain a new token when necessary.
4. Retry the request only when it is safe to do so.

## 10.5 HTTP 403 — Forbidden

Indicates that the request is authenticated but access is not permitted.

Possible causes to investigate:

- Insufficient API permissions.
- Facility authorization restrictions.
- Incorrect facility identification.
- Service-account access restrictions.

Recommended handling:

1. Verify the facility FR code.
2. Verify `X-Facility-Id-Type`.
3. Confirm that the service account has permission to access the requested resource.
4. Avoid retrying repeatedly without correcting the authorization issue.

## 10.6 Error Response Body

The supplied eligibility documentation lists status codes but does not expose a complete, common JSON error schema for all seven endpoints.

Therefore, an error structure such as:

```json
{
	"statusCode": 400,
	"message": "Bad Request",
	"error": "Validation Error"
}
```

should not be assumed to be the official DHA response.

The SDK should preserve the original response body so that endpoint-specific errors can be inspected.

---

# 11. Recommended API Integration Workflow

The seven endpoints are related but serve different purposes.

A practical eligibility workflow should use them according to the information required by the particular transaction.

## 11.1 General Patient Eligibility Workflow

```text
             Patient Registration
                     |
                     v
            Patient Identification
                     |
                     v
             Patient Search API
                     |
                     v
             Obtain Patient CR ID
                     |
                     v
            Check SHA Eligibility
                     |
                     v
               Check isAlive
                     |
          +----------+----------+
          |                     |
       Deceased               Alive
          |                     |
          v                     v
     Block further       Inspect schemes[]
      transactions              |
                                v
                       Determine SHA Scheme
                                |
               +----------------+----------------+
               |                |                |
              SHA              POMSF             TSC
               |                |                |
               v                v                v
         Get Benefits      Get POMSF        Continue relevant
               |            Balances          coverage checks
               v
        Get Sub-Benefits
               |
               v
      Get Benefit Interventions
               |
               v
       Get Utilization Balances
               |
               v
       Continue Billing Workflow
```

This is a recommended integration sequence, not a mandatory sequence imposed by the API.

## 11.2 Suggested Endpoint Usage by Scenario

| Scenario                                          | Endpoint                      |
| ------------------------------------------------- | ----------------------------- |
| Patient registration or initial SHA check         | Patient SHA Eligibility       |
| Determine available parent benefits               | Patient Benefits              |
| Determine covered sub-benefits                    | Patient Sub-Benefits          |
| Determine covered interventions                   | Patient Benefit Interventions |
| Determine remaining intervention limits           | Patient Utilization           |
| Determine POMSF membership and policy information | POMSF Balances                |
| Display facility bed capacity                     | Facility Bed Occupancy        |

## 11.3 Scenario: New Outpatient Patient

1. Search for the patient in the Client Registry.
2. Retrieve the patient's CR ID.
3. Check SHA eligibility.
4. Verify that the patient is recorded as alive.
5. Inspect the applicable SHA schemes.
6. Retrieve parent benefits.
7. Retrieve relevant sub-benefits and interventions.
8. Check utilization when needed.
9. Continue with the billing and claims process.

## 11.4 Scenario: POMSF Patient

1. Search for the patient.
2. Obtain the CR ID.
3. Check SHA eligibility.
4. Inspect the `schemes` array.
5. Detect POMSF using `startsWith("POMSF")`.
6. Retrieve POMSF balances.
7. Determine whether the patient is a principal member or dependent.
8. Supply `principal_member_number` when applicable.
9. Display the applicable policy information.

## 11.5 Scenario: Checking a Specific Healthcare Service

1. Retrieve the patient CR ID.
2. Check SHA eligibility.
3. Retrieve parent benefits.
4. Identify the applicable parent benefit.
5. Retrieve sub-benefits.
6. Retrieve benefit interventions.
7. Identify the DHA intervention code corresponding to the planned service.
8. Retrieve utilization balances.
9. Continue to the relevant claims or preauthorization process.

---

# 12. Integration Considerations for HMIS Systems

## 12.1 Separate Eligibility From Benefit Coverage

Eligibility and benefit coverage are related but different.

An HMIS should distinguish:

- Whether a patient qualifies for an SHA scheme.
- Which parent benefits the patient has.
- Which sub-benefits are available.
- Which interventions are covered.
- How much utilization remains.

A successful eligibility response alone should not be interpreted as confirmation that every healthcare service is covered.

## 12.2 Use CR ID as the Primary External Identifier

Store the patient's DHA Client Registry identifier in the HMIS patient record.

Use this identifier for subsequent DHA requests wherever supported.

This reduces unnecessary identifier resolution and ensures consistency across eligibility, benefits, interventions and utilization requests.

## 12.3 Preserve DHA Codes

Maintain the following external identifiers where applicable:

- Patient CR ID.
- Facility FR code.
- Parent benefit code.
- Sub-benefit code.
- Intervention code.
- POMSF member number.
- Principal member number.

Avoid replacing these identifiers with locally generated values.

Local HMIS IDs should be mapped to DHA identifiers rather than used as substitutes.

## 12.4 Consent and Biometric Enforcement

The eligibility endpoint exposes two important consent-related properties:

```json
{
	"facilityBiometricsEnforced": true,
	"whitelistedForOTP": true
}
```

These should influence the consent workflow.

An HMIS should not independently decide that OTP is permitted merely because biometric authentication failed.

The DHA eligibility response provides the relevant facility enforcement and patient whitelisting information.

The consent workflow should also follow the dedicated DHA consent API documentation.

## 12.5 Deceased Patient Handling

The `isAlive` property should be treated as an important transaction control.

When it is false, subsequent patient transactions must be blocked in accordance with the DHA documentation.

This check should happen before initiating further SHA billing or claims operations.

## 12.6 Pagination

Three endpoints explicitly expose paginated response structures:

- Patient Benefits.
- Patient Benefit Interventions.
- Patient Sub-Benefits.

The HMIS should support pagination rather than assuming that the first response contains every available record.

Relevant properties include:

```json
{
	"count": 0,
	"currentPage": 1,
	"endIndex": 0,
	"next": null,
	"pageSize": 10,
	"previous": null,
	"startIndex": 0,
	"totalPages": 0
}
```

The actual pagination values depend on the API response.

## 12.7 Caching Considerations

Potentially cacheable information includes:

- Facility bed occupancy.
- Benefit definitions.
- Intervention mappings.

However, patient eligibility, utilization and POMSF membership information can change.

The HMIS should avoid treating cached patient-specific information as permanently valid.

For billing and claims decisions, retrieve fresh information according to the applicable DHA workflow and business requirements.

## 12.8 Audit Logging

For compliance and troubleshooting, consider recording:

- Endpoint called.
- Facility identifier.
- Patient CR ID where permitted.
- Request timestamp.
- HTTP status.
- DHA response or trace identifier where available.
- Success or failure.
- Relevant transaction reference.

Sensitive identifiers and response bodies should be protected under applicable data protection requirements.

Do not expose bearer tokens or unnecessary patient information in application logs.

---

# 13. Documentation Limitations and Verification Notes

This reference distinguishes between fields explicitly exposed by the DHA documentation and illustrative examples.

The supplied API page exposes all seven endpoint definitions, methods, parameters and listed HTTP statuses.

However, the page does not expose complete nested schemas or actual example response bodies for every endpoint.

The following details therefore require UAT verification before production SDK implementation:

| Endpoint                      | Information requiring further verification                                                |
| ----------------------------- | ----------------------------------------------------------------------------------------- |
| Facility Bed Occupancy        | The complete documented example is available                                              |
| Patient Benefits              | Nested `results[]` object properties                                                      |
| Patient Benefit Interventions | Nested `results[]` object properties                                                      |
| Patient Utilization           | Complete response property names and nested structure                                     |
| Patient SHA Eligibility       | Complete `schemes[]` object schema, enum mappings and two additional identification types |
| POMSF Balances                | Nested `familyMembers[]` and `memberPolicies[]` structures                                |
| Patient Sub-Benefits          | Nested `results[]` object properties                                                      |

## 13.1 Important Distinction About Sample Responses

There are three categories of examples in this document:

1. **Documented example:** Directly represented in the DHA endpoint documentation.
2. **Illustrative example:** Created to explain the documented response envelope or fields.
3. **Inspection target:** A property or structure that should be verified using a real UAT response.

Illustrative examples must not be treated as official DHA response contracts.

## 13.2 Recommended UAT Verification

Before creating strict SDK response validators, test every endpoint with valid credentials and representative test patients.

For each endpoint:

1. Execute a successful request.
2. Capture the complete HTTP response.
3. Record the actual status code.
4. Record the response headers.
5. Inspect every nested object and array.
6. Test missing required parameters.
7. Test invalid parameter values.
8. Test invalid or expired authentication.
9. Test facility authorization restrictions where possible.
10. Convert verified responses into Zod schemas.

The resulting SDK schemas should reflect the actual API responses rather than assumptions based on endpoint descriptions.

---

# 14. Using These Endpoints via `@crucibel/node-dha`

Sections 1–13 describe the raw HTTP contract. The SDK implements all seven
operations under `client.claimsAndPreAuths.eligibility`, so none of the fetch,
header, or response-parsing code shown in the earlier sections needs to be
written by hand.

## 14.1 Setup

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	// Sent as X-Facility-Id / X-Facility-Id-Type on every request (§2.2).
	facility: { id: "FID-...", idType: "fid" },
});

const token = await client.auth.authenticate();
```

## 14.2 Endpoint map

| Section | Raw endpoint                                    | SDK call                         |
| ------- | ----------------------------------------------- | -------------------------------- |
| 3       | `GET /facilities/{facilityCode}/beds/occupancy` | `getFacilityBedOccupancy`        |
| 4       | `GET /patients/benefits`                        | `getPatientBenefitsCoverage`     |
| 5       | `GET /patients/benefits/interventions`          | `getPatientBenefitInterventions` |
| 6       | `GET /patients/benefits/utilization`            | `getPatientUtilizationBalances`  |
| 7       | `GET /patients/eligibility`                     | `checkPatientShaEligibility`     |
| 8       | `GET /patients/pomsf-balances`                  | `getPatientPomsfBalances`        |
| 9       | `GET /patients/sub-benefits`                    | `getPatientSubBenefitsCoverage`  |

All seven throw `DhaApiError` on failure — the documented 400/401/403 error
bodies (§10) are parsed into `error.parsedError`, and each operation exports an
exact error-status union plus descriptions (e.g.
`checkPatientShaEligibilityErrorDescriptions`).

## 14.3 Examples

```ts
const eligibility =
	await client.claimsAndPreAuths.eligibility.checkPatientShaEligibility({
		accessToken: token.access_token,
		identificationNumber: "CR2594484249725-2",
		// Prefer ClientRegistry ID; the union is open so values such as
		// "Passport" compile too.
		identificationType: "ClientRegistry ID",
	});

// schemes[] carries schemeName, memberType, coverage
// (status/startDate/endDate/reason/message/possibleSolution), policy
// (number/startDate/endDate), principalContributor, isAlive,
// facilityBiometricsEnforced, and whitelistedForOTP.
for (const scheme of eligibility.schemes ?? []) {
	console.log(
		scheme.schemeName,
		scheme.coverage?.status,
		scheme.policy?.number,
		scheme.policy?.endDate,
	);
}

const pomsf =
	await client.claimsAndPreAuths.eligibility.getPatientPomsfBalances({
		accessToken: token.access_token,
		patientId: "CR2594484249725-2",
		policyYear: "2026", // optional
		principalMemberNumber: "PM-123", // optional; scope to principal for dependants
	});

const beds = await client.claimsAndPreAuths.eligibility.getFacilityBedOccupancy(
	{
		accessToken: token.access_token,
		facilityCode: "FID-47-108521-3", // URI-encoded by the SDK
	},
);
```

## 14.4 Behaviour already covered by the SDK

| Concern from this reference                                  | How the SDK handles it                                                                                  |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Facility headers `X-Facility-Id`/`X-Facility-Id-Type` (§2.2) | Auto-sent from `config.facility` on every call; a per-call `facility` param overrides it                |
| Bearer token (§2.1)                                          | Pass `accessToken` per call; token lifecycle stays explicit                                             |
| snake_case / camelCase param names                           | SDK accepts camelCase params and serializes the documented wire names                                   |
| Numeric strings in responses (tariffs, etc.)                 | Coerced to numbers where the schema expects numbers                                                     |
| Unknown/extra fields                                         | Schemas are loose — everything DHA sends is preserved                                                   |
| Schema drift                                                 | A successful response that fails validation is still returned and reported via `config.onResponseIssue` |
| Cancellation                                                 | Every call accepts `signal?: AbortSignal`                                                               |

---

# References

## Official AfyaConnect API Documentation

1. [Get Facility Bed Occupancy](https://afyaconnect.dha.go.ke/hie-api/eclaims/eligibility)
2. [Get Patient Benefits Coverage](https://afyaconnect.dha.go.ke/hie-api/eclaims/eligibility)
3. [Get Patient Benefit Interventions](https://afyaconnect.dha.go.ke/hie-api/eclaims/eligibility)
4. [Get Patient Utilization Balances](https://afyaconnect.dha.go.ke/hie-api/eclaims/eligibility)
5. [Check Patient SHA Eligibility](https://afyaconnect.dha.go.ke/hie-api/eclaims/eligibility)
6. [Get POMSF Balances](https://afyaconnect.dha.go.ke/hie-api/eclaims/eligibility)
7. [Get Patient Sub-Benefits Coverage](https://afyaconnect.dha.go.ke/hie-api/eclaims/eligibility)

**API Base URL:**

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1
```

**Documentation URL:**

https://afyaconnect.dha.go.ke/hie-api/eclaims/eligibility

---

**End of Document**
