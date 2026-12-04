# SHR Records API

Write clinical data to the Shared Health Record, read a patient's records against a consent token, and look up security labels.

Source: [live API reference](https://afyaconnect.dha.go.ke/hie-api/sharedHealthRecord/shr-records)

## Conventions

**Base URL**

```text
https://ilm-dev.dha.go.ke/uat-middleware/api/v1
```

**Authentication:** every endpoint requires `Authorization: Bearer <token>`.

**Error body:** error responses share these fields.

| Field      | Type   | Description                        |
| ---------- | ------ | ---------------------------------- |
| `error`    | string | Standard HTTP status text          |
| `message`  | string | What went wrong                    |
| `trace_id` | string | Quote this when reporting an issue |

**Related:** [Introduction to the Shared Health Record](https://afyaconnect.dha.go.ke/docs/sharedHealthRecord/gettingStarted/intro)

## Endpoints

| #   | Method | Path                   | Purpose                              |
| --- | ------ | ---------------------- | ------------------------------------ |
| 1   | POST   | `/shr/bundles`         | Submit a FHIR bundle to the SHR      |
| 2   | GET    | `/shr/patient-records` | Fetch patient records from the SHR   |
| 3   | GET    | `/shr/Observation`     | Query patient observations (FHIR)    |
| 4   | GET    | `/shr/ServiceRequest`  | Query referrals (FHIR)               |
| 5   | GET    | `/shr/resource-labels` | Get SHR resource security labels     |
| 6   | GET    | `/shr/security-labels` | Get the SHR security label catalogue |

---

## 1. Submit a FHIR bundle to the SHR

`POST /shr/bundles`

Forwards a FHIR `Bundle` to the Shared Health Record.

- The `Encounter` must reference the visit's `EpisodeOfCare`.
- All clinical resources must reference that `Encounter`.
- Each `entry` is the FHIR resource itself, with its own `resourceType` and `id`.
- The middleware only checks that `resourceType` is `Bundle`. DHA validates the contents.
- **Processing is asynchronous.** Success means accepted and queued, not that every resource was stored.
- Check the outcome through the `X-HIE-Callback` URL, or look up each resource `id` with [Fetch patient records](#2-fetch-patient-records-from-the-shr).

**Accepted resource types:** `Encounter`, `EpisodeOfCare`, `Observation`, `Condition`, `Procedure`, `Medication`, `MedicationRequest`, `MedicationDispense`, `MedicationAdministration`, `Immunization`, `ServiceRequest`, `AllergyIntolerance`

### Headers

| Header            | Required | Description                                                                                                      |
| ----------------- | -------- | ---------------------------------------------------------------------------------------------------------------- |
| `X-Consent-Token` | Yes      | Per-visit consent token, issued on verification or refreshed for an open visit                                   |
| `X-HIE-Callback`  | No       | URI called with the outcome after processing. Must be a POST endpoint accepting JSON and `application/fhir+json` |

### Request body

| Name           | Type          | Required | Description                                                     |
| -------------- | ------------- | -------- | --------------------------------------------------------------- |
| `resourceType` | string (enum) | Yes      | Must be `Bundle`, otherwise `400`                               |
| `id`           | string        | Yes      | Unique bundle id (UUID). Echoed back as `mediator_id`           |
| `type`         | string (enum) | Yes      | `collection`, `transaction` or `batch`                          |
| `entry`        | object[]      | Yes      | Resources to persist. Keep every resource `id` for later lookup |

### Example request

```bash
curl --request POST \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/bundles' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Consent-Token: <X-Consent-Token>' \
  --header 'X-HIE-Callback: <X-HIE-Callback>' \
  --header 'Content-Type: application/json' \
  --data @bundle.json
```

<details>
<summary>bundle.json (full example)</summary>

```json
{
	"resourceType": "Bundle",
	"id": "07c06203-d3a0-4126-a4a1-4f24c97158de",
	"type": "collection",
	"entry": [
		{
			"resourceType": "Encounter",
			"id": "ENC-2026-06-26-001",
			"meta": {
				"profile": [
					"https://nshr-uat.sha.go.ke/fhir/StructureDefinition/ke-encounter"
				]
			},
			"identifier": [
				{
					"system": "https://nshr-uat.sha.go.ke/fhir/NamingSystem/encounter-identifier",
					"value": "ENC-2026-06-26-001"
				}
			],
			"status": "finished",
			"class": {
				"system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
				"code": "AMB"
			},
			"subject": {
				"reference": "Patient/CR71830534XXXX-2"
			},
			"episodeOfCare": [
				{
					"reference": "EpisodeOfCare/689f3b99-c4b8-4e2b-ac79-d792b02dd1f9"
				}
			],
			"participant": [
				{
					"individual": {
						"reference": "Practitioner/PUID-0000443-3"
					}
				}
			],
			"period": {
				"start": "2026-03-25T10:00:00Z"
			},
			"serviceProvider": {
				"reference": "Organization/FID-20-114825-1"
			}
		},
		{
			"resourceType": "Observation",
			"id": "5f0c1b9e-2d4a-4c6e-8f1a-3b5d7e9f1a2c",
			"meta": {
				"profile": [
					"https://nshr-uat.sha.go.ke/fhir/StructureDefinition/ke-observation"
				],
				"security": [
					{
						"system": "http://terminology.hl7.org/CodeSystem/v3-Confidentiality",
						"code": "N",
						"display": "Normal"
					}
				]
			},
			"text": {
				"status": "generated",
				"div": "<div xmlns=\"http://www.w3.org/1999/xhtml\"><p><b>status</b>: final</p><p><b>code</b>: Glucose [Moles/volume] in Blood (LOINC 14743-9)</p></div>"
			},
			"identifier": [
				{
					"system": "https://nshr-uat.sha.go.ke/fhir/NamingSystem/observation-identifier",
					"value": "OBS-2026-00512"
				}
			],
			"status": "final",
			"category": [
				{
					"coding": [
						{
							"system": "http://terminology.hl7.org/CodeSystem/observation-category",
							"code": "laboratory",
							"display": "Laboratory"
						}
					]
				}
			],
			"code": {
				"coding": [
					{
						"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/observation-codes-cs",
						"code": "14743-9",
						"display": "Glucose [Moles/volume] in Capillary blood by Glucometer"
					}
				],
				"text": "Blood glucose (capillary)"
			},
			"subject": {
				"reference": "Patient/CR71830534XXXX-2"
			},
			"encounter": {
				"reference": "Encounter/ENC-2026-06-26-001"
			},
			"effectiveDateTime": "2026-06-26T08:30:00+03:00",
			"issued": "2026-06-26T08:35:00+03:00",
			"performer": [
				{
					"reference": "Practitioner/PUID-0000443-3"
				}
			],
			"valueQuantity": {
				"value": 11.4,
				"unit": "mmol/L",
				"system": "http://unitsofmeasure.org",
				"code": "mmol/L"
			},
			"interpretation": [
				{
					"coding": [
						{
							"system": "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
							"code": "H",
							"display": "High"
						}
					]
				}
			],
			"referenceRange": [
				{
					"low": {
						"value": 3.9,
						"unit": "mmol/L",
						"system": "http://unitsofmeasure.org",
						"code": "mmol/L"
					},
					"high": {
						"value": 7.8,
						"unit": "mmol/L",
						"system": "http://unitsofmeasure.org",
						"code": "mmol/L"
					},
					"text": "Fasting reference range 3.9-7.8 mmol/L (post-prandial < 7.8 mmol/L)"
				}
			],
			"method": {
				"coding": [
					{
						"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/observation-methods-cs",
						"code": "BLOOD-GLUCOSE-TEST",
						"display": "Blood glucose test"
					}
				]
			},
			"note": [
				{
					"text": "Post-prandial reading taken 2 hours after breakfast. Patient on Metformin 500 mg BD."
				}
			]
		},
		{
			"resourceType": "Medication",
			"id": "8a2e4c6d-1f3b-4d5e-9a7c-2b4d6f8e0a1c",
			"meta": {
				"profile": [
					"https://nshr-uat.sha.go.ke/fhir/StructureDefinition/ke-medication"
				]
			},
			"identifier": [
				{
					"system": "https://nshr-uat.sha.go.ke/fhir/NamingSystem/medication-identifier",
					"value": "MED-2026-00123"
				}
			],
			"code": {
				"coding": [
					{
						"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/generic-products-cs",
						"code": "GE10002",
						"display": "Metformin 500 mg Oral Tablet"
					}
				],
				"text": "Metformin 500 mg Oral Tablet"
			},
			"status": "active",
			"manufacturer": {
				"display": "Dawa Limited, Kenya"
			},
			"form": {
				"coding": [
					{
						"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/formulation-cs",
						"code": "DF10545",
						"display": "Tablet, Oral Only"
					}
				],
				"text": "Tablet, Oral Only"
			},
			"amount": {
				"numerator": {
					"value": 500,
					"unit": "mg",
					"system": "http://unitsofmeasure.org",
					"code": "mg"
				},
				"denominator": {
					"value": 1,
					"unit": "tablet",
					"system": "http://unitsofmeasure.org",
					"code": "1"
				}
			},
			"ingredient": [
				{
					"itemCodeableConcept": {
						"coding": [
							{
								"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/active-components-cs",
								"code": "AC10001",
								"display": "Metformin"
							}
						],
						"text": "Metformin"
					},
					"isActive": true,
					"strength": {
						"numerator": {
							"value": 500,
							"unit": "mg",
							"system": "http://unitsofmeasure.org",
							"code": "mg"
						},
						"denominator": {
							"value": 1,
							"unit": "tablet",
							"system": "http://unitsofmeasure.org",
							"code": "1"
						}
					}
				}
			],
			"batch": {
				"lotNumber": "BN-2026-4521",
				"expirationDate": "2028-06-30"
			}
		},
		{
			"resourceType": "Condition",
			"id": "c3d5e7f9-1a2b-4c3d-8e4f-5a6b7c8d9e0f",
			"meta": {
				"profile": [
					"https://nshr-uat.sha.go.ke/fhir/StructureDefinition/ke-condition"
				],
				"security": [
					{
						"system": "http://terminology.hl7.org/CodeSystem/v3-Confidentiality",
						"code": "N",
						"display": "Normal"
					}
				]
			},
			"identifier": [
				{
					"system": "https://nshr-uat.sha.go.ke/fhir/NamingSystem/condition-identifier",
					"value": "COND-2026-00301"
				}
			],
			"clinicalStatus": {
				"coding": [
					{
						"system": "http://terminology.hl7.org/CodeSystem/condition-clinical",
						"code": "active",
						"display": "Active"
					}
				]
			},
			"verificationStatus": {
				"coding": [
					{
						"system": "http://terminology.hl7.org/CodeSystem/condition-ver-status",
						"code": "confirmed",
						"display": "Confirmed"
					}
				]
			},
			"category": [
				{
					"coding": [
						{
							"system": "http://terminology.hl7.org/CodeSystem/condition-category",
							"code": "problem-list-item",
							"display": "Problem List Item"
						}
					]
				}
			],
			"severity": {
				"coding": [
					{
						"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/condition-severity-cs",
						"code": "moderate",
						"display": "Moderate"
					}
				]
			},
			"code": {
				"coding": [
					{
						"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/icd11-codes-cs",
						"code": "5A11",
						"display": "insulin resistant diabetes"
					}
				],
				"text": "Insulin resistant diabetes (Type 2)"
			},
			"subject": {
				"reference": "Patient/CR71830534XXXX-2"
			},
			"encounter": {
				"reference": "Encounter/ENC-2026-06-26-001"
			},
			"onsetDateTime": "2022-08-15",
			"recordedDate": "2026-01-20",
			"recorder": {
				"reference": "Practitioner/PUID-0000443-3"
			},
			"asserter": {
				"reference": "Practitioner/PUID-0000443-3"
			},
			"stage": [
				{
					"summary": {
						"coding": [
							{
								"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/condition-stage-cs",
								"code": "stage-ii",
								"display": "Stage II"
							}
						]
					}
				}
			],
			"note": [
				{
					"text": "Patient diagnosed with insulin resistant (Type 2) diabetes. On oral hypoglycaemic therapy. HbA1c 8.2% at last review."
				}
			]
		},
		{
			"resourceType": "Procedure",
			"id": "d4e6f8a0-2b3c-4d5e-9f6a-7b8c9d0e1f2a",
			"meta": {
				"profile": [
					"https://nshr-uat.sha.go.ke/fhir/StructureDefinition/ke-procedure"
				],
				"security": [
					{
						"system": "http://terminology.hl7.org/CodeSystem/v3-Confidentiality",
						"code": "N",
						"display": "Normal"
					}
				]
			},
			"status": "completed",
			"code": {
				"coding": [
					{
						"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/procedure-code-cs",
						"code": "VACCINATION",
						"display": "Vaccination"
					}
				],
				"text": "Vaccination"
			},
			"subject": {
				"reference": "Patient/CR71830534XXXX-2"
			},
			"encounter": {
				"reference": "Encounter/ENC-2026-06-26-001"
			},
			"performedDateTime": "2026-03-26T08:30:00Z",
			"performer": [
				{
					"actor": {
						"reference": "Practitioner/PUID-0000443-3"
					}
				}
			],
			"location": {
				"reference": "Location/consultation-room-1"
			}
		},
		{
			"resourceType": "MedicationAdministration",
			"id": "e5f7a9b1-3c4d-4e5f-8a6b-9c0d1e2f3a4b",
			"meta": {
				"profile": [
					"https://nshr-uat.sha.go.ke/fhir/StructureDefinition/ke-medication-administration"
				],
				"security": [
					{
						"system": "http://terminology.hl7.org/CodeSystem/v3-Confidentiality",
						"code": "N",
						"display": "Normal"
					}
				]
			},
			"status": "completed",
			"medicationCodeableConcept": {
				"coding": [
					{
						"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/generic-products-cs",
						"code": "GE10002",
						"display": "Metformin 500 mg Oral Tablet"
					}
				],
				"text": "Metformin 500 mg Oral Tablet"
			},
			"subject": {
				"reference": "Patient/CR71830534XXXX-2"
			},
			"context": {
				"reference": "Encounter/ENC-2026-06-26-001"
			},
			"performer": [
				{
					"actor": {
						"reference": "Practitioner/PUID-0000443-3"
					}
				}
			],
			"effectiveDateTime": "2026-03-26T14:00:00Z",
			"dosage": {
				"route": {
					"coding": [
						{
							"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/med-admin-route-cs",
							"code": "RT10025",
							"display": "Oral"
						}
					]
				},
				"method": {
					"coding": [
						{
							"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/route-of-administration-cs",
							"code": "RT10025",
							"display": "Oral"
						}
					]
				},
				"dose": {
					"value": 500,
					"unit": "mg",
					"system": "http://unitsofmeasure.org",
					"code": "mg"
				}
			}
		},
		{
			"resourceType": "ServiceRequest",
			"id": "16d1d5b3-72d3-4027-b7d4-70c2ca478fc7",
			"meta": {
				"profile": [
					"https://nshr-uat.sha.go.ke/fhir/StructureDefinition/ke-servicerequest"
				],
				"security": [
					{
						"system": "http://terminology.hl7.org/CodeSystem/v3-Confidentiality",
						"code": "N",
						"display": "Normal"
					}
				]
			},
			"status": "active",
			"intent": "order",
			"priority": "routine",
			"code": {
				"coding": [
					{
						"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/servicerequest-codes",
						"code": "ent-referral",
						"display": "ENT Referral"
					}
				]
			},
			"subject": {
				"reference": "Patient/CR71830534XXXX-2"
			},
			"encounter": {
				"reference": "Encounter/ENC-2026-06-26-001"
			},
			"requester": {
				"reference": "Organization/FID-47-108426-5"
			},
			"performer": [
				{
					"reference": "Organization/FID-20-114825-1"
				}
			],
			"locationReference": [
				{
					"reference": "Location/LOC-ENT-CLINIC-002"
				}
			],
			"note": [
				{
					"text": "Patient requires specialist ENT review. Please see attached referral letter."
				}
			]
		},
		{
			"resourceType": "AllergyIntolerance",
			"id": "f6a8b0c2-4d5e-4f6a-9b7c-0d1e2f3a4b5c",
			"meta": {
				"profile": [
					"https://nshr-uat.sha.go.ke/fhir/StructureDefinition/ke-allergy-intolerance"
				]
			},
			"identifier": [
				{
					"system": "https://nshr-uat.sha.go.ke/fhir/NamingSystem/allergy-identifier",
					"value": "ALG-2026-00045"
				}
			],
			"clinicalStatus": {
				"coding": [
					{
						"system": "http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical",
						"code": "active",
						"display": "Active"
					}
				]
			},
			"verificationStatus": {
				"coding": [
					{
						"system": "http://terminology.hl7.org/CodeSystem/allergyintolerance-verification",
						"code": "confirmed",
						"display": "Confirmed"
					}
				]
			},
			"type": "allergy",
			"category": ["medication"],
			"criticality": "high",
			"code": {
				"coding": [
					{
						"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/active-components-cs",
						"code": "AC10686",
						"display": "Penicillin V potassium"
					}
				],
				"text": "Penicillin V potassium"
			},
			"patient": {
				"reference": "Patient/CR71830534XXXX-2"
			},
			"encounter": {
				"reference": "Encounter/ENC-2026-06-26-001"
			},
			"onsetDateTime": "2019-03-10",
			"recordedDate": "2026-01-15",
			"recorder": {
				"reference": "Practitioner/PUID-0000443-3"
			},
			"asserter": {
				"reference": "Patient/CR71830534XXXX-2"
			},
			"lastOccurrence": "2025-11-02",
			"note": [
				{
					"text": "Patient reported severe reaction after oral penicillin course. Avoid all penicillin-class antibiotics."
				}
			],
			"reaction": [
				{
					"substance": {
						"coding": [
							{
								"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/active-components-cs",
								"code": "AC10686",
								"display": "Penicillin V potassium"
							}
						],
						"text": "Penicillin V potassium"
					},
					"manifestation": [
						{
							"coding": [
								{
									"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/manifestation-cs",
									"code": "DYSPNOEA",
									"display": "Dyspnoea"
								}
							]
						},
						{
							"coding": [
								{
									"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/manifestation-cs",
									"code": "CHEST-PAIN",
									"display": "Chest pain"
								}
							]
						}
					],
					"description": "Anaphylactic reaction with dyspnoea and chest pain within 30 minutes of oral dose.",
					"onset": "2019-03-10T14:30:00+03:00",
					"severity": "severe",
					"exposureRoute": {
						"coding": [
							{
								"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/route-of-administration-cs",
								"code": "RT10025",
								"display": "Oral"
							}
						]
					}
				}
			]
		},
		{
			"resourceType": "MedicationRequest",
			"id": "MEDRX-2026-06-28-001",
			"meta": {
				"profile": [
					"https://nshr-uat.sha.go.ke/fhir/StructureDefinition/ke-medication-request"
				],
				"security": [
					{
						"system": "http://terminology.hl7.org/CodeSystem/v3-Confidentiality",
						"code": "N",
						"display": "Normal"
					}
				]
			},
			"identifier": [
				{
					"system": "https://nshr-uat.sha.go.ke/fhir/NamingSystem/medication-request-id",
					"value": "MEDRX-2026-06-28-001"
				}
			],
			"status": "active",
			"intent": "order",
			"category": [
				{
					"coding": [
						{
							"system": "http://terminology.hl7.org/CodeSystem/medicationrequest-category",
							"code": "outpatient",
							"display": "Outpatient"
						}
					]
				}
			],
			"medicationCodeableConcept": {
				"coding": [
					{
						"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/generic-products-cs",
						"code": "GE10160",
						"display": "Amoxicillin 500 mg Oral Capsule"
					}
				],
				"text": "Amoxicillin 500 mg Oral Capsule"
			},
			"subject": {
				"reference": "Patient/CR71830534XXXX-2"
			},
			"encounter": {
				"reference": "Encounter/ENC-2026-06-26-001"
			},
			"requester": {
				"reference": "Practitioner/PUID-0000443-3"
			},
			"authoredOn": "2026-06-19",
			"dosageInstruction": [
				{
					"text": "Take one capsule three times daily for 7 days",
					"timing": {
						"repeat": {
							"frequency": 3,
							"period": 1,
							"periodUnit": "d"
						}
					},
					"route": {
						"coding": [
							{
								"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/route-of-administration-cs",
								"code": "RT10025",
								"display": "Oral"
							}
						]
					},
					"doseAndRate": [
						{
							"doseQuantity": {
								"value": 500,
								"unit": "mg",
								"system": "http://unitsofmeasure.org",
								"code": "mg"
							}
						}
					]
				}
			],
			"dispenseRequest": {
				"quantity": {
					"value": 21,
					"unit": "capsule"
				},
				"expectedSupplyDuration": {
					"value": 7,
					"unit": "days",
					"system": "http://unitsofmeasure.org",
					"code": "d"
				}
			}
		},
		{
			"resourceType": "MedicationDispense",
			"id": "a7b9c1d3-5e6f-4a7b-8c9d-1e2f3a4b5c6d",
			"meta": {
				"profile": [
					"https://nshr-uat.sha.go.ke/fhir/StructureDefinition/ke-medication-dispense"
				],
				"security": [
					{
						"system": "http://terminology.hl7.org/CodeSystem/v3-Confidentiality",
						"code": "N",
						"display": "Normal"
					}
				]
			},
			"status": "completed",
			"type": {
				"coding": [
					{
						"system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
						"code": "FF",
						"display": "First Fill"
					}
				]
			},
			"medicationCodeableConcept": {
				"coding": [
					{
						"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/generic-products-cs",
						"code": "GE10002",
						"display": "Metformin 500 mg Oral Tablet"
					}
				]
			},
			"subject": {
				"reference": "Patient/CR71830534XXXX-2"
			},
			"context": {
				"reference": "Encounter/ENC-2026-06-26-001"
			},
			"location": {
				"reference": "Location/LOC-PHARMACY-001"
			},
			"authorizingPrescription": [
				{
					"reference": "MedicationRequest/MEDRX-2026-06-28-001"
				}
			],
			"performer": [
				{
					"actor": {
						"reference": "Practitioner/PUID-0000443-3"
					}
				}
			],
			"quantity": {
				"value": 21,
				"unit": "capsule",
				"system": "http://unitsofmeasure.org",
				"code": "1"
			},
			"dosageInstruction": [
				{
					"additionalInstruction": [
						{
							"coding": [
								{
									"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/additional-instruction-cs",
									"code": "TAKE-WITH-OR-AFTER-FOOD",
									"display": "Take with or after food"
								}
							]
						}
					],
					"site": {
						"coding": [
							{
								"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/approach-site-cs",
								"code": "ORAL-CAVITY",
								"display": "Oral cavity"
							}
						]
					},
					"route": {
						"coding": [
							{
								"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/route-of-administration-cs",
								"code": "RT10025",
								"display": "Oral"
							}
						]
					},
					"method": {
						"coding": [
							{
								"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/route-of-administration-cs",
								"code": "RT10025",
								"display": "Oral"
							}
						]
					}
				}
			],
			"whenHandedOver": "2026-03-26T10:15:00Z"
		}
	]
}
```

</details>

### Response `200`: bundle accepted

| Field         | Type   | Description               |
| ------------- | ------ | ------------------------- |
| `mediator_id` | string | The submitted bundle `id` |
| `message`     | string | Outcome message from DHA  |
| `status`      | string | Outcome status from DHA   |

Example from the live page:

```json
{
	"status": "success",
	"message": "Bundle received and queued for processing. Please use the bundle resource ids to track processing status.",
	"mediator_id": "07c06203-d3a0-4126-a4a1-4f24c97158de"
}
```

### Errors

| Status | Meaning                                                                                |
| ------ | -------------------------------------------------------------------------------------- |
| `400`  | Validation failed, e.g. missing `Bundle.id`, missing `resourceType` or malformed entry |
| `401`  | Invalid or missing authentication token                                                |
| `403`  | Tenant context required                                                                |
| `500`  | Upstream failure                                                                       |

---

## 2. Fetch patient records from the SHR

`GET /shr/patient-records`

Retrieves a patient's clinical records. The DHA FHIR search result is passed through unchanged, and any extra FHIR search parameters are forwarded as they are.

### Headers

| Header            | Required | Description                                                                    |
| ----------------- | -------- | ------------------------------------------------------------------------------ |
| `X-Consent-Token` | Yes      | Per-visit consent token, issued on verification or refreshed for an open visit |
| `Accept`          | No       | `application/fhir+json` (default) or `application/json`                        |

### Query parameters

| Name              | Type   | Required | Description                                                                                 |
| ----------------- | ------ | -------- | ------------------------------------------------------------------------------------------- |
| `cr_id`           | string | Yes      | Patient's Client Registry (CR) id                                                           |
| `practitioner_id` | string | Yes      | Health Worker Registry id of the requester                                                  |
| `resources`       | string | Yes      | Comma-separated resource types (see the accepted types in section 1). Fewer types is faster |
| `_id`             | string | No       | Filter to one resource by FHIR logical id                                                   |
| `page_token`      | string | No       | Token from a previous response. Omit for the first page                                     |

### Example request

_Built from the parameter list; the source has no valid example for this endpoint._

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/patient-records?cr_id=<cr_id>&practitioner_id=<practitioner_id>&resources=Observation,Condition' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Consent-Token: <X-Consent-Token>' \
  --header 'Accept: application/fhir+json'
```

### Errors

| Status | Meaning                                                                  |
| ------ | ------------------------------------------------------------------------ |
| `400`  | Missing identifiers or consent token                                     |
| `401`  | Invalid or missing authentication token                                  |
| `403`  | Consent token invalid or expired (refresh it), or tenant context missing |
| `404`  | Patient not found                                                        |
| `500`  | Upstream failure                                                         |

---

## 3. Query patient observations (FHIR)

`GET /shr/Observation`

Returns a FHIR `searchset` bundle of one patient's observations, with a stable pagination token. Use it when patient-records returns too much.

### Headers

| Header            | Required | Description                                                                    |
| ----------------- | -------- | ------------------------------------------------------------------------------ |
| `X-Consent-Token` | Yes      | Per-visit consent token, issued on verification or refreshed for an open visit |
| `X-PUID`          | Yes      | Practitioner Unique Identifier of the requesting clinician                     |

### Query parameters

| Name         | Type   | Required | Description                                         |
| ------------ | ------ | -------- | --------------------------------------------------- |
| `subject`    | string | Yes      | Patient's CR id (FHIR `subject` reference)          |
| `page_token` | string | No       | Token from the `next` link. Omit for the first page |

### Example request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/Observation?subject=<subject>' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Consent-Token: <X-Consent-Token>' \
  --header 'X-PUID: <X-PUID>'
```

### Example response `200`

```json
{
	"resourceType": "Bundle",
	"type": "searchset",
	"total": 15,
	"entry": [
		{
			"resource": {
				"resourceType": "Observation",
				"id": "obs-12345",
				"meta": {
					"versionId": "1",
					"lastUpdated": "2026-06-26T08:35:00Z",
					"profile": [
						"https://nshr-uat.sha.go.ke/fhir/StructureDefinition/ke-observation"
					],
					"security": [
						{
							"system": "http://terminology.hl7.org/CodeSystem/v3-Confidentiality",
							"code": "N",
							"display": "Normal"
						}
					]
				},
				"status": "final"
			},
			"search": {
				"mode": "match"
			}
		}
	],
	"link": [
		{
			"relation": "next",
			"url": "https://shr.sha.go.ke?page_token=Bnm8Qm7w4Sngv-4W_GpOfrNn"
		}
	]
}
```

### Errors

| Status | Meaning                                                                     |
| ------ | --------------------------------------------------------------------------- |
| `400`  | Missing subject, consent token or PUID, or token not valid for this patient |
| `401`  | Invalid or missing authentication token                                     |
| `403`  | Tenant context required                                                     |
| `500`  | Upstream failure                                                            |

---

## 4. Query referrals (FHIR)

`GET /shr/ServiceRequest`

Returns a FHIR `searchset` bundle of `ServiceRequest` resources. Filter by `performer:Organization` for referrals sent to you, or `requester:Organization` for referrals you raised. Referrals are written as `ServiceRequest` entries in a submitted bundle.

The description says this query is **not** scoped by a per-visit consent token, but the header list marks the token as required.

### Headers

| Header            | Required | Description                                                                    |
| ----------------- | -------- | ------------------------------------------------------------------------------ |
| `X-Consent-Token` | Yes      | Per-visit consent token, issued on verification or refreshed for an open visit |

### Query parameters

| Name                     | Type          | Required | Description                                                                         |
| ------------------------ | ------------- | -------- | ----------------------------------------------------------------------------------- |
| `performer:Organization` | string        | No       | FR code of the receiving organisation. `performer:Practitioner` also works          |
| `requester:Organization` | string        | No       | FR code of the sending organisation. `requester:Practitioner` also works            |
| `status`                 | string (enum) | No       | `draft`, `active`, `on-hold`, `revoked`, `completed`, `entered-in-error`, `unknown` |
| `count`                  | integer       | No       | Referrals per page                                                                  |
| `page_token`             | string        | No       | Token from the `next` link                                                          |

### Example request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/ServiceRequest' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Consent-Token: <X-Consent-Token>'
```

### Example response `200`

```json
{
	"resourceType": "Bundle",
	"type": "searchset",
	"total": 1,
	"entry": [
		{
			"resource": {
				"resourceType": "ServiceRequest",
				"id": "48752cdf5cb3c748-ktn2",
				"meta": {
					"versionId": "13",
					"lastUpdated": "2026-08-01T12:04:47.044790559Z",
					"profile": [
						"https://nshr-uat.sha.go.ke/fhir/StructureDefinition/ke-servicerequest"
					],
					"security": [
						{
							"system": "http://terminology.hl7.org/CodeSystem/v3-Confidentiality",
							"code": "R",
							"display": "Restricted"
						}
					]
				},
				"identifier": [
					{
						"system": "https://nshr-uat.sha.go.ke/fhir/identifier/service-request-id",
						"value": "48752cdf5cb3c748-ktn2"
					}
				],
				"status": "active",
				"intent": "order",
				"category": [
					{
						"coding": [
							{
								"system": "http://snomed.info/sct",
								"code": "306206005",
								"display": "Referral to service"
							}
						],
						"text": "Interfacility Transfer Referral"
					}
				],
				"priority": "routine",
				"code": {
					"coding": [
						{
							"system": "http://snomed.info/sct",
							"code": "306206005",
							"display": "Referral to service"
						}
					],
					"text": "Nursing services"
				},
				"subject": {
					"reference": "Patient/CR5842295663451-5"
				},
				"encounter": {
					"reference": "Encounter/e53c19663657f17d-ktn"
				},
				"occurrenceDateTime": "2026-08-02T00:00:00+03:00",
				"authoredOn": "2026-07-30T00:00:00+03:00",
				"requester": {
					"reference": "Organization/FID-17-107960-0",
					"display": "CATHOLIC DISPENSARY KATHONZWENI"
				},
				"performer": [
					{
						"reference": "Organization/FID-17-116073-1",
						"display": "KATHONZWENI HEALTH CENTRE"
					}
				],
				"reasonCode": [
					{
						"coding": [
							{
								"system": "https://nshr-uat.sha.go.ke/fhir/CodeSystem/icd11-codes-cs",
								"code": "1B1Z",
								"display": "Tuberculosis, unspecified"
							}
						],
						"text": "testing referrals"
					}
				],
				"note": [
					{
						"text": "testing referrals"
					}
				]
			},
			"search": {
				"mode": "match"
			}
		}
	],
	"link": [
		{
			"relation": "next",
			"url": "https://shr.sha.go.ke?page_token=Bnm8Qm7w4Sngv-4W_GpOfrNn"
		}
	]
}
```

### Errors

| Status | Meaning                                 |
| ------ | --------------------------------------- |
| `400`  | Bad request (see example)               |
| `401`  | Invalid or missing authentication token |
| `403`  | Tenant context required                 |
| `500`  | Upstream failure                        |

Example `400` as given in the source:

```json
{
	"error": "Bad Request",
	"message": "consent_id path parameter is required",
	"trace_id": "4bf92f3577b34da6a3ce929d0e0e4736"
}
```

---

## 5. Get SHR resource security labels

`GET /shr/resource-labels`

Returns the security labels DHA supports for a resource type and/or code. Labels drive what a consent grants access to, so read them before building a consent request or interpreting records.

**At least one of `resource_name` or `code` is required.**

### Headers

| Header            | Required | Description                                                                    |
| ----------------- | -------- | ------------------------------------------------------------------------------ |
| `X-Consent-Token` | Yes      | Per-visit consent token, issued on verification or refreshed for an open visit |

### Query parameters

| Name            | Type   | Required    | Description        |
| --------------- | ------ | ----------- | ------------------ |
| `resource_name` | string | Conditional | FHIR resource type |
| `code`          | string | Conditional | Specific code      |

### Example request

_Built from the parameter list; the source example pointed at the referrals endpoint._

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/resource-labels?resource_name=Condition' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Consent-Token: <X-Consent-Token>'
```

### Response `200`

The live page lists `data`, `message`, `pagination`, `status` and `status_code`. No valid example is available.

### Errors

| Status | Meaning                                     |
| ------ | ------------------------------------------- |
| `400`  | Neither `resource_name` nor `code` provided |
| `401`  | Invalid or missing authentication token     |
| `403`  | Tenant context required                     |
| `500`  | Upstream failure                            |

---

## 6. Get the SHR security label catalogue

`GET /shr/security-labels`

Returns every security and confidentiality label the SHR recognises. Read it once and cache it.

- **Confidentiality** (HL7 v3 Confidentiality): `N` (normal), `R` (restricted).
- **Sensitivity** (HL7 v3 ActCode): `HIV`, `PSY`, `SUD`, `STD`, `SEX`, `PRG`, `GDIS`, `CRITINN`, `FININF`.
- A restricted resource carries `R` plus the sensitivity label that explains it.

### Headers

| Header            | Required | Description                                                                    |
| ----------------- | -------- | ------------------------------------------------------------------------------ |
| `X-Consent-Token` | Yes      | Per-visit consent token, issued on verification or refreshed for an open visit |

### Example request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/shr/security-labels' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Consent-Token: <X-Consent-Token>'
```

### Example response `200`

```json
{
	"status": "success",
	"message": "Security labels fetched successfully",
	"status_code": 200,
	"data": [
		{
			"label": "SEX",
			"display": "Sexuality/Reproductive Health",
			"system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
			"description": "Sexuality and reproductive health conditions, related observations",
			"sensitivity_level": "Restricted"
		},
		{
			"label": "SUD",
			"display": "Substance Use Disorder",
			"system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
			"description": "Substance use disorder conditions, medications, related observations",
			"sensitivity_level": "Restricted"
		},
		{
			"label": "STD",
			"display": "Sexually Transmitted Disease",
			"system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
			"description": "Sexually transmitted disease conditions, related observations",
			"sensitivity_level": "Restricted"
		},
		{
			"label": "GDIS",
			"display": "Genetic Disease",
			"system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
			"description": "Genetic / hereditary disease conditions, related observations",
			"sensitivity_level": "Restricted"
		},
		{
			"label": "FININF",
			"display": "Financial",
			"system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
			"description": "Claims, invoices, coverage, billing data",
			"sensitivity_level": "Restricted"
		},
		{
			"label": "PRG",
			"display": "Pregnancy",
			"system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
			"description": "Pregnancy conditions, related observations",
			"sensitivity_level": "Restricted"
		},
		{
			"label": "CRITINN",
			"display": "Viral Epidemic",
			"system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
			"description": "Outbreak-classified conditions (e.g., Ebola)",
			"sensitivity_level": "Restricted"
		},
		{
			"label": "PSY",
			"display": "Mental Health",
			"system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
			"description": "Psychiatric diagnoses, mental health care plans",
			"sensitivity_level": "Restricted"
		},
		{
			"label": "HIV",
			"display": "HIV/AIDS",
			"system": "http://terminology.hl7.org/CodeSystem/v3-ActCode",
			"description": "HIV-related observations, conditions, care plans",
			"sensitivity_level": "Restricted"
		},
		{
			"label": "R",
			"display": "Restricted",
			"system": "http://terminology.hl7.org/CodeSystem/v3-Confidentiality",
			"description": "Sensitive data - access limited by role and context. When used, should be combined with other labels whose sensitivity is 'Restricted'",
			"sensitivity_level": "Restricted"
		},
		{
			"label": "N",
			"display": "Normal",
			"system": "http://terminology.hl7.org/CodeSystem/v3-Confidentiality",
			"description": "Standard clinical data - accessible to the care team",
			"sensitivity_level": "Normal"
		}
	],
	"pagination": {
		"current_page": 1,
		"per_page": 20,
		"total_count": 11,
		"total_pages": 1
	}
}
```

### Errors

| Status | Meaning                                 |
| ------ | --------------------------------------- |
| `401`  | Invalid or missing authentication token |
| `403`  | Tenant context required                 |
| `500`  | Upstream failure                        |

---

## Documentation issues to confirm

- **Consent token:** marked required on `/shr/ServiceRequest`, `/shr/resource-labels` and `/shr/security-labels`. For referrals this contradicts the endpoint's own description.
- **Referral `400` example:** mentions a `consent_id` path parameter, which this endpoint does not have.
- **Bundle example, prescription mismatch:** the `MedicationDispense` is for Metformin, but its `authorizingPrescription` is the Amoxicillin `MedicationRequest`. Do not copy this pattern.
- **Bundle example, dates:** the `Encounter` starts on 2026-03-25, while its id and the `Observation` are dated 2026-06-26.
- **Bundle example, EpisodeOfCare:** it is referenced but not included in the bundle. Use the one belonging to your visit.
