# OTP Whitelist API

This module implements both endpoints documented in the Afya Connect HIE
**Consent → OTP Whitelist** section:

1. creating an OTP whitelist request (`POST /api/v1/patients/otp-whitelists`, `multipart/form-data`); and
2. retrieving OTP whitelist requests (`GET /api/v1/patients/otp-whitelists/callback`).

Use this flow when a beneficiary cannot complete the normal OTP or biometric
verification process.

---

## Contents

- [Runtime access](#runtime-access)
- [Endpoint inventory](#endpoint-inventory)
- [Authentication and facility context](#authentication-and-facility-context)
- [1. Create an OTP whitelist request](#1-create-an-otp-whitelist-request)
- [2. Get OTP whitelist requests](#2-get-otp-whitelist-requests)
- [Type and schema exports](#type-and-schema-exports)

---

## Runtime access

Access this module through `client.consent.otpWhitelist`:

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-108521-3", type: "fr-code" },
});

const token = await client.auth.authenticate();

const request = await client.consent.otpWhitelist.createOtpWhitelist({
	accessToken: token.access_token,
	beneficiaryCrId: "CR2594484249725-2",
	reasonType: "BIOMETRIC_FAILURE",
	reason: "Patient fingerprints could not be captured after multiple attempts.",
	biometricAttempts: 3,
	facilityFrCode: "FID-47-108521-3",
	attachments: [
		{
			documentTitle: "Support doc",
			documentType: "SUPPORT_DOCUMENT",
			fileBlob: supportPdfBlob,
			fileName: "support-document.pdf",
		},
	],
});
```

---

## Endpoint inventory

| #   | Upstream operation              | Method | Path                                | SDK method           | Documented errors   |
| --- | ------------------------------- | ------ | ----------------------------------- | -------------------- | ------------------- |
| 1   | Create an OTP whitelist request | `POST` | `/patients/otp-whitelists`          | `createOtpWhitelist` | `400`, `403`, `500` |
| 2   | Get OTP whitelist requests      | `GET`  | `/patients/otp-whitelists/callback` | `getOtpWhitelists`   | `400`, `403`        |

All paths are sent under `{baseUrl}/api/v1`.

---

## Authentication and facility context

Both endpoints require `accessToken` (`Authorization: Bearer <token>`).
`DhaClient` sends `X-Facility-Id` and `X-Facility-Id-Type` automatically, and
both methods accept an optional per-call `facility` override.

---

## 1. Create an OTP whitelist request

Submits a `multipart/form-data` request. The SDK serializes `attachments`
metadata as a JSON string in the `attachments` form field and appends each
binary file under its `file_field_name` without setting a manual `Content-Type`
header so the runtime generates the multipart boundary automatically.

| SDK property        | Wire form field            | Type                               | Required | Description                                                                                                                           |
| ------------------- | -------------------------- | ---------------------------------- | -------: | ------------------------------------------------------------------------------------------------------------------------------------- |
| `beneficiaryCrId`   | `beneficiary_cr_id`        | string                             |      Yes | Patient Client Registry number.                                                                                                       |
| `reasonType`        | `reason_type`              | `OtpWhitelistReasonType \| string` |      Yes | Reason category (open string; visible portal values: `OTHER`, `OLD`, `AMPUTEE`, `EXPIRED`, `MEDICAL_CONDITION`, `BIOMETRIC_FAILURE`). |
| `reason`            | `reason`                   | string                             |      Yes | Free-text explanation.                                                                                                                |
| `biometricAttempts` | `biometric_attempts`       | `string \| number`                 |      Yes | Number of biometric attempts already made (sent as string).                                                                           |
| `facilityFrCode`    | `facility_fr_code`         | string                             |      Yes | Facility Registry code.                                                                                                               |
| `attachments`       | `attachments` + file parts | `OtpWhitelistAttachmentInput[]`    |       No | Supporting document metadata + binary blobs.                                                                                          |

### Response notes

Returns an `OtpWhitelistRequest` (`guid`, `status`, `attachments`,
`beneficiaryCrId`, `beneficiaryName`, `facilityFrCode`, `facilityName`,
`reason`, `reasonType`, `reviewedByUser`, `reviewerResponseNotes`). Do not
assume a `200` response means approval — inspect `status` and query the review
state via `getOtpWhitelists`.

---

## 2. Get OTP whitelist requests

```ts
const list = await client.consent.otpWhitelist.getOtpWhitelists({
	accessToken: token.access_token,
	beneficiaryCrId: "CR2594484249725-2",
	facilityFrCode: "FID-47-108521-3",
});

for (const item of list.results ?? []) {
	console.log(item.guid, item.status);
}
```

| SDK property      | Wire query parameter | Required | Description                           |
| ----------------- | -------------------- | -------: | ------------------------------------- |
| `beneficiaryCrId` | `beneficiary_cr_id`  |       No | Filter by patient Client Registry ID. |
| `guid`            | `guid`               |       No | Filter by whitelist request GUID.     |
| `facilityFrCode`  | `facility_fr_code`   |       No | Filter by Facility Registry code.     |

Returns a paginated envelope (`count`, `currentPage`, `endIndex`, `next`,
`pageSize`, `previous`, `results`, `startIndex`, `totalPages`).

---

## Type and schema exports

- Class & functions: `OtpWhitelist`, `createOtpWhitelist`, `getOtpWhitelists`
- Enum constant: `otpWhitelistReasonTypes`
- Input types: `CreateOtpWhitelistParams`, `OtpWhitelistAttachmentInput`, `GetOtpWhitelistsParams`
- Response types: `OtpWhitelistRequest`, `OtpWhitelistAttachment`, `CreateOtpWhitelistResponse`, `GetOtpWhitelistsResponse`
- Schemas (via `consentSchemas`): `otpWhitelistAttachmentSchema`, `otpWhitelistRequestSchema`, `createOtpWhitelistResponseSchema`, `getOtpWhitelistsResponseSchema`, plus per-endpoint error schemas, status arrays, and description maps.
