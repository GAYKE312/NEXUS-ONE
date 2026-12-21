import { useEffect, useState } from 'react'

interface Employee {
  id: number
  name: string
  email: string
  department: string
  salary: number
}

const initialForm = {
  name: '',
  email: '',
  department: '',
  salary: ''
}

function Employees({ token, role }: { token: string; role: string }) {
  const canEdit = role === 'ADMIN' || role === 'HR'
  const canDelete = role === 'ADMIN'
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState(initialForm)
  const [search, setSearch] = useState('')

  const loadEmployees = async () => {
    try {
      setLoading(true)
      setError('')
      const response = await fetch('http://localhost:8080/api/employees', { headers: { Authorization: `Bearer ${token}` } })
      if (!response.ok) throw new Error()
      setEmployees(await response.json())
    } catch {
      setError('Backend connection failed.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEmployees()
  }, [])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    try {
      const response = await fetch(
        editingId
          ? `http://localhost:8080/api/employees/${editingId}`
          : 'http://localhost:8080/api/employees',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            ...form,
            salary: Number(form.salary)
          })
        }
      )

      if (!response.ok) throw new Error()

      alert(editingId ? 'Employee updated!' : 'Employee added!')
      setForm(initialForm)
      setEditingId(null)
      setShowForm(false)
      await loadEmployees()
    } catch {
      alert('Operation failed. Please check backend.')
    }
  }

  const editEmployee = (employee: Employee) => {
    setEditingId(employee.id)
    setForm({
      name: employee.name,
      email: employee.email,
      department: employee.department,
      salary: String(employee.salary)
    })
    setShowForm(true)
  }

  const deleteEmployee = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this employee?')) return

    try {
      const response = await fetch(
        `http://localhost:8080/api/employees/${id}`,
        { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }
      )

      if (!response.ok) throw new Error()

      alert('Employee deleted!')
      await loadEmployees()
    } catch {
      alert('Delete failed. Please check backend.')
    }
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(initialForm)
  }

  const filteredEmployees = employees.filter(employee =>
    [employee.name, employee.email, employee.department]
      .some(value => value.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div style={{ background: 'white', padding: 25, borderRadius: 13 }}>
      <h2>Employees Management</h2>
      <p style={{ color: '#8993a5', margin: '10px 0 20px' }}>
        Manage your company employees
      </p>

      <button disabled={!canEdit} onClick={() => {
        if (showForm) closeForm()
        else {
          setEditingId(null)
          setForm(initialForm)
          setShowForm(true)
        }
      }} style={{ background: '#6558e8', color: 'white', border: 0, padding: '10px 18px', borderRadius: 8, marginRight: 10 }}>
        {showForm ? 'Close Form' : '+ Add Employee'}
      </button>

      <button onClick={loadEmployees}
        style={{ background: '#222b3d', color: 'white', border: 0, padding: '10px 18px', borderRadius: 8 }}>
        Refresh Employees
      </button>

      {showForm && (
        <form onSubmit={handleSubmit}
          style={{ display: 'grid', gap: 12, maxWidth: 450, margin: '25px 0' }}>
          <h3>{editingId ? 'Edit Employee' : 'Add New Employee'}</h3>

          <input required placeholder="Employee Name" value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })} />

          <input required type="email" placeholder="Email Address" value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })} />

          <input required placeholder="Department" value={form.department}
            onChange={e => setForm({ ...form, department: e.target.value })} />

          <input required type="number" min="0" placeholder="Salary" value={form.salary}
            onChange={e => setForm({ ...form, salary: e.target.value })} />

          <button type="submit"
            style={{ background: '#6558e8', color: 'white', border: 0, padding: 12, borderRadius: 8 }}>
            {editingId ? 'Update Employee' : 'Save Employee'}
          </button>
        </form>
      )}

      <input
        type="search"
        placeholder="Search by name, email or department..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        style={{ display: 'block', width: '100%', maxWidth: 450, padding: 12, marginTop: 20, marginBottom: 20, border: '1px solid #ddd', borderRadius: 8 }}
      />

      {loading && <p>Loading employees...</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}

      {!loading && !error && (
        filteredEmployees.length === 0 ? <p>No matching employees found.</p> : (
          <div style={{ overflowX: 'auto', marginTop: 25 }}>
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th>ID</th><th>Name</th><th>Email</th>
                  <th>Department</th><th>Salary</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map(employee => (
                  <tr key={employee.id}>
                    <td>{employee.id}</td>
                    <td>{employee.name}</td>
                    <td>{employee.email}</td>
                    <td>{employee.department}</td>
                    <td>₹{employee.salary}</td>
                    <td>
                      <button onClick={() => editEmployee(employee)} disabled={!canEdit}
                        style={{ marginRight: 8, padding: '6px 10px', cursor: 'pointer' }}>
                        Edit
                      </button>
                      <button onClick={() => deleteEmployee(employee.id)} disabled={!canDelete}
                        style={{ padding: '6px 10px', color: 'white', background: '#dc3545', border: 0, borderRadius: 5, cursor: 'pointer' }}>
                        Delete
                      </button>
                    </td>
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

export default Employees
