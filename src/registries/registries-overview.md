# AfyaConnect HIE Registry API Reference

## Client Registry, Health Worker Registry, and Facility Registry

**Documentation source:** AfyaConnect Developers' Portal  
**Environment:** UAT  
**API base URL:**

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1
```

**Authentication:** Bearer token  
**Content type:** `application/json` for JSON responses  
**HTTP methods:** GET

---

# 1. Overview

This document covers the registry endpoints exposed on the following AfyaConnect documentation pages:

1. Client Registry — retrieves a patient's record.
2. Health Worker Registry — retrieves a practitioner's record.
3. Facility Registry — retrieves a healthcare facility's record.

These registries provide a way for an integrated healthcare information system to retrieve authoritative identity and registration information from the Digital Health Agency's registries.

## 1.1 Endpoint summary

| Registry               | Endpoint             | Method | Purpose                                                                                             |
| ---------------------- | -------------------- | ------ | --------------------------------------------------------------------------------------------------- |
| Client Registry        | `/patients`          | GET    | Retrieve a patient's record using an identification number and identification type                  |
| Health Worker Registry | `/professionals`     | GET    | Retrieve a practitioner's record using an identification number, identification type, and regulator |
| Facility Registry      | `/facilities/search` | GET    | Retrieve a facility's record using facility identifiers or its name                                 |

## 1.2 Authentication

All three endpoints require an access token.

**Required header:**

```http
Authorization: Bearer <token>
```

Example:

```http
GET /uat-middleware/api/v1/patients?identification_number=12345678&identification_type=National%20ID HTTP/1.1
Host: ilm-dev.dha.go.ke
Authorization: Bearer YOUR_ACCESS_TOKEN
Accept: application/json
```

The token must be obtained through the applicable AfyaConnect authentication process before calling these endpoints.

### Authentication considerations

- Do not hardcode access tokens in application source code.
- Do not expose service-account credentials or tokens to browser clients.
- Keep tokens in a protected server-side environment.
- Handle expired or invalid tokens and authentication failures explicitly.
- Avoid logging complete authorization headers.

## 1.3 Important distinction: GET requests do not have JSON request bodies

The three endpoints documented here use query parameters.

Therefore, their requests should be constructed using URL query parameters, not JSON request bodies.

For example:

```http
GET /patients?identification_number=12345678&identification_type=National%20ID
```

Not:

```http
GET /patients
Content-Type: application/json

{
  "identification_number": "12345678",
  "identification_type": "National ID"
}
```

The second example is not the documented request format.

---

# 2. Client Registry

## 2.1 Get Patient Record

**Purpose:** Retrieve a patient's record from the Client Registry using the patient's identification number and identification type.

**HTTP method:** `GET`

**Endpoint:**

```http
GET /patients
```

**Complete UAT URL:**

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients
```

**Authentication:**

```http
Authorization: Bearer <token>
```

### 2.1.1 What this endpoint does

The Client Registry endpoint retrieves a patient's demographic and identification information from the central registry.

An integrated HMIS can use it to:

- Search for a patient using an identification document.
- Retrieve the patient's registered name.
- Retrieve the patient's date of birth and gender.
- Retrieve the patient's Client Registry identity.
- Retrieve other identification documents associated with the patient.
- Retrieve registered contact information.
- Retrieve address and geographical information.
- Retrieve information about registered dependants.
- Determine whether the patient has a recorded deceased date.
- Obtain information that can support patient identity matching and registration.

This endpoint is particularly useful when a patient presents at a facility and the facility needs to establish whether the patient already has a Client Registry record.

It can also support patient registration and demographic reconciliation workflows.

### 2.1.2 Request parameters

The endpoint accepts two required query parameters.

| Parameter               | Type          | Required | Description                                   |
| ----------------------- | ------------- | -------- | --------------------------------------------- |
| `identification_number` | string        | Yes      | Patient's identification number               |
| `identification_type`   | string / enum | Yes      | Type of identification document or identifier |

#### `identification_number`

The patient's identification number.

Examples:

```text
12345678
```

```text
CR-123456789
```

These values are illustrative. Use the actual identifier supplied by the patient and the corresponding identification type.

#### `identification_type`

The type of identifier being used to retrieve the patient.

The documentation exposes the following values:

| Value                | Description                      |
| -------------------- | -------------------------------- |
| `National ID`        | National identification document |
| `ClientRegistry ID`  | Client Registry identifier       |
| `Birth Notification` | Birth notification identifier    |
| `Birth Certificate`  | Birth certificate identifier     |
| `Alien ID`           | Alien identification document    |

The documentation indicates that two additional values exist but does not expose their names in the retrieved page content. Confirm those values with DHA before implementing them.

**Implementation recommendation:** Prefer `ClientRegistry ID` when the patient already has a known Client Registry identifier. Otherwise, use the appropriate identifier presented by the patient.

### 2.1.3 Sample request

**Example request URL:**

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients?identification_number=12345678&identification_type=National%20ID
```

**Example cURL:**

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients?identification_number=12345678&identification_type=National%20ID' \
  --header 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  --header 'Accept: application/json'
```

**Example JavaScript request:**

```javascript
const baseUrl = "https://ilm-dev.dha.go.ke/uat-middleware/api/v1";

const params = new URLSearchParams({
	identification_number: "12345678",
	identification_type: "National ID",
});

const response = await fetch(`${baseUrl}/patients?${params.toString()}`, {
	method: "GET",
	headers: {
		Authorization: `Bearer ${token}`,
		Accept: "application/json",
	},
});

if (!response.ok) {
	throw new Error(`Patient registry request failed: ${response.status}`);
}

const patient = await response.json();

console.log(patient);
```

### 2.1.4 Response status codes

The documentation lists the following response codes:

| HTTP status | Meaning     | Interpretation                        |
| ----------- | ----------- | ------------------------------------- |
| `200`       | OK          | Patient record retrieved successfully |
| `400`       | Bad Request | Request could not be processed        |

The page does not list `401`, `403`, or `500` for this particular endpoint. Do not assume that the endpoint can never return other HTTP errors at runtime; the table above reflects the documented response codes.

#### HTTP 200 — Successful response

A successful response returns the patient's record.

The documented response contains the following fields.

