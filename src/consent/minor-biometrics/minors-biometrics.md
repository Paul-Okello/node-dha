# Minors Biometrics --- DHA AfyaConnect Consent API

Source: https://afyaconnect.dha.go.ke/hie-api/consent/minors-biometrics

Base URL: `https://ilm-dev.dha.go.ke/uat-middleware/api/v1`

## Purpose

Dispatches a fingerprint match for a minor to a registered workstation.
The request is asynchronous: the initial response acknowledges dispatch
and the final match verdict is delivered to the facility's registered
callback endpoint.

The child's own beneficiary Client Registry ID, including the dependant
suffix, must be sent as `health_id`. It must match the `patient_id`
later supplied to the visit or authorization operation; otherwise the
authorization is refused for subject mismatch.

## 1. Request a fingerprint match for a minor

-   **Method:** `POST`
-   **Path:** `/biometrics/matches`
-   **Full URL:**
    `https://ilm-dev.dha.go.ke/uat-middleware/api/v1/biometrics/matches`
-   **Content-Type:** `application/json`
-   **Authentication:** `Authorization: Bearer <token>`

### Request body

---

Field Type Required Description

---

`agent_id` string Yes ID number of the
biometrics agent
signed into the
workstation's
hardware-server
application.
Recorded for audit.

`deadline_seconds` integer No Capture-window
duration in
seconds. Advanced
option; normally
leave unset unless
there is a reason
to change the
default.

`device_id` string Yes Specific
capture-device
identifier/serial
number from the
workstation agent's
device list.

`health_id` string Yes Minor's beneficiary
Client Registry
code, including
dependant suffix.
Must be the child's
own ID and match
the later
`patient_id`.

`position` integer No Finger position to
match. Defaults to
`0`, meaning any
enrolled finger for
a minor. Specific
positions can be
obtained from
enrollment status.

`workstation_id` string Yes Workstation
identifier from the
hardware-server
application.
----------------------------------------------------------------------------

### Example request

```json
{
	"agent_id": "12345678",
	"deadline_seconds": 60,
	"device_id": "FP-READER-01",
	"health_id": "CR2594484249725-2",
	"position": 0,
	"workstation_id": "790bf760-08e6-4fbe-b892-7b877dd52f2b-F406692C85F3"
}
```

### Responses

HTTP status Meaning

---

`202` Accepted; match dispatched to workstation
`400` Bad request, including missing required capture identifiers
`401` Unauthorized
`403` Forbidden
`422` Unprocessable entity
`500` Internal server error
`503` Service unavailable

### `202` response structure

```json
{
	"match_id": "9f2c1d4e-6b8a-4c37-9f10-2a5b7c3d8e41",
	"matched": false,
	"status": "pending",
	"next_action": {
		"type": "await_callback"
	}
}
```

This is a simplified illustration of the documented response fields. The
portal's response schema also describes the following fields, which may
be absent until the capture reaches a terminal state or the match is
used:

---

Field Type Description

---

`match_id` string Match record
identifier.

`matched` boolean `true` only for a
successful match;
`false` for other
states, including
pending.

`status` string enum `pending`, `matched`,
`no_match`, or
`failed`.

`next_action` object While running,
indicates
`await_callback`; after
terminal state, type is
`none`.

`error_code` string Machine-readable reason
for unsuccessful match.
Example:
`deadline_exceeded`.

`error_detail` string Human-readable
explanation; do not
branch on this value.

`expires_at` string RFC 3339 expiry
timestamp. The
freshness window is 600
seconds from the
capture instant
reported by the
workstation.

`authorization_id` string Authorization
identifier minted from
this match; absent
until used. A match is
single-use.
-----------------------------------------------------------------------

**Callback behaviour:** The final verdict is pushed to the facility's
registered callback endpoint. The portal explicitly says there is
nothing to poll for the primary workflow. The callback uses the same
endpoint that receives claim notifications and inherits its
authentication, signing, and retry behaviour.

## 2. Read a minor's fingerprint match

-   **Method:** `GET`
-   **Path:** `/biometrics/matches/{match_id}`
-   **Full URL:**
    `https://ilm-dev.dha.go.ke/uat-middleware/api/v1/biometrics/matches/{match_id}`
-   **Authentication:** `Authorization: Bearer <token>`

### Path parameters

---

Parameter Type Required Description

---

`match_id` string Yes Identifier returned by
`POST /biometrics/matches`.

---

### Example request

```http
GET /uat-middleware/api/v1/biometrics/matches/9f2c1d4e-6b8a-4c37-9f10-2a5b7c3d8e41
Authorization: Bearer <token>
```

### Responses

HTTP status Meaning

---

`200` Current state of the match
`400` Bad request
`401` Unauthorized
`403` Forbidden
`404` Match not found
`500` Internal server error

### Example `200` response

```json
{
	"authorization_id": null,
	"error_code": null,
	"error_detail": null,
	"expires_at": null,
	"match_id": "9f2c1d4e-6b8a-4c37-9f10-2a5b7c3d8e41",
	"matched": false,
	"next_action": {
		"type": "await_callback"
	},
	"status": "pending"
}
```

The example illustrates a pending match. A completed response can
contain `matched`, `no_match`, or `failed` status and associated
error/expiry fields.

### Match lifecycle

---

Status Meaning Application action

---

`pending` Capture has not Wait for callback.
resolved; no callback  
verdict yet.

`matched` Fingerprint matched. This is the only status
that can authorize.

`no_match` Capture completed but Request a fresh
did not match an capture.
enrolled print.

`failed` Attempt produced no Request a fresh
verdict, e.g. capture capture; inspect
deadline elapsed. `error_code`.
-----------------------------------------------------------------------

The GET operation is a reconciliation read for a missed callback, not a
polling mechanism. Do not call it in a loop.

## Implementation notes

1.  Register the facility callback endpoint before using this
    asynchronous workflow.
2.  Supply all four required capture identifiers: `health_id`,
    `workstation_id`, `device_id`, and `agent_id`.
3.  Use the minor's own dependant Client Registry ID, including suffix.
4.  Treat `match_id` as the correlation key between the request and
    callback.
5.  A successful match is single-use when converted into authorization.
6.  The `matched` boolean is false while pending; do not interpret that
    as a final failed match.

## Source coverage and caveat

The portal lists the response codes and field schema. Its displayed
example response includes a combination of
`error_code: deadline_exceeded` and `status: matched`, which appears
internally inconsistent. Validate actual callback and API payloads in
UAT and use the documented `status` lifecycle and machine-readable
`error_code` rather than relying on that inconsistent sample.
