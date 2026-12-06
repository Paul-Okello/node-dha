# Preauths API

This module implements all **five endpoints** documented in the Afya Connect HIE
**eClaims → Preauths** section, accessed as
`client.claimsAndPreAuths.preauths`.

---

## Endpoint inventory

| #   | Upstream operation                         | Method   | Path                             | SDK method               | Documented errors          |
| --- | ------------------------------------------ | -------- | -------------------------------- | ------------------------ | -------------------------- |
| 1   | Fetch a preauthorization                   | `GET`    | `/preauths`                      | `getPreauth`             | `400`, `403`, `500`        |
| 2   | Create a preauthorization                  | `POST`   | `/preauths`                      | `createPreauth`          | `400`, `403`, `500`        |
| 3   | Cancel a preauthorization                  | `POST`   | `/preauths/cancel`               | `cancelPreauth`          | `400`, `403`, `500`        |
| 4   | Remove a diagnosis from a preauthorization | `DELETE` | `/preauths/diagnoses/{icd_code}` | `removePreauthDiagnosis` | `400`, `401`, `403`, `500` |
| 5   | Remove a doctor from a preauthorization    | `DELETE` | `/preauths/doctors`              | `removePreauthDoctor`    | `400`, `401`, `403`, `500` |

All paths are sent under `{baseUrl}/api/v1`.

---

## 1. Fetch a preauthorization

```ts
const preauth = await client.claimsAndPreAuths.preauths.getPreauth({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
});
```

---

## 2. Create a preauthorization

Submits a `multipart/form-data` request. Pass either structured fields (where
`items`, `diagnoses`, and `doctors` are JSON-stringified automatically when
given as arrays) or a raw `formData: FormData` payload for full control over
undocumented inner fields:

```ts
const preauth = await client.claimsAndPreAuths.preauths.createPreauth({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	interventionCode: "SHA-19-404",
	serviceStart: "2026-01-01T08:00:00Z",
	serviceEnd: "2026-01-03T08:00:00Z",
	providerNotificationEmail: "claims@example.org",
	items: [{ name: "CT Scan" }],
	diagnoses: [{ code: "A09" }],
	doctors: [{ registration_number: "A00000" }],
	attachments: [{ fileBlob: reportBlob, fileName: "report.pdf" }],
});
```

---

## 3. Cancel a preauthorization

Valid while the preauth is in `DRAFT`, `FINALISED`, `PENDING_DOCTOR_APPROVAL`,
or pending clarification.

```ts
const cancelled = await client.claimsAndPreAuths.preauths.cancelPreauth({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	interventionCode: "SHA-19-404",
});
```

---

## 4. Remove a diagnosis from a preauthorization

URL-encodes `icdCode` in the path and sends `{ consent_token, icd_code, intervention_code }` in the JSON body.

```ts
await client.claimsAndPreAuths.preauths.removePreauthDiagnosis({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	icdCode: "A09",
	interventionCode: "SHA-19-404",
});
```

---

## 5. Remove a doctor from a preauthorization

```ts
await client.claimsAndPreAuths.preauths.removePreauthDoctor({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	interventionCode: "SHA-19-404",
	practitionerRegistrationNumber: "A00000",
});
```

---

## Type and schema exports

- Class & functions: `Preauths`, `getPreauth`, `createPreauth`, `cancelPreauth`, `removePreauthDiagnosis`, `removePreauthDoctor`
- Schemas: `preauthsSchemas` (`preauthSchema`, `preauthDeletionResponseSchema`, nested attachment/diagnosis/doctor/item/note schemas, error schemas, statuses, and descriptions).