| Field                            | Type     | Description                                                       |
| -------------------------------- | -------- | ----------------------------------------------------------------- |
| `admission_number`               | string   | Admission number associated with the patient, if available        |
| `admission_remand_number`        | string   | Admission or remand number                                        |
| `agent_id`                       | string   | Agent identifier                                                  |
| `building_house_no`              | string   | Building or house number                                          |
| `citizenship`                    | string   | Patient's citizenship                                             |
| `city`                           | string   | City                                                              |
| `civil_status`                   | string   | Civil or marital status                                           |
| `country`                        | string   | Country                                                           |
| `county`                         | string   | County                                                            |
| `date_of_birth`                  | string   | Patient's date of birth                                           |
| `deceased_datetime`              | string   | Date and time associated with the patient's death, where recorded |
| `dependants`                     | object[] | Registered dependants                                             |
| `disability_category`            | string   | Disability category                                               |
| `disability_cause`               | string   | Cause of disability                                               |
| `disability_subcategory`         | string   | Disability subcategory                                            |
| `domestic_worker_type`           | string   | Domestic worker classification                                    |
| `employer_name`                  | string   | Employer name                                                     |
| `employer_pin`                   | string   | Employer PIN                                                      |
| `employment_type`                | string   | Employment type                                                   |
| `first_name`                     | string   | Patient's first name                                              |
| `gender`                         | string   | Patient's gender                                                  |
| `grade_level`                    | string   | Grade level                                                       |
| `gross_income`                   | number   | Gross income                                                      |
| `gross_income_currency`          | string   | Currency of gross income                                          |
| `id`                             | string   | Registry record identifier                                        |
| `id_serial`                      | string   | Identification serial number                                      |
| `identification_number`          | string   | Patient's identification number                                   |
| `identification_residence`       | string   | Identification residence                                          |
| `identification_type`            | string   | Identification type                                               |
| `is_agent`                       | integer  | Indicates agent status in the returned record                     |
| `kra_pin`                        | string   | KRA PIN                                                           |
| `last_name`                      | string   | Patient's last name                                               |
| `latitude`                       | string   | Latitude                                                          |
| `learning_institution_code`      | string   | Learning institution code                                         |
| `learning_institution_name`      | string   | Learning institution name                                         |
| `longitude`                      | string   | Longitude                                                         |
| `meta`                           | object   | Registry metadata                                                 |
| `middle_name`                    | string   | Patient's middle name                                             |
| `originSystem`                   | object   | Originating system information                                    |
| `other_identifications`          | object[] | Other identification documents associated with the patient        |
| `phone`                          | string   | Patient's phone number                                            |
| `place_of_birth`                 | string   | Place of birth                                                    |
| `postal_address`                 | string   | Postal address                                                    |
| `preferred_primary_care_network` | string   | Preferred primary care network                                    |
| `province_state_country`         | string   | Province, state, or country information                           |
| `resourceType`                   | string   | Resource type                                                     |
| `sub_county`                     | string   | Sub-county                                                        |
| `title`                          | string   | Patient title                                                     |
| `unconfirmed_dependants`         | object[] | Dependants whose records are not confirmed                        |
| `village_estate`                 | string   | Village or estate                                                 |
| `ward`                           | string   | Ward                                                              |
| `zip_code`                       | string   | ZIP or postal code                                                |

#### Nested object: `meta`

The documentation exposes the following properties:

| Field          | Type   | Description               |
| -------------- | ------ | ------------------------- |
| `creationTime` | string | Record creation timestamp |
| `lastUpdated`  | string | Last update timestamp     |
| `source`       | string | Source of the record      |
| `versionId`    | string | Record version identifier |

#### Nested object: `originSystem`

| Field       | Type   | Description                                        |
| ----------- | ------ | -------------------------------------------------- |
| `record_id` | string | Identifier of the record in the originating system |
| `system`    | string | Name or identifier of the originating system       |

#### Nested array: `other_identifications`

Each item contains:

| Field                   | Type   | Description                      |
| ----------------------- | ------ | -------------------------------- |
| `identification_number` | string | Additional identification number |
| `identification_type`   | string | Type of identification           |

#### Nested array: `dependants`

The example response exposes the following structure:

| Field          | Type     | Description                           |
| -------------- | -------- | ------------------------------------- |
| `date_added`   | string   | Date the dependant was added          |
| `relationship` | string   | Relationship to the principal patient |
| `result`       | object[] | Dependant record results              |
| `total`        | number   | Total count                           |

The schema of objects inside `result` is not fully specified by the documentation.

#### Nested array: `unconfirmed_dependants`

The example response exposes these properties:

| Field                       | Type   | Description                        |
| --------------------------- | ------ | ---------------------------------- |
| `agent`                     | string | Agent information                  |
| `citizenship`               | string | Citizenship                        |
| `county`                    | string | County                             |
| `date_of_birth`             | string | Date of birth                      |
| `email`                     | string | Email address                      |
| `first_name`                | string | First name                         |
| `gender`                    | string | Gender                             |
| `id`                        | string | Record identifier                  |
| `identification_number`     | string | Identification number              |
| `identification_type`       | string | Identification type                |
| `last_name`                 | string | Last name                          |
| `learning_institution_code` | string | Learning institution code          |
| `learning_institution_name` | string | Learning institution name          |
| `middle_name`               | string | Middle name                        |
| `phone`                     | string | Phone number                       |
| `related_to`                | string | Person the dependant is related to |
| `relationship`              | string | Relationship                       |
| `sub_county`                | string | Sub-county                         |

### 2.1.5 Sample HTTP 200 response

The following is based on the example JSON structure published in the DHA documentation. Placeholder values are retained where the documentation uses placeholders.

```json
{
	"admission_number": "admission_number",
	"admission_remand_number": "admission_remand_number",
	"agent_id": "agent_id",
	"building_house_no": "building_house_no",
	"citizenship": "citizenship",
	"city": "city",
	"civil_status": "civil_status",
	"country": "country",
	"county": "county",
	"date_of_birth": "date_of_birth",
	"deceased_datetime": "deceased_datetime",
	"dependants": [
		{
			"date_added": "date_added",
			"relationship": "relationship",
			"result": [{}],
			"total": 0
		}
	],
	"disability_category": "disability_category",
	"disability_cause": "disability_cause",
	"disability_subcategory": "disability_subcategory",
	"domestic_worker_type": "domestic_worker_type",
	"employer_name": "employer_name",
	"employer_pin": "employer_pin",
	"employment_type": "employment_type",
	"first_name": "first_name",
	"gender": "gender",
	"grade_level": "grade_level",
	"gross_income": 0,
	"gross_income_currency": "gross_income_currency",
	"id": "id",
	"id_serial": "id_serial",
	"identification_number": "identification_number",
	"identification_residence": "identification_residence",
	"identification_type": "identification_type",
	"is_agent": 0,
	"kra_pin": "kra_pin",
	"last_name": "last_name",
	"latitude": "latitude",
	"learning_institution_code": "learning_institution_code",
	"learning_institution_name": "learning_institution_name",
	"longitude": "longitude",
	"meta": {
		"creationTime": "creationTime",
		"lastUpdated": "lastUpdated",
		"source": "source",
		"versionId": "versionId"
	},
	"middle_name": "middle_name",
	"originSystem": {
		"record_id": "record_id",
		"system": "system"
	},
	"other_identifications": [
		{
			"identification_number": "identification_number",
			"identification_type": "National ID"
		}
	],
	"phone": "phone",
	"place_of_birth": "place_of_birth",
	"postal_address": "postal_address",
	"preferred_primary_care_network": "preferred_primary_care_network",
	"province_state_country": "province_state_country",
	"resourceType": "resourceType",
	"sub_county": "sub_county",
	"title": "title",
	"unconfirmed_dependants": [
		{
			"agent": "agent",
			"citizenship": "citizenship",
			"county": "county",
			"date_of_birth": "date_of_birth",
			"email": "email",
			"first_name": "first_name",
			"gender": "gender",
			"id": "id",
			"identification_number": "identification_number",
			"identification_type": "identification_type",
			"last_name": "last_name",
			"learning_institution_code": "learning_institution_code",
			"learning_institution_name": "learning_institution_name",
			"middle_name": "middle_name",
			"phone": "phone",
			"related_to": "related_to",
			"relationship": "relationship",
			"sub_county": "sub_county"
		}
	],
	"village_estate": "village_estate",
	"ward": "ward",
	"zip_code": "zip_code"
}
```

### 2.1.6 HTTP 400 — Bad Request

The documentation lists HTTP `400` as a possible response.

A bad request can indicate that the submitted request could not be processed. For this endpoint, validate the following before making the request:

- `identification_number` is present.
- `identification_type` is present.
- `identification_type` uses a supported enum value.
- Query parameters are correctly URL-encoded.
- The identifier corresponds to the selected identification type.

**Important:** The documentation does not publish a concrete HTTP 400 JSON response schema or example body for this endpoint.

Do not assume the error response will have a particular structure. Capture the HTTP status and safely retain the response body for diagnosis.

---

# 3. Health Worker Registry

## 3.1 Get Practitioner's Record

