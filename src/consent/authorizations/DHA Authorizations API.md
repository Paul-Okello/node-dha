# DHA AfyaConnect: Consent Authorizations API

Source: [AfyaConnect developer portal](https://afyaconnect.dha.go.ke/hie-api/consent/authorizations)

Base URL (UAT): `https://ilm-dev.dha.go.ke/uat-middleware/api/v1`

## Contents

1. [Create a new authorization (OTP or biometrics)](#1-create-a-new-authorization-otp-or-biometrics)
2. [Retrieve an existing authorization](#2-retrieve-an-existing-authorization)
3. [Reject a pending biometrics authorization](#3-reject-a-pending-biometrics-authorization)

---

## 1. Create a new authorization (OTP or biometrics)

`POST https://ilm-dev.dha.go.ke/uat-middleware/api/v1/claims/authorize`

### Explanation

Creates an authorization by capturing patient consent, either by OTP (standard outpatient and inpatient consent) or by biometrics (eKYC or fingerprint, when the facility has a registered hardware agent). The body is a `oneOf` with three variants: OTP, Biometrics and Minors Biometrics.

### Headers

| Header          | Required              | Description        |
| --------------- | --------------------- | ------------------ |
| `Authorization` | Yes                   | `Bearer <token>`   |
| `Content-Type`  | Where there is a body | `application/json` |

### Request body (OTP variant)

| Field           | Type     | Required | Notes                                                    |
| --------------- | -------- | -------- | -------------------------------------------------------- |
| `patient_id`    | string   | Yes      | Client Registry ID, from the Patient Search API          |
| `service_type`  | enum     | Yes      | `OUTPATIENT`, `INPATIENT`                                |
| `otp`           | string   | Yes      | One-time password sent to the patient's registered phone |
| `interventions` | string[] | Yes      | Intervention codes for the visit's services              |

**Other variants:** the Biometrics variant requires `agent_id`, `authorizing_device_os`, `ekyc_provider_id` and 9 more fields. The Minors Biometrics variant requires `interventions`, `is_biometrics_discharge_authorization`, `is_emergency` and 5 more. The full property lists were not retrievable.

### Sample request

```bash
curl --request POST \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/claims/authorize' \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --data '{
  "patient_id": "CR2594484249725-2",
  "service_type": "OUTPATIENT",
  "otp": "123456",
  "interventions": [
    "string"
  ]
}'
```

### Responses

| Status | Meaning                            | Body                                                                                 |
| ------ | ---------------------------------- | ------------------------------------------------------------------------------------ |
| 200    | Authorization created successfully | See below                                                                            |
| 400    | Bad request (validation failed)    | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 403    | Forbidden                          | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 500    | Server error                       | Not captured: DHA's page lists this status but its example body was not retrievable. |

#### 200 fields

| Field                                | Type     |
| ------------------------------------ | -------- |
| `authCode`                           | string   |
| `authorizationReason`                | string   |
| `authorizationType`                  | string[] |
| `authorizingDeviceOs`                | string   |
| `beneficiary`                        | integer  |
| `beneficiaryCode`                    | string   |
| `beneficiaryJoinDate`                | string   |
| `beneficiaryName`                    | string   |
| `beneficiaryNumber`                  | string   |
| `beneficiaryScheme`                  | string   |
| `benefitType`                        | string   |
| `biometricMatchLogId`                | string   |
| `created_by`                         | string   |
| `dateAuthorized`                     | string   |
| `ekycToken`                          | string   |
| `endDate`                            | string   |
| `expiry`                             | string   |
| `guardian`                           | integer  |
| `guid`                               | string   |
| `id`                                 | integer  |
| `isBiometricsDischargeAuthorization` | boolean  |
| `isComplete`                         | boolean  |
| `isElective`                         | boolean  |
| `isEmergency`                        | boolean  |
| `isOpen`                             | boolean  |
| `label`                              | string   |
| `needsPreauth`                       | boolean  |
| `notes`                              | string   |
| `overallPreauthFinalised`            | boolean  |
| `parentAuthorization`                | integer  |
| `parentType`                         | string   |
| `provider`                           | integer  |
| `providerFid`                        | string   |
| `providerName`                       | string   |
| `requestedBy`                        | string   |
| `sessionType`                        | string   |
| `shaGuid`                            | string   |
| `shaVerificationRequest`             | object   |
| `shaVerificationRequestId`           | string   |
| `status`                             | string   |
| `token`                              | string   |
| `updated_by`                         | string   |
| `workStationId`                      | string   |

#### 200 sample (placeholder values, as published)

```json
{
	"authCode": "authCode",
	"authorizationReason": "authorizationReason",
	"authorizationType": ["string"],
	"authorizingDeviceOs": "authorizingDeviceOs",
	"beneficiary": 0,
	"beneficiaryCode": "beneficiaryCode",
	"beneficiaryJoinDate": "beneficiaryJoinDate",
	"beneficiaryName": "beneficiaryName",
	"beneficiaryNumber": "beneficiaryNumber",
	"beneficiaryScheme": "beneficiaryScheme",
	"benefitType": "benefitType",
	"biometricMatchLogId": "biometricMatchLogId",
	"created_by": "created_by",
	"dateAuthorized": "dateAuthorized",
	"ekycToken": "ekycToken",
	"endDate": "endDate",
	"expiry": "expiry",
	"guardian": 0,
	"guid": "guid",
	"id": 0,
	"isBiometricsDischargeAuthorization": true,
	"isComplete": true,
	"isElective": true,
	"isEmergency": true,
	"isOpen": true,
	"label": "label",
	"needsPreauth": true,
	"notes": "notes",
	"overallPreauthFinalised": true,
	"parentAuthorization": 0,
	"parentType": "parentType",
	"provider": 0,
	"providerFid": "providerFid",
	"providerName": "providerName",
	"requestedBy": "requestedBy",
	"sessionType": "sessionType",
	"shaGuid": "shaGuid",
	"shaVerificationRequest": {
		"embedExpiry": 0,
		"embededToken": "embededToken",
		"requestId": "requestId",
		"requestUrl": "requestUrl"
	},
	"shaVerificationRequestId": "shaVerificationRequestId",
	"status": "status",
	"token": "token",
	"updated_by": "updated_by",
	"workStationId": "workStationId"
}
```

---

## 2. Retrieve an existing authorization

`GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/claims/authorizations`

### Explanation

Looks up authorizations. Supply one of the three identifiers.

### Headers

| Header               | Required                     | Description                 |
| -------------------- | ---------------------------- | --------------------------- |
| `Authorization`      | Yes                          | `Bearer <token>`            |
| `X-Facility-Id`      | With a service-account token | Facility Registry code      |
| `X-Facility-Id-Type` | No                           | Only `fr-code` is supported |

### Query parameters

| Name         | Type   | Required     | Description        |
| ------------ | ------ | ------------ | ------------------ |
| `token`      | string | One of three | Consent token      |
| `patient_id` | string | One of three | Beneficiary ID     |
| `guid`       | string | One of three | Authorization GUID |

### Sample request

No body.

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/claims/authorizations?token=<consent_token>' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Facility-Id: <FR code>' \
  --header 'X-Facility-Id-Type: fr-code'
```

### Responses

| Status | Meaning                               | Body                                                                                 |
| ------ | ------------------------------------- | ------------------------------------------------------------------------------------ |
| 200    | Authorizations retrieved successfully | See below                                                                            |
| 400    | Bad request (validation failed)       | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 403    | Forbidden                             | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 500    | Server error                          | Not captured: DHA's page lists this status but its example body was not retrievable. |

**200 body:** DHA's page gives no fields or sample for this response. It is presumably the same authorization object as endpoint 1, but that is unconfirmed.

---

## 3. Reject a pending biometrics authorization

`POST https://ilm-dev.dha.go.ke/uat-middleware/api/v1/claims/authorizations/{consent_token}/reject`

### Explanation

Rejects an authorization stuck in `PENDING`, usually because the biometric capture timer expired before a fingerprint was taken. While it is pending, prints cannot be matched and a new authorization cannot be created for the same context, so this is the recovery step.

### Headers

| Header               | Required                     | Description                 |
| -------------------- | ---------------------------- | --------------------------- |
| `Authorization`      | Yes                          | `Bearer <token>`            |
| `X-Facility-Id`      | With a service-account token | Facility Registry code      |
| `X-Facility-Id-Type` | No                           | Only `fr-code` is supported |

### Path parameter

| Name            | Type   | Required | Description                                       |
| --------------- | ------ | -------- | ------------------------------------------------- |
| `consent_token` | string | Yes      | Token returned when the authorization was created |

### Sample request

No body.

```bash
curl --request POST \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/claims/authorizations/<consent_token>/reject' \
  --header 'Authorization: Bearer <token>' \
  --header 'X-Facility-Id: <FR code>' \
  --header 'X-Facility-Id-Type: fr-code'
```

### Responses

| Status | Meaning                         | Body                                                                                 |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------ |
| 200    | Authorization rejected          | See below                                                                            |
| 400    | Bad request (validation failed) | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 403    | Forbidden                       | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 500    | Server error                    | Not captured: DHA's page lists this status but its example body was not retrievable. |

**200 body:** one field, `message` (string). No sample is published.

> **Constructed example.** DHA's page did not expose a sample for this; it is built from the documented fields with placeholder values. Check it against the live page before relying on it.

```json
{
	"message": "message"
}
```

A separate DHA process guide says a token matching no authorization gives "Authorization Not Found", without a status code or body.
