import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Eye,
  FileText,
  IndianRupee,
  Plus,
  Trash2,
} from 'lucide-react'
import StatusBadge from './StatusBadge'
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatDate,
  getEffectiveStatus,
} from '../utils/invoiceUtils'

export default function Dashboard({
  invoices,
  onCreateNew,
  onEdit,
  onPreview,
  onDuplicate,
  onDelete,
  onTogglePaid,
  onViewAll,
}) {
  const enriched = invoices.map((inv) => ({
    ...inv,
    effectiveStatus: getEffectiveStatus(inv),
    totals: calculateInvoiceTotals(inv.items, inv.gstType, inv.gstRate),
  }))

  const totalInvoices = enriched.length
  const totalRevenue = enriched.reduce((sum, inv) => sum + inv.totals.grandTotal, 0)
  const paidInvoices = enriched.filter((inv) => inv.effectiveStatus === 'paid')
  const unpaidInvoices = enriched.filter((inv) => inv.effectiveStatus !== 'paid')
  const overdueCount = enriched.filter((inv) => inv.effectiveStatus === 'overdue').length

  const paidTotal = paidInvoices.reduce((sum, inv) => sum + inv.totals.grandTotal, 0)
  const unpaidTotal = unpaidInvoices.reduce((sum, inv) => sum + inv.totals.grandTotal, 0)

  const recentInvoices = [...enriched]
    .sort((a, b) => (b.invoiceDate || '').localeCompare(a.invoiceDate || ''))
    .slice(0, 5)

  const stats = [
    {
      label: 'Total Invoices',
      value: totalInvoices,
      sub: `${overdueCount} overdue`,
      icon: FileText,
      iconBg: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Total Revenue',
      value: formatCurrency(totalRevenue),
      sub: 'All generated invoices',
      icon: IndianRupee,
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Paid Invoices',
      value: `${paidInvoices.length}`,
      sub: formatCurrency(paidTotal),
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Unpaid / Overdue',
      value: `${unpaidInvoices.length}`,
      sub: formatCurrency(unpaidTotal),
      icon: Clock,
      iconBg: 'bg-amber-50 text-amber-600',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track your billing, GST totals, and invoice payments in one place.
          </p>
        </div>
        <button
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Create New Invoice
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500">{stat.sub}</p>
                </div>
                <div className={`rounded-xl p-2.5 ${stat.iconBg}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Recent Invoices */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent Invoices</h2>
            <p className="text-xs text-slate-500">Your latest 5 created invoices</p>
          </div>
          <button
            onClick={onViewAll}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {recentInvoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <FileText className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">No invoices yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Create your first professional GST invoice in seconds.
            </p>
            <button
              onClick={onCreateNew}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Create Invoice
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 sm:px-6">Invoice #</th>
                  <th className="px-4 py-3 sm:px-6">Customer</th>
                  <th className="px-4 py-3 sm:px-6">Date</th>
                  <th className="px-4 py-3 sm:px-6">Amount</th>
                  <th className="px-4 py-3 sm:px-6">Status</th>
                  <th className="px-4 py-3 text-right sm:px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {recentInvoices.map((inv) => (
                  <tr key={inv.id} className="transition-colors hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-blue-600 sm:px-6">
                      <button
                        onClick={() => onPreview(inv)}
                        className="hover:underline"
                      >
                        {inv.invoiceNumber}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 sm:px-6">
                      <p className="font-medium text-slate-900">
                        {inv.customer?.name || 'Unnamed Customer'}
                      </p>
                      <p className="text-xs text-slate-500">
                        Due {formatDate(inv.dueDate)}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600 sm:px-6">
                      {formatDate(inv.invoiceDate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-900 sm:px-6">
                      {formatCurrency(inv.totals.grandTotal)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 sm:px-6">
                      <button
                        onClick={() => onTogglePaid(inv.id)}
                        title="Click to toggle Paid / Unpaid"
                        className="cursor-pointer focus:outline-none"
                      >
                        <StatusBadge status={inv.effectiveStatus} />
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right sm:px-6">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => onPreview(inv)}
                          title="Preview & Download PDF"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onEdit(inv)}
                          title="Edit Invoice"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onDuplicate(inv)}
                          title="Duplicate Invoice"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onDelete(inv.id)}
                          title="Delete Invoice"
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
