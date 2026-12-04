# SHR Consent API

The consent lifecycle: request, verify, poll, resend, refresh and close.

Source: [live API reference](https://afyaconnect.dha.go.ke/hie-api/sharedHealthRecord/shr-consent)

## Conventions

**Base URL**

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1
```

**Authentication:** every endpoint requires `Authorization: Bearer <token>`.

**Error body:** error responses share these fields.

| Field      | Type   | Description                        |
| ---------- | ------ | ---------------------------------- |
| `error`    | string | Standard HTTP status text          |
| `message`  | string | What went wrong                    |
| `trace_id` | string | Quote this when reporting an issue |

**Related:** [Introduction to the Shared Health Record](https://afyaconnect.dha.go.ke/docs/sharedHealthRecord/gettingStarted/intro)

## Sandbox test data

| Item          | Value            |
| ------------- | ---------------- |
| Default OTP   | `44012`          |
| Test doctor   | `PUID-0000443-3` |
| Test facility | `FID-12191-1`    |

## Endpoints

| #   | Method | Path                                    | Purpose                                   |
| --- | ------ | --------------------------------------- | ----------------------------------------- |
| 1   | POST   | `/shr/consents`                         | Request patient consent for an SHR visit  |
| 2   | POST   | `/shr/consents/{consent_id}/verify`     | Verify patient consent with an OTP        |
| 3   | GET    | `/shr/consents/{consent_id}/status`     | Poll the status of a consent request      |
| 4   | POST   | `/shr/consents/{consent_id}/resend-otp` | Resend the consent OTP                    |
| 5   | POST   | `/shr/visits/{visit_id}/refresh`        | Refresh patient consent for an open visit |
| 6   | POST   | `/shr/visits/{visit_id}/close`          | Close an SHR visit                        |
| 7   | GET    | `/shr/open-visits`                      | List visits with an open consent          |

---

## 1. Request patient consent for an SHR visit

`POST /shr/consents`

Starts a consent request on the DHA Consent Management Platform. Returns a `consent_id` used by the verify, status and resend-otp calls.

| Request type | Behaviour                                                                           |
| ------------ | ----------------------------------------------------------------------------------- |
| Standard     | OTP is sent to the patient                                                          |
| Emergency    | Approved immediately; returns visit id and consent token                            |
| Dependant    | Routed to a representative (parent of a minor, or proxy for an incapacitated adult) |

Check [open visits](#7-list-visits-with-an-open-consent) first. A patient with an open visit at the facility cannot start another.

### Request body

| Name                          | Type           | Required    | Description                                                                               |
| ----------------------------- | -------------- | ----------- | ----------------------------------------------------------------------------------------- |
| `cr_id`                       | string         | Yes         | Patient's CR id. Stays the dependant's id on dependant requests                           |
| `facility_id`                 | string         | Yes         | Facility Registry (FR) code                                                               |
| `visit_type`                  | string (enum)  | Yes         | `OP` (outpatient) or `IP` (inpatient)                                                     |
| `practitioner_id`             | string         | Yes         | PUID of the requesting clinician                                                          |
| `requested_by`                | string         | Yes         | Name or role of the requester, kept on the audit trail                                    |
| `start_date`                  | string (date)  | No          | `YYYY-MM-DD`. Defaults to creation date                                                   |
| `emergency`                   | integer (0, 1) | No          | `1` for emergency consent                                                                 |
| `patient_capable`             | integer (0, 1) | No          | `0` if the patient cannot consent. Defaults to `1`                                        |
| `incapacity_reason`           | string         | Conditional | Required for emergency, or when `patient_capable` is `0` and the patient is an adult      |
| `representative_cr_id`        | string         | Conditional | Representative's CR id. Required for minors or when `patient_capable` is `0`              |
| `representative_relationship` | string (enum)  | Conditional | Required with `representative_cr_id`: `Healthcare Proxy`, `Sibling`, `Principal`, `Other` |

### Example request

```bash
curl --request POST \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/consents' \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --data '{
  "cr_id": "CR08244412xxx-5",
  "facility_id": "FID-47-115477-9",
  "visit_type": "OP",
  "practitioner_id": "PUID-0000443-3",
  "requested_by": "Dr. Job"
}'
```

### Response `200`: consent request created

| Field            | Type          | Description                                 |
| ---------------- | ------------- | ------------------------------------------- |
| `consent_id`     | string        | Id of the consent request                   |
| `consent_status` | string        | e.g. `Pending`, or `Approved` for emergency |
| `otp_record`     | string        | Send back with the OTP. Absent on emergency |
| `consent_token`  | string        | Emergency only                              |
| `visit_id`       | string        | Emergency only                              |
| `visit_type`     | string (enum) | `OP` or `IP`                                |
| `emergency`      | boolean       | Whether the emergency route was used        |
| `status`         | string        | Outcome status                              |
| `message`        | string        | Outcome message                             |

```json
{
	"status": "success",
	"message": "Consent request created and dispatched via OTP.",
	"consent_id": "VCR-20260717-0701E017",
	"consent_status": "Pending",
	"visit_type": "OP",
	"otp_record": "5ub40ghd1l"
}
```

### Errors

| Status | Meaning                                                                                  |
| ------ | ---------------------------------------------------------------------------------------- |
| `400`  | Missing or invalid fields                                                                |
| `401`  | Invalid or missing authentication token                                                  |
| `403`  | Tenant context required                                                                  |
| `409`  | Patient already has an open visit here. Close it, or keep using it and refresh its token |
| `500`  | Upstream failure                                                                         |

---

## 2. Verify patient consent with an OTP

`POST /shr/consents/{consent_id}/verify`

Records the consent decision. The same endpoint handles three actions.

| Action           | Send                                           | Result                                                |
| ---------------- | ---------------------------------------------- | ----------------------------------------------------- |
| Approve          | `otp_record`, `otp`                            | Opens a visit; returns `visit_id` and `consent_token` |
| Refuse           | `consent_decision: Reject`, `rejection_reason` | No token issued                                       |
| Complete closure | `otp_record` from the close call, plus the OTP | Returns `end_date`; no token                          |

### Path parameters

| Name         | Type   | Required | Description              |
| ------------ | ------ | -------- | ------------------------ |
| `consent_id` | string | Yes      | From the consent request |

### Request body

| Name               | Type           | Required     | Description                                                                |
| ------------------ | -------------- | ------------ | -------------------------------------------------------------------------- |
| `otp`              | string         | OTP channel  | One-time password from DHA                                                 |
| `otp_record`       | string         | OTP channel  | From the consent request, or from Close Visit for closure                  |
| `consent_decision` | string (enum)  | No           | `Approve`/`Reject` or `1`/`0`. Defaults to approve                         |
| `rejection_reason` | string         | On rejection | Why the patient refused                                                    |
| `agent`            | string         | No           | Verifying agent or channel. Otherwise taken from the `X-HIE-HEADER` header |
| `geo_lat`          | number (float) | No           | Capture latitude (Afyayangu channel)                                       |
| `geo_lon`          | number (float) | No           | Capture longitude (Afyayangu channel)                                      |
| `geo_distance_km`  | number (float) | No           | Distance from the facility (Afyayangu channel)                             |

### Example request

```bash
curl --request POST \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/consents/{consent_id}/verify' \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --data '{
  "otp_record": "2m2b13b12r",
  "otp": "90701"
}'
```

### Response `200`: consent verified

| Field            | Type          | Description                                               |
| ---------------- | ------------- | --------------------------------------------------------- |
| `consent_token`  | string        | Send as `X-Consent-Token`. Issued on OTP-channel approval |
| `visit_id`       | string        | Visit opened by the consent                               |
| `consent_id`     | string        | Returned on refusals and non-OTP approvals                |
| `consent_status` | string        | e.g. `Approved`, `Rejected`; comes with `consent_id`      |
| `end_date`       | string (date) | Closure verification only                                 |
| `status`         | string        | Outcome status                                            |
| `message`        | string        | Outcome message                                           |

```json
{
	"status": "success",
	"message": "Consent has been approved. Please use the token provided to access patient records.",
	"visit_id": "8e7559bf-a509-468b-9be4-74150b978e9e",
	"consent_token": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJmOTI3OWM3OC1lNTVlLTQ1MDAtYTBlNS1hOGRlMTQxMzM3YjciLCJ0eXBlIjoiY29uc2VudF9hY2Nlc3NfdG9rZW4ifQ.signature"
}
```

### Errors

| Status | Meaning                                 |
| ------ | --------------------------------------- |
| `400`  | Missing or invalid fields               |
| `401`  | Invalid or missing authentication token |
| `403`  | Tenant context required                 |
| `409`  | Consent already approved or rejected    |
| `500`  | Upstream failure                        |

---

## 3. Poll the status of a consent request

`GET /shr/consents/{consent_id}/status`

Returns the current status. Poll while the patient completes the OTP step. Once approved, the response also carries `visit_id`.

### Path parameters

| Name         | Type   | Required | Description              |
| ------------ | ------ | -------- | ------------------------ |
| `consent_id` | string | Yes      | From the consent request |

### Example request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/consents/{consent_id}/status' \
  --header 'Authorization: Bearer <token>'
```

### Example response `200`

```json
{
	"status": "success",
	"message": "Consent status fetched.",
	"consent_id": "VCR-20260717-0701E017",
	"consent_status": "Pending"
}
```

### Errors

| Status | Meaning                                 |
| ------ | --------------------------------------- |
| `400`  | Missing consent id                      |
| `401`  | Invalid or missing authentication token |
| `403`  | Tenant context required                 |
| `500`  | Upstream failure                        |

---

## 4. Resend the consent OTP

`POST /shr/consents/{consent_id}/resend-otp`

Resends the OTP for a pending request. **Verify with the new `otp_record`**, not the original.

### Path parameters

| Name         | Type   | Required | Description              |
| ------------ | ------ | -------- | ------------------------ |
| `consent_id` | string | Yes      | From the consent request |

### Example request

_Built from the endpoint definition; the source has no example._

```bash
curl --request POST \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/consents/{consent_id}/resend-otp' \
  --header 'Authorization: Bearer <token>'
```

### Response `200`

Includes a fresh `otp_record`. The uploaded source gives no example.

### Errors

| Status | Meaning                                 |
| ------ | --------------------------------------- |
| `400`  | Missing consent id                      |
| `401`  | Invalid or missing authentication token |
| `403`  | Tenant context required                 |
| `500`  | Upstream failure                        |

---

## 5. Refresh patient consent for an open visit

`POST /shr/visits/{visit_id}/refresh`

Returns a fresh consent token when the old one has expired but the visit is still open.

### Path parameters

| Name       | Type   | Required | Description          |
| ---------- | ------ | -------- | -------------------- |
| `visit_id` | string | Yes      | Id of the open visit |

### Example request

```bash
curl --request POST \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/visits/{visit_id}/refresh' \
  --header 'Authorization: Bearer <token>'
```

### Response `200`: consent refreshed

| Field           | Type   | Description            |
| --------------- | ------ | ---------------------- |
| `consent_token` | string | Replaces the old token |
| `status`        | string | Outcome status         |
| `message`       | string | Outcome message        |

```json
{
	"status": "success",
	"message": "Consent token refreshed successfully",
	"consent_token": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.eyJ2biI6IjQ2OTM3YzJlIn0.signature"
}
```

### Errors

| Status | Meaning                                 |
| ------ | --------------------------------------- |
| `400`  | Missing visit id                        |
| `401`  | Invalid or missing authentication token |
| `403`  | Tenant context required                 |
| `500`  | Upstream failure                        |

---

## 6. Close an SHR visit

`POST /shr/visits/{visit_id}/close`

Close the visit once the encounter is complete. The consent token cannot be refreshed afterwards.

| Situation                                                   | Result                                                                                                                   |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Normal closure                                              | OTP sent to whoever gave consent; returns `otp_record`. Complete it with [verify](#2-verify-patient-consent-with-an-otp) |
| OTP-gated closure switched off, or healthcare proxy consent | Closes immediately; returns `end_date`                                                                                   |
| `patient_incapable: 1` (e.g. unconscious or deceased)       | Closes immediately; no OTP                                                                                               |

### Path parameters

| Name       | Type   | Required | Description    |
| ---------- | ------ | -------- | -------------- |
| `visit_id` | string | Yes      | Visit to close |

### Request body

Omit the body for a normal closure.

| Name                | Type           | Required    | Description                              |
| ------------------- | -------------- | ----------- | ---------------------------------------- |
| `patient_incapable` | integer (0, 1) | No          | Patient cannot consent to closure        |
| `incapacity_reason` | string         | Conditional | Required when `patient_incapable` is `1` |

### Example request: normal closure

```bash
curl --request POST \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/visits/{visit_id}/close' \
  --header 'Authorization: Bearer <token>'
```

### Example request: incapable patient

```bash
curl --request POST \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/visits/{visit_id}/close' \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --data '{
  "patient_incapable": 1,
  "incapacity_reason": "Unconscious"
}'
```

### Response `200`: closed, or closure OTP sent

| Field        | Type          | Description                           |
| ------------ | ------------- | ------------------------------------- |
| `visit_id`   | string        | The visit                             |
| `consent_id` | string        | Consent request the visit belonged to |
| `otp_record` | string        | Closure awaiting verification         |
| `end_date`   | string (date) | Immediate closure                     |
| `status`     | string        | Outcome status                        |
| `message`    | string        | Outcome message                       |

### Errors

| Status | Meaning                                 |
| ------ | --------------------------------------- |
| `400`  | Missing visit id                        |
| `401`  | Invalid or missing authentication token |
| `403`  | Tenant context required                 |
| `500`  | Upstream failure                        |

---

## 7. List visits with an open consent

`GET /shr/open-visits`

Lists visits at a facility that still hold an open consent. Call it before a new consent request; if a visit is open, [refresh its token](#5-refresh-patient-consent-for-an-open-visit) instead. Only visit ids are returned.

### Query parameters

| Name          | Type   | Required | Description             |
| ------------- | ------ | -------- | ----------------------- |
| `patient_id`  | string | Yes      | Patient's CR id         |
| `facility_id` | string | Yes      | FR code of the facility |

### Example request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/open-visits?patient_id=<patient_id>&facility_id=<facility_id>' \
  --header 'Authorization: Bearer <token>'
```

### Response `200`: open consent visits

| Field     | Type     | Description                                                   |
| --------- | -------- | ------------------------------------------------------------- |
| `visits`  | object[] | Visits with open consent. Empty means fresh consent is needed |
| `status`  | string   | Outcome status                                                |
| `message` | string   | Outcome message                                               |

```json
{
	"status": "success",
	"message": "Visit(s) fetched successfully.",
	"visits": [
		{
			"visit_id": "431f287c-8f47-4b72-be13-b91f415d3c53"
		}
	]
}
```

### Errors

| Status | Meaning                                                     |
| ------ | ----------------------------------------------------------- |
| `400`  | Missing identifiers                                         |
| `401`  | Invalid or missing authentication token                     |
| `403`  | Tenant context required                                     |
| `404`  | No open visits for this patient here. Request fresh consent |
| `500`  | Upstream failure                                            |

---

## Documentation issues to confirm

- **No open visits:** the docs describe both an empty `visits` array and a `404`. Handle both.
- **OTP examples:** the sandbox default OTP is `44012`, while the verify example uses `90701`. Use the sandbox value when testing.
- **Closure OTP recipient:** the reference calls this person both "whoever gave consent" and "the performer".
