import { useEffect, useMemo, useState } from 'react'
import {
  Users, Building2, Layers3, Wallet,
  Search, RefreshCw, ChevronLeft, ChevronRight,
  ArrowUp, ArrowDown, Download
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

type SortKey = 'emp_id' | 'name' | 'dept_id' | 'salary' | 'hiredate' | 'company' | 'grade'

const columns: { key: SortKey; label: string }[] = [
  { key: 'emp_id', label: 'ID' },
  { key: 'name', label: 'Employee Name' },
  { key: 'dept_id', label: 'Department' },
  { key: 'salary', label: 'Salary' },
  { key: 'hiredate', label: 'Hire Date' },
  { key: 'company', label: 'Company' },
  { key: 'grade', label: 'Grade' },
]

function sortValue(e: Employee, key: SortKey): string | number {
  switch (key) {
    case 'emp_id': return e.emp_id
    case 'name': return `${e.first_name} ${e.last_name}`.toLowerCase()
    case 'dept_id': return e.dept_id ?? -1
    case 'salary': return Number(e.salary || 0)
    case 'hiredate': return e.hiredate ?? ''
    case 'company': return (e.company ?? '').toLowerCase()
    case 'grade': return (e.grade ?? '').toLowerCase()
  }
}

function csvCell(value: unknown): string {
  const text = value == null ? '' : String(value)
  return `"${text.replace(/"/g, '""')}"`
}

function CompanyEmployees({ token }: { token: string }) {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [company, setCompany] = useState('')
  const [dept, setDept] = useState('')
  const [grade, setGrade] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('emp_id')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)

  const pageSize = 50

  const loadEmployees = () => {
    setLoading(true)
    setError('')

    fetch('http://localhost:8080/api/company-employees', {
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

  const options = useMemo(() => ({
    companies: Array.from(new Set(employees.map(e => e.company).filter(Boolean))).sort(),
    depts: Array.from(new Set(employees.map(e => e.dept_id).filter(d => d != null))).sort((a, b) => Number(a) - Number(b)),
    grades: Array.from(new Set(employees.map(e => e.grade).filter(Boolean))).sort(),
  }), [employees])

  const analytics = useMemo(() => {
    const companies = new Set(employees.map(e => e.company).filter(Boolean))
    const departments = new Set(employees.map(e => e.dept_id).filter(Boolean))
    const totalSalary = employees.reduce((sum, e) => sum + Number(e.salary || 0), 0)

    const departmentCounts = new Map<string, number>()
    const companyCounts = new Map<string, number>()

    employees.forEach(e => {
      const department = e.dept_id == null ? 'Unassigned' : String(e.dept_id)
      departmentCounts.set(department, (departmentCounts.get(department) || 0) + 1)

      const companyName = e.company || 'Unassigned'
      companyCounts.set(companyName, (companyCounts.get(companyName) || 0) + 1)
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

    const list = employees.filter(emp => {
      if (company && emp.company !== company) return false
      if (dept && String(emp.dept_id) !== dept) return false
      if (grade && emp.grade !== grade) return false
      if (!term) return true
      return `${emp.emp_id} ${emp.first_name} ${emp.last_name} ${emp.dept_id} ${emp.company} ${emp.grade}`
        .toLowerCase().includes(term)
    })

    const factor = sortDir === 'asc' ? 1 : -1
    return [...list].sort((a, b) => {
      const x = sortValue(a, sortKey)
      const y = sortValue(b, sortKey)
      if (x < y) return -1 * factor
      if (x > y) return 1 * factor
      return 0
    })
  }, [employees, search, company, dept, grade, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize)
  const money = (value: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value)

  const changeSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
    setPage(1)
  }

  const resetFilters = () => {
    setSearch('')
    setCompany('')
    setDept('')
    setGrade('')
    setPage(1)
  }

  const exportCsv = () => {
    const header = ['ID', 'First Name', 'Last Name', 'Department', 'Salary', 'Hire Date', 'Company', 'Grade']
    const lines = filtered.map(e => [
      e.emp_id, e.first_name, e.last_name, e.dept_id ?? '',
      e.salary, e.hiredate ? String(e.hiredate).slice(0, 10) : '',
      e.company ?? '', e.grade ?? ''
    ].map(csvCell).join(','))

    const csv = '\uFEFF' + [header.map(csvCell).join(','), ...lines].join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'company-employees.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const cards = [
    { title: 'Total Employees', value: employees.length.toLocaleString('en-IN'), icon: Users, note: 'Live database records' },
    { title: 'Companies', value: analytics.companies.toLocaleString('en-IN'), icon: Building2, note: 'Unique companies' },
    { title: 'Departments', value: analytics.departments.toLocaleString('en-IN'), icon: Layers3, note: 'Unique departments' },
    { title: 'Average Salary', value: money(analytics.averageSalary), icon: Wallet, note: 'Across all employees' }
  ]

  const selectStyle = {
    padding: '10px 12px',
    border: '1px solid #e9edf4',
    borderRadius: 9,
    background: '#f6f7fb',
    color: '#172033',
    fontSize: 13
  }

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
          {analytics.companyCounts.map(([companyName, count]) => (
            <div className="department-row" key={companyName}>
              <div className="department-label">
                <strong>{companyName}</strong>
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
            <p>Search, filter, sort and export employee records</p>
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

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 18 }}>
          <select style={selectStyle} value={company} onChange={e => { setCompany(e.target.value); setPage(1) }}>
            <option value="">All companies</option>
            {options.companies.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          <select style={selectStyle} value={dept} onChange={e => { setDept(e.target.value); setPage(1) }}>
            <option value="">All departments</option>
            {options.depts.map(d => <option key={String(d)} value={String(d)}>Department {d}</option>)}
          </select>

          <select style={selectStyle} value={grade} onChange={e => { setGrade(e.target.value); setPage(1) }}>
            <option value="">All grades</option>
            {options.grades.map(g => <option key={g} value={g}>{g}</option>)}
          </select>

          <button
            onClick={resetFilters}
            style={{ ...selectStyle, background: 'white', cursor: 'pointer' }}
          >
            Reset
          </button>

          <button
            className="primary-button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            style={{ marginLeft: 'auto' }}
          >
            <Download size={17} /> Export CSV
          </button>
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
                    {columns.map(col => (
                      <th
                        key={col.key}
                        onClick={() => changeSort(col.key)}
                        style={{ cursor: 'pointer', userSelect: 'none' }}
                      >
                        {col.label}
                        {sortKey === col.key && (
                          sortDir === 'asc'
                            ? <ArrowUp size={13} style={{ marginLeft: 5, verticalAlign: 'middle' }} />
                            : <ArrowDown size={13} style={{ marginLeft: 5, verticalAlign: 'middle' }} />
                        )}
                      </th>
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