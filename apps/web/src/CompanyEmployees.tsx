import { useEffect, useMemo, useState } from 'react'

type Employee = {
  emp_id: number
  first_name: string
  last_name: string
  dept_id: number
  salary: number
  hiredate: string
  company: string
  grade: string
}

function CompanyEmployees() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const pageSize = 50

  useEffect(() => {
    fetch('http://localhost:8080/api/company-employees')
      .then(response => {
        if (!response.ok) throw new Error('API error: ' + response.status)
        return response.json()
      })
      .then(data => setEmployees(data))
      .catch(() => setError('Employees data load nahi hua. Backend check karein.'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    const term = search.toLowerCase()
    return employees.filter(emp =>
      `${emp.emp_id} ${emp.first_name} ${emp.last_name} ${emp.company} ${emp.grade}`
        .toLowerCase().includes(term)
    )
  }, [employees, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div className="company-employees">
      <h1>Company Employees</h1>
      <p>Windows MySQL Database — Employee Records</p>

      <h2>Total Employees: {employees.length.toLocaleString('en-IN')}</h2>

      <input
        value={search}
        placeholder="Search employee, company or grade..."
        onChange={e => { setSearch(e.target.value); setPage(1) }}
      />

      {loading && <p>Loading employees...</p>}
      {error && <p>{error}</p>}

      {!loading && !error && (
        <>
          <p>Showing {visible.length} of {filtered.length} records</p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['ID', 'First Name', 'Last Name', 'Department ID', 'Salary', 'Hire Date', 'Company', 'Grade'].map(h =>
                    <th key={h} style={{ padding: 10, borderBottom: '1px solid #ddd', textAlign: 'left' }}>{h}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {visible.map(emp => (
                  <tr key={emp.emp_id}>
                    {[emp.emp_id, emp.first_name, emp.last_name, emp.dept_id, emp.salary, emp.hiredate, emp.company, emp.grade].map((value, i) =>
                      <td key={i} style={{ padding: 10, borderBottom: '1px solid #eee' }}>
                        {value ?? '-'}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 20 }}>
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  )
}

export default CompanyEmployees
