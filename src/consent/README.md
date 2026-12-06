# Consent APIs

This folder contains the SDK modules for the **Consent** section of the Afya
Connect / DHA integration surface, exposed on `DhaClient` as `client.consent`.

The namespace contains **seven implemented API groups** covering **23 endpoints**:

- [`authorizations/`](./authorizations/README.md) (`client.consent.authorizations`) — create OTP or biometrics authorizations, retrieve existing authorizations, and reject pending biometrics authorizations.
- [`status-callbacks/`](./status-callbacks/README.md) (`client.consent.statusCallbacks`) — create tenants and manage callback endpoints and operations for asynchronous status deliveries.
- [`send-otp/`](./send-otp/README.md) (`client.consent.sendOtp`) — send visit authorization OTPs and discharge OTPs.
- [`get-otp-contact/`](./get-otp-contact/README.md) (`client.consent.getOtpContact`) — retrieve registered beneficiary contacts and contact IDs.
- [`otp-whitelist/`](./otp-whitelist/README.md) (`client.consent.otpWhitelist`) — submit multipart OTP whitelist requests with supporting documents and query whitelist requests.
- [`minor-biometrics/`](./minor-biometrics/README.md) (`client.consent.minorBiometrics`) — dispatch asynchronous fingerprint matches for minors and perform reconciliation reads.
- [`minor-biometrics-enrollment/`](./minor-biometrics-enrollment/README.md) (`client.consent.minorBiometricsEnrollment`) — enroll a minor's fingerprint, verify the enrolled finger, and read enrollment status.

---

## Runtime access

`DhaClient` exposes this namespace as `client.consent` (backed by `ConsentApi`,
distinct from `client.shr.consent`):

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115307-8", type: "fr-code" },
});

const token = await client.auth.authenticate();

