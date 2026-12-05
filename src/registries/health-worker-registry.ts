import type { HttpClient } from "../core/http-client";
import { createQueryString } from "../core/query-string";
import {
	practitionerRecordSchema,
	type PractitionerRecord,
} from "../schemas/registries/health-worker-registry";
import { registryErrorSchema } from "../schemas/registries/shared";
import {
	registrySignal,
	settleRegistryRequest,
	type RegistryOutcome,
	type RegistryRequestOptions,
} from "./shared";

export const practitionerIdentificationTypes = [
	"registration_number",
	"National ID",
	"Alien ID",
	"Refugee ID",
] as const;

export type PractitionerIdentificationType =
	(typeof practitionerIdentificationTypes)[number];

export const practitionerRegulators = ["KMPDC", "COC", "NCK", "PPB"] as const;

export type PractitionerRegulator = (typeof practitionerRegulators)[number];

export interface GetPractitionerRecordParams extends RegistryRequestOptions {
	identificationNumber: string;
	identificationType: PractitionerIdentificationType;
	regulator: PractitionerRegulator;
}

const NO_MEMBERSHIP = /no practitioner membership/i;

const licensingBodyNames: Record<PractitionerRegulator, readonly string[]> = {
	KMPDC: ["KMPDC"],
	COC: ["COC"],
	NCK: ["NCK"],
	PPB: ["PPB", "PHARMACY AND POISONS BOARD"],
};

function licensedBy(
	licensingBody: string | null | undefined,
): PractitionerRegulator | undefined {
	const name = (licensingBody ?? "").trim().toUpperCase();

	return practitionerRegulators.find((regulator) =>
		licensingBodyNames[regulator].includes(name),
	);
}

export class HealthWorkerRegistry {
	constructor(private readonly http: HttpClient) {}

	async getPractitionerRecord(
		params: GetPractitionerRecordParams,
	): Promise<PractitionerRecord> {
		const queryString = createQueryString([
			["identification_number", params.identificationNumber],
			["identification_type", params.identificationType],
			["regulator", params.regulator],
		]);

		return this.http.request(
			`/api/v1/professionals${queryString}`,
			{
				method: "GET",
				accessToken: params.accessToken,
				signal: registrySignal(params),
			},
			practitionerRecordSchema,
			registryErrorSchema,
		);
	}

	async findPractitioner(
		params: GetPractitionerRecordParams,
	): Promise<RegistryOutcome<PractitionerRecord>> {
		return settleRegistryRequest(
			params,
			async (): Promise<RegistryOutcome<PractitionerRecord>> => {
				const record = await this.getPractitionerRecord(params);
				const licensingBody = record.message?.membership?.licensing_body;
				const regulator = licensedBy(licensingBody);

				return regulator === undefined || regulator === params.regulator
					? { status: "found", value: record }
					: {
							status: "regulator_mismatch",
							licensingBody: licensingBody ?? undefined,
						};
			},
			NO_MEMBERSHIP,
		);
	}
}
