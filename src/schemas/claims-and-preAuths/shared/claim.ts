import { z } from "zod";
import { integerLike, numericLike } from "../../shared/numeric";

export const claimText = z.string().nullable().optional();
export const claimNumber = numericLike.nullable().optional();
export const claimInteger = integerLike.nullable().optional();
export const claimFlag = z.boolean().nullable().optional();

/**
 * Loose error schema for eClaims endpoints whose error bodies were not captured
 * in the portal documentation.
 */
export const looseClaimsErrorSchema = z.looseObject({
	code: claimInteger,
	details: z.array(z.string()).nullable().optional(),
	error: claimText,
	message: claimText,
	source: claimText,
	trace_id: claimText,
});

export type LooseClaimsErrorResponse = z.infer<typeof looseClaimsErrorSchema>;

/**
 * Generic `{ data, message }` acknowledgement returned by several claim
 * mutation endpoints (such as restore, retire, and switch intervention).
 */
export const claimOperationAckSchema = z.looseObject({
	data: z.unknown().optional(),
	message: claimText,
});

export type ClaimOperationAckResponse = z.infer<typeof claimOperationAckSchema>;

export const claimDiagnosisRecordSchema = z.looseObject({
	claim: claimText,
	claim_diagnosis_id: claimInteger,
	diagnosis: claimText,
	diagnosis_code: claimText,
	diagnosis_name: claimText,
	edi_claim_diagnosis_guid: claimText,
	edi_claim_diagnosis_replicated: claimText,
	intervention_code: claimText,
	is_flagged_diagnosis: claimFlag,
	is_inpatient: claimFlag,
	original_visit_date: claimText,
	patient_number: claimText,
	recorded_on: claimText,
	site_code: claimText,
	site_code_type: claimText,
	visit_number: claimText,
});

export type ClaimDiagnosisRecord = z.infer<typeof claimDiagnosisRecordSchema>;

/**
 * Intervention record attached to a virtual claim (also returned directly by
 * `POST /api/v1/claims/interventions`).
 *
 * Preserves upstream wire spellings including `keph_level_tarrif`.
 */
export const claimInterventionRecordSchema = z.looseObject({
	accrued_per_diem_amount: claimNumber,
	accrued_per_diem_days: claimInteger,
	active_for_uhc: claimFlag,
	applicable_document_types: z.array(z.string()).nullable().optional(),
	bill_from: claimText,
	bill_to: claimText,
	id: z.unknown().optional(),
	intervention_code: claimText,
	intervention_fund: claimText,
	intervention_name: claimText,
	intervention_overall_tariff: claimNumber,
	intervention_payment_mechanism: claimText,
	is_switched_intervention: claimFlag,
	keph_level_tarrif: claimNumber,
	needs_preauth: claimFlag,
	optional_document_type: z.array(z.string()).nullable().optional(),
	optional_preauth_document_types: z.array(z.string()).nullable().optional(),
	preauth_exist: claimFlag,
	required_preauth_document_types: z.array(z.string()).nullable().optional(),
	requires_oncology_preauth: claimFlag,
	requires_optical_preauth: claimFlag,
	requires_radiology_preauth: claimFlag,
	requires_renal_preauth: claimFlag,
	requires_surgical_preauth: claimFlag,
	sub_benefit_code: claimText,
	supported_scheme: claimText,
	switched_intervention_id: claimInteger,
	switched_lines_retained: claimFlag,
	workflow_state: claimText,
});

export type ClaimInterventionRecord = z.infer<
	typeof claimInterventionRecordSchema
>;

