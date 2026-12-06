# General eClaims API (Visit Start & Claim Dispatch)

This module groups the core virtual-claim lifecycle operations documented in
the Afya Connect HIE **eClaims → Start Visit Consent** and **eClaims → Claim
Dispatch** sections, accessed as `client.claimsAndPreAuths.eclaims`.

---

## Endpoint inventory

| #   | Upstream operation                              | Method | Path                | SDK method           | Documented errors          |
| --- | ----------------------------------------------- | ------ | ------------------- | -------------------- | -------------------------- |
| 1   | Create new virtual claim                        | `POST` | `/claims/visit`     | `createVirtualClaim` | `400`, `403`, `500`        |
| 2   | Close a virtual claim                           | `POST` | `/claims/close`     | `closeVirtualClaim`  | `400`, `403`, `500`        |
| 3   | Discharge a patient (inpatient)                 | `POST` | `/claims/discharge` | `dischargePatient`   | `400`, `403`, `500`        |
| 4   | Submit a virtual claim (outpatient / emergency) | `POST` | `/claims/submit`    | `submitVirtualClaim` | `400`, `401`, `403`, `500` |

All four operations return the shared `VirtualClaim` object (`authorization_code`
from `createVirtualClaim` is the `consent_token` passed to subsequent eClaims
and preauthorization calls).

---

## 1. Create new virtual claim

```ts
const claim = await client.claimsAndPreAuths.eclaims.createVirtualClaim({
	accessToken: token.access_token,
	interventionCodes: ["SHA-12-001"],
	patientId: "CR2594484249725-2",
	serviceType: "OUTPATIENT",
	otp: "123456",
	practitioner: {
		identificationNumber: "A00000",
		identificationType: "registration_number",
		regulationBody: "KMPDC",
	},
});
```

- `practitioner` serializes all three `practitioner_*` fields together.
- For the biometrics strategy (whose authorization GUID field name is omitted
  from the portal page), omit `otp` and pass the wire field via `extra`.

---

## 2. Close a virtual claim

```ts
const closed = await client.claimsAndPreAuths.eclaims.closeVirtualClaim({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	cancelReasonType: "WRONG_PATIENT",
	cancelReasonText: "Service not rendered; patient did not attend.",
});
```

`cancelReasonType` accepts arbitrary strings in addition to the five visibly
listed values (`WRONG_PATIENT`, `NO_SERVICE_GIVEN`, `WRONG_BENEFIT`,
`EXPIRED_VISIT`, `EXHAUSTED_BENEFIT`).

---

## 3. Discharge a patient (inpatient)

Supply either `otp` (OTP path) or `dischargeAuthGuid` (biometrics path):

```ts
const discharged = await client.claimsAndPreAuths.eclaims.dischargePatient({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	otp: "123456",
	dischargeReason: "RECOVERED",
	dischargeDate: "2026-01-03T10:00:00Z",
	invoiceNumber: "INV-0001",
});
```

Allowed `dischargeReason` values: `RECOVERED`, `REFERRED`, `DECEASED`,
`ABSCONDED`, `OTHER`.

---

## 4. Submit a virtual claim (outpatient & emergency)

Supports all four documented shapes:

1. **Standard outpatient claim:** pass `invoiceNumber`, `dischargeReason`
   (`RECOVERED`, `REFERRED`, `ABSCONDED`, `OTHER`), and either `otp` or
   `dischargeAuthGuid`.
2. **Emergency, identified patient:** omit visit-end OTP/biometrics fields (doctor consent must be `APPROVED`).
3. **Emergency, unidentified patient:** include `reasonForUnknownPatient`.
4. **Partial / final discharge:** pass `dischargeStatus: "PARTIAL"` on the
   first call and `dischargeStatus: "FULL"` to finalise.

```ts
const submitted = await client.claimsAndPreAuths.eclaims.submitVirtualClaim({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	invoiceNumber: "INV-0001",
	dischargeReason: "RECOVERED",
	otp: "123456",
});
```

---

## Type and schema exports

- Class & functions: `Eclaims`, `createVirtualClaim`, `closeVirtualClaim`, `dischargePatient`, `submitVirtualClaim`
- Enum constants: `claimServiceTypes`, `claimCancelReasonTypes`, `inpatientDischargeReasons`, `outpatientDischargeReasons`, `claimDischargeStatuses`
- Response types: `VirtualClaim`, `ClaimDiagnosisRecord`, `ClaimInterventionRecord`, `ClaimInvoiceRecord`
- Schemas: `eclaimsSchemas` (`createVirtualClaimResponseSchema`, `closeVirtualClaimResponseSchema`, `dischargePatientResponseSchema`, `submitVirtualClaimResponseSchema`, error schemas, statuses, and descriptions).
