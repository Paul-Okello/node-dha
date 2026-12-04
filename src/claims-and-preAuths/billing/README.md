# Billing API

This folder contains the SDK module for the **Billing** group of the Afya Connect
eClaims and Preauth API. It exposes the thirteen documented billing operations
through `client.claimsAndPreAuths.billing`.

The module covers:

- selecting the effective POMSF cover for a visit;
- resolving bundle-aware POMSF tariffs and evaluating published POMSF rates;
- adding and removing claim attachments;
- adding and removing claim diagnoses;
- adding, editing, removing, and resubmitting claim line items; and
- previewing a claim as the provider and as the payer.

The module follows the same conventions as the
[Eligibility API](../eligibility/README.md). The
[Claims and Pre-Authorization README](../README.md) describes the shared design
decisions. This document covers what is specific to billing.

## Contents

- [Quick start](#quick-start)
- [Authentication and facility context](#authentication-and-facility-context)
- [Workflow](#workflow)
- [Operation reference](#operation-reference)
- [Error handling](#error-handling)
- [Type safety](#type-safety)
- [Enumerations](#enumerations)
- [Exported names](#exported-names)
- [Contract limitations and intentional choices](#contract-limitations-and-intentional-choices)

## Quick start

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115307-8", type: "fr-code" },
});

const token = await client.auth.authenticate();

const coverage = await client.claimsAndPreAuths.billing.setEffectiveCoverage({
	accessToken: token.access_token,
	consentToken: "MJD3MYN5R7",
	policyNumber: "POL-POMSF-0098231",
	principalCrId: "CR2594484249725-2",
});
```

The consent token, policy number, and CR number above are the reference's dummy
examples. Do not use sample identifiers in production.

## Authentication and facility context

Every billing operation requires a bearer token. The SDK does not store or
refresh tokens. Obtain one with `client.auth.authenticate()` and pass
`token.access_token` as `accessToken`.

`createDhaClient` requires a `facility`. The SDK sends it as `X-Facility-Id` and
`X-Facility-Id-Type` on every request. The reference requires `X-Facility-Id` with a
service-account token, so set the facility once on the client:

```ts
facility: {
	id: "FID-47-115307-8",
	type: "fr-code",
}
```

`type` is optional. The reference currently supports only `fr-code`, so the SDK
sends `fr-code` when `type` is omitted. All thirteen operations also accept
`facility` on the call, which overrides the client's facility for that call. Every
operation also accepts:

- `headers`, merged after the generated facility headers for advanced overrides; and
- `signal`, forwarded to the underlying `fetch` call.

## Workflow

The reference documents a sequence of operations. Following it avoids most
rejected claim operations.

1. **Authenticate.** Obtain a bearer token.
2. **Check eligibility.** Run `checkPatientShaEligibility` (see the
   [Eligibility README](../eligibility/README.md)) and determine which scheme and
   policy apply to the visit.
3. **Select coverage when needed.** If the patient has more than one POMSF cover,
   call `setEffectiveCoverage` after eligibility and before billing. Pass the
   `policy.number` of the chosen scheme.
4. **Keep the consent token.** The authorization or visit workflow issues the
   consent token. Every claim mutation and preview uses it.
5. **Prepare the claim.** Add diagnoses with `addClaimDiagnosis`, add billable
   lines with `addClaimLine`, and attach documents with `addClaimAttachment`. Use
   the same SHA intervention codes across line items, diagnoses, and attachments.
6. **Preview as the provider.** Call `previewProviderClaim`. Its `invoices` array
   carries the line identifiers needed for later edits and removals, so keep them.
7. **Correct the claim.** Remove items with `removeClaimDiagnosis`,
   `removeClaimAttachment`, and `removeClaimLine`. Use `editClaimLine` only while
   the claim is in `RESUBMISSION`, and only to reduce an amount. Use
   `resubmitClaimLine` for lines that were rejected or failed.
8. **Preview as the payer.** Only after the provider preview reports the claim as
   `SUBMITTED`, call `previewPayerClaim` with either the claim GUID or the provider
   claim number.

The POMSF tariff and rate lookups are separate from this sequence. The reference
does not place them in it, so call them whenever their inputs are known.

## Operation reference

| SDK method              | HTTP request                                | Purpose                                   | Success | Error shape | Error statuses             |
| ----------------------- | ------------------------------------------- | ----------------------------------------- | ------- | ----------- | -------------------------- |
| `setEffectiveCoverage`  | `POST /api/v1/authorizations/covers`        | Set the effective POMSF cover for a visit | `200`   | Standard    | `400`, `403`, `500`        |
| `resolvePomsfTariffs`   | `POST /api/v1/benefits/pmf-tariffs/resolve` | Resolve bundle-aware POMSF tariffs        | `200`   | Detailed    | `400`, `401`, `500`, `501` |
| `evaluatePomsfRates`    | `POST /api/v1/benefits/pomsf-rates`         | Evaluate published POMSF rates            | `200`   | Detailed    | `400`, `401`, `404`, `500` |
| `addClaimAttachment`    | `POST /api/v1/claims/attachments`           | Add a supporting document to a claim      | `200`   | Standard    | `400`, `403`, `500`        |
| `removeClaimAttachment` | `PATCH /api/v1/claims/attachments`          | Remove an attachment from a claim         | `200`   | Standard    | `400`, `403`, `500`        |
| `addClaimDiagnosis`     | `POST /api/v1/claims/diagnoses`             | Add an ICD-11 diagnosis to a claim        | `200`   | Standard    | `400`, `403`, `500`        |
| `removeClaimDiagnosis`  | `PATCH /api/v1/claims/diagnoses`            | Remove a diagnosis from a claim           | `200`   | Standard    | `400`, `403`, `500`        |
| `addClaimLine`          | `POST /api/v1/claims/lines`                 | Add a billable line item                  | `200`   | Standard    | `400`, `403`, `500`        |
| `editClaimLine`         | `PATCH /api/v1/claims/lines/edit`           | Edit a line item during resubmission      | `200`   | Standard    | `400`, `403`, `500`        |
| `removeClaimLine`       | `PATCH /api/v1/claims/lines`                | Remove a line item                        | `200`   | Standard    | `400`, `403`, `500`        |
| `resubmitClaimLine`     | `POST /api/v1/claims/lines/resubmit`        | Resubmit a rejected or failed line item   | `200`   | Standard    | `400`, `403`, `500`        |
| `previewProviderClaim`  | `POST /api/v1/claims/preview`               | Preview the claim as the provider         | `200`   | Standard    | `400`, `403`, `500`        |
| `previewPayerClaim`     | `GET /api/v1/claims/preview/payer`          | Preview the claim as the payer            | `200`   | Standard    | `400`, `403`, `500`        |

Paths are relative to the configured `baseUrl`, which points at the middleware
root. For example, `https://ilm-dev.dha.go.ke/uat-middleware` plus
`/api/v1/claims/lines` produces the complete request URL.

The sections below describe each operation. Wire names are shown in code format.
Every operation accepts the common options described above.

### setEffectiveCoverage

Sets the POMSF cover that a visit is billed against. Use it when a household has
more than one POMSF cover available to the patient. The endpoint applies only to
POMSF covers, not to general SHA or UHC covers.

| SDK input       | Wire name         | Required | Description                                                                                                            |
| --------------- | ----------------- | -------: | ---------------------------------------------------------------------------------------------------------------------- |
| `consentToken`  | `consent_token`   |      Yes | Consent token for the visit whose coverage is being set.                                                               |
| `policyNumber`  | `policy_number`   |      Yes | POMSF policy number. Read `policy.number` from the scheme in `schemes[]` whose `schemeName` is the POMSF cover to use. |
| `principalCrId` | `principal_cr_id` |      Yes | Client Registry number of the POMSF principal. This is the principal member, not necessarily the patient.              |

Success response fields are `consent_token`, `policy_number`, and
`principal_cr_id`. They echo the selection that was applied.

### resolvePomsfTariffs

Forwards the request to the terminology-service tariff resolver. When health care
worker details are supplied, the practitioner speciality is derived from the
health worker registry and normalised to `GP` or `SPECIALIST` before forwarding.

**Feature flag.** The resolver is enabled only when the deployment sets
`POMSF_RATES_SOURCE=terminology`. Otherwise the endpoint responds `501 Not
Implemented`. The SDK surfaces that as a `DhaApiError` whose `status` is `501`.

| SDK input           | Wire name             | Required | Description                                                                        |
| ------------------- | --------------------- | -------: | ---------------------------------------------------------------------------------- |
| `frCode`            | `fr_code`             |      Yes | Facility Registry code of the facility the tariffs are requested for.              |
| `interventionCodes` | `intervention_codes`  |      Yes | SHA intervention codes to resolve tariffs for. Accepts a readonly array.           |
| `asOf`              | `as_of`               |       No | Effective date used to resolve tariffs. The reference does not specify its format. |
| `hcwIdentifier`     | `hcw_identifier`      |       No | Identifier of the health care worker, matching the identifier type.                |
| `hcwIdentifierType` | `hcw_identifier_type` |       No | Type of the health care worker identifier. See [Enumerations](#enumerations).      |
| `hcwRegulator`      | `hcw_regulator`       |       No | Regulatory body that registered the health care worker.                            |
| `kephLevel`         | `keph_level`          |       No | KEPH level of the facility used to resolve tariffs.                                |
| `scheme`            | `scheme`              |       No | Benefit scheme the tariffs are resolved under.                                     |
| `speciality`        | `speciality`          |       No | Practitioner speciality the tariffs apply to: `GP` or `SPECIALIST`.                |

Success response fields are `bundles`, `date_uploaded`, `eligible_to_bill`,
`facility_level`, `facility_name`, `fr_code`, `has_negotiated_tariff`,
`interventions`, `is_contracted`, `speciality`, `unmatched_codes`, and
`without_negotiated_rate`. `bundles` and `interventions` are objects whose members
the reference does not expand, so they are typed as JSON objects.

### evaluatePomsfRates

Looks up the health care worker in the health worker registry to derive their
speciality. The published POMSF rates rule set is then evaluated against the
facility and interventions, and the parsed tariff entries are returned.

| SDK input           | Wire name             | Required | Description                                                                   |
| ------------------- | --------------------- | -------: | ----------------------------------------------------------------------------- |
| `frCode`            | `fr_code`             |      Yes | Facility Registry code of the facility the rates are requested for.           |
| `interventionCodes` | `intervention_codes`  |      Yes | SHA intervention codes to resolve rates for. Accepts a readonly array.        |
| `hcwIdentifier`     | `hcw_identifier`      |       No | Identifier of the health care worker, matching the identifier type.           |
| `hcwIdentifierType` | `hcw_identifier_type` |       No | Type of the health care worker identifier. See [Enumerations](#enumerations). |
| `hcwRegulator`      | `hcw_regulator`       |       No | Regulatory body that registered the health care worker.                       |

Success response fields are `fr_code`, `has_negotiated_rates`,
`intervention_codes`, `is_contracted`, `results`, and `speciality`. Each entry of
`results` is a JSON object, because the reference does not expand the item
schema.

### addClaimAttachment

Adds a supporting document to an existing virtual claim for one intervention. The
request is sent as `multipart/form-data`, because the document is carried as a
binary field. The runtime writes the multipart boundary, so the SDK does not set a
`Content-Type` header itself.

| SDK input          | Wire name           | Required | Description                                                                         |
| ------------------ | ------------------- | -------: | ----------------------------------------------------------------------------------- |
| `consentToken`     | `consent_token`     |      Yes | Authorization code from claim creation. Signifies an authorised claim.              |
| `fileBlob`         | `file_blob`         |      Yes | Binary content of the attachment, as a `Blob` or `File`.                            |
| `fileName`         | multipart filename  |       No | Filename sent with the file part. The SDK does not invent one when this is omitted. |
| `documentType`     | `document_type`     |      Yes | Type of supporting document. See [Enumerations](#enumerations) for the 31 values.   |
| `interventionCode` | `intervention_code` |      Yes | SHA intervention code the attachment is associated with.                            |

All four form fields are required in the SDK, even though the portal marks them as
not required. See [Contract limitations](#contract-limitations-and-intentional-choices).

Success response fields are `attachment`, `attachment_type`, `claim`, `data`,
`debug_data`, `description`, `id`, `intervention_code`, `last_retry`,
`retry_count`, and `title`. `last_retry` is a string whose format the reference
does not specify.

```ts
const file = new File(
	[await Bun.file("./discharge.pdf").arrayBuffer()],
	"discharge.pdf",
	{
		type: "application/pdf",
	},
);

const attachment = await client.claimsAndPreAuths.billing.addClaimAttachment({
	accessToken: token.access_token,
	consentToken: "MJD3MYN5R7",
	fileBlob: file,
	documentType: "DISCHARGE_SUMMARY",
	interventionCode: "SHA-19-404",
});
```

### removeClaimAttachment

Removes a previously uploaded attachment from an existing virtual claim.

| SDK input          | Wire name           | Required | Description                                        |
| ------------------ | ------------------- | -------: | -------------------------------------------------- |
| `attachmentId`     | `attachment_id`     |      Yes | Identifier of the attachment to remove.            |
| `consentToken`     | `consent_token`     |      Yes | Patient consent token authorising the change.      |
| `interventionCode` | `intervention_code` |      Yes | SHA intervention code the attachment is linked to. |

The success body is `{ data, message }`. `data` is an object that the reference
exposes with the example `{"status":"success"}` and does not expand.

### addClaimDiagnosis

Adds an ICD-11 diagnosis code to an existing virtual claim for a specific
intervention. This operation targets a claim only. Diagnoses on a preauthorization
are supplied when the preauthorization is created, at `POST /preauths`.

| SDK input          | Wire name                                                                                                | Required | Description                                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------------- | -------: | --------------------------------------------------------------------------------------------------------------- |
| `consentToken`     | `consent_token`                                                                                          |      Yes | Beneficiary consent token authorising the diagnosis to be added.                                                |
| `icdCode`          | `icd_code`                                                                                               |      Yes | ICD-11 diagnosis code being added to the claim.                                                                 |
| `interventionCode` | `intervention_code`                                                                                      |      Yes | SHA intervention (benefit package) code the diagnosis is associated with.                                       |
| `practitioner`     | `practitioner_identification_number`, `practitioner_identification_type`, `practitioner_regulation_body` |       No | Attending practitioner. When supplied, all three fields are required together. See [Type safety](#type-safety). |

Success response fields are `claim`, `claim_diagnosis_id`, `diagnosis`,
`diagnosis_code`, `diagnosis_name`, `edi_claim_diagnosis_guid`,
`edi_claim_diagnosis_replicated`, `intervention_code`, `is_flagged_diagnosis`,
`is_inpatient`, `original_visit_date`, `patient_number`, `recorded_on`,
`site_code`, `site_code_type`, and `visit_number`.

```ts
await client.claimsAndPreAuths.billing.addClaimDiagnosis({
	accessToken: token.access_token,
	consentToken: "MJD3MYN5R7",
	icdCode: "BA00",
	interventionCode: "SHA-19-404",
	practitioner: {
		identificationNumber: "A-12345",
		identificationType: "registration_number",
		regulationBody: "KMPDC",
	},
});
```

### removeClaimDiagnosis

Removes a diagnosis from an existing virtual claim.

| SDK input          | Wire name           | Required | Description                                       |
| ------------------ | ------------------- | -------: | ------------------------------------------------- |
| `consentToken`     | `consent_token`     |      Yes | Patient consent token authorising the change.     |
| `icdCode`          | `icd_code`          |      Yes | ICD-11 code of the diagnosis to remove.           |
| `interventionCode` | `intervention_code` |      Yes | SHA intervention code the diagnosis is linked to. |

The success body is `{ data, message }`.

### addClaimLine

Adds a billable line item to an existing virtual claim. `unitPrice` and `quantity`
are required by the portal and are sent as numeric strings. The response returns
them as numbers.

| SDK input           | Wire name            | Required | Description                                                                    |
| ------------------- | -------------------- | -------: | ------------------------------------------------------------------------------ |
| `consentToken`      | `consent_token`      |      Yes | Authorization code from claim creation. Signifies an authorised claim.         |
| `interventionCode`  | `intervention_code`  |      Yes | Intervention code for the service being billed.                                |
| `unitPrice`         | `unit_price`         |      Yes | Unit price of the service, as a numeric string.                                |
| `quantity`          | `quantity`           |      Yes | Quantity billed, as a numeric string.                                          |
| `serviceName`       | `service_name`       |       No | Human-readable name of the service being billed.                               |
| `serviceIdentifier` | `service_identifier` |       No | Facility's own identifier for the service.                                     |
| `practitioner`      | `practitioner_*`     |       No | Attending practitioner. When supplied, all three fields are required together. |

The portal describes two request shapes for this endpoint. This SDK implements the
single line-item JSON shape. The combined-billing shape, which carries diagnoses
and attachments in `multipart/form-data`, is not implemented because the portal
does not publish the fields of that variant. See
[Contract limitations](#contract-limitations-and-intentional-choices).

Success response is a claim line item with 36 optional properties: `attributes`,
`bill_from`, `bill_to`, `charge_date`, `discount`, `discount_reason`,
`doctor_code`, `doctor_name`, `id`, `intervention_code`, `invoice`, `is_active`,
`is_cancellation`, `is_return`, `item_code`, `item_name`, `line_copay`,
`line_net_amount`, `line_number`, `line_total_amount`, `linked_invoice_line`,
`map_request`, `map_request_description`, `mapped_slade_code`,
`nhif_rebate_amount`, `patient_discount_amount`, `patient_net_price`,
`pmf_line_status`, `quantity`, `scheme_code`, `scheme_name`,
`sponsor_net_price`, `uhc_exceeded`, `unit`, and `unit_price`.

### editClaimLine

Edits an existing line item in a virtual claim. The portal restricts this in two
ways:

- the claim must be in `RESUBMISSION`; and
- an edit may only adjust an amount downward.

| SDK input      | Wire name       | Required | Description                                                                             |
| -------------- | --------------- | -------: | --------------------------------------------------------------------------------------- |
| `consentToken` | `consent_token` |      Yes | Patient consent token authorising the claim line edit.                                  |
| `lineId`       | `line_id`       |      Yes | ID of the claim line item to edit, taken from the claim's `invoices.lines`.             |
| `quantity`     | `quantity`      |       No | Updated quantity as an **integer**. The add operation accepts a numeric string instead. |
| `unitPrice`    | `unit_price`    |       No | Updated unit price in KES, as a numeric string.                                         |

The success response uses the same 36-property claim line item shape as
`addClaimLine`.

### removeClaimLine

Removes a line item from an existing virtual claim. Obtain `lineGuid` from the
claim's `invoices.lines`, for example from `previewProviderClaim`.

| SDK input      | Wire name       | Required | Description                                   |
| -------------- | --------------- | -------: | --------------------------------------------- |
| `consentToken` | `consent_token` |      Yes | Patient consent token authorising the change. |
| `lineGuid`     | `line_guid`     |      Yes | GUID of the claim line item to remove.        |

The success body is `{ data, message }`.

### resubmitClaimLine

Resubmits a previously rejected or failed claim line so that it can be reprocessed.

| SDK input      | Wire name       | Required | Description                                               |
| -------------- | --------------- | -------: | --------------------------------------------------------- |
| `consentToken` | `consent_token` |      Yes | Consent token authorising resubmission of the claim line. |

Success response fields are `line_id`, `message`, `resubmitted_at`, and `status`.
The reference does not specify the date-time format of `resubmitted_at` or the
allowed values of `status`, so both are plain strings.

### previewProviderClaim

Previews the details of a virtual claim as the provider before submission, so that
the assembled claim can be reviewed.

| SDK input      | Wire name       | Required | Description                                                                           |
| -------------- | --------------- | -------: | ------------------------------------------------------------------------------------- |
| `consentToken` | `consent_token` |      Yes | Consent token from the authorization or visit step, identifying the claim to preview. |

The success response includes totals (`total_claim_amount`,
`total_claim_copay`, `total_claim_discount`, `total_claim_net_amount`, and
`total_claim_splits`), counts, status fields (`claim_auth_status` and
`workflow_state`), and member and patient details. The arrays `claim_attachments`,
`claim_diagnoses`, `claim_doctors`, `interventions`, and `invoices` are exposed
without item schemas, so each item is typed as a JSON object. The `invoices` items
carry the line GUIDs used by `removeClaimLine`.

The payer preview is only usable after this operation reports the claim as
`SUBMITTED`.

### previewPayerClaim

Previews how a claim appears to the payer once it has reached them. Identify the
claim by **exactly one** of the two identifiers below. The type rejects supplying
both, or neither.

| SDK input         | Wire name           | Required | Description                                                                       |
| ----------------- | ------------------- | -------: | --------------------------------------------------------------------------------- |
| `guid`            | `guid`              |   One of | Claim invoice GUID, in UUID-like form.                                            |
| `providerClaimNo` | `provider_claim_no` |   One of | Invoice number supplied when the claim was submitted, for example `IP/783/33956`. |

The claim must already have reached the payer. Check it with
`previewProviderClaim` first. The success response contains `pageSize` and
`results`. Each entry of `results` is a JSON object.

```ts
const payerView = await client.claimsAndPreAuths.billing.previewPayerClaim({
	accessToken: token.access_token,
	providerClaimNo: "IP/783/33956",
});
```

## Error handling

Billing responses use two deterministic error bodies. The Afya Connect reference
documents the body for each status of each operation, so the SDK never falls back
to an untyped shape.

| Shape    | Body properties                                                                                | Operations                                   | Statuses                                                                   |
| -------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------- | -------------------------------------------------------------------------- |
| Standard | `error?: string`, `message?: string`                                                           | Every operation except the two POMSF lookups | `400`, `403`, `500`                                                        |
| Detailed | `code?: number`, `details?: string[]`, `error?: string`, `message?: string`, `source?: string` | `resolvePomsfTariffs`, `evaluatePomsfRates`  | `resolve`: `400`, `401`, `500`, `501`; `rates`: `400`, `401`, `404`, `500` |

Every property is optional in both shapes because the portal marks them as not
required. `error` is the HTTP status text, such as `Bad Request`, and `message` is
the detailed explanation.

Each operation has its own named error contract, which you can import from
`billingSchemas`:

- `<operation>ErrorSchema`, a Zod schema that validates the documented body;
- `<operation>ErrorStatuses`, a readonly tuple of the documented statuses;
- `<operation>ErrorDescriptions`, a map from each documented status to the exact
  description the portal gives it; and
- `<Operation>ErrorResponse`, the inferred TypeScript type.

The description maps use the `satisfies` operator, so adding or removing a
documented status without updating its description is a compile-time error.

The exact descriptions for the two detailed endpoints are:

| Operation             | Status | Description           |
| --------------------- | -----: | --------------------- |
| `resolvePomsfTariffs` |  `400` | Bad Request           |
| `resolvePomsfTariffs` |  `401` | Unauthorized          |
| `resolvePomsfTariffs` |  `500` | Internal Server Error |
| `resolvePomsfTariffs` |  `501` | Not Implemented       |
| `evaluatePomsfRates`  |  `400` | Bad Request           |
| `evaluatePomsfRates`  |  `401` | Unauthorized          |
| `evaluatePomsfRates`  |  `404` | Not Found             |
| `evaluatePomsfRates`  |  `500` | Internal Server Error |

The standard operations use descriptions such as `Bad Request - Invalid request`,
`Forbidden - Tenant context required`, and `Internal Server Error - Service error
occurred`. Read the per-operation `ErrorDescriptions` map for the exact text of
each operation.

### Example

```ts
import {
	billingSchemas,
	DhaApiError,
	DhaNetworkError,
	DhaResponseValidationError,
} from "@crucibel/node-dha";

try {
	await client.claimsAndPreAuths.billing.resolvePomsfTariffs({
		accessToken: token.access_token,
		frCode: "FID-47-115307-8",
		interventionCodes: ["SHA-19-404"],
	});
} catch (error) {
	if (error instanceof DhaApiError) {
		if (error.status === 501) {
			console.error(
				billingSchemas.resolvePomsfTariffsErrorDescriptions[501],
				"- POMSF_RATES_SOURCE is not set to terminology",
			);
		}

		console.error("Upstream error", error.parsedError ?? error.responseBody);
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

`DhaApiError.responseBody` always preserves the original payload. When the body
matches the operation's documented error schema, `DhaApiError.parsedError` also
contains the typed body.

## Type safety

The module uses the type system to enforce the reference's constraints wherever the
reference is specific enough to do so.

- **Camel case in, exact wire names out.** Inputs use TypeScript names such as
  `consentToken` and `policyNumber`. Each operation serializes them to the exact
  documented names, such as `consent_token` and `policy_number`. Response
  properties keep the upstream casing.
- **Enumerations are literal unions.** `ClaimDocumentType`,
  `PractitionerIdentificationType`, `PractitionerRegulationBody`,
  `HealthWorkerIdentifierType`, and `PractitionerSpeciality` are unions of the
  documented values. A misspelled value does not compile. See
  [Enumerations](#enumerations).
- **Exactly one payer identifier.** `previewPayerClaim` accepts either `guid` or
  `providerClaimNo`, using a union in which the other property is `never`.
- **Practitioner details travel together.** The portal says the practitioner's
  identification number, identification type, and regulation body are intended to
  be supplied together. The `practitioner` object requires all three, so a partial
  attribution is a compile-time error. When `practitioner` is omitted, none of the
  three fields are sent.
- **Uploads use `Blob`.** `addClaimAttachment` takes a `Blob` or `File` and sends it
  as a `multipart/form-data` file part.
- **Opaque objects are JSON, not `unknown`.** The reference exposes some properties
  only as `object` or `object[]` and does not expand their members. The SDK types
  them as records of JSON values, so every member is valid JSON, while no member
  names are invented.
- **Documented error bodies are validated.** Each operation validates its error body
  against its own documented schema and exposes the typed result as
  `DhaApiError.parsedError`.
- **Response enumerations are enforced.** `speciality` in tariff and rate responses
  must be `GP` or `SPECIALIST`. A different value raises a
  `DhaResponseValidationError`, which includes the raw body.
- **Integer and string quantities are distinct.** `addClaimLine` takes `quantity` and
  `unitPrice` as numeric strings, as the portal does. `editClaimLine` takes
  `quantity` as an integer, because the portal does.

## Enumerations

All values below are the portal's full lists, taken from the machine-readable
reference rather than the collapsed markdown listing.

**`PractitionerIdentificationType`** (`practitionerIdentificationTypes`)

- `registration_number`
- `National ID`
- `Alien ID`
- `Refugee ID`

**`PractitionerRegulationBody`** (`practitionerRegulationBodies`)

- `KMPDC`
- `COC`
- `NCK`
- `PPB`

The portal's diagnosis request repeats these values several times in its enum
listing. The SDK records each value once.

**`HealthWorkerIdentifierType`** (`healthWorkerIdentifierTypes`)

- `registration_number`
- `National ID`
- `Alien ID`
- `Refugee ID`
- `hcw_puid`
- `hwc_puid`

The portal lists both `hcw_puid` and `hwc_puid`. Both are accepted exactly as
published. See [Contract limitations](#contract-limitations-and-intentional-choices).

**`PractitionerSpeciality`** (`practitionerSpecialities`)

- `GP`
- `SPECIALIST`

**`ClaimDocumentType`** (`claimDocumentTypes`), 31 values

- `BIO_DETAILS`
- `BIRTH_NOTIFICATION`
- `CARE_PLAN`
- `CASE_NOTE`
- `CASE_SUMMARY`
- `CERTIFIED_BURIAL_PERMIT`
- `CERTIFIED_COPY_OF_DECEASED_ID`
- `CLAIM_FORM`
- `COVER_LETTER_FROM_EMPLOYER`
- `CRITICAL_CARE_UNIT_CASE`
- `CT_SCAN`
- `DEATH_NOTICE`
- `DIALYSIS_CHART`
- `DISCHARGE_SUMMARY`
- `ENTRY_EXIT_VISA_STAMP`
- `FINAL_BILL`
- `IMAGING_ORDER`
- `IMAGING_REPORT`
- `INVOICE`
- `LAB_ORDER`
- `LAB_RESULTS`
- `MAGNETIC_RESONANCE_IMAGING`
- `MEDICAL_REPORT`
- `OTHER`
- `POST_SERVICE_IMAGING_REPORT`
- `PRE_SERVICE_IMAGING_REPORT`
- `PREAUTH_FORM`
- `PRESCRIPTION`
- `REQUEST_FORM_BY_RELEVANT_CONSULTANT`
- `RHESUS_FACTOR`
- `THEATRE_NOTES`

## Exported names

Import the client types and operations from the package root:

- `Billing`, the class exposed as `client.claimsAndPreAuths.billing`;
- the thirteen operation functions: `setEffectiveCoverage`,
  `resolvePomsfTariffs`, `evaluatePomsfRates`, `addClaimAttachment`,
  `removeClaimAttachment`, `addClaimDiagnosis`, `removeClaimDiagnosis`,
  `addClaimLine`, `editClaimLine`, `removeClaimLine`, `resubmitClaimLine`,
  `previewProviderClaim`, and `previewPayerClaim`;
- parameter types such as `AddClaimAttachmentParams` and
  `PreviewPayerClaimParams`;
- `PractitionerAttribution`, the type of the `practitioner` object; and
- `billingSchemas`, a namespace containing every runtime schema, enumeration,
  status tuple, description map, and inferred response or error type.

```ts
import {
	billingSchemas,
	type PractitionerAttribution,
} from "@crucibel/node-dha";

const practitioner: PractitionerAttribution = {
	identificationNumber: "A-12345",
	identificationType: "registration_number",
	regulationBody: "KMPDC",
};

const documentTypes = billingSchemas.claimDocumentTypes;
```

## Contract limitations and intentional choices

### 1. Combined billing on `POST /claims/lines` is not implemented

The portal describes a multipart variant of `POST /claims/lines` for combined
billing, which carries diagnoses and attachments with a line item. The portal's
field list covers only the JSON line-item shape, so the SDK implements that shape
only. Supporting the multipart variant would require fields that the reference does
not publish.

### 2. Attachment fields are required in the SDK

The portal marks `consent_token`, `file_blob`, `document_type`, and
`intervention_code` as not required for `POST /claims/attachments`. The SDK requires
all four, because an upload without a file or a document type is not meaningful.
If UAT shows the service accepts partial uploads, the input type can be relaxed
deliberately.

### 3. `hcw_puid` and `hwc_puid` are both accepted

The portal lists both spellings for the health care worker identifier type. The SDK
accepts both exactly as published, so the spelling difference cannot cause a
compile error in either direction. Confirm the correct value against UAT before
relying on either one.

### 4. Nested claim data is not typed beyond JSON objects

The reference exposes `invoices`, `claim_attachments`, `claim_diagnoses`,
`claim_doctors`, `interventions`, `bundles`, `results`, and `data` as objects or
arrays of objects without expanding them. The SDK types them as JSON objects. Two
consequences follow:

- `line_guid` values are read from `invoices.lines` at runtime, and the SDK cannot
  narrow their path; and
- `interventions`, `bundles`, and `results` entries are not field-checked.

Narrow these values in your own code, or wait for the portal to publish their
schemas.

### 5. `quantity` changes type between operations

The add operation documents `quantity` and `unit_price` as numeric strings. The edit
operation documents `quantity` as an integer and `unit_price` as a string. The
response returns both as numbers. The SDK mirrors each operation's documented
input type exactly.

### 6. Success properties are optional

The portal does not mark any success property as required. Every response property
is therefore optional in the schema and in the inferred type. Use optional chaining
when reading nested values.

### 7. Some values have unspecified formats

- `resubmitClaimLine` returns `resubmitted_at` and `status` as strings. The reference
  does not specify the date-time format or the allowed statuses.
- `addClaimAttachment` returns `last_retry` as a string without a specified format.
- `setEffectiveCoverage` and `resolvePomsfTariffs` take `as_of` as a string without a
  specified format.

### 8. Preview preconditions

`previewPayerClaim` is usable only after `previewProviderClaim` reports the claim as
`SUBMITTED`. The SDK does not check this. The payer endpoint returns an error if the
precondition is not met, and that error is surfaced as a `DhaApiError`.

### 9. The POMSF tariff resolver depends on a feature flag

`resolvePomsfTariffs` returns `501 Not Implemented` unless the deployment sets
`POMSF_RATES_SOURCE=terminology`. The SDK surfaces the status without special
handling. Check the flag, or fall back to `evaluatePomsfRates`, when the
deployment is not configured for it.

### 10. Published examples are placeholders

Values such as `MJD3MYN5R7`, `POL-POMSF-0098231`, `CR2594484249725-2`,
`IP/783/33956`, and `token missing required tenant_id claim` come from the portal's
documentation examples. They are not business-valid values or enumerations.
