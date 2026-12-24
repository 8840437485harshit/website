import { forwardRef } from 'react'
import {
  calculateInvoiceTotals,
  calculateItemTotal,
  formatCurrency,
  formatDate,
  getEffectiveStatus,
  numberToWords,
} from '../utils/invoiceUtils'

const InvoicePreview = forwardRef(function InvoicePreview({ invoice }, ref) {
  const template = invoice.template || 'modern'
  const totals = calculateInvoiceTotals(invoice.items, invoice.gstType, invoice.gstRate)
  const effectiveStatus = getEffectiveStatus(invoice)
  const isIGST = invoice.gstType === 'igst'
  const halfRate = (Number(invoice.gstRate) || 0) / 2

  const statusColor =
    effectiveStatus === 'paid'
      ? '#059669'
      : effectiveStatus === 'overdue'
        ? '#e11d48'
        : '#d97706'

  const statusLabel = effectiveStatus.toUpperCase()

  const headerClasses =
    template === 'executive'
      ? 'bg-blue-700 text-white px-8 py-7'
      : template === 'classic'
        ? 'border-b-2 border-slate-800 px-8 pb-5 pt-7'
        : 'border-b border-slate-200 px-8 pb-6 pt-7'

  const accentBar =
    template === 'modern' ? <div className="h-2 w-full bg-blue-600" /> : null

  const tableHeaderClass =
    template === 'classic'
      ? 'border-y border-slate-800 bg-slate-100 text-slate-900'
      : template === 'executive'
        ? 'bg-blue-50 text-blue-900 border-y border-blue-200'
        : 'bg-blue-600 text-white'

  return (
    <div
      ref={ref}
      id="invoice-print-area"
      className="print-only-container mx-auto w-full max-w-[794px] overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-800 shadow-lg"
      style={{ minHeight: '1050px' }}
    >
      {accentBar}

      {/* Header */}
      <div className={headerClasses}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            {invoice.business?.logo ? (
              <img
                src={invoice.business.logo}
                alt={invoice.business.name || 'Logo'}
                className={`h-14 w-14 rounded-lg object-contain ${
                  template === 'executive'
                    ? 'bg-white p-1'
                    : 'border border-slate-200 bg-white p-1'
                }`}
              />
            ) : (
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-lg font-bold ${
                  template === 'executive'
                    ? 'bg-white/20 text-white'
                    : template === 'classic'
                      ? 'bg-slate-800 text-white'
                      : 'bg-blue-600 text-white'
                }`}
              >
                {(invoice.business?.name || 'B').charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1
                className={`text-xl font-bold tracking-tight ${
                  template === 'executive' ? 'text-white' : 'text-slate-900'
                }`}
              >
                {invoice.business?.name || 'Your Business Name'}
              </h1>
              <p
                className={`mt-1 max-w-xs text-xs leading-relaxed ${
                  template === 'executive' ? 'text-blue-100' : 'text-slate-600'
                }`}
              >
                {invoice.business?.address || 'Business Address'}
              </p>
              <div
                className={`mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs ${
                  template === 'executive' ? 'text-blue-100' : 'text-slate-600'
                }`}
              >
                {invoice.business?.phone && <span>Phone: {invoice.business.phone}</span>}
                {invoice.business?.gstin && (
                  <span className="font-semibold">GSTIN: {invoice.business.gstin}</span>
                )}
              </div>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <h2
              className={`text-2xl font-extrabold tracking-wide ${
                template === 'executive'
                  ? 'text-white'
                  : template === 'classic'
                    ? 'text-slate-900'
                    : 'text-blue-600'
              }`}
            >
              TAX INVOICE
            </h2>
            <p
              className={`mt-1 text-sm font-semibold ${
                template === 'executive' ? 'text-blue-100' : 'text-slate-700'
              }`}
            >
              {invoice.invoiceNumber || 'INV-YYYY-0001'}
            </p>
            <span
              className="mt-2 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider"
              style={{
                backgroundColor: template === 'executive' ? '#ffffff' : `${statusColor}18`,
                color: statusColor,
                border: `1px solid ${statusColor}40`,
              }}
            >
              {statusLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="space-y-6 px-8 py-6">
        {/* Bill To & Invoice Meta */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div
            className={`rounded-lg p-4 ${
              template === 'classic'
                ? 'border border-slate-300'
                : 'border border-slate-100 bg-slate-50/80'
            }`}
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Billed To
            </p>
            <p className="mt-1.5 text-sm font-bold text-slate-900">
              {invoice.customer?.name || 'Customer Name'}
            </p>
            {invoice.customer?.address && (
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {invoice.customer.address}
              </p>
            )}
            {invoice.customer?.phone && (
              <p className="mt-1 text-xs text-slate-600">
                Phone: {invoice.customer.phone}
              </p>
            )}
            {invoice.customer?.gstin && (
              <p className="mt-1 text-xs font-semibold text-slate-700">
                GSTIN: {invoice.customer.gstin}
              </p>
            )}
          </div>

          <div
            className={`rounded-lg p-4 ${
              template === 'classic'
                ? 'border border-slate-300'
                : 'border border-slate-100 bg-slate-50/80'
            }`}
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Invoice Details
            </p>
            <div className="mt-2 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice Date</span>
                <span className="font-semibold text-slate-900">
                  {formatDate(invoice.invoiceDate)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Due Date</span>
                <span className="font-semibold text-slate-900">
                  {formatDate(invoice.dueDate)}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="shrink-0 whitespace-nowrap text-slate-500">Payment Method</span>
                <span className="text-right font-semibold text-slate-900">
                  {invoice.paymentMethod || '-'}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="shrink-0 whitespace-nowrap text-slate-500">Payment Terms</span>
                <span className="text-right font-semibold text-slate-900">
                  {invoice.paymentTerms || '-'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className={tableHeaderClass}>
                <th className="w-8 px-3 py-2.5 font-semibold">#</th>
                <th className="px-3 py-2.5 font-semibold">Description</th>
                <th className="px-3 py-2.5 text-right font-semibold">Qty</th>
                <th className="px-3 py-2.5 text-right font-semibold">Price</th>
                <th className="px-3 py-2.5 text-right font-semibold">Disc.</th>
                <th className="px-3 py-2.5 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(invoice.items || []).map((item, idx) => {
                const { net } = calculateItemTotal(item)
                return (
                  <tr key={item.id || idx}>
                    <td className="px-3 py-3 text-slate-500">{idx + 1}</td>
                    <td className="px-3 py-3 font-medium text-slate-900">
                      {item.description || 'Product / Service'}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-700">
                      {item.quantity}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-700">
                      {formatCurrency(item.price)}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-700">
                      {Number(item.discount) > 0 ? `${item.discount}%` : '-'}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency(net)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Totals & Amount in Words */}
        <div className="grid grid-cols-1 gap-6 pt-2 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                Amount in Words
              </p>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-slate-800">
                {numberToWords(totals.grandTotal)}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs sm:col-span-5">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-medium text-slate-900">
                {formatCurrency(totals.subtotal)}
              </span>
            </div>
            {totals.totalDiscount > 0 && (
              <div className="flex justify-between text-slate-500">
                <span>Discount Saved</span>
                <span>-{formatCurrency(totals.totalDiscount)}</span>
              </div>
            )}
            {isIGST ? (
              <div className="flex justify-between text-slate-600">
                <span>IGST ({invoice.gstRate}%)</span>
                <span className="font-medium text-slate-900">
                  {formatCurrency(totals.igst)}
                </span>
              </div>
            ) : (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>CGST ({halfRate}%)</span>
                  <span className="font-medium text-slate-900">
                    {formatCurrency(totals.cgst)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>SGST ({halfRate}%)</span>
                  <span className="font-medium text-slate-900">
                    {formatCurrency(totals.sgst)}
                  </span>
                </div>
              </>
            )}
            <div
              className={`mt-2 flex justify-between rounded-lg px-3 py-2.5 text-sm font-bold ${
                template === 'classic'
                  ? 'border-y-2 border-slate-800 text-slate-900'
                  : 'bg-blue-600 text-white'
              }`}
            >
              <span>Grand Total</span>
              <span>{formatCurrency(totals.grandTotal)}</span>
            </div>
          </div>
        </div>

        {/* Notes & Terms */}
        <div className="grid grid-cols-1 gap-6 border-t border-slate-200 pt-5 sm:grid-cols-2">
          <div className="space-y-3 text-xs">
            {invoice.notes && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Notes
                </p>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-600">
                  {invoice.notes}
                </p>
              </div>
            )}
            {invoice.terms && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Terms &amp; Conditions
                </p>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-600">
                  {invoice.terms}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-col items-start justify-end sm:items-end">
            <div className="flex w-48 flex-col items-center">
              {invoice.signature ? (
                <img
                  src={invoice.signature}
                  alt="Authorized Signature"
                  className="mb-1.5 h-14 max-w-[160px] object-contain"
                />
              ) : (
                <div className="h-10" />
              )}
              <div className="w-full border-t border-slate-300 pt-2 text-center">
                <p className="text-xs font-semibold text-slate-800">
                  {invoice.business?.name || 'Authorized Signatory'}
                </p>
                <p className="text-[10px] text-slate-500">Authorized Signatory</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
})

export default InvoicePreview
