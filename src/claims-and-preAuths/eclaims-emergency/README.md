# Emergency Claims API

This module implements all **five endpoints** documented in the Afya Connect
HIE **eClaims → Emergency** section, accessed as
`client.claimsAndPreAuths.emergency`.

---

## Endpoint inventory

| #   | Upstream operation                      | Method   | Path                          | SDK method              | Documented errors          |
| --- | --------------------------------------- | -------- | ----------------------------- | ----------------------- | -------------------------- |
| 1   | Remove a doctor from an emergency claim | `DELETE` | `/claims/doctors`             | `removeEmergencyDoctor` | `400`, `401`, `403`, `500` |
| 2   | Add a doctor to an emergency claim      | `POST`   | `/claims/doctors`             | `addEmergencyDoctor`    | `400`, `401`, `403`, `500` |
| 3   | Create an emergency claim               | `POST`   | `/claims/emergency`           | `createEmergencyClaim`  | `400`, `403`, `500`        |
| 4   | Fetch emergency protocols               | `GET`    | `/claims/emergency/protocols` | `getEmergencyProtocols` | `400`, `401`, `403`, `500` |
| 5   | Add a protocol to an emergency claim    | `POST`   | `/claims/emergency/protocols` | `addEmergencyProtocol`  | `400`, `401`, `403`, `500` |

All paths are sent under `{baseUrl}/api/v1`. Every operation accepts an optional
per-call `facility` override.

---

## 1. Remove a doctor from an emergency claim

Returns `204 No Content`.

```ts
await client.claimsAndPreAuths.emergency.removeEmergencyDoctor({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
});
```

---

## 2. Add a doctor to an emergency claim

```ts
const status = await client.claimsAndPreAuths.emergency.addEmergencyDoctor({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	identificationNumber: "A00000",
	identificationType: "registration_number",
	regulationBody: "KMPDC",
});
```

---

## 3. Create an emergency claim

Supports all three documented shapes:

- **Identified patient:** include `beneficiaryCrId` and `otp`.
- **Unidentified patient:** omit `beneficiaryCrId`, `otp`, and `consentToken`.
- **Identify unknown patient:** re-send the unidentified payload with `beneficiaryCrId`, `otp`, and the unknown claim's `consentToken`.

```ts
const claim = await client.claimsAndPreAuths.emergency.createEmergencyClaim({
	accessToken: token.access_token,
	interventions: ["SHA-01-001"],
	modeOfArrival: "AMBULANCE",
	broughtBy: "RELATIVE",
	referenceNumber: "REF-0001",
	identificationNumber: "A00000",
	identificationType: "registration_number",
	regulationBody: "KMPDC",
	beneficiaryCrId: "CR2594484249725-2",
	otp: "123456",
});
```

`modeOfArrival`, `broughtBy`, `identificationType`, and `regulationBody` accept
arbitrary strings in addition to the visibly listed portal enums.

---

## 4. Fetch emergency protocols

```ts
const protocols =
	await client.claimsAndPreAuths.emergency.getEmergencyProtocols({
		accessToken: token.access_token,
		interventionCode: "SHA-01-001",
		active: "true",
	});
```

---

## 5. Add a protocol to an emergency claim

Supports both the JSON protocol-only shape and the `multipart/form-data`
combined shape (pass `formData: FormData` when attaching diagnoses/files):

```ts
const line = await client.claimsAndPreAuths.emergency.addEmergencyProtocol({
	accessToken: token.access_token,
	consentToken: "K5HLPJVDNV",
	protocolCode: "EM-001",
	interventionCode: "SHA-01-001",
	unitPrice: "1500",
	quantity: "1",
});
```

---

## Type and schema exports

- Class & functions: `EclaimsEmergency`, `removeEmergencyDoctor`, `addEmergencyDoctor`, `createEmergencyClaim`, `getEmergencyProtocols`, `addEmergencyProtocol`
- Enum constants: `emergencyModesOfArrival`, `emergencyBroughtByValues`, `emergencyDoctorIdTypes`, `emergencyRegulationBodies`
- Schemas: `eclaimsEmergencySchemas` (`removeEmergencyDoctorResponseSchema`, `addEmergencyDoctorResponseSchema`, `createEmergencyClaimResponseSchema`, `emergencyProtocolsResponseSchema`, `emergencyProtocolLineSchema`, error schemas, statuses, and descriptions).
