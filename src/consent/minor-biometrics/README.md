# Minor Biometrics API

This module implements both endpoints documented in the Afya Connect HIE
**Consent → Minors Biometrics** section:

1. dispatching an asynchronous fingerprint match for a minor (`POST /api/v1/biometrics/matches`); and
2. performing a reconciliation read of a match record (`GET /api/v1/biometrics/matches/{match_id}`).

The match workflow is asynchronous: `requestMatch` returns `202 Accepted` and
the final verdict is delivered to the facility's registered callback endpoint.
Do not poll `getMatch` in a loop — use it only to reconcile a missed callback.

---

## Contents

- [Runtime access](#runtime-access)
- [Endpoint inventory](#endpoint-inventory)
- [1. Request a fingerprint match for a minor](#1-request-a-fingerprint-match-for-a-minor)
- [2. Read a minor's fingerprint match](#2-read-a-minors-fingerprint-match)
- [Match lifecycle](#match-lifecycle)
- [Type and schema exports](#type-and-schema-exports)

---

## Runtime access

Access this module through `client.consent.minorBiometrics`:

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115307-8", type: "fr-code" },
});

const token = await client.auth.authenticate();

const match = await client.consent.minorBiometrics.requestMatch({
	accessToken: token.access_token,
	agentId: "12345678",
	deviceId: "FP-READER-01",
	healthId: "CR2594484249725-2",
	workstationId: "790bf760-08e6-4fbe-b892-7b877dd52f2b-F406692C85F3",
	position: 0,
});
```

---

## Endpoint inventory

| #   | Upstream operation                      | Method | Path                             | SDK method     | Documented errors                        |
| --- | --------------------------------------- | ------ | -------------------------------- | -------------- | ---------------------------------------- |
| 1   | Request a fingerprint match for a minor | `POST` | `/biometrics/matches`            | `requestMatch` | `400`, `401`, `403`, `422`, `500`, `503` |
| 2   | Read a minor's fingerprint match        | `GET`  | `/biometrics/matches/{match_id}` | `getMatch`     | `400`, `401`, `403`, `404`, `500`        |

All paths are sent under `{baseUrl}/api/v1`.

---

## 1. Request a fingerprint match for a minor

Register the facility's callback endpoint first via
`client.consent.statusCallbacks`. Always send the minor's own beneficiary Client
Registry ID (including dependant suffix) as `healthId` — it must match the
`patient_id` supplied later to the authorization request.

| SDK property      | Wire field         | Type   | Required | Description                                                      |
| ----------------- | ------------------ | ------ | -------: | ---------------------------------------------------------------- |
| `agentId`         | `agent_id`         | string |      Yes | Biometrics agent ID signed into the workstation hardware server. |
| `deviceId`        | `device_id`        | string |      Yes | Capture-device identifier/serial number.                         |
| `healthId`        | `health_id`        | string |      Yes | Minor's own beneficiary CR ID (including dependant suffix).      |
| `workstationId`   | `workstation_id`   | string |      Yes | Workstation identifier from the hardware-server application.     |
| `deadlineSeconds` | `deadline_seconds` | number |       No | Capture-window duration in seconds.                              |
| `position`        | `position`         | number |       No | Finger position (`0` means any enrolled finger).                 |

---

## 2. Read a minor's fingerprint match

Reconciliation read for a missed callback. `matchId` is URL-encoded
automatically.

```ts
const current = await client.consent.minorBiometrics.getMatch({
	accessToken: token.access_token,
	matchId: match.match_id!,
});
```

---

## Match lifecycle

| `status`   | Meaning                                                  | Recommended action        |
| ---------- | -------------------------------------------------------- | ------------------------- |
| `pending`  | Capture has not resolved yet (`matched` is `false`).     | Wait for the callback.    |
| `matched`  | Fingerprint matched (single-use; 600s freshness window). | Proceed to authorization. |
| `no_match` | Capture completed without matching an enrolled print.    | Request a fresh capture.  |
| `failed`   | Attempt produced no verdict (inspect `error_code`).      | Request a fresh capture.  |

---

## Type and schema exports

- Class & functions: `MinorBiometrics`, `requestMinorFingerprintMatch`, `getMinorFingerprintMatch`
- Enum constant: `minorBiometricsMatchStatuses`
- Input types: `RequestMinorFingerprintMatchParams`, `GetMinorFingerprintMatchParams`
- Response types: `MinorBiometricsMatch`, `MinorBiometricsNextAction`, `MinorBiometricsMatchStatus`
- Schemas (via `consentSchemas`): `minorBiometricsMatchSchema`, `minorBiometricsNextActionSchema`, plus per-endpoint error schemas, status arrays, and description maps.
