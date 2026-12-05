import { z } from "zod";
import { registryFlag, registryNumber, registryText } from "./shared";

const operationStatusSchema = z.looseObject({
	earliestReinstatementDate: registryText,
	operationalStatus: registryText,
	operationalStatusReason: registryText,
	reinstatementDate: registryText,
	reinstatementRecommendations: registryText,
	suspensionDate: registryText,
	suspensionReason: registryText,
});

const addressSchema = z.looseObject({
	constituency: registryText,
	country: registryText,
	county: registryText,
	countyCode: registryText,
	latitude: registryText,
	longitude: registryText,
	physicalLocation: registryText,
	postalAddress: registryText,
	subCounty: registryText,
	subCountyCode: registryText,
	town: registryText,
	ward: registryText,
});

const bedOccupancySchema = z.looseObject({
	dialysisBeds: registryNumber,
	hduBeds: registryNumber,
	icuBeds: registryNumber,
	normalBeds: registryNumber,
	numberOfCots: registryNumber,
	totalBeds: registryNumber,
});

export const facilityRecordSchema = z.looseObject({
	SHAOperationStatus: operationStatusSchema.nullable().optional(),
	address: addressSchema.nullable().optional(),
	bedOccupancy: bedOccupancySchema.nullable().optional(),
	facilityAdministratorEmail: registryText,
	facilityAdministratorIdentifier: registryText,
	facilityAdministratorName: registryText,
	facilityAdministratorPhone: registryText,
	facilityEmail: registryText,
	facilityLicenseEndDate: registryText,
	facilityLicenseStartDate: registryText,
	facilityLicenseStatus: registryText,
	facilityOwnership: registryText,
	facilityPhoneNumber: registryText,
	facilityType: registryText,
	fidCode: registryText,
	frCode: registryText,
	isHub: registryFlag,
	kephLevel: registryText,
	licenseNumber: registryText,
	officialName: registryText,
	pcnCode: registryText,
	registrationNumber: registryText,
	regulatoryBody: registryText,
	regulatoryOperationalStatus: operationStatusSchema.nullable().optional(),
	shaConstractEndDate: registryText,
	shaConstractStartDate: registryText,
	shaContractStatus: registryText,
	shaContractedServices: z.array(z.string()).nullable().optional(),
	uuid: registryText,
});

export type FacilityRecord = z.infer<typeof facilityRecordSchema>;

export const facilitySearchResponseSchema = z.array(facilityRecordSchema);

export const facilitySearchErrorStatuses = [400, 401, 403, 500] as const;

export type FacilitySearchErrorStatus =
	(typeof facilitySearchErrorStatuses)[number];

export const facilitySearchErrorDescriptions = {
	400: "Bad Request - the identifier type is invalid, or no search parameter was supplied",
	401: "Unauthorized - the bearer token is missing, invalid, or expired",
	403: "Forbidden - the caller is not permitted to use this operation",
	500: "Internal Server Error - the Facility Registry could not complete the request",
} as const satisfies Record<FacilitySearchErrorStatus, string>;
