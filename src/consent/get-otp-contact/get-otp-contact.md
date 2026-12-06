# Get OTP Contact / Patient Contacts --- DHA AfyaConnect Consent API

Source: https://afyaconnect.dha.go.ke/hie-api/consent/get-otp-contact

Base URL: `https://ilm-dev.dha.go.ke/uat-middleware/api/v1`

## Purpose

Retrieves the contacts associated with a beneficiary. This is used to
identify a valid registered contact and obtain its contact ID before
requesting an OTP. The send-visit-OTP endpoint accepts this ID as
`contact_id`.

## Endpoint

-   **Method:** `GET`
-   **Path:** `/patients/contacts`
-   **Full URL:**
    `https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/contacts`
-   **Authentication:** `Authorization: Bearer <token>`
-   **Content-Type:** No request body; parameters are sent in the query
    string.

## Headers

Header Type Required Description

---

`Authorization` string Yes Bearer access token

The page does not list facility headers for this endpoint.

## Query parameters

Parameter Type Required Description

---

`patient_id` string Yes Patient's Client Registry ID.

## Example request

```http
GET /uat-middleware/api/v1/patients/contacts?patient_id=CR2594484249725-2
Authorization: Bearer <token>
```

Equivalent cURL:

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/patients/contacts?patient_id=CR2594484249725-2' \
  --header 'Authorization: Bearer <token>'
```

## Responses

HTTP status Meaning

---

`200` OK
`400` Bad request

The documentation page lists no other response codes for this operation.

## Example `200` response

```json
{
	"count": 1,
	"results": [
		{
			"active": true,
			"contactType": "MOBILE",
			"contactValue": "+254700000000",
			"id": 1,
			"isConfirmed": true
		}
	]
}
```

The example values above are illustrative; the portal's schema example
uses generic placeholder values and `count: 0`.

## Response fields

---

Field Type Description

---

`count` integer Number of contact
records returned.

`results` object\[\] Contact records
associated with the
patient.

`results[].active` boolean Whether the contact is
active.

`results[].contactType` string Contact type, e.g. the
portal's generic
`contactType` field.

`results[].contactValue` string Contact value, such as
a phone number.

`results[].id` integer Contact identifier. Use
this as `contact_id`
when requesting an OTP.

`results[].isConfirmed` boolean Whether the contact is
confirmed.
--------------------------------------------------------------------------

## Example response exactly following the portal's generic field placeholders

```json
{
	"count": 0,
	"results": [
		{
			"active": true,
			"contactType": "contactType",
			"contactValue": "contactValue",
			"id": 0,
			"isConfirmed": true
		}
	]
}
```

## Implementation notes

1.  Call this endpoint with the beneficiary's Client Registry ID.
2.  Present only suitable active and confirmed contacts for OTP
    selection, subject to the business rules agreed with DHA.
3.  Pass the selected record's `id` as `contact_id` to
    `POST /claims/otp`.
4.  If no contact is returned, handle the case in the workflow rather
    than inventing a contact or silently selecting an unconfirmed one.

## Source coverage and caveat

The DHA page documents `200` and `400`, and the successful response
structure. It does not publish a distinct `400` response-body schema or
example.
