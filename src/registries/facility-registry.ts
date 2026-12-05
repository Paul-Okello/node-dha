import type { HttpClient } from "../core/http-client";
import { createQueryString } from "../core/query-string";
import {
	facilitySearchResponseSchema,
	type FacilityRecord,
} from "../schemas/registries/facility-registry";
import { registryErrorSchema } from "../schemas/registries/shared";
import {
	registrySignal,
	settleRegistryRequest,
	type RegistryOutcome,
	type RegistryRequestOptions,
} from "./shared";

export const facilityIdentifierTypes = [
	"mfl",
	"license-number",
	"fr-code",
	"registration-number",
	"fid",
] as const;

export type FacilityIdentifierType = (typeof facilityIdentifierTypes)[number];

export type FacilitySearchParams = RegistryRequestOptions &
	(
		| {
				identifier: string;
				identifierType: FacilityIdentifierType;
				name?: string;
		  }
		| {
				identifier?: undefined;
				identifierType?: undefined;
				name: string;
		  }
	);

export class FacilityRegistry {
	constructor(private readonly http: HttpClient) {}

	async searchFacilities(
		params: FacilitySearchParams,
	): Promise<FacilityRecord[]> {
		if (!params.identifier && !params.name) {
			throw new Error(
				"Facility search requires an identifier with identifierType, or a name.",
			);
		}

		const queryString = createQueryString([
			["identifier", params.identifier],
			["identifier-type", params.identifierType],
			["name", params.name],
		]);

		return this.http.request(
			`/api/v1/facilities/search${queryString}`,
			{
				method: "GET",
				accessToken: params.accessToken,
				signal: registrySignal(params),
			},
			facilitySearchResponseSchema,
			registryErrorSchema,
		);
	}

	async findFacilities(
		params: FacilitySearchParams,
	): Promise<RegistryOutcome<FacilityRecord[]>> {
		return settleRegistryRequest(
			params,
			async (): Promise<RegistryOutcome<FacilityRecord[]>> => {
				const records = await this.searchFacilities(params);

				return records.length > 0
					? { status: "found", value: records }
					: { status: "not_found" };
			},
		);
	}
}
