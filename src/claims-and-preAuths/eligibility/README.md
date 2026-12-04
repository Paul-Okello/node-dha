# Eligibility API

This module implements all **seven endpoints** documented in the Afya Connect
HIE **eClaims and Preauth APIs → Eligibility** section.

It provides a type-safe TypeScript interface for:

1. checking whether a patient is eligible for SHA services;
2. reading the patient's parent benefit coverage;
3. reading sub-benefits under those parent benefits;
4. reading granular covered interventions;
5. checking utilization and remaining intervention limits;
6. reading POMSF member policies, family members, and balances; and
7. reading facility bed capacity and current inpatient occupancy.

The implementation deliberately follows the published API contract instead of
inventing convenience behavior that the documentation does not guarantee. In
particular:

- success responses are validated with endpoint-specific Zod schemas;
- response fields preserve upstream API names and casing;
- query parameters documented as strings remain strings;
- documented error response bodies use their deterministic shapes: the
  standard `{ error, message }` body for bed occupancy and the detailed
  `{ code, details, error, message, source }` body for patient-scoped endpoints;
- endpoint error contracts remain separate through endpoint-specific schema
  aliases, status unions, and error-description maps; and
- bearer tokens are passed explicitly to each operation.

---

## Contents

- [Runtime access](#runtime-access)
- [Endpoint inventory](#endpoint-inventory)
- [Authentication](#authentication)
- [Facility context](#facility-context)
- [Response validation and type safety](#response-validation-and-type-safety)
- [Error handling](#error-handling)
- [Benefit hierarchy workflow](#benefit-hierarchy-workflow)
- [1. Get facility bed occupancy](#1-get-facility-bed-occupancy)
- [2. Get patient benefits coverage](#2-get-patient-benefits-coverage)
- [3. Get patient benefit interventions](#3-get-patient-benefit-interventions)
- [4. Get patient utilization balances](#4-get-patient-utilization-balances)
- [5. Check patient SHA eligibility](#5-check-patient-sha-eligibility)
- [6. Get POMSF balances for a patient](#6-get-pomsf-balances-for-a-patient)
- [7. Get patient sub-benefits coverage](#7-get-patient-sub-benefits-coverage)
- [End-to-end workflow example](#end-to-end-workflow-example)
- [Type and schema exports](#type-and-schema-exports)
- [Contract limitations and intentional choices](#contract-limitations-and-intentional-choices)

---

## Runtime access

Create a `DhaClient`, authenticate, and access this module through
`client.claimsAndPreAuths.eligibility`:

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115307-8", type: "fr-code" },
});

const token = await client.auth.authenticate();

const eligibility =
	await client.claimsAndPreAuths.eligibility.checkPatientShaEligibility({
		accessToken: token.access_token,
		identificationNumber: "CR2594484249725-2",
		identificationType: "ClientRegistry ID",
	});
```

The class methods are thin, type-safe wrappers around exported endpoint
functions. Most consumers should use the class. The lower-level functions are
still exported for advanced composition or testing.

---

## Endpoint inventory

| #   | Upstream operation                | Method | Path                                        | SDK method                       | Documented errors   |
| --- | --------------------------------- | ------ | ------------------------------------------- | -------------------------------- | ------------------- |
| 1   | Get facility bed occupancy        | `GET`  | `/facilities/{facilityCode}/beds/occupancy` | `getFacilityBedOccupancy`        | `400`, `401`, `403` |
| 2   | Get patient benefits coverage     | `GET`  | `/patients/benefits`                        | `getPatientBenefitsCoverage`     | `400`, `403`        |
| 3   | Get patient benefit interventions | `GET`  | `/patients/benefits/interventions`          | `getPatientBenefitInterventions` | `400`, `403`        |
| 4   | Get patient utilization balances  | `GET`  | `/patients/benefits/utilization`            | `getPatientUtilizationBalances`  | `400`               |
| 5   | Check patient SHA eligibility     | `GET`  | `/patients/eligibility`                     | `checkPatientShaEligibility`     | `400`               |
| 6   | Get POMSF balances                | `GET`  | `/patients/pomsf-balances`                  | `getPatientPomsfBalances`        | `400`               |
| 7   | Get patient sub-benefits coverage | `GET`  | `/patients/sub-benefits`                    | `getPatientSubBenefitsCoverage`  | `400`, `403`        |

All paths are relative to the configured base URL. With the documented UAT
base URL configured as:

```text
https://ilm-dev.dha.go.ke/uat-middleware
```

the SDK sends requests to paths under:

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1
```

---

## Authentication

Every operation in this module requires bearer-token authentication:

```http
Authorization: Bearer <token>
```

The module intentionally does not cache tokens. Use the existing authentication
client and pass the resulting access token into each operation:

```ts
const token = await client.auth.authenticate();

const benefits =
	await client.claimsAndPreAuths.eligibility.getPatientBenefitsCoverage({
		accessToken: token.access_token,
		patientId: "CR2594484249725-2",
	});
```

### Why token passing is explicit

The current `Authentication` module returns an `AccessTokenResponse`; it does
not persist the token inside `DhaClient`. That means the caller controls:

- when a token is obtained;
- how long it is reused;
- when it is refreshed;
- how token expiry is handled; and
- whether separate operations should use separate tokens.

This avoids hidden behavior where the SDK might reuse a stale token without the
application noticing. If automatic token refresh is added later, it should be a
separate explicit design with tests and documentation.

---

## Facility context

`createDhaClient` requires a `facility`. The SDK sends it on every request as these
headers, including the token request:

```http
X-Facility-Id: FID-47-115307-8
X-Facility-Id-Type: fr-code
```

Set it once on the client:

```ts
const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115307-8", type: "fr-code" },
});

const result =
	await client.claimsAndPreAuths.eligibility.getPatientBenefitsCoverage({
		accessToken: token.access_token,
		patientId: "CR2594484249725-2",
	});
```

`type` is optional because `fr-code` is currently the only documented supported
identifier type and is used as the default.

Methods whose documentation lists the headers also accept `facility` on the call.
It overrides the client's facility for that call.

### Which methods accept `facility` on the call?

| SDK method                       | Per-call `facility`? | Reason                                                       |
| -------------------------------- | -------------------: | ------------------------------------------------------------ |
| `getFacilityBedOccupancy`        |                   No | Facility is in the path. Only the client's facility is sent. |
| `getPatientBenefitsCoverage`     |                  Yes | Facility headers are documented.                             |
| `getPatientBenefitInterventions` |                  Yes | Facility headers are documented.                             |
| `getPatientUtilizationBalances`  |                   No | Headers are not listed. Only the client's facility is sent.  |
| `checkPatientShaEligibility`     |                  Yes | Facility headers are documented.                             |
| `getPatientPomsfBalances`        |                  Yes | Facility headers are documented.                             |
| `getPatientSubBenefitsCoverage`  |                  Yes | Facility headers are documented.                             |

Every method receives the client's facility. The two methods marked No do not
accept a per-call `facility`, but they still send the client's facility, because
every request carries it.

Facility context can also come from claims in the JWT. If a token carries a facility
claim and the headers are also present, the headers take precedence, so avoid
sending both for the same request.

---

## Response validation and type safety

Every endpoint uses its own Zod schema. No endpoint shares a success schema with
another endpoint merely because the shapes look similar.

### Requiredness is not invented

The source reference lists response fields, but it generally does not mark all
of them as required. The schemas therefore make most response fields optional
while still validating their types when present.

For example, `PatientBenefitsCoverageResponse` can be checked safely like this:

```ts
const benefits =
	await client.claimsAndPreAuths.eligibility.getPatientBenefitsCoverage({
		accessToken: token.access_token,
		patientId: "CR2594484249725-2",
	});

for (const benefit of benefits.results ?? []) {
	console.log(benefit.parentBenefitCode, benefit.parentBenefit);
}
```

This is deliberate: the SDK should not claim a field is guaranteed merely
because it appears in an illustrative example.

The SHA eligibility endpoint is the exception where the reference explicitly
marks `requestIdNumber` and `requestIdType` as required, so those two fields are
required in the schema and inferred type.

### Nullable pagination links

The schema listings show `next` and `previous` as strings, but workflow examples
use `null`. The schemas therefore accept:

- `string`
- `null`
- `undefined`

for `next` and `previous`.

### Upstream response names are preserved

The SDK does not rename response fields. This preserves the exact upstream
payload shape and makes it easier to compare responses with the reference.

Examples of intentionally preserved names include:

- `bed_occupancy_rate`
- `total_number_of_bed`
- `parentBenefitCode`
- `kephLevelTarriff` — including the upstream spelling
- `PolicyYear`
- `hasIncludeandExclude`
- `iCD10Type`

### Opaque objects remain honest

Where the reference does not expand an object's internal structure, the schema
does not invent fields. The clearest example is
`subBenefitWaitingPeriod` in the POMSF response, which is represented as a
string-keyed record of JSON values.

---

## Error handling

### Documented deterministic error bodies

The Afya Connect reference documents concrete error response bodies for this
API section. There are two shapes.

#### Facility bed occupancy error body

`GET /facilities/{facilityCode}/beds/occupancy` uses the standard error body:

| Property  | Type   | Required in portal metadata | Meaning                                      |
| --------- | ------ | --------------------------: | -------------------------------------------- |
| `error`   | string |                          No | HTTP status text, for example `Bad Request`. |
| `message` | string |                          No | Detailed explanation of what went wrong.     |

```ts
interface StandardEligibilityErrorResponse {
	error?: string;
	message?: string;
}
```

#### Patient-scoped endpoint error body

These operations use the detailed error body:

- `GET /patients/benefits`
- `GET /patients/benefits/interventions`
- `GET /patients/benefits/utilization`
- `GET /patients/eligibility`
- `GET /patients/pomsf-balances`
- `GET /patients/sub-benefits`

| Property  | Type     | Required in portal metadata | Meaning                                      |
| --------- | -------- | --------------------------: | -------------------------------------------- |
| `code`    | integer  |                          No | Machine-readable upstream error code.        |
| `details` | string[] |                          No | Additional detail messages.                  |
| `error`   | string   |                          No | HTTP status text, for example `Bad Request`. |
| `message` | string   |                          No | Detailed explanation of what went wrong.     |
| `source`  | string   |                          No | Upstream source or component.                |

```ts
interface DetailedEligibilityErrorResponse {
	code?: number;
	details?: string[];
	error?: string;
	message?: string;
	source?: string;
}
```

The portal marks every property in both shapes as not required. The schemas and
TypeScript types therefore use optional properties rather than inventing a
stricter contract.

These shapes are not SDK inventions; they are exposed by the API reference.
The implementation shares schema implementations only where the upstream
contract itself shares a shape. Every endpoint still exports its own error
schema alias, error response type, status union, and compile-time-exhaustive
status-description map.

This module therefore uses the following policy:

1. every endpoint has its own documented error-status union;
2. every endpoint has its own endpoint-specific error schema export;
3. bed occupancy validates the standard `{ error, message }` shape;
4. patient-scoped endpoints validate the detailed `{ code, details, error,
   message, source }` shape;
5. all properties are optional because the portal marks them as not required;
6. the typed parsed body is available as `DhaApiError.parsedError` when
   validation succeeds; and
7. the raw upstream body is always preserved in `DhaApiError.responseBody`.

### Example

```ts
import {
	DhaApiError,
	DhaNetworkError,
	DhaResponseValidationError,
	eligibilitySchemas,
} from "@crucibel/node-dha";

try {
	await client.claimsAndPreAuths.eligibility.getPatientBenefitsCoverage({
		accessToken: token.access_token,
		patientId: "CR2594484249725-2",
	});
} catch (error) {
	if (error instanceof DhaApiError) {
		console.error("DHA returned an error status", error.status);

		const parsedError =
			eligibilitySchemas.patientBenefitsCoverageErrorSchema.safeParse(
				error.responseBody,
			);

		if (parsedError.success) {
			console.error("HTTP status text", parsedError.data.error);
			console.error("Detailed upstream message", parsedError.data.message);
			console.error("Upstream code", parsedError.data.code);
			console.error("Upstream details", parsedError.data.details);
			console.error("Upstream source", parsedError.data.source);
		}

		console.error("Raw upstream error body", error.responseBody);
	} else if (error instanceof DhaNetworkError) {
		console.error("The API could not be reached", error.originalError);
	} else if (error instanceof DhaResponseValidationError) {
		console.error("A successful response did not match the schema");
		console.error(error.validationError);
		console.error(error.responseBody);
	} else {
		throw error;
	}
}
```

### Endpoint-specific error status types

Examples of exported error status types include:

- `FacilityBedOccupancyErrorStatus` — `400 | 401 | 403`
- `PatientBenefitsCoverageErrorStatus` — `400 | 403`
- `PatientBenefitInterventionsErrorStatus` — `400 | 403`
- `PatientUtilizationBalancesErrorStatus` — `400`
- `PatientShaEligibilityErrorStatus` — `400`
- `PomsfBalancesErrorStatus` — `400`
- `PatientSubBenefitsCoverageErrorStatus` — `400 | 403`

The corresponding runtime constants are available through the schema exports.
Each endpoint also exports an error-description map, for example:

```ts
eligibilitySchemas.patientBenefitsCoverageErrorDescriptions[400];
// "Bad Request - Missing query parameters or invalid request input"

eligibilitySchemas.facilityBedOccupancyErrorDescriptions[401];
// "Unauthorized - Invalid or missing authentication token"
```

These maps use TypeScript's `satisfies` operator, so every documented status is
compile-time-required to have a description and unsupported statuses cannot be
added accidentally.

The constants document the upstream reference; they do not claim that no other
status can ever occur in practice. Proxies, gateways, and infrastructure can
always produce undocumented statuses.

---

## Benefit hierarchy workflow

The documentation describes the main coverage hierarchy as:

```text
Patient identification / SHA eligibility
                |
                v
       Parent benefits
       GET /patients/benefits
                |
                v
        Sub-benefits
       GET /patients/sub-benefits
                |
                v
        Interventions
  GET /patients/benefits/interventions
                |
                v
     Utilization / remaining limits
 GET /patients/benefits/utilization
```

Additional operational lookups include:

- `GET /patients/pomsf-balances` for POMSF member policies and balances; and
- `GET /facilities/{facilityCode}/beds/occupancy` for inpatient capacity.

A typical integration should not skip directly to intervention selection without
understanding the patient's coverage and utilization position.

---

## 1. Get facility bed occupancy

```ts
const occupancy =
	await client.claimsAndPreAuths.eligibility.getFacilityBedOccupancy({
		accessToken: token.access_token,
		facilityCode: "FID-47-108521-3",
	});
```

### Input type

```ts
interface GetFacilityBedOccupancyParams {
	accessToken: string;
	facilityCode: string;
	headers?: Record<string, string>;
	signal?: AbortSignal;
}
```

### Parameter details

| SDK property   | Wire parameter          | Required | Description                                       |
| -------------- | ----------------------- | -------: | ------------------------------------------------- |
| `facilityCode` | path `{facilityCode}`   |      Yes | Facility Registry code identifying the facility.  |
| `accessToken`  | `Authorization` header  |      Yes | Bearer token.                                     |
| `headers`      | additional HTTP headers |       No | Escape hatch for endpoint-specific extra headers. |
| `signal`       | fetch abort signal      |       No | Cancels the request.                              |

### Response notes

The response can contain:

- facility `name`;
- `bp_level` — the facility / KEPH / business-partner level; and
- `bed_occupancy_rate` with total capacity and active inpatient visits.

`bed_occupancy_rate` can include counts for:

- total beds;
- normal ward beds;
- ICU beds;
- HDU beds;
- dialysis beds;
- baby cots;
- total active inpatient visits;
- normal ward visits;
- ICU visits;
- HDU visits;
- dialysis visits; and
- newborn visits.

### Operational guidance

Treat this as time-sensitive operational data. Occupancy can change whenever a
patient is admitted, transferred, or discharged. Read it close to the admission
or ward-allocation decision rather than caching it for a long period.

---

## 2. Get patient benefits coverage

```ts
const benefits =
	await client.claimsAndPreAuths.eligibility.getPatientBenefitsCoverage({
		accessToken: token.access_token,
		patientId: "CR2594484249725-2",
	});
```

### Input type

```ts
interface GetPatientBenefitsCoverageParams {
	accessToken: string;
	patientId: string;
	facility?: FacilityContext;
	headers?: Record<string, string>;
	signal?: AbortSignal;
}
```

### Parameter details

| SDK property    | Wire parameter/header        | Required | Description                                    |
| --------------- | ---------------------------- | -------: | ---------------------------------------------- |
| `patientId`     | `patient_id` query parameter |      Yes | Patient Client Registry identifier.            |
| `facility.id`   | `X-Facility-Id`              |       No | Overrides the client's facility for this call. |
| `facility.type` | `X-Facility-Id-Type`         |       No | Defaults to `fr-code`.                         |
| `accessToken`   | `Authorization` header       |      Yes | Bearer token.                                  |

### Response notes

The response is paginated. Each `results[]` item can contain:

- `parentBenefit` — human-readable package name; and
- `parentBenefitCode` — code used to query sub-benefits.

Example items from the workflow documentation include benefits such as:

- Ambulance & Emergency services;
- Critical Care Services;
- Inpatient Services; and
- Surgical Services.

### Workflow meaning

This endpoint returns the top-level boundary of what is billable for the
patient at the facility. The workflow guide says the service evaluates patient
details and facility details together, including attributes such as:

- patient age;
- patient gender;
- SHA coverage;
- facility ownership;
- KEPH level;
- licensure; and
- SHA contract status.

Do not substitute a static local benefit list for the patient-specific response.

---

## 3. Get patient benefit interventions

```ts
const interventions =
	await client.claimsAndPreAuths.eligibility.getPatientBenefitInterventions({
		accessToken: token.access_token,
		patientId: "CR2594484249725-2",
		subBenefitCode: "SHA-19-SC-13",
		page: "1",
		pageSize: "20",
	});
```

### Input type

```ts
interface GetPatientBenefitInterventionsParams {
	accessToken: string;
	patientId: string;
	subBenefitCode?: string;
	parentIntervention?: string;
	page?: string;
	pageSize?: string;
	subInterventions?: string;
	excludeCapitation?: string;
	accessPoint?: string;
	search?: string;
	code?: string;
	facility?: FacilityContext;
	headers?: Record<string, string>;
	signal?: AbortSignal;
}
```

### Query parameter mapping

| SDK property         | Wire query parameter  | Type in reference | Required | Example             |
| -------------------- | --------------------- | ----------------- | -------: | ------------------- |
| `patientId`          | `patient_id`          | string            |      Yes | `CR2594484249725-2` |
| `subBenefitCode`     | `sub_benefit_code`    | string            |       No | `SHA-19-SC-13`      |
| `parentIntervention` | `parent_intervention` | string            |       No | `SHA-19`            |
| `page`               | `page`                | string            |       No | `1`                 |
| `pageSize`           | `page_size`           | string            |       No | `20`                |
| `subInterventions`   | `sub_interventions`   | string            |       No | `true`              |
| `excludeCapitation`  | `exclude_capitation`  | string            |       No | `true`              |
| `accessPoint`        | `access_point`        | string            |       No | `OP`                |
| `search`             | `search`              | string            |       No | `consultation`      |
| `code`               | `code`                | string            |       No | `SHA-19-404`        |

### Why pagination and boolean-like filters are strings

The API reference explicitly types `page`, `page_size`,
`sub_interventions`, and `exclude_capitation` as strings. The implementation
preserves that contract. It does not silently transform them into numbers or
booleans because doing so would make the SDK's type contract stricter or
different from the published upstream contract.

### Response notes

The response is paginated. Intervention objects can include detailed metadata
such as:

- intervention code and name;
- parent benefit code and name;
- access point;
- active/status information;
- applicable schemes and genders;
- applicable facility ownership and levels;
- diagnosis blocks and lists;
- age limits;
- quantity and frequency limits;
- tariffs by KEPH level;
- fallback tariffs;
- investigation and management tariff limits;
- pre-authorization requirements;
- doctor/member/manual authorization requirements;
- oncology/optical/radiology/renal/surgical pre-authorization flags; and
- document type requirements.

The upstream spelling `kephLevelTarriff` is preserved exactly.

---

## 4. Get patient utilization balances

```ts
const balances =
	await client.claimsAndPreAuths.eligibility.getPatientUtilizationBalances({
		accessToken: token.access_token,
		patientId: "CR2594484249725-2",
		interventionCode: "SHA-18-005",
	});
```

### Input type

```ts
interface GetPatientUtilizationBalancesParams {
	accessToken: string;
	patientId: string;
	interventionCode: string;
	headers?: Record<string, string>;
	signal?: AbortSignal;
}
```

### Parameter details

| SDK property       | Wire query parameter | Required | Description                                    |
| ------------------ | -------------------- | -------: | ---------------------------------------------- |
| `patientId`        | `patient_id`         |      Yes | Patient Client Registry number.                |
| `interventionCode` | `intervention_code`  |      Yes | Intervention whose utilization should be read. |

### Response notes

Unlike the benefits and sub-benefit endpoints, this endpoint returns a
**top-level array**, not a pagination envelope.

Each item can include:

- `individualMaxLimit`;
- `individualUtilisedLimit`;
- `householdMaxLimit`;
- `householdUtilisedLimit`;
- `limitScope`;
- `nextAvailability`;
- `utilizationDays`;
- `computationalDetail`; and
- `fundUtilizationLimit`.

`computationalDetail` can include coverage dates, eligibility, available counts,
available amount, next available date, and intermediate-period usage.

`fundUtilizationLimit` can include fund type, maximum amount, utilized amount,
and available amount.

### Workflow meaning

Use this endpoint before delivering a service that consumes a limited benefit.
Check household utilization as well as individual utilization. A household-shared
limit can be exhausted even when the individual patient appears to have capacity.

---

## 5. Check patient SHA eligibility

```ts
const eligibility =
	await client.claimsAndPreAuths.eligibility.checkPatientShaEligibility({
		accessToken: token.access_token,
		identificationNumber: "CR2594484249725-2",
		identificationType: "ClientRegistry ID",
	});
```

### Input type

```ts
interface CheckPatientShaEligibilityParams {
	accessToken: string;
	identificationNumber: string;
	identificationType: PatientIdentificationType;
	facility?: FacilityContext;
	headers?: Record<string, string>;
	signal?: AbortSignal;
}
```

### Supported identification types

The exported `patientIdentificationTypes` constant contains the exact strings
accepted by the documentation:

```ts
const patientIdentificationTypes = [
	"National ID",
	"ClientRegistry ID",
	"Birth Notification",
	"Birth Certificate",
	"Alien ID",
	"Refugee ID",
	"Mandate Number",
] as const;
```

`PatientIdentificationType` is the corresponding TypeScript union. This gives
compile-time autocomplete and prevents misspelled values.

### Prefer Client Registry ID

The documentation recommends using `ClientRegistry ID` whenever the CR ID is
already available. Other identification types are fallbacks that the upstream
workflow resolves to a CR ID before coverage is checked.

### Response notes

`requestIdNumber` and `requestIdType` are explicitly documented as required.
Other documented fields are optional in the schema because the reference does
not mark them as required.

The response can include:

- patient age, date of birth, gender, and full name;
- member CR number;
- whether the patient is recorded as alive;
- facility biometric enforcement;
- OTP whitelisting;
- status code and status description; and
- schemes for which the patient qualifies.

Each scheme can include:

- scheme ID and scheme name;
- member type;
- coverage period/status/reason/message/possible solution;
- policy dates and number; and
- principal contributor details.

### Critical workflow rules

#### Deceased patients

If `isAlive` is `false`, the patient is recorded as deceased. The API reference
explicitly says integrators must block subsequent transactions for that patient.

```ts
if (eligibility.isAlive === false) {
	throw new Error("Patient is recorded as deceased; stop the workflow.");
}
```

#### Biometric consent and OTP fallback

If `facilityBiometricsEnforced` is `true`, the facility requires biometric
consent. OTP is then available only for patients whitelisted to use OTP as a
consent fallback.

#### POMSF scheme matching

POMSF scheme names may be suffixed, for example `POMSF-047` or `POMSF-SHA`.
Use a prefix check rather than exact equality:

```ts
const isPomsfMember = eligibility.schemes?.some((scheme) =>
	scheme.schemeName?.startsWith("POMSF"),
);
```

---

## 6. Get POMSF balances for a patient

```ts
const pomsf =
	await client.claimsAndPreAuths.eligibility.getPatientPomsfBalances({
		accessToken: token.access_token,
		patientId: "CR2594484249725-2",
		policyYear: "2026",
		principalMemberNumber: "CR2594484249725-2",
	});
```

### Input type

```ts
interface GetPatientPomsfBalancesParams {
	accessToken: string;
	patientId: string;
	policyYear?: string;
	principalMemberNumber?: string;
	facility?: FacilityContext;
	headers?: Record<string, string>;
	signal?: AbortSignal;
}
```

### Parameter details

| SDK property            | Wire query parameter      | Required | Description                                                            |
| ----------------------- | ------------------------- | -------: | ---------------------------------------------------------------------- |
| `patientId`             | `patient_id`              |      Yes | Patient's POMSF member number / CR number.                             |
| `policyYear`            | `policy_year`             |       No | Policy year; service defaults to the current policy year when omitted. |
| `principalMemberNumber` | `principal_member_number` |       No | Principal member CR number when the patient is a dependent.            |

### Response notes

The response can include:

- member identity and contact details;
- household ID;
- relationship type;
- family members;
- policy count;
- scheme count;
- member policies;
- policy metadata;
- parent benefits;
- benefit balances;
- sub-benefits; and
- sub-benefit balances.

### Policy and dependent model

The workflow guide describes a principal member as the policy holder. Dependents
or family members draw against the same policy. Use `principalMemberNumber` when
the patient is a dependent and the lookup needs to be scoped to the principal
member.

### Nullable sub-benefit balance entries

The published example contains `null` inside a sub-benefit `balance` array. The
schema intentionally preserves that possibility:

```ts
for (const policy of pomsf.memberPolicies ?? []) {
	for (const benefit of policy.benefit ?? []) {
		for (const subBenefit of benefit.subBenefit ?? []) {
			for (const balanceEntry of subBenefit.balance ?? []) {
				if (balanceEntry === null) {
					continue;
				}

				console.log(balanceEntry.member, balanceEntry.balance);
			}
		}
	}
}
```

---

## 7. Get patient sub-benefits coverage

```ts
const subBenefits =
	await client.claimsAndPreAuths.eligibility.getPatientSubBenefitsCoverage({
		accessToken: token.access_token,
		patientId: "CR2594484249725-2",
		parentBenefitCode: "SHA-19",
		fields: "code,name,tariff",
	});
```

### Input type

```ts
interface GetPatientSubBenefitsCoverageParams {
	accessToken: string;
	patientId: string;
	parentBenefitCode?: string;
	fields?: string;
	facility?: FacilityContext;
	headers?: Record<string, string>;
	signal?: AbortSignal;
}
```

### Parameter details

| SDK property        | Wire query parameter  | Required | Description                                      |
| ------------------- | --------------------- | -------: | ------------------------------------------------ |
| `patientId`         | `patient_id`          |      Yes | Patient Client Registry identifier.              |
| `parentBenefitCode` | `parent_benefit_code` |       No | Parent benefit code used to narrow sub-benefits. |
| `fields`            | `fields`              |       No | Comma-separated list of fields to include.       |

### Response notes

The response is paginated. Sub-benefit objects can include:

- access point;
- active/status fields;
- allowed interventions;
- intervention combinations;
- standalone interventions;
- package combinations;
- parent benefit code/name;
- coverage information;
- fund;
- GUID; and
- applicable limit.

Coverage information can include category, group, policy number, validity dates,
job group, and whether the group is an employer group.

### No `service_type` parameter

The workflow documentation explicitly says there is no `service_type` query
parameter for this endpoint. The SDK therefore does not expose one.

---

## End-to-end workflow example

The following example shows one reasonable high-level sequence. Real claims
workflows may require additional steps outside this Eligibility module.

```ts
import { createDhaClient, DhaApiError } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115307-8", type: "fr-code" },
});

try {
	const token = await client.auth.authenticate();
	const accessToken = token.access_token;

	const patientId = "CR2594484249725-2";

	// 1. Confirm SHA eligibility and inspect scheme/coverage information.
	const eligibility =
		await client.claimsAndPreAuths.eligibility.checkPatientShaEligibility({
			accessToken,
			identificationNumber: patientId,
			identificationType: "ClientRegistry ID",
		});

	if (eligibility.isAlive === false) {
		throw new Error("Patient is recorded as deceased; stop the workflow.");
	}

	// 2. Read parent benefits available to this patient at this facility.
	const benefits =
		await client.claimsAndPreAuths.eligibility.getPatientBenefitsCoverage({
			accessToken,
			patientId,
		});

	const firstParentBenefitCode = benefits.results?.find(
		(benefit) => benefit.parentBenefitCode,
	)?.parentBenefitCode;

	// 3. If a parent benefit exists, read its sub-benefits.
	if (firstParentBenefitCode) {
		const subBenefits =
			await client.claimsAndPreAuths.eligibility.getPatientSubBenefitsCoverage({
				accessToken,
				patientId,
				parentBenefitCode: firstParentBenefitCode,
			});

		const firstSubBenefitCode = subBenefits.results?.find(
			(subBenefit) => subBenefit.code,
		)?.code;

		// 4. Read granular interventions for the selected sub-benefit.
		if (firstSubBenefitCode) {
			const interventions =
				await client.claimsAndPreAuths.eligibility.getPatientBenefitInterventions(
					{
						accessToken,
						patientId,
						subBenefitCode: firstSubBenefitCode,
						page: "1",
						pageSize: "20",
					},
				);

			const firstInterventionCode = interventions.results?.find(
				(intervention) => intervention.code,
			)?.code;

			// 5. Before consuming a limited intervention, inspect utilization.
			if (firstInterventionCode) {
				const utilization =
					await client.claimsAndPreAuths.eligibility.getPatientUtilizationBalances(
						{
							accessToken,
							patientId,
							interventionCode: firstInterventionCode,
						},
					);

				console.log("Utilization", utilization);
			}
		}
	}

	// 6. If the patient belongs to a POMSF scheme, inspect POMSF balances.
	const isPomsfMember = eligibility.schemes?.some((scheme) =>
		scheme.schemeName?.startsWith("POMSF"),
	);

	if (isPomsfMember) {
		const pomsf =
			await client.claimsAndPreAuths.eligibility.getPatientPomsfBalances({
				accessToken,
				patientId,
			});

		console.log("POMSF policies", pomsf.memberPolicies);
	}
} catch (error) {
	if (error instanceof DhaApiError) {
		console.error("DHA error", error.status, error.responseBody);
	}

	throw error;
}
```

---

## Type and schema exports

### Input types

- `GetFacilityBedOccupancyParams`
- `GetPatientBenefitsCoverageParams`
- `GetPatientBenefitInterventionsParams`
- `GetPatientUtilizationBalancesParams`
- `CheckPatientShaEligibilityParams`
- `GetPatientPomsfBalancesParams`
- `GetPatientSubBenefitsCoverageParams`

### Shared request types

These names are aliases of the request controls shared by every claims and
pre-authorization API group, defined in `src/claims-and-preAuths/shared/types.ts`.

- `EligibilityRequestOptions`
- `FacilityScopedEligibilityRequestOptions`
- `FacilityContext`
- `PatientIdentificationType`

### Success response types

- `FacilityBedOccupancyResponse`
- `PatientBenefitsCoverageResponse`
- `PatientBenefitInterventionsResponse`
- `PatientUtilizationBalancesResponse`
- `PatientShaEligibilityResponse`
- `PomsfBalancesResponse`
- `PatientSubBenefitsCoverageResponse`

### Error response types

- `StandardEligibilityErrorResponse`
- `DetailedEligibilityErrorResponse`
- `FacilityBedOccupancyErrorResponse`
- `PatientBenefitsCoverageErrorResponse`
- `PatientBenefitInterventionsErrorResponse`
- `PatientUtilizationBalancesErrorResponse`
- `PatientShaEligibilityErrorResponse`
- `PomsfBalancesErrorResponse`
- `PatientSubBenefitsCoverageErrorResponse`

### Nested response types

The module also exports nested types for consumers that need to write helper
functions around parts of a response, including:

- `BedOccupancyRate`
- `PatientParentBenefit`
- `PatientBenefitIntervention`
- `IntermediatePeriodUsage`
- `UtilizationComputationalDetail`
- `FundUtilizationLimit`
- `PatientUtilizationBalance`
- `ShaSchemeCoverage`
- `ShaSchemePolicy`
- `ShaPrincipalContributor`
- `ShaEligibilityScheme`
- `PomsfFamilyMember`
- `PomsfBenefitBalanceEntry`
- `PomsfSubBenefit`
- `PomsfBenefit`
- `PomsfPolicy`
- `PomsfMemberPolicy`
- `PatientSubBenefitCover`
- `PatientSubBenefit`

### Schema namespace

The package root exposes the schema objects under `eligibilitySchemas`:

```ts
import { eligibilitySchemas } from "@crucibel/node-dha";

const parsed = eligibilitySchemas.patientBenefitsCoverageSchema.parse(payload);
```

This namespace includes success schemas, endpoint-specific error schemas, and
documented error-status constants.

---

## Contract limitations and intentional choices

### 1. Error response properties are optional

The reference exposes deterministic error body shapes, but its schema metadata
marks every error property as not required. The SDK therefore types properties
such as `error`, `message`, `code`, `details`, and `source` as optional rather
than inventing a stricter contract. If real UAT responses prove some properties
are always present, the schemas can be narrowed deliberately later.

### 2. Most response fields are optional

The source reference generally does not state which response fields are
required. The schemas therefore validate types without inventing requiredness.
Use optional chaining and nullish coalescing when consuming nested data.

### 3. Example values are placeholders

Values such as `"name"`, `"code"`, and `0` in published examples are example
placeholders, not business-valid values or enums. The SDK does not turn them
into fake unions.

### 4. Query types are conservative

The intervention endpoint's pagination and boolean-like query parameters remain
strings because the reference types them as strings. This is intentional.

### 5. UAT validation is still recommended

The implementation is based on the published reference. Before relying on it in
production, validate representative responses against real UAT traffic. If UAT
shows a stable additional field or a consistent error shape, update only the
affected endpoint schema and type.

### 6. Additional upstream fields are not part of the static contract

The schemas model the documented contract. If the service later adds fields,
those fields should be added explicitly to the appropriate schema and types
after confirming them. This keeps the public SDK surface intentional and
reviewable.