const contacts = await client.consent.getOtpContact.getPatientContacts({
	accessToken: token.access_token,
	patientId: "CR2594484249725-2",
});
```

---

## Endpoint inventory

| Group                       | Method   | Path                                                      | SDK method                                                     |
| --------------------------- | -------- | --------------------------------------------------------- | -------------------------------------------------------------- |
| `authorizations`            | `POST`   | `/claims/authorize`                                       | `client.consent.authorizations.createAuthorization`            |
| `authorizations`            | `GET`    | `/claims/authorizations`                                  | `client.consent.authorizations.getAuthorizations`              |
| `authorizations`            | `POST`   | `/claims/authorizations/{consent_token}/reject`           | `client.consent.authorizations.rejectAuthorization`            |
| `statusCallbacks`           | `POST`   | `/tenants`                                                | `client.consent.statusCallbacks.createTenant`                  |
| `statusCallbacks`           | `POST`   | `/tenants/{tenant_id}/endpoints`                          | `client.consent.statusCallbacks.registerCallbackEndpoint`      |
| `statusCallbacks`           | `POST`   | `/tenants/_/endpoints/{endpoint_id}/operations`           | `client.consent.statusCallbacks.registerCallbackOperation`     |
| `statusCallbacks`           | `GET`    | `/tenants/{tenant_id}/endpoints`                          | `client.consent.statusCallbacks.listCallbackEndpoints`         |
| `statusCallbacks`           | `GET`    | `/tenants/{tenant_id}/endpoints/{endpoint_id}/operations` | `client.consent.statusCallbacks.listCallbackOperations`        |
| `statusCallbacks`           | `PATCH`  | `/tenants/endpoints/{endpoint_id}`                        | `client.consent.statusCallbacks.updateCallbackEndpoint`        |
| `statusCallbacks`           | `DELETE` | `/tenants/endpoints/{endpoint_id}`                        | `client.consent.statusCallbacks.deleteCallbackEndpoint`        |
| `statusCallbacks`           | `GET`    | `/tenants/endpoints/operations/{operation_id}`            | `client.consent.statusCallbacks.getCallbackOperation`          |
| `statusCallbacks`           | `PATCH`  | `/tenants/endpoints/operations/{operation_id}`            | `client.consent.statusCallbacks.updateCallbackOperation`       |
| `statusCallbacks`           | `DELETE` | `/tenants/endpoints/operations/{operation_id}`            | `client.consent.statusCallbacks.deleteCallbackOperation`       |
| `sendOtp`                   | `POST`   | `/claims/otp`                                             | `client.consent.sendOtp.sendVisitOtp`                          |
| `sendOtp`                   | `POST`   | `/claims/otp/discharge`                                   | `client.consent.sendOtp.sendDischargeOtp`                      |
| `getOtpContact`             | `GET`    | `/patients/contacts`                                      | `client.consent.getOtpContact.getPatientContacts`              |
| `otpWhitelist`              | `POST`   | `/patients/otp-whitelists`                                | `client.consent.otpWhitelist.createOtpWhitelist`               |
| `otpWhitelist`              | `GET`    | `/patients/otp-whitelists/callback`                       | `client.consent.otpWhitelist.getOtpWhitelists`                 |
| `minorBiometrics`           | `POST`   | `/biometrics/matches`                                     | `client.consent.minorBiometrics.requestMatch`                  |
| `minorBiometrics`           | `GET`    | `/biometrics/matches/{match_id}`                          | `client.consent.minorBiometrics.getMatch`                      |
| `minorBiometricsEnrollment` | `POST`   | `/biometrics/enrollments`                                 | `client.consent.minorBiometricsEnrollment.enrollFingerprint`   |
| `minorBiometricsEnrollment` | `POST`   | `/biometrics/verifications`                               | `client.consent.minorBiometricsEnrollment.verifyFingerprint`   |
| `minorBiometricsEnrollment` | `GET`    | `/biometrics/enrollment-status`                           | `client.consent.minorBiometricsEnrollment.getEnrollmentStatus` |

All paths are sent under `{baseUrl}/api/v1`.

---

## Design conventions

### 1. Loose, resilient response validation

Every response schema under `src/schemas/consent/` follows the repository's
non-strict validation rules:

- object schemas use `z.looseObject(...)`, preserving unknown upstream fields;
- response properties are optional and nullable so `null` values or omitted
  fields never trigger spurious validation warnings;
- numeric and integer fields use `numericLike` / `integerLike` so numeric
  strings (such as `"60000"` or `"1"`) coerce cleanly to numbers;
- upstream wire spellings (such as `embededToken`) are preserved as published;
- a schema mismatch on a `2xx` response never throws — `HttpClient` returns the
  raw body and reports the `DhaResponseValidationError` to `onResponseIssue`.

### 2. Explicit bearer tokens and facility context

Every operation requires `accessToken` explicitly. `DhaClient` sends the
configured `facility` as `X-Facility-Id` and `X-Facility-Id-Type` on every
request; operations whose documentation lists facility headers
(`authorizations`, `send-otp`, and `otp-whitelist`) also accept a per-call
`facility` override.

### 3. Error handling

The DHA portal lists error status codes for these endpoints without publishing
distinct error-body examples. All Consent endpoints share a loose
`consentErrorSchema` (`{ code?, details?, error?, message?, source?, trace_id? }`)
while exporting per-endpoint error schema aliases, status unions, and
`satisfies`-checked error-description maps under `consentSchemas`.

---

## Module documentation

- [Authorizations API README](./authorizations/README.md)
- [Status Callbacks API README](./status-callbacks/README.md)
- [Send OTP API README](./send-otp/README.md)
- [Get OTP Contact API README](./get-otp-contact/README.md)
- [OTP Whitelist API README](./otp-whitelist/README.md)
- [Minor Biometrics API README](./minor-biometrics/README.md)
- [Minor Biometrics Enrollment API README](./minor-biometrics-enrollment/README.md)
