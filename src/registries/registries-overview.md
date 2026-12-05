# AfyaConnect HIE Registry APIs

Source: AfyaConnect Developers' Portal (https://afyaconnect.dha.go.ke), Digital Health Agency (DHA), Kenya.

- **Sandbox base URL:** `https://ilm-dev.dha.go.ke/uat-middleware/api/v1`
- **Auth (all endpoints):** `Authorization: Bearer <token>`
- **Format:** `application/json`
- **Note on request bodies:** all three endpoints are `GET` requests. They take **query parameters only** and have **no request body**. The "sample request" for each is therefore the cURL call with its query string.

| #   | Registry               | Endpoint                  | Method | Path                 |
| --- | ---------------------- | ------------------------- | ------ | -------------------- |
| 1   | Client Registry        | Get patient record        | GET    | `/patients`          |
| 2   | Health Worker Registry | Get practitioner's record | GET    | `/professionals`     |
| 3   | Facility Registry      | Get facility's record     | GET    | `/facilities/search` |

---

## 1. Get patient record (Client Registry)

**Source page:** https://afyaconnect.dha.go.ke/hie-api/hieRegistry/client-registry#get-patient-record

`GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients`

### Explanation

Retrieves a patient's record from the Client Registry using the patient's identification number and identification type. Related docs: Patient Search (`/docs/registries/process/patientSearch`) and Understanding Registries (`/docs/registries/guides/understandingRegistries`).

### Query parameters

| Name                    | Type          | Required | Description                                                                                                                                                                                                                                      |
| ----------------------- | ------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `identification_number` | string        | Yes      | Patient identification number.                                                                                                                                                                                                                   |
| `identification_type`   | string (enum) | Yes      | Patient identification type. Allowed values shown: `National ID`, `ClientRegistry ID`, `Birth Notification`, `Birth Certificate`, `Alien ID`. The page says "show 2 more", so **two additional values are hidden** in the page's collapsed list. |

### Response codes

| Code | Meaning (as listed on page)                                                                  |
| ---- | -------------------------------------------------------------------------------------------- |
| 200  | OK. Patient record returned.                                                                 |
| 400  | Listed on the page (bad request). The page text shows no description or example body for it. |

> 401/403/500 are not listed for this endpoint on the page. Expect them in practice if the token is missing/invalid, but that is not documented here.

### Sample request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients?identification_number=<identification_number>&identification_type=<identification_type>' \
  --header 'Authorization: Bearer <token>'
```

### Sample response: 200 OK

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

### Sample response: 400

The page lists a 400 tab but the scraped content does not include its body. Not captured.

### Response field reference (200)

| Field                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Type     |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `admission_number`, `admission_remand_number`, `agent_id`, `building_house_no`, `citizenship`, `city`, `civil_status`, `country`, `county`, `date_of_birth`, `deceased_datetime`, `disability_category`, `disability_cause`, `disability_subcategory`, `domestic_worker_type`, `employer_name`, `employer_pin`, `employment_type`, `first_name`, `gender`, `grade_level`, `gross_income_currency`, `id`, `id_serial`, `identification_number`, `identification_residence`, `identification_type`, `kra_pin`, `last_name`, `latitude`, `learning_institution_code`, `learning_institution_name`, `longitude`, `middle_name`, `phone`, `place_of_birth`, `postal_address`, `preferred_primary_care_network`, `province_state_country`, `resourceType`, `sub_county`, `title`, `village_estate`, `ward`, `zip_code` | string   |
| `gross_income`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | number   |
| `is_agent`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | integer  |
| `dependants`, `other_identifications`, `unconfirmed_dependants`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | object[] |
| `meta`, `originSystem`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | object   |

---

## 2. Get practitioner's record (Health Worker Registry)

**Source page:** https://afyaconnect.dha.go.ke/hie-api/hieRegistry/health-worker-registry#get-practitioner-s-record

`GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/professionals`

### Explanation

Retrieves a practitioner's record from the Health Worker Registry. Related docs: Professional Search (`/docs/registries/process/professionalSearch`) and Understanding Registries.

### Query parameters

| Name                    | Type          | Required | Description                                                                                                                    |
| ----------------------- | ------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `identification_number` | string        | Yes      | Practitioner identification number.                                                                                            |
| `identification_type`   | string (enum) | Yes      | Practitioner ID type (registration number preferred). Allowed: `registration_number`, `National ID`, `Alien ID`, `Refugee ID`. |
| `regulator`             | string (enum) | No       | Regulation body. Allowed: `KMPDC`, `COC`, `NCK`, `PPB`.                                                                        |

### Response codes

| Code | Meaning (as listed on page)                                                       |
| ---- | --------------------------------------------------------------------------------- |
| 200  | Practitioner record retrieved successfully.                                       |
| 400  | Listed (bad request). No description on page.                                     |
| 401  | Listed (unauthorized, e.g. missing/invalid bearer token). No description on page. |
| 403  | Listed (forbidden). No description on page.                                       |
| 500  | Listed (server error). No description on page.                                    |

> Only the 200 description is given on the page. The meanings for 400/401/403/500 are the standard HTTP meanings, not documented text, and their example bodies were not captured.

### Sample request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/professionals?identification_number=<identification_number>&identification_type=<identification_type>' \
  --header 'Authorization: Bearer <token>'
```

