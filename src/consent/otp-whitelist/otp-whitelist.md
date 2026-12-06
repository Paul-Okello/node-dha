# OTP Whitelist --- DHA AfyaConnect Consent API

Source: https://afyaconnect.dha.go.ke/hie-api/consent/otp-whitelist

Base URL: `https://ilm-dev.dha.go.ke/uat-middleware/api/v1`

## Purpose

Provides an alternative consent route when a beneficiary cannot complete
the normal OTP/biometric process. The page documents creating an
OTP-whitelist request and retrieving whitelist requests by beneficiary,
GUID, and/or facility.

## 1. Create an OTP whitelist request

-   **Method:** `POST`
-   **Path:** `/patients/otp-whitelists`
-   **Full URL:**
    `https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/otp-whitelists`
-   **Content-Type:** `multipart/form-data`
-   **Authentication:** `Authorization: Bearer <token>`

### Headers

---

Header Type Required / Description
condition

---

`Authorization` string Required Bearer access
token

`X-Facility-Id` string Required for Facility Registry
service-account code
token

`X-Facility-Id-Type` string Required with Currently
facility ID `fr-code`
----------------------------------------------------------------------------

### Form fields

---

Field Type Required Description

---

`beneficiary_cr_id` string Documented field Patient Client
Registry number.

`reason_type` string enum Documented field Reason category for
requesting
whitelist access.

`reason` string Documented field Free-text
explanation.

`biometric_attempts` string Documented field Number of biometric
attempts already
made.

`facility_fr_code` string Documented field Facility Registry
code.

`attachments` object\[\] Optional/conditional JSON-encoded
metadata as applicable attachment
metadata. Each
`file_field_name`
refers to a
separate binary
multipart file
part.
-----------------------------------------------------------------------------------

The portal visibly lists these reason values: `OTHER`, `OLD`, `AMPUTEE`,
`EXPIRED`, and `MEDICAL_CONDITION`, and indicates that eight more values
are available in the expandable enum list. Its generated request example
uses `BIOMETRIC_FAILURE`. Confirm the complete enum in the live portal
before enforcing it in a client-side validator.

### Example attachment metadata

```json
[
	{
		"document_title": "Support doc",
		"document_type": "SUPPORT_DOCUMENT",
		"file_field_name": "attachments_file_blob"
	}
]
```

### Example multipart request

```bash
curl --request POST \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/otp-whitelists' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Facility-Id: <facility_fr_code>' \
  --header 'X-Facility-Id-Type: fr-code' \
  --form 'beneficiary_cr_id=CR2594484249725-2' \
  --form 'reason_type=BIOMETRIC_FAILURE' \
  --form 'reason=Patient fingerprints could not be captured after multiple attempts.' \
  --form 'biometric_attempts=3' \
  --form 'facility_fr_code=FID-47-108521-3' \
  --form 'attachments=[{"document_title":"Support doc","document_type":"SUPPORT_DOCUMENT","file_field_name":"attachments_file_blob"}]' \
  --form 'attachments_file_blob=@./support-document.pdf'
```

The JSON representation of the fields shown by the portal is:

```json
{
	"beneficiary_cr_id": "CR2594484249725-2",
	"reason_type": "BIOMETRIC_FAILURE",
	"reason": "Patient fingerprints could not be captured after multiple attempts.",
	"biometric_attempts": "3",
	"facility_fr_code": "FID-47-108521-3",
	"attachments": [
		{
			"document_title": "Support doc",
			"document_type": "SUPPORT_DOCUMENT",
			"file_field_name": "attachments_file_blob"
		}
	]
}
```

**Important:** This is not a JSON request. Submit the fields as
multipart form data; encode `attachments` as a JSON string and include
each referenced file as its own binary part. Let the HTTP client
generate the multipart boundary.

### Responses

HTTP status Meaning

---

`200` OTP whitelist request created successfully
`400` Bad request
`403` Forbidden
`500` Internal server error

### Example `200` response

```json
{
	"attachments": [
		{
			"contentType": "application/pdf",
			"description": "Support doc",
			"guid": "<attachment-guid>",
			"uploadedFile": "<uploaded-file-reference>"
		}
	],
	"beneficiaryCrId": "CR2594484249725-2",
	"beneficiaryName": "<beneficiary-name>",
	"facilityFrCode": "FID-47-108521-3",
	"facilityName": "<facility-name>",
	"guid": "<whitelist-request-guid>",
	"reason": "Patient fingerprints could not be captured after multiple attempts.",
	"reasonType": "BIOMETRIC_FAILURE",
	"reviewedByUser": "",
	"reviewerResponseNotes": [],
	"status": "<request-status>"
}
```

The portal defines these response fields: `attachments`,
`beneficiaryCrId`, `beneficiaryName`, `facilityFrCode`, `facilityName`,
`guid`, `reason`, `reasonType`, `reviewedByUser`,
`reviewerResponseNotes`, and `status`. The values above are
illustrative.

## 2. Get OTP whitelist requests

-   **Method:** `GET`
-   **Path:** `/patients/otp-whitelists/callback`
-   **Full URL:**
    `https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/otp-whitelists/callback`
-   **Authentication:** `Authorization: Bearer <token>`

### Headers

---

Header Type Required / Description
condition

---

`Authorization` string Required Bearer access
token

`X-Facility-Id` string Required for Facility Registry
service-account code
token

`X-Facility-Id-Type` string Required with Currently
facility ID `fr-code`
----------------------------------------------------------------------------

### Query parameters

---

Parameter Type Required Description

---

`beneficiary_cr_id` string Not marked Patient Client
required Registry number.

`guid` string Not marked OTP whitelist
required request GUID.

`facility_fr_code` string Not marked Facility Registry
required code.
---------------------------------------------------------------------------

The page describes retrieval for a particular patient or a given GUID.
Use the identifier(s) supported by the intended lookup scenario.

### Example request

```http
GET /uat-middleware/api/v1/patients/otp-whitelists/callback?beneficiary_cr_id=CR2594484249725-2&facility_fr_code=FID-47-108521-3
Authorization: Bearer <token>
X-Facility-Id: FID-47-108521-3
X-Facility-Id-Type: fr-code
```

### Responses

HTTP status Meaning

---

`200` OK
`400` Bad request
`403` Forbidden

### Example `200` response

```json
{
	"count": 1,
	"currentPage": 1,
	"endIndex": 1,
	"next": "",
	"pageSize": 10,
	"previous": "",
	"results": [
		{
			"beneficiaryCrId": "CR2594484249725-2",
			"guid": "<whitelist-request-guid>",
			"status": "<request-status>"
		}
	],
	"startIndex": 1,
	"totalPages": 1
}
```

The portal documents the pagination envelope fields `count`,
`currentPage`, `endIndex`, `next`, `pageSize`, `previous`, `results`,
`startIndex`, and `totalPages`. It describes `results` as an array of
objects but does not fully enumerate the result object's properties on
this endpoint's response schema.

## Implementation notes

-   Preserve the multipart upload structure; do not send this endpoint
    as `application/json`.
-   Keep the whitelist request `guid` so the request can be retrieved
    later.
-   Treat request creation and request review/status retrieval as
    separate steps.
-   Do not assume a request is approved merely because the creation
    endpoint returned `200`; inspect the returned `status` and
    subsequent review state.

## Source coverage and caveat

The page lists the response status codes above. It does not provide
separate error-body schemas for `400`, `403`, or `500`. The reason enum
is collapsed in the rendered page; only the visible values and the
generated example value are reproduced here.
