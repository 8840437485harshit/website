import { useEffect, useState } from 'react'
import Navbar from './components/Navbar'
import Dashboard from './components/Dashboard'
import InvoiceList from './components/InvoiceList'
import InvoiceEditor from './components/InvoiceEditor'
import { createEmptyInvoice, SAMPLE_INVOICES } from './data/sampleInvoices'
import { generateInvoiceNumber } from './utils/invoiceUtils'

const STORAGE_KEY = 'billflow_invoices_v1'

function loadInvoices() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch {
    // Ignore storage errors and fall back to sample data
  }
  return SAMPLE_INVOICES
}

export default function App() {
  const [invoices, setInvoices] = useState(loadInvoices)
  const [activeView, setActiveView] = useState('dashboard') // dashboard | invoices | editor
  const [editingInvoice, setEditingInvoice] = useState(null)
  const [editorMode, setEditorMode] = useState('edit')

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(invoices))
    } catch {
      // Ignore quota errors
    }
  }, [invoices])

  const handleCreateNew = () => {
    const nextNum = generateInvoiceNumber(invoices)
    setEditingInvoice(createEmptyInvoice(invoices, nextNum))
    setEditorMode('edit')
    setActiveView('editor')
  }

  const handleEdit = (inv) => {
    setEditingInvoice(JSON.parse(JSON.stringify(inv)))
    setEditorMode('edit')
    setActiveView('editor')
  }

  const handlePreview = (inv) => {
    setEditingInvoice(JSON.parse(JSON.stringify(inv)))
    setEditorMode('preview')
    setActiveView('editor')
  }

  const handleSave = (savedInvoice) => {
    setInvoices((prev) => {
      const exists = prev.some((i) => i.id === savedInvoice.id)
      if (exists) {
        return prev.map((i) => (i.id === savedInvoice.id ? savedInvoice : i))
      }
      return [savedInvoice, ...prev]
    })
  }

  const handleDuplicate = (inv) => {
    const nextNum = generateInvoiceNumber(invoices)
    const copy = {
      ...JSON.parse(JSON.stringify(inv)),
      id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      invoiceNumber: nextNum,
      status: 'unpaid',
    }
    setInvoices((prev) => [copy, ...prev])
  }

  const handleDelete = (id) => {
    if (!window.confirm('Are you sure you want to delete this invoice?')) return
    setInvoices((prev) => prev.filter((i) => i.id !== id))
  }

  const handleTogglePaid = (id) => {
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === id
          ? { ...inv, status: inv.status === 'paid' ? 'unpaid' : 'paid' }
          : inv
      )
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        activeView={activeView}
        onNavigate={(view) => setActiveView(view)}
        onCreateNew={handleCreateNew}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {activeView === 'dashboard' && (
          <Dashboard
            invoices={invoices}
            onCreateNew={handleCreateNew}
            onEdit={handleEdit}
            onPreview={handlePreview}
            onDuplicate={handleDuplicate}
            onDelete={handleDelete}
            onTogglePaid={handleTogglePaid}
            onViewAll={() => setActiveView('invoices')}
          />
        )}

        {activeView === 'invoices' && (
          <InvoiceList
            invoices={invoices}
            onCreateNew={handleCreateNew}
            onEdit={handleEdit}
            onPreview={handlePreview}
            onDuplicate={handleDuplicate}
            onDelete={handleDelete}
            onTogglePaid={handleTogglePaid}
          />
        )}

        {activeView === 'editor' && editingInvoice && (
          <InvoiceEditor
            initialInvoice={editingInvoice}
            existingInvoices={invoices}
            initialMode={editorMode}
            onSave={handleSave}
            onBack={() => setActiveView('invoices')}
          />
        )}
      </main>
    </div>
  )
}
