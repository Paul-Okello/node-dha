# Minor Biometrics Enrollment API

This module implements all **three endpoints** documented in the Afya Connect
HIE **Consent → Minors Biometrics Enrollment** section:

1. enrolling a minor's fingerprint — first capture (`POST /api/v1/biometrics/enrollments`);
2. verifying an enrolled fingerprint — second capture (`POST /api/v1/biometrics/verifications`); and
3. reading a beneficiary's fingerprint enrollment status (`GET /api/v1/biometrics/enrollment-status`).

Enrollment and verification are asynchronous (`202 Accepted`): each returns a
`job_id`, and the final outcome is delivered to the facility's registered
callback endpoint. A facility without a registered callback endpoint receives
`422` before dispatch.

---

## Contents

- [Runtime access](#runtime-access)
- [Endpoint inventory](#endpoint-inventory)
- [1. Enroll a minor's fingerprint](#1-enroll-a-minors-fingerprint)
- [2. Verify a minor's enrolled fingerprint](#2-verify-a-minors-enrolled-fingerprint)
- [3. Get fingerprint enrollment status](#3-get-fingerprint-enrollment-status)
- [Recommended workflow](#recommended-workflow)
- [Type and schema exports](#type-and-schema-exports)

---

## Runtime access

Access this module through `client.consent.minorBiometricsEnrollment`:

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115307-8", type: "fr-code" },
});

const token = await client.auth.authenticate();

const status =
	await client.consent.minorBiometricsEnrollment.getEnrollmentStatus({
		accessToken: token.access_token,
		beneficiaryCode: "CR2594484249725-2",
	});
```

---

## Endpoint inventory

| #   | Upstream operation                    | Method | Path                            | SDK method            | Documented errors                        |
| --- | ------------------------------------- | ------ | ------------------------------- | --------------------- | ---------------------------------------- |
| 1   | Enroll a minor's fingerprint          | `POST` | `/biometrics/enrollments`       | `enrollFingerprint`   | `400`, `401`, `403`, `422`, `500`, `503` |
| 2   | Verify a minor's enrolled fingerprint | `POST` | `/biometrics/verifications`     | `verifyFingerprint`   | `400`, `401`, `403`, `422`, `500`, `503` |
| 3   | Get fingerprint enrollment status     | `GET`  | `/biometrics/enrollment-status` | `getEnrollmentStatus` | `400`, `401`, `403`, `500`               |

All paths are sent under `{baseUrl}/api/v1`.

---

## 1. Enroll a minor's fingerprint

Dispatches the first capture for a single finger position (`1` through `10`). A
print is not usable for consent until it is verified by a second capture.

```ts
const job = await client.consent.minorBiometricsEnrollment.enrollFingerprint({
	accessToken: token.access_token,
	agentId: "12345678",
	beneficiaryCode: "CR2594484249725-2",
	deviceId: "FP-READER-01",
	position: 3,
	workstationId: "790bf760-08e6-4fbe-b892-7b877dd52f2b-F406692C85F3",
	deadlineSeconds: 60,
});
```

| SDK property      | Wire field         | Type   | Required | Description                                                  |
| ----------------- | ------------------ | ------ | -------: | ------------------------------------------------------------ |
| `agentId`         | `agent_id`         | string |      Yes | Biometrics agent ID signed into the workstation.             |
| `beneficiaryCode` | `beneficiary_code` | string |      Yes | Minor's beneficiary CR code (including dependant suffix).    |
| `deviceId`        | `device_id`        | string |      Yes | Capture-device serial number/identifier.                     |
| `position`        | `position`         | number |      Yes | Finger position (`1` through `10`).                          |
| `workstationId`   | `workstation_id`   | string |      Yes | Workstation identifier from the hardware-server application. |
| `deadlineSeconds` | `deadline_seconds` | number |       No | Capture-window duration in seconds.                          |

Returns `{ job_id?, next_action?, status? }` (`202 Accepted`).

---

## 2. Verify a minor's enrolled fingerprint

Dispatches the second capture to confirm a finger position that was already
enrolled. Accepts the exact same parameters as `enrollFingerprint`.

```ts
const job = await client.consent.minorBiometricsEnrollment.verifyFingerprint({
	accessToken: token.access_token,
	agentId: "12345678",
	beneficiaryCode: "CR2594484249725-2",
	deviceId: "FP-READER-01",
	position: 3,
	workstationId: "790bf760-08e6-4fbe-b892-7b877dd52f2b-F406692C85F3",
});
```

If verification attempts are exhausted, the finger is retired and must be
enrolled again.

---

## 3. Get fingerprint enrollment status

Read-only lookup (does not contact a workstation or initiate a capture).

```ts
const status =
	await client.consent.minorBiometricsEnrollment.getEnrollmentStatus({
		accessToken: token.access_token,
		beneficiaryCode: "CR2594484249725-2",
	});

console.log(status.enrollment_status, status.verified, status.non_verified);
```

| SDK property      | Wire query parameter | Required | Description                                                      |
| ----------------- | -------------------- | -------: | ---------------------------------------------------------------- |
| `beneficiaryCode` | `beneficiary_code`   |      Yes | Beneficiary's Client Registry code (including dependant suffix). |

### Response notes

- `enrollment_status`: `"fully_enrolled"`, `"partially_enrolled"`, or `""` when no prints are stored.
- `verified`: array of confirmed finger positions usable for matching.
- `non_verified`: array of enrolled positions still awaiting verification.
- `total`: total stored finger positions (`verified` + `non_verified`).

---

## Recommended workflow

1. Check existing status with `getEnrollmentStatus`.
2. Enroll each needed finger position (`1`–`10`) with `enrollFingerprint` and await the callback for `job_id`.
3. Verify each enrolled position with `verifyFingerprint` and await the verification callback.
4. Re-check `getEnrollmentStatus` to confirm the position appears in `verified` before calling `client.consent.minorBiometrics.requestMatch`.

---

## Type and schema exports

- Class & functions: `MinorBiometricsEnrollment`, `enrollMinorFingerprint`, `verifyMinorFingerprint`, `getMinorEnrollmentStatus`
- Input types: `MinorFingerprintCaptureParams`, `EnrollMinorFingerprintParams`, `VerifyMinorFingerprintParams`, `GetMinorEnrollmentStatusParams`
- Response types: `BiometricsDispatchResponse`, `EnrollMinorFingerprintResponse`, `VerifyMinorFingerprintResponse`, `MinorEnrollmentStatusResponse`
- Schemas (via `consentSchemas`): `biometricsDispatchResponseSchema`, `enrollMinorFingerprintResponseSchema`, `verifyMinorFingerprintResponseSchema`, `minorEnrollmentStatusResponseSchema`, plus per-endpoint error schemas, status arrays, and description maps.
