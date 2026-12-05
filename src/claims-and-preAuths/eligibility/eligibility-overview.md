import { Mermaid } from "zudoku/mermaid";

# Eligibility Process

## Eligibility Process

### Understanding the Eligibility Process

#### 1. Introduction

The Eligibility Process is a multi-step journey aimed at determining exactly which healthcare services and interventions a patient is eligible for. This comprehensive guide offers a high-level overview of how these specific healthcare services, benefits, and treatments to which a patient is entitled are determined.

The Eligibility Process is a series of interconnected steps designed to ensure that the right patient receives the right care, at the right facility, and that this care is properly covered according to the rules set by the Social Health Authority (SHA). It's about moving from simply identifying a patient to confirming their precise healthcare entitlements.

##### 1.1. Why This Full Process Matters

An accurate Eligibility Process is key to efficient, fair, and compliant healthcare delivery. It is crucial because it:

- **Ensures Fair Access:** Guarantees that patients receive services aligned with their entitlements and contributions.
- **Prevents Financial Surprises:** Provides clarity to patients and providers upfront, avoiding unexpected costs and disputes at the health care facility.
- **Protects the various Health Funds:** Safeguards the financial sustainability of the Social Health Authority and its constituent funds by ensuring proper claims and preventing unauthorised services.
- **Promotes Compliance:** Adheres strictly to national healthcare regulations and policies.
- **Streamlines Care Delivery:** Equips healthcare providers with immediate, accurate information, enabling quicker and more informed treatment decisions.
- **Maintains Data Integrity:** Creates a reliable, single source of truth for patient eligibility, reducing errors and duplication.

---

### 2. The Eligibility Journey: Step-by-Step Process

The complete Eligibility Process is a multi-step journey, with a number of workflows, each building up to the next. The eligibility check comes **first** - if the patient is not eligible, you stop early and avoid the downstream benefit, intervention, and balance lookups. Here are the key workflows in order:

#### 2.1. Step 1: Patient Search

This is the foundational first step. It's all about accurately identifying the patient. Our system looks up a patientʼs details from a central database for patient identities using unique identifiers (like National Identity Number) to retrieve the patient's verified information.

This is important as, without having accurate data on the patient, all subsequent checks are impossible or unreliable. It ensures we're building the entire eligibility determination on the correct individual's foundation.

#### 2.2. Step 2: Eligibility Check

Once the patient is identified, this workflow immediately confirms whether the patient is currently covered by SHA. It returns the patient's coverage status, their covered schemes, and key flags (such as whether the patient is alive, whether OTP consent is permitted, and whether the facility must enforce biometrics).

This step comes first because it is the decision gate for everything that follows. **If the patient is not eligible, stop here** - there is no need to query benefits, interventions, or balances. See the [Eligibility Check Workflow](/docs/claims/process/eligibility/eligibilityCheck) for full details.

#### 2.3. Step 3: Benefits and Sub-Benefits Coverage

For an eligible patient, this workflow determines the healthcare packages the patient is entitled to at the facility. Coverage is structured as a hierarchy: a **benefit** (parent) breaks down into **sub-benefits**, which in turn contain **interventions**. It cross-references the patient's details with the facility context supplied through the request headers or JWT.

This step is important as it establishes the scope of services the patient can access. See [Benefits Coverage](/docs/claims/process/eligibility/benefitsCoverage) and [Sub-Benefits Coverage](/docs/claims/process/eligibility/subBenefitsCoverage).

#### 2.4. Step 4: Intervention Coverage

Building on the sub-benefits, this workflow refines the eligibility further to pinpoint the exact healthcare interventions (specific medical procedures) a patient is eligible to receive. It applies the Social Health Authority's (SHA) detailed rules, considering the patient's eligibility and the specific facility's licensed capabilities and contractual agreements with SHA for those interventions.

This is important as it is the level of detail needed for actual clinical decisions and accurate billing. It informs what specific treatments a patient can receive at a facility. It prevents unauthorised procedures and ensures accurate tariff enforcement. See [Intervention Coverage](/docs/claims/process/eligibility/interventionsCoverage).

#### 2.5. Step 5: Utilization and Balances (as needed)

Where you need to know how much of a benefit has already been consumed or what balance remains, two further lookups are available:

- **[Patient Utilization](/docs/claims/process/eligibility/patientUtilization):** shows the utilised-versus-remaining limits for a specific intervention.
- **[POMSF Balance](/docs/claims/process/eligibility/pomsfBalance):** shows remaining balances for members of the POMSF (Public Officers Medical Scheme Fund).

<Mermaid
chart={`flowchart TD
  A[Search / identify patient] --> B[Check eligibility<br/>identification_number + identification_type]
  B --> C{Eligible?}
  C -- No --> D[Stop: patient not eligible]
  C -- Yes --> E[View benefits and sub-benefits]
  E --> F[View interventions coverage]
  F --> G[Check utilization / POMSF balance as needed]`}
/>

#### 2.6. The Chain in Practice: What to Carry From Each Response

Each step hands a value to the next. These are the actual parameters, in order:

**1. Confirm the patient is covered.**

```
GET /patients/eligibility
```

Returns coverage status and the schemes the patient holds. If the patient is not eligible, stop here.

**2. List the benefit packages.**

```
GET /patients/benefits?patient_id={crId}
```

Read `parentBenefitCode` off each result, e.g. `SHA-19`. Nothing outside this list is billable. See
[Benefits Coverage](/docs/claims/process/eligibility/benefitsCoverage).

**3. Drill into one benefit.**

```
GET /patients/sub-benefits?patient_id={crId}&parent_benefit_code=SHA-19
```

Filter the results by `accessPoint` against the visit type you are in, then read `code` off the
sub-benefit the clinical user selected, e.g. `SHA-19-SC-13`. See
[Sub-Benefits Coverage](/docs/claims/process/eligibility/subBenefitsCoverage).

**4. Find the intervention.**

```
GET /patients/benefits/interventions?patient_id={crId}&sub_benefit_code=SHA-19-SC-13
```

This is the atomic unit of what gets claimed, and the record you branch on. See
[Intervention Coverage](/docs/claims/process/eligibility/interventionsCoverage).

**5. Start the visit, create the claim or create the preauthorization,** carrying the intervention `code`
forward into every downstream call.

##### Five decisions you read off the intervention

The intervention record is not just a code and a price. Every field on it drives downstream behaviour:

- **Which flow to run** - `paymentMechanism`. Capitation and per diem are distinct flows, not just
  different amounts. See [Scenario 6](/docs/scenarios/scenario-6-uhc-op-capitation) and
  [Scenario 1](/docs/scenarios/scenario-1-shif-ip-per-diem).
- **Whether a preauthorization is needed** - `needsPreauth`, and `needsManualPreauthApproval` for whether
  it is elective. See [Preauths Process Overview](/docs/claims/process/preauths/preauthsProcessOverview).
- **Which preauthorization form to render** - the five `requiresXPreauth` flags, each with its own extra
  clinical fields.
- **Which tariff applies** - the KEPH-level ladder for your facility, or the overall tariff, or the POMSF
  endpoints. See [PMF Tariffs](/docs/claims/guides/pmf-tariffs).
- **Which attachments to collect** - `applicableDocumentTypes` and `requiredPreauthDocumentTypes`. See
  [Adding Attachments](/docs/claims/guides/adding-attachments).

Read these off the response rather than hard-coding behaviour per intervention code. They change without
notice and they differ between schemes.

---

### 3. How Workflows Connect

While each workflow has a specific job, they are deeply interconnected. Data flows seamlessly from one step to the next, with crucial cross-workflow validations ensuring integrity:

- **Single Source of Truth:** Core patient data is always sourced from a central database via Patient Search, ensuring a consistent patient data across all subsequent checks. Similarly, facility data is validated against a central Facility Registry database.
- **Cascading Dependencies:** Each subsequent workflow depends on the successful completion and accurate output of the preceding steps. For example, if a patient cannot be found, no further eligibility checks can proceed.
- **Consistent Identifiers:** The patient and facility identifiers must be consistently passed and remain valid across all relevant workflows to ensure that all checks are performed for the correct individual and facility visited.
- **Dynamic Rule Application:** Information gathered from earlier workflows, like patient details, facility details, and coverage status, dynamically informs the SHA rules applied in later stages to determine precise eligibility.

---

### 4. Key Success Factors for Overall Eligibility Integration

For your integration with the entire Eligibility Process to be successful and efficient:

- **Accurate Patient Identification:** Ensure accurate patient details are obtained from a successful Patient Search. This is the foundation of the entire process.
- **Validate Facility Data:** Consistently provide correct and verified facility identifiers, as facility capabilities and contracts are central to benefits and interventions.
- **Understand Interdependencies:** Recognise that errors or missing data in an earlier workflow will inevitably cascade and cause failures or incorrect outcomes in later steps.
- **Understand SHA Rules:** Having a minimal understanding of how patient status, facility type, and coverage status influence eligibility will help you interpret results and troubleshoot effectively.
- **Design for All Outcomes:** Be prepared to handle all possible responses from our workflows (e.g., "Patient Not Found," "Not Eligible," "No Benefits Found," "Input Error") and design your system to clearly communicate these to end-users.

---

## 5. Related Resources

See how the eligibility process fits into end-to-end integration flows:

- [Scenario 1: SHIF IP Per Diem](/docs/scenarios/scenario-1-shif-ip-per-diem)
- [Scenario 2: SHIF IP FFS Normal Preauth](/docs/scenarios/scenario-2-shif-ip-ffs-normal-preauth)
- [Scenario 3: SHIF IP FFS Elective Preauth](/docs/scenarios/scenario-3-shif-ip-ffs-elective-preauth)
- [Scenario 4: SHIF OP FFS Elective Preauth](/docs/scenarios/scenario-4-shif-op-ffs-elective-preauth)
- [Scenario 5: SHIF OP FFS Normal Preauth](/docs/scenarios/scenario-5-shif-op-ffs-normal-preauth)
- [Scenario 6: UHC OP Capitation](/docs/scenarios/scenario-6-uhc-op-capitation)
- [HIE Registries API Reference](/registries)

import { Callout } from "zudoku/ui/Callout";
import { Mermaid } from "zudoku/mermaid";

# Eligibility Process Guide: Benefits Coverage Workflow

## Eligibility Process Guide: Benefits Coverage Workflow

### 1. Overview: Understanding Patient Entitlements

This guide outlines the Benefits Coverage workflow (`GET /patients/benefits`), an essential part of the Eligibility Process. Once a patient has been accurately identified and confirmed eligible, this stage retrieves the top-level **benefits** (parent packages) the patient is entitled to at the facility. This determination is based on the patient's biodata, their SHA coverage, whether they are a civil servant, and the facility context. All of this information is cross-checked against the rules established by the Social Health Authority (SHA).

#### 1.1. The Benefit Hierarchy

SHA coverage is structured as a three-level hierarchy. This workflow returns the **parent** level; you drill down from there:

<Mermaid
chart={`flowchart TD
  A[Benefit - parent] --> B[Sub-benefit]
  B --> C[Intervention]`}
/>

- **Benefit (parent):** The highest-level package, e.g., inpatient or outpatient. Returned by this endpoint, `GET /patients/benefits`.
- **Sub-benefit:** A breakdown of a benefit by common characteristics, e.g., emergency services. See [Sub-Benefits Coverage](/docs/claims/process/eligibility/subBenefitsCoverage) (`GET /patients/sub-benefits`).
- **Intervention:** The specific covered healthcare service, each with its own limits and tariffs. See [Intervention Coverage](/docs/claims/process/eligibility/interventionsCoverage).

#### 1.2. What This Workflow Does

The Benefits Coverage workflow dynamically cross-checks information on the patient and facility against the eligibility rules and then retrieves the parent benefits a patient is eligible for. It does this by taking several key pieces of information:

- **Patient Details:** Crucial information like their age, gender, and especially their coverage status with SHA.
- **Facility Context:** Information about the healthcare facility where the service is to be provided, such as its ownership (e.g., public, private), its KEPH level, licensure, and SHA contract status.

The system applies a set of rules from the SHA benefit matrix - essentially a rulebook that dictates which packages are covered under various patient and facility conditions.

<Callout type="info" title="Where facility context comes from">
  You do not pass the facility as an ordinary request field. The facility context is taken from the `X-Facility-Id` and `X-Facility-Id-Type` request headers (or from the JWT when it carries facility claims). See [Facility Identification](/docs/authentication/process/facility-identification) for how to supply facility context.
</Callout>

#### 1.3. Why This Workflow Is Critical

- **Risk of Uncovered Services:** Prevents patients from incurring unexpected costs.
- **Financial Loss for Providers:** Avoids services for which facilities won't be reimbursed.
- **Regulatory Non-Compliance:** Ensures adherence to SHA policies.
- **Improved Patient Experience:** Patients know what they are entitled to upfront.

---

### 2. Benefit Matrix Overview

SHA coverage is organised into **funds** (PHC, SHIF, ECCIF), **schemes** (UHC, POMSF), and **payment mechanisms** (capitation, per diem, fee for service, fixed fee for service, case-based). The full overview - including the benefit packages, their `SHA-NN` / `PMF-NN` codes, and the code-combination rules - lives in the [Benefit Matrix](/docs/claims/guides/benefit-matrix) guide, which is the single source for this reference.

---

### 3. Workflow Details: Benefits Coverage

#### 3.1. Workflow Description

1. **Input Reception:** Takes the Client Registry ID (CR ID) of the patient. Facility context is read from the `X-Facility-Id` / `X-Facility-Id-Type` headers (or the JWT).
2. **Internal Data Retrieval:** Fetches full patient profile and facility details.
3. **Rule Application:** Applies the SHA benefit matrix:
   - Patient vs benefit categories.
   - Facility vs licensed services.
4. **Benefit Determination:** System compiles the eligible parent benefits.
5. **Outcome Delivery:** Returns the list of benefits, each of which can be expanded into sub-benefits and interventions.

#### 3.2. Key Validations

- **CR ID is Mandatory:** Identifies the patient and their eligibility.
- **Facility Context Must Be Present and Recognised:** Supplied via the `X-Facility-Id` / `X-Facility-Id-Type` headers or the JWT; the facility identifier type must be a known value (e.g., `fr-code`, `registration-number`).
- **Valid Age and Gender:** Needed for SHA age- and gender-based rules.
- **CR Only Source for Patient Data:** Ensures single source of truth.
- **Facility Must Meet SHA Criteria:** Includes KEPH level, ownership, contract status.

#### 3.3. Workflow Data Dictionary

| Field Name                     | Description                                                                           | Data Type | Required | Purpose                                    |
| ------------------------------ | ------------------------------------------------------------------------------------- | --------- | -------- | ------------------------------------------ |
| Beneficiary Client Registry ID | Unique patient identifier from Patient Search                                         | String    | Yes      | Used to retrieve profile and apply rules   |
| `X-Facility-Id` (header)       | Unique ID for the health facility, supplied as a request header (or via the JWT)      | String    | Yes      | Required to determine eligible benefits    |
| `X-Facility-Id-Type` (header)  | e.g., `fr-code`, `registration-number`, supplied as a request header (or via the JWT) | String    | Yes      | Helps the system interpret the facility ID |

#### 3.4. Expected Outcomes

- **Successful Retrieval of Benefits:** Patient is eligible, list of parent benefits returned.
- **No Benefits Found:** Valid patient/facility but no matched benefits.
- **Input Error:** Invalid or missing data prevented execution.

---

### 4. Reading the Response

#### 4.1. Sample Response

Each result is a parent benefit package the patient is entitled to at this facility. A typical response
carries around a dozen of them:

```json
{
	"count": 11,
	"next": null,
	"previous": null,
	"pageSize": 10000,
	"currentPage": 1,
	"totalPages": 1,
	"startIndex": 1,
	"endIndex": 11,
	"results": [
		{
			"parentBenefit": "Ambulance & Emergency services",
			"parentBenefitCode": "SHA-01"
		},
		{
			"parentBenefit": "Critical Care Services",
			"parentBenefitCode": "SHA-03"
		},
		{ "parentBenefit": "Inpatient Services", "parentBenefitCode": "SHA-07" },
		{ "parentBenefit": "Surgical Services", "parentBenefitCode": "SHA-19" }
	]
}
```

#### 4.2. Response Fields

| Field               | What it means                                                                        |
| :------------------ | :----------------------------------------------------------------------------------- |
| `parentBenefit`     | The human-readable name of the benefit package. Safe to display to end users.        |
| `parentBenefitCode` | The SHA benefit code, e.g. `SHA-19`. This is the value you carry into the next call. |

The response is wrapped in the standard pagination envelope used across the API: `count`, `pageSize`,
`currentPage`, `totalPages`, `startIndex`, `endIndex`, `next` and `previous`. This endpoint returns a
small list, so a single page is normal.

#### 4.3. What to Do With It

<Callout type="info" title="This list is the boundary of what is billable">
  Nothing outside the benefits returned here is billable for this patient at this facility. Treat the
  response as the authoritative universe for the rest of the visit rather than filtering a local copy of
  the benefit matrix.
</Callout>

`parentBenefitCode` is the key that unlocks the next level. Pass it as the `parent_benefit_code` query
parameter on [Sub-Benefits Coverage](/docs/claims/process/eligibility/subBenefitsCoverage):

```
GET /patients/sub-benefits?patient_id={crId}&parent_benefit_code=SHA-19
```

That call returns the sub-packages under the benefit, and each of those in turn leads to the billable
interventions. The full walk is set out in
[Eligibility Process](/docs/claims/process/eligibility/eligibilityProcessOverview).

---

### 5. Critical Success Factors for Benefits Coverage Integration

- **Supply Facility Context Correctly:** Ensure the `X-Facility-Id` / `X-Facility-Id-Type` headers (or JWT facility claims) are present and accurate on every request. See [Facility Identification](/docs/authentication/process/facility-identification).
- **Keep the CR ID Current:** Use the latest beneficiary CR ID from Patient Search.
- **Drill Down as Needed:** Use the returned benefits to query [Sub-Benefits Coverage](/docs/claims/process/eligibility/subBenefitsCoverage) and then [Intervention Coverage](/docs/claims/process/eligibility/interventionsCoverage).
- **Handle "No Benefits Found" Gracefully:** Design for fallback messaging or user alerts.

---

## 6. Related Resources

- [Benefit Matrix](/docs/claims/guides/benefit-matrix)
- [Special Benefit Rules](/docs/claims/guides/benefit-rules)
- [Sub-Benefits Coverage](/docs/claims/process/eligibility/subBenefitsCoverage)
- [Intervention Coverage](/docs/claims/process/eligibility/interventionsCoverage)
- [Eligibility Check Workflow](/docs/claims/process/eligibility/eligibilityCheck)
- [Facility Identification](/docs/authentication/process/facility-identification)

import { Callout } from "zudoku/ui/Callout";

# Eligibility Process Guide: Sub-Benefits Coverage Workflow

## Eligibility Process Guide: Sub-Benefits Coverage Workflow

### 1. Overview: Understanding Patient Entitlements

This guide outlines the Sub-Benefits Coverage workflow (`GET /patients/sub-benefits`), an essential part of the Eligibility Process. Once a patient has been accurately identified and confirmed eligible, this stage determines the specific sub-benefits (healthcare service categories) they are entitled to receive. This determination is based on the patient's biodata, their SHA coverage, whether they are a civil servant, and the facility context. All of this information is cross-checked against the rules established by the Social Health Authority (SHA).

Sub-benefits sit in the middle of the coverage hierarchy: a **benefit** (parent) breaks down into **sub-benefits**, and each sub-benefit contains **interventions**. To see the parent level, refer to [Benefits Coverage](/docs/claims/process/eligibility/benefitsCoverage); to drill down into the specific procedures, refer to [Intervention Coverage](/docs/claims/process/eligibility/interventionsCoverage).

#### 1.1. What This Workflow Does

The Sub-Benefits Coverage workflow dynamically cross-checks information on the patient and facility against the eligibility rules and then retrieves the specific sub-benefits a patient is eligible for. It does this by taking several key pieces of information:

- **Patient Details:** Crucial information like their age, gender, and especially their coverage status with SHA.
- **Facility Context:** Information about the healthcare facility where the service is to be provided, such as its ownership (e.g., public, private), its KEPH level, licensure, and SHA contract status.

The system applies a set of rules from the SHA benefit matrix - essentially a rulebook that dictates which services are covered under various patient and facility conditions.

<Callout type="info" title="Where facility context comes from">
  You do not pass the facility as an ordinary request field. The facility context is taken from the `X-Facility-Id` and `X-Facility-Id-Type` request headers (or from the JWT when it carries facility claims). There is no `service_type` parameter on the sub-benefit query. See [Facility Identification](/docs/authentication/process/facility-identification) for how to supply facility context.
</Callout>

#### 1.2. Why This Workflow Is Critical

- **Risk of Uncovered Services:** Prevents patients from incurring unexpected costs.
- **Financial Loss for Providers:** Avoids services for which facilities won't be reimbursed.
- **Regulatory Non-Compliance:** Ensures adherence to SHA policies.
- **Improved Patient Experience:** Patients know what they are entitled to upfront.

---

### 2. Benefit Matrix Overview

#### 2.1. Overall Benefit Structure

The coverage hierarchy runs from broad to specific:

- **Benefits (parent):** Highest level, e.g., inpatient/outpatient.
- **Sub-benefits:** Breakdown by common characteristics, e.g., emergency services.
- **Interventions:** Specific healthcare services, each with limits and tariffs.

#### 2.2. Funds

- **Primary Healthcare Fund (PHC):** Covers outpatient services at lower-level facilities, funded by government and grants.
- **Social Health Insurance Fund (SHIF):** For contributing members, available at hospital level 3 and above.
- **Emergency Chronic Critical Illness Fund (ECCIF):** For emergency, critical, chronic, and palliative care.

#### 2.3. Schemes

- **UHC (Universal Healthcare Coverage):** For all citizens using PHC and SHIF.
- **POMSF (Public Officers Medical Scheme Fund):** For civil servants, extended coverage.

#### 2.4. Payment Mechanisms

- **Capitation:** For PHC, based on patient numbers at facilities.
- **Per Diem:** Daily payments, e.g., ICU care.
- **Fee for Service:** SHA pays full fee if tariff is met.
- **Fixed Fee for Service:** SHA pays fixed fee; patient covers the rest.
- **Case-Based:** Depends on treatment scenario; e.g., cesarean after failed normal delivery.

> ECCIF and SHIF use all payment mechanisms _except_ capitation.

---

### 3. Workflow Details: Sub-Benefits Coverage

#### 3.1. Workflow Description

1. **Input Reception:** Takes the Client Registry ID (CR ID) of the patient. Facility context is read from the `X-Facility-Id` / `X-Facility-Id-Type` headers (or the JWT).
2. **Internal Data Retrieval:** Fetches full patient profile and facility details.
3. **Rule Application:** Applies the SHA benefit matrix:
   - Patient vs benefit categories.
   - Facility vs licensed services.
4. **Sub-Benefit Determination:** System compiles eligible sub-benefits.
5. **Outcome Delivery:** Returns the list.

#### 3.2. Key Validations

- **CR ID is Mandatory:** Identifies the patient and their eligibility.
- **Facility Context Must Be Present and Recognised:** Supplied via the `X-Facility-Id` / `X-Facility-Id-Type` headers or the JWT; the facility identifier type must be a known value (e.g., `fr-code`, `registration-number`).
- **Valid Age and Gender:** Needed for SHA age- and gender-based rules.
- **CR Only Source for Patient Data:** Ensures single source of truth.
- **Facility Must Meet SHA Criteria:** Includes KEPH level, ownership, contract status.

#### 3.3. Workflow Data Dictionary

| Field Name                     | Description                                                                           | Data Type | Required | Purpose                                     |
| ------------------------------ | ------------------------------------------------------------------------------------- | --------- | -------- | ------------------------------------------- |
| Beneficiary Client Registry ID | Unique patient identifier from Patient Search                                         | String    | Yes      | Used to retrieve profile and apply rules    |
| `X-Facility-Id` (header)       | Unique ID for the health facility, supplied as a request header (or via the JWT)      | String    | Yes      | Required to determine eligible services     |
| `X-Facility-Id-Type` (header)  | e.g., `fr-code`, `registration-number`, supplied as a request header (or via the JWT) | String    | Yes      | Helps the system interpret the facility ID  |
| Sub-Benefit Code               | Optional code for a specific sub-benefit                                              | String    | No       | If specified, limits the search to one item |

#### 3.4. Expected Outcomes

- **Successful Retrieval of Sub-Benefits:** Patient is eligible, list of sub-benefits returned.
- **No Sub-Benefits Found:** Valid patient/facility but no matched sub-benefits.
- **Input Error:** Invalid or missing data prevented execution.

---

### 4. Reading the Response

#### 4.1. Sample Response

Filtered to one parent benefit with `parent_benefit_code=SHA-19`. Three of the twelve sub-benefits under
Surgical Services are shown:

```json
{
	"count": 12,
	"pageSize": 10000,
	"currentPage": 1,
	"totalPages": 1,
	"startIndex": 1,
	"endIndex": 12,
	"results": [
		{
			"id": 37,
			"code": "SHA-19-SC-04",
			"name": "Cardiology",
			"accessPoint": "IP",
			"fund": "",
			"parentBenefit": "Surgical Services",
			"parentBenefitCode": "SHA-19"
		},
		{
			"id": 41,
			"code": "SHA-19-SC-05",
			"name": "Cardiothoracic and Vascular Surgery",
			"accessPoint": "IP",
			"fund": "",
			"parentBenefit": "Surgical Services",
			"parentBenefitCode": "SHA-19"
		},
		{
			"id": 47,
			"code": "SHA-19-SC-13",
			"name": "Orthopaedic",
			"accessPoint": "IP",
			"fund": "",
			"parentBenefit": "Surgical Services",
			"parentBenefitCode": "SHA-19"
		}
	]
}
```

#### 4.2. Response Fields

| Field                                | What it means                                                                                                                                                          |
| :----------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `code`                               | The sub-benefit code, e.g. `SHA-19-SC-13`. This is the value you carry into the intervention call.                                                                     |
| `name`                               | Human-readable sub-benefit name. Safe to display to end users.                                                                                                         |
| `accessPoint`                        | Whether the sub-benefit is offered on an inpatient visit, an outpatient visit, or both. See below.                                                                     |
| `parentBenefit`, `parentBenefitCode` | Echo which parent this sub-benefit sits under. Useful when you did not pre-filter the list.                                                                            |
| `id`                                 | The internal numeric identifier. Do not use it as a business key - `code` is the stable identifier across environments.                                                |
| `fund`                               | The fund the sub-benefit is drawn from. It can come back empty, as it does throughout the sample above; when it is empty, read the fund from the intervention instead. |
| `status`, `active`                   | Whether the sub-benefit is currently in force.                                                                                                                         |

Some sub-benefits also return `allowedInterventions`, `standaloneInterventions`, `interventionCombination`
and `packageCombination`. These describe which interventions may be claimed together, or must be claimed
alone, within the sub-benefit. The rules that govern them are documented in
[SHA Combination Rules](/docs/claims/guides/sha-combination-rules).

#### 4.3. `accessPoint` Decides Whether a Sub-Benefit Applies at All

This is the field that gates the sub-benefit against the visit you are actually in:

| Value       | Meaning                                                                    |
| :---------- | :------------------------------------------------------------------------- |
| `IP`        | Inpatient only. Cannot be billed on an outpatient visit.                   |
| `OP`        | Outpatient only. Cannot be billed on an inpatient visit.                   |
| `OP and IP` | Offered on either visit type.                                              |
| `MR`        | A fourth value the API can return. It is neither inpatient nor outpatient. |

<Callout type="caution" title="Filter on access point before you show the list">
  An OP-only sub-benefit cannot be billed on an inpatient visit, and an IP-only sub-benefit cannot be
  billed on an outpatient one. Filter the returned list against the current visit type before presenting
  it to a clinical user, or they will select a sub-benefit whose interventions cannot be claimed.

Compare the value case-insensitively rather than matching an exact string, and treat any value you do
not recognise as not selectable in the current visit context rather than defaulting it to `OP` or `IP`.
</Callout>

#### 4.4. What to Do With It

Take the `code` of the sub-benefit the clinical user selected and pass it as `sub_benefit_code` to
[Intervention Coverage](/docs/claims/process/eligibility/interventionsCoverage):

```
GET /patients/benefits/interventions?patient_id={crId}&sub_benefit_code=SHA-19-SC-13
```

That call returns the billable interventions, which is where the tariff, preauthorization and attachment
requirements live. The full walk is set out in
[Eligibility Process](/docs/claims/process/eligibility/eligibilityProcessOverview).

---

### 5. Critical Success Factors for Sub-Benefits Coverage Integration

- **Supply Facility Context Correctly:** Ensure the `X-Facility-Id` / `X-Facility-Id-Type` headers (or JWT facility claims) are present and accurate on every request. See [Facility Identification](/docs/authentication/process/facility-identification).
- **Keep the CR ID Current:** Use the latest beneficiary CR ID from Patient Search.
- **Understand SHA Rules:** Know how demographics and facility affect results.
- **Handle "No Sub-Benefits Found" Gracefully:** Design for fallback messaging or user alerts.

---

## 6. Related Resources

- [Benefits Coverage](/docs/claims/process/eligibility/benefitsCoverage)
- [Special Benefit Rules](/docs/claims/guides/benefit-rules)
- [Intervention Coverage](/docs/claims/process/eligibility/interventionsCoverage)
- [Eligibility Check Workflow](/docs/claims/process/eligibility/eligibilityCheck)
- [Facility Identification](/docs/authentication/process/facility-identification)

import { Callout } from "zudoku/ui/Callout";
import { Mermaid } from "zudoku/mermaid";

# Eligibility Process Guide: Intervention Coverage Workflow

## 1. Overview: Determining Specific Services

This guide focuses on the Intervention Coverage workflow, an important stage within the broader Eligibility Process. Building upon the patient identification and general sub-benefits determination, this workflow's primary role is to pinpoint the exact, granular healthcare interventions (e.g., specific medical procedures, medications, or diagnostic tests) a patient is eligible to receive at a particular health facility.

### 1.1. What This Workflow Does

The Intervention Coverage workflow retrieves a list of precise healthcare interventions available to a patient. It achieves this by combining:

- **Verified Patient Details**: The patient's comprehensive profile from the Client Registry, linked via their CR ID.
- **Specific Facility Details**: In-depth information about the health facility where the intervention would occur.
- **Benefits coverage**: A list of sub-benefits that the specific patient is eligible for.

Our system then applies the rules established by the Social Health Authority (SHA). These rules determine which interventions are covered based on the patient's eligibility (from previous workflows) and the facility's licensed capacity and contractual agreements with SHA.

### 1.2. Why This Workflow Is Critical

This workflow is paramount for precise and compliant healthcare delivery, preventing misinterpretations of general benefits. Its importance lies in:

- **Preventing Unauthorised Services**: Ensures that patients only receive interventions that are specifically covered and permissible for a given facility, avoiding non-compliance and potential fraud.
- **Accurate Costing and Claims**: Provides the exact codes for covered interventions, which are vital for accurate billing, claims submission, and financial reconciliation.
- **Accurate tariff allocation**: Given that tariffs are tied to the interventions, providing the right interventions ensures that the correct tariffs for the interventions are used.
- **Optimising Patient Journey**: Allows healthcare providers to immediately know what specific treatments they can offer, streamlining the patient's pathway and reducing administrative delays.
- **Resource Allocation**: Helps facilities manage their services efficiently by knowing what interventions are eligible for coverage through SHA.

In essence, this workflow moves from general "sub-benefits" to specific "interventions," acting as the final gate to confirm what can truly be performed and covered by SHA.

## 2. Workflow Details: Intervention Coverage

### 2.1. Workflow Description

<Mermaid
chart={`flowchart TD
  A[Select a sub-benefit] --> B[List interventions under it]
  B --> C[Check intervention coverage and preauth requirement]`}
/>

When a request for intervention coverage is received, our system executes an internal sequence:

1. **Input Reception**: The system receives the patient's unique Client Registry ID and the specific identification details for the health facility. It may also receive a broad service_type (e.g., "INPATIENT") or an optional sub_benefit_code if a more detailed check is needed.

2. **Dependent Data Retrieval**: Our system first ensures that comprehensive patient details are available (using the Client Registry ID) and then retrieves the complete profile of the specified facility (including its KEPH level, ownership, and contracted status). This relies on successful outcomes from previous workflows like Patient Search and facility data validation.

3. **Rule Application (SHA Intervention Matrix)**: The system performs a multi-layered evaluation:

- It considers the patient's overall eligibility and specific sub-benefits determined in previous steps.
- It cross-references this with the facility's capabilities and its contractual agreements with SHA for specific interventions.
- It applies the Social Health Authority's detailed rules for benefits coverage, which might vary based on patient demographics, facility details and the services requested.

4. **Intervention Determination**: Based on the application of these rules, and the selected sub-benefit from the previous workflow, the system compiles a list of individual, covered interventions (e.g., "Appendectomy," "Malaria Test," "Specific Drug Prescription Code") that the patient is eligible for at that exact facility.

5. **Outcome Delivery**: The determined list of eligible interventions is prepared for use by the integrating system.

### 2.2. Key Validations: Our System's Essential Checks

These are the critical validations our internal system performs to ensure an accurate and successful intervention coverage determination. Understanding why these are in place helps you provide the correct information from your end.

**Valid Facility Information (ID and Type) Must Be Provided:**

- The system requires both a correct facility_id (the unique identifier for the health facility) and its facility_id_type (e.g., fr-code, registration-number).
- This is important as interventions are highly dependent on the facility's capabilities and authorisations. Our system needs precise facility identification to apply the correct rules about what specific procedures, tests, or treatments it is licensed and contracted to provide under SHA. Inaccurate facility data will lead to incorrect intervention lists.

**Beneficiary Client Registry ID (CR ID) Is Mandatory:**

- The patient's beneficiary_cr_id, obtained from the Patient Search workflow, must be provided.
- This ID is important as it is the primary link to the patient's full medical and eligibility profile. Without it, the system cannot access the patient's entitlements and apply the granular rules for specific interventions.

**Facility ID Type Must Be a Valid Option:**

- The facility_id_type must be one of the supported types recognised by our Facility Registry (e.g., fr-code, registration-number, fid).
- This is essential as it ensures the system correctly interprets and queries the Facility Registry for essential details needed to determine facility-specific intervention eligibility.

**Patient Must Have a Valid Age and Gender:**

- The patient's details retrieved via their CR ID must include a specified and valid age and gender.
- This is important as many interventions have age- or gender-specific eligibility criteria defined by SHA. For example, certain screenings are only for specific age groups. Missing or invalid demographic data will prevent accurate rule application for interventions.

**Patient Records Fetched from CR only (not locally):**

- The patient's data should only be from the Client Registry (CR) and not from any local database.
- This is important as it ensures that the Client Registry remains the ultimate "single source of truth" for patient biodata. It guarantees that our system always uses the most accurate and up-to-date patient information for benefit determination.

**Facility Must Meet SHA Criteria (KEPH, Ownership, Contracted):**

- The retrieved facility details must explicitly define its Kenya Essential Package for Health (KEPH) level, clearly indicate its ownership (e.g., government, private, faith-based), and confirm that it is formally contracted by SHA to offer services. These are essential in validating that the facility is allowed to offer services and be paid by SHA.
- These three attributes are absolutely important for applying SHA's rules. The KEPH level defines the scope of services a facility is equipped for, ownership can influence certain benefits, and being "contracted" confirms its legal standing to provide SHA-covered services. Without these, the system cannot accurately determine what interventions are valid at that specific location.

### 2.3. Workflow Data Dictionary

This helps show you the information we work with, whether it is required or not and in what format the system expects it in.

| Field Name                     | Description                                                                                                                                                 | Data Type | Required | Purpose                                                                                                                                                                                                                                                                            |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Beneficiary Client Registry ID | The patient's unique identifier was obtained from a successful Patient Search.                                                                              | String    | Yes      | This is the patient's identity key. It ensures we are determining interventions for the correct individual and can access their full eligibility profile established in prior steps.                                                                                               |
| Facility Identifier            | The unique identification number for the health facility where services are being considered.                                                               | String    | Yes      | This identifies the specific facility for the intervention. The facility's capabilities and SHA contracts are directly linked to this ID, fundamentally impacting which interventions are deemed eligible at that site.                                                            |
| Facility Identifier Type       | The category or type of the Facility Identifier (e.g., fr-code, registration-number).                                                                       | String    | Yes      | This tells our system how to interpret the Facility Identifier, allowing it to correctly query our Facility Registry and retrieve essential details needed for granular intervention determination.                                                                                |
| Service Type                   | The broad classification of the healthcare service being considered (e.g., INPATIENT, OUTPATIENT).                                                          | String    | Yes      | This provides a broad context for the intervention check. While interventions are specific, their eligibility can still be influenced by whether they occur during an inpatient stay, an outpatient visit, or an emergency, guiding the application of certain SHA rules.          |
| Sub-Benefit Code               | (Optional) A specific code for a sub-benefit (e.g., "Dental Care"). If provided, the system will narrow its intervention search to within this sub-benefit. | String    | No       | This field allows for a more focused query. If you know the general sub-benefit category of the intervention you're looking for, providing this code can help the system return a more relevant and streamlined list of specific interventions, making the output more manageable. |

### 2.4. What each returned intervention tells you

This is the endpoint that carries the per-intervention flags the rest of the claim flow branches on. Read
them off the intervention rather than hard-coding behaviour per code, because they change without notice and
they differ between schemes.

**Field names arrive camelCase on this response.** Some claims payloads carry the snake_case equivalents, so
read whichever form the endpoint you actually called returned rather than assuming one convention across the
API.

#### A single intervention, in full

Filtered to one intervention with `code=SHA-19-152`. Fields not shown here are covered in the tables that
follow:

```json
{
	"count": 1,
	"pageSize": 10000,
	"currentPage": 1,
	"totalPages": 1,
	"results": [
		{
			"id": 144,
			"accessPoint": "IP",
			"name": "Nerve release and decompression",
			"code": "SHA-19-152",
			"paymentMechanism": "FEE FOR SERVICE",
			"needsPreauth": true,
			"needsManualPreauthApproval": false,
			"needsDoctorAuthorization": true,
			"overallTariff": "44800",
			"kephLevelTarriff": "0",
			"fund": "ALL",
			"fallBackOverallTariff": "0",
			"numberOfDoctorsRequired": 0,
			"level2Tariff": "0",
			"level3Tariff": "0",
			"level4Tariff": "0",
			"level5Tariff": "0",
			"level6Tariff": "0",
			"requiresSurgicalPreauth": true,
			"requiresRenalPreauth": false,
			"requiresOncologyPreauth": false,
			"requiresRadiologyPreauth": false,
			"requiresOpticalPreauth": false,
			"applicableSchemes": ["PMF", "UHC"],
			"applicableDocumentTypes": [
				"CLAIM_FORM",
				"DISCHARGE_SUMMARY",
				"FINAL_BILL",
				"THEATRE_NOTES",
				"MEDICAL_REPORT"
			],
			"requiredPreauthDocumentTypes": [
				"IMAGING_RESULT",
				"LAB_RESULTS",
				"MEDICAL_REPORT",
				"PREAUTH_FORM"
			],
			"requiredClaimDocuments": [
				{ "key": "CLAIM_FORM", "label": "Claim Form", "anyOf": ["CLAIM_FORM"] },
				{
					"key": "THEATRE_NOTES",
					"label": "Theatre Notes",
					"anyOf": ["THEATRE_NOTES"]
				}
			]
		}
	]
}
```

<Callout type="caution" title="Amounts are illustrative and must be read live">
  The figures above are what this one intervention returned at the time of writing. Tariffs change, and
  they differ by scheme and by facility. Always read the amount from the response at the point of billing.
  Never cache it, and never hard-code it against an intervention code.
</Callout>

Read the identity fields first: `code` is the value carried into every downstream call - Create Virtual
Claim, Add Diagnosis, Add Line and Create Preauth all take it - while `name` is what you display and
`accessPoint` says whether the intervention is billable in the current visit context.

#### Amounts

| Field                    | What it means                                                                                                                                                                 |
| :----------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| KEPH-level tariff fields | The amount payable at each facility level, `level2Tariff` through `level6Tariff`. Use the one matching the treating facility's KEPH level.                                    |
| Overall tariff           | Some interventions carry a single amount for every level instead of a per-level ladder. Read whichever the intervention returns - do not assume the ladder is always present. |
| Fallback tariffs         | `fallBackOverallTariff` and `fallBackLevel2Tariff` through `fallBackLevel6Tariff` take over after `numberOfDaysToFallback` days, where the intervention defines one.          |
| `paymentMechanism`       | Case-based, per diem, fee for service, fixed fee for service or capitation. It decides whether the amount is per episode or per day.                                          |

**Choosing the amount.** Check the level tariff for your facility's KEPH level first. If it is zero or does
not apply, fall back to the overall tariff. Two cases sit outside this rule entirely:

- **POMSF covers** resolve through the POMSF endpoints instead - see
  [PMF Tariffs](/docs/claims/guides/pmf-tariffs), which is also what accounts for a rate negotiated for your
  specific facility.
- **Capitation services** have no per-line tariff at all. Billing is capitated, so there is no amount to
  read off the intervention.

<Callout type="info" title="The field name is misspelled in the API">
  The single-level tariff field comes back as `kephLevelTarriff`, with the doubled `r`. It is spelled that
  way in the response, so your integration has to match it exactly. Reading `kephLevelTariff` returns
  nothing and silently bills zero.
</Callout>

#### `paymentMechanism` decides which flow to run

Two values change the shape of the whole visit, not just the amount:

| Value             | What it means for the flow                                                                                                                                                                                                                                                        |
| :---------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CAPITATION`      | A Primary Health Care service. There is no fee-for-service billing beyond the capitated rate. See [Scenario 6: UHC OP Capitation](/docs/scenarios/scenario-6-uhc-op-capitation).                                                                                                  |
| `PER DIEM`        | An inpatient service paid at a daily rebate for as long as the patient is admitted. Distinct billing rules apply - the day of admission counts as Day 1, and same-day discharge is not billable. See [Scenario 1: SHIF IP Per Diem](/docs/scenarios/scenario-1-shif-ip-per-diem). |
| `FEE FOR SERVICE` | The standard billing path.                                                                                                                                                                                                                                                        |

Fixed fee for service and case-based are also returned. Both bill per episode; see the
[Benefit Matrix](/docs/claims/guides/benefit-matrix) for how each is settled.

#### Preauthorization flags

| Field                        | Type    | What it means                                                                                                                                                                                                                                                                                                                                                                                                       |
| :--------------------------- | :------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `needsPreauth`               | boolean | The intervention cannot be billed without an approved preauthorization.                                                                                                                                                                                                                                                                                                                                             |
| `needsManualPreauthApproval` | boolean | `true` means the preauth is **elective**: SHA reviews it manually and it must be approved **before** the visit. `false` means the standard same-day flow. See [Elective Preauthorizations](/docs/claims/process/preauths/electivePreauths) and [Normal Preauths](/docs/claims/process/preauths/normalPreauths).                                                                                                     |
| `needsDoctorAuthorization`   | boolean | `true` means the attending doctor must approve the request. **When it is `true`, creating the preauthorization sends the doctor request automatically** - by two-way SMS, Practice360 or email - and the preauth waits for their response. You do not call anything extra; [the doctor-consent endpoint](/docs/claims/process/preauthDoctorConsent/preauthDocConsent) only _resends_ a request that did not arrive. |

#### Which preauthorization form to render

Five further flags on the same object tell you which of the purpose-built preauth forms applies. Each
variant asks for its own extra clinical fields, so this is what decides the form your user sees:

| Flag                       | Variant                                                    | Extra clinical fields it asks for                                                                                                  |
| :------------------------- | :--------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------- |
| `requiresSurgicalPreauth`  | [Surgical](/docs/claims/process/preauths/surgicalPreauths) | Chief complaint, surgery date, anaesthesia type, vitals, history of presenting illness, physical examination, investigation report |
| `requiresRenalPreauth`     | [Renal](/docs/claims/process/preauths/renalPreauth)        | Sessions required, cost per session, frequency, start date, clinical indications                                                   |
| `requiresOncologyPreauth`  | [Oncology](/docs/claims/process/preauths/oncologyPreauth)  | Carcinoma staging, metastases, treatment setting, sessions required, cost per session                                              |
| `requiresRadiologyPreauth` | [Imaging](/docs/claims/process/preauths/imagingPreauth)    | Clinical indications                                                                                                               |
| `requiresOpticalPreauth`   | [Optical](/docs/claims/process/preauths/opticalPreauth)    | Lens prescription, lens, frame and examination amounts, new versus replacement                                                     |

Typically exactly one of these is `true`. **When all five are `false`, use the base form** - see
[Normal Preauths](/docs/claims/process/preauths/normalPreauths) and
[Preauths Process Overview](/docs/claims/process/preauths/preauthsProcessOverview). The full request shape
for each variant is in the `POST /preauths` reference.

#### Required documentation

Which documents a claim or preauthorization must carry is **a property of the intervention**, not a fixed list
you can hard-code:

| Field                          | What it means                                                  |
| :----------------------------- | :------------------------------------------------------------- |
| `applicableDocumentTypes`      | Documents **required for the claim**.                          |
| `optionalDocumentTypes`        | Documents that may accompany the claim but are not required.   |
| `requiredPreauthDocumentTypes` | Documents **required for the preauthorization**.               |
| `optionalPreauthDocumentTypes` | Documents that may accompany the preauth but are not required. |

A claim carrying several interventions inherits the union of their requirements. See
[Adding Attachments](/docs/claims/guides/adding-attachments) for how to attach them and the regulator's
auto-attach requirement.

**`requiredClaimDocuments` is the structured form of the same requirement**, and it is the one to build
your document checklist from where it is present. Each entry carries a `key`, a display `label` and an
`anyOf` array:

```json
{
	"key": "MEDICAL_REPORT",
	"label": "Comprehensive Medical Report",
	"anyOf": ["MEDICAL_REPORT"]
}
```

<Callout type="info" title="anyOf means any one of them satisfies the requirement">
  A requirement is not necessarily a single mandated document type. Supplying **one** of the types listed
  in `anyOf` is enough to satisfy that entry. The types are the same vocabulary the claim attachment
  upload accepts as its `document_type`, and `label` is written for display to the person collecting the
  documents.
</Callout>

#### Other fields worth reading

| Field                               | What it means                                                                                                                                             |
| :---------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `numberOfDoctorsRequired`           | When non-zero, this many doctors must be attached to the claim or preauthorization. See [Adding a Claim Doctor](/docs/claims/guides/adding-claim-doctor). |
| `tariffPerAdditionalKilometer`      | Used by ambulance and emergency medical transport interventions, where distance travelled is billable on top of the base amount.                          |
| `applicableSchemes`                 | Which schemes the intervention is available under, e.g. `PMF` and `UHC`.                                                                                  |
| `fund`                              | The fund the intervention is paid from, e.g. `ALL`. Where the sub-benefit returned an empty fund, this is the value to read.                              |
| `needsMemberAuthorization`          | The member must authorise the service in addition to any preauthorization.                                                                                |
| `needApprovalBeforeClaimSubmission` | Approval must be in hand before the claim is submitted, not merely requested.                                                                             |

#### Access and eligibility

`accessPoint`, facility-level range, gender and age limits, and the limit basis (individual or household) all
come back per intervention. The **day and session limits** that decide how much of a covered intervention is
payable - global periods, the 180-day household cap, the 12-day critical care threshold - are rules rather
than fields; see [Special Benefit Rules](/docs/claims/guides/benefit-rules). Read consumption so far from
[Patient Utilization](/docs/claims/process/eligibility/patientUtilization).

See the **Claims and Preauths API reference** for the complete response schema.

### 2.5. Expected Outcomes

- **Successful Retrieval of Interventions**: The system successfully identifies and returns a list of specific interventions (e.g., procedure codes, medication codes) that the patient is eligible to access at the given health facility, according to SHA rules and the facility's scope.
- **No Interventions Found**: The system indicates that, while the patient and facility are valid, no specific interventions could be found for the given criteria (e.g., the patient not covered for any service at that specific facility's level, or the requested service type has no corresponding interventions).
- **Input Error**: The system identifies that the provided input (patient ID, facility ID, etc.) did not meet our validation rules, preventing the intervention check from executing properly.

## 3. Critical Success Factors for Intervention Coverage Integration

For your integration with the Intervention Coverage workflow to be successful, keep these key points in mind:

- **Accurate Input from Previous Steps**: Ensure the beneficiary_cr_id and facility_id you're providing are correct and consistently validated from the Patient Search and Facility Registry, respectively. Errors in upstream data will cascade.
- **Understanding SHA Rules for Interventions**: While our system applies the complex rules, a conceptual grasp of how patient status and facility type influence specific intervention eligibility will aid in interpreting results and troubleshooting.
- **Handling "No Interventions Found" Scenarios**: Be prepared for situations where, even if a patient is generally eligible, no specific interventions are covered at a given facility or for a given service type. Design your system to clearly communicate such outcomes to end-users.

## 4. Related Resources

This endpoint is the authoritative source for per-intervention **tariffs**, preauthorization flags and payment
mechanisms. The rules that decide how many days or sessions of a covered intervention are payable live in the
benefit rules guides.

- [Special Benefit Rules](/docs/claims/guides/benefit-rules) - maternity, imaging, surgical, critical care, inpatient and substance-abuse rehabilitation rules.
- [Understanding Benefits and Intervention Codes](/docs/claims/guides/benefit-intervention-codes) - how the code hierarchy works.
- [SHA Combination Rules](/docs/claims/guides/sha-combination-rules) - which returned interventions may share one visit.
- [Adding Attachments](/docs/claims/guides/adding-attachments) - the four document-type fields and how to attach documents.
- [Elective Preauthorizations](/docs/claims/process/preauths/electivePreauths) - what `needsManualPreauthApproval: true` puts you into.
- [Preauth Doctor Consent](/docs/claims/process/preauthDoctorConsent/preauthDocConsent) - resending a doctor request when `needsDoctorAuthorization` is `true`.
- [Preauths Process Overview](/docs/claims/process/preauths/preauthsProcessOverview) - choosing the preauth path from these flags.
- [Patient Utilization](/docs/claims/process/eligibility/patientUtilization) - days and amounts already consumed.
- [Scenario 1: SHIF IP Per Diem](/docs/scenarios/scenario-1-shif-ip-per-diem) - how the per-KEPH-level tariff fields are used when billing.
- [PMF Tariffs](/docs/claims/guides/pmf-tariffs) - POMSF tariff resolution.

import { Callout } from "zudoku/ui/Callout";

# Eligibility Check Workflow Guide

## Eligibility Process: Eligibility Check Workflow

### 1. Overview: Patient Eligibility Check

This guide provides information on the **Eligibility Check Workflow**, a core workflow within the Eligibility Process. It helps to provide a one-stop solution to immediately determining a patient's current healthcare coverage status and entitlements under the Social Health Authority (SHA).

This workflow combines essential identity verification and coverage status checks to provide information on whether a specific patient is currently covered by SHA on what services and the coverage validity period. It returns a clear status of their coverage and the fundamental details of their entitlement.

#### 1.1. What This Workflow Does

The Eligibility Check Workflow performs two critical functions:

- **Patient Identification:** Accurately identifies the patient using their provided identifier (e.g., National ID) against the central **Client Registry**.
- **Coverage Status Verification:** Immediately verifies the patient's coverage status under SHA and validity period for this coverage.

The primary outcome is the patient's **SHA coverage status** and key details of their enrollment and coverage. This is the simplest, fastest way to confirm a patient's eligibility to receive services.

#### 1.2. Why This Workflow Is Critical

- **Instant Verification:** Provides an instant way to check a patient's coverage status in one place.
- **Billing Assurance:** Offers a preliminary confirmation of SHA coverage, reducing financial risk for healthcare providers.
- **Service Triage:** Enables providers to quickly determine the appropriate funding scheme for a patient (e.g., UHC, PMF) and any subsequent services they can access.

---

### 2. Workflow Details: Eligibility Check

#### 2.1. Workflow Description

This workflow is simpler and more direct than the full multi-step eligibility process, focusing only on identification and key contribution standing information with SHA.

1. **Input Reception:** The system receives the patient's identification details as query parameters: the `identification_type` (e.g. `National ID`) and the `identification_number` value.
2. **Patient Search & Validation:** The system queries the Client Registry to verify the existence and identity of the patient, converting the input identifier into a verified **Client Registry ID (CR ID)**.
3. **Coverage Status Check:** The system checks the patient's CR ID and gets the SHA coverage to determine their active coverage status.
4. **Outcome Delivery:** The system returns the official SHA coverage status and related entitlement details.

#### 2.2. Key Validations: System Checks

| Validation Check                 | Description                                                                                                                                                                                                            | Why It Matters                                                           |
| :------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------- |
| **Valid Identification Type:**   | The `identification_type` (e.g., `National ID`, `Birth Certificate`) must be a supported type recognized by the Client Registry. Refer to the types from [Patient Search docs](/docs/registries/process/patientSearch) | Ensures the system attempts to search using a known, queryable format.   |
| **Valid Identification Number:** | The `identification_number` must be present and correctly formatted (e.g., a specific length or alphanumeric pattern).                                                                                                 | Critical for accurately locating the patient in the Client Registry.     |
| **Patient Must Be Found:**       | The system must successfully match the provided ID to an active patient profile in the Client Registry to retrieve the CR ID.                                                                                          | Without a verified identity (CR ID), no coverage check can be performed. |

<Callout type="tip" title="Use the CR ID by default">
For SHA eligibility, supply `ClientRegistry ID` as the `identification_type` whenever you already hold
the patient's Client Registry ID. The CR ID is the identifier SHA works in, and every other type is
resolved to it before the coverage check runs, so passing it directly skips a lookup and removes a
class of matching failures. The other types are fallbacks for when a CR ID is not yet known - resolve
one through [Patient Search](/docs/registries/process/patientSearch) and use it from then on.
</Callout>

#### 2.3. Workflow Data Dictionary

Both fields are supplied as **query parameters**.

| Field Name              | Description                                                                                                                                                              | Data Type | Required | Purpose                                                                                                     |
| :---------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------- | :------- | :---------------------------------------------------------------------------------------------------------- |
| `identification_type`   | The type of identifier being used. Full list: `National ID`, `ClientRegistry ID`, `Birth Notification`, `Birth Certificate`, `Alien ID`, `Refugee ID`, `Mandate Number`. | String    | Yes      | Tells the system which index to search for the patient. Prefer `ClientRegistry ID` - see the callout above. |
| `identification_number` | The specific value of the patient's identifier (e.g., "12345678").                                                                                                       | String    | Yes      | The actual search query to locate the patient.                                                              |

#### 2.4. Key Response Fields

Alongside the patient's core details (`fullName`, `dateOfBirth`, `gender`, `age`, `memberCrNumber`) and their covered `schemes`, the response returns these flags that your integration should act on:

| Field Name                   | Description                                                                        | Data Type | Purpose                                                                          |
| :--------------------------- | :--------------------------------------------------------------------------------- | :-------- | :------------------------------------------------------------------------------- |
| `isAlive`                    | Indicates whether the patient is alive (`true`) or recorded as deceased (`false`). | Boolean   | Lets the facility handle deceased-patient cases appropriately before proceeding. |
| `whitelistedForOTP`          | Indicates whether the patient is permitted to use OTP-based consent.               | Boolean   | Determines whether the OTP consent path is available for this patient.           |
| `facilityBiometricsEnforced` | Indicates whether the facility is required to use biometrics for consent.          | Boolean   | When `true`, the facility must use the biometrics consent path rather than OTP.  |

#### 2.5. Expected Outcomes

| Outcome                         | Description                                                                                                                                        |
| :------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Eligible / Active Coverage:** | The patient is successfully identified and their contribution status is confirmed as active and compliant with SHA. Coverage details are returned. |
| **Ineligible / Not Active:**    | The patient is identified, but their contribution status is not compliant, or their coverage has lapsed.                                           |
| **Patient Not Found:**          | The provided `identification_type` and `identification_number` did not match any entry in the Client Registry.                                     |
| **Input Error:**                | Missing or invalid required fields (e.g., missing `identification_number` or invalid `identification_type`).                                       |

---

#### 2.6. Detecting a POMSF beneficiary

To tell whether a beneficiary is POMSF-eligible, read `schemeName` on the schemes returned by the
eligibility check. The applicable scheme names are **`POMSF`**, **`TSC`** and **`USALAMA`**.

POMSF has suffixed variants - for example `POMSF-047`, `POMSF-SHA` - so **match `POMSF` as a prefix**,
never as an exact string equality. An equality check silently misses every suffixed member.

Detecting POMSF is the precondition for two things: reading
[POMSF balances](/docs/claims/process/eligibility/pomsfBalance), and choosing which of a household's
covers to bill through [Set Coverage](/docs/claims/process/billing/setCoverage).

---

### 3. Critical Success Factors for Integration

- **Accurate ID Input:** Ensure user-provided ID types and values are validated on your end before being passed to this API. Junk data in means failure out.
- **Handle All Outcomes:** Design your user interface to clearly distinguish between **"Patient Not Found"** (identity issue) and **"Ineligible"** (financial/status issue), as they require different responses from the facility staff.
- **Audit Compliance:** Always ensure that the `Facility Identifier` and `Facility Identifier Type` are correctly passed for every request, as this ensures all checks are properly audited for security and compliance.

---

# Eligibility Process Guide: Patient Utilization Workflow

## Eligibility Process Guide: Patient Utilization Workflow

### 1. Overview: How Much of a Benefit Has Been Used

This guide covers the Patient Utilization workflow (`GET /patients/benefits/utilization`), a lookup within the Eligibility Process. Once you know a patient is eligible and which interventions they are covered for, this workflow tells you **how much of a specific intervention's limit has already been consumed and how much remains**.

It answers the practical question a facility asks before delivering a service: "Given this patient's coverage, is there still room under the limit for this intervention?"

#### 1.1. What This Workflow Does

The Patient Utilization workflow reports usage against limits for a single intervention. It typically distinguishes between:

- **Individual utilization:** what the patient themselves has used and what remains for them.
- **Household utilization:** what the household/family has used and what remains where a limit is shared across a household.
- **Fund limits:** the applicable limit for the intervention under the relevant fund.

By comparing utilised-versus-remaining values, your integration can warn staff before a limit is exhausted and avoid claims that would exceed coverage.

#### 1.2. Why This Workflow Is Critical

- **Prevents Rejected Claims:** Knowing the remaining limit up front avoids submitting services that exceed coverage.
- **Financial Transparency:** Patients and facilities can see how much of a benefit is still available.
- **Better Care Planning:** Providers can plan treatment within the bounds of available coverage.

---

### 2. Workflow Details: Patient Utilization

#### 2.1. Workflow Description

1. **Input Reception:** The system receives the patient identifier and the intervention code as query parameters.
2. **Data Retrieval:** It looks up the patient's coverage and the accumulated usage recorded against the specified intervention.
3. **Limit Calculation:** It computes utilised-versus-remaining amounts at the individual and household levels, and returns the applicable fund limit for the intervention.
4. **Outcome Delivery:** It returns the usage-so-far and remaining limits for the intervention.

#### 2.2. Key Validations

- **Patient Must Be Identified:** A valid `patient_id` is required.
- **Intervention Must Be Specified:** A valid `intervention_code` is required; utilization is always reported per intervention.
- **Coverage Must Exist:** The patient must have coverage that includes the requested intervention for meaningful limits to be returned.

#### 2.3. Workflow Data Dictionary

Both fields are supplied as **query parameters**.

| Field Name          | Description                                                      | Data Type | Required | Purpose                                                    |
| :------------------ | :--------------------------------------------------------------- | :-------- | :------- | :--------------------------------------------------------- |
| `patient_id`        | The patient's identifier.                                        | String    | Yes      | Identifies the patient whose utilization is being checked. |
| `intervention_code` | The code of the intervention whose utilization is being checked. | String    | Yes      | Scopes the usage/limit lookup to a single intervention.    |

#### 2.4. Expected Outcomes

- **Utilization Returned:** The response includes the amount used so far and the remaining limits (individual, household, and fund) for the intervention.
- **No Utilization Recorded:** The patient is covered but has not yet used the intervention, so the full limit remains.
- **Input Error:** A missing or invalid `patient_id` or `intervention_code` prevented the lookup.

---

### 3. Critical Success Factors for Patient Utilization Integration

- **Always Pass Both Parameters:** `patient_id` and `intervention_code` are both required.
- **Check Before Delivering Service:** Query utilization before a service so staff can see whether the limit still allows it.
- **Interpret Individual vs Household Limits:** Where a limit is shared across a household, take the household remaining value into account, not only the individual one.

---

## 4. Related Resources

- [The 180-day cumulative household cap](/docs/claims/guides/benefit-rules/inpatient#the-180-day-cumulative-household-cap) - why inpatient, critical care, palliative care and mental wellness share one day counter
- [Special Benefit Rules](/docs/claims/guides/benefit-rules)
- [Intervention Coverage](/docs/claims/process/eligibility/interventionsCoverage)
- [POMSF Balance](/docs/claims/process/eligibility/pomsfBalance)
- [Benefits Coverage](/docs/claims/process/eligibility/benefitsCoverage)
- [Eligibility Check Workflow](/docs/claims/process/eligibility/eligibilityCheck)

# Eligibility Process Guide: POMSF Balance Workflow

## Eligibility Process Guide: POMSF Balance Workflow

### 1. Overview: Remaining POMSF Balances

This guide covers the POMSF Balance workflow (`GET /patients/pomsf-balances`), a lookup within the Eligibility Process. **POMSF (Public Officers Medical Scheme Fund)** is the scheme that extends medical cover to public officers (civil servants) and their families. This workflow returns the member's POMSF policies and the **remaining balances** available under them.

Where a service is funded through POMSF, this lookup lets a facility confirm how much cover is still available for the member and their dependents before delivering and billing the service.

#### 1.1. What This Workflow Does

The POMSF Balance workflow retrieves, for a given patient:

- **Member policies:** the POMSF policy or policies the patient is covered under, tied to a principal member.
- **Dependents / family members:** the family members covered under the principal member's policy.
- **Remaining balances:** the balance still available under the policy for the relevant policy year.

The principal member holds the policy; dependents draw against the same policy. You can scope the lookup to a specific principal member and policy year.

#### 1.2. Why This Workflow Is Critical

- **Confirms Available Cover:** Ensures a POMSF-funded service is within the remaining balance before it is delivered.
- **Handles Families Correctly:** Reflects that dependents share a principal member's policy and balance.
- **Reduces Financial Risk:** Prevents billing against a policy whose balance is exhausted.

---

### 2. Workflow Details: POMSF Balance

#### 2.1. Workflow Description

1. **Input Reception:** The system receives the patient identifier and, optionally, a principal member number and a policy year as query parameters.
2. **Policy Retrieval:** It resolves the patient's POMSF membership, the principal member's policy, and the dependents covered by it.
3. **Balance Calculation:** It computes the remaining balance for the relevant policy year.
4. **Outcome Delivery:** It returns the member's policies, family members, and remaining balances.

#### 2.2. Key Validations

- **Patient Must Be Identified:** A valid `patient_id` is required.
- **POMSF Membership Must Exist:** The patient must be covered under POMSF for balances to be returned.
- **Principal Member / Policy Year Scoping (optional):** When supplied, `principal_member_number` and `policy_year` narrow the lookup to a specific policy and year.

#### 2.3. Workflow Data Dictionary

All fields are supplied as **query parameters**.

| Field Name                | Description                                              | Data Type | Required | Purpose                                                                            |
| :------------------------ | :------------------------------------------------------- | :-------- | :------- | :--------------------------------------------------------------------------------- |
| `patient_id`              | The patient's identifier.                                | String    | Yes      | Identifies the patient whose POMSF balance is being checked.                       |
| `principal_member_number` | The principal member number that holds the POMSF policy. | String    | No       | Scopes the lookup to a specific principal member's policy (useful for dependents). |
| `policy_year`             | The policy year to report balances for.                  | String    | No       | Scopes the balance to a specific policy year.                                      |

#### 2.4. Expected Outcomes

- **Balances Returned:** The response includes the member's POMSF policies, dependents/family members, and remaining balances.
- **No POMSF Cover:** The patient is not a POMSF member, so no balances are returned.
- **Input Error:** A missing or invalid `patient_id` prevented the lookup.

---

#### 2.5. Detecting a POMSF beneficiary

Before calling this endpoint, confirm the beneficiary is on POMSF at all. Read `schemeName` on the
schemes returned by the [eligibility check](/docs/claims/process/eligibility/eligibilityCheck). The
applicable scheme names are **`POMSF`**, **`TSC`** and **`USALAMA`**.

POMSF has suffixed variants - for example `POMSF-047`, `POMSF-SHA` - so **match `POMSF` as a prefix**,
never as an exact string equality. An equality check silently misses every suffixed member.

Where the household holds more than one POMSF cover, the balances you read here are usually what
decides which cover to bill - apply that choice with
[Set Coverage](/docs/claims/process/billing/setCoverage).

---

### 3. Critical Success Factors for POMSF Balance Integration

- **Always Pass `patient_id`:** It is the only required parameter.
- **Use Scoping for Families:** Pass `principal_member_number` (and `policy_year` where relevant) when you need the balance for a specific policy shared across dependents.
- **Respect POMSF Tariffs:** POMSF balances are consumed according to POMSF tariff rules - see the [POMSF Tariffs Guide](/docs/claims/guides/pmf-tariffs).

---

## 4. Related Resources

- [POMSF Tariffs Guide](/docs/claims/guides/pmf-tariffs)
- [Special Benefit Rules](/docs/claims/guides/benefit-rules) - where the POMSF rules diverge from general SHA
- [Critical Care Rules](/docs/claims/guides/benefit-rules/critical-care) - POMSF pays fee for service over and above the per diem, within the member's inpatient limit
- [Patient Utilization](/docs/claims/process/eligibility/patientUtilization)
- [Benefits Coverage](/docs/claims/process/eligibility/benefitsCoverage)
- [Eligibility Check Workflow](/docs/claims/process/eligibility/eligibilityCheck)
- [Set Coverage](/docs/claims/process/billing/setCoverage)

import { Callout } from "zudoku/ui/Callout";

# Eligibility Process Guide: Pre-Visit Authorization Workflow

## Eligibility Process Guide: Pre-Visit Authorization Workflow

### 1. Overview: Authorizing an Elective Case Before the Visit

This guide covers the Pre-Visit Authorization workflow (`POST /claims/authorize`). For **elective** (planned, non-urgent) cases, the facility needs an authorization **before the patient's visit day** - there is no visit or claim yet. This workflow creates that authorization and returns it in `AUTHORIZED_PENDING_VISIT` status.

The token carried by that authorization object is what you later use to create the **elective preauth**, which is submitted before any visit exists. In other words, pre-visit authorization is the consent step that unlocks elective preauthorization.

<Callout type="info" title="How this differs from Start Visit consent">
  The same `POST /claims/authorize` endpoint is used to obtain patient consent. On a normal same-day visit the resulting authorization is consumed immediately by the Start Visit call. For an **elective** case, the authorization is created ahead of time and returned as `AUTHORIZED_PENDING_VISIT`; its token is held and used to create the elective preauth before the patient arrives.
</Callout>

#### 1.1. What This Workflow Does

- **Confirms Patient Consent Up Front:** Verifies the patient's agreement via OTP or biometrics, just like the visit-day consent step.
- **Creates a Pending-Visit Authorization:** Produces an authorization in `AUTHORIZED_PENDING_VISIT` status that represents consent obtained before the visit.
- **Issues the Token for the Elective Preauth:** The authorization's token is passed as the `consent_token` when creating the elective preauth.

#### 1.2. Why This Workflow Is Critical

- **Enables Planning Ahead:** Lets facilities secure authorization and preauthorization for planned procedures before the patient's visit day.
- **Preserves Consent Integrity:** Ensures elective preauths are still backed by verifiable patient consent (OTP or biometrics).
- **Bridges to Elective Preauth:** Provides the token that the [Elective Preauthorization](/docs/claims/process/preauths/electivePreauths) workflow depends on.

---

### 2. Workflow Details: Pre-Visit Authorization

#### 2.1. Workflow Description

1. **Input Reception:** The system receives the `patient_id`, the `service_type` (INPATIENT or OUTPATIENT), the `interventions`, and the consent fields - either an `otp` (OTP path) or biometrics fields (`work_station_id`, `agent_id`).
2. **Consent Verification:** It verifies the OTP or the biometrics fingerprint match for the patient.
3. **Authorization Creation:** For an elective case (no visit yet), it creates an authorization in `AUTHORIZED_PENDING_VISIT` status.
4. **Outcome Delivery:** It returns the authorization object, whose token is used to create the elective preauth.

#### 2.2. Key Validations

- **Patient Must Be Identified:** A valid `patient_id` is required.
- **Valid Service Type:** `service_type` must be `INPATIENT` or `OUTPATIENT`.
- **Interventions Required:** At least one valid intervention must be supplied.
- **Consent Must Be Verified:** Either a valid `otp` (OTP path) or valid biometrics fields (`work_station_id`, `agent_id`) must be provided and verified.

#### 2.3. Workflow Data Dictionary

| Field Name        | Description                                           | Data Type | Required        | Purpose                                               |
| :---------------- | :---------------------------------------------------- | :-------- | :-------------- | :---------------------------------------------------- |
| `patient_id`      | The patient's identifier.                             | String    | Yes             | Identifies the patient being authorized.              |
| `service_type`    | The category of service: `INPATIENT` or `OUTPATIENT`. | String    | Yes             | Classifies the planned encounter.                     |
| `interventions`   | The planned interventions for the elective case.      | Array     | Yes             | Details the services the authorization covers.        |
| `otp`             | The One-Time Password provided by the patient.        | String    | OTP path        | Verifies patient consent on the OTP path.             |
| `work_station_id` | The workstation ID from the Hardware Server.          | String    | Biometrics path | Identifies the biometrics device/workstation.         |
| `agent_id`        | The biometrics agent's National ID.                   | String    | Biometrics path | Identifies the agent facilitating biometrics capture. |

#### 2.4. Expected Outcomes

- **Authorization Created (`AUTHORIZED_PENDING_VISIT`):** Consent was verified and an authorization was created ahead of the visit. Its token is used to create the elective preauth.
- **Consent Verification Failed:** The OTP was incorrect/expired or the biometrics match failed. No authorization is created.
- **Input Error:** A missing or invalid `patient_id`, `service_type`, or `interventions` prevented the request.

---

### 3. Critical Success Factors for Pre-Visit Authorization Integration

- **Choose the Right Consent Path:** Supply either `otp` or the biometrics fields (`work_station_id`, `agent_id`), based on the patient/facility. See the [Biometrics Integration Guide](/docs/consent/guides/biometrics-integration).
- **Hold the Token Securely:** Store the authorization token so it can be passed as the `consent_token` when creating the elective preauth.
- **Use With Elective Preauths Only:** The `AUTHORIZED_PENDING_VISIT` flow is specifically for elective cases created before a visit exists. See [Elective Preauthorization](/docs/claims/process/preauths/electivePreauths).

---

## 4. Related Resources

- [Elective Preauthorization](/docs/claims/process/preauths/electivePreauths)
- [Biometrics Integration Guide](/docs/consent/guides/biometrics-integration)
- [Start Visit Workflow](/docs/claims/process/startVisitConsent/startVisitWorkflow)
- [Eligibility Check Workflow](/docs/claims/process/eligibility/eligibilityCheck)

# Eligibility Process Guide: Facility Bed Occupancy Workflow

## Eligibility Process Guide: Facility Bed Occupancy Workflow

### 1. Overview: Current Bed Capacity and Occupancy

This guide covers the Facility Bed Occupancy workflow (`GET /facilities/{facilityCode}/beds/occupancy`),
a lookup within the Eligibility Process. It returns a facility's total bed capacity alongside its current
occupancy, broken down by ward type (normal, ICU, HDU, dialysis, and newborn cots).

Inpatient interventions are only appropriate where the facility has the capacity and ward type the
patient needs. This lookup lets an integrator confirm real-time capacity before starting an inpatient
visit or directing a patient to a ward.

#### 1.1. What This Workflow Does

The Facility Bed Occupancy workflow retrieves, for a given facility:

- **Facility identity:** the facility name and its KEPH / business-partner level (`bp_level`).
- **Bed capacity:** the total number of beds and the counts per ward type (normal, ICU, HDU, dialysis
  beds, and baby cots).
- **Current occupancy:** the number of active inpatient visits overall and per ward type.

#### 1.2. Why This Workflow Is Critical

- **Capacity-aware admissions:** Confirms a bed of the required type is available before an inpatient
  visit is started.
- **Accurate patient routing:** Helps direct patients to a facility or ward that can accommodate them.
- **Operational visibility:** Gives integrators a real-time view of ward utilisation.

---

### 2. Workflow Details: Retrieving Facility Bed Occupancy

#### 2.1. Workflow Description

1. **Input Reception:** The system receives the facility's Facility Registry (FR) code in the request
   path as `facilityCode`.
2. **Facility Lookup:** The system resolves the facility and retrieves its registered bed capacity and
   current inpatient occupancy.
3. **Outcome Delivery:** The facility name, level, per-ward capacity, and per-ward occupancy are
   returned.

#### 2.2. Workflow Data Dictionary

**Request**

| Field Name     | Description                                   | Data Type | Required | Purpose                             |
| -------------- | --------------------------------------------- | --------- | -------- | ----------------------------------- |
| `facilityCode` | Facility Registry (FR) code (path parameter). | String    | Yes      | Identifies the facility to look up. |

**Response (`bed_occupancy_rate`)**

| Field Name               | Description                                        | Data Type |
| ------------------------ | -------------------------------------------------- | --------- |
| `total_number_of_bed`    | Total beds across all ward types.                  | Integer   |
| `number_of_normal_bed`   | Normal (general) ward beds.                        | Integer   |
| `number_of_icu_bed`      | Intensive Care Unit beds.                          | Integer   |
| `number_of_hdu_bed`      | High Dependency Unit beds.                         | Integer   |
| `number_of_dialysis_bed` | Dialysis beds.                                     | Integer   |
| `number_of_baby_cot`     | Newborn baby cots.                                 | Integer   |
| `total_ip_visits`        | Total active inpatient visits (current occupancy). | Integer   |
| `normal_ip_visits`       | Active visits in the normal ward.                  | Integer   |
| `icu_visits`             | Active visits in the ICU.                          | Integer   |
| `hdu_visits`             | Active visits in the HDU.                          | Integer   |
| `dialysis_visits`        | Active dialysis visits.                            | Integer   |
| `newborn_visits`         | Active newborn visits.                             | Integer   |

The response also carries the facility `name` and `bp_level` (facility / KEPH level).

#### 2.3. Expected Outcomes

| Outcome                      | Description                                                            |
| ---------------------------- | ---------------------------------------------------------------------- |
| Success: Occupancy Retrieved | Capacity and current occupancy for the facility were returned.         |
| Failure: Facility Not Found  | The `facilityCode` was missing or the upstream capacity lookup failed. |
| Failure: Unauthorized        | The authentication token was missing or invalid.                       |
| Failure: Forbidden           | The caller does not have permission to read the facility's occupancy.  |

---

### 3. Critical Success Factors for Integration

- **Correct Facility Code:** Supply the facility's FR code exactly as registered.
- **Treat Data as Real-Time:** Occupancy changes as patients are admitted and discharged; read it close
  to the point of decision rather than caching it.

---

## See Also

- [Eligibility Process Overview](/docs/claims/process/eligibility/eligibilityProcessOverview)
- [The overnight-stay requirement](/docs/claims/guides/benefit-rules/inpatient#the-overnight-stay-requirement) - why the admission and discharge dates must differ for a per-diem rebate
- [Facility Bed Occupancy API](/eclaims/eligibility)