**Purpose:** Retrieve a practitioner's record from the Health Worker Registry.

**HTTP method:** `GET`

**Endpoint:**

```http
GET /professionals
```

**Complete UAT URL:**

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1/professionals
```

**Authentication:**

```http
Authorization: Bearer <token>
```

### 3.1.1 What this endpoint does

The Health Worker Registry endpoint retrieves a healthcare practitioner's registration and professional information.

The endpoint can be used by an integrated HMIS to:

- Verify the identity of a healthcare practitioner.
- Retrieve a practitioner's registration information.
- Retrieve the regulator associated with the practitioner.
- Retrieve professional membership information.
- Retrieve licensing information.
- Retrieve the practitioner's professional discipline and cadre.
- Retrieve specialty and subspecialty information.
- Retrieve professional contact information.
- Support verification of practitioners before associating them with clinical activities.

The documentation recommends using the practitioner's **registration number** as the preferred identifier.

This endpoint is particularly relevant to facility staff registration, practitioner verification, and workflows that need to associate clinical records or services with a registered healthcare professional.

### 3.1.2 Request parameters

The endpoint documents three query parameters.

| Parameter               | Type          | Required            | Description                          |
| ----------------------- | ------------- | ------------------- | ------------------------------------ |
| `identification_number` | string        | Yes                 | Practitioner's identification number |
| `identification_type`   | string / enum | Yes                 | Type of practitioner identifier      |
| `regulator`             | string / enum | Not marked required | Regulatory body                      |

#### `identification_number`

The practitioner's identification number.

The documentation recommends using the registration number.

Example:

```text
REG-123456
```

This is illustrative only.

#### `identification_type`

The documentation exposes the following allowed values:

| Value                 | Description                      |
| --------------------- | -------------------------------- |
| `registration_number` | Professional registration number |
| `National ID`         | National identification number   |
| `Alien ID`            | Alien identification number      |
| `Refugee ID`          | Refugee identification number    |

**Recommendation:** Use `registration_number` when the practitioner's professional registration number is available.

#### `regulator`

The regulatory body associated with the practitioner's registration.

The documentation lists these values:

| Value   | Regulatory body                                  |
| ------- | ------------------------------------------------ |
| `KMPDC` | Kenya Medical Practitioners and Dentists Council |
| `COC`   | Clinical Officers Council                        |
| `NCK`   | Nursing Council of Kenya                         |
| `PPB`   | Pharmacy and Poisons Board                       |

The documentation describes this parameter as an enum but does not explicitly mark it as required.

For reliable implementation, confirm with DHA whether it is mandatory for every identification type or only required in certain lookup scenarios.

### 3.1.3 Sample request

**Example URL:**

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1/professionals?identification_number=REG-123456&identification_type=registration_number&regulator=KMPDC
```

**Example cURL:**

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/professionals?identification_number=REG-123456&identification_type=registration_number&regulator=KMPDC' \
  --header 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  --header 'Accept: application/json'
```

**Example JavaScript request:**

```javascript
const baseUrl = "https://ilm-dev.dha.go.ke/uat-middleware/api/v1";

const params = new URLSearchParams({
	identification_number: "REG-123456",
	identification_type: "registration_number",
	regulator: "KMPDC",
});

const response = await fetch(`${baseUrl}/professionals?${params.toString()}`, {
	method: "GET",
	headers: {
		Authorization: `Bearer ${token}`,
		Accept: "application/json",
	},
});

if (!response.ok) {
	throw new Error(`Practitioner registry request failed: ${response.status}`);
}

const practitioner = await response.json();

console.log(practitioner);
```

### 3.1.4 Response status codes

The documentation lists the following response codes:

| HTTP status | Meaning               | Interpretation                                      |
| ----------- | --------------------- | --------------------------------------------------- |
| `200`       | OK                    | Practitioner record retrieved successfully          |
| `400`       | Bad Request           | The request could not be processed                  |
| `401`       | Unauthorized          | Authentication is missing, invalid, or not accepted |
| `403`       | Forbidden             | The request is not permitted                        |
| `500`       | Internal Server Error | An internal server-side error occurred              |

### 3.1.5 HTTP 200 — Successful response

The documented successful response has a top-level `message` object.

```text
Response
└── message
    ├── contacts
    ├── identifiers
    ├── licenses[]
    ├── membership
    └── professional_details
```

The `message` object contains the practitioner's information.

#### Top-level response schema

| Field     | Type   | Description         |
| --------- | ------ | ------------------- |
| `message` | object | Practitioner record |

#### Nested object: `message.contacts`

| Field            | Type   | Description                   |
| ---------------- | ------ | ----------------------------- |
| `email`          | string | Practitioner's email address  |
| `phone`          | string | Practitioner's phone number   |
| `postal_address` | string | Practitioner's postal address |

#### Nested object: `message.identifiers`

| Field                   | Type   | Description                           |
| ----------------------- | ------ | ------------------------------------- |
| `client_registry_id`    | string | Associated Client Registry identifier |
| `identification_number` | string | Practitioner's identification number  |
| `identification_type`   | string | Type of identification                |
| `student_id`            | string | Student identifier, where applicable  |

#### Nested array: `message.licenses`

Each license item contains:

| Field                   | Type   | Description                |
| ----------------------- | ------ | -------------------------- |
| `external_reference_id` | string | External license reference |
| `id`                    | string | License record identifier  |
| `license_end`           | string | License end date           |
| `license_start`         | string | License start date         |
| `license_type`          | string | License type               |

The documentation does not explicitly specify the date format. Confirm the format from actual responses before implementing date parsing.

#### Nested object: `message.membership`

| Field                   | Type    | Description                                        |
| ----------------------- | ------- | -------------------------------------------------- |
| `external_reference_id` | string  | External membership reference                      |
| `first_name`            | string  | Practitioner's first name                          |
| `full_name`             | string  | Practitioner's full name                           |
| `gender`                | string  | Practitioner's gender                              |
| `id`                    | string  | Membership record identifier                       |
| `is_active`             | integer | Membership active status as represented by the API |
| `last_name`             | string  | Practitioner's last name                           |
| `licensing_body`        | string  | Licensing body                                     |
| `middle_name`           | string  | Practitioner's middle name                         |
| `registration_id`       | string  | Registration identifier                            |
| `specialty`             | string  | Specialty                                          |

**Implementation note:** The documentation uses an integer for `is_active`, with `0` in its sample. Do not automatically convert this field to a boolean in the API transport schema without confirming the actual response values.

#### Nested object: `message.professional_details`

| Field                        | Type   | Description                   |
| ---------------------------- | ------ | ----------------------------- |
| `discipline_name`            | string | Professional discipline       |
| `educational_qualifications` | string | Educational qualifications    |
| `practice_type`              | string | Type of professional practice |
| `professional_cadre`         | string | Professional cadre            |
| `specialty`                  | string | Specialty                     |
| `subspecialty`               | string | Subspecialty                  |

### 3.1.6 Sample HTTP 200 response

The following is the response structure published in the DHA documentation.

```json
{
	"message": {
		"contacts": {
			"email": "email",
			"phone": "phone",
			"postal_address": "postal_address"
		},
		"identifiers": {
			"client_registry_id": "client_registry_id",
			"identification_number": "identification_number",
			"identification_type": "identification_type",
			"student_id": "student_id"
		},
		"licenses": [
			{
				"external_reference_id": "external_reference_id",
				"id": "id",
				"license_end": "license_end",
				"license_start": "license_start",
				"license_type": "license_type"
			}
		],
		"membership": {
			"external_reference_id": "external_reference_id",
			"first_name": "first_name",
			"full_name": "full_name",
			"gender": "gender",
			"id": "id",
			"is_active": 0,
			"last_name": "last_name",
			"licensing_body": "licensing_body",
			"middle_name": "middle_name",
			"registration_id": "registration_id",
			"specialty": "specialty"
		},
		"professional_details": {
			"discipline_name": "discipline_name",
			"educational_qualifications": "educational_qualifications",
			"practice_type": "practice_type",
			"professional_cadre": "professional_cadre",
			"specialty": "specialty",
			"subspecialty": "subspecialty"
		}
	}
}
```

### 3.1.7 HTTP 400 — Bad Request

The documentation lists HTTP `400`.

Potential request validation issues to investigate include:

- Missing `identification_number`.
- Missing `identification_type`.
- Unsupported identification type.
- Invalid regulator value.
- Incorrect query parameter encoding.
- Identifier and regulator combination not accepted by the registry.

The documentation does not publish a specific 400 response body.

### 3.1.8 HTTP 401 — Unauthorized

The documentation lists HTTP `401`.

This response indicates that the request was not authenticated successfully.

Check:

- Whether the `Authorization` header is present.
- Whether the Bearer token is valid.
- Whether the token has expired.
- Whether the token was issued for the expected environment.
- Whether the token is being sent in the correct format.

Expected header format:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

The exact error response JSON is not documented on the endpoint page.

### 3.1.9 HTTP 403 — Forbidden

The documentation lists HTTP `403`.

This indicates that the request is not permitted.

Investigate:

- Whether the application has access to the practitioner registry.
- Whether the token is associated with the expected application or tenant.
- Whether the required API permissions have been granted.
- Whether the requested operation is permitted in the current environment.

The exact response body is not documented.

### 3.1.10 HTTP 500 — Internal Server Error

The documentation lists HTTP `500`.

This indicates an internal server-side failure.

Recommended handling:

1. Record the HTTP status.
2. Retain the response body for technical investigation.
3. Record a timestamp and request correlation information if supplied.
4. Avoid repeatedly retrying a request without a backoff strategy.
5. Retry only where appropriate and where the operation is safe to repeat.

The endpoint is a GET request, but repeated calls should still be controlled to avoid unnecessary load.

The documentation does not publish the exact 500 response body.

---

# 4. Facility Registry

## 4.1 Get Facility's Record

**Purpose:** Retrieve a facility's record from the Facility Registry.

**HTTP method:** `GET`

**Endpoint:**

```http
GET /facilities/search
```

**Complete UAT URL:**

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1/facilities/search
```

