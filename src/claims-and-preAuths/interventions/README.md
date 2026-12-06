# Interventions API

This module implements all **four endpoints** documented in the Afya Connect HIE
**eClaims → Interventions** section, accessed as
`client.claimsAndPreAuths.interventions`.

---

## Endpoint inventory

| #   | Upstream operation             | Method | Path                            | SDK method                 | Documented errors          |
| --- | ------------------------------ | ------ | ------------------------------- | -------------------------- | -------------------------- |
| 1   | Add an intervention to a claim | `POST` | `/claims/interventions`         | `addClaimIntervention`     | `400`, `403`, `500`        |
| 2   | Restore a claim intervention   | `POST` | `/claims/interventions/restore` | `restoreClaimIntervention` | `400`, `403`, `500`        |
| 3   | Retire a claim intervention    | `POST` | `/claims/interventions/retire`  | `retireClaimIntervention`  | `400`, `403`, `500`        |
| 4   | Switch a claim intervention    | `POST` | `/claims/interventions/switch`  | `switchClaimIntervention`  | `400`, `401`, `403`, `500` |

All paths are sent under `{baseUrl}/api/v1`. Every operation accepts an optional
per-call `facility` override.

---

## 1. Add an intervention to a claim

```ts
const intervention =
	await client.claimsAndPreAuths.interventions.addClaimIntervention({
		accessToken: token.access_token,
		consentToken: "K5HLPJVDNV",
		interventionCode: "SHA-18-005",
	});
```

Returns a `ClaimInterventionRecord` (preserving published spellings such as
`keph_level_tarrif`).

---

## 2. Restore a claim intervention

```ts
await client.claimsAndPreAuths.interventions.restoreClaimIntervention({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	interventionCode: "SHA-18-005",
});
```

---

## 3. Retire a claim intervention

```ts
await client.claimsAndPreAuths.interventions.retireClaimIntervention({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	interventionCode: "SHA-18-005",
});
```

---

## 4. Switch a claim intervention

```ts
await client.claimsAndPreAuths.interventions.switchClaimIntervention({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	existingInterventionCode: "SHA-18-005",
	newInterventionCode: "SHA-19-404",
	retainBillItems: true,
	billFrom: "2026-01-01T08:00:00Z",
	billTo: "2026-01-03T08:00:00Z",
});
```

| SDK property               | Wire field                   | Required | Description                            |
| -------------------------- | ---------------------------- | -------: | -------------------------------------- |
| `consentToken`             | `consent_token`              |      Yes | Consent token authorising the switch.  |
| `existingInterventionCode` | `existing_intervention_code` |      Yes | Intervention code to switch from.      |
| `newInterventionCode`      | `new_intervention_code`      |      Yes | Intervention code to switch to.        |
| `retainBillItems`          | `retain_bill_items`          |      Yes | Whether to retain existing bill items. |
| `billFrom`                 | `bill_from`                  |       No | ISO 8601 start of billing period.      |
| `billTo`                   | `bill_to`                    |       No | ISO 8601 end of billing period.        |

---

## Type and schema exports

- Class & functions: `Interventions`, `addClaimIntervention`, `restoreClaimIntervention`, `retireClaimIntervention`, `switchClaimIntervention`
- Schemas: `interventionsSchemas` (`addClaimInterventionResponseSchema`, `restoreClaimInterventionResponseSchema`, `retireClaimInterventionResponseSchema`, `switchClaimInterventionResponseSchema`, plus error schemas, statuses, and descriptions).
