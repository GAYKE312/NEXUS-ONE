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
  BriefcaseBusiness, Activity, CircleCheck, Wallet,
  Plus, RefreshCw, Pencil, Trash2,
} from 'lucide-react'

type Status = 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED'

type Project = {
  id: number
  name: string
  client: string | null
  status: Status
  budget: number | null
  deadline: string | null
  progress: number
}

type FormState = {
  name: string
  client: string
  status: Status
  budget: string
  deadline: string
  progress: string
}

const API = 'http://localhost:8080/api/projects'

const STATUSES: Status[] = ['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED']

const LABEL: Record<Status, string> = {
  PLANNING: 'Planning',
  ACTIVE: 'Active',
  ON_HOLD: 'On Hold',
  COMPLETED: 'Completed',
}

const COLOR: Record<Status, string> = {
  PLANNING: '#3b82f6',
  ACTIVE: '#22a06b',
  ON_HOLD: '#f59e0b',
  COMPLETED: '#6558e8',
}

const emptyForm: FormState = {
  name: '',
  client: '',
  status: 'PLANNING',
  budget: '',
  deadline: '',
  progress: '0',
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

export default function Projects({
  token,
  role,
}: {
  token: string
  role: string
}) {
  const canEdit = role === 'ADMIN' || role === 'HR'
  const canDelete = role === 'ADMIN'

  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [filter, setFilter] = useState<'ALL' | Status>('ALL')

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
        return r.json() as Promise<Project[]>
      })
      .then(setProjects)
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : 'Failed to load projects'),
      )
      .finally(() => setLoading(false))
  }

  useEffect(load, [token])

  const stats = useMemo(() => {
    const counts: Record<Status, number> = {
      PLANNING: 0,
      ACTIVE: 0,
      ON_HOLD: 0,
      COMPLETED: 0,
    }
    let budget = 0
    projects.forEach((p) => {
      counts[p.status] += 1
      budget += Number(p.budget ?? 0)
    })
    return {
      counts,
      budget,
      chart: STATUSES.map((s) => ({ name: LABEL[s], value: counts[s] })),
    }
  }, [projects])

  const visible = projects.filter((p) => filter === 'ALL' || p.status === filter)

  const closeForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  const startEdit = (p: Project) => {
    setEditingId(p.id)
    setForm({
      name: p.name,
      client: p.client ?? '',
      status: p.status,
      budget: p.budget == null ? '' : String(p.budget),
      deadline: p.deadline ? String(p.deadline).slice(0, 10) : '',
      progress: String(p.progress),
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
          client: form.client.trim() || null,
          status: form.status,
          budget: form.budget === '' ? null : Number(form.budget),
          deadline: form.deadline || null,
          progress: Number(form.progress || 0),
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

  const remove = async (p: Project) => {
    if (!window.confirm(`Delete project "${p.name}"?`)) return
    try {
      const res = await fetch(`${API}/${p.id}`, {
        method: 'DELETE',
        headers,
      })
      if (!res.ok) {
        throw new Error(
          res.status === 403
            ? 'Only an Admin can delete projects.'
            : `Delete failed (${res.status})`,
        )
      }
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  const today = new Date().toISOString().slice(0, 10)

  const cards = [
    { title: 'Total Projects', value: projects.length.toLocaleString('en-IN'), icon: BriefcaseBusiness },
    { title: 'Active', value: stats.counts.ACTIVE.toLocaleString('en-IN'), icon: Activity },
    { title: 'Completed', value: stats.counts.COMPLETED.toLocaleString('en-IN'), icon: CircleCheck },
    { title: 'Total Budget', value: inr(stats.budget), icon: Wallet },
  ]

  return (
    <div className="company-page">
      <div className="company-heading">
        <div>
          <p className="eyebrow">DELIVERY</p>
          <h1>Projects</h1>
          <p className="subtitle">Track project status, budget and deadlines.</p>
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
            <Plus size={17} /> {showForm ? 'Close Form' : 'New Project'}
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
          <h3>{editingId ? 'Edit Project' : 'New Project'}</h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            <input
              required
              placeholder="Project name"
              style={inputStyle}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              placeholder="Client"
              style={inputStyle}
              value={form.client}
              onChange={(e) => setForm({ ...form, client: e.target.value })}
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
              placeholder="Budget (INR)"
              style={inputStyle}
              value={form.budget}
              onChange={(e) => setForm({ ...form, budget: e.target.value })}
            />
            <input
              type="date"
              style={inputStyle}
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
            <input
              type="number"
              min="0"
              max="100"
              placeholder="Progress %"
              style={inputStyle}
              value={form.progress}
              onChange={(e) => setForm({ ...form, progress: e.target.value })}
            />
          </div>

          <div>
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Project' : 'Save Project'}
            </button>
          </div>
        </form>
      )}

      <div className="panel department-panel">
        <div className="panel-heading">
          <div>
            <h3>Projects by Status</h3>
            <p>How many projects are in each stage</p>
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
            <h3>All Projects</h3>
            <p>Showing {visible.length} of {projects.length}</p>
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

        {loading ? (
          <p className="empty-message">Loading projects...</p>
        ) : visible.length === 0 ? (
          <p className="empty-message">No projects yet. Click New Project to add one.</p>
        ) : (
          <div className="company-table-wrap">
            <table className="company-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Client</th>
                  <th>Status</th>
                  <th>Budget</th>
                  <th>Deadline</th>
                  <th style={{ minWidth: 150 }}>Progress</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => {
                  const deadline = p.deadline ? String(p.deadline).slice(0, 10) : ''
                  const overdue = !!deadline && deadline < today && p.status !== 'COMPLETED'
                  return (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.client || '-'}</td>
                      <td>
                        <span
                          className="grade-tag"
                          style={{ background: `${COLOR[p.status]}22`, color: COLOR[p.status] }}
                        >
                          {LABEL[p.status]}
                        </span>
                      </td>
                      <td>{p.budget == null ? '-' : inr(Number(p.budget))}</td>
                      <td style={overdue ? { color: '#dc3545', fontWeight: 700 } : undefined}>
                        {deadline || '-'}{overdue ? ' (overdue)' : ''}
                      </td>
                      <td>
                        <div className="department-track">
                          <div className="department-fill" style={{ width: `${p.progress}%` }} />
                        </div>
                        <small>{p.progress}%</small>
                      </td>
                      <td>
                        <button
                          disabled={!canEdit}
                          onClick={() => startEdit(p)}
                          style={{ marginRight: 8, padding: '6px 10px' }}
                          title="Edit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          disabled={!canDelete}
                          onClick={() => remove(p)}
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