# SHA-Live Patient Registration, Consent & Eligibility Implementation Guide

This guide describes how to implement an end-to-end **SHA-live patient
registration, privacy-masked search, consent-gated unmasking, biometric
capture, outage fallback, reconciliation/merge, eligibility & POMSF balance
display, and biometric-failure whitelisting** workflow on top of
`@crucibel/node-dha`.

---

## Contents

1. [Architecture & State Machine](#1-architecture--state-machine)
2. [Client Setup & Token Handling](#2-client-setup--token-handling)
3. [All-ID-Type Registry Search & Match Selection](#3-all-id-type-registry-search--match-selection)
4. [Masked Results & Consent-Gated Unmasking](#4-masked-results--consent-gated-unmasking)
5. [Visible Biometric Consent Capture (Adults & Minors)](#5-visible-biometric-consent-capture-adults--minors)
6. [Graceful Outage/Timeout Handling & Emergency Manual Registration](#6-graceful-outagetimeout-handling--emergency-manual-registration)
7. [Registry-Backed Duplicate Detection & Later Merge/Reconciliation](#7-registry-backed-duplicate-detection--later-mergereconciliation)
8. [Detailed SHA Eligibility (PHC / SHIF / POMSF) & Policy Metadata](#8-detailed-sha-eligibility-phc--shif--pomsf--policy-metadata)
9. [POMSF Benefit Balances & Utilization](#9-pomsf-benefit-balances--utilization)
10. [Biometric Failure → OTP Whitelisting → Visit Continuation](#10-biometric-failure--otp-whitelisting--visit-continuation)
11. [Checklist for Demo & Certification](#11-checklist-for-demo--certification)

---

## 1. Architecture & State Machine

Model registration as an explicit state machine rather than a flat form that
auto-opens with unmasked data:

```text
idle
  │
  ▼  (staff enters ID number + selects ID type)
searching_registry
  ├── unavailable (timeout | network | server_error) ──► emergency_manual_registration
  ├── not_found ───────────────────────────────────────► manual_or_retry
  └── found (CR record + dependants + local matches) ──► match_selection_masked
                                                              │
                                                              ▼  (staff selects a masked match)
                                                      consent_capture
                                                        ├── biometrics (adult eKYC iframe / minor match)
                                                        ├── biometric_failed ──► otp_whitelist_flow ──► otp_fallback
                                                        └── otp (when allowed / whitelisted)
                                                              │
                                                              ▼  (consent verified)
                                                      unmasked_prefill + eligibility_and_balances
                                                              │
                                                              ▼  (duplicate check + confirm)
                                                      registered (CR-linked)
```

Keep **all raw registry payloads on the server** (e.g. Convex action/table or
backend session) until the `consent_capture` step succeeds. Only send masked
projections to the browser during `match_selection_masked`.

---

## 2. Client Setup & Token Handling

Configure `createDhaClient` once on the server with your facility's FR code and
`onResponseIssue` logger:

```ts
import { createDhaClient } from "@crucibel/node-dha";

export function createServerDhaClient() {
	return createDhaClient({
		baseUrl: process.env.DHA_BASE_URL!,
		clientId: process.env.DHA_CLIENT_ID!,
		clientSecret: process.env.DHA_CLIENT_SECRET!,
		facility: {
			id: process.env.DHA_FACILITY_FR_CODE!,
			type: "fr-code",
		},
		onResponseIssue: (issue) => {
			console.warn("DHA schema mismatch", issue.validationError.issues);
		},
	});
}
```

Obtain a fresh bearer token (or cache it in your server runtime until close to
`expires_in`):

```ts
const token = await client.auth.authenticate();
const accessToken = token.access_token;
```

---

## 3. All-ID-Type Registry Search & Match Selection

### 3.1 Supporting all ID types

Expose an explicit ID-type selector in the search UI backed by
`clientRegistryIdentificationTypes`:

```ts
import { clientRegistryIdentificationTypes } from "@crucibel/node-dha";

// ["National ID", "ClientRegistry ID", "Birth Notification",
//  "Birth Certificate", "Alien ID", "Refugee ID", "Mandate Number"]
const outcome = await client.registries.clientRegistry.findPatient({
	accessToken,
	identificationNumber: input.idNumber.trim(),
	identificationType: input.idType,
	timeoutMs: 10_000,
});
```

### 3.2 Building a unified selectable match list

`GET /api/v1/patients` returns one exact-ID `ClientRegistryPatient` along with
`dependants` and `unconfirmed_dependants`. Build a match list that combines:

1. the primary `outcome.value` record (if `outcome.status === "found"`);
2. any `dependants` / `unconfirmed_dependants` attached to that guardian; and
3. any local HMIS records matching the same identifier or CR ID (flagged as
   `alreadyRegisteredLocally: true` for duplicate detection).

Require staff to explicitly pick a match from the list before opening the
consent step.

---

## 4. Masked Results & Consent-Gated Unmasking

Never return unmasked `ClientRegistryPatient` fields to the browser during
search/selection:

1. Server searches Client Registry and stores the raw payload in a short-lived
   server-side lookup session (keyed by `lookupSessionId`).
2. Server returns **masked candidates** to the UI:
   - Name: `J*** D**`
   - ID number / CR ID: `****725-2`
   - Phone: `+2547****00`
   - Year of birth or age band + gender
   - Source badge (`Client Registry`, `Dependant`, `Local Duplicate`)
3. Staff selects a candidate and completes **Consent Capture** (Section 5).
4. Only after consent is verified does the server return the unmasked identity
   fields to prefill the registration form (with verified CR fields rendered
   read-only and bound to the CR ID).

---

## 5. Visible Biometric Consent Capture (Adults & Minors)

### 5.1 Callback prerequisite (one-time facility setup)

Asynchronous biometric flows deliver verdicts to your registered HIE callback
endpoint. Register your tenant, endpoint, and operation once using
`client.consent.statusCallbacks`:

```ts
const tenant = await client.consent.statusCallbacks.createTenant({
	accessToken,
	name: "Nova HMIS",
	tenantCode: "nova-hmis",
	type: "organization",
});

const endpoint = await client.consent.statusCallbacks.registerCallbackEndpoint({
	accessToken,
	tenantId: tenant.tenant_id!,
	name: "Authorization callbacks",
	entityType: "authorization",
	environment: "sandbox", // or "production"
	baseUrl: "https://your-hmis.example.org/webhooks/dha",
	authType: "none",
});

await client.consent.statusCallbacks.registerCallbackOperation({
	accessToken,
	endpointId: endpoint.endpoint_id!,
	name: "status-changed",
	action: "status_changed",
	method: "POST",
	path: "/authorization-status",
});
```

### 5.2 Adult biometrics (eKYC / iframe / fingerprint)

Initiate biometric authorization with `createAuthorization({ mode: "biometrics", ... })`:

```ts
const auth = await client.consent.authorizations.createAuthorization({
	accessToken,
	mode: "biometrics",
	patientId: selectedCrId,
	serviceType: "OUTPATIENT",
	interventions: selectedInterventionCodes,
	agentId: workstation.agentId,
	authorizingDeviceOs: workstation.os,
	ekycProviderId: workstation.ekycProviderId,
	workstationId: workstation.id,
	deviceId: workstation.deviceId,
	extra: workstation.additionalFields,
});
```

- **Visible capture UI**: if `auth.shaVerificationRequest?.requestUrl` is
  returned, render it in a visible modal/iframe (or popup window) so staff and
  patient can complete face/fingerprint capture directly in the registration
  flow.
- **Confirming completion**: wait for your callback webhook or call
  `client.consent.authorizations.getAuthorizations({ accessToken, token: auth.token! })`.
- **Stuck `PENDING` recovery**: if the biometric capture timer expires, call
  `rejectAuthorization` before retrying (DHA blocks new authorizations while
  one is stuck in `PENDING`):

```ts
await client.consent.authorizations.rejectAuthorization({
	accessToken,
	consentToken: auth.token!,
});
```

### 5.3 Minor biometrics (enrollment + matching)

Always use the **child's own dependant CR ID** (including suffix):

1. Check enrollment status:
   ```ts
   const enrollment =
   	await client.consent.minorBiometricsEnrollment.getEnrollmentStatus({
   		accessToken,
   		beneficiaryCode: childCrId,
   	});
   ```
2. If `(enrollment.verified ?? []).length === 0`, enroll and verify a finger
   position (`1`–`10`), awaiting the callback for each `job_id`:
   ```ts
   await client.consent.minorBiometricsEnrollment.enrollFingerprint({
   	accessToken,
   	agentId,
   	beneficiaryCode: childCrId,
   	deviceId,
   	position: 3,
   	workstationId,
   });
   // After enrollment callback confirms capture, verify the same finger:
   await client.consent.minorBiometricsEnrollment.verifyFingerprint({
   	accessToken,
   	agentId,
   	beneficiaryCode: childCrId,
   	deviceId,
   	position: 3,
   	workstationId,
   });
   ```
3. Dispatch a fingerprint match and wait for the callback verdict (use
   `getMatch` only for missed-callback reconciliation, never in a tight loop):
   ```ts
   const match = await client.consent.minorBiometrics.requestMatch({
   	accessToken,
   	agentId,
   	deviceId,
   	healthId: childCrId,
   	workstationId,
   	position: 0,
   });
   ```
4. Once `status === "matched"`, mint the authorization:
   ```ts
   const minorAuth = await client.consent.authorizations.createAuthorization({
   	accessToken,
   	mode: "minors-biometrics",
   	patientId: childCrId,
   	serviceType: "OUTPATIENT",
   	interventions: selectedInterventionCodes,
   	matchId: match.match_id!,
   	isBiometricsDischargeAuthorization: false,
   	isEmergency: false,
   });
   ```

---

## 6. Graceful Outage/Timeout Handling & Emergency Manual Registration

`client.registries.clientRegistry.findPatient` never crashes on registry
timeouts or 5xx outages — it returns a discriminated `RegistryOutcome`:

```ts
switch (outcome.status) {
	case "found":
		// Proceed to masked match selection
		break;
	case "not_found":
		// Show "No patient found in Client Registry" with retry / check ID type
		break;
	case "identifier_mismatch":
		// Record returned by DHA did not echo the searched identifier; do not trust
		break;
	case "invalid_request":
		// Surface validation error (outcome.message, outcome.traceId)
		break;
	case "unavailable":
		// outcome.reason is "timeout" | "network" | "server_error"
		// Distinguish timeout vs outage in UI, offer Retry AND
		// an explicit, audited "Emergency Manual Registration" button.
		break;
}
```

When staff chooses **Emergency Manual Registration**:

- Tag the local patient record with `registrationMode: "emergency_manual"`,
  `pendingRegistryReconciliation: true`, the failure `reason`
  (`timeout` / `network` / `server_error`), `traceId`, timestamp, and acting
  staff user ID.
- Surface a visible "Pending CR Reconciliation" badge on the patient profile so
  staff can reconcile later when the registry is back.

---

## 7. Registry-Backed Duplicate Detection & Later Merge/Reconciliation

### 7.1 Duplicate detection before saving

When `outcome.status === "found"`, collect all identifiers from the registry
record:

```ts
const candidateIds = [
	outcome.value.id,
	outcome.value.identification_number,
	...(outcome.value.other_identifications ?? []).map(
		(item) => item.identification_number,
	),
].filter((value): value is string => Boolean(value));
```

Check your local database for any existing patient matching any of
`candidateIds` (both in the UI warning AND enforced server-side inside your
`registerPatient` mutation). If a local record exists:

- Show a **Potential Duplicate Detected** prompt with side-by-side comparison.
- Offer **Open Existing Patient** or **Link / Merge with Registry Record**
  instead of silently creating a duplicate.

### 7.2 Later reconciliation & merge workflow

For patients registered via `emergency_manual`:

1. Staff opens the patient's **Reconcile with Client Registry** action.
2. Backend calls `client.registries.clientRegistry.findPatient(...)`.
3. UI displays a side-by-side diff of local fields vs verified CR fields.
4. On explicit confirmation, backend updates the patient with `crId`
   (`outcome.value.id`), marks `pendingRegistryReconciliation: false`, and
   writes an immutable merge audit entry (who merged, when, previous values,
   new CR ID).

---

## 8. Detailed SHA Eligibility (PHC / SHIF / POMSF) & Policy Metadata

Call `checkPatientShaEligibility` using `ClientRegistry ID` as soon as the CR
ID is known:

```ts
const eligibility =
	await client.claimsAndPreAuths.eligibility.checkPatientShaEligibility({
		accessToken,
		identificationNumber: crId,
		identificationType: "ClientRegistry ID",
	});
```

### Critical checks & fields to preserve

1. **Deceased guard**: if `eligibility.isAlive === false`, block registration /
   claim transactions immediately and show a clear alert.
2. **Biometric enforcement & OTP whitelist flags**:
   - `eligibility.facilityBiometricsEnforced`
   - `eligibility.whitelistedForOTP`
3. **Per-scheme breakdown (PHC, SHIF, POMSF, etc.)**: preserve every field on
   each entry in `eligibility.schemes ?? []` instead of collapsing them into a
   single status string:
   - `scheme.schemeId`, `scheme.schemeName`, `scheme.memberType`
   - `scheme.coverage?.status`, `scheme.coverage?.startDate`,
     `scheme.coverage?.endDate`, `scheme.coverage?.reason`,
     `scheme.coverage?.message`, `scheme.coverage?.possibleSolution`
   - `scheme.policy?.number`, `scheme.policy?.startDate`,
     `scheme.policy?.endDate`
   - `scheme.principalContributor` (`crNumber`, `name`, `relationship`,
     `employmentType`, `employerDetails`)

---

## 9. POMSF Benefit Balances & Utilization

Detect POMSF using a prefix check (schemes may be suffixed like `POMSF-047` or
`POMSF-SHA`):

```ts
const pomsfScheme = eligibility.schemes?.find((scheme) =>
	scheme.schemeName?.startsWith("POMSF"),
);

if (pomsfScheme) {
	const pomsfBalances =
		await client.claimsAndPreAuths.eligibility.getPatientPomsfBalances({
			accessToken,
			patientId: crId,
			principalMemberNumber: pomsfScheme.principalContributor?.crNumber,
		});

	// Render memberPolicies[].policy, benefit[], subBenefit[], and balance[]
	// (guard against null entries inside subBenefit.balance)
}
```

For general benefit hierarchy & intervention utilization before billing:

1. `getPatientBenefitsCoverage` (parent benefits)
2. `getPatientSubBenefitsCoverage` (sub-benefits)
3. `getPatientBenefitInterventions` (tariffs, preauth flags, document rules)
4. `getPatientUtilizationBalances` (individual + household remaining limits)

---

## 10. Biometric Failure → OTP Whitelisting → Visit Continuation

When biometric capture fails repeatedly (or SHA indicates no usable
fingerprints):

1. **Track failed attempts** (`biometricAttempts`) in the registration/visit
   state and show a visible failure state with an **OTP Whitelist Request**
   action.
2. **Submit whitelist request** (`multipart/form-data`) capturing `reasonType`,
   `reason`, `biometricAttempts`, and supporting document attachment:
   ```ts
   const whitelist = await client.consent.otpWhitelist.createOtpWhitelist({
   	accessToken,
   	beneficiaryCrId: crId,
   	reasonType: "BIOMETRIC_FAILURE", // or OTHER, OLD, AMPUTEE, EXPIRED, MEDICAL_CONDITION
   	reason: staffEnteredReason,
   	biometricAttempts: failedAttemptCount,
   	facilityFrCode,
   	attachments: supportFile
   		? [
   				{
   					documentTitle: "Biometric failure support document",
   					documentType: "SUPPORT_DOCUMENT",
   					fileBlob: supportFile,
   					fileName: supportFile.name,
   				},
   			]
   		: undefined,
   });
   ```
3. **Display status & authorizing reviewer**: query `getOtpWhitelists` and show
   `status`, `reviewedByUser`, and `reviewerResponseNotes` in the UI:
   ```ts
   const statusList = await client.consent.otpWhitelist.getOtpWhitelists({
   	accessToken,
   	beneficiaryCrId: crId,
   	guid: whitelist.guid ?? undefined,
   	facilityFrCode,
   });
   ```
4. **Continue via OTP** once whitelisted (or when `whitelistedForOTP` /
   `BIOMETRICS_NOT_FOUND_OTP_ALLOWED` applies):
   - Fetch confirmed contacts:
     `client.consent.getOtpContact.getPatientContacts({ accessToken, patientId: crId })`
   - Send visit OTP:
     `client.consent.sendOtp.sendVisitOtp({ accessToken, patientId: crId, interventionCodes, contactId })`
   - Authorize & start visit:
     `client.consent.authorizations.createAuthorization({ accessToken, patientId: crId, serviceType, otp, interventions })`
     and/or
     `client.claimsAndPreAuths.eclaims.createVirtualClaim({ accessToken, patientId: crId, serviceType, otp, interventionCodes, practitioner })`.

---

## 11. Checklist for Demo & Certification

- [ ] Search accepts all documented ID types (`National ID`, `ClientRegistry ID`, `Birth Notification`, `Birth Certificate`, `Alien ID`, `Refugee ID`, `Mandate Number`)
- [ ] Search returns a selectable list with masked identifying details
- [ ] Full CR details are only unmasked and prefilled after consent succeeds
- [ ] Biometric capture is visible in the UI (adult `shaVerificationRequest.requestUrl` iframe/window + minor enrollment/match)
- [ ] Stuck `PENDING` biometric captures can be recovered via `rejectAuthorization`
- [ ] Registry timeout vs outage is handled gracefully with an audited Emergency Manual Registration path
- [ ] Local emergency patients can be reconciled and merged with Client Registry later with a diff & audit trail
- [ ] Registry-backed duplicate detection warns and enforces server-side duplicate prevention
- [ ] Eligibility UI shows PHC / SHIF / POMSF breakdown, policy numbers, validity dates, and deceased/biometrics flags
- [ ] POMSF members display policy, benefit, and sub-benefit balances via `getPatientPomsfBalances`
- [ ] Biometric failure flows cleanly into `createOtpWhitelist` → `getOtpWhitelists` (showing `status` & `reviewedByUser`) → OTP visit continuation