**Authentication:**

```http
Authorization: Bearer <token>
```

### 4.1.1 What this endpoint does

The Facility Registry endpoint retrieves a healthcare facility's registered information.

An integrated HMIS can use it to:

- Look up a healthcare facility by an identifier.
- Look up a facility using its name.
- Retrieve the facility's official name.
- Retrieve its Facility Registry code.
- Retrieve its facility identification code.
- Retrieve its registration and license information.
- Retrieve its facility type and KEPH level.
- Retrieve its regulatory body.
- Retrieve facility contact information.
- Retrieve facility ownership information.
- Retrieve facility address and geographical coordinates.
- Retrieve bed capacity information.
- Retrieve facility administrator information.
- Retrieve SHA contract status and contracted services.
- Retrieve operational status information.

This endpoint is useful when validating a facility's identity and retrieving authoritative facility information for use in an HMIS or other integrated healthcare application.

For example, an application can use it to confirm a facility's registered identity before associating facility-specific transactions with that facility.

### 4.1.2 Request parameters

The endpoint documents three query parameters.

| Parameter         | Type          | Required            | Description                    |
| ----------------- | ------------- | ------------------- | ------------------------------ |
| `identifier`      | string        | Not marked required | Facility identification number |
| `identifier-type` | string / enum | Not marked required | Type of facility identifier    |
| `name`            | string        | Not marked required | Facility name                  |

The documentation does not mark these parameters as required.

It also does not explicitly define whether at least one of them must be supplied, or whether combinations of them are supported. Confirm the exact search rules with DHA.

#### `identifier`

A facility identification number.

The identifier may be interpreted according to the supplied `identifier-type`.

#### `identifier-type`

The documentation exposes these values:

| Value                 | Description                     |
| --------------------- | ------------------------------- |
| `mfl`                 | Master Facility List identifier |
| `license-number`      | Facility license number         |
| `fr-code`             | Facility Registry code          |
| `registration-number` | Facility registration number    |
| `fid`                 | Facility identifier             |

Use the identifier type that corresponds to the identifier being submitted.

#### `name`

The facility's name.

Example:

```text
Example Health Centre
```

This is an illustrative value, not an actual facility record.

### 4.1.3 Sample request: search by Facility Registry code

**Example URL:**

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1/facilities/search?identifier=FAC-12345&identifier-type=fr-code
```

**cURL:**

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/facilities/search?identifier=FAC-12345&identifier-type=fr-code' \
  --header 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  --header 'Accept: application/json'
```

### 4.1.4 Sample request: search by facility name

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1/facilities/search?name=Example%20Health%20Centre
```

**cURL:**

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/facilities/search?name=Example%20Health%20Centre' \
  --header 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  --header 'Accept: application/json'
```

### 4.1.5 Sample request: search by license number

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1/facilities/search?identifier=LIC-12345&identifier-type=license-number
```

**cURL:**

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/facilities/search?identifier=LIC-12345&identifier-type=license-number' \
  --header 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  --header 'Accept: application/json'
```

All identifiers above are illustrative.

### 4.1.6 JavaScript request

```javascript
const baseUrl = "https://ilm-dev.dha.go.ke/uat-middleware/api/v1";

const params = new URLSearchParams({
	identifier: "FAC-12345",
	"identifier-type": "fr-code",
});

const response = await fetch(
	`${baseUrl}/facilities/search?${params.toString()}`,
	{
		method: "GET",
		headers: {
			Authorization: `Bearer ${token}`,
			Accept: "application/json",
		},
	},
);

if (!response.ok) {
	throw new Error(`Facility registry request failed: ${response.status}`);
}

const facility = await response.json();

console.log(facility);
```

### 4.1.7 Response status codes

The documentation lists the following response codes:

| HTTP status | Meaning               | Interpretation                         |
| ----------- | --------------------- | -------------------------------------- |
| `200`       | OK                    | Facility record retrieved successfully |
| `400`       | Bad Request           | Request could not be processed         |
| `401`       | Unauthorized          | Authentication failed or is missing    |
| `403`       | Forbidden             | Request is not permitted               |
| `500`       | Internal Server Error | Internal server-side failure           |

### 4.1.8 HTTP 200 — Successful response

The successful response returns a facility record.

The documented top-level fields are:

