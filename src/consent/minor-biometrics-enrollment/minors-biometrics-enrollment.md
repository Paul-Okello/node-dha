# Minors Biometrics Enrollment --- DHA AfyaConnect Consent API

Source:
https://afyaconnect.dha.go.ke/hie-api/consent/minors-biometrics-enrollment

Base URL: `https://ilm-dev.dha.go.ke/uat-middleware/api/v1`

## Purpose

This API group supports first-time fingerprint enrollment for a minor,
verification of the enrolled finger using a second capture, and
retrieval of enrollment status.

Enrollment and verification are asynchronous. Each capture returns a
`job_id`; the final outcome is delivered to the facility's registered
callback endpoint. A facility without a registered callback endpoint is
rejected with `422` before dispatch.

A fingerprint is not usable for consent immediately after the first
capture. The second capture verifies the enrolled print.

## 1. Enrol a minor's fingerprint (first capture)

-   **Method:** `POST`
-   **Path:** `/biometrics/enrollments`
-   **Full URL:**
    `https://ilm-dev.dha.go.ke/uat-middleware/api/v1/biometrics/enrollments`
-   **Content-Type:** `application/json`
-   **Authentication:** `Authorization: Bearer <token>`

### Request body

---

Field Type Required Description

---

`agent_id` string Yes ID number of the
biometrics agent
signed into the
workstation
hardware-server
application;
recorded for audit.

`beneficiary_code` string Yes Minor's beneficiary
Client Registry
code, including
dependant suffix.

`deadline_seconds` integer No Capture-window
duration. Advanced
option; normally
omit unless needed.

`device_id` string Yes Serial
number/identifier
of the capture
device from the
local agent's
device list.

`position` integer Yes Finger position to
enroll, from `1` to
`10`. Enrollment is
per finger.

`workstation_id` string Yes Workstation
identifier from the
hardware-server
application.
----------------------------------------------------------------------------

### Example request

```json
{
	"agent_id": "12345678",
	"beneficiary_code": "CR2594484249725-2",
	"deadline_seconds": 60,
	"device_id": "FP-READER-01",
	"position": 3,
	"workstation_id": "790bf760-08e6-4fbe-b892-7b877dd52f2b-F406692C85F3"
}
```

### Responses

HTTP status Meaning

---

`202` Accepted; enrollment capture dispatched
`400` Bad request, including missing required capture fields
`401` Unauthorized
`403` Forbidden
`422` Unprocessable entity; includes missing callback prerequisite
`500` Internal server error
`503` Service unavailable

### Example `202` response

```json
{
	"job_id": "9f2c1d4e-6b8a-4c37-9f10-2a5b7c3d8e41",
	"next_action": "await_callback",
	"status": "dispatched"
}
```

---

Response field Type Description

---

`job_id` string Capture request
reference. The callback
carries the same ID.

`next_action` string Always
`await_callback`; wait
for the callback.

`status` string Dispatch
acknowledgement.
`dispatched` means the
request reached the
workstation but the
finger has not yet been
read.
-----------------------------------------------------------------------

The first capture stores the print but does not yet make it usable for
consent. A later verification capture is required.

## 2. Verify a minor's enrolled fingerprint (second capture)

-   **Method:** `POST`
-   **Path:** `/biometrics/verifications`
-   **Full URL:**
    `https://ilm-dev.dha.go.ke/uat-middleware/api/v1/biometrics/verifications`
-   **Content-Type:** `application/json`
-   **Authentication:** `Authorization: Bearer <token>`

### Request body

---

Field Type Required Description

---

`agent_id` string Yes ID number of the
biometrics agent
signed into the
workstation
hardware-server
application.

`beneficiary_code` string Yes Minor's beneficiary
Client Registry
code, including
dependant suffix.

`deadline_seconds` integer No Capture-window
duration; advanced
option.

`device_id` string Yes Capture-device
serial
number/identifier
from the local
agent's device
list.

`position` integer Yes Finger position to
verify, from `1` to
`10`; it must
already have been
enrolled.

`workstation_id` string Yes Workstation
identifier from the
hardware-server
application.
----------------------------------------------------------------------------

### Example request

