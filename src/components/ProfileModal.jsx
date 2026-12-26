import { useEffect, useState } from 'react'
import { Check, Plus, Save, Trash2, Upload, User, X } from 'lucide-react'

function makeEmptyBusiness() {
  return {
    id: `biz_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    logo: '',
    address: '',
    phone: '',
    gstin: '',
    signature: '',
  }
}

export default function ProfileModal({ isOpen, user, profile, onClose, onSave }) {
  const [name, setName] = useState('')
  const [businesses, setBusinesses] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [defaultId, setDefaultId] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setName(user?.name || '')
    const list =
      profile?.businesses && profile.businesses.length > 0
        ? JSON.parse(JSON.stringify(profile.businesses))
        : [makeEmptyBusiness()]
    setBusinesses(list)
    const active = list.some((b) => b.id === profile?.activeBusinessId)
      ? profile.activeBusinessId
      : list[0].id
    setSelectedId(active)
    setDefaultId(active)
  }, [isOpen, user, profile])

  if (!isOpen || !user) return null

  const activeBiz = businesses.find((b) => b.id === selectedId) || businesses[0] || makeEmptyBusiness()

  const updateBizField = (field, value) => {
    setBusinesses((prev) =>
      prev.map((b) => (b.id === activeBiz.id ? { ...b, [field]: value } : b))
    )
  }

  const handleImageUpload = (e, field) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => updateBizField(field, reader.result)
    reader.readAsDataURL(file)
  }

  const handleAddBusiness = () => {
    const fresh = makeEmptyBusiness()
    setBusinesses((prev) => [...prev, fresh])
    setSelectedId(fresh.id)
  }

  const handleDeleteBusiness = (id) => {
    if (businesses.length <= 1) return
    const next = businesses.filter((b) => b.id !== id)
    setBusinesses(next)
    if (selectedId === id) setSelectedId(next[0].id)
    if (defaultId === id) setDefaultId(next[0].id)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave({
      name: name.trim() || user.name,
      businesses: businesses.map((b) => ({
        ...b,
        name: b.name.trim(),
        address: b.address.trim(),
        phone: b.phone.trim(),
        gstin: b.gstin.trim().toUpperCase(),
      })),
      activeBusinessId: defaultId || businesses[0]?.id,
    })
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Profile &amp; Business Profiles
            </h2>
            <p className="text-xs text-slate-500">
              Save multiple businesses and choose a default for new invoices.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Account Info */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
              />
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* Business Switcher */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Your Businesses ({businesses.length})
              </h3>
              <button
                type="button"
                onClick={handleAddBusiness}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Business
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {businesses.map((biz, idx) => {
                const isSelected = biz.id === activeBiz.id
                const isDefault = biz.id === defaultId
                return (
                  <div
                    key={biz.id}
                    className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(biz.id)}
                      className="flex items-center gap-1.5"
                    >
                      {biz.name || `Business ${idx + 1}`}
                      {isDefault && (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          Default
                        </span>
                      )}
                    </button>
                    {businesses.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteBusiness(biz.id)}
                        title="Delete business"
                        className="ml-1 rounded p-0.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Selected Business Editor */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-800">
                Editing: {activeBiz.name || 'New Business'}
              </p>
              {activeBiz.id !== defaultId ? (
                <button
                  type="button"
                  onClick={() => setDefaultId(activeBiz.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  <Check className="h-3 w-3" />
                  Set as Default
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                  <Check className="h-3 w-3" />
                  Default Business
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Business Name
                </label>
                <input
                  type="text"
                  value={activeBiz.name}
                  onChange={(e) => updateBizField('name', e.target.value)}
                  placeholder="e.g. Acme Solutions"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Business Logo
                </label>
                <div className="flex items-center gap-3">
                  {activeBiz.logo && (
                    <img
                      src={activeBiz.logo}
                      alt="Business logo"
                      className="h-10 w-10 rounded-lg border border-slate-200 bg-white object-contain p-0.5"
                    />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Logo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'logo')}
                      className="hidden"
                    />
                  </label>
                  {activeBiz.logo && (
                    <button
                      type="button"
                      onClick={() => updateBizField('logo', '')}
                      className="text-xs font-medium text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Business Address
                </label>
                <textarea
                  rows={2}
                  value={activeBiz.address}
                  onChange={(e) => updateBizField('address', e.target.value)}
                  placeholder="Street, City, State, PIN"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={activeBiz.phone}
                  onChange={(e) => updateBizField('phone', e.target.value)}
                  placeholder="+91 ..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  GSTIN
                </label>
                <input
                  type="text"
                  value={activeBiz.gstin}
                  onChange={(e) => updateBizField('gstin', e.target.value.toUpperCase())}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm uppercase focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Authorized Signature
                </label>
                <div className="flex items-center gap-3">
                  {activeBiz.signature && (
                    <img
                      src={activeBiz.signature}
                      alt="Signature"
                      className="h-12 max-w-[160px] rounded-lg border border-slate-200 bg-white object-contain p-1"
                    />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Signature
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'signature')}
                      className="hidden"
                    />
                  </label>
                  {activeBiz.signature && (
                    <button
                      type="button"
                      onClick={() => updateBizField('signature', '')}
                      className="text-xs font-medium text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <Save className="h-4 w-4" />
              Save Profiles
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