| Field                             | Type     | Description                                            |
| --------------------------------- | -------- | ------------------------------------------------------ |
| `SHAOperationStatus`              | object   | SHA operational status information                     |
| `address`                         | object   | Facility address and location                          |
| `bedOccupancy`                    | object   | Facility bed capacity information                      |
| `facilityAdministratorEmail`      | string   | Facility administrator's email                         |
| `facilityAdministratorIdentifier` | string   | Facility administrator's identifier                    |
| `facilityAdministratorName`       | string   | Facility administrator's name                          |
| `facilityAdministratorPhone`      | string   | Facility administrator's phone                         |
| `facilityEmail`                   | string   | Facility email                                         |
| `facilityLicenseEndDate`          | string   | Facility license end date                              |
| `facilityLicenseStartDate`        | string   | Facility license start date                            |
| `facilityLicenseStatus`           | string   | Facility license status                                |
| `facilityOwnership`               | string   | Facility ownership                                     |
| `facilityPhoneNumber`             | string   | Facility phone number                                  |
| `facilityType`                    | string   | Facility type                                          |
| `fidCode`                         | string   | Facility identification code                           |
| `frCode`                          | string   | Facility Registry code                                 |
| `isHub`                           | boolean  | Indicates whether the facility is a hub                |
| `kephLevel`                       | string   | KEPH facility level                                    |
| `licenseNumber`                   | string   | Facility license number                                |
| `officialName`                    | string   | Official facility name                                 |
| `pcnCode`                         | string   | Primary Care Network code                              |
| `registrationNumber`              | string   | Facility registration number                           |
| `regulatoryBody`                  | string   | Regulatory body                                        |
| `regulatoryOperationalStatus`     | object   | Regulatory operational status information              |
| `shaConstractEndDate`             | string   | SHA contract end date, using the spelling in the API   |
| `shaConstractStartDate`           | string   | SHA contract start date, using the spelling in the API |
| `shaContractStatus`               | string   | SHA contract status                                    |
| `shaContractedServices`           | string[] | Services contracted under SHA                          |
| `uuid`                            | string   | Facility UUID                                          |

**Important:** The property names `shaConstractEndDate` and `shaConstractStartDate` are reproduced exactly as shown in the documentation. They appear to contain a spelling inconsistency. Do not silently rename them in the API integration layer.

### 4.1.9 Nested object: `SHAOperationStatus`

The example response exposes:

| Field                          | Type   | Description                       |
| ------------------------------ | ------ | --------------------------------- |
| `earliestReinstatementDate`    | string | Earliest reinstatement date       |
| `operationalStatus`            | string | Operational status                |
| `operationalStatusReason`      | string | Reason for the operational status |
| `reinstatementDate`            | string | Reinstatement date                |
| `reinstatementRecommendations` | string | Reinstatement recommendations     |
| `suspensionDate`               | string | Suspension date                   |
| `suspensionReason`             | string | Reason for suspension             |

The endpoint schema also exposes a separate `regulatoryOperationalStatus` object with the same fields in its example.

Do not assume that `SHAOperationStatus` and `regulatoryOperationalStatus` are interchangeable. Preserve both properties as separate fields.

### 4.1.10 Nested object: `address`

| Field              | Type   | Description       |
| ------------------ | ------ | ----------------- |
| `constituency`     | string | Constituency      |
| `country`          | string | Country           |
| `county`           | string | County            |
| `countyCode`       | string | County code       |
| `latitude`         | string | Latitude          |
| `longitude`        | string | Longitude         |
| `physicalLocation` | string | Physical location |
| `postalAddress`    | string | Postal address    |
| `subCounty`        | string | Sub-county        |
| `subCountyCode`    | string | Sub-county code   |
| `town`             | string | Town              |
| `ward`             | string | Ward              |

### 4.1.11 Nested object: `bedOccupancy`

| Field          | Type   | Description                         |
| -------------- | ------ | ----------------------------------- |
| `dialysisBeds` | number | Number of dialysis beds             |
| `hduBeds`      | number | Number of High Dependency Unit beds |
| `icuBeds`      | number | Number of Intensive Care Unit beds  |
| `normalBeds`   | number | Number of normal inpatient beds     |
| `numberOfCots` | number | Number of cots                      |
| `totalBeds`    | number | Total bed capacity                  |

The documentation's example uses numeric values for all these fields.

### 4.1.12 Sample HTTP 200 response

The following JSON is based on the example response published by DHA.

```json
{
	"SHAOperationStatus": {
		"earliestReinstatementDate": "earliestReinstatementDate",
		"operationalStatus": "operationalStatus",
		"operationalStatusReason": "operationalStatusReason",
		"reinstatementDate": "reinstatementDate",
		"reinstatementRecommendations": "reinstatementRecommendations",
		"suspensionDate": "suspensionDate",
		"suspensionReason": "suspensionReason"
	},
	"address": {
		"constituency": "constituency",
		"country": "country",
		"county": "county",
		"countyCode": "countyCode",
		"latitude": "latitude",
		"longitude": "longitude",
		"physicalLocation": "physicalLocation",
		"postalAddress": "postalAddress",
		"subCounty": "subCounty",
		"subCountyCode": "subCountyCode",
		"town": "town",
		"ward": "ward"
	},
	"bedOccupancy": {
		"dialysisBeds": 0,
		"hduBeds": 0,
		"icuBeds": 0,
		"normalBeds": 0,
		"numberOfCots": 0,
		"totalBeds": 0
	},
	"facilityAdministratorEmail": "facilityAdministratorEmail",
	"facilityAdministratorIdentifier": "facilityAdministratorIdentifier",
	"facilityAdministratorName": "facilityAdministratorName",
	"facilityAdministratorPhone": "facilityAdministratorPhone",
	"facilityEmail": "facilityEmail",
	"facilityLicenseEndDate": "facilityLicenseEndDate",
	"facilityLicenseStartDate": "facilityLicenseStartDate",
	"facilityLicenseStatus": "facilityLicenseStatus",
	"facilityOwnership": "facilityOwnership",
	"facilityPhoneNumber": "facilityPhoneNumber",
	"facilityType": "facilityType",
	"fidCode": "fidCode",
	"frCode": "frCode",
	"isHub": true,
	"kephLevel": "kephLevel",
	"licenseNumber": "licenseNumber",
	"officialName": "officialName",
	"pcnCode": "pcnCode",
	"registrationNumber": "registrationNumber",
	"regulatoryBody": "regulatoryBody",
	"regulatoryOperationalStatus": {
		"earliestReinstatementDate": "earliestReinstatementDate",
		"operationalStatus": "operationalStatus",
		"operationalStatusReason": "operationalStatusReason",
		"reinstatementDate": "reinstatementDate",
		"reinstatementRecommendations": "reinstatementRecommendations",
		"suspensionDate": "suspensionDate",
		"suspensionReason": "suspensionReason"
	},
	"shaConstractEndDate": "shaConstractEndDate",
	"shaConstractStartDate": "shaConstractStartDate",
	"shaContractStatus": "shaContractStatus",
	"shaContractedServices": ["string"],
	"uuid": "uuid"
}
```

### 4.1.13 HTTP 400 — Bad Request

The documentation lists HTTP `400`.

Possible request issues to investigate:

- Incorrect identifier value.
- Unsupported `identifier-type`.
- Incorrect spelling of the query parameter.
- Invalid query parameter encoding.
- Invalid combination of identifier and identifier type.
- A search request that does not meet the API's required search criteria.

The documentation does not specify a concrete 400 response JSON body.

### 4.1.14 HTTP 401 — Unauthorized

The documentation lists HTTP `401`.

Check:

- The presence of the Bearer token.
- Token validity.
- Token expiry.
- Correct environment.
- Correct authorization header format.

Expected format:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

The exact error response schema is not documented.

### 4.1.15 HTTP 403 — Forbidden

The documentation lists HTTP `403`.

Investigate whether:

- The application is authorized to access the Facility Registry.
- The token belongs to the expected application.
- The required API access has been granted.
- The requested registry operation is permitted.

The exact response body is not documented.

### 4.1.16 HTTP 500 — Internal Server Error

The documentation lists HTTP `500`.

This indicates a server-side error.

Recommended handling:

- Capture the status code.
- Preserve the response body for diagnosis.
- Record the request timestamp.
- Capture any request or trace identifier if returned.
- Apply controlled retries where appropriate.
- Avoid retry loops.

The endpoint documentation does not define the exact HTTP 500 response structure.

---

# 5. Cross-Endpoint Comparison

## 5.1 Comparison of request parameters

| Feature                   | Client Registry         | Health Worker Registry  | Facility Registry    |
| ------------------------- | ----------------------- | ----------------------- | -------------------- |
| Endpoint                  | `/patients`             | `/professionals`        | `/facilities/search` |
| Method                    | GET                     | GET                     | GET                  |
| Identifier parameter      | `identification_number` | `identification_number` | `identifier`         |
| Identifier type parameter | `identification_type`   | `identification_type`   | `identifier-type`    |
| Additional parameter      | None documented         | `regulator`             | `name`               |
| JSON request body         | None                    | None                    | None                 |
| Authentication            | Bearer token            | Bearer token            | Bearer token         |

## 5.2 Comparison of documented HTTP response codes

| HTTP status | Client Registry | Health Worker Registry | Facility Registry |
| ----------- | --------------: | ---------------------: | ----------------: |
| `200`       |             Yes |                    Yes |               Yes |
| `400`       |             Yes |                    Yes |               Yes |
| `401`       |      Not listed |                    Yes |               Yes |
| `403`       |      Not listed |                    Yes |               Yes |
| `500`       |      Not listed |                    Yes |               Yes |

This table reflects the status codes explicitly displayed on the three endpoint pages. It should not be treated as a guarantee that undocumented statuses can never occur.

## 5.3 Comparison of returned data

| Data category              | Client Registry     | Health Worker Registry                 | Facility Registry                 |
| -------------------------- | ------------------- | -------------------------------------- | --------------------------------- |
| Personal identity          | Yes                 | Yes                                    | No                                |
| Names                      | Yes                 | Yes                                    | Facility name                     |
| Identification information | Yes                 | Yes                                    | Facility identifiers              |
| Contact information        | Yes                 | Yes                                    | Yes                               |
| Address information        | Yes                 | Postal address                         | Yes                               |
| Registration information   | Patient identifiers | Professional registration and licenses | Facility registration and license |
| Professional specialty     | No                  | Yes                                    | No                                |
| Facility type              | No                  | No                                     | Yes                               |
| KEPH level                 | No                  | No                                     | Yes                               |
| Bed capacity               | No                  | No                                     | Yes                               |
| SHA contract information   | No                  | No                                     | Yes                               |
| Dependants                 | Yes                 | No                                     | No                                |

---

# 6. Recommended Integration Workflows

The following workflows are implementation recommendations based on the purpose and data exposed by the three APIs. They are not additional API operations documented by DHA.

## 6.1 Patient registration and identity verification

A typical patient registration workflow can be structured as follows:

1. A patient arrives at the facility.
2. Registration staff collect the patient's identification number.
3. Staff select the corresponding identification type.
4. The HMIS sends a request to the Client Registry endpoint.
5. The HMIS receives the registry record.
6. The HMIS presents the returned demographic information for review.
7. Staff confirm that the record belongs to the patient.
8. The application either links the registry identity to an existing local patient or continues with the appropriate registration workflow.

Example:

```text
Patient presents identification
          |
          v
Collect identification number
          |
          v
Select identification type
          |
          v
GET /patients
          |
          v
Receive Client Registry record
          |
          v
Review demographic information
          |
          v
Match or link local patient record
```

### Important patient-matching considerations

Do not automatically merge two local patient records merely because the names match.

Use appropriate identity matching and review procedures. Names can be duplicated, misspelled, or represented differently across systems.

Potential matching attributes include:

- Client Registry identifier.
- Identification number.
- Identification type.
- Full name.
- Date of birth.
- Gender.

The registry's identifier should be retained as an external identity reference in the local system where appropriate.

### Deceased patient consideration

The Client Registry response includes:

```json
{
	"deceased_datetime": "deceased_datetime"
}
```

This field should be handled carefully.

A non-empty deceased date is potentially important for patient safety and record reconciliation. The integration should not silently ignore it.

However, confirm the exact meaning, nullability, and date format with DHA before enforcing application-level restrictions based on this field.

## 6.2 Healthcare practitioner verification

A typical practitioner verification workflow:

1. An administrator enters a practitioner's registration number.
2. The administrator selects the appropriate regulator.
3. The HMIS calls the Health Worker Registry.
4. The HMIS receives the practitioner record.
5. The application displays the practitioner's identity and professional information.
6. The administrator verifies that the record corresponds to the person being registered.
7. The HMIS stores the registry reference and relevant practitioner details.

Example:

```text
Administrator enters registration number
                |
                v
Select regulator
                |
                v
GET /professionals
                |
                v
Receive practitioner record
                |
                v
Review membership and licenses
                |
                v
Review professional details
                |
                v
Associate verified practitioner
with local staff record
```

### Practitioner information worth retaining

Depending on the application's data model and the permitted use of registry data, useful fields include:

- `client_registry_id`
- `identification_number`
- `identification_type`
- `registration_id`
- `licensing_body`
- `full_name`
- `specialty`
- `professional_cadre`
- `discipline_name`
- `practice_type`
- `licenses`

### License verification

The response contains a `licenses` array.

This means the response may represent more than one license record.

Do not assume that the first item in the array is necessarily the current or most relevant license.

The application should inspect the available license dates and types and establish the correct validation rules with the relevant regulator or DHA.

The documentation does not define the complete business rules for determining whether a practitioner is currently authorized to perform a particular activity.

## 6.3 Facility verification

A typical facility verification workflow:

1. An administrator enters a facility identifier or facility name.
2. The HMIS chooses the appropriate search parameter.
3. The HMIS calls the Facility Registry.
4. The HMIS receives the facility record.
5. The application displays the official name, registration information, and facility characteristics.
6. An administrator verifies that the returned facility is the intended facility.
7. The HMIS stores the facility registry identifiers and relevant information.

Example:

```text
Administrator enters facility identifier
                |
                v
Select identifier type
                |
                v
GET /facilities/search
                |
                v
Receive facility record
                |
                v
Review facility identity
                |
                v
Review license and regulatory status
                |
                v
Review SHA contract information
                |
                v
Associate facility registry reference
```

### Facility information worth retaining

Useful fields include:

- `uuid`
- `frCode`
- `fidCode`
- `officialName`
- `registrationNumber`
- `licenseNumber`
- `facilityType`
- `kephLevel`
- `facilityOwnership`
- `facilityLicenseStatus`
- `regulatoryBody`
- `shaContractStatus`
- `shaContractedServices`
- `pcnCode`
- `address`

### Facility license and SHA contract are different concepts

The response exposes separate properties for facility licensing and SHA contracting.

For example:

```json
{
	"facilityLicenseStatus": "facilityLicenseStatus",
	"shaContractStatus": "shaContractStatus",
	"shaContractedServices": ["string"]
}
```

These properties should remain separate in the local data model.

A facility's license status and its SHA contract status represent different aspects of the facility's regulatory and contractual information.

Do not infer that a facility is SHA-contracted merely because it has a valid facility license.

Similarly, do not infer that a facility is operational merely because a SHA contract exists.

### Facility operational status

The response exposes:

- `SHAOperationStatus`
- `regulatoryOperationalStatus`

These objects provide information about operational status, suspension, and reinstatement.

Where this information is used for facility onboarding or validation, preserve the source data and confirm the authoritative business rules with DHA.

---

# 7. Error Handling Recommendations

The documentation provides status codes but does not publish complete error-response schemas for every endpoint.

For this reason, the integration should not assume that every error response contains a particular property such as `message`, `error`, or `details`.

A safe HTTP handling approach is:

```javascript
async function handleRegistryResponse(response) {
	const responseText = await response.text();

	let data = null;

	if (responseText.length > 0) {
		try {
			data = JSON.parse(responseText);
		} catch {
			data = responseText;
		}
	}

	if (!response.ok) {
		throw new Error(`Registry request failed with HTTP ${response.status}`);
	}

	return data;
}
```