export const claimInvoiceRecordSchema = z.looseObject({
	created_by_name: claimText,
	department: claimText,
	discount_amount: claimNumber,
	dispatch_batch_number: claimText,
	dispatch_status: claimText,
	doctors: z.array(z.looseObject({})).nullable().optional(),
	edi_invoice_guid: claimText,
	edi_invoice_id: claimInteger,
	id: z.unknown().optional(),
	invoice_date: claimText,
	invoice_flags: z.array(z.looseObject({})).nullable().optional(),
	invoice_number: claimText,
	invoice_type: claimText,
	lines: z.array(z.looseObject({})).nullable().optional(),
	linked_invoice: claimText,
	linked_invoice_line: claimText,
	member_name: claimText,
	patient_name: claimText,
	patient_number: claimText,
	provider_invoice_ref: claimText,
	provider_name: claimText,
	scheme_code: claimText,
	scheme_name: claimText,
	scu_branch_id: claimText,
	scu_dispatch_timestamp: claimText,
	scu_receipt_signature: claimText,
	service_type: claimText,
	total_inv_amount: claimNumber,
	total_inv_copay: claimNumber,
	total_inv_discount: claimNumber,
	total_inv_net_amount: claimNumber,
	visit_end: claimText,
	visit_start: claimText,
	workflow_state: claimText,
});

export type ClaimInvoiceRecord = z.infer<typeof claimInvoiceRecordSchema>;

/**
 * Virtual Claim object returned by visit start, emergency claim creation,
 * close, discharge, and submit operations.
 */
export const virtualClaimSchema = z.looseObject({
	admitted_on: claimText,
	appointment_number: claimText,
	attributes: claimText,
	authorization_code: claimText,
	authorization_guid: claimText,
	beneficiary_guid: claimText,
	beneficiary_id: claimInteger,
	beneficiary_is_fuzzy_matched: claimFlag,
	cancel_reason_text: claimText,
	cancel_reason_type: claimText,
	claim_attachments_count: claimInteger,
	claim_auth_status: claimText,
	claim_diagnoses: z.array(claimDiagnosisRecordSchema).nullable().optional(),
	claim_id: claimInteger,
	created_by_name: claimText,
	currency: claimText,
	diagnoses_count: claimInteger,
	discharge_cancel_date: claimText,
	discharge_cancel_remarks: claimText,
	discharge_reason: claimText,
	discharged_on: claimText,
	edi_claim_guid: claimText,
	emergency_visit_expiry: claimText,
	estimate_ip_days: claimInteger,
	expected_discharge_date: claimText,
	has_reviewed_claim: claimFlag,
	id: z.unknown().optional(),
	initial_intervention: claimText,
	interventions: z.array(claimInterventionRecordSchema).nullable().optional(),
	invoice_attachments_count: claimInteger,
	invoice_id: claimText,
	invoice_number: claimText,
	invoices: z.array(claimInvoiceRecordSchema).nullable().optional(),
	is_charge_master_mapped: claimFlag,
	is_negative: claimFlag,
	is_resubmitted: claimFlag,
	is_zero: claimFlag,
	last_retry: claimText,
	location_code: claimText,
	location_name: claimText,
	member_name: claimText,
	member_number: claimText,
	member_number_has_token: claimFlag,
	mode_of_arrival: claimText,
	nhif_number: claimText,
	notes: claimText,
	number_of_invoices: claimInteger,
	patient_name: claimText,
	patient_number: claimText,
	payer_code: claimText,
	payer_name: claimText,
	payer_slade_code: z.unknown().optional(),
	policy_number: claimText,
	policy_valid_from: claimText,
	policy_valid_to: claimText,
	provider_name: claimText,
	provider_slade_code: claimText,
	reason_for_unknown_patient: claimText,
	reference_number: claimText,
	resubmission_workflow_state: claimText,
	retry_count: claimInteger,
	scheme_code: claimText,
	scheme_name: claimText,
	service_type: claimText,
	total_claim_amount: claimNumber,
	total_claim_copay: claimNumber,
	total_claim_discount: claimNumber,
	total_claim_net_amount: claimNumber,
	total_claim_splits: claimNumber,
	updated_by_name: claimText,
	visit_end: claimText,
	visit_number: claimText,
	visit_start: claimText,
	workflow_state: claimText,
});

export type VirtualClaim = z.infer<typeof virtualClaimSchema>;
