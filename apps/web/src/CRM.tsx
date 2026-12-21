import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Contact, Target, Trophy, Wallet,
  Plus, RefreshCw, Pencil, Trash2, Search,
} from 'lucide-react'

type Status = 'LEAD' | 'CONTACTED' | 'QUALIFIED' | 'WON' | 'LOST'

type Customer = {
  id: number
  name: string
  company: string | null
  email: string | null
  phone: string | null
  status: Status
  dealValue: number | null
  notes: string | null
}

type FormState = {
  name: string
  company: string
  email: string
  phone: string
  status: Status
  dealValue: string
  notes: string
}

const API = 'http://localhost:8080/api/customers'

const STATUSES: Status[] = ['LEAD', 'CONTACTED', 'QUALIFIED', 'WON', 'LOST']

const LABEL: Record<Status, string> = {
  LEAD: 'Lead',
  CONTACTED: 'Contacted',
  QUALIFIED: 'Qualified',
  WON: 'Won',
  LOST: 'Lost',
}

const COLOR: Record<Status, string> = {
  LEAD: '#3b82f6',
  CONTACTED: '#f59e0b',
  QUALIFIED: '#6558e8',
  WON: '#22a06b',
  LOST: '#dc3545',
}

const emptyForm: FormState = {
  name: '',
  company: '',
  email: '',
  phone: '',
  status: 'LEAD',
  dealValue: '',
  notes: '',
}

const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n)

const inputStyle = {
  padding: 11,
  border: '1px solid #dce2ec',
  borderRadius: 8,
  fontSize: 14,
  width: '100%',
}

export default function CRM({
  token,
  role,
}: {
  token: string
  role: string
}) {
  const canEdit = role === 'ADMIN' || role === 'HR'
  const canDelete = role === 'ADMIN'

  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [filter, setFilter] = useState<'ALL' | Status>('ALL')
  const [search, setSearch] = useState('')

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }

  const load = () => {
    setLoading(true)
    setError('')
    fetch(API, { headers })
      .then((r) => {
        if (!r.ok) throw new Error(`API error: ${r.status}`)
        return r.json() as Promise<Customer[]>
      })
      .then(setCustomers)
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : 'Failed to load customers'),
      )
      .finally(() => setLoading(false))
  }

  useEffect(load, [token])

  const stats = useMemo(() => {
    const counts: Record<Status, number> = {
      LEAD: 0,
      CONTACTED: 0,
      QUALIFIED: 0,
      WON: 0,
      LOST: 0,
    }
    let pipeline = 0
    let won = 0
    customers.forEach((c) => {
      counts[c.status] += 1
      const v = Number(c.dealValue ?? 0)
      if (c.status === 'WON') won += v
      else if (c.status !== 'LOST') pipeline += v
    })
    return {
      counts,
      pipeline,
      won,
      chart: STATUSES.map((s) => ({ name: LABEL[s], value: counts[s] })),
    }
  }, [customers])

  const visible = useMemo(() => {
    const term = search.toLowerCase().trim()
    return customers.filter((c) => {
      if (filter !== 'ALL' && c.status !== filter) return false
      if (!term) return true
      return `${c.name} ${c.company ?? ''} ${c.email ?? ''} ${c.phone ?? ''}`
        .toLowerCase()
        .includes(term)
    })
  }, [customers, filter, search])

  const closeForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  const startEdit = (c: Customer) => {
    setEditingId(c.id)
    setForm({
      name: c.name,
      company: c.company ?? '',
      email: c.email ?? '',
      phone: c.phone ?? '',
      status: c.status,
      dealValue: c.dealValue == null ? '' : String(c.dealValue),
      notes: c.notes ?? '',
    })
    setShowForm(true)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const res = await fetch(editingId ? `${API}/${editingId}` : API, {
        method: editingId ? 'PUT' : 'POST',
        headers,
        body: JSON.stringify({
          name: form.name.trim(),
          company: form.company.trim() || null,
          email: form.email.trim() || null,
          phone: form.phone.trim() || null,
          status: form.status,
          dealValue: form.dealValue === '' ? null : Number(form.dealValue),
          notes: form.notes.trim() || null,
        }),
      })
      if (!res.ok) {
        throw new Error(
          res.status === 403
            ? 'You do not have permission for this action.'
            : `Save failed (${res.status})`,
        )
      }
      closeForm()
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (c: Customer) => {
    if (!window.confirm(`Delete "${c.name}"?`)) return
    try {
      const res = await fetch(`${API}/${c.id}`, {
        method: 'DELETE',
        headers,
      })
      if (!res.ok) {
        throw new Error(
          res.status === 403
            ? 'Only an Admin can delete customers.'
            : `Delete failed (${res.status})`,
        )
      }
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  const cards = [
    { title: 'Total Contacts', value: customers.length.toLocaleString('en-IN'), icon: Contact },
    { title: 'Qualified', value: stats.counts.QUALIFIED.toLocaleString('en-IN'), icon: Target },
    { title: 'Deals Won', value: stats.counts.WON.toLocaleString('en-IN'), icon: Trophy },
    { title: 'Pipeline Value', value: inr(stats.pipeline), icon: Wallet },
  ]

  return (
    <div className="company-page">
      <div className="company-heading">
        <div>
          <p className="eyebrow">SALES</p>
          <h1>CRM</h1>
          <p className="subtitle">Manage leads, customers and deals.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="primary-button" onClick={load} disabled={loading}>
            <RefreshCw size={17} /> {loading ? 'Loading...' : 'Refresh'}
          </button>
          <button
            className="primary-button"
            disabled={!canEdit}
            onClick={() => (showForm ? closeForm() : setShowForm(true))}
          >
            <Plus size={17} /> {showForm ? 'Close Form' : 'New Contact'}
          </button>
        </div>
      </div>

      {error && <div className="company-error">{error}</div>}

      <div className="stats-grid company-stats">
        {cards.map((c) => {
          const Icon = c.icon
          return (
            <div className="stat-card" key={c.title}>
              <div className="stat-top">
                <span>{c.title}</span>
                <span className="stat-icon">
                  <Icon size={20} />
                </span>
              </div>
              <h2>{loading ? '...' : c.value}</h2>
              <p>Won value: {inr(stats.won)}</p>
            </div>
          )
        })}
      </div>

      {showForm && (
        <form
          className="panel"
          onSubmit={submit}
          style={{ marginBottom: 22, display: 'grid', gap: 14 }}
        >
          <h3>{editingId ? 'Edit Contact' : 'New Contact'}</h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            <input
              required
              placeholder="Full name"
              style={inputStyle}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              placeholder="Company"
              style={inputStyle}
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
            />
            <input
              type="email"
              placeholder="Email"
              style={inputStyle}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <input
              placeholder="Phone"
              style={inputStyle}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <select
              style={inputStyle}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as Status })}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{LABEL[s]}</option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              placeholder="Deal value (INR)"
              style={inputStyle}
              value={form.dealValue}
              onChange={(e) => setForm({ ...form, dealValue: e.target.value })}
            />
          </div>

          <textarea
            placeholder="Notes (optional)"
            maxLength={500}
            rows={3}
            style={inputStyle}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />

          <div>
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Contact' : 'Save Contact'}
            </button>
          </div>
        </form>
      )}

      <div className="panel department-panel">
        <div className="panel-heading">
          <div>
            <h3>Sales Pipeline</h3>
            <p>Contacts at each stage</p>
          </div>
        </div>
        <div style={{ width: '100%', height: 240, marginTop: 16 }}>
          <ResponsiveContainer>
            <BarChart data={stats.chart}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#6558e8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel employee-table-panel">
        <div className="table-heading">
          <div>
            <h3>All Contacts</h3>
            <p>Showing {visible.length} of {customers.length}</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div className="employee-search">
              <Search size={17} />
              <input
                value={search}
                placeholder="Search name, company, email..."
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              style={{ ...inputStyle, width: 'auto' }}
              value={filter}
              onChange={(e) => setFilter(e.target.value as 'ALL' | Status)}
            >
              <option value="ALL">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{LABEL[s]}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p className="empty-message">Loading contacts...</p>
        ) : visible.length === 0 ? (
          <p className="empty-message">No contacts yet. Click New Contact to add one.</p>
        ) : (
          <div className="company-table-wrap">
            <table className="company-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Company</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Deal Value</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong></td>
                    <td>{c.company || '-'}</td>
                    <td>{c.email || '-'}</td>
                    <td>{c.phone || '-'}</td>
                    <td>
                      <span
                        className="grade-tag"
                        style={{ background: `${COLOR[c.status]}22`, color: COLOR[c.status] }}
                      >
                        {LABEL[c.status]}
                      </span>
                    </td>
                    <td>{c.dealValue == null ? '-' : inr(Number(c.dealValue))}</td>
                    <td>
                      <button
                        disabled={!canEdit}
                        onClick={() => startEdit(c)}
                        style={{ marginRight: 8, padding: '6px 10px' }}
                        title="Edit"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        disabled={!canDelete}
                        onClick={() => remove(c)}
                        style={{ padding: '6px 10px', color: 'white', background: '#dc3545', border: 0, borderRadius: 5 }}
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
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