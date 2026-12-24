export default function StatusBadge({ status }) {
  const styles = {
    paid: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    unpaid: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    overdue: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  }

  const labels = {
    paid: 'Paid',
    unpaid: 'Unpaid',
    overdue: 'Overdue',
  }

  const dotColors = {
    paid: 'bg-emerald-500',
    unpaid: 'bg-amber-500',
    overdue: 'bg-rose-500',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
        styles[status] || styles.unpaid
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotColors[status] || dotColors.unpaid}`} />
      {labels[status] || 'Unpaid'}
    </span>
  )
}
