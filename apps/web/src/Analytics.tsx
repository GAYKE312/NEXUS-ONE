import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

type Employee = {
  emp_id: number
  first_name: string
  last_name: string
  dept_id: number | null
  salary: number | string | null
  hiredate: string | null
  company: string | null
  grade: string | null
}

type Point = { name: string; value: number }

const API = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n)

function countBy(items: Employee[], key: (e: Employee) => string): Point[] {
  const m = new Map<string, number>()
  items.forEach((e) => {
    const k = key(e)
    m.set(k, (m.get(k) ?? 0) + 1)
  })
  return Array.from(m, ([name, value]) => ({ name, value })).sort(
    (a, b) => b.value - a.value,
  )
}

function ChartCard(props: {
  title: string
  subtitle: string
  children: React.ReactElement
}) {
  return (
    <div className="panel" style={{ marginTop: 20 }}>
      <div className="panel-heading">
        <div>
          <h3>{props.title}</h3>
          <p>{props.subtitle}</p>
        </div>
      </div>
      <div style={{ width: '100%', height: 280 }}>
        <ResponsiveContainer>{props.children}</ResponsiveContainer>
      </div>
    </div>
  )
}

function SimpleBar(props: { data: Point[]; color: string }) {
  return (
    <BarChart data={props.data}>
      <CartesianGrid strokeDasharray="3 3" vertical={false} />
      <XAxis dataKey="name" />
      <YAxis />
      <Tooltip />
      <Bar dataKey="value" fill={props.color} radius={[6, 6, 0, 0]} />
    </BarChart>
  )
}

export default function Analytics({ token }: { token: string }) {
  const [rows, setRows] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = () => {
    setLoading(true)
    setError('')
    fetch(`${API}/api/company-employees`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => {
        if (!r.ok) throw new Error(`API error: ${r.status}`)
        return r.json() as Promise<Employee[]>
      })
      .then(setRows)
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : 'Failed to load data'),
      )
      .finally(() => setLoading(false))
  }

  useEffect(load, [token])

  const stats = useMemo(() => {
    const salaries = rows
      .map((e) => Number(e.salary ?? 0))
      .filter((s) => s > 0)
    const total = salaries.reduce((a, b) => a + b, 0)
    const avg = salaries.length ? total / salaries.length : 0
    const min = salaries.length ? Math.min(...salaries) : 0
    const max = salaries.length ? Math.max(...salaries) : 0

    const dept = countBy(rows, (e) =>
      e.dept_id == null ? 'Unassigned' : `Dept ${e.dept_id}`,
    )
    const companies = countBy(rows, (e) => e.company ?? 'Unassigned')
    const grades = countBy(rows, (e) => e.grade ?? 'NA').sort((a, b) =>
      a.name.localeCompare(b.name),
    )

    const sum = new Map<string, { total: number; count: number }>()
    rows.forEach((e) => {
      const k = e.dept_id == null ? 'Unassigned' : `Dept ${e.dept_id}`
      const cur = sum.get(k) ?? { total: 0, count: 0 }
      cur.total += Number(e.salary ?? 0)
      cur.count += 1
      sum.set(k, cur)
    })
    const avgByDept: Point[] = Array.from(sum, ([name, v]) => ({
      name,
      value: Math.round(v.total / v.count),
    })).sort((a, b) => a.name.localeCompare(b.name))

    const hires = countBy(
      rows.filter((e) => e.hiredate),
      (e) => String(e.hiredate).slice(0, 4),
    ).sort((a, b) => a.name.localeCompare(b.name))

    const buckets: Point[] = []
    if (salaries.length && max > min) {
      const size = (max - min) / 8
      for (let i = 0; i < 8; i++) {
        const lo = min + i * size
        const hi = i === 7 ? max + 1 : lo + size
        buckets.push({
          name: `${Math.round(lo / 1000)}k`,
          value: salaries.filter((s) => s >= lo && s < hi).length,
        })
      }
    }

    return {
      avg,
      min,
      max,
      dept,
      companies: companies.slice(0, 10),
      companyCount: companies.filter((c) => c.name !== 'Unassigned').length,
      grades,
      avgByDept,
      hires,
      buckets,
    }
  }, [rows])

  const cards = [
    { title: 'Total Employees', value: rows.length.toLocaleString('en-IN') },
    { title: 'Companies', value: stats.companyCount.toLocaleString('en-IN') },
    { title: 'Departments', value: stats.dept.length.toLocaleString('en-IN') },
    { title: 'Average Salary', value: inr(stats.avg) },
  ]

  return (
    <div className="company-page">
      <div className="company-heading">
        <div>
          <p className="eyebrow">INSIGHTS</p>
          <h1>Analytics</h1>
          <p className="subtitle">
            Live charts from the company employee database.
          </p>
        </div>
        <button className="primary-button" onClick={load} disabled={loading}>
          {loading ? 'Loading...' : 'Refresh Data'}
        </button>
      </div>

      {error && <div className="company-error">{error}</div>}

      <div className="stats-grid company-stats">
        {cards.map((c) => (
          <div className="stat-card" key={c.title}>
            <div className="stat-top">
              <span>{c.title}</span>
            </div>
            <h2>{loading ? '...' : c.value}</h2>
            <p>Live database records</p>
          </div>
        ))}
      </div>

      {!loading && !error && rows.length > 0 && (
        <>
          <ChartCard
            title="Employees by Department"
            subtitle="Headcount in each department"
          >
            <SimpleBar data={stats.dept} color="#6558e8" />
          </ChartCard>

          <ChartCard
            title="Average Salary by Department"
            subtitle="Mean salary per department"
          >
            <BarChart data={stats.avgByDept}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" />
              <YAxis tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
              <Tooltip />
              <Bar dataKey="value" fill="#22a06b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ChartCard>

          <ChartCard
            title="Hiring Trend"
            subtitle="Employees hired per year"
          >
            <LineChart data={stats.hires}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#3b82f6"
                strokeWidth={3}
                dot={false}
              />
            </LineChart>
          </ChartCard>

          <ChartCard
            title="Salary Distribution"
            subtitle={`From ${inr(stats.min)} to ${inr(stats.max)}`}
          >
            <SimpleBar data={stats.buckets} color="#f59e0b" />
          </ChartCard>

          <ChartCard
            title="Top Companies"
            subtitle="Companies with the most employees"
          >
            <SimpleBar data={stats.companies} color="#ec4899" />
          </ChartCard>

          <ChartCard title="Grade Distribution" subtitle="Employees per grade">
            <SimpleBar data={stats.grades} color="#14b8a6" />
          </ChartCard>
        </>
      )}

      {!loading && !error && rows.length === 0 && (
        <p className="empty-message">No employee data found.</p>
      )}
    </div>
  )
}