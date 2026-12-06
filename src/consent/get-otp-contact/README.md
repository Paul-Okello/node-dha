# Get OTP Contact API

This module implements the endpoint documented in the Afya Connect HIE
**Consent → Get OTP Contact** section (`GET /api/v1/patients/contacts`).

Use it to retrieve a beneficiary's registered contacts and obtain a valid
`contact_id` before calling `client.consent.sendOtp.sendVisitOtp`.

---

## Runtime access

Access this module through `client.consent.getOtpContact`:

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

const confirmed = (contacts.results ?? []).filter(
	(contact) => contact.active && contact.isConfirmed,
);
```

---

## Endpoint inventory

| #   | Upstream operation   | Method | Path                 | SDK method           | Documented errors |
| --- | -------------------- | ------ | -------------------- | -------------------- | ----------------- |
| 1   | Get patient contacts | `GET`  | `/patients/contacts` | `getPatientContacts` | `400`             |

All paths are sent under `{baseUrl}/api/v1`.

---

## Parameters

| SDK property  | Wire parameter           | Type                     | Required | Description                   |
| ------------- | ------------------------ | ------------------------ | -------: | ----------------------------- |
| `patientId`   | `patient_id` query param | string                   |      Yes | Patient's Client Registry ID. |
| `accessToken` | `Authorization` header   | string                   |      Yes | Bearer access token.          |
| `headers`     | HTTP headers             | `Record<string, string>` |       No | Additional request headers.   |
| `signal`      | fetch abort signal       | `AbortSignal`            |       No | Cancels the request.          |

---

## Response notes

Returns `{ count?: number | null, results?: PatientContact[] | null }`, where
each `PatientContact` can contain:

- `id` — integer contact identifier (pass as `contactId` to `sendVisitOtp`);
- `active` — whether the contact is active;
- `isConfirmed` — whether the contact is confirmed;
- `contactType` — contact type (for example `MOBILE`);
- `contactValue` — contact value (for example a phone number).

Numeric strings in `count` and `id` are coerced to numbers, nullable/omitted
fields are tolerated, and extra fields from DHA are preserved.

---

## Type and schema exports

- Class & function: `GetOtpContact`, `getPatientContacts`
- Input type: `GetPatientContactsParams`
- Response types: `PatientContact`, `PatientContactsResponse`
- Schemas (via `consentSchemas`): `patientContactSchema`, `patientContactsResponseSchema`, `getPatientContactsErrorSchema`, `getPatientContactsErrorStatuses`, `getPatientContactsErrorDescriptions`.
