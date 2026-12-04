import { z } from "zod";

/**
 * JSON object whose members the Afya Connect reference does not expose.
 *
 * Several success responses declare a property only as `object` or `object[]`
 * and do not expand its members. Those values are JSON objects by contract, so
 * they are typed as records of JSON values instead of `unknown`. Every member
 * is guaranteed to be valid JSON, while the SDK does not invent member names.
 */
export const opaqueJsonObjectSchema = z.record(z.string(), z.json());

export type OpaqueJsonObject = z.infer<typeof opaqueJsonObjectSchema>;
