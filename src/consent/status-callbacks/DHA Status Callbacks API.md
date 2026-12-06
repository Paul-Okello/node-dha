# DHA AfyaConnect: Status Callbacks API

Source: [AfyaConnect developer portal](https://afyaconnect.dha.go.ke/hie-api/consent/status-callbacks)

Setup order: create a tenant, register an endpoint under it, then register an operation on that endpoint. Deliveries start only after the operation exists.

Base URL (UAT): `https://ilm-dev.dha.go.ke/uat-middleware/api/v1`

## Contents

1. [Create a tenant](#1-create-a-tenant)
2. [Register a callback endpoint](#2-register-a-callback-endpoint)
3. [Register a callback operation](#3-register-a-callback-operation)
4. [List callback endpoints](#4-list-callback-endpoints)
5. [List callback operations](#5-list-callback-operations)
6. [Update a callback endpoint](#6-update-a-callback-endpoint)
7. [Delete a callback endpoint](#7-delete-a-callback-endpoint)
8. [Read a callback operation](#8-read-a-callback-operation)
9. [Update a callback operation](#9-update-a-callback-operation)
10. [Delete a callback operation](#10-delete-a-callback-operation)

---

## 1. Create a tenant

`POST https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants`

### Explanation

Callback setup order: create a tenant, register an endpoint under it, then register an operation on that endpoint. Deliveries start only after the operation exists.

Creates your tenant on the HIE and returns a `tenant_id` used in later paths.

### Headers

| Header          | Required              | Description        |
| --------------- | --------------------- | ------------------ |
| `Authorization` | Yes                   | `Bearer <token>`   |
| `Content-Type`  | Where there is a body | `application/json` |

### Request body

| Field          | Type   | Required | Notes                                                                                  |
| -------------- | ------ | -------- | -------------------------------------------------------------------------------------- |
| `name`         | string | Yes      | Your system's name                                                                     |
| `tenant_code`  | string | Yes      | Unique, lowercase with hyphens, e.g. `ilm-a1-health-hmis`; identifies you in callbacks |
| `type`         | string | No       | Leave as `organization`                                                                |
| `primaryEmail` | email  | No       | Default can stay                                                                       |
| `primaryPhone` | string | No       | International format; default can stay                                                 |

### Sample request

> **Constructed example.** DHA's page did not expose a sample for this; it is built from the documented fields with placeholder values. Check it against the live page before relying on it.

```bash
curl --request POST \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants' \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --data '{
  "name": "My HMIS",
  "tenant_code": "my-hmis",
  "type": "organization"
}'
```

### Responses

| Status | Meaning                         | Body                                                                                 |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------ |
| 200    | Tenant created                  | See below                                                                            |
| 400    | Bad request (validation failed) | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 401    | Missing or invalid token        | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 409    | Conflict (already exists)       | Not captured: DHA's page lists this status but its example body was not retrievable. |

#### 200 fields

`tenant_id`, `name`, `tenant_code`, `type`.

> **Constructed example.** DHA's page did not expose a sample for this; it is built from the documented fields with placeholder values. Check it against the live page before relying on it.

```json
{
	"tenant_id": "tenant_id",
	"name": "My HMIS",
	"tenant_code": "my-hmis",
	"type": "organization"
}
```

---

## 2. Register a callback endpoint

`POST https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/{tenant_id}/endpoints`

### Explanation

Registers the URL the HIE calls when an entity's status changes. One endpoint per entity type (`claim`, `preauth`, `authorization`) per facility.

### Headers

| Header          | Required              | Description        |
| --------------- | --------------------- | ------------------ |
| `Authorization` | Yes                   | `Bearer <token>`   |
| `Content-Type`  | Where there is a body | `application/json` |

### Path parameter

`tenant_id`: the tenant ID. A `tenant_code` is also accepted.

### Request body

| Field              | Type    | Required    | Notes                                                                   |
| ------------------ | ------- | ----------- | ----------------------------------------------------------------------- |
| `auth_type`        | string  | Yes         | `none` is the only value you can set yourself; others need `secret_ref` |
| `base_url`         | string  | Yes         | Absolute URL                                                            |
| `entity_type`      | enum    | Yes         | `claim`, `preauth`, `authorization`                                     |
| `environment`      | enum    | Yes         | `production` or `sandbox`; `prod` is rejected                           |
| `name`             | string  | Yes         | Label, need not be unique                                               |
| `facility_fr_code` | string  | No          | Fallback selector at delivery time                                      |
| `tenant_code`      | string  | No          | Normally your client ID                                                 |
| `headers`          | object  | No          | Routing or tracing only, never credentials                              |
| `secret_ref`       | string  | Conditional | Required when `auth_type` is not `none`; issued by the HIE out of band  |
| `retry_config`     | object  | No          | Defaults apply if omitted                                               |
| `timeout_ms`       | integer | No          | Default 60000                                                           |

### Sample request

> **Constructed example.** DHA's page did not expose a sample for this; it is built from the documented fields with placeholder values. Check it against the live page before relying on it.

```bash
curl --request POST \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/<tenant_id>/endpoints' \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --data '{
  "name": "Claims status",
  "entity_type": "claim",
  "environment": "sandbox",
  "base_url": "https://example.org/callbacks",
  "auth_type": "none"
}'
```

### Responses

| Status | Meaning                         | Body                                                                                 |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------ |
| 201    | Endpoint created                | See below                                                                            |
| 400    | Bad request (validation failed) | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 404    | Not found                       | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 500    | Server error                    | Not captured: DHA's page lists this status but its example body was not retrievable. |

#### 201 body

The endpoint object, including `endpoint_id`, `is_active` and `operations`.

The response field names come from DHA's page text; the types and values below are placeholders.

```json
{
	"endpoint_id": "endpoint_id",
	"tenant_id": "tenant_id",
	"name": "name",
	"entity_type": "claim",
	"environment": "sandbox",
	"base_url": "https://example.org/callbacks",
	"auth_type": "none",
	"headers": {},
	"timeout_ms": 60000,
	"retry_config": {
		"max_attempts": 3
	},
	"is_active": true,
	"operations": [],
	"created_at": "created_at",
	"updated_at": "updated_at"
}
```

---

## 3. Register a callback operation

`POST https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/_/endpoints/{endpoint_id}/operations`

### Explanation

Defines what the HIE does on an endpoint. Nothing is delivered until this succeeds.

### Headers

| Header          | Required              | Description        |
| --------------- | --------------------- | ------------------ |
| `Authorization` | Yes                   | `Bearer <token>`   |
| `Content-Type`  | Where there is a body | `application/json` |

### Path parameters

`endpoint_id` (required). Send the literal `_` in the tenant segment.

### Request body

| Field                  | Type    | Required            | Notes                                                                                                 |
| ---------------------- | ------- | ------------------- | ----------------------------------------------------------------------------------------------------- |
| `action`               | string  | Yes                 | Always `status_changed`                                                                               |
| `method`               | enum    | Yes                 | `GET`, `POST`, `PUT`, `PATCH`, `DELETE`. Use `POST`: `DELETE` passes validation but fails at delivery |
| `name`                 | string  | Yes                 |                                                                                                       |
| `path`                 | string  | Unless override set | Appended to `base_url`                                                                                |
| `path_url_override`    | string  | No                  | Absolute URL replacing `base_url` + `path`                                                            |
| `request_content_type` | string  | No                  | Default `application/json`                                                                            |
| `headers`              | object  | No                  |                                                                                                       |
| `retry_config`         | object  | No                  |                                                                                                       |
| `timeout_ms`           | integer | No                  |                                                                                                       |

### Sample request

> **Constructed example.** DHA's page did not expose a sample for this; it is built from the documented fields with placeholder values. Check it against the live page before relying on it.

```bash
curl --request POST \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/_/endpoints/<endpoint_id>/operations' \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --data '{
  "name": "status-changed",
  "action": "status_changed",
  "method": "POST",
  "path": "/claims/status"
}'
```

### Responses

| Status | Meaning                         | Body                                                                                 |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------ |
| 201    | Operation created               | See below                                                                            |
| 400    | Bad request (validation failed) | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 500    | Server error                    | Not captured: DHA's page lists this status but its example body was not retrievable. |

#### 201 body

The operation object, including `operation_id`.

The response field names come from DHA's page text; the types and values below are placeholders.

```json
{
	"operation_id": "operation_id",
	"id": 0,
	"endpoint_id": "endpoint_id",
	"name": "status-changed",
	"action": "status_changed",
	"method": "POST",
	"path": "/claims/status",
	"path_url_override": null,
	"request_content_type": "application/json",
	"headers": {},
	"timeout_ms": 60000,
	"retry_config": {
		"max_attempts": 3
	},
	"is_active": true,
	"created_at": "created_at",
	"updated_at": "updated_at"
}
```

---

## 4. List callback endpoints

`GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/{tenant_id}/endpoints`

### Explanation

Lists endpoints under a tenant. Returns active records only, so a paused endpoint is absent rather than shown inactive.

### Headers

| Header          | Required | Description      |
| --------------- | -------- | ---------------- |
| `Authorization` | Yes      | `Bearer <token>` |

### Parameters

| Name          | In    | Required | Notes                                                                                 |
| ------------- | ----- | -------- | ------------------------------------------------------------------------------------- |
| `tenant_id`   | path  | Yes      | Tenant ID or `facility_fr_code`. A `tenant_code` returns an empty array, not an error |
| `entity_type` | query | No       | Filter by `claim`, `preauth` or `authorization`                                       |

### Sample request

No body.

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/<tenant_id>/endpoints?entity_type=claim' \
  --header 'Authorization: Bearer <token>'
```

### Responses

| Status | Meaning                         | Body                                                                                 |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------ |
| 200    | Endpoints listed                | See below                                                                            |
| 400    | Bad request (validation failed) | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 500    | Server error                    | Not captured: DHA's page lists this status but its example body was not retrievable. |

**200 body:** presumably an array of endpoint objects; DHA's text does not say so explicitly.

> **Constructed example.** DHA's page did not expose a sample for this; it is built from the documented fields with placeholder values. Check it against the live page before relying on it.

```json
[
	{
		"endpoint_id": "endpoint_id",
		"tenant_id": "tenant_id",
		"name": "name",
		"entity_type": "claim",
		"environment": "sandbox",
		"base_url": "https://example.org/callbacks",
		"auth_type": "none",
		"headers": {},
		"timeout_ms": 60000,
		"retry_config": {
			"max_attempts": 3
		},
		"is_active": true,
		"operations": [],
		"created_at": "created_at",
		"updated_at": "updated_at"
	}
]
```

---

## 5. List callback operations

`GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/{tenant_id}/endpoints/{endpoint_id}/operations`

### Explanation

Lists operations under an endpoint. Active records only; to check a paused operation, read it by `operation_id`.

### Headers

| Header          | Required | Description      |
| --------------- | -------- | ---------------- |
| `Authorization` | Yes      | `Bearer <token>` |

### Parameters

| Name          | In    | Required | Notes                          |
| ------------- | ----- | -------- | ------------------------------ |
| `tenant_id`   | path  | Yes      | Ignored, but must be non-empty |
| `endpoint_id` | path  | Yes      |                                |
| `action`      | query | No       | e.g. `status_changed`          |

### Sample request

No body.

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/_/endpoints/<endpoint_id>/operations?action=status_changed' \
  --header 'Authorization: Bearer <token>'
```

### Responses

| Status | Meaning                         | Body                                                                                 |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------ |
| 200    | Operations listed               | See below                                                                            |
| 400    | Bad request (validation failed) | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 500    | Server error                    | Not captured: DHA's page lists this status but its example body was not retrievable. |

**200 body:** presumably an array of operation objects (unconfirmed).

> **Constructed example.** DHA's page did not expose a sample for this; it is built from the documented fields with placeholder values. Check it against the live page before relying on it.

```json
[
	{
		"operation_id": "operation_id",
		"id": 0,
		"endpoint_id": "endpoint_id",
		"name": "status-changed",
		"action": "status_changed",
		"method": "POST",
		"path": "/claims/status",
		"path_url_override": null,
		"request_content_type": "application/json",
		"headers": {},
		"timeout_ms": 60000,
		"retry_config": {
			"max_attempts": 3
		},
		"is_active": true,
		"created_at": "created_at",
		"updated_at": "updated_at"
	}
]
```

---

## 6. Update a callback endpoint

`PATCH https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/endpoints/{endpoint_id}`

### Explanation

Partial update; omitted fields stay unchanged and an empty body returns 400. `headers` replaces the whole stored map. Set `is_active` to `false` to pause deliveries; a paused endpoint raises no error, it simply receives nothing.

### Headers

| Header          | Required              | Description        |
| --------------- | --------------------- | ------------------ |
| `Authorization` | Yes                   | `Bearer <token>`   |
| `Content-Type`  | Where there is a body | `application/json` |

### Request body (any subset)

`auth_type`, `base_url`, `entity_type`, `environment`, `headers`, `is_active`, `name`, `secret_ref`, `tenant_code`, `timeout_ms`.

### Sample request

> **Constructed example.** DHA's page did not expose a sample for this; it is built from the documented fields with placeholder values. Check it against the live page before relying on it.

```bash
curl --request PATCH \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/endpoints/<endpoint_id>' \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --data '{
  "is_active": false
}'
```

### Responses

| Status | Meaning                         | Body                                                                                 |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------ |
| 200    | Endpoint updated                | See below                                                                            |
| 400    | Bad request (validation failed) | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 404    | Not found                       | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 500    | Server error                    | Not captured: DHA's page lists this status but its example body was not retrievable. |

#### 200 body

The full endpoint object.

The response field names come from DHA's page text; the types and values below are placeholders.

```json
{
	"endpoint_id": "endpoint_id",
	"tenant_id": "tenant_id",
	"name": "name",
	"entity_type": "claim",
	"environment": "sandbox",
	"base_url": "https://example.org/callbacks",
	"auth_type": "none",
	"headers": {},
	"timeout_ms": 60000,
	"retry_config": {
		"max_attempts": 3
	},
	"is_active": true,
	"operations": [],
	"created_at": "created_at",
	"updated_at": "updated_at"
}
```

---

## 7. Delete a callback endpoint

`DELETE https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/endpoints/{endpoint_id}`

### Explanation

Deletes the endpoint and all its operations; deliveries stop immediately. To pause instead, use Update with `is_active: false`.

### Headers

| Header          | Required | Description      |
| --------------- | -------- | ---------------- |
| `Authorization` | Yes      | `Bearer <token>` |

No request body.

### Sample request

```bash
curl --request DELETE \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/endpoints/<endpoint_id>' \
  --header 'Authorization: Bearer <token>'
```

### Responses

| Status | Meaning                         | Body                                                                                 |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------ |
| 200    | Endpoint deleted                | See below                                                                            |
| 400    | Bad request (validation failed) | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 404    | Not found                       | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 500    | Server error                    | Not captured: DHA's page lists this status but its example body was not retrievable. |

#### 200 body

`message` (string) and a `data` object.

> **Constructed example.** DHA's page did not expose a sample for this; it is built from the documented fields with placeholder values. Check it against the live page before relying on it.

```json
{
	"message": "message",
	"data": {}
}
```

---

## 8. Read a callback operation

`GET https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/endpoints/operations/{operation_id}`

### Explanation

Returns one operation, including inactive ones, so it is the quickest way to confirm whether an operation is paused. Does not need the parent endpoint.

### Headers

| Header          | Required | Description      |
| --------------- | -------- | ---------------- |
| `Authorization` | Yes      | `Bearer <token>` |

No request body.

### Sample request

```bash
curl --request GET \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/endpoints/operations/<operation_id>' \
  --header 'Authorization: Bearer <token>'
```

### Responses

| Status | Meaning                         | Body                                                                                 |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------ |
| 200    | Operation returned              | See below                                                                            |
| 400    | Bad request (validation failed) | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 404    | Not found                       | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 500    | Server error                    | Not captured: DHA's page lists this status but its example body was not retrievable. |

#### 200 fields

`action`, `created_at`, `endpoint_id`, `headers`, `id`, `is_active`, `method`, `name`, `operation_id`, `path`, `path_url_override`, `request_content_type`, `retry_config`, `timeout_ms`, `updated_at`.

The response field names come from DHA's page text; the types and values below are placeholders.

```json
{
	"operation_id": "operation_id",
	"id": 0,
	"endpoint_id": "endpoint_id",
	"name": "status-changed",
	"action": "status_changed",
	"method": "POST",
	"path": "/claims/status",
	"path_url_override": null,
	"request_content_type": "application/json",
	"headers": {},
	"timeout_ms": 60000,
	"retry_config": {
		"max_attempts": 3
	},
	"is_active": true,
	"created_at": "created_at",
	"updated_at": "updated_at"
}
```

---

## 9. Update a callback operation

`PATCH https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/endpoints/operations/{operation_id}`

### Explanation

Partial update; an empty body returns 400. `headers` replaces the whole map. Both the endpoint and the operation must be active for anything to be delivered.

### Headers

| Header          | Required              | Description        |
| --------------- | --------------------- | ------------------ |
| `Authorization` | Yes                   | `Bearer <token>`   |
| `Content-Type`  | Where there is a body | `application/json` |

### Request body (any subset)

`action`, `headers`, `is_active`, `method`, `name`, `path`, `path_url_override`, `request_content_type`, `timeout_ms`.

### Sample request

> **Constructed example.** DHA's page did not expose a sample for this; it is built from the documented fields with placeholder values. Check it against the live page before relying on it.

```bash
curl --request PATCH \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/endpoints/operations/<operation_id>' \
  --header 'Authorization: Bearer <token>' \
  --header 'Content-Type: application/json' \
  --data '{
  "is_active": false
}'
```

### Responses

| Status | Meaning                         | Body                                                                                 |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------ |
| 200    | Operation updated               | See below                                                                            |
| 400    | Bad request (validation failed) | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 404    | Not found                       | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 500    | Server error                    | Not captured: DHA's page lists this status but its example body was not retrievable. |

#### 200 body

The full operation object.

The response field names come from DHA's page text; the types and values below are placeholders.

```json
{
	"operation_id": "operation_id",
	"id": 0,
	"endpoint_id": "endpoint_id",
	"name": "status-changed",
	"action": "status_changed",
	"method": "POST",
	"path": "/claims/status",
	"path_url_override": null,
	"request_content_type": "application/json",
	"headers": {},
	"timeout_ms": 60000,
	"retry_config": {
		"max_attempts": 3
	},
	"is_active": true,
	"created_at": "created_at",
	"updated_at": "updated_at"
}
```

---

## 10. Delete a callback operation

`DELETE https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/endpoints/operations/{operation_id}`

### Explanation

Removes the operation but keeps the parent endpoint, so a replacement can be added. To pause instead, use Update with `is_active: false`.

### Headers

| Header          | Required | Description      |
| --------------- | -------- | ---------------- |
| `Authorization` | Yes      | `Bearer <token>` |

No request body.

### Sample request

```bash
curl --request DELETE \
  --url 'https://ilm-dev.dha.go.ke/uat-middleware/api/v1/tenants/endpoints/operations/<operation_id>' \
  --header 'Authorization: Bearer <token>'
```

### Responses

| Status | Meaning                         | Body                                                                                 |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------ |
| 200    | Operation deleted               | See below                                                                            |
| 400    | Bad request (validation failed) | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 404    | Not found                       | Not captured: DHA's page lists this status but its example body was not retrievable. |
| 500    | Server error                    | Not captured: DHA's page lists this status but its example body was not retrievable. |

#### 200 body

`message` (string) and `data`.

> **Constructed example.** DHA's page did not expose a sample for this; it is built from the documented fields with placeholder values. Check it against the live page before relying on it.

```json
{
	"message": "message",
	"data": {}
}
```
