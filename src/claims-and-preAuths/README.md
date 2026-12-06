# Claims and Pre-Authorization APIs

This folder contains SDK modules for the **eClaims and Preauth APIs** section of
the Afya Connect / DHA integration surface.

The namespace currently contains **seven implemented API groups**:

- [`eligibility/`](./eligibility/README.md) (`client.claimsAndPreAuths.eligibility`) — patient SHA eligibility, benefit
  coverage, sub-benefits, interventions, utilization balances, POMSF balances,
  and facility bed occupancy.
- [`billing/`](./billing/README.md) (`client.claimsAndPreAuths.billing`) — POMSF coverage selection, POMSF tariffs and
  rates, claim attachments, claim diagnoses, claim line items, and provider and
  payer claim previews.
- [`eclaims/`](./eclaims/README.md) (`client.claimsAndPreAuths.eclaims`) — start visit consent (create virtual claim) and claim dispatch (close, inpatient discharge, outpatient/emergency submit).
- [`interventions/`](./interventions/README.md) (`client.claimsAndPreAuths.interventions`) — add, restore, retire, and switch claim interventions.
- [`preauths/`](./preauths/README.md) (`client.claimsAndPreAuths.preauths`) — fetch, create (multipart), cancel, remove diagnosis, and remove doctor on preauthorizations.
- [`eclaims-emergency/`](./eclaims-emergency/README.md) (`client.claimsAndPreAuths.emergency`) — create emergency claims, manage emergency claim doctors, and fetch/add emergency protocols.
- [`ePrescriptions/`](./ePrescriptions/README.md) (`client.claimsAndPreAuths.ePrescriptions`) — preview prescriptions, create prescriptions, record dispenses, and remove prescription doctors.

The folder is intentionally organized as a namespace rather than as one flat
module. The upstream documentation groups multiple claim and pre-authorization
API families together, and this structure gives those future families a stable
home without mixing their contracts into the Eligibility implementation.

## Runtime access

`DhaClient` exposes this namespace as `claimsAndPreAuths`:

```ts
import { createDhaClient } from "../../index";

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

## Design conventions used in this namespace

### 1. The SDK mirrors the upstream documentation structure

The upstream documentation separates APIs into functional groups. This folder
therefore exposes a `ClaimsAndPreAuths` namespace, and each API group inside it
can have its own class, endpoint functions, schemas, types, tests, and README.

The current shape is:

```text
src/claims-and-preAuths/
├── claims-and-pre-auths.ts       # Namespace class exposed by DhaClient
├── index.ts                      # Public barrel for this namespace
├── README.md                     # This document
└── eligibility/
    ├── eligibility.ts            # High-level Eligibility class
    ├── index.ts                  # Public barrel for Eligibility
    ├── README.md                 # Detailed Eligibility documentation
    ├── bed-occupancy.ts          # Endpoint function
    ├── benefits.ts               # Endpoint function
    ├── eligibility-check.ts      # Endpoint function
    ├── interventions.ts          # Endpoint function
    ├── pomsf-balances.ts         # Endpoint function
    ├── sub-benefits.ts           # Endpoint function
    ├── utilization.ts            # Endpoint function
    ├── request-utils.ts          # Re-exports the shared query/header helpers
    └── types.ts                  # Aliases of the shared request option types
```

```text
src/claims-and-preAuths/billing/
├── billing.ts                    # High-level Billing class
├── index.ts                      # Public barrel for Billing
├── README.md                     # Detailed Billing documentation
├── attachments.ts                # Claim attachment endpoint functions
├── coverage.ts                   # Effective coverage endpoint function
├── diagnoses.ts                  # Claim diagnosis endpoint functions
├── lines.ts                      # Claim line endpoint functions
├── pomsf.ts                      # POMSF tariff and rate endpoint functions
├── preview.ts                    # Provider and payer preview endpoint functions
├── request-utils.ts              # Practitioner wire-field serialization
└── types.ts                      # Practitioner attribution type

