export function generateInvoiceNumber(existingInvoices = []) {
  const year = new Date().getFullYear()
  const prefix = `INV-${year}-`
  let maxNum = 0

  for (const inv of existingInvoices) {
    if (inv.invoiceNumber && inv.invoiceNumber.startsWith(prefix)) {
      const numPart = parseInt(inv.invoiceNumber.slice(prefix.length), 10)
      if (!isNaN(numPart) && numPart > maxNum) {
        maxNum = numPart
      }
    }
  }

  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`
}

export function formatCurrency(amount) {
  const value = Number(amount) || 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatDate(dateStr) {
  if (!dateStr) return '-'
  const date = new Date(dateStr + 'T00:00:00')
  if (isNaN(date.getTime())) return dateStr
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function getTodayISO() {
  return new Date().toISOString().split('T')[0]
}

export function addDaysISO(dateStr, days) {
  const date = new Date((dateStr || getTodayISO()) + 'T00:00:00')
  date.setDate(date.getDate() + days)
  return date.toISOString().split('T')[0]
}

export function calculateItemTotal(item) {
  const qty = Math.max(0, Number(item.quantity) || 0)
  const price = Math.max(0, Number(item.price) || 0)
  const discountPct = Math.min(100, Math.max(0, Number(item.discount) || 0))
  const gross = qty * price
  const discountAmount = (gross * discountPct) / 100
  return {
    gross,
    discountAmount,
    net: gross - discountAmount,
  }
}

export function calculateInvoiceTotals(items = [], gstType = 'cgst_sgst', gstRate = 18) {
  let subtotal = 0
  let totalDiscount = 0

  for (const item of items) {
    const { discountAmount, net } = calculateItemTotal(item)
    subtotal += net
    totalDiscount += discountAmount
  }

  const rate = Math.max(0, Number(gstRate) || 0)
  let cgst = 0
  let sgst = 0
  let igst = 0

  if (gstType === 'igst') {
    igst = (subtotal * rate) / 100
  } else {
    cgst = (subtotal * (rate / 2)) / 100
    sgst = (subtotal * (rate / 2)) / 100
  }

  const totalTax = cgst + sgst + igst
  const grandTotal = subtotal + totalTax

  return {
    subtotal,
    totalDiscount,
    cgst,
    sgst,
    igst,
    totalTax,
    grandTotal,
  }
}

export function getEffectiveStatus(invoice) {
  if (invoice.status === 'paid') return 'paid'
  const today = getTodayISO()
  if (invoice.dueDate && invoice.dueDate < today) {
    return 'overdue'
  }
  return 'unpaid'
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
]
const TENS = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety',
]

function convertTwoDigits(n) {
  if (n < 20) return ONES[n]
  const t = Math.floor(n / 10)
  const o = n % 10
  return TENS[t] + (o ? ' ' + ONES[o] : '')
}

function convertThreeDigits(n) {
  const h = Math.floor(n / 100)
  const rest = n % 100
  if (h === 0) return convertTwoDigits(rest)
  return ONES[h] + ' Hundred' + (rest ? ' ' + convertTwoDigits(rest) : '')
}

export function numberToWords(amount) {
  const num = Number(amount)
  if (isNaN(num) || num <= 0) return 'Rupees Zero Only'

  const rupees = Math.floor(num)
  const paise = Math.round((num - rupees) * 100)

  const crore = Math.floor(rupees / 10000000)
  const lakh = Math.floor((rupees % 10000000) / 100000)
  const thousand = Math.floor((rupees % 100000) / 1000)
  const hundred = rupees % 1000

  const parts = []
  if (crore > 0) parts.push(`${convertTwoDigits(crore)} Crore`)
  if (lakh > 0) parts.push(`${convertTwoDigits(lakh)} Lakh`)
  if (thousand > 0) parts.push(`${convertTwoDigits(thousand)} Thousand`)
  if (hundred > 0) parts.push(convertThreeDigits(hundred))

  let result = `Rupees ${parts.join(' ') || 'Zero'}`
  if (paise > 0) {
    result += ` and ${convertTwoDigits(paise)} Paise`
  }
  return result + ' Only'
}
