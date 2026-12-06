import type { HttpClient } from "../../core/http-client";
import {
	createDispenseErrorSchema,
	createPrescriptionErrorSchema,
	dispenseSchema,
	prescriptionSchema,
	previewPrescriptionErrorSchema,
	removePrescriptionDoctorErrorSchema,
	removePrescriptionDoctorResponseSchema,
	type Dispense,
	type Prescription,
	type PrescriptionPrescriberIdType,
	type PrescriptionRegulationBody,
	type RemovePrescriptionDoctorResponse,
} from "../../schemas/claims-and-preAuths/ePrescriptions";
import {
	compactObject,
	createQueryString,
	createRequestHeaders,
} from "../shared/request-utils";
import type { FacilityScopedClaimsRequestOptions } from "../shared/types";

export interface PreviewPrescriptionParams
	extends FacilityScopedClaimsRequestOptions {
	/**
	 * Consent token linked to the prescription, e.g. `K5HLPJVDNV`.
	 *
	 * Serialized as `consent_token`.
	 */
	consentToken: string;
}

export interface PrescriptionMedicationItemInput {
	additionalInstruction?: string;
	doseQuantity?: number;
	doseUnit?: string;
	duration?: number;
	durationUnit?: string;
	endDate?: string;
	frequency?: number;
	genericConceptCode?: string;
	needsRefill?: boolean;
	patientInstruction?: string;
	periodUnit?: string;
	refillCount?: number;
	startDate?: string;
	extra?: Record<string, unknown>;
}

export interface CreatePrescriptionParams
	extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
	interventionCode: string;
	items: ReadonlyArray<PrescriptionMedicationItemInput>;
	identificationNumber?: string;
	identificationType?: PrescriptionPrescriberIdType | (string & {});
	regulationBody?: PrescriptionRegulationBody | (string & {});
}

export interface DispenseActualProductInput {
	actualProductCode: string;
	medicationPrice: number;
	totalQuantity: number;
	extra?: Record<string, unknown>;
}

export interface DispenseDoctorInput {
	identificationNumber: string;
	identificationType: PrescriptionPrescriberIdType | (string & {});
	extra?: Record<string, unknown>;
}

export interface CreateDispenseParams
	extends FacilityScopedClaimsRequestOptions {
	actualProducts: ReadonlyArray<DispenseActualProductInput>;
	consentToken: string;
	doctors: ReadonlyArray<DispenseDoctorInput>;
	interventionCode: string;
}

export interface RemovePrescriptionDoctorParams
	extends FacilityScopedClaimsRequestOptions {
	consentToken: string;
	interventionCode: string;
	practitionerRegistrationNumber: string;
}

/**
 * Fetches a preview of the prescription linked to a consent token.
 *
 * Calls `GET /api/v1/prescriptions`.
 */
export async function previewPrescription(
	http: HttpClient,
	params: PreviewPrescriptionParams,
): Promise<Prescription> {
	const queryString = createQueryString([
		["consent_token", params.consentToken],
	]);

	return http.request(
		`/api/v1/prescriptions${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			signal: params.signal,
		},
		prescriptionSchema,
		previewPrescriptionErrorSchema,
	);
}

/**
 * Creates a prescription with one or more medication items.
 *
 * Calls `POST /api/v1/prescriptions`.
 */
export async function createPrescription(
	http: HttpClient,
	params: CreatePrescriptionParams,
): Promise<Prescription> {
	const items = params.items.map((item) =>
		compactObject({
			...item.extra,
			additional_instruction: item.additionalInstruction,
			dose_quantity: item.doseQuantity,
			dose_unit: item.doseUnit,
			duration: item.duration,
			duration_unit: item.durationUnit,
			end_date: item.endDate,
			frequency: item.frequency,
			generic_concept_code: item.genericConceptCode,
			needs_refill: item.needsRefill,
			patient_instruction: item.patientInstruction,
			period_unit: item.periodUnit,
			refill_count: item.refillCount,
			start_date: item.startDate,
		}),
	);

	return http.request(
		"/api/v1/prescriptions",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: compactObject({
				consent_token: params.consentToken,
				identification_number: params.identificationNumber,
				identification_type: params.identificationType,
				intervention_code: params.interventionCode,
				items,
				regulation_body: params.regulationBody,
			}),
			signal: params.signal,
		},
		prescriptionSchema,
		createPrescriptionErrorSchema,
	);
}

/**
 * Records a dispense against an existing prescription.
 *
 * Calls `POST /api/v1/prescriptions/dispense`.
 */
export async function createDispense(
	http: HttpClient,
	params: CreateDispenseParams,
): Promise<Dispense> {
	return http.request(
		"/api/v1/prescriptions/dispense",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				actual_products: params.actualProducts.map((product) =>
					compactObject({
						...product.extra,
						actual_product_code: product.actualProductCode,
						medication_price: product.medicationPrice,
						total_quantity: product.totalQuantity,
					}),
				),
				consent_token: params.consentToken,
				doctors: params.doctors.map((doctor) =>
					compactObject({
						...doctor.extra,
						identification_number: doctor.identificationNumber,
						identification_type: doctor.identificationType,
					}),
				),
				intervention_code: params.interventionCode,
			},
			signal: params.signal,
		},
		dispenseSchema,
		createDispenseErrorSchema,
	);
}

/**
 * Removes a doctor previously associated with a prescription.
 *
 * Calls `DELETE /api/v1/prescriptions/doctors`.
 */
export async function removePrescriptionDoctor(
	http: HttpClient,
	params: RemovePrescriptionDoctorParams,
): Promise<RemovePrescriptionDoctorResponse> {
	return http.request(
		"/api/v1/prescriptions/doctors",
		{
			method: "DELETE",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body: {
				consent_token: params.consentToken,
				intervention_code: params.interventionCode,
				practitioner_registration_number: params.practitionerRegistrationNumber,
			},
			signal: params.signal,
		},
		removePrescriptionDoctorResponseSchema,
		removePrescriptionDoctorErrorSchema,
	);
}

/**
 * Typed client for the DHA ePrescriptions API.
 *
 * Accessed as `client.claimsAndPreAuths.ePrescriptions`.
 */
export class EPrescriptions {
	constructor(private readonly http: HttpClient) {}

	async previewPrescription(
		params: PreviewPrescriptionParams,
	): Promise<Prescription> {
		return previewPrescription(this.http, params);
	}

	async createPrescription(
		params: CreatePrescriptionParams,
	): Promise<Prescription> {
		return createPrescription(this.http, params);
	}

	async createDispense(params: CreateDispenseParams): Promise<Dispense> {
		return createDispense(this.http, params);
	}

	async removePrescriptionDoctor(
		params: RemovePrescriptionDoctorParams,
	): Promise<RemovePrescriptionDoctorResponse> {
		return removePrescriptionDoctor(this.http, params);
	}
}
