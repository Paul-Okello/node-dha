# Authorizations API

This module implements all **three endpoints** documented in the Afya Connect
HIE **Consent → Authorizations** section.

It provides a type-safe TypeScript interface for:

1. creating a patient consent authorization via OTP or biometrics;
2. retrieving existing authorizations by consent token, patient ID, or GUID; and
3. rejecting a pending biometrics authorization so a fresh one can be created.

---

## Contents

- [Runtime access](#runtime-access)
- [Endpoint inventory](#endpoint-inventory)
- [Authentication and facility context](#authentication-and-facility-context)
- [1. Create a new authorization](#1-create-a-new-authorization)
- [2. Retrieve an existing authorization](#2-retrieve-an-existing-authorization)
- [3. Reject a pending biometrics authorization](#3-reject-a-pending-biometrics-authorization)
- [Response validation and error handling](#response-validation-and-error-handling)
- [Type and schema exports](#type-and-schema-exports)

---

## Runtime access

Access this module through `client.consent.authorizations`:

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115307-8", type: "fr-code" },
});

const token = await client.auth.authenticate();

const authorization = await client.consent.authorizations.createAuthorization({
	accessToken: token.access_token,
	patientId: "CR2594484249725-2",
	serviceType: "OUTPATIENT",
	otp: "123456",
	interventions: ["SHA-19-404"],
});
```

---

## Endpoint inventory

| #   | Upstream operation                        | Method | Path                                            | SDK method            | Documented errors   |
| --- | ----------------------------------------- | ------ | ----------------------------------------------- | --------------------- | ------------------- |
| 1   | Create a new authorization                | `POST` | `/claims/authorize`                             | `createAuthorization` | `400`, `403`, `500` |
| 2   | Retrieve an existing authorization        | `GET`  | `/claims/authorizations`                        | `getAuthorizations`   | `400`, `403`, `500` |
| 3   | Reject a pending biometrics authorization | `POST` | `/claims/authorizations/{consent_token}/reject` | `rejectAuthorization` | `400`, `403`, `500` |

All paths are sent under `{baseUrl}/api/v1`.

---

## Authentication and facility context

Every operation requires `accessToken` (`Authorization: Bearer <token>`).
`DhaClient` sends the configured `facility` as `X-Facility-Id` and
`X-Facility-Id-Type` on every request, and all three operations accept an
optional per-call `facility` override.

---

## 1. Create a new authorization

### OTP variant

```ts
const auth = await client.consent.authorizations.createAuthorization({
	accessToken: token.access_token,
	patientId: "CR2594484249725-2",
	serviceType: "OUTPATIENT",
	otp: "123456",
	interventions: ["SHA-19-404"],
});
```

| SDK property    | Wire field            | Type                                    | Required | Description                                  |
| --------------- | --------------------- | --------------------------------------- | -------: | -------------------------------------------- |
| `patientId`     | `patient_id`          | string                                  |      Yes | Patient Client Registry ID.                  |
| `serviceType`   | `service_type`        | `"OUTPATIENT" \| "INPATIENT" \| string` |      Yes | Visit service type.                          |
| `otp`           | `otp`                 | string                                  |      Yes | One-time password sent to the patient.       |
| `interventions` | `interventions`       | `string[]`                              |      Yes | Intervention codes for the visit's services. |
| `extra`         | merged into JSON body | `Record<string, unknown>`               |       No | Optional extra wire fields.                  |

### Biometrics / Minors Biometrics variant

Because the portal does not expose the complete property lists for the
Biometrics and Minors Biometrics `oneOf` variants, `createAuthorization` also
accepts a raw `body` object so callers are not blocked by undocumented fields:

```ts
const auth = await client.consent.authorizations.createAuthorization({
	accessToken: token.access_token,
	body: {
		agent_id: "12345678",
		authorizing_device_os: "android",
		ekyc_provider_id: "ekyc-1",
		interventions: ["SHA-19-404"],
	},
});
```

### Response notes

Returns an `Authorization` object (`200`) with all 43 documented properties typed
as optional/nullable, numeric-string coercion on integer/number fields, and
preserved upstream spellings (including `shaVerificationRequest.embededToken`).
Unknown properties returned by DHA are preserved.

---

## 2. Retrieve an existing authorization

Supply **exactly one** of `token`, `patientId`, or `guid`. Supplying none or
more than one is a compile-time TypeScript error.

```ts
const byToken = await client.consent.authorizations.getAuthorizations({
	accessToken: token.access_token,
	token: "<consent_token>",
});

const byPatient = await client.consent.authorizations.getAuthorizations({
	accessToken: token.access_token,
	patientId: "CR2594484249725-2",
});

const byGuid = await client.consent.authorizations.getAuthorizations({
	accessToken: token.access_token,
	guid: "<authorization_guid>",
});
```

| SDK property | Wire query parameter | Required     | Description                     |
| ------------ | -------------------- | ------------ | ------------------------------- |
| `token`      | `token`              | One of three | Consent token.                  |
| `patientId`  | `patient_id`         | One of three | Beneficiary Client Registry ID. |
| `guid`       | `guid`               | One of three | Authorization GUID.             |

### Response notes

The portal does not publish a sample body for this endpoint. The schema accepts
either a single `Authorization` object or an `Authorization[]` array without
triggering `onResponseIssue`.

---

## 3. Reject a pending biometrics authorization

Rejects an authorization stuck in `PENDING` (for example after the biometric
capture timer expires) so a new authorization can be created.

```ts
const result = await client.consent.authorizations.rejectAuthorization({
	accessToken: token.access_token,
	consentToken: "<consent_token>",
});

console.log(result.message);
```

| SDK property   | Wire parameter         | Required | Description                                |
| -------------- | ---------------------- | -------: | ------------------------------------------ |
| `consentToken` | path `{consent_token}` |      Yes | Consent token (URL-encoded automatically). |

Sends `POST` with no request body. Returns `{ message?: string | null }`.

---

## Response validation and error handling

- Successful `2xx` responses are never rejected on schema mismatch; any issue
  is reported to `onResponseIssue` while returning the raw payload.
- Non-`2xx` responses throw `DhaApiError` with `parsedError` parsed against the
  loose `consentErrorSchema` and the raw body preserved in `responseBody`.

---

## Type and schema exports

- Class & functions: `Authorizations`, `createAuthorization`, `getAuthorizations`, `rejectAuthorization`
- Enum constant: `authorizationServiceTypes`
- Input types: `CreateAuthorizationParams`, `CreateOtpAuthorizationParams`, `CreateRawAuthorizationParams`, `GetAuthorizationsParams`, `AuthorizationByToken`, `AuthorizationByPatientId`, `AuthorizationByGuid`, `RejectAuthorizationParams`
- Response types: `Authorization`, `ShaVerificationRequest`, `CreateAuthorizationResponse`, `GetAuthorizationsResponse`, `RejectAuthorizationResponse`
- Schemas (via `consentSchemas`): `authorizationSchema`, `shaVerificationRequestSchema`, `createAuthorizationResponseSchema`, `getAuthorizationsResponseSchema`, `rejectAuthorizationResponseSchema`, plus per-endpoint error schemas, status arrays, and description maps.
