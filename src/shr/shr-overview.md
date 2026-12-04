# Shared Health Record (SHR): Integration Reference

Working notes paraphrased from the [DHA AfyaConnect SHR introduction](https://afyaconnect.dha.go.ke/docs/sharedHealthRecord/gettingStarted/intro). Check the official page and API reference before building.

## Basics

- The SHR is the national clinical record, shared across facilities.
- Data is written as a FHIR `Bundle` and read as FHIR search results. The middleware passes it to DHA largely unchanged.
- Patient consent is tied to one visit and yields a `consent_token` for reads.
- Lifecycle: **consent → visit → write → read**, then close.

## Sequence (main path)

```mermaid
sequenceDiagram
    autonumber
    participant HIS as Provider HIS
    participant MW as HIE Middleware
    participant DHA as DHA Consent Platform / SHR
    participant P as Patient

    HIS->>MW: GET /shr/open-visits
    MW->>DHA: List visits with an open consent
    DHA-->>MW: Open visit ids
    MW-->>HIS: Open visit ids
    HIS->>MW: POST /shr/consents
    MW->>DHA: Create consent request
    DHA-->>P: OTP sent to the patient
    DHA-->>MW: consent_id and otp_record
    MW-->>HIS: consent_id and otp_record
    P-->>HIS: Patient reads out the OTP
    HIS->>MW: POST /shr/consents/{consent_id}/verify
    MW->>DHA: Verify OTP
    DHA-->>MW: consent_token and visit_id
    MW-->>HIS: consent_token and visit_id
    HIS->>MW: POST /shr/bundles
    MW->>DHA: Submit FHIR bundle
    DHA-->>MW: mediator_id
    MW-->>HIS: Bundle accepted
    HIS->>MW: GET /shr/patient-records with X-Consent-Token
    MW->>DHA: Fetch records
    DHA-->>MW: FHIR search result
    MW-->>HIS: Patient records
    HIS->>MW: POST /shr/visits/{visit_id}/close
    MW->>DHA: Close visit
    DHA-->>P: Closure OTP sent to the performer
    DHA-->>MW: otp_record
    MW-->>HIS: Closure awaiting OTP
    HIS->>MW: POST /shr/consents/{consent_id}/verify
    MW->>DHA: Verify closure OTP
    DHA-->>MW: end_date
    MW-->>HIS: Visit closed
```

## 1. Consent request

**Check for an open visit first:** `GET /shr/open-visits` with `patient_id` (CR ID) and `facility_id` (FR code).

- Visit returned: reuse its `visit_id` and refresh the token. No new OTP is needed. Only visit ids are returned.
- `404`: request new consent.

**New consent:** `POST /shr/consents`

- Send the facility FR code, patient CR ID, visit type (`OP`/`IP`), requester, and `practitioner_id` (PUID, required).
- Returns `consent_id` and `otp_record`.
- `409` means an open visit already exists at your facility.

**Supporting calls**

- `POST /shr/consents/{consent_id}/resend-otp`: issues a new `otp_record`; verify against the new one.
- `GET /shr/consents/{consent_id}/status`: poll progress.

### Special cases

| Case                | Extra fields                                               | Behaviour                                                                                         |
| ------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Emergency           | `emergency=1`, `incapacity_reason`                         | Approved immediately, no OTP. Returns `visit_id` and `consent_token`, so verification is skipped. |
| Minor               | `representative_cr_id`, `representative_relationship`      | OTP goes to the representative, who becomes principal.                                            |
| Incapacitated adult | Minor fields plus `patient_capable=0`, `incapacity_reason` | Same routing to the representative.                                                               |

`cr_id` stays the patient's. Relationship values: `Healthcare Proxy`, `Sibling`, `Principal`, `Other`.

## 2. Verification

`POST /shr/consents/{consent_id}/verify` with `otp_record` and the OTP.

| Returned        | Use                                              |
| --------------- | ------------------------------------------------ |
| `consent_token` | `X-Consent-Token` header on patient record reads |
| `visit_id`      | Token refresh and visit closure                  |

- A token covers one patient and one visit. Do not reuse it elsewhere.
- Deciding an already approved or rejected consent returns `409`.
- Refusals: send `consent_decision=Reject` with `rejection_reason`. This keeps an audit trail; abandoned requests stay `Pending`.

## 3. Writing data

`POST /shr/bundles` with a FHIR collection `Bundle`.

- The bundle needs a UUID `id`, which is echoed back.
- Each resource sits directly in `entry` with its own `resourceType` and `id`.
- The `Encounter` references the visit's `EpisodeOfCare`.
- Every clinical resource references that `Encounter`.

**Accepted resources:** `Encounter`, `EpisodeOfCare`, `Observation`, `Condition`, `Procedure`, `Medication`, `MedicationRequest`, `MedicationDispense`, `MedicationAdministration`, `Immunization`, `ServiceRequest`, `AllergyIntolerance`

**Validation and processing**

- The middleware only checks that it is a Bundle. DHA validates the rest and may still reject it.
- Processing is asynchronous, so a receipt does not mean the data is stored.
- Confirm through an `X-HIE-Callback` URL (POST, accepting JSON and FHIR) or by looking up resource ids in `patient-records`.

## 4. Reading data

`GET /shr/patient-records`

- Send `cr_id`, `practitioner_id`, comma-separated `resources`, and `X-Consent-Token`.
- Paginate with `page_token`.
- Default format is `application/fhir+json`; use `Accept: application/json` for plain JSON.
- `403`: token invalid or expired, so refresh it.

**Targeted queries** (FHIR `searchset`, stable pagination token)

- `GET /shr/Observation`: one patient's observations. Needs `X-Consent-Token` and `X-PUID`.
- `GET /shr/ServiceRequest`: referrals. Filter by `performer:Organization` (to you) or `requester:Organization` (from you). No consent token.

**Security labels**

- `GET /shr/security-labels`: full catalogue (`N`, `R`, and sensitivity codes such as `HIV`, `PSY`, `SUD`).
- `GET /shr/resource-labels`: labels for a resource type or code.
- Check these before interpreting responses or labelling bundles.

## 5. Closing the visit

`POST /shr/visits/{visit_id}/close`

| Response or case                | Meaning                                                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------------------ |
| `otp_record`                    | Visit still open. Send it with the OTP to `/shr/consents/{consent_id}/verify` to get `end_date`. |
| `end_date`                      | Already closed (OTP closure disabled, or healthcare proxy consent).                              |
| Patient unconscious or deceased | Send `patient_incapable=1` and `incapacity_reason`. Closes immediately.                          |

- Refresh an expired token on an open visit with `POST /shr/visits/{visit_id}/refresh`.
- Closed visits cannot be refreshed.
- Make closure part of discharge or visit end.

## Endpoint summary

| Method | Endpoint                                | Purpose                             |
| ------ | --------------------------------------- | ----------------------------------- |
| GET    | `/shr/open-visits`                      | Find open visits                    |
| POST   | `/shr/consents`                         | Request consent                     |
| POST   | `/shr/consents/{consent_id}/verify`     | Approve, reject, or confirm closure |
| GET    | `/shr/consents/{consent_id}/status`     | Consent status                      |
| POST   | `/shr/consents/{consent_id}/resend-otp` | New OTP                             |
| POST   | `/shr/visits/{visit_id}/refresh`        | New token                           |
| POST   | `/shr/visits/{visit_id}/close`          | Close visit                         |
| POST   | `/shr/bundles`                          | Write records                       |
| GET    | `/shr/patient-records`                  | Read records                        |
| GET    | `/shr/Observation`                      | Query observations                  |
| GET    | `/shr/ServiceRequest`                   | Query referrals                     |
| GET    | `/shr/resource-labels`                  | Labels for a resource               |
| GET    | `/shr/security-labels`                  | Label catalogue                     |

## Prerequisites

- Patient CR ID, not national ID ([Patient Search](https://afyaconnect.dha.go.ke/docs/registries/process/patientSearch)).
- Practitioner ID from the Health Worker Registry.
- Codes bound to the [Terminology Service](https://afyaconnect.dha.go.ke/docs/terminologyService/gettingStarted/intro).

## Related

- [SHR API reference](https://afyaconnect.dha.go.ke/hie-api/sharedHealthRecord)
