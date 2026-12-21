import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  TrendingUp, TrendingDown, Wallet, ReceiptText,
  Plus, RefreshCw, Pencil, Trash2, Search,
} from 'lucide-react'

type EntryType = 'INCOME' | 'EXPENSE'

type Entry = {
  id: number
  type: EntryType
  category: string
  amount: number
  entryDate: string
  description: string | null
}

type FormState = {
  type: EntryType
  category: string
  amount: string
  entryDate: string
  description: string
}

const API = 'http://localhost:8080/api/finance'

const CATEGORIES = [
  'Sales', 'Services', 'Salary', 'Rent', 'Marketing',
  'Software', 'Travel', 'Utilities', 'Other',
]

const today = () => new Date().toISOString().slice(0, 10)

const emptyForm = (): FormState => ({
  type: 'INCOME',
  category: '',
  amount: '',
  entryDate: today(),
  description: '',
})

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

export default function Finance({
  token,
  role,
}: {
  token: string
  role: string
}) {
  const canEdit = role === 'ADMIN' || role === 'HR'
  const canDelete = role === 'ADMIN'

  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm())
  const [saving, setSaving] = useState(false)
  const [filter, setFilter] = useState<'ALL' | EntryType>('ALL')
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
        return r.json() as Promise<Entry[]>
      })
      .then(setEntries)
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : 'Failed to load entries'),
      )
      .finally(() => setLoading(false))
  }

  useEffect(load, [token])

  const stats = useMemo(() => {
    let income = 0
    let expense = 0
    const months = new Map<string, { income: number; expense: number }>()

    entries.forEach((e) => {
      const amount = Number(e.amount ?? 0)
      const month = String(e.entryDate).slice(0, 7)
      const cur = months.get(month) ?? { income: 0, expense: 0 }
      if (e.type === 'INCOME') {
        income += amount
        cur.income += amount
      } else {
        expense += amount
        cur.expense += amount
      }
      months.set(month, cur)
    })

    const chart = Array.from(months, ([month, v]) => ({
      month,
      Income: v.income,
      Expense: v.expense,
    }))
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-12)

    return { income, expense, balance: income - expense, chart }
  }, [entries])

  const visible = useMemo(() => {
    const term = search.toLowerCase().trim()
    return entries.filter((e) => {
      if (filter !== 'ALL' && e.type !== filter) return false
      if (!term) return true
      return `${e.category} ${e.description ?? ''} ${e.entryDate}`
        .toLowerCase()
        .includes(term)
    })
  }, [entries, filter, search])

  const closeForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm())
  }

  const startEdit = (e: Entry) => {
    setEditingId(e.id)
    setForm({
      type: e.type,
      category: e.category,
      amount: String(e.amount),
      entryDate: String(e.entryDate).slice(0, 10),
      description: e.description ?? '',
    })
    setShowForm(true)
  }

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    setSaving(true)
    setError('')
    try {
      const res = await fetch(editingId ? `${API}/${editingId}` : API, {
        method: editingId ? 'PUT' : 'POST',
        headers,
        body: JSON.stringify({
          type: form.type,
          category: form.category.trim(),
          amount: Number(form.amount),
          entryDate: form.entryDate,
          description: form.description.trim() || null,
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

  const remove = async (e: Entry) => {
    if (!window.confirm(`Delete this ${e.category} entry?`)) return
    try {
      const res = await fetch(`${API}/${e.id}`, {
        method: 'DELETE',
        headers,
      })
      if (!res.ok) {
        throw new Error(
          res.status === 403
            ? 'Only an Admin can delete entries.'
            : `Delete failed (${res.status})`,
        )
      }
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  const cards = [
    { title: 'Total Income', value: inr(stats.income), icon: TrendingUp },
    { title: 'Total Expense', value: inr(stats.expense), icon: TrendingDown },
    { title: 'Net Balance', value: inr(stats.balance), icon: Wallet },
    { title: 'Entries', value: entries.length.toLocaleString('en-IN'), icon: ReceiptText },
  ]

  return (
    <div className="company-page">
      <div className="company-heading">
        <div>
          <p className="eyebrow">ACCOUNTS</p>
          <h1>Finance</h1>
          <p className="subtitle">Track income, expenses and balance.</p>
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
            <Plus size={17} /> {showForm ? 'Close Form' : 'New Entry'}
          </button>
        </div>
      </div>

      {error && <div className="company-error">{error}</div>}

      <div className="stats-grid company-stats">
        {cards.map((c) => {
          const Icon = c.icon
          const negative = c.title === 'Net Balance' && stats.balance < 0
          return (
            <div className="stat-card" key={c.title}>
              <div className="stat-top">
                <span>{c.title}</span>
                <span className="stat-icon">
                  <Icon size={20} />
                </span>
              </div>
              <h2 style={negative ? { color: '#dc3545' } : undefined}>
                {loading ? '...' : c.value}
              </h2>
              <p>Live database records</p>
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
          <h3>{editingId ? 'Edit Entry' : 'New Entry'}</h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            <select
              style={inputStyle}
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as EntryType })}
            >
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expense</option>
            </select>
            <input
              required
              list="finance-categories"
              placeholder="Category"
              style={inputStyle}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
            <datalist id="finance-categories">
              {CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <input
              required
              type="number"
              min="1"
              step="any"
              placeholder="Amount (INR)"
              style={inputStyle}
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
            <input
              required
              type="date"
              style={inputStyle}
              value={form.entryDate}
              onChange={(e) => setForm({ ...form, entryDate: e.target.value })}
            />
          </div>

          <textarea
            placeholder="Description (optional)"
            maxLength={300}
            rows={2}
            style={inputStyle}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <div>
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Entry' : 'Save Entry'}
            </button>
          </div>
        </form>
      )}

      <div className="panel department-panel">
        <div className="panel-heading">
          <div>
            <h3>Income vs Expense</h3>
            <p>Monthly totals (last 12 months with data)</p>
          </div>
        </div>
        {stats.chart.length === 0 ? (
          <p className="empty-message">Add an entry to see the chart.</p>
        ) : (
          <div style={{ width: '100%', height: 260, marginTop: 16 }}>
            <ResponsiveContainer>
              <BarChart data={stats.chart}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v) => inr(Number(v))} />
                <Legend />
                <Bar dataKey="Income" fill="#22a06b" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Expense" fill="#dc3545" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="panel employee-table-panel">
        <div className="table-heading">
          <div>
            <h3>All Entries</h3>
            <p>Showing {visible.length} of {entries.length}</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div className="employee-search">
              <Search size={17} />
              <input
                value={search}
                placeholder="Search category, note, date..."
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              style={{ ...inputStyle, width: 'auto' }}
              value={filter}
              onChange={(e) => setFilter(e.target.value as 'ALL' | EntryType)}
            >
              <option value="ALL">All types</option>
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expense</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="empty-message">Loading entries...</p>
        ) : visible.length === 0 ? (
          <p className="empty-message">No entries yet. Click New Entry to add one.</p>
        ) : (
          <div className="company-table-wrap">
            <table className="company-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((e) => {
                  const income = e.type === 'INCOME'
                  const color = income ? '#22a06b' : '#dc3545'
                  return (
                    <tr key={e.id}>
                      <td>{String(e.entryDate).slice(0, 10)}</td>
                      <td>
                        <span
                          className="grade-tag"
                          style={{ background: `${color}22`, color }}
                        >
                          {income ? 'Income' : 'Expense'}
                        </span>
                      </td>
                      <td><strong>{e.category}</strong></td>
                      <td style={{ color, fontWeight: 700 }}>
                        {income ? '+' : '-'}{inr(Number(e.amount))}
                      </td>
                      <td>{e.description || '-'}</td>
                      <td>
                        <button
                          disabled={!canEdit}
                          onClick={() => startEdit(e)}
                          style={{ marginRight: 8, padding: '6px 10px' }}
                          title="Edit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          disabled={!canDelete}
                          onClick={() => remove(e)}
                          style={{ padding: '6px 10px', color: 'white', background: '#dc3545', border: 0, borderRadius: 5 }}
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}