import { addDaysISO, getTodayISO } from '../utils/invoiceUtils'

export const DEFAULT_BUSINESS = {
  name: '',
  logo: '',
  address: '',
  phone: '',
  gstin: '',
}

export function createEmptyInvoice(existingInvoices = [], nextNumber) {
  const today = getTodayISO()
  return {
    id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    invoiceNumber: nextNumber,
    invoiceDate: today,
    dueDate: addDaysISO(today, 15),
    status: 'unpaid',
    template: 'modern',
    gstType: 'cgst_sgst',
    gstRate: 18,
    business: { ...DEFAULT_BUSINESS },
    customer: {
      name: '',
      address: '',
      phone: '',
      gstin: '',
    },
    items: [
      {
        id: `item_${Date.now()}`,
        description: '',
        quantity: 1,
        price: 0,
        discount: 0,
      },
    ],
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    paymentTerms: 'Net 15 Days',
    notes: 'Thank you for your business! Please reach out if you have any questions regarding this invoice.',
    terms: '1. Payment is due within the specified due date.\n2. Please include the invoice number in your payment reference.\n3. Goods/services once delivered are non-refundable.',
  }
}

export const SAMPLE_INVOICES = []
