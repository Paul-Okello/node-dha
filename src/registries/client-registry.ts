import type { HttpClient } from "../core/http-client";
import { createQueryString } from "../core/query-string";
import {
	clientRegistryPatientSchema,
	type ClientRegistryPatient,
} from "../schemas/registries/client-registry";
import { registryErrorSchema } from "../schemas/registries/shared";
import {
	registrySignal,
	settleRegistryRequest,
	type RegistryOutcome,
	type RegistryRequestOptions,
} from "./shared";

export const clientRegistryIdentificationTypes = [
	"National ID",
	"ClientRegistry ID",
	"Birth Notification",
	"Birth Certificate",
	"Alien ID",
	"Refugee ID",
	"Mandate Number",
] as const;

export type ClientRegistryIdentificationType =
	(typeof clientRegistryIdentificationTypes)[number];

export interface GetPatientRecordParams extends RegistryRequestOptions {
	identificationNumber: string;
	identificationType: ClientRegistryIdentificationType;
}

const PATIENT_NOT_FOUND = /zero results found/i;

const normalize = (value: string | null | undefined) =>
	(value ?? "").trim().toUpperCase();

function echoesIdentifier(
	patient: ClientRegistryPatient,
	params: GetPatientRecordParams,
): boolean {
	const wanted = normalize(params.identificationNumber);

	if (params.identificationType === "ClientRegistry ID") {
		return normalize(patient.id) === wanted;
	}

	return [
		patient.identification_number,
		...(patient.other_identifications ?? []).map(
			(item) => item.identification_number,
		),
	].some((value) => normalize(value) === wanted);
}

export class ClientRegistry {
	constructor(private readonly http: HttpClient) {}

	async getPatientRecord(
		params: GetPatientRecordParams,
	): Promise<ClientRegistryPatient> {
		const queryString = createQueryString([
			["identification_number", params.identificationNumber],
			["identification_type", params.identificationType],
		]);

		return this.http.request(
			`/api/v1/patients${queryString}`,
			{
				method: "GET",
				accessToken: params.accessToken,
				signal: registrySignal(params),
			},
			clientRegistryPatientSchema,
			registryErrorSchema,
		);
	}

	async findPatient(
		params: GetPatientRecordParams,
	): Promise<RegistryOutcome<ClientRegistryPatient>> {
		return settleRegistryRequest(
			params,
			async (): Promise<RegistryOutcome<ClientRegistryPatient>> => {
				const patient = await this.getPatientRecord(params);

				return echoesIdentifier(patient, params)
					? { status: "found", value: patient }
					: { status: "identifier_mismatch" };
			},
			PATIENT_NOT_FOUND,
		);
	}
}
