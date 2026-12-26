import { useEffect, useState } from 'react'
import Navbar from './components/Navbar'
import Dashboard from './components/Dashboard'
import InvoiceList from './components/InvoiceList'
import InvoiceEditor from './components/InvoiceEditor'
import AuthModal from './components/AuthModal'
import ProfileModal from './components/ProfileModal'
import { createEmptyInvoice } from './data/sampleInvoices'
import { generateInvoiceNumber } from './utils/invoiceUtils'

const SESSION_KEY = 'billflow_current_user_v1'
const USERS_KEY = 'billflow_users_v1'

function getUserStorageKey(user) {
  return user ? `billflow_invoices_user_${user.email}` : null
}

function getProfileStorageKey(user) {
  return user ? `billflow_profile_user_${user.email}` : null
}

function normalizeProfile(raw) {
  if (!raw) return null
  if (Array.isArray(raw.businesses)) {
    return raw
  }
  // Migrate legacy single-business profile
  if (raw.business) {
    const biz = {
      id: 'biz_default',
      ...raw.business,
      signature: raw.signature || '',
    }
    return {
      businesses: [biz],
      activeBusinessId: biz.id,
    }
  }
  return null
}

function loadProfileForUser(user) {
  const key = getProfileStorageKey(user)
  if (!key) return null
  try {
    const raw = localStorage.getItem(key)
    return raw ? normalizeProfile(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

function loadCurrentUser() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function loadInvoicesForUser(user) {
  const key = getUserStorageKey(user)
  if (!key) return []
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // Ignore storage errors
  }
  return []
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(loadCurrentUser)
  const [userProfile, setUserProfile] = useState(() => loadProfileForUser(loadCurrentUser()))
  const [invoices, setInvoices] = useState(() => loadInvoicesForUser(loadCurrentUser()))
  const [activeView, setActiveView] = useState('dashboard') // dashboard | invoices | editor
  const [editingInvoice, setEditingInvoice] = useState(null)
  const [editorMode, setEditorMode] = useState('edit')
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const [toast, setToast] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3500)
  }

  // Persist invoices ONLY when a user is logged in
  useEffect(() => {
    const key = getUserStorageKey(currentUser)
    if (!key) return
    try {
      localStorage.setItem(key, JSON.stringify(invoices))
    } catch {
      // Ignore quota errors
    }
  }, [invoices, currentUser])

  const handleAuthSuccess = (user) => {
    setCurrentUser(user)
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user))
    } catch {
      // Ignore storage errors
    }
    const userInvoices = loadInvoicesForUser(user)
    setUserProfile(loadProfileForUser(user))
    setInvoices(userInvoices)
    setAuthModalOpen(false)
    showToast(`Welcome, ${user.name}! Your invoices are saved automatically.`)
  }

  const handleSaveProfile = ({ name, businesses, activeBusinessId }) => {
    if (!currentUser) return
    const updatedUser = { ...currentUser, name }
    const updatedProfile = { businesses, activeBusinessId }
    setCurrentUser(updatedUser)
    setUserProfile(updatedProfile)
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(updatedUser))
      localStorage.setItem(getProfileStorageKey(updatedUser), JSON.stringify(updatedProfile))
      const rawUsers = localStorage.getItem(USERS_KEY)
      if (rawUsers) {
        const users = JSON.parse(rawUsers).map((u) =>
          u.email === updatedUser.email ? { ...u, name } : u
        )
        localStorage.setItem(USERS_KEY, JSON.stringify(users))
      }
    } catch {
      // Ignore storage errors
    }
    setProfileModalOpen(false)
    showToast('Business profiles saved! New invoices will auto-fill your default business.')
  }

  const handleLogout = () => {
    setCurrentUser(null)
    setUserProfile(null)
    try {
      localStorage.removeItem(SESSION_KEY)
    } catch {
      // Ignore storage errors
    }
    setInvoices([])
    setEditingInvoice(null)
    setActiveView('dashboard')
    showToast('Logged out. Guest mode active — details clear after PDF download.')
  }

  const handleCreateNew = () => {
    const nextNum = generateInvoiceNumber(invoices)
    const blank = createEmptyInvoice(invoices, nextNum)
    if (currentUser && userProfile?.businesses?.length > 0) {
      const activeBiz =
        userProfile.businesses.find((b) => b.id === userProfile.activeBusinessId) ||
        userProfile.businesses[0]
      blank.business = {
        name: activeBiz.name || '',
        logo: activeBiz.logo || '',
        address: activeBiz.address || '',
        phone: activeBiz.phone || '',
        gstin: activeBiz.gstin || '',
      }
      if (activeBiz.signature) {
        blank.signature = activeBiz.signature
      }
    }
    setEditingInvoice(blank)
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
    if (!currentUser) {
      setAuthModalOpen(true)
      showToast('Please login or sign up to save your invoice.')
      return
    }
    setInvoices((prev) => {
      const exists = prev.some((i) => i.id === savedInvoice.id)
      if (exists) {
        return prev.map((i) => (i.id === savedInvoice.id ? savedInvoice : i))
      }
      return [savedInvoice, ...prev]
    })
    showToast('Invoice saved to your account!')
  }

  const handleGuestDownloadComplete = () => {
    const nextNum = generateInvoiceNumber([])
    setEditingInvoice(createEmptyInvoice([], nextNum))
    setInvoices([])
    showToast('PDF downloaded! Guest details have been cleared. Login to save next time.')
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
        currentUser={currentUser}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenProfile={() => setProfileModalOpen(true)}
        onLogout={handleLogout}
      />

      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      <ProfileModal
        isOpen={profileModalOpen}
        user={currentUser}
        profile={userProfile}
        onClose={() => setProfileModalOpen(false)}
        onSave={handleSaveProfile}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {!currentUser && activeView !== 'editor' && (
          <div className="no-print mb-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center">
            <p>
              <span className="font-bold">Guest Mode:</span> You can generate &amp; download invoices without signing in, and details will automatically clear after download. <strong>Login / Sign Up</strong> to save your invoices permanently.
            </p>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Login / Sign Up
            </button>
          </div>
        )}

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
            key={editingInvoice.id}
            initialInvoice={editingInvoice}
            existingInvoices={invoices}
            initialMode={editorMode}
            isLoggedIn={Boolean(currentUser)}
            savedBusinesses={currentUser ? userProfile?.businesses || [] : []}
            onOpenAuth={() => setAuthModalOpen(true)}
            onSave={handleSave}
            onGuestDownloadComplete={handleGuestDownloadComplete}
            onBack={() => setActiveView('invoices')}
          />
        )}
      </main>
    </div>
  )
}
