# Send OTP API

This module implements both endpoints documented in the Afya Connect HIE
**Consent → Send OTP** section:

1. sending a visit authorization OTP (`POST /api/v1/claims/otp`); and
2. sending a discharge OTP (`POST /api/v1/claims/otp/discharge`).

---

## Contents

- [Runtime access](#runtime-access)
- [Endpoint inventory](#endpoint-inventory)
- [Authentication and facility context](#authentication-and-facility-context)
- [1. Send visit OTP](#1-send-visit-otp)
- [2. Send discharge OTP](#2-send-discharge-otp)
- [Type and schema exports](#type-and-schema-exports)

---

## Runtime access

Access this module through `client.consent.sendOtp`:

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115307-8", type: "fr-code" },
});

const token = await client.auth.authenticate();

const sent = await client.consent.sendOtp.sendVisitOtp({
	accessToken: token.access_token,
	patientId: "CR2594484249725-2",
	interventionCodes: ["SHA-18-005"],
	contactId: 1,
});
```

---

## Endpoint inventory

| #   | Upstream operation | Method | Path                    | SDK method         | Documented errors          |
| --- | ------------------ | ------ | ----------------------- | ------------------ | -------------------------- |
| 1   | Send visit OTP     | `POST` | `/claims/otp`           | `sendVisitOtp`     | `400`, `401`, `403`, `500` |
| 2   | Send discharge OTP | `POST` | `/claims/otp/discharge` | `sendDischargeOtp` | `400`, `401`, `403`, `500` |

All paths are sent under `{baseUrl}/api/v1`.

---

## Authentication and facility context

Both endpoints require `accessToken` (`Authorization: Bearer <token>`).
`DhaClient` sends `X-Facility-Id` and `X-Facility-Id-Type` automatically, and
both methods accept an optional per-call `facility` override.

---

## 1. Send visit OTP

Sends a one-time password to a beneficiary's registered contact to authorize
starting a visit. Retrieve contact IDs first with
`client.consent.getOtpContact.getPatientContacts` if staff should choose a
destination; omitting `contactId` uses the beneficiary's primary confirmed
contact.

```ts
const result = await client.consent.sendOtp.sendVisitOtp({
	accessToken: token.access_token,
	patientId: "CR2594484249725-2",
	interventionCodes: ["SHA-18-005"],
	contactId: 1,
});
```

| SDK property        | Wire field           | Type       | Required | Description                                      |
| ------------------- | -------------------- | ---------- | -------: | ------------------------------------------------ |
| `patientId`         | `patient_id`         | string     |      Yes | Beneficiary's Client Registry ID.                |
| `interventionCodes` | `intervention_codes` | `string[]` |      Yes | SHA intervention codes authorized for the visit. |
| `contactId`         | `contact_id`         | number     |       No | Contact ID from `GET /patients/contacts`.        |

### Response notes

Returns `{ data?: { status?: string | null } | null, message?: string | null }`
as a loose object preserving any additional fields returned by DHA.

---

## 2. Send discharge OTP

Sends a discharge OTP using the `consentToken` returned when the visit was
authorized.

```ts
const result = await client.consent.sendOtp.sendDischargeOtp({
	accessToken: token.access_token,
	consentToken: "<consent_token_from_visit_authorization>",
	patientId: "CR2594484249725-2",
});
```

| SDK property   | Wire field      | Type   | Required | Description                             |
| -------------- | --------------- | ------ | -------: | --------------------------------------- |
| `consentToken` | `consent_token` | string |      Yes | Consent token from visit authorization. |
| `patientId`    | `patient_id`    | string |      Yes | Beneficiary's Client Registry ID.       |

---

## Type and schema exports

- Class & functions: `SendOtp`, `sendVisitOtp`, `sendDischargeOtp`
- Input types: `SendVisitOtpParams`, `SendDischargeOtpParams`
- Response types: `SendOtpResponse`, `SendVisitOtpResponse`, `SendDischargeOtpResponse`
- Schemas (via `consentSchemas`): `sendOtpResponseSchema`, `sendVisitOtpResponseSchema`, `sendDischargeOtpResponseSchema`, plus per-endpoint error schemas, status arrays, and description maps.
