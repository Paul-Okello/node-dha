# Status Callbacks API

This module implements all **ten endpoints** documented in the Afya Connect HIE
**Consent → Status Callbacks** section.

Setup order:

1. create a tenant (`createTenant`);
2. register a callback endpoint under that tenant (`registerCallbackEndpoint`);
3. register a callback operation on that endpoint (`registerCallbackOperation`).

Deliveries start only after both the endpoint and the operation exist and are
active.

---

## Contents

- [Runtime access](#runtime-access)
- [Endpoint inventory](#endpoint-inventory)
- [HTTP headers vs callback delivery headers](#http-headers-vs-callback-delivery-headers)
- [1. Create a tenant](#1-create-a-tenant)
- [2. Register a callback endpoint](#2-register-a-callback-endpoint)
- [3. Register a callback operation](#3-register-a-callback-operation)
- [4. List callback endpoints](#4-list-callback-endpoints)
- [5. List callback operations](#5-list-callback-operations)
- [6. Update a callback endpoint](#6-update-a-callback-endpoint)
- [7. Delete a callback endpoint](#7-delete-a-callback-endpoint)
- [8. Read a callback operation](#8-read-a-callback-operation)
- [9. Update a callback operation](#9-update-a-callback-operation)
- [10. Delete a callback operation](#10-delete-a-callback-operation)
- [Type and schema exports](#type-and-schema-exports)

---

## Runtime access

Access this module through `client.consent.statusCallbacks`:

```ts
import { createDhaClient } from "@crucibel/node-dha";

const client = createDhaClient({
	baseUrl: "https://ilm-dev.dha.go.ke/uat-middleware",
	clientId: process.env.DHA_CLIENT_ID!,
	clientSecret: process.env.DHA_CLIENT_SECRET!,
	facility: { id: "FID-47-115307-8", type: "fr-code" },
});

const token = await client.auth.authenticate();

const tenant = await client.consent.statusCallbacks.createTenant({
	accessToken: token.access_token,
	name: "My HMIS",
	tenantCode: "my-hmis",
	type: "organization",
});
```

---

## Endpoint inventory

| #   | Upstream operation            | Method   | Path                                                      | SDK method                  | Documented errors   |
| --- | ----------------------------- | -------- | --------------------------------------------------------- | --------------------------- | ------------------- |
| 1   | Create a tenant               | `POST`   | `/tenants`                                                | `createTenant`              | `400`, `401`, `409` |
| 2   | Register a callback endpoint  | `POST`   | `/tenants/{tenant_id}/endpoints`                          | `registerCallbackEndpoint`  | `400`, `404`, `500` |
| 3   | Register a callback operation | `POST`   | `/tenants/_/endpoints/{endpoint_id}/operations`           | `registerCallbackOperation` | `400`, `500`        |
| 4   | List callback endpoints       | `GET`    | `/tenants/{tenant_id}/endpoints`                          | `listCallbackEndpoints`     | `400`, `500`        |
| 5   | List callback operations      | `GET`    | `/tenants/{tenant_id}/endpoints/{endpoint_id}/operations` | `listCallbackOperations`    | `400`, `500`        |
| 6   | Update a callback endpoint    | `PATCH`  | `/tenants/endpoints/{endpoint_id}`                        | `updateCallbackEndpoint`    | `400`, `404`, `500` |
| 7   | Delete a callback endpoint    | `DELETE` | `/tenants/endpoints/{endpoint_id}`                        | `deleteCallbackEndpoint`    | `400`, `404`, `500` |
| 8   | Read a callback operation     | `GET`    | `/tenants/endpoints/operations/{operation_id}`            | `getCallbackOperation`      | `400`, `404`, `500` |
| 9   | Update a callback operation   | `PATCH`  | `/tenants/endpoints/operations/{operation_id}`            | `updateCallbackOperation`   | `400`, `404`, `500` |
| 10  | Delete a callback operation   | `DELETE` | `/tenants/endpoints/operations/{operation_id}`            | `deleteCallbackOperation`   | `400`, `404`, `500` |

All paths are sent under `{baseUrl}/api/v1`.

---

## HTTP headers vs callback delivery headers

Because `ConsentRequestOptions` already uses `headers` for HTTP headers sent to
DHA, stored callback delivery headers in endpoint/operation JSON payloads use
the `callbackHeaders` property (serialized to `headers` in the JSON body).

---

## 1. Create a tenant

```ts
const tenant = await client.consent.statusCallbacks.createTenant({
	accessToken: token.access_token,
	name: "My HMIS",
	tenantCode: "my-hmis",
	type: "organization",
});
```

| SDK property   | Wire field     | Required | Notes                                   |
| -------------- | -------------- | -------: | --------------------------------------- |
| `name`         | `name`         |      Yes | Your system's name.                     |
| `tenantCode`   | `tenant_code`  |      Yes | Unique lowercase hyphenated identifier. |
| `type`         | `type`         |       No | Leave as `organization`.                |
| `primaryEmail` | `primaryEmail` |       No | Primary contact email.                  |
| `primaryPhone` | `primaryPhone` |       No | International phone number.             |

---

## 2. Register a callback endpoint

Registers one endpoint per entity type (`claim`, `preauth`, `authorization`)
per facility. Returns `201` with the `CallbackEndpoint` object.

```ts
const endpoint = await client.consent.statusCallbacks.registerCallbackEndpoint({
	accessToken: token.access_token,
	tenantId: tenant.tenant_id!,
	name: "Claims status",
	entityType: "claim",
	environment: "sandbox",
	baseUrl: "https://example.org/callbacks",
	authType: "none",
});
```

| SDK property      | Wire location / field |    Required | Notes                                                |
| ----------------- | --------------------- | ----------: | ---------------------------------------------------- |
| `tenantId`        | path `{tenant_id}`    |         Yes | Tenant ID (or `tenant_code`).                        |
| `authType`        | `auth_type`           |         Yes | `"none"` or another value with `secretRef`.          |
| `baseUrl`         | `base_url`            |         Yes | Absolute URL.                                        |
| `entityType`      | `entity_type`         |         Yes | `"claim" \| "preauth" \| "authorization" \| string`. |
| `environment`     | `environment`         |         Yes | `"production" \| "sandbox" \| string`.               |
| `name`            | `name`                |         Yes | Display label.                                       |
| `facilityFrCode`  | `facility_fr_code`    |          No | Fallback selector at delivery time.                  |
| `tenantCode`      | `tenant_code`         |          No | Normally your client ID.                             |
| `callbackHeaders` | `headers`             |          No | Routing/tracing headers only (never credentials).    |
| `secretRef`       | `secret_ref`          | Conditional | Required when `authType !== "none"`.                 |
| `retryConfig`     | `retry_config`        |          No | Defaults apply when omitted.                         |
| `timeoutMs`       | `timeout_ms`          |          No | Default `60000`.                                     |

---

## 3. Register a callback operation

Defaults the tenant path segment to `"_"` as documented. Returns `201` with the
`CallbackOperation` object.

```ts
const operation =
	await client.consent.statusCallbacks.registerCallbackOperation({
		accessToken: token.access_token,
		endpointId: endpoint.endpoint_id!,
		name: "status-changed",
		action: "status_changed",
		method: "POST",
		path: "/claims/status",
	});
```

| SDK property         | Wire location / field  |            Required | Notes                                                             |
| -------------------- | ---------------------- | ------------------: | ----------------------------------------------------------------- |
| `endpointId`         | path `{endpoint_id}`   |                 Yes | Parent endpoint ID.                                               |
| `tenantId`           | path `{tenant_id}`     |                  No | Defaults to `"_"`.                                                |
| `action`             | `action`               |                 Yes | Always `"status_changed"`.                                        |
| `method`             | `method`               |                 Yes | `"GET" \| "POST" \| "PUT" \| "PATCH" \| "DELETE"` (use `"POST"`). |
| `name`               | `name`                 |                 Yes | Operation name.                                                   |
| `path`               | `path`                 | Unless override set | Appended to `base_url`.                                           |
| `pathUrlOverride`    | `path_url_override`    |                  No | Absolute URL replacing `base_url` + `path`.                       |
| `requestContentType` | `request_content_type` |                  No | Default `"application/json"`.                                     |
| `callbackHeaders`    | `headers`              |                  No | Stored delivery headers.                                          |
| `retryConfig`        | `retry_config`         |                  No | Retry configuration object.                                       |
| `timeoutMs`          | `timeout_ms`           |                  No | Delivery timeout in milliseconds.                                 |

---

## 4. List callback endpoints

Returns active endpoints only (paused endpoints are omitted).

```ts
const endpoints = await client.consent.statusCallbacks.listCallbackEndpoints({
	accessToken: token.access_token,
	tenantId: tenant.tenant_id!,
	entityType: "claim",
});
```

---

## 5. List callback operations

Returns active operations only. `tenantId` defaults to `"_"`.

```ts
const operations = await client.consent.statusCallbacks.listCallbackOperations({
	accessToken: token.access_token,
	endpointId: endpoint.endpoint_id!,
	action: "status_changed",
});
```

---

## 6. Update a callback endpoint

Partial update (`PATCH`). Omitted fields remain unchanged; an empty body
returns `400`. Pass `isActive: false` to pause deliveries.

```ts
const paused = await client.consent.statusCallbacks.updateCallbackEndpoint({
	accessToken: token.access_token,
	endpointId: endpoint.endpoint_id!,
	isActive: false,
});
```

---

## 7. Delete a callback endpoint

Deletes the endpoint and all of its operations; deliveries stop immediately.

```ts
const deleted = await client.consent.statusCallbacks.deleteCallbackEndpoint({
	accessToken: token.access_token,
	endpointId: endpoint.endpoint_id!,
});
```

---

## 8. Read a callback operation

Reads a single operation, including inactive/paused ones, without needing the
parent endpoint ID.

```ts
const op = await client.consent.statusCallbacks.getCallbackOperation({
	accessToken: token.access_token,
	operationId: operation.operation_id!,
});
```

---

## 9. Update a callback operation

Partial update (`PATCH`). Supply `callbackHeaders` to replace the entire stored
header map, or `isActive: false` to pause the operation.

```ts
const updated = await client.consent.statusCallbacks.updateCallbackOperation({
	accessToken: token.access_token,
	operationId: operation.operation_id!,
	isActive: false,
});
```

---

## 10. Delete a callback operation

Removes the operation while keeping its parent endpoint intact.

```ts
const deleted = await client.consent.statusCallbacks.deleteCallbackOperation({
	accessToken: token.access_token,
	operationId: operation.operation_id!,
});
```

---

## Type and schema exports

- Class & functions: `StatusCallbacks`, `createTenant`, `registerCallbackEndpoint`, `registerCallbackOperation`, `listCallbackEndpoints`, `listCallbackOperations`, `updateCallbackEndpoint`, `deleteCallbackEndpoint`, `getCallbackOperation`, `updateCallbackOperation`, `deleteCallbackOperation`
- Enum constants: `callbackEntityTypes`, `callbackEnvironments`, `callbackOperationMethods`, `callbackOperationActions`
- Response types: `TenantResponse`, `CallbackEndpoint`, `CallbackOperation`, `CallbackRetryConfig`, `ListCallbackEndpointsResponse`, `ListCallbackOperationsResponse`, `DeleteCallbackEndpointResponse`, `DeleteCallbackOperationResponse`
- Schemas (via `consentSchemas`): `tenantSchema`, `callbackEndpointSchema`, `callbackOperationSchema`, `listCallbackEndpointsResponseSchema`, `listCallbackOperationsResponseSchema`, `deleteCallbackEndpointResponseSchema`, `deleteCallbackOperationResponseSchema`, plus per-endpoint error schemas, status arrays, and description maps.
