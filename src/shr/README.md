# Shared Health Record (SHR) API

This folder contains the SDK module for the **Shared Health Record**, the national
clinical record shared across facilities. It exposes the thirteen documented SHR
operations through `client.shr`, in the same two groups as the reference:

- `client.shr.consent`, the consent lifecycle: request consent, verify it with a
  one-time password, poll its status, resend the OTP, refresh the token of an open
  visit, close the visit, and list open visits.
- `client.shr.records`, the records API: submit a FHIR bundle, fetch a patient's
  records, query observations and referrals with FHIR search, and look up security
  labels.

The reference material lives beside this document:

- [`shr-overview.md`](./shr-overview.md): the lifecycle, sequence, and prerequisites.
- [`shr-consent.md`](./shr-consent.md): the consent operations.
- [`shr-records.md`](./shr-records.md): the records operations.

The module follows the same conventions as the
[Billing API](../claims-and-preAuths/billing/README.md) and the
[Eligibility API](../claims-and-preAuths/eligibility/README.md). Each operation
validates its success body and its documented error body, and each operation keeps
its own error contract.

## Contents

- [Quick start](#quick-start)
- [Authentication and headers](#authentication-and-headers)
- [Lifecycle and workflow](#lifecycle-and-workflow)
- [Consent operations](#consent-operations)
- [Records operations](#records-operations)
- [Error handling](#error-handling)
- [Type safety](#type-safety)
- [Enumerations](#enumerations)
- [Exported names](#exported-names)
- [Contract limitations and documented gaps](#contract-limitations-and-documented-gaps)

## Quick start

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115477-9", type: "fr-code" },
});

const token = await client.auth.authenticate();

const consent = await client.shr.consent.requestConsent({
	accessToken: token.access_token,
	crId: "CR08244412xxx-5",
	facilityId: "FID-47-115477-9",
	visitType: "OP",
	practitionerId: "PUID-0000443-3",
	requestedBy: "Dr. Job",
});

const verified = await client.shr.consent.verifyConsent({
	accessToken: token.access_token,
	consentId: consent.consent_id!,
	otp: patientOtp,
	otpRecord: consent.otp_record!,
});

const records = await client.shr.records.getPatientRecords({
	accessToken: token.access_token,
	consentToken: verified.consent_token!,
	crId: "CR08244412xxx-5",
	practitionerId: "PUID-0000443-3",
	resources: ["Observation", "Condition"],
});
```

The identifiers above are the reference's sandbox examples. The sandbox default OTP
is `44012`. Do not use sample identifiers or OTPs in production.

## Authentication and headers

Every SHR operation requires a bearer token. The SDK does not store or refresh
tokens. Obtain one with `client.auth.authenticate()` and pass `token.access_token`
as `accessToken`.

The per-visit consent token is separate from the bearer token. It is issued when a
consent is approved, replaced by `refreshVisitConsent`, and sent on the operations
that read or write patient data:

| Header            | Sent by                                                                                                                    | SDK input      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `X-Consent-Token` | `submitBundle`, `getPatientRecords`, `queryObservations`, `queryServiceRequests`, `getResourceLabels`, `getSecurityLabels` | `consentToken` |
| `X-PUID`          | `queryObservations`                                                                                                        | `puid`         |
| `X-HIE-Callback`  | `submitBundle`, optional                                                                                                   | `callbackUrl`  |
| `Accept`          | `getPatientRecords`                                                                                                        | `accept`       |

The SHR reference does not document the facility headers, but the SDK still sends
the client's `facility` on every SHR request as `X-Facility-Id` and
`X-Facility-Id-Type`. SHR operations don't accept a per-call `facility`; they take
the facility as `facilityId` in their own parameters. Every operation accepts
`headers`, which are merged after the generated headers, and `signal`, which is
forwarded to `fetch`.

## Lifecycle and workflow

The reference describes this sequence. Each step depends on the one before it.

1. **Authenticate.** Obtain a bearer token.
2. **Check for an open visit.** Call `listOpenVisits` with the patient's CR identifier
   and the facility code. If a visit is open, reuse it: call `refreshVisitConsent`
   to get a fresh token, and skip the OTP.
3. **Request consent.** If no visit is open, call `requestConsent`. Choose the route
   from the consent fields. A standard consent sends an OTP to the patient. An
   emergency is approved at once. A representative route sends the OTP to the
   representative.
4. **Verify consent.** Call `verifyConsent` with the OTP the patient received and the
   `otp_record` from step 3. An approval returns `visit_id` and `consent_token`.
   A refusal is recorded with `consentDecision: "Reject"` and a reason. No token is
   issued.
5. **Write records.** Call `submitBundle` with the consent token. Processing is
   asynchronous: a success response means the bundle was accepted and queued.
6. **Read records.** Call `getPatientRecords`, `queryObservations`, or
   `queryServiceRequests` with the consent token. Use the resource identifiers from
   step 5 to confirm that data was stored.
7. **Refresh when needed.** If the token has expired but the visit is still open, call
   `refreshVisitConsent`. Replace the token you were using.
8. **Close the visit.** When the encounter is complete, call `closeVisit`. A normal
   closure returns `otp_record`. Complete it with `verifyConsent`, using the password
   the performer received. An immediate closure returns `end_date`. For a patient who
   cannot consent, pass `patientIncapable: 1` with an incapacity reason. Closed visits
   cannot be refreshed.

The security label lookups (`getResourceLabels` and `getSecurityLabels`) are
reference data. Read them before you build a consent request or interpret records.
The reference suggests reading the full catalogue once and caching it.

## Consent operations

| SDK method            | HTTP request                                        | Purpose                                          | Success | Error statuses                    |
| --------------------- | --------------------------------------------------- | ------------------------------------------------ | ------- | --------------------------------- |
| `requestConsent`      | `POST /api/v1/shr/consents`                         | Request patient consent for an SHR visit         | `200`   | `400`, `401`, `403`, `409`, `500` |
| `verifyConsent`       | `POST /api/v1/shr/consents/{consent_id}/verify`     | Approve or refuse consent, or complete a closure | `200`   | `400`, `401`, `403`, `409`, `500` |
| `getConsentStatus`    | `GET /api/v1/shr/consents/{consent_id}/status`      | Poll the status of a consent request             | `200`   | `400`, `401`, `403`, `500`        |
| `resendConsentOtp`    | `POST /api/v1/shr/consents/{consent_id}/resend-otp` | Resend the consent OTP                           | `200`   | `400`, `401`, `403`, `500`        |
| `refreshVisitConsent` | `POST /api/v1/shr/visits/{visit_id}/refresh`        | Replace the token of an open visit               | `200`   | `400`, `401`, `403`, `500`        |
| `closeVisit`          | `POST /api/v1/shr/visits/{visit_id}/close`          | Close an SHR visit                               | `200`   | `400`, `401`, `403`, `500`        |
| `listOpenVisits`      | `GET /api/v1/shr/open-visits`                       | List visits with an open consent                 | `200`   | `400`, `401`, `403`, `404`, `500` |

All paths are relative to the configured `baseUrl`, which points at the middleware
root. Path identifiers are URL-encoded by the SDK.

### requestConsent

Starts a consent request on the DHA Consent Management Platform. The request has
four routes, and the consent fields decide which one applies. The type makes each
route's required fields mandatory, so a partial route is a compile-time error.

| Route                           | Fields                                                                                      | Behaviour                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Standard                        | none beyond the base fields                                                                 | OTP sent to the patient                                                           |
| Emergency                       | `emergency: 1`, `incapacityReason`                                                          | Approved at once. The response carries `visit_id` and `consent_token`, and no OTP |
| Dependant (patient can consent) | `representativeCrId`, `representativeRelationship`, optional `incapacityReason`             | OTP routed to the representative, who becomes the principal                       |
| Incapacitated patient           | `patientCapable: 0`, `representativeCrId`, `representativeRelationship`, `incapacityReason` | OTP routed to the representative, such as a healthcare proxy                      |

The base fields are `crId`, `facilityId`, `visitType` (`OP` or `IP`),
`practitionerId`, and `requestedBy`. `startDate` is optional, as `YYYY-MM-DD`. The
relationship values are `Healthcare Proxy`, `Sibling`, `Principal`, and `Other`.

```ts
const consent = await client.shr.consent.requestConsent({
	accessToken: token.access_token,
	crId: "CR-ADULT-1",
	facilityId: "FID-47-115477-9",
	visitType: "IP",
	practitionerId: "PUID-0000443-3",
	requestedBy: "Dr. Job",
	patientCapable: 0,
	representativeCrId: "CR-PROXY-1",
	representativeRelationship: "Healthcare Proxy",
	incapacityReason: "Stroke",
});
```

The response fields are `consent_id`, `consent_status`, `consent_token`, `emergency`,
`message`, `otp_record`, `status`, `visit_id`, and `visit_type`. `otp_record` is
absent on an emergency, and `consent_token` and `visit_id` are returned only on an
emergency.

A `409` means the patient already has an open visit at this facility. Close it, or
keep using it and refresh its token, before starting another.

### verifyConsent

Records the patient's decision. The same operation approves a consent, refuses it,
and completes an OTP-gated visit closure. The type enforces which fields each
decision needs.

| Decision                                               | Fields                                        | Result                                                   |
| ------------------------------------------------------ | --------------------------------------------- | -------------------------------------------------------- |
| Approve (`consentDecision` omitted, `Approve`, or `1`) | `otp`, `otpRecord`                            | Opens a visit and returns `visit_id` and `consent_token` |
| Refuse (`Reject` or `0`)                               | `rejectionReason`                             | No token issued. The refusal stays on the audit trail    |
| Complete a closure                                     | `otp`, and the `otp_record` from `closeVisit` | Returns `end_date` and no token                          |

The Afyayangu channel also accepts `geoLat`, `geoLon`, and `geoDistanceKm`. The
`agent` field identifies the verifying agent. When it is omitted, the reference reads
the `X-HIE-HEADER` request header, which you can set through `headers`.

```ts
const approved = await client.shr.consent.verifyConsent({
	accessToken: token.access_token,
	consentId: "VCR-20260717-0701E017",
	otp: "90701",
	otpRecord: "2m2b13b12r",
});

const refused = await client.shr.consent.verifyConsent({
	accessToken: token.access_token,
	consentId: "VCR-20260717-0701E017",
	consentDecision: "Reject",
	rejectionReason: "Patient declined to share",
});
```

A `409` means the consent was already approved or rejected.

### getConsentStatus

Returns the current status of a consent request. Poll it while the patient completes
the OTP step. Once approved, the response also carries `visit_id`. The response
fields are `consent_id`, `consent_status`, `message`, `status`, and `visit_id`.

### resendConsentOtp

Asks DHA to resend the OTP. The response carries a fresh `otp_record`. Verify with
that new value, not the one from the original request. The reference publishes no
example response for this operation.

### refreshVisitConsent

Returns a replacement consent token when the old one has expired but the visit is
still open. The response fields are `consent_token`, `message`, and `status`. Closed
visits cannot be refreshed.

### closeVisit

Closes the visit once the encounter is complete. Closing an OTP-gated visit returns
`otp_record`, and you complete the closure with `verifyConsent`. Where OTP-gated
closure is switched off, or consent came from a healthcare proxy, the visit closes
immediately and the response carries `end_date`.

```ts
const closure = await client.shr.consent.closeVisit({
	accessToken: token.access_token,
	visitId: visit.visit_id,
});

if (closure.otp_record) {
	await client.shr.consent.verifyConsent({
		accessToken: token.access_token,
		consentId: closure.consent_id!,
		otp: performerOtp,
		otpRecord: closure.otp_record,
	});
}
```

Omit the optional fields for a normal closure. For a patient who cannot consent to
the closure, such as an unconscious or deceased patient, pass `patientIncapable: 1`
and an `incapacityReason`. The visit then closes immediately, with no OTP.

### listOpenVisits

Lists the visits at a facility that still hold an open consent. Call it before
requesting fresh consent. If a visit is open, refresh its token instead.

The reference documents two responses for the empty case. An empty `visits` array
is returned as a success, and a `404` is thrown as a `DhaApiError` with status
`404`. Handle both. Each visit is typed by its documented `visit_id`, and its other
members are kept as JSON.

## Records operations

| SDK method             | HTTP request                      | Purpose                                      | Success                 | Error statuses                    |
| ---------------------- | --------------------------------- | -------------------------------------------- | ----------------------- | --------------------------------- |
| `submitBundle`         | `POST /api/v1/shr/bundles`        | Submit a FHIR collection bundle              | Acknowledgement         | `400`, `401`, `403`, `500`        |
| `getPatientRecords`    | `GET /api/v1/shr/patient-records` | Fetch a patient's FHIR resources             | FHIR result, as JSON    | `400`, `401`, `403`, `404`, `500` |
| `queryObservations`    | `GET /api/v1/shr/Observation`     | Query a patient's observations (FHIR search) | FHIR `searchset` bundle | `400`, `401`, `403`, `500`        |
| `queryServiceRequests` | `GET /api/v1/shr/ServiceRequest`  | Query referrals (FHIR search)                | FHIR `searchset` bundle | `400`, `401`, `403`, `500`        |
| `getResourceLabels`    | `GET /api/v1/shr/resource-labels` | Security labels for a resource or code       | Label lookup            | `400`, `401`, `403`, `500`        |
| `getSecurityLabels`    | `GET /api/v1/shr/security-labels` | The full security label catalogue            | Label catalogue         | `401`, `403`, `500`               |

### submitBundle

Forwards a FHIR collection bundle to the Shared Health Record. The bundle's
`Encounter` must reference the visit's `EpisodeOfCare`, and every clinical resource
must reference that `Encounter`. The middleware only checks that the body is a
Bundle, and DHA validates the rest.

The bundle is typed. `resourceType` must be `Bundle`. `type` is `collection`,
`transaction`, or `batch`. Each entry is a resource with its own `resourceType`,
limited to the twelve accepted types, and its own `id`. Every other resource member is
forwarded as JSON.

```ts
await client.shr.records.submitBundle({
	accessToken: token.access_token,
	consentToken: verified.consent_token!,
	callbackUrl: "https://example.test/callbacks/shr",
	bundle: {
		resourceType: "Bundle",
		id: crypto.randomUUID(),
		type: "collection",
		entry: [
			{
				resourceType: "Encounter",
				id: "ENC-2026-06-26-001",
				status: "finished",
				subject: { reference: "Patient/CR71830534XXXX-2" },
			},
		],
	},
});
```

Processing is asynchronous. A success response means the bundle was accepted and
queued, not that every resource was stored. Confirm the outcome through
`callbackUrl`, which must be a POST endpoint that accepts JSON and
`application/fhir+json`, or by looking up each resource identifier with
`getPatientRecords`. The acknowledgement's `mediator_id` echoes the bundle `id`.

### getPatientRecords

Retrieves a patient's clinical records. The response is the FHIR search result that
DHA returns, passed through unchanged. The SDK types it as a JSON object, because the
reference does not expand its resources.

The `resources` list is required and must not be empty. Narrow it to the types you
need, because fewer types make the read faster. The list is sent as a
comma-separated query parameter.

The `Accept` header defaults to `application/fhir+json`, as the reference documents.
The HTTP client's own default is plain `application/json`, so the SDK sets the FHIR
type explicitly. Pass `accept: "application/json"` for the plain JSON shape.

A `403` means the consent token is invalid or has expired, or the tenant context is
missing. Refresh the token, then retry.

### queryObservations

Queries a patient's observations with FHIR search. Use it when `getPatientRecords`
returns too much. The result is a FHIR `searchset` bundle with a stable pagination
token. Pass the `next` link's `page_token` to fetch the next page.

The clinician is identified through `puid`, sent as `X-PUID`. The reference
describes this read as scoped by consent, just like patient records.

The bundle is typed for the members the reference example shows: `resourceType`,
`type`, `total`, `entry` (each with `resource` and `search.mode`), and `link`. Unknown
members at every level are preserved as JSON, so none is stripped.

### queryServiceRequests

Queries referrals with FHIR search. Filter by `performerOrganization` to find
referrals addressed to your facility, or by `requesterOrganization` to track referrals
you raised. The practitioner filters `performerPractitioner` and
`requesterPractitioner` are accepted, as the reference's description documents.

`status` accepts the FHIR `ServiceRequest` statuses. `count` is the page size, sent as
an integer. The reference's description says this query is not scoped by a consent
token, but its metadata marks `X-Consent-Token` as required. The SDK follows the
metadata. See the limitations below.

### getResourceLabels

Returns the security labels DHA supports for a FHIR resource type and/or a code.
Supply `resourceName`, `code`, or both. The type rejects a lookup with neither, which
the reference would also reject with `400`.

```ts
const labels = await client.shr.records.getResourceLabels({
	accessToken: token.access_token,
	consentToken: consentToken,
	resourceName: "Condition",
});
```

The reference publishes no valid example for this response, so `data` and
`pagination` are typed as JSON objects.

### getSecurityLabels

Returns the full catalogue of security and confidentiality labels. Two systems are
involved. The confidentiality labels `N` (normal) and `R` (restricted) come from the
HL7 v3 Confidentiality system. The sensitivity labels, such as `HIV`, `PSY`, and `SUD`,
come from the HL7 v3 ActCode system. A restricted resource carries `R` together with
the sensitivity label that explains it.

The catalogue is typed from the reference example: each label has `label`, `display`,
`system`, `description`, and `sensitivity_level`, and `pagination` has `current_page`,
`per_page`, `total_count`, and `total_pages`. Read the catalogue once and cache it.

## Error handling

Every SHR operation uses the same error body, which the portal documents for every
error status:

| Property   | Type   | Meaning                                                      |
| ---------- | ------ | ------------------------------------------------------------ |
| `error`    | string | HTTP status text, for example `Bad Request`                  |
| `message`  | string | What went wrong                                              |
| `trace_id` | string | Identifier of the request. Quote it when reporting an issue. |

All three are optional, because the portal marks them as not required. Each operation
still has its own error contract. The contract lists the operation's documented status
codes, and it maps each code to the description the portal gives it. These are
exported as `shrSchemas.<operation>ErrorStatuses`,
`shrSchemas.<operation>ErrorDescriptions`, and `shrSchemas.<operation>ErrorSchema`.

| Operation              | Documented statuses and portal descriptions                                                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `requestConsent`       | `400` Bad Request - Missing or invalid fields; `401` Unauthorized; `403` Forbidden - Tenant context required; `409` Conflict - an open visit already exists at this facility; `500` Internal Server Error - Upstream failure |
| `verifyConsent`        | `400` Bad Request - Missing or invalid fields; `401`; `403`; `409` Conflict - this consent has already been approved or rejected; `500`                                                                                      |
| `getConsentStatus`     | `400` Bad Request - Missing consent id; `401`; `403`; `500`                                                                                                                                                                  |
| `resendConsentOtp`     | `400` Bad Request - Missing consent id; `401`; `403`; `500`                                                                                                                                                                  |
| `refreshVisitConsent`  | `400` Bad Request - Missing visit id; `401`; `403`; `500`                                                                                                                                                                    |
| `closeVisit`           | `400` Bad Request - Missing visit id; `401`; `403`; `500`                                                                                                                                                                    |
| `listOpenVisits`       | `400` Bad Request - Missing identifiers; `401`; `403`; `404` No open visits for this patient at this facility - request fresh consent; `500`                                                                                 |
| `submitBundle`         | `400` Bad request - the payload failed validation; `401`; `403`; `500`                                                                                                                                                       |
| `getPatientRecords`    | `400` Bad Request - Missing identifiers or consent token; `401`; `403` the consent token is invalid or has expired, or the tenant context is missing; `404` Patient not found; `500`                                         |
| `queryObservations`    | `400` Bad Request - Missing subject, consent token or PUID, or the token is not valid for this patient; `401`; `403`; `500`                                                                                                  |
| `queryServiceRequests` | `400` Bad Request - Upstream rejected the query; `401`; `403`; `500`                                                                                                                                                         |
| `getResourceLabels`    | `400` Bad request - neither `resource_name` nor `code` was provided; `401`; `403`; `500`                                                                                                                                     |
| `getSecurityLabels`    | `401`; `403`; `500`                                                                                                                                                                                                          |

The 401 description in every row is `Unauthorized - Invalid or missing authentication
token`. The 403 description is `Forbidden - Tenant context required`, except where
the table gives a more specific one. The 500 description is
`Internal Server Error - Upstream failure`.

The description maps use the `satisfies` operator, so adding or removing a documented
status without updating its description is a compile-time error.

### Example

```ts
import {
	DhaApiError,
	DhaNetworkError,
	DhaResponseValidationError,
	shrSchemas,
} from "@crucibel/node-dha";

try {
	await client.shr.consent.listOpenVisits({
		accessToken: token.access_token,
		patientId: "CR08244412xxx-5",
		facilityId: "FID-47-115477-9",
	});
} catch (error) {
	if (error instanceof DhaApiError) {
		if (error.status === 404) {
			console.info(shrSchemas.listOpenVisitsErrorDescriptions[404]);
		}

		console.error(
			"Quote this trace id when reporting:",
			shrSchemas.listOpenVisitsErrorSchema.safeParse(error.responseBody).data
				?.trace_id,
		);
	} else if (error instanceof DhaNetworkError) {
		console.error("The API could not be reached", error.originalError);
	} else if (error instanceof DhaResponseValidationError) {
		console.error(
			"A successful response did not match the schema",
			error.responseBody,
		);
	} else {
		throw error;
	}
}
```

`DhaApiError.responseBody` always preserves the original payload. When the body
matches the operation's documented error schema, `DhaApiError.parsedError` also
contains the typed body, including `trace_id`.

## Type safety

The module uses the type system to enforce the reference's rules wherever those rules
are specific enough to express.

- **Camel case in, exact wire names out.** Inputs use names such as `crId`,
  `consentToken`, and `visitId`. Each operation serializes them to the documented
  names, such as `cr_id`, `X-Consent-Token`, and `visit_id`. Query names with
  colons, such as `performer:Organization`, are sent as documented.
- **Conditional consent routes.** `requestConsent` is a union of four routes, and the
  route's fields are required together. An emergency needs `incapacityReason`. A
  representative needs `representativeRelationship`. An incapacitated patient needs a
  representative and a reason.
- **Decisions and closures.** `verifyConsent` requires `otp` and `otpRecord` for an
  approval, and `rejectionReason` for a refusal. `closeVisit` requires
  `incapacityReason` when `patientIncapable` is `1`.
- **At least one label filter.** `getResourceLabels` requires `resourceName` or
  `code`.
- **A non-empty resource list.** `getPatientRecords` requires a tuple with at least one
  resource type.
- **Typed bundles.** `submitBundle` types `resourceType`, `type`, and each entry's
  `resourceType` and `id`. Entry content is limited to JSON values, so `undefined` and
  functions are compile-time errors.
- **Typed FHIR search results.** `queryObservations` and `queryServiceRequests` return
  a `FhirSearchsetBundle`. Its shown members are typed, and unknown members are
  preserved as JSON.
- **Opaque data is JSON, not `unknown`.** Data the reference does not expand, such as
  patient records and the label `data` and `pagination`, is typed as records of JSON
  values. The module contains no `z.unknown()`.
- **Enumerations are literal unions.** See [Enumerations](#enumerations).
- **Documented error bodies are validated.** Each operation validates its error body
  against its own schema and exposes the typed result as `DhaApiError.parsedError`.
- **Response enumerations are enforced.** `visit_type` in the consent responses must be
  `OP` or `IP`. A different value raises a `DhaResponseValidationError`, which includes
  the raw body.

## Enumerations

All values below are the reference's full lists, taken from the machine-readable
portal data.

**Consent visit type** (`consentVisitTypes`): `OP` (outpatient), `IP` (inpatient).

**Consent decision** (`consentDecisions`): `Approve`, `Reject`, `1`, `0`. Omitting the
decision approves.

**Representative relationship** (`representativeRelationships`): `Healthcare Proxy`,
`Sibling`, `Principal`, `Other`.

**Bundle type** (`bundleTypes`): `collection`, `transaction`, `batch`.

**Referral status** (`serviceRequestStatuses`): `draft`, `active`, `on-hold`,
`revoked`, `completed`, `entered-in-error`, `unknown`.

**Patient-records media type** (`patientRecordsMediaTypes`): `application/fhir+json`
(the default), `application/json`.

**Accepted resource types** (`shrResourceTypes`): `Encounter`, `EpisodeOfCare`,
`Observation`, `Condition`, `Procedure`, `Medication`, `MedicationRequest`,
`MedicationDispense`, `MedicationAdministration`, `Immunization`, `ServiceRequest`,
`AllergyIntolerance`.

The integer flags `emergency`, `patientCapable`, and `patientIncapable` take `0` or
`1`. Their union types are written directly in the parameter types.

## Exported names

Import the client types and operations from the package root:

- `SharedHealthRecord`, the class exposed as `client.shr`;
- `Consent` and `Records`, the two groups exposed as `client.shr.consent` and
  `client.shr.records`;
- the thirteen operation functions, such as `requestConsent`, `verifyConsent`,
  `closeVisit`, `submitBundle`, and `getPatientRecords`;
- the parameter types, such as `RequestConsentParams`, `VerifyConsentParams`,
  `CloseVisitParams`, and `SubmitBundleParams`;
- `FhirCollectionBundle`, `FhirBundleEntry`, and `JsonValue`, for typing bundles; and
- `shrSchemas`, a namespace containing every runtime schema, enumeration, status tuple,
  description map, and inferred response or error type.

```ts
import { shrSchemas, type FhirCollectionBundle } from "@crucibel/node-dha";

const documentedTypes = shrSchemas.shrResourceTypes;
```

## Contract limitations and documented gaps

### 1. A patient who cannot consent always needs an incapacity reason

The reference requires `incapacity_reason` only for incapacitated adults. The SDK
cannot tell an adult from a minor, so `IncapacitatedConsentRequest` requires the
reason whenever `patientCapable` is `0`. A minor may therefore need to supply a reason
that the reference does not require. The route is typed as `IncapacitatedConsentRequest`.

### 2. The consent token is required on three read-only operations

The reference marks `X-Consent-Token` as required on `queryServiceRequests`,
`getResourceLabels`, and `getSecurityLabels`. Its referral description, though, says
referrals are not scoped by a consent token. The SDK follows the machine-readable
metadata and requires the token on all three.

### 3. An empty open-visit list and a 404 both occur

The consent reference documents both an empty `visits` array and a `404` for a patient
with no open visit. Both are handled. An empty array is a success, and the `404` is
thrown as a `DhaApiError`.

### 4. Bundle acceptance is not storage

A `200` from `submitBundle` means the bundle was accepted and queued. DHA validates the
contents asynchronously and can still reject them. Confirm through `callbackUrl`, or
look up each resource identifier with `getPatientRecords`.

### 5. Success bodies keep only documented members

The consent and label success bodies are typed objects, so the parsed result keeps only
the members the reference documents. Unknown members are dropped from the parsed value.
The FHIR search results are the exception: their unknown members are preserved. Error
bodies are always preserved in `DhaApiError.responseBody`.

### 6. Some responses have no published example

- `resendConsentOtp` has no example response. Its `otp_record` is typed, and the
  reference says to verify with that value.
- `getResourceLabels` has no valid example. Its `data` and `pagination` are typed as
  JSON objects.
- `getPatientRecords` returns resources that the reference does not expand. The result
  is typed as a JSON object.

### 7. Practitioner referral filters come from the description

The `performer:Practitioner` and `requester:Practitioner` filters are documented only in
the reference's parameter descriptions. They are typed as optional inputs, because the
reference describes them as accepted.

### 8. Documentation inconsistencies in the reference

The reference's own notes list these issues. None of them changes the SDK's API.

- The OTP examples disagree. The sandbox default is `44012`, but the verify example uses
  `90701`. Use the sandbox value when testing.
- The closure OTP recipient is described both as "whoever gave consent" and as "the
  performer". The SDK sends the closure OTP wherever DHA sends it, and it does not
  choose a recipient.
- The referral `400` example mentions a `consent_id` path parameter. That endpoint has
  no such parameter, so the SDK does not accept one.
- The bundle example has a `MedicationDispense` whose `authorizingPrescription` points to
  a different medication, dates that do not match the encounter, and an `EpisodeOfCare`
  that the bundle does not include. Do not copy this pattern. Use the `EpisodeOfCare`
  that belongs to your visit.
