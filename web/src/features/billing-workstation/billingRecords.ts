export type BillStatus = 'Paid' | 'Pending' | 'Partial' | 'Cancelled'

export type BillRecord = {
  id: string
  date: string
  type: string
  patientId: string
  patient: string
  patientType?: string
  opIpNumber?: string
  doctor: string
  grade?: string
  referredBy?: string
  paymentCategory?: string
  insurance: boolean
  insuranceType: string
  gross: number
  discount: number
  net?: number
  paid: number
  status: BillStatus
  notes?: string
  items?: {name:string;qty:number;rate:number;discount?:number}[]
}

export type RefundRecord = {
  id: string
  date: string
  billId: string
  receiptNo?: string
  patient: string
  amount: number
  originalAmount?: number|null
  originalPaymentMode?: string
  reason: string
  submitTo?: string
  remarks?: string
  reviewRemarks?: string
  rejectionReason?: string
  refundMode?: string
  transactionReference?: string
  processedDate?: string
  status: 'Pending Approval' | 'Approved' | 'Completed' | 'Rejected'
}

export type BillingPatient = {
  id: string
  name: string
  type: string
  opIpNumber: string
  doctor: string
  grade: string
  referredBy: string
  insurance: string
}

export type BillingService = {code:string;name:string;category:string;rate:number}

export type BillingLookups = {
  patients: BillingPatient[]
  doctors: string[]
  services: BillingService[]
}

export const money = (value:number) => `₹${value.toLocaleString('en-IN')}`