This example preserves the ability to inspect a response even when it is not valid JSON.

In production, use a typed error class that retains:

- HTTP status.
- Response body.
- Endpoint.
- Request method.
- Request timestamp.
- Correlation or trace identifier, if supplied.

Avoid exposing raw upstream error responses directly to end users.

## 7.1 Suggested error-handling matrix

| HTTP status | Suggested application behaviour                                      |
| ----------- | -------------------------------------------------------------------- |
| `200`       | Parse and validate the successful response                           |
| `400`       | Report an invalid or unprocessable request; inspect parameters       |
| `401`       | Investigate token validity and authentication                        |
| `403`       | Investigate permissions and application access                       |
| `500`       | Report a temporary upstream failure and apply controlled retry logic |

Only handle statuses that are relevant to the endpoint and the actual response received.

## 7.2 Retry strategy

A practical approach:

- Do not automatically retry a `400` response without changing the request.
- Do not repeatedly retry a `401` response with the same invalid token.
- Do not repeatedly retry a `403` response without resolving access permissions.
- Consider bounded retries for transient server failures.
- Use exponential backoff and a maximum retry count.
- Avoid retrying indefinitely.

Although these endpoints use GET, rate limits and upstream load still matter.

---

# 8. Data Modelling and Validation Recommendations

These recommendations are intended for a typed integration layer.

## 8.1 Preserve API field names at the transport boundary

The API uses different naming conventions:

- Client Registry: predominantly `snake_case`.
- Health Worker Registry: a mixture of `snake_case` and nested objects.
- Facility Registry: predominantly `camelCase`.

Keep the original field names in the API response schemas.

If the application uses a different naming convention internally, transform the data in a separate mapping layer.

For example:

```text
DHA API response
      |
      v
Zod response validation
      |
      v
Typed registry DTO
      |
      v
Application-specific mapping
      |
      v
Local database model
```

This keeps the external API contract separate from the internal application model.

## 8.2 Do not assume all fields are mandatory

The documentation lists many response properties but does not provide a complete nullability contract.

A field being listed in the schema does not necessarily establish that it will always contain a non-null value.

For example, a patient may not have:

- A middle name.
- A KRA PIN.
- A learning institution.
- A postal address.
- An employer.
- Dependants.

Similarly, a facility may not have all administrator contact details populated.

Use appropriate optional and nullable handling in the response schemas, then refine those definitions using actual UAT responses.

## 8.3 Preserve identifiers as strings

Identification numbers, registry identifiers, facility codes, and registration numbers should generally be treated as strings.

Do not convert them to numbers simply because they contain digits.

This avoids losing leading zeros and preserves identifiers that may contain letters or special characters.

Examples:

```typescript
type PatientRegistryLookup = {
	identification_number: string;
	identification_type: string;
};

type PractitionerRegistryLookup = {
	identification_number: string;
	identification_type: string;
	regulator?: string;
};

type FacilityRegistryLookup = {
	identifier?: string;
	"identifier-type"?: string;
	name?: string;
};
```

## 8.4 Treat date values carefully

The documentation represents date-related values as strings.

Examples:

- Patient `date_of_birth`.
- Patient `deceased_datetime`.
- Practitioner `license_start`.
- Practitioner `license_end`.
- Facility `facilityLicenseStartDate`.
- Facility `facilityLicenseEndDate`.
- Facility SHA contract dates.
- Facility operational suspension and reinstatement dates.

The endpoint pages do not establish a complete date-format contract.

Do not assume every date is ISO 8601 without validating actual responses.

## 8.5 Validate nested objects independently

The response structures contain nested objects and arrays.

Examples:

- Patient `dependants`.
- Patient `other_identifications`.
- Patient `unconfirmed_dependants`.
- Practitioner `licenses`.
- Facility `address`.
- Facility `bedOccupancy`.
- Facility `SHAOperationStatus`.

Validate these structures independently rather than accepting arbitrary unvalidated objects throughout the application.

---

# 9. TypeScript Integration Examples

The following examples demonstrate how an application could call the endpoints with typed inputs and a shared HTTP client.

They are implementation examples, not official DHA SDK code.

## 9.1 Shared HTTP helper

```typescript
const DHA_BASE_URL = "https://ilm-dev.dha.go.ke/uat-middleware/api/v1";

type RegistryRequestOptions = {
	token: string;
	path: string;
	params?: Record<string, string | undefined>;
};

export async function dhaRegistryGet<T>({
	token,
	path,
	params,
}: RegistryRequestOptions): Promise<T> {
	const url = new URL(`${DHA_BASE_URL}${path}`);

	for (const [key, value] of Object.entries(params ?? {})) {
		if (value !== undefined) {
			url.searchParams.set(key, value);
		}
	}

	const response = await fetch(url, {
		method: "GET",
		headers: {
			Authorization: `Bearer ${token}`,
			Accept: "application/json",
		},
	});

	const responseText = await response.text();

	let responseData: unknown = null;

	if (responseText.length > 0) {
		try {
			responseData = JSON.parse(responseText);
		} catch {
			responseData = responseText;
		}
	}

	if (!response.ok) {
		throw new Error(`DHA registry request failed: HTTP ${response.status}`);
	}

	return responseData as T;
}
```

**Production note:** The generic cast above does not validate the response at runtime. Use Zod or another runtime validator before treating the returned value as `T`.

## 9.2 Client Registry request

```typescript
type PatientIdentificationType =
	| "National ID"
	| "ClientRegistry ID"
	| "Birth Notification"
	| "Birth Certificate"
	| "Alien ID";

type PatientRegistryParams = {
	identification_number: string;
	identification_type: PatientIdentificationType;
};

export async function getPatientRecord(
	token: string,
	params: PatientRegistryParams,
) {
	return dhaRegistryGet<unknown>({
		token,
		path: "/patients",
		params,
	});
}
```

The union above contains the five identification types visible in the documentation. The page indicates two more values exist, so extend this union only after confirming those values with DHA.

## 9.3 Health Worker Registry request

```typescript
type PractitionerIdentificationType =
	| "registration_number"
	| "National ID"
	| "Alien ID"
	| "Refugee ID";

type PractitionerRegulator = "KMPDC" | "COC" | "NCK" | "PPB";

type PractitionerRegistryParams = {
	identification_number: string;
	identification_type: PractitionerIdentificationType;
	regulator?: PractitionerRegulator;
};

export async function getPractitionerRecord(
	token: string,
	params: PractitionerRegistryParams,
) {
	return dhaRegistryGet<unknown>({
		token,
		path: "/professionals",
		params,
	});
}
```

## 9.4 Facility Registry request

```typescript
type FacilityIdentifierType =
	| "mfl"
	| "license-number"
	| "fr-code"
	| "registration-number"
	| "fid";

type FacilityRegistryParams = {
	identifier?: string;
	"identifier-type"?: FacilityIdentifierType;
	name?: string;
};

export async function getFacilityRecord(
	token: string,
	params: FacilityRegistryParams,
) {
	return dhaRegistryGet<unknown>({
		token,
		path: "/facilities/search",
		params,
	});
}
```

The facility documentation does not mark the parameters as required. The application should nevertheless validate that the user has supplied an acceptable search criterion according to the search rules confirmed with DHA.

---

# 10. Documentation Gaps and Items to Confirm with DHA

The published endpoint pages provide useful schemas and example responses, but several details remain unspecified.

These should be confirmed before finalising production validation rules.