With the optional regulator filter:

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/professionals?identification_number=<identification_number>&identification_type=registration_number&regulator=KMPDC' \
  --header 'Authorization: Bearer <token>'
```

### Sample response: 200 OK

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

### Sample responses: 400 / 401 / 403 / 500

Tabs exist on the page, but the bodies were not present in the scraped content. Not captured.

### Response field reference (200)

| Field                          | Type     | Contents                                                                                                                                                                |
| ------------------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `message`                      | object   | Wrapper for the whole record                                                                                                                                            |
| `message.contacts`             | object   | `email`, `phone`, `postal_address`                                                                                                                                      |
| `message.identifiers`          | object   | `client_registry_id`, `identification_number`, `identification_type`, `student_id`                                                                                      |
| `message.licenses[]`           | object[] | `external_reference_id`, `id`, `license_end`, `license_start`, `license_type`                                                                                           |
| `message.membership`           | object   | `external_reference_id`, `first_name`, `full_name`, `gender`, `id`, `is_active` (integer), `last_name`, `licensing_body`, `middle_name`, `registration_id`, `specialty` |
| `message.professional_details` | object   | `discipline_name`, `educational_qualifications`, `practice_type`, `professional_cadre`, `specialty`, `subspecialty`                                                     |

---

## 3. Get facility's record (Facility Registry)

**Source page:** https://afyaconnect.dha.go.ke/hie-api/hieRegistry/facility-registry#get-facility-s-record

`GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/facilities/search`

### Explanation

Retrieves a facility's record from the Facility Registry, searchable by identifier (with type) or by name. Related docs: Facility Search (`/docs/registries/process/facilitySearch`) and Understanding Registries.

### Query parameters

| Name              | Type          | Required | Description                                                                                              |
| ----------------- | ------------- | -------- | -------------------------------------------------------------------------------------------------------- |
| `identifier`      | string        | No       | Facility identification number.                                                                          |
| `identifier-type` | string (enum) | No       | Facility identification type. Allowed: `mfl`, `license-number`, `fr-code`, `registration-number`, `fid`. |
| `name`            | string        | No       | Facility's name.                                                                                         |

> The page marks none of these as required. Use `identifier` together with `identifier-type`, or `name`.

### Response codes

| Code | Meaning (as listed on page)                    |
| ---- | ---------------------------------------------- |
| 200  | OK. Facility record returned.                  |
| 400  | Listed (bad request). No description on page.  |
| 401  | Listed (unauthorized). No description on page. |
| 403  | Listed (forbidden). No description on page.    |
| 500  | Listed (server error). No description on page. |

### Sample request

The page's own cURL omits the query parameters:

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/facilities/search' \
  --header 'Authorization: Bearer <token>'
```

Practical examples using the documented parameters:

```bash
# By identifier + type
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/facilities/search?identifier=<identifier>&identifier-type=mfl' \
  --header 'Authorization: Bearer <token>'

# By name
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/facilities/search?name=<facility_name>' \
  --header 'Authorization: Bearer <token>'
```

### Sample response: 200 OK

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

(`shaConstract…` is spelled this way in the API itself.)

### Sample responses: 400 / 401 / 403 / 500

Tabs exist on the page, but the bodies were not present in the scraped content. Not captured.

### Response field reference (200)

| Field                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Type                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SHAOperationStatus`, `regulatoryOperationalStatus`                                                                                                                                                                                                                                                                                                                                                                                                                                       | object (`earliestReinstatementDate`, `operationalStatus`, `operationalStatusReason`, `reinstatementDate`, `reinstatementRecommendations`, `suspensionDate`, `suspensionReason`) |
| `address`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | object (`constituency`, `country`, `county`, `countyCode`, `latitude`, `longitude`, `physicalLocation`, `postalAddress`, `subCounty`, `subCountyCode`, `town`, `ward`)          |
| `bedOccupancy`                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | object (`dialysisBeds`, `hduBeds`, `icuBeds`, `normalBeds`, `numberOfCots`, `totalBeds`, all numeric)                                                                           |
| `isHub`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | boolean                                                                                                                                                                         |
| `shaContractedServices`                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | string[]                                                                                                                                                                        |
| `facilityAdministratorEmail`, `facilityAdministratorIdentifier`, `facilityAdministratorName`, `facilityAdministratorPhone`, `facilityEmail`, `facilityLicenseEndDate`, `facilityLicenseStartDate`, `facilityLicenseStatus`, `facilityOwnership`, `facilityPhoneNumber`, `facilityType`, `fidCode`, `frCode`, `kephLevel`, `licenseNumber`, `officialName`, `pcnCode`, `registrationNumber`, `regulatoryBody`, `shaConstractEndDate`, `shaConstractStartDate`, `shaContractStatus`, `uuid` | string                                                                                                                                                                          |

---

## Gaps in the scraped documentation

1. **Error bodies:** the 400/401/403/500 example responses are in tabs that did not render in the scraped text, so only the 200 bodies are included. Check the live pages (or call the sandbox) for the exact error JSON.
2. **Patient `identification_type`:** two enum values are collapsed behind "show 2 more" on the page.
3. **Example values are placeholders:** the sample responses use field names as values (e.g. `"gender": "gender"`), as shown on the portal.
4. **Token acquisition:** the pages only say a Bearer token is required. Details on obtaining it are under "Get Started" / "My Apps" on the portal and not covered here.
5. **Facility search:** the page's own cURL omits query parameters; the extra examples above are built from the documented parameters.
