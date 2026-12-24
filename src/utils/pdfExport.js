import { jsPDF } from 'jspdf'
import {
  calculateInvoiceTotals,
  calculateItemTotal,
  formatCurrency,
  formatDate,
  getEffectiveStatus,
  numberToWords,
} from './invoiceUtils'

function sanitizeForPDF(text) {
  return String(text || '')
    .replace(/₹/g, 'Rs. ')
    .replace(/[^\x00-\x7F]/g, '')
}

function formatMoneyPDF(amount) {
  return sanitizeForPDF(formatCurrency(amount))
}

export async function downloadInvoicePDF(invoice, filename = 'invoice.pdf') {
  if (!invoice) return

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 14
  const contentWidth = pageWidth - margin * 2
  const template = invoice.template || 'modern'

  const totals = calculateInvoiceTotals(invoice.items, invoice.gstType, invoice.gstRate)
  const effectiveStatus = getEffectiveStatus(invoice)
  const isIGST = invoice.gstType === 'igst'
  const halfRate = (Number(invoice.gstRate) || 0) / 2

  const primaryRGB = template === 'classic' ? [30, 41, 59] : [37, 99, 235] // slate-800 or blue-600
  const execRGB = [29, 78, 216] // blue-700
  let y = 0

  // Header Background
  if (template === 'executive') {
    pdf.setFillColor(...execRGB)
    pdf.rect(0, 0, pageWidth, 42, 'F')
    y = 14
  } else if (template === 'modern') {
    pdf.setFillColor(...primaryRGB)
    pdf.rect(0, 0, pageWidth, 4, 'F')
    y = 16
  } else {
    y = 16
  }

  // Logo (optional)
  let textStartX = margin
  if (invoice.business?.logo && String(invoice.business.logo).startsWith('data:image')) {
    try {
      const format = invoice.business.logo.includes('png') ? 'PNG' : 'JPEG'
      pdf.addImage(invoice.business.logo, format, margin, y - 4, 18, 18)
      textStartX = margin + 22
    } catch {
      // Skip logo if unsupported format
    }
  }

  // Business Details (Left)
  const isDarkHeader = template === 'executive'
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(14)
  pdf.setTextColor(isDarkHeader ? 255 : 15, isDarkHeader ? 255 : 23, isDarkHeader ? 255 : 42)
  pdf.text(sanitizeForPDF(invoice.business?.name || 'Your Business Name'), textStartX, y + 2)

  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(8.5)
  pdf.setTextColor(isDarkHeader ? 219 : 71, isDarkHeader ? 234 : 85, isDarkHeader ? 254 : 105)
  const bizAddressLines = pdf.splitTextToSize(
    sanitizeForPDF(invoice.business?.address || ''),
    95
  )
  if (bizAddressLines.length > 0) {
    pdf.text(bizAddressLines, textStartX, y + 7)
  }
  const bizMetaY = y + 7 + bizAddressLines.length * 3.8
  const bizMeta = []
  if (invoice.business?.phone) bizMeta.push(`Phone: ${invoice.business.phone}`)
  if (invoice.business?.gstin) bizMeta.push(`GSTIN: ${invoice.business.gstin}`)
  if (bizMeta.length > 0) {
    pdf.text(sanitizeForPDF(bizMeta.join('   |   ')), textStartX, bizMetaY)
  }

  // Invoice Title (Right)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(18)
  pdf.setTextColor(
    isDarkHeader ? 255 : primaryRGB[0],
    isDarkHeader ? 255 : primaryRGB[1],
    isDarkHeader ? 255 : primaryRGB[2]
  )
  pdf.text('TAX INVOICE', pageWidth - margin, y + 2, { align: 'right' })

  pdf.setFontSize(10)
  pdf.setTextColor(isDarkHeader ? 219 : 51, isDarkHeader ? 234 : 65, isDarkHeader ? 254 : 85)
  pdf.text(sanitizeForPDF(invoice.invoiceNumber || 'INV-YYYY-0001'), pageWidth - margin, y + 8, {
    align: 'right',
  })

  // Status badge text
  const statusRGB =
    effectiveStatus === 'paid'
      ? [5, 150, 105]
      : effectiveStatus === 'overdue'
        ? [225, 29, 72]
        : [217, 119, 6]
  pdf.setFontSize(8)
  pdf.setFont('helvetica', 'bold')
  if (isDarkHeader) {
    pdf.setFillColor(255, 255, 255)
    pdf.roundedRect(pageWidth - margin - 20, y + 11, 20, 5.5, 2, 2, 'F')
    pdf.setTextColor(...statusRGB)
  } else {
    pdf.setTextColor(...statusRGB)
  }
  pdf.text(effectiveStatus.toUpperCase(), pageWidth - margin - (isDarkHeader ? 10 : 0), y + 15, {
    align: isDarkHeader ? 'center' : 'right',
  })

  // Divider below header
  y = template === 'executive' ? 50 : Math.max(bizMetaY + 6, y + 24)
  if (template !== 'executive') {
    pdf.setDrawColor(template === 'classic' ? 30 : 226, template === 'classic' ? 41 : 232, template === 'classic' ? 59 : 240)
    pdf.setLineWidth(template === 'classic' ? 0.6 : 0.3)
    pdf.line(margin, y, pageWidth - margin, y)
    y += 7
  }

  // Two Info Boxes: Bill To & Invoice Details
  const boxWidth = (contentWidth - 6) / 2
  const boxHeight = 30
  pdf.setFillColor(248, 250, 252)
  pdf.setDrawColor(226, 232, 240)
  pdf.setLineWidth(0.25)
  pdf.roundedRect(margin, y, boxWidth, boxHeight, 2, 2, template === 'classic' ? 'D' : 'FD')
  pdf.roundedRect(
    margin + boxWidth + 6,
    y,
    boxWidth,
    boxHeight,
    2,
    2,
    template === 'classic' ? 'D' : 'FD'
  )

  // Bill To
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(7.5)
  pdf.setTextColor(100, 116, 139)
  pdf.text('BILLED TO', margin + 4, y + 5.5)

  pdf.setFontSize(9.5)
  pdf.setTextColor(15, 23, 42)
  pdf.text(sanitizeForPDF(invoice.customer?.name || 'Customer Name'), margin + 4, y + 11)

  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(8)
  pdf.setTextColor(71, 85, 105)
  const custAddr = pdf.splitTextToSize(sanitizeForPDF(invoice.customer?.address || ''), boxWidth - 8)
  if (custAddr.length > 0) pdf.text(custAddr.slice(0, 2), margin + 4, y + 15.5)
  const custMeta = []
  if (invoice.customer?.phone) custMeta.push(`Ph: ${invoice.customer.phone}`)
  if (invoice.customer?.gstin) custMeta.push(`GSTIN: ${invoice.customer.gstin}`)
  if (custMeta.length > 0) pdf.text(sanitizeForPDF(custMeta.join(' | ')), margin + 4, y + 26)

  // Invoice Details
  const rightBoxX = margin + boxWidth + 6
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(7.5)
  pdf.setTextColor(100, 116, 139)
  pdf.text('INVOICE DETAILS', rightBoxX + 4, y + 5.5)

  const detailRows = [
    ['Invoice Date', formatDate(invoice.invoiceDate)],
    ['Due Date', formatDate(invoice.dueDate)],
    ['Payment Method', invoice.paymentMethod || '-'],
    ['Payment Terms', invoice.paymentTerms || '-'],
  ]
  detailRows.forEach(([label, val], idx) => {
    const ry = y + 11 + idx * 5
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(8)
    pdf.setTextColor(100, 116, 139)
    pdf.text(label, rightBoxX + 4, ry)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(15, 23, 42)
    pdf.text(sanitizeForPDF(val), rightBoxX + boxWidth - 4, ry, { align: 'right' })
  })

  y += boxHeight + 8

  // Items Table Header
  const colX = {
    num: margin + 2,
    desc: margin + 10,
    qty: margin + 104,
    price: margin + 126,
    disc: margin + 146,
    amt: pageWidth - margin - 2,
  }

  if (template === 'classic') {
    pdf.setFillColor(241, 245, 249)
    pdf.rect(margin, y, contentWidth, 8, 'F')
    pdf.setDrawColor(30, 41, 59)
    pdf.line(margin, y, pageWidth - margin, y)
    pdf.line(margin, y + 8, pageWidth - margin, y + 8)
    pdf.setTextColor(15, 23, 42)
  } else if (template === 'executive') {
    pdf.setFillColor(239, 246, 255)
    pdf.rect(margin, y, contentWidth, 8, 'F')
    pdf.setTextColor(30, 58, 138)
  } else {
    pdf.setFillColor(...primaryRGB)
    pdf.rect(margin, y, contentWidth, 8, 'F')
    pdf.setTextColor(255, 255, 255)
  }

  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(8.5)
  pdf.text('#', colX.num, y + 5.5)
  pdf.text('Description', colX.desc, y + 5.5)
  pdf.text('Qty', colX.qty, y + 5.5, { align: 'right' })
  pdf.text('Price', colX.price, y + 5.5, { align: 'right' })
  pdf.text('Disc.', colX.disc, y + 5.5, { align: 'right' })
  pdf.text('Amount', colX.amt, y + 5.5, { align: 'right' })
  y += 8

  // Items Rows
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(8.5)
  ;(invoice.items || []).forEach((item, idx) => {
    const { net } = calculateItemTotal(item)
    const descLines = pdf.splitTextToSize(
      sanitizeForPDF(item.description || 'Product / Service'),
      84
    )
    const rowH = Math.max(8, descLines.length * 4.2 + 3.8)

    if (y + rowH > pageHeight - 60) {
      pdf.addPage()
      y = 18
    }

    pdf.setTextColor(100, 116, 139)
    pdf.text(String(idx + 1), colX.num, y + 5.5)
    pdf.setTextColor(15, 23, 42)
    pdf.text(descLines, colX.desc, y + 5.5)
    pdf.text(String(item.quantity ?? 0), colX.qty, y + 5.5, { align: 'right' })
    pdf.text(formatMoneyPDF(item.price), colX.price, y + 5.5, { align: 'right' })
    pdf.text(Number(item.discount) > 0 ? `${item.discount}%` : '-', colX.disc, y + 5.5, {
      align: 'right',
    })
    pdf.setFont('helvetica', 'bold')
    pdf.text(formatMoneyPDF(net), colX.amt, y + 5.5, { align: 'right' })
    pdf.setFont('helvetica', 'normal')

    y += rowH
    pdf.setDrawColor(226, 232, 240)
    pdf.setLineWidth(0.2)
    pdf.line(margin, y, pageWidth - margin, y)
  })

  y += 8

  // Amount in Words (Left) & Totals (Right)
  const wordsBoxW = 102
  const wordsText = pdf.splitTextToSize(sanitizeForPDF(numberToWords(totals.grandTotal)), wordsBoxW - 8)
  const wordsBoxH = Math.max(18, 9 + wordsText.length * 4)

  pdf.setFillColor(239, 246, 255)
  pdf.setDrawColor(191, 219, 254)
  pdf.roundedRect(margin, y, wordsBoxW, wordsBoxH, 2, 2, 'FD')
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(7)
  pdf.setTextColor(29, 78, 216)
  pdf.text('AMOUNT IN WORDS', margin + 4, y + 5.5)
  pdf.setFontSize(8.5)
  pdf.setTextColor(30, 41, 59)
  pdf.text(wordsText, margin + 4, y + 10.5)

  const totX = margin + wordsBoxW + 8
  const totEndX = pageWidth - margin
  let ty = y + 3
  const addTotalRow = (label, value, color = [71, 85, 105]) => {
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(8.5)
    pdf.setTextColor(...color)
    pdf.text(label, totX, ty)
    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(15, 23, 42)
    pdf.text(value, totEndX, ty, { align: 'right' })
    ty += 5.5
  }

  addTotalRow('Subtotal', formatMoneyPDF(totals.subtotal))
  if (totals.totalDiscount > 0) {
    addTotalRow('Discount Saved', `-${formatMoneyPDF(totals.totalDiscount)}`, [100, 116, 139])
  }
  if (isIGST) {
    addTotalRow(`IGST (${invoice.gstRate}%)`, formatMoneyPDF(totals.igst))
  } else {
    addTotalRow(`CGST (${halfRate}%)`, formatMoneyPDF(totals.cgst))
    addTotalRow(`SGST (${halfRate}%)`, formatMoneyPDF(totals.sgst))
  }

  ty += 1.5
  if (template === 'classic') {
    pdf.setDrawColor(30, 41, 59)
    pdf.setLineWidth(0.5)
    pdf.line(totX, ty - 2, totEndX, ty - 2)
    pdf.line(totX, ty + 7, totEndX, ty + 7)
    pdf.setTextColor(15, 23, 42)
  } else {
    pdf.setFillColor(...primaryRGB)
    pdf.roundedRect(totX - 2, ty - 2.5, totEndX - totX + 4, 9.5, 1.5, 1.5, 'F')
    pdf.setTextColor(255, 255, 255)
  }
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(10)
  pdf.text('Grand Total', totX + 1, ty + 4)
  pdf.text(formatMoneyPDF(totals.grandTotal), totEndX - 1, ty + 4, { align: 'right' })

  y = Math.max(y + wordsBoxH, ty + 10) + 12

  // Notes & Terms
  pdf.setDrawColor(226, 232, 240)
  pdf.setLineWidth(0.25)
  pdf.line(margin, y, pageWidth - margin, y)
  y += 6

  if (invoice.notes) {
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(7.5)
    pdf.setTextColor(100, 116, 139)
    pdf.text('NOTES', margin, y)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(8)
    pdf.setTextColor(71, 85, 105)
    const noteLines = pdf.splitTextToSize(sanitizeForPDF(invoice.notes), 105)
    pdf.text(noteLines, margin, y + 4.5)
    y += 4.5 + noteLines.length * 3.8 + 4
  }

  if (invoice.terms) {
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(7.5)
    pdf.setTextColor(100, 116, 139)
    pdf.text('TERMS & CONDITIONS', margin, y)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(8)
    pdf.setTextColor(71, 85, 105)
    const termLines = pdf.splitTextToSize(sanitizeForPDF(invoice.terms), 105)
    pdf.text(termLines, margin, y + 4.5)
  }

  // Authorized Signatory (bottom right)
  const sigY = Math.max(y + 22, pageHeight - 28)
  if (invoice.signature && String(invoice.signature).startsWith('data:image')) {
    try {
      const sigFormat = invoice.signature.includes('png') ? 'PNG' : 'JPEG'
      pdf.addImage(invoice.signature, sigFormat, pageWidth - margin - 46, sigY - 16, 40, 14)
    } catch {
      // Skip signature if unsupported format
    }
  }
  pdf.setDrawColor(148, 163, 184)
  pdf.setLineWidth(0.3)
  pdf.line(pageWidth - margin - 52, sigY, pageWidth - margin, sigY)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(8.5)
  pdf.setTextColor(30, 41, 59)
  pdf.text(sanitizeForPDF(invoice.business?.name || 'Authorized Signatory'), pageWidth - margin - 26, sigY + 4.5, {
    align: 'center',
  })
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(7.5)
  pdf.setTextColor(100, 116, 139)
  pdf.text('Authorized Signatory', pageWidth - margin - 26, sigY + 8.5, { align: 'center' })

  pdf.save(filename)
}
