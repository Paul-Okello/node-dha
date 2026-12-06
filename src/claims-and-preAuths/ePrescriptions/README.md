# ePrescriptions API

This module implements all **four endpoints** documented in the Afya Connect HIE
**eClaims → ePrescriptions** section, accessed as
`client.claimsAndPreAuths.ePrescriptions`.

---

## Endpoint inventory

| #   | Upstream operation                  | Method   | Path                      | SDK method                 | Documented errors          |
| --- | ----------------------------------- | -------- | ------------------------- | -------------------------- | -------------------------- |
| 1   | Preview prescription                | `GET`    | `/prescriptions`          | `previewPrescription`      | `400`, `401`, `403`, `500` |
| 2   | Create prescription                 | `POST`   | `/prescriptions`          | `createPrescription`       | `400`, `401`, `403`, `500` |
| 3   | Create dispense                     | `POST`   | `/prescriptions/dispense` | `createDispense`           | `400`, `401`, `403`, `500` |
| 4   | Remove a doctor from a prescription | `DELETE` | `/prescriptions/doctors`  | `removePrescriptionDoctor` | `400`, `401`, `403`, `500` |

All paths are sent under `{baseUrl}/api/v1`. Every operation accepts an optional
per-call `facility` override in addition to the client's default `facility`.

---

## 1. Preview prescription

```ts
const preview =
	await client.claimsAndPreAuths.ePrescriptions.previewPrescription({
		accessToken: token.access_token,
		consentToken: "K5HLPJVDNV",
	});
```

| SDK property   | Wire parameter              | Required | Description                               |
| -------------- | --------------------------- | -------: | ----------------------------------------- |
| `consentToken` | `consent_token` query param |      Yes | Consent token linked to the prescription. |

---

## 2. Create prescription

```ts
const prescription =
	await client.claimsAndPreAuths.ePrescriptions.createPrescription({
		accessToken: token.access_token,
		consentToken: "K5HLPJVDNV",
		interventionCode: "SHA-18-005",
		identificationNumber: "A00000",
		identificationType: "registration_number",
		regulationBody: "KMPDC",
		items: [
			{
				genericConceptCode: "387517004",
				doseQuantity: 1,
				doseUnit: "tablet",
				duration: 7,
				durationUnit: "day",
				frequency: 3,
				periodUnit: "day",
				needsRefill: false,
				patientInstruction: "Take one tablet after meals.",
			},
		],
	});
```

`identificationType` (`registration_number`, `National ID`, `Alien ID`,
`Refugee ID`) and `regulationBody` (`KMPDC`, `COC`, `NCK`, `PPB`) also accept
arbitrary strings so unpublished values are not blocked.

---

## 3. Create dispense

```ts
const dispense = await client.claimsAndPreAuths.ePrescriptions.createDispense({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	interventionCode: "SHA-18-005",
	actualProducts: [
		{
			actualProductCode: "SHA-19-SC-13",
			medicationPrice: 1500,
			totalQuantity: 30,
		},
	],
	doctors: [
		{
			identificationNumber: "A00000",
			identificationType: "registration_number",
		},
	],
});
```

---

## 4. Remove a doctor from a prescription

```ts
await client.claimsAndPreAuths.ePrescriptions.removePrescriptionDoctor({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	interventionCode: "SHA-18-005",
	practitionerRegistrationNumber: "A00000",
});
```

The portal declares `string` for `200` while its sample is `{}`; the response
schema accepts either without triggering `onResponseIssue`.

---

## Type and schema exports

- Class & functions: `EPrescriptions`, `previewPrescription`, `createPrescription`, `createDispense`, `removePrescriptionDoctor`
- Enum constants: `prescriptionPrescriberIdTypes`, `prescriptionRegulationBodies`
- Schemas: `ePrescriptionsSchemas` (`prescriptionSchema`, `dispenseSchema`, `removePrescriptionDoctorResponseSchema`, error schemas, statuses, and descriptions).
