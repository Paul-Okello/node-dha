# Send OTP --- DHA AfyaConnect Consent API

Source: https://afyaconnect.dha.go.ke/hie-api/consent/send-otp

Base URL: `https://ilm-dev.dha.go.ke/uat-middleware/api/v1`

## Purpose

Sends a one-time password (OTP) to a beneficiary's registered contact to
authorize starting a visit. The page also documents a separate
discharge-OTP operation.

## 1. Send visit OTP

-   **Method:** `POST`
-   **Path:** `/claims/otp`
-   **Full URL:**
    `https://ilm-dev.dha.go.ke/uat-middleware/api/v1/claims/otp`
-   **Content-Type:** `application/json`
-   **Authentication:** `Authorization: Bearer <token>`

### Headers

---

Header Type Required / Description
condition

---

`Authorization` string Required Bearer access
token

`X-Facility-Id` string Required for Facility Registry
service-account (FR) code
token

`X-Facility-Id-Type` string Required with Currently
facility ID `fr-code`
----------------------------------------------------------------------------

### Request body

---

Field Type Required Description

---

`contact_id` integer No ID of the registered
contact to receive the OTP.
If omitted, the primary
confirmed contact is used.
Obtain IDs from
`GET /patients/contacts`.

`intervention_codes` string\[\] Yes SHA intervention codes for
services authorized in the
visit.

`patient_id` string Yes Beneficiary's Client
Registry identifier.
--------------------------------------------------------------------------------------

### Example request

```json
{
	"contact_id": 1,
	"intervention_codes": ["SHA-18-005"],
	"patient_id": "CR2594484249725-2"
}
```

### Responses

HTTP status Meaning

---

`200` OTP sent successfully
`400` Bad request
`401` Unauthorized
`403` Forbidden
`500` Internal server error

### Example `200` response

The portal's schema describes `data` as an object and `message` as a
string. Its generic example is:

```json
{
	"data": {},
	"message": "message"
}
```

The documented field example for `data` is `{"status":"success"}`. The
portal's prose message example is
`"Visit has been successfully started"`; this is a generic schema
example, not a guaranteed exact OTP message.

## 2. Send discharge OTP

-   **Method:** `POST`
-   **Path:** `/claims/otp/discharge`
-   **Full URL:**
    `https://ilm-dev.dha.go.ke/uat-middleware/api/v1/claims/otp/discharge`
-   **Content-Type:** `application/json`
-   **Authentication:** `Authorization: Bearer <token>`

### Headers

The same headers and service-account condition as the visit OTP endpoint
apply: `Authorization`, `X-Facility-Id`, and `X-Facility-Id-Type`
(`fr-code`).

### Request body

---

Field Type Required Description

---

`consent_token` string Yes Token issued when
the visit was
authorized;
required to
authorize the
discharge OTP.

`patient_id` string Yes Beneficiary's
Client Registry
identifier.
-----------------------------------------------------------------------

### Example request

```json
{
	"consent_token": "<consent_token_from_visit_authorization>",
	"patient_id": "CR2594484249725-2"
}
```

### Responses

HTTP status Meaning

---

`200` OTP sent successfully
`400` Bad request
`401` Unauthorized
`403` Forbidden
`500` Internal server error

### Example `200` response

```json
{
	"data": {
		"status": "success"
	},
	"message": "message"
}
```

The portal documents `data` as an object and `message` as a string. It
does not provide endpoint-specific error response schemas or example
bodies for the listed non-200 statuses.

## Implementation notes

1.  Retrieve beneficiary contacts first if the UI must let staff choose
    a destination; pass the selected contact's `id` as `contact_id`.
2.  If `contact_id` is omitted, the API uses the primary confirmed
    contact.
3.  Include every intervention code relevant to the visit.
4.  Treat visit OTP and discharge OTP as distinct operations. The
    discharge operation requires the `consent_token` returned by the
    visit-authorization workflow.

## Source coverage and caveat

Extracted from the DHA AfyaConnect page supplied above. The portal lists
status codes but does not publish distinct response-body schemas for
`400`, `401`, `403`, or `500`; do not assume their exact error JSON
shape.
