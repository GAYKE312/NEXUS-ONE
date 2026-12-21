import { useEffect, useState } from 'react'

interface Organization {
  id: number
  name: string
  industry: string
  email: string
  phone: string
  city: string
  website: string
  status: string
  employeeCount: number
}

function Organizations({ token, role }: { token: string; role: string }) {
  const canEdit = role === 'ADMIN' || role === 'HR'
  const [items, setItems] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({
    name: '',
    industry: '',
    email: '',
    phone: '',
    city: '',
    website: '',
    status: 'ACTIVE',
    employeeCount: '0'
  })

  const api = 'http://localhost:8080/api/organizations'

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')
      const res = await fetch(api, { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error('Failed')
      setItems(await res.json())
    } catch {
      setError('Organizations load nahi hue. Backend restart karein.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const resetForm = () => {
    setEditingId(null)
    setForm({
      name: '',
      industry: '',
      email: '',
      phone: '',
      city: '',
      website: '',
      status: 'ACTIVE',
      employeeCount: '0'
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return alert('Organization name zaroori hai.')
    try {
      setBusy(true)
      const res = await fetch(editingId ? `${api}/${editingId}` : api, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...form, employeeCount: Number(form.employeeCount) || 0 })
      })
      if (!res.ok) throw new Error('Failed')
      resetForm()
      await loadData()
    } catch {
      alert('Save failed. Backend check karein.')
    } finally {
      setBusy(false)
    }
  }

  const startEdit = (o: Organization) => {
    setEditingId(o.id)
    setForm({
      name: o.name || '',
      industry: o.industry || '',
      email: o.email || '',
      phone: o.phone || '',
      city: o.city || '',
      website: o.website || '',
      status: o.status || 'ACTIVE',
      employeeCount: String(o.employeeCount ?? 0)
    })
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this organization?')) return
    try {
      setBusy(true)
      await fetch(`${api}/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      await loadData()
    } finally {
      setBusy(false)
    }
  }

  const filtered = items.filter(o => {
    const okStatus = statusFilter === 'ALL' || o.status === statusFilter
    const q = search.toLowerCase()
    const okSearch =
      (o.name || '').toLowerCase().includes(q) ||
      (o.industry || '').toLowerCase().includes(q) ||
      (o.city || '').toLowerCase().includes(q)
    return okStatus && okSearch
  })

  const box = { padding: 10, border: '1px solid #ddd', borderRadius: 8 }

  return (
    <div style={{ background: 'white', padding: 25, borderRadius: 13 }}>
      <h2>Organizations Management</h2>
      <p style={{ color: '#8993a5', margin: '6px 0 18px' }}>
        Manage client companies, branches, and partner organizations.
      </p>

      {canEdit && (
        <form
          onSubmit={handleSubmit}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 10,
            padding: 15,
            background: '#f8fafc',
            borderRadius: 10,
            marginBottom: 20
          }}
        >
          <input placeholder="Organization Name *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} style={box} />
          <input placeholder="Industry" value={form.industry} onChange={e => setForm({ ...form, industry: e.target.value })} style={box} />
          <input placeholder="City" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} style={box} />
          <input placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={box} />
          <input placeholder="Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} style={box} />
          <input placeholder="Website" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} style={box} />
          <input type="number" min="0" placeholder="Team Size" value={form.employeeCount} onChange={e => setForm({ ...form, employeeCount: e.target.value })} style={box} />
          <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} style={box}>
            <option value="ACTIVE">ACTIVE</option>
            <option value="PARTNER">PARTNER</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" disabled={busy} style={{ background: '#6558e8', color: 'white', border: 0, padding: '10px 14px', borderRadius: 8, cursor: 'pointer', flex: 1 }}>
              {editingId ? 'Update' : '+ Add'}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} style={{ background: '#e5e7eb', border: 0, padding: '10px', borderRadius: 8, cursor: 'pointer' }}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      <div style={{ display: 'flex', gap: 10, marginBottom: 18, flexWrap: 'wrap' }}>
        <input placeholder="Search name, industry, city..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...box, minWidth: 240 }} />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={box}>
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="PARTNER">PARTNER</option>
          <option value="INACTIVE">INACTIVE</option>
        </select>
      </div>

      {loading && <p>Loading...</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}

      {!loading && !error && (
        filtered.length === 0 ? (
          <p>No organizations found.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', minWidth: 700 }}>
              <thead>
                <tr style={{ background: '#f5f6fa' }}>
                  <th style={{ padding: 12 }}>ID</th>
                  <th style={{ padding: 12 }}>Name</th>
                  <th style={{ padding: 12 }}>Industry</th>
                  <th style={{ padding: 12 }}>City</th>
                  <th style={{ padding: 12 }}>Contact</th>
                  <th style={{ padding: 12 }}>Team</th>
                  <th style={{ padding: 12 }}>Status</th>
                  {canEdit && <th style={{ padding: 12 }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map(o => (
                  <tr key={o.id} style={{ borderBottom: '1px solid #f0f1f5' }}>
                    <td style={{ padding: 12 }}>{o.id}</td>
                    <td style={{ padding: 12, fontWeight: 600 }}>{o.name}</td>
                    <td style={{ padding: 12 }}>{o.industry || '-'}</td>
                    <td style={{ padding: 12 }}>{o.city || '-'}</td>
                    <td style={{ padding: 12 }}>{o.email || o.phone || '-'}</td>
                    <td style={{ padding: 12 }}>{o.employeeCount ?? 0}</td>
                    <td style={{ padding: 12 }}>{o.status}</td>
                    {canEdit && (
                      <td style={{ padding: 12, display: 'flex', gap: 6 }}>
                        <button onClick={() => startEdit(o)} style={{ background: '#e0e7ff', color: '#3730a3', border: 0, padding: '6px 10px', borderRadius: 6, cursor: 'pointer' }}>
                          Edit
                        </button>
                        <button onClick={() => handleDelete(o.id)} style={{ background: '#fee2e2', color: '#991b1b', border: 0, padding: '6px 10px', borderRadius: 6, cursor: 'pointer' }}>
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  )
}

export default Organizations
