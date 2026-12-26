import { useRef, useState } from 'react'
import {
  ArrowLeft,
  Download,
  Eye,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react'
import InvoicePreview from './InvoicePreview'
import {
  calculateItemTotal,
  formatCurrency,
  generateInvoiceNumber,
} from '../utils/invoiceUtils'
import { downloadInvoicePDF } from '../utils/pdfExport'

const TEMPLATES = [
  { id: 'modern', name: 'Modern Blue' },
  { id: 'classic', name: 'Classic Minimal' },
  { id: 'executive', name: 'Executive Split' },
]

const GST_RATES = [0, 5, 12, 18, 28]

export default function InvoiceEditor({
  initialInvoice,
  existingInvoices,
  initialMode = 'edit',
  isLoggedIn = false,
  savedBusinesses = [],
  onOpenAuth,
  onSave,
  onGuestDownloadComplete,
  onBack,
}) {
  const [invoice, setInvoice] = useState(initialInvoice)
  const [mobileTab, setMobileTab] = useState(initialMode === 'preview' ? 'preview' : 'edit')
  const [isExporting, setIsExporting] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const previewRef = useRef(null)

  const updateField = (field, value) => {
    setInvoice((prev) => ({ ...prev, [field]: value }))
  }

  const updateBusiness = (field, value) => {
    setInvoice((prev) => ({
      ...prev,
      business: { ...prev.business, [field]: value },
    }))
  }

  const updateCustomer = (field, value) => {
    setInvoice((prev) => ({
      ...prev,
      customer: { ...prev.customer, [field]: value },
    }))
  }

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      updateBusiness('logo', reader.result)
    }
    reader.readAsDataURL(file)
  }

  const handleSignatureUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      updateField('signature', reader.result)
    }
    reader.readAsDataURL(file)
  }

  const addItem = () => {
    setInvoice((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          description: '',
          quantity: 1,
          price: 0,
          discount: 0,
        },
      ],
    }))
  }

  const updateItem = (index, field, value) => {
    setInvoice((prev) => {
      const next = [...prev.items]
      next[index] = { ...next[index], [field]: value }
      return { ...prev, items: next }
    })
  }

  const removeItem = (index) => {
    setInvoice((prev) => {
      if (prev.items.length === 1) return prev
      return { ...prev, items: prev.items.filter((_, i) => i !== index) }
    })
  }

  const handleSave = () => {
    onSave(invoice)
    setSavedNotice(true)
    setTimeout(() => setSavedNotice(false), 2000)
  }

  const handleDownloadPDF = async () => {
    setIsExporting(true)
    try {
      const safeName = (invoice.invoiceNumber || 'invoice').replace(/[^a-zA-Z0-9-_]/g, '_')
      await downloadInvoicePDF(invoice, `${safeName}.pdf`)
      if (!isLoggedIn && onGuestDownloadComplete) {
        setTimeout(() => {
          onGuestDownloadComplete()
        }, 400)
      }
    } catch (err) {
      console.error('PDF export failed:', err)
      alert('Failed to generate PDF. Please try using the Print button and choosing "Save as PDF".')
    } finally {
      setIsExporting(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="space-y-4">
      {!isLoggedIn && (
        <div className="no-print flex flex-col items-start justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 sm:flex-row sm:items-center">
          <p>
            <strong>Guest Mode:</strong> After downloading the PDF, all details will be cleared automatically. Login to save this invoice.
          </p>
          {onOpenAuth && (
            <button
              onClick={onOpenAuth}
              className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Login / Sign Up
            </button>
          )}
        </div>
      )}

      {/* Action Toolbar */}
      <div className="no-print flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900">
              {invoice.invoiceNumber}
            </h1>
            <p className="text-xs text-slate-500">
              Live A4 preview updates automatically as you edit
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Template Selector */}
          <select
            value={invoice.template}
            onChange={(e) => updateField('template', e.target.value)}
            aria-label="Invoice Template"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            {TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                Template: {t.name}
              </option>
            ))}
          </select>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>

          <button
            onClick={handleDownloadPDF}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {isExporting ? 'Generating...' : 'Download PDF'}
          </button>

          <button
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            <Save className="h-4 w-4" />
            {savedNotice ? 'Saved!' : 'Save Invoice'}
          </button>
        </div>
      </div>

      {/* Mobile View Toggle */}
      <div className="no-print flex rounded-xl border border-slate-200 bg-white p-1 lg:hidden">
        <button
          onClick={() => setMobileTab('edit')}
          className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-colors ${
            mobileTab === 'edit' ? 'bg-blue-600 text-white' : 'text-slate-600'
          }`}
        >
          Edit Invoice
        </button>
        <button
          onClick={() => setMobileTab('preview')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-colors ${
            mobileTab === 'preview' ? 'bg-blue-600 text-white' : 'text-slate-600'
          }`}
        >
          <Eye className="h-4 w-4" />
          Live Preview
        </button>
      </div>

      {/* Split Workspace */}
      <div className="print-grid-reset grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form Column */}
        <div
          className={`no-print space-y-5 lg:col-span-6 ${
            mobileTab === 'preview' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Business Details */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">Business Details</h2>
              {savedBusinesses.length > 0 && (
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const biz = savedBusinesses.find((b) => b.id === e.target.value)
                    if (!biz) return
                    setInvoice((prev) => ({
                      ...prev,
                      business: {
                        name: biz.name || '',
                        logo: biz.logo || '',
                        address: biz.address || '',
                        phone: biz.phone || '',
                        gstin: biz.gstin || '',
                      },
                      signature: biz.signature || '',
                    }))
                  }}
                  aria-label="Switch saved business"
                  className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 focus:border-blue-500 focus:outline-none"
                >
                  <option value="" disabled>
                    Switch Business Profile
                  </option>
                  {savedBusinesses.map((b, idx) => (
                    <option key={b.id} value={b.id}>
                      {b.name || `Business ${idx + 1}`}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Business Name
                </label>
                <input
                  type="text"
                  value={invoice.business.name}
                  onChange={(e) => updateBusiness('name', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Business Logo
                </label>
                <div className="flex items-center gap-3">
                  {invoice.business.logo && (
                    <img
                      src={invoice.business.logo}
                      alt="Business logo"
                      className="h-10 w-10 rounded-lg border border-slate-200 object-contain p-0.5"
                    />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Logo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                  {invoice.business.logo && (
                    <button
                      type="button"
                      onClick={() => updateBusiness('logo', '')}
                      className="text-xs font-medium text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Address
                </label>
                <textarea
                  rows={2}
                  value={invoice.business.address}
                  onChange={(e) => updateBusiness('address', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={invoice.business.phone}
                  onChange={(e) => updateBusiness('phone', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  GSTIN
                </label>
                <input
                  type="text"
                  value={invoice.business.gstin}
                  onChange={(e) => updateBusiness('gstin', e.target.value.toUpperCase())}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
          </section>

          {/* Invoice Meta & GST */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">Invoice &amp; Tax Settings</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Invoice Number
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={invoice.invoiceNumber}
                    onChange={(e) => updateField('invoiceNumber', e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                  <button
                    type="button"
                    title="Auto-generate new number"
                    onClick={() =>
                      updateField('invoiceNumber', generateInvoiceNumber(existingInvoices))
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-slate-600 hover:bg-slate-100"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Status
                </label>
                <select
                  value={invoice.status}
                  onChange={(e) => updateField('status', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="paid">Paid</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Invoice Date
                </label>
                <input
                  type="date"
                  value={invoice.invoiceDate}
                  onChange={(e) => updateField('invoiceDate', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Due Date
                </label>
                <input
                  type="date"
                  value={invoice.dueDate}
                  onChange={(e) => updateField('dueDate', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  GST Type
                </label>
                <select
                  value={invoice.gstType}
                  onChange={(e) => updateField('gstType', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="cgst_sgst">Intra-State (CGST + SGST)</option>
                  <option value="igst">Inter-State (IGST)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  GST Rate (%)
                </label>
                <select
                  value={invoice.gstRate}
                  onChange={(e) => updateField('gstRate', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  {GST_RATES.map((rate) => (
                    <option key={rate} value={rate}>
                      {rate}% GST
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Customer Details */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">Customer Details</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Customer Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Acme Enterprises"
                  value={invoice.customer.name}
                  onChange={(e) => updateCustomer('name', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Customer Address
                </label>
                <textarea
                  rows={2}
                  placeholder="Street, City, State, PIN"
                  value={invoice.customer.address}
                  onChange={(e) => updateCustomer('address', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Phone
                </label>
                <input
                  type="text"
                  placeholder="+91 ..."
                  value={invoice.customer.phone}
                  onChange={(e) => updateCustomer('phone', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Customer GSTIN
                </label>
                <input
                  type="text"
                  placeholder="Optional"
                  value={invoice.customer.gstin}
                  onChange={(e) => updateCustomer('gstin', e.target.value.toUpperCase())}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
          </section>

          {/* Items */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Products / Services</h2>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Item
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {invoice.items.map((item, idx) => {
                const { net } = calculateItemTotal(item)
                return (
                  <div
                    key={item.id || idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <input
                        type="text"
                        placeholder="Item or service description"
                        value={item.description}
                        onChange={(e) => updateItem(idx, 'description', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        disabled={invoice.items.length === 1}
                        title="Remove item"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-2.5 grid grid-cols-4 gap-2">
                      <div>
                        <label className="mb-0.5 block text-[10px] font-semibold uppercase text-slate-500">
                          Qty
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={item.quantity}
                          onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[10px] font-semibold uppercase text-slate-500">
                          Price (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={item.price}
                          onChange={(e) => updateItem(idx, 'price', e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[10px] font-semibold uppercase text-slate-500">
                          Disc (%)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={item.discount}
                          onChange={(e) => updateItem(idx, 'discount', e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[10px] font-semibold uppercase text-slate-500">
                          Total
                        </label>
                        <div className="flex h-[30px] items-center justify-end rounded-lg bg-white px-2 text-xs font-bold text-slate-800 ring-1 ring-inset ring-slate-200">
                          {formatCurrency(net)}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Payment, Notes & Terms */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">
              Payment &amp; Additional Info
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Payment Method
                </label>
                <select
                  value={invoice.paymentMethod}
                  onChange={(e) => updateField('paymentMethod', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option>Bank Transfer (NEFT/RTGS)</option>
                  <option>UPI</option>
                  <option>UPI / Bank Transfer</option>
                  <option>Credit / Debit Card</option>
                  <option>Cash</option>
                  <option>Cheque</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Payment Terms
                </label>
                <input
                  type="text"
                  value={invoice.paymentTerms}
                  onChange={(e) => updateField('paymentTerms', e.target.value)}
                  placeholder="e.g. Net 15 Days"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={invoice.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Authorized Signature
                </label>
                <div className="flex items-center gap-3">
                  {invoice.signature && (
                    <img
                      src={invoice.signature}
                      alt="Authorized signature"
                      className="h-12 max-w-[160px] rounded-lg border border-slate-200 bg-white object-contain p-1"
                    />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Signature
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSignatureUpload}
                      className="hidden"
                    />
                  </label>
                  {invoice.signature && (
                    <button
                      type="button"
                      onClick={() => updateField('signature', '')}
                      className="text-xs font-medium text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  PNG or JPG image. Appears above the Authorized Signatory line in preview, print, and PDF.
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Terms &amp; Conditions
                </label>
                <textarea
                  rows={3}
                  value={invoice.terms}
                  onChange={(e) => updateField('terms', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Live A4 Preview Column */}
        <div
          className={`invoice-preview-wrapper lg:col-span-6 ${
            mobileTab === 'edit' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="sticky top-20">
            <InvoicePreview ref={previewRef} invoice={invoice} />
          </div>
        </div>
      </div>
    </div>
  )
}
