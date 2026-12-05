# Registries

`client.registries` wraps the three AfyaConnect HIE registry endpoints:

| Registry               | Method                                      | Endpoint                        |
| ---------------------- | ------------------------------------------- | ------------------------------- |
| Client Registry        | `findPatient`, `getPatientRecord`           | `GET /api/v1/patients`          |
| Health Worker Registry | `findPractitioner`, `getPractitionerRecord` | `GET /api/v1/professionals`     |
| Facility Registry      | `findFacilities`, `searchFacilities`        | `GET /api/v1/facilities/search` |

The `find` methods return an outcome for every expected result, so you can
show a not-found state or offer the emergency path without catching errors. The
`get` and `search` methods return the record and throw on any failure.

```ts
const token = await client.auth.authenticate();

const outcome = await client.registries.clientRegistry.findPatient({
	accessToken: token.access_token,
	identificationNumber: "1000001722",
	identificationType: "National ID",
});

switch (outcome.status) {
	case "found":
		console.log(outcome.value.first_name, outcome.value.last_name);
		break;
	case "not_found":
		break;
	case "unavailable":
		break;
}
```

## Outcomes

| Status                | When it happens                                                                                                                 | Fields               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `found`               | The registry returned a record                                                                                                  | `value`              |
| `not_found`           | Patient: a 400 saying zero results were found. Practitioner: a 400 saying no membership was returned. Facility: an empty result | `message`, `traceId` |
| `invalid_request`     | Any other 400, such as an unsupported identifier type                                                                           | `message`, `traceId` |
| `identifier_mismatch` | Patient only: the record does not carry the number that was searched, so it is not returned                                     | `traceId`            |
| `regulator_mismatch`  | Practitioner only: the record is licensed by a different regulator than the one requested                                       | `licensingBody`      |
| `unavailable`         | A timeout or network failure (`reason: "timeout"` or `"network"`), or an upstream failure (`reason: "server_error"`)            | `message`, `traceId` |

Upstream failures include HTTP 5xx responses, 400 responses that wrap an
upstream `status_code` of 5xx, and 400 responses that report `failed to verify
jwt`. The last one was intermittent in UAT. A retry succeeded.

Credential errors are not outcomes. A 401 or 403 is thrown as `DhaApiError`, so
you can refresh the token.

## Timeouts and cancellation

Every lookup has a timeout. The default is 10 seconds, and you can set
`timeoutMs`. Pass `signal` to cancel a lookup. A caller cancellation throws the
`DhaNetworkError` rather than returning `unavailable`, so a cancelled lookup is
not mistaken for an outage.

## Identifier types

- Client Registry `identificationType`: `National ID`, `ClientRegistry ID`,
  `Birth Notification`, `Birth Certificate`, `Alien ID`, `Refugee ID`,
  `Mandate Number`. Values are title case. `NATIONAL ID` is rejected.
- Health Worker Registry `identificationType`: `registration_number`,
  `National ID`, `Alien ID`, `Refugee ID`. The `regulator` is required in
  practice, even though the reference marks it optional: `KMPDC`, `COC`,
  `NCK`, `PPB`.
- Facility Registry `identifierType`: `mfl`, `license-number`, `fr-code`,
  `registration-number`, `fid`. A search needs an identifier with its type, or
  a name.

## Observed behaviour in UAT

- Patient lookups by `National ID` return the record. The same number
  returned the same record under `Birth Certificate`, `Alien ID`, and `Birth
  Notification`, so in UAT the type does not narrow the match.
- The Client Registry's record `id` is the CR ID, and `ClientRegistry ID`
  lookups by CR ID work.
- The National ID lookup for a practitioner ignores `regulator`. The record is
  identical whichever regulator is requested. `findPractitioner` therefore
  checks the returned `licensing_body` and reports `regulator_mismatch` when it
  names another regulator. `licensing_body` is sometimes a code (`KMPDC`) and
  sometimes a name (`Pharmacy and Poisons Board`).
- Registration-number lookups for several PPB practitioners fail upstream with
  a 500. These are reported as `unavailable`.
- Facility search returns an array, even for an identifier. An unknown
  identifier returns `[]`, which is `not_found`. A name search can return
  several facilities.
- Some facility fields are `null` (`shaContractedServices`, `suspension`,
  `insuranceContracts`). The schemas accept `null`.
- Every field that the schemas do not name is kept on the returned record.

## Personal data

Patient and practitioner records contain personal data. The SDK returns them
unmasked. Mask names, identifiers, and dates in lists and search results in
your application, and show the full details only after consent.

The registries do not expose registration, duplicate detection, or merge
operations. The overview documents only lookups.
