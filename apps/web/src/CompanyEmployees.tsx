import { useEffect, useMemo, useState } from 'react'
import {
  Users, Building2, Layers3, Wallet,
  Search, RefreshCw, ChevronLeft, ChevronRight
} from 'lucide-react'

type Employee = {
  emp_id: number
  first_name: string
  last_name: string
  dept_id: number | null
  salary: number
  hiredate: string
  company: string
  grade: string
}

function CompanyEmployees({ token }: { token: string }) {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const pageSize = 50

  const loadEmployees = () => {
    setLoading(true)
    setError('')

    fetch('http://172.22.51.232:8081/api/company-employees', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(response => {
        if (!response.ok) throw new Error('API error: ' + response.status)
        return response.json()
      })
      .then((data: Employee[]) => setEmployees(data))
      .catch(err => setError('API Error: ' + err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadEmployees()
  }, [token])

  const analytics = useMemo(() => {
    const companies = new Set(employees.map(e => e.company).filter(Boolean))
    const departments = new Set(employees.map(e => e.dept_id).filter(Boolean))
    const totalSalary = employees.reduce((sum, e) => sum + Number(e.salary || 0), 0)

    const departmentCounts = new Map<string, number>()
    const companyCounts = new Map<string, number>()

    employees.forEach(e => {
      const department = e.dept_id == null ? 'Unassigned' : String(e.dept_id)
      departmentCounts.set(department, (departmentCounts.get(department) || 0) + 1)

      const company = e.company || 'Unassigned'
      companyCounts.set(company, (companyCounts.get(company) || 0) + 1)
    })

    const salaries = employees.map(e => Number(e.salary || 0)).filter(v => v > 0)

    return {
      companies: companies.size,
      departments: departments.size,
      averageSalary: employees.length ? totalSalary / employees.length : 0,
      departmentCounts: Array.from(departmentCounts.entries())
        .sort((a, b) => b[1] - a[1]),
      companyCounts: Array.from(companyCounts.entries())
        .sort((a, b) => b[1] - a[1]),
      minSalary: salaries.length ? Math.min(...salaries) : 0,
      maxSalary: salaries.length ? Math.max(...salaries) : 0
    }
  }, [employees])

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim()
    if (!term) return employees

    return employees.filter(emp =>
      `${emp.emp_id} ${emp.first_name} ${emp.last_name} ${emp.dept_id} ${emp.company} ${emp.grade}`
        .toLowerCase().includes(term)
    )
  }, [employees, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize)
  const money = (value: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value)

  const cards = [
    { title: 'Total Employees', value: employees.length.toLocaleString('en-IN'), icon: Users, note: 'Live database records' },
    { title: 'Companies', value: analytics.companies.toLocaleString('en-IN'), icon: Building2, note: 'Unique companies' },
    { title: 'Departments', value: analytics.departments.toLocaleString('en-IN'), icon: Layers3, note: 'Unique departments' },
    { title: 'Average Salary', value: money(analytics.averageSalary), icon: Wallet, note: 'Across all employees' }
  ]

  return (
    <div className="company-page">
      <div className="company-heading">
        <div>
          <p className="eyebrow">WORKFORCE MANAGEMENT</p>
          <h1>Company Employees</h1>
          <p className="subtitle">Live employee data from the company database.</p>
        </div>
        <button className="primary-button" onClick={loadEmployees} disabled={loading}>
          <RefreshCw size={17} /> {loading ? 'Loading...' : 'Refresh Data'}
        </button>
      </div>

      {error && <div className="company-error">{error}</div>}

      <div className="stats-grid company-stats">
        {cards.map(card => {
          const Icon = card.icon
          return (
            <div className="stat-card" key={card.title}>
              <div className="stat-top">
                <span>{card.title}</span>
                <span className="stat-icon"><Icon size={20} /></span>
              </div>
              <h2>{loading ? '...' : card.value}</h2>
              <p>{card.note}</p>
            </div>
          )
        })}
      </div>

      <div className="panel department-panel">
        <div className="panel-heading">
          <div>
            <h3>Department Overview</h3>
            <p>Top departments by employee count</p>
          </div>
        </div>

        {analytics.departmentCounts.length === 0 ? (
          <p className="empty-message">Department analytics will appear when data loads.</p>
        ) : (
          <div className="department-list">
            {analytics.departmentCounts.map(([department, count]) => (
              <div className="department-row" key={department}>
                <div className="department-label">
                  <strong>{department === 'Unassigned' ? 'Unassigned' : `Department ${department}`}</strong>
                  <span>{count.toLocaleString('en-IN')} employees</span>
                </div>
                <div className="department-track">
                  <div
                    className="department-fill"
                    style={{ width: `${(count / employees.length) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="panel department-panel">
        <div className="panel-heading">
          <div>
            <h3>Company Overview</h3>
            <p>Employee distribution across companies</p>
          </div>
        </div>
        <div className="department-list">
          {analytics.companyCounts.map(([company, count]) => (
            <div className="department-row" key={company}>
              <div className="department-label">
                <strong>{company}</strong>
                <span>{count.toLocaleString('en-IN')} employees</span>
              </div>
              <div className="department-track">
                <div
                  className="department-fill"
                  style={{ width: `${(count / employees.length) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel department-panel">
        <div className="panel-heading">
          <div>
            <h3>Salary Analytics</h3>
            <p>Salary summary across loaded employee records</p>
          </div>
        </div>
        <div className="stats-grid">
          <div>
            <p className="subtitle">Lowest Salary</p>
            <h2>{money(analytics.minSalary)}</h2>
          </div>
          <div>
            <p className="subtitle">Average Salary</p>
            <h2>{money(analytics.averageSalary)}</h2>
          </div>
          <div>
            <p className="subtitle">Highest Salary</p>
            <h2>{money(analytics.maxSalary)}</h2>
          </div>
        </div>
      </div>

      <div className="panel employee-table-panel">
        <div className="table-heading">
          <div>
            <h3>Employee Directory</h3>
            <p>Search and browse company employee records</p>
          </div>
          <div className="employee-search">
            <Search size={17} />
            <input
              value={search}
              placeholder="Search name, ID, company, grade..."
              onChange={e => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>
        </div>

        {loading ? (
          <p className="empty-message">Loading employees...</p>
        ) : !error ? (
          <>
            <p className="record-count">
              Showing {visible.length} of {filtered.length.toLocaleString('en-IN')} matching records
            </p>
            <div className="company-table-wrap">
              <table className="company-table">
                <thead>
                  <tr>
                    {['ID', 'Employee Name', 'Department', 'Salary', 'Hire Date', 'Company', 'Grade'].map(h => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map(emp => (
                    <tr key={emp.emp_id}>
                      <td>#{emp.emp_id}</td>
                      <td><strong>{emp.first_name} {emp.last_name}</strong></td>
                      <td>{emp.dept_id ?? '-'}</td>
                      <td>{money(Number(emp.salary || 0))}</td>
                      <td>{emp.hiredate ? String(emp.hiredate).slice(0, 10) : '-'}</td>
                      <td>{emp.company || '-'}</td>
                      <td><span className="grade-tag">{emp.grade || '-'}</span></td>
                    </tr>
                  ))}
                  {visible.length === 0 && (
                    <tr><td colSpan={7} className="empty-message">No matching employees found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span>Page {page} of {totalPages}</span>
              <div>
                <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                  <ChevronLeft size={17} /> Previous
                </button>
                <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                  Next <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}

export default CompanyEmployees