src/claims-and-preAuths/shared/
├── request-utils.ts              # Header and query serialization for every group
└── types.ts                      # Request controls and facility context
```

Response and error schemas live under:

```text
src/schemas/claims-and-preAuths/
├── billing/        # Billing schemas, enumerations, and per-operation error contracts
├── eligibility/    # Eligibility schemas and per-endpoint error contracts
└── shared/         # Standard and detailed error bodies, and opaque JSON objects
```

That separation follows the existing `src/auth` + `src/schemas/auth` pattern:
endpoint modules orchestrate requests, while schema modules own runtime response
validation and inferred response types.

### 2. Every endpoint has its own contract

Each endpoint has:

- its own TypeScript input type;
- its own success-response Zod schema;
- its own inferred success-response TypeScript type;
- its own documented error-status union;
- its own endpoint-specific error-body schema boundary; and
- its own verbose method documentation.

The endpoints are not collapsed into one generic "eligibility response" type.
That matters because the operations have materially different shapes: some
return paginated objects, utilization returns a top-level array, POMSF returns a
member object, and bed occupancy returns facility capacity data.

### 3. Error bodies follow the documented deterministic shapes

The Afya Connect API reference documents error response bodies for the
Eligibility and Billing operations. Two deterministic shapes are used across
those groups, and the exact shape depends on the operation:

**The standard body** is used by facility bed occupancy and by every Billing
operation except the two POMSF lookups:

```ts
interface StandardEligibilityErrorResponse {
	error?: string;
	message?: string;
}
```

**The detailed body** is used by the patient-scoped Eligibility endpoints and by
the Billing POMSF lookups `resolvePomsfTariffs` and `evaluatePomsfRates`:

```ts
interface DetailedEligibilityErrorResponse {
	code?: number;
	details?: string[];
	error?: string;
	message?: string;
	source?: string;
}
```

The portal schema metadata marks every one of these properties as not required,
so the SDK types them as optional rather than inventing stricter requiredness.
`error` is the HTTP status text, such as `Bad Request`; `message` is the
detailed explanation; and the detailed shape can also carry an integer error
code, a list of detail strings, and the upstream error source.

Although the patient-scoped operations share the detailed shape, their endpoint
contracts are still explicit. Every endpoint has:

- its own named error schema alias;
- its own documented error-status union;
- its own compile-time-exhaustive error-description map; and
- its own inferred error response type alias.

The shared schema implementations merely reflect what the upstream reference
documents. They are not an invented universal fallback. If one endpoint diverges
later, only that endpoint's alias needs to change.

The original unmodified body is always preserved in `DhaApiError.responseBody`.
When validation succeeds, the typed body is also available in
`DhaApiError.parsedError`.

### 4. Inputs use TypeScript-friendly names; wire names remain exact

Public input types use camelCase names such as `patientId`,
`identificationNumber`, `parentBenefitCode`, and `principalMemberNumber`.
Endpoint functions serialize them to the exact documented wire names:

- `patient_id`
- `identification_number`
- `identification_type`
- `parent_benefit_code`
- `principal_member_number`
- and the other endpoint-specific query parameters

Response data is not renamed. Response types preserve the casing and spelling
used by the upstream API, including unusual names such as `kephLevelTarriff`,
`PolicyYear`, and `hasIncludeandExclude`.

### 5. Query parameter types follow the reference

The intervention endpoint documents pagination and boolean-like filters as
strings. The SDK preserves those as strings instead of silently converting them
to numbers or booleans. Examples:

```ts
await client.claimsAndPreAuths.eligibility.getPatientBenefitInterventions({
	accessToken: token.access_token,
	patientId: "CR2594484249725-2",
	page: "1",
	pageSize: "20",
	subInterventions: "true",
	excludeCapitation: "true",
});
```

This may feel less ergonomic than boolean inputs, but it is more faithful to the
published contract. If the upstream reference later defines stricter numeric or
boolean semantics, the SDK can narrow those input types deliberately.

### 6. Tokens are explicit

The current authentication design returns a token but does not store or refresh
it automatically. Every protected endpoint therefore requires `accessToken` in
its input object:

```ts
const token = await client.auth.authenticate();

await client.claimsAndPreAuths.eligibility.getPatientBenefitsCoverage({
	accessToken: token.access_token,
	patientId: "CR2594484249725-2",
});
```

This makes token lifetime visible to the caller and avoids hidden stale-token
behavior. A future enhancement could add token caching or automatic refresh as
a separate, explicit design decision.

### 7. Facility context is set once on the client

The SDK sends the client's facility on every request as these headers:

```http
X-Facility-Id: FID-47-115307-8
X-Facility-Id-Type: fr-code
```

Claims and pre-authorization operations whose reference documentation lists those
headers also accept a `facility` object on each call. It overrides the client's
facility for that call only:

```ts
facility: {
	id: "FID-47-115307-8",
	type: "fr-code",
}
```

Endpoints whose documentation does not list those headers do not accept
`facility` on each call. They still receive the client's facility, because every
request carries it.

Every Billing operation documents the facility headers, so each accepts `facility`
on the call. Eligibility operations follow the per-endpoint rule above.

The reference says `X-Facility-Id` is required with a service-account token, and a
token without facility claims needs the headers on every request. The client's
`facility` covers that. If a token also carries a facility claim, the headers take
precedence, so avoid sending both for the same request.

### 8. Shared request controls and error shapes are defined once

Request controls (`accessToken`, `headers`, and `signal`), facility context, and
the header and query serializers live in [`shared/`](./shared/) so that every API
group uses the same definitions. The generic error bodies, the standard
`{ error, message }` shape and the detailed `{ code, details, error, message,
source }` shape, live in `src/schemas/claims-and-preAuths/shared/`.

Each API group keeps its own public names. Eligibility's
`EligibilityRequestOptions` and `FacilityScopedEligibilityRequestOptions` are
aliases of the shared types, and its generic error schema exports are aliases of
the shared error schemas.

## Where to read more

Read the detailed module documentation here:

- [Eligibility API README](./eligibility/README.md)
- [Billing API README](./billing/README.md)
- [General eClaims API README](./eclaims/README.md)
- [Interventions API README](./interventions/README.md)
- [Preauths API README](./preauths/README.md)
- [Emergency Claims API README](./eclaims-emergency/README.md)
- [ePrescriptions API README](./ePrescriptions/README.md)

That document contains endpoint-by-endpoint usage, request parameter tables,
response notes, error handling details, workflow guidance, and type-safety
notes.
