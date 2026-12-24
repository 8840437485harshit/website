import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  FileText,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import StatusBadge from './StatusBadge'
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatDate,
  getEffectiveStatus,
} from '../utils/invoiceUtils'

export default function InvoiceList({
  invoices,
  onCreateNew,
  onEdit,
  onPreview,
  onDuplicate,
  onDelete,
  onTogglePaid,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const enriched = useMemo(
    () =>
      invoices
        .map((inv) => ({
          ...inv,
          effectiveStatus: getEffectiveStatus(inv),
          totals: calculateInvoiceTotals(inv.items, inv.gstType, inv.gstRate),
        }))
        .sort((a, b) => (b.invoiceDate || '').localeCompare(a.invoiceDate || '')),
    [invoices]
  )

  const counts = useMemo(() => {
    return {
      all: enriched.length,
      paid: enriched.filter((i) => i.effectiveStatus === 'paid').length,
      unpaid: enriched.filter((i) => i.effectiveStatus === 'unpaid').length,
      overdue: enriched.filter((i) => i.effectiveStatus === 'overdue').length,
    }
  }, [enriched])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return enriched.filter((inv) => {
      if (statusFilter !== 'all' && inv.effectiveStatus !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        (inv.invoiceNumber || '').toLowerCase().includes(q) ||
        (inv.customer?.name || '').toLowerCase().includes(q) ||
        (inv.invoiceDate || '').toLowerCase().includes(q) ||
        formatDate(inv.invoiceDate).toLowerCase().includes(q)
      )
    })
  }, [enriched, searchQuery, statusFilter])

  const tabs = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'paid', label: 'Paid', count: counts.paid },
    { id: 'unpaid', label: 'Unpaid', count: counts.unpaid },
    { id: 'overdue', label: 'Overdue', count: counts.overdue },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Invoices</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, duplicate, edit, and manage all saved invoices.
          </p>
        </div>
        <button
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          New Invoice
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                statusFilter === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                  statusFilter === tab.id
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search invoice #, customer, or date..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <FileText className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No matching invoices found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search query or status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Invoice #</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Invoice Date</th>
                  <th className="px-5 py-3">Due Date</th>
                  <th className="px-5 py-3">Grand Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filtered.map((inv) => (
                  <tr key={inv.id} className="transition-colors hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-blue-600">
                      <button
                        onClick={() => onPreview(inv)}
                        className="hover:underline"
                      >
                        {inv.invoiceNumber}
                      </button>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">
                        {inv.customer?.name || 'Unnamed Customer'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {inv.customer?.gstin ? `GSTIN: ${inv.customer.gstin}` : 'No GSTIN'}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                      {formatDate(inv.invoiceDate)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                      {formatDate(inv.dueDate)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">
                      {formatCurrency(inv.totals.grandTotal)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <button
                        onClick={() => onTogglePaid(inv.id)}
                        title="Click to toggle Paid / Unpaid"
                        className="cursor-pointer focus:outline-none"
                      >
                        <StatusBadge status={inv.effectiveStatus} />
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => onTogglePaid(inv.id)}
                          title={inv.status === 'paid' ? 'Mark as Unpaid' : 'Mark as Paid'}
                          className={`rounded-lg p-1.5 transition-colors ${
                            inv.status === 'paid'
                              ? 'text-emerald-600 hover:bg-emerald-50'
                              : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-600'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onPreview(inv)}
                          title="Preview & Download PDF"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onEdit(inv)}
                          title="Edit"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onDuplicate(inv)}
                          title="Duplicate"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onDelete(inv.id)}
                          title="Delete"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