```json
{
	"agent_id": "12345678",
	"beneficiary_code": "CR2594484249725-2",
	"deadline_seconds": 60,
	"device_id": "FP-READER-01",
	"position": 3,
	"workstation_id": "790bf760-08e6-4fbe-b892-7b877dd52f2b-F406692C85F3"
}
```

### Responses

HTTP status Meaning

---

`202` Accepted; verification capture dispatched
`400` Bad request
`401` Unauthorized
`403` Forbidden
`422` Unprocessable entity; includes missing callback prerequisite
`500` Internal server error
`503` Service unavailable

### Example `202` response

```json
{
	"job_id": "9f2c1d4e-6b8a-4c37-9f10-2a5b7c3d8e41",
	"next_action": "await_callback",
	"status": "dispatched"
}
```

The response fields have the same meaning as the enrollment operation.
The final callback reports whether the finger was confirmed, how many
verification attempts remain when unsuccessful, and whether the finger
must be enrolled again.

A finger has a limited number of verification attempts within a short
window. Once those attempts are exhausted, the finger is retired and
must be enrolled again.

## 3. Get a beneficiary's fingerprint enrollment status

-   **Method:** `GET`
-   **Path:** `/biometrics/enrollment-status`
-   **Full URL:**
    `https://ilm-dev.dha.go.ke/uat-middleware/api/v1/biometrics/enrollment-status`
-   **Authentication:** `Authorization: Bearer <token>`

This is a read-only endpoint. It does not initiate a fingerprint capture
or contact a workstation.

### Query parameters

---

Parameter Type Required Description

---

`beneficiary_code` string Yes Beneficiary's
Client Registry
code, including
dependant suffix
where applicable.

---

### Example request

```http
GET /uat-middleware/api/v1/biometrics/enrollment-status?beneficiary_code=CR2594484249725-2
Authorization: Bearer <token>
```

### Responses

HTTP status Meaning

---

`200` OK; enrollment status returned
`400` Bad request
`401` Unauthorized
`403` Forbidden
`500` Internal server error

### Example `200` response

```json
{
	"enrollment_status": "partially_enrolled",
	"non_verified": [3],
	"total": 2,
	"verified": [1]
}
```

---

Response field Type Description

---

`enrollment_status` string Overall state:
`fully_enrolled`,
`partially_enrolled`,
or empty string when no
prints are stored.

`non_verified` integer\[\] Stored finger positions
awaiting confirmation.
These cannot satisfy a
match request yet.

`total` integer Total stored finger
positions, verified and
non-verified combined.

`verified` integer\[\] Stored and confirmed
finger positions. These
can be used for
matching.
-----------------------------------------------------------------------

When no prints are stored, the portal says `total` is `0` and
`enrollment_status` is an empty string.

## Recommended workflow

1.  **Check existing enrollment:** Call
    `GET /biometrics/enrollment-status`.
2.  **Enroll a finger:** For each desired finger position not yet
    stored, call `POST /biometrics/enrollments`.
3.  **Wait for callback:** Correlate the callback with the returned
    `job_id`.
4.  **Verify the finger:** After successful first capture, call
    `POST /biometrics/verifications` for the same beneficiary and
    position.
5.  **Wait for verification callback:** Use its result to determine
    whether the finger is confirmed or must be re-enrolled.
6.  **Re-check status:** Call the enrollment-status endpoint and confirm
    the position appears in `verified`.
7.  **Use for matching:** Only verified finger positions should be
    relied on for a minor's biometric match.

## Important implementation rules

-   Enrollment is per finger; repeat the enrollment operation for each
    position required.
-   Valid enrollment positions are `1` through `10`.
-   Verification must target a position already enrolled.
-   Use the child's own Client Registry ID, including the dependant
    suffix.
-   Register the facility callback endpoint before dispatching
    enrollment or verification.
-   Do not treat `202 Accepted` as proof that the fingerprint was
    captured or verified. It confirms dispatch only.
-   Do not poll for the final capture result; await the callback.
-   If verification attempts are exhausted, the finger must be enrolled
    again.

## Source coverage and caveat

The portal documents the listed status codes and response fields. It
does not publish separate error-body schemas or example error payloads
for the non-success statuses. The callback payload's complete schema is
not reproduced on this endpoint page; implement it against the relevant
callback documentation and validate in UAT.