| Area                                   | Documentation gap                                                                        | Recommended clarification                               |
| -------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Client Registry identification types   | Two additional enum values are indicated but not displayed                               | Obtain the complete identification type enum            |
| Client Registry error responses        | No example JSON error body                                                               | Obtain 400 response schema and examples                 |
| Client Registry nested dependants      | `dependants[].result[]` is not fully defined                                             | Obtain the complete dependant schema                    |
| Client Registry nullability            | Required and nullable response fields are not fully defined                              | Confirm which fields may be null or absent              |
| Health Worker Registry regulator       | The parameter is not explicitly marked required                                          | Confirm when it must be supplied                        |
| Health Worker Registry license dates   | Date format is not explicitly documented                                                 | Confirm the date format and timezone rules              |
| Health Worker Registry `is_active`     | Sample uses integer `0`                                                                  | Confirm possible values and their meanings              |
| Health Worker Registry error responses | No concrete error bodies are published                                                   | Obtain 400, 401, 403, and 500 examples                  |
| Facility Registry search criteria      | Parameters are not marked required                                                       | Confirm which parameter combinations are valid          |
| Facility Registry search results       | The page documents a facility record rather than a clearly described collection response | Confirm whether a search can return multiple facilities |
| Facility Registry date fields          | Date format is not explicitly documented                                                 | Confirm date format and timezone rules                  |
| Facility Registry SHA contract fields  | Two property names contain the spelling `Constract`                                      | Confirm whether these are the actual API property names |
| Facility Registry operational status   | Two similarly structured operational status objects are exposed                          | Confirm the distinction and intended interpretation     |
| All endpoints                          | Pagination and rate limits are not described on these pages                              | Obtain applicable limits and pagination rules           |
| All endpoints                          | Token scopes and endpoint-specific permissions are not detailed                          | Confirm required application permissions                |

---

# 11. Sources

The endpoint definitions, parameters, status codes, response properties, and example response structures in this document were taken from the following official AfyaConnect Developers' Portal pages.

1. **Client Registry — Get patient record**  
   https://afyaconnect.dha.go.ke/hie-api/hieRegistry/client-registry

2. **Health Worker Registry — Get practitioner's record**  
   https://afyaconnect.dha.go.ke/hie-api/hieRegistry/health-worker-registry

3. **Facility Registry — Get facility's record**  
   https://afyaconnect.dha.go.ke/hie-api/hieRegistry/facility-registry#get-facility-s-record

**API environment documented by DHA:**

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1
```

---

# 12. Final Endpoint Checklist

|   # | Registry               | Method | Endpoint             | Authentication | Documented success response |
| --: | ---------------------- | ------ | -------------------- | -------------- | --------------------------- |
|   1 | Client Registry        | GET    | `/patients`          | Bearer token   | `200`                       |
|   2 | Health Worker Registry | GET    | `/professionals`     | Bearer token   | `200`                       |
|   3 | Facility Registry      | GET    | `/facilities/search` | Bearer token   | `200`                       |

**Important implementation distinction:** These are registry lookup endpoints. They retrieve records; the three documented operations do not create, update, or delete registry records.

For production integration, validate the actual UAT responses against runtime schemas and confirm the undocumented error formats, enum values, nullability rules, and search behaviour with DHA before treating this reference as a complete contract.

---

# 13. Using These Endpoints via `@crucibel/node-dha`

Sections 1–12 describe the raw HTTP contract. The SDK already implements all of
it under `client.registries`, so none of the fetch, query-string, or
error-handling code shown in section 9 needs to be written by hand.

## 13.1 Setup

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-...", idType: "fid" },
});

const token = await client.auth.authenticate();
```

## 13.2 Endpoint map

| Section | Raw endpoint             | SDK call                                                                            |
| ------- | ------------------------ | ----------------------------------------------------------------------------------- |
| 2       | `GET /patients`          | `client.registries.clientRegistry.findPatient` / `getPatientRecord`                 |
| 3       | `GET /professionals`     | `client.registries.healthWorkerRegistry.findPractitioner` / `getPractitionerRecord` |
| 4       | `GET /facilities/search` | `client.registries.facilityRegistry.findFacilities` / `searchFacilities`            |

`find*` methods never throw for expected results — they return a
`RegistryOutcome` union so callers can render not-found or outage states
without try/catch. `get*`/`search*` return the record(s) and throw
`DhaApiError` on failure. Authentication failures (401/403) are always thrown
as `DhaApiError` from both families, so a stale token can be refreshed and the
call retried.

## 13.3 Outcome handling (Client Registry)

```ts
const outcome = await client.registries.clientRegistry.findPatient({
	accessToken: token.access_token,
	identificationNumber: "1000001722",
	identificationType: "National ID",
	timeoutMs: 8_000, // optional; default 10s
});

switch (outcome.status) {
	case "found": {
		const patient = outcome.value; // ClientRegistryPatient
		break;
	}
	case "not_found":
		// registry returned "zero results found"
		break;
	case "identifier_mismatch":
		// a record came back but does not carry the searched number
		break;
	case "invalid_request":
		// other 400s, e.g. an unsupported identification type
		break;
	case "unavailable":
		// outcome.reason: "timeout" | "network" | "server_error"
		// safe point for the emergency manual-registration path
		break;
}
```

`identifier_mismatch` guards against the UAT behaviour where a lookup returns a
record whose `identification_number`/`other_identifications` do not contain the
searched number — the SDK treats that record as unusable instead of returning
it.

## 13.4 Health Worker Registry

```ts
const outcome = await client.registries.healthWorkerRegistry.findPractitioner({
	accessToken: token.access_token,
	identificationNumber: "A012345",
	identificationType: "National ID",
	regulator: "KMPDC", // KMPDC | COC | NCK | PPB — required in practice
});
```

In addition to the shared outcomes, this lookup can return
`status: "regulator_mismatch"` when the record's `licensing_body` names a
different regulator than requested (the National ID lookup ignores `regulator`
server-side, so the SDK checks the returned record itself).

## 13.5 Facility Registry

```ts
// By identifier + type
const byCode = await client.registries.facilityRegistry.findFacilities({
	accessToken: token.access_token,
	identifier: "FAC-12345",
	identifierType: "fr-code", // mfl | license-number | fr-code | registration-number | fid
});

// Or by name (identifier/identifierType must be omitted)
const byName = await client.registries.facilityRegistry.findFacilities({
	accessToken: token.access_token,
	name: "Example Health Centre",
});
```

The endpoint returns an array — `found` carries `FacilityRegistryFacility[]`
(which can hold several facilities for a name search), and an empty array maps
to `not_found`. The param types enforce "identifier with its type, or a name"
at compile time, matching the undocumented search rules flagged in section 10.

## 13.6 Behaviour already covered by the SDK

| Concern from this reference                 | How the SDK handles it                                                                                                                                                       |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Query parameters, not bodies (§1.3)         | All three methods build `GET` requests with serialized query strings                                                                                                         |
| Identifier types (§2–4)                     | Exported const arrays: `clientRegistryIdentificationTypes`, `practitionerIdentificationTypes`, `practitionerRegulators`, `facilityIdentifierTypes` — params are typed unions |
| Optional/nullable fields (§8.2)             | Response schemas mark fields `.nullable().optional()`; `null` values DHA sends are preserved                                                                                 |
| Mixed casing (§8.1)                         | Wire names are kept verbatim: `snake_case` for patient/practitioner, `camelCase` for facility — map to your domain model in a separate layer                                 |
| Unknown/extra fields                        | Schemas are loose: every property DHA adds is kept on the returned record                                                                                                    |
| Error bodies with no documented schema (§7) | Parsed best-effort into `DhaApiError.parsedError`; status + body always retained                                                                                             |
| Retries/timeouts (§7.2)                     | Per-call `timeoutMs` (default 10s) and `signal`; timeouts surface as `unavailable` with `reason: "timeout"`; caller cancellation throws `DhaNetworkError` instead            |
