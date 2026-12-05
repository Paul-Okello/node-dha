# node-dha

A type-safe Bun/TypeScript SDK for Afya Connect / DHA APIs.

## Install

```bash
npm install @crucibel/node-dha
```

## Work on the SDK

```bash
bun install
```

## Create a client

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115307-8", type: "fr-code" },
});

const token = await client.auth.authenticate();
```

`facility` is required. The SDK sends it as `X-Facility-Id` and `X-Facility-Id-Type`
on every request, including the token request. Claims and pre-authorization calls
use it by default. Pass `facility` on an individual call to use a different
facility for that call.

## Response handling

Every successful (2xx) response is returned to you, whatever DHA sends. The SDK
checks only the fields it knows about. Any field it does not know about is kept, so
a new field from DHA reaches your code straight away. Pass `onResponseIssue` to log
when a known field stops matching the SDK's schema:

```ts
const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115307-8", type: "fr-code" },
	onResponseIssue: (issue) => {
		console.warn("DHA response did not match the SDK schema", issue.validationError.issues);
	},
});
```

When a known field has an unexpected type, the whole body is returned exactly as DHA
sent it, so that response's TypeScript types may not hold at runtime, and
`onResponseIssue` is called. Numeric strings in fields typed as numbers, such as
tariffs, are converted to numbers when they parse. Non-2xx responses still throw
`DhaApiError`, and network failures throw `DhaNetworkError`.

## Claims and pre-authorization APIs

The eClaims and Preauth namespace is exposed as `client.claimsAndPreAuths`.
It contains two modules:

- **Eligibility** implements all seven documented eligibility operations: facility
  bed occupancy, patient SHA eligibility, parent benefits coverage, sub-benefits
  coverage, benefit interventions, utilization balances, and POMSF balances.
- **Billing** implements all thirteen documented billing operations: POMSF coverage
  selection, POMSF tariffs and rates, claim attachments, claim diagnoses, claim line
  items, and provider and payer claim previews.

```ts
const eligibility =
	await client.claimsAndPreAuths.eligibility.checkPatientShaEligibility({
		accessToken: token.access_token,
		identificationNumber: "CR2594484249725-2",
		identificationType: "ClientRegistry ID",
	});
```

Detailed documentation lives in:

- [Claims and Pre-Authorization README](src/claims-and-preAuths/README.md)
- [Eligibility API README](src/claims-and-preAuths/eligibility/README.md)
- [Billing API README](src/claims-and-preAuths/billing/README.md)

## Shared Health Record APIs

The Shared Health Record (SHR) is exposed as `client.shr`. It has two groups that
match the SHR reference:

- **Consent** (`client.shr.consent`) implements all seven consent operations: request,
  verify, status, resend OTP, refresh a visit's token, close a visit, and list open
  visits.
- **Records** (`client.shr.records`) implements all six records operations: submit a
  FHIR bundle, fetch patient records, query observations and referrals, and look up
  security labels.

```ts
const consent = await client.shr.consent.requestConsent({
	accessToken: token.access_token,
	crId: "CR08244412xxx-5",
	facilityId: "FID-47-115477-9",
	visitType: "OP",
	practitionerId: "PUID-0000443-3",
	requestedBy: "Dr. Job",
});
```

Detailed documentation lives in
[Shared Health Record README](src/shr/README.md).

## Registries

`client.registries` looks up patients, health workers, and facilities in the HIE
registries. Lookups return an outcome for expected results, so you can show a
not-found state or offer the emergency path when a registry is unavailable. See
[Registries README](src/registries/README.md).

```ts
const outcome = await client.registries.clientRegistry.findPatient({
	accessToken: token.access_token,
	identificationNumber: "1000001722",
	identificationType: "National ID",
});
```

## Verification

```bash
bun run typecheck
bun test
bun run check
bun run format
```

This project uses [Bun](https://bun.com), TypeScript strict mode, Zod response
validation, and Biome formatting/linting.

## License

MIT. See [LICENSE](LICENSE).
