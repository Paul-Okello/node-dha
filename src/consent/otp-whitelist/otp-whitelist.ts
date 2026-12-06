import type { HttpClient } from "../../core/http-client";
import {
	createOtpWhitelistErrorSchema,
	createOtpWhitelistResponseSchema,
	getOtpWhitelistsErrorSchema,
	getOtpWhitelistsResponseSchema,
	type CreateOtpWhitelistResponse,
	type GetOtpWhitelistsResponse,
	type OtpWhitelistReasonType,
} from "../../schemas/consent/otp-whitelist";
import {
	createQueryString,
	createRequestHeaders,
} from "../shared/request-utils";
import type { FacilityScopedConsentRequestOptions } from "../shared/types";

/**
 * Supporting document attachment included in an OTP whitelist multipart upload.
 */
export interface OtpWhitelistAttachmentInput {
	/**
	 * Human-readable document title.
	 *
	 * Serialized as `document_title` inside the JSON `attachments` field.
	 */
	documentTitle: string;

	/**
	 * Supporting document type, e.g. `SUPPORT_DOCUMENT`.
	 *
	 * Serialized as `document_type` inside the JSON `attachments` field.
	 */
	documentType: string;

	/**
	 * Multipart form field name carrying this binary file. Defaults to
	 * `attachments_file_blob` for the first attachment or
	 * `attachments_file_blob_<index>` for subsequent ones.
	 *
	 * Serialized as `file_field_name`.
	 */
	fileFieldName?: string;

	/**
	 * Binary content of the attachment.
	 */
	fileBlob: Blob;

	/**
	 * Optional filename forwarded with the binary multipart part.
	 */
	fileName?: string;
}

/**
 * Parameters for creating an OTP whitelist request (`multipart/form-data`).
 */
export interface CreateOtpWhitelistParams
	extends FacilityScopedConsentRequestOptions {
	/**
	 * Patient Client Registry number.
	 *
	 * Serialized as `beneficiary_cr_id`.
	 */
	beneficiaryCrId: string;

	/**
	 * Reason category for requesting whitelist access.
	 *
	 * Serialized as `reason_type`.
	 */
	reasonType: OtpWhitelistReasonType | (string & {});

	/**
	 * Free-text explanation.
	 *
	 * Serialized as `reason`.
	 */
	reason: string;

	/**
	 * Number of biometric attempts already made.
	 *
	 * Serialized as `biometric_attempts` (string form field).
	 */
	biometricAttempts: string | number;

	/**
	 * Facility Registry code.
	 *
	 * Serialized as `facility_fr_code`.
	 */
	facilityFrCode: string;

	/**
	 * Optional supporting document attachments. Metadata is serialized as a JSON
	 * string in `attachments`, and each binary blob is appended under its
	 * `file_field_name`.
	 */
	attachments?: ReadonlyArray<OtpWhitelistAttachmentInput>;
}

/**
 * Parameters for retrieving OTP whitelist requests.
 */
export interface GetOtpWhitelistsParams
	extends FacilityScopedConsentRequestOptions {
	/**
	 * Optional patient Client Registry number filter.
	 *
	 * Serialized as `beneficiary_cr_id`.
	 */
	beneficiaryCrId?: string;

	/**
	 * Optional OTP whitelist request GUID filter.
	 *
	 * Serialized as `guid`.
	 */
	guid?: string;

	/**
	 * Optional Facility Registry code filter.
	 *
	 * Serialized as `facility_fr_code`.
	 */
	facilityFrCode?: string;
}

/**
 * Creates an OTP whitelist request using `multipart/form-data`.
 *
 * Calls `POST /api/v1/patients/otp-whitelists`.
 */
export async function createOtpWhitelist(
	http: HttpClient,
	params: CreateOtpWhitelistParams,
): Promise<CreateOtpWhitelistResponse> {
	const body = new FormData();

	body.append("beneficiary_cr_id", params.beneficiaryCrId);
	body.append("reason_type", params.reasonType);
	body.append("reason", params.reason);
	body.append("biometric_attempts", String(params.biometricAttempts));
	body.append("facility_fr_code", params.facilityFrCode);

	if (params.attachments && params.attachments.length > 0) {
		const metadata = params.attachments.map((attachment, index) => {
			const fileFieldName =
				attachment.fileFieldName ??
				(index === 0
					? "attachments_file_blob"
					: `attachments_file_blob_${index}`);

			body.append(fileFieldName, attachment.fileBlob, attachment.fileName);

			return {
				document_title: attachment.documentTitle,
				document_type: attachment.documentType,
				file_field_name: fileFieldName,
			};
		});

		body.append("attachments", JSON.stringify(metadata));
	}

	return http.request(
		"/api/v1/patients/otp-whitelists",
		{
			method: "POST",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			body,
			signal: params.signal,
		},
		createOtpWhitelistResponseSchema,
		createOtpWhitelistErrorSchema,
	);
}

/**
 * Retrieves OTP whitelist requests filtered by beneficiary, GUID, and/or
 * facility.
 *
 * Calls `GET /api/v1/patients/otp-whitelists/callback`.
 */
export async function getOtpWhitelists(
	http: HttpClient,
	params: GetOtpWhitelistsParams,
): Promise<GetOtpWhitelistsResponse> {
	const queryString = createQueryString([
		["beneficiary_cr_id", params.beneficiaryCrId],
		["guid", params.guid],
		["facility_fr_code", params.facilityFrCode],
	]);

	return http.request(
		`/api/v1/patients/otp-whitelists/callback${queryString}`,
		{
			method: "GET",
			accessToken: params.accessToken,
			headers: createRequestHeaders(params),
			signal: params.signal,
		},
		getOtpWhitelistsResponseSchema,
		getOtpWhitelistsErrorSchema,
	);
}

/**
 * Typed client for the DHA OTP Whitelist API.
 *
 * Instances are normally created through `DhaClient` and accessed as
 * `client.consent.otpWhitelist`.
 */
export class OtpWhitelist {
	constructor(private readonly http: HttpClient) {}

	/**
	 * Creates an OTP whitelist request (`multipart/form-data`).
	 *
	 * Calls `POST /api/v1/patients/otp-whitelists`.
	 */
	async createOtpWhitelist(
		params: CreateOtpWhitelistParams,
	): Promise<CreateOtpWhitelistResponse> {
		return createOtpWhitelist(this.http, params);
	}

	/**
	 * Retrieves OTP whitelist requests.
	 *
	 * Calls `GET /api/v1/patients/otp-whitelists/callback`.
	 */
	async getOtpWhitelists(
		params: GetOtpWhitelistsParams,
	): Promise<GetOtpWhitelistsResponse> {
		return getOtpWhitelists(this.http, params);
	}
}
