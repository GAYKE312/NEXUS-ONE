import { useEffect, useState } from 'react'

interface DashboardStats {
  organizations: number
  employees: number
  presentToday: number
  projects: number
  customers: number
  revenue: number
}

function Dashboard({ token, userName }: { token: string; userName: string }) {
  const [stats, setStats] = useState<DashboardStats>({
    organizations: 0,
    employees: 0,
    presentToday: 0,
    projects: 0,
    customers: 0,
    revenue: 0
  })
  const [recentAttendance, setRecentAttendance] = useState<any[]>([])
  const [recentOrgs, setRecentOrgs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const loadDashboard = async () => {
    try {
      setLoading(true)
      const headers = { Authorization: `Bearer ${token}` }
      const [orgRes, empRes, attRes, projRes, crmRes, finRes] = await Promise.all([
        fetch('http://localhost:8080/api/organizations', { headers }),
        fetch('http://localhost:8080/api/employees', { headers }),
        fetch('http://localhost:8080/api/attendance', { headers }),
        fetch('http://localhost:8080/api/projects', { headers }),
        fetch('http://localhost:8080/api/customers', { headers }),
        fetch('http://localhost:8080/api/finance', { headers })
      ])

      const orgs = orgRes.ok ? await orgRes.json() : []
      const emps = empRes.ok ? await empRes.json() : []
      const atts = attRes.ok ? await attRes.json() : []
      const projs = projRes.ok ? await projRes.json() : []
      const crms = crmRes.ok ? await crmRes.json() : []
      const fins = finRes.ok ? await finRes.json() : []

      const today = new Date().toISOString().split('T')[0]
      const presentCount = atts.filter((a: any) => a.attendanceDate === today).length

      const totalIncome = fins.reduce((sum: number, f: any) => {
        const amt = Number(f.amount || 0)
        return String(f.type || '').toUpperCase() === 'EXPENSE' ? sum - amt : sum + amt
      }, 0)

      setStats({
        organizations: orgs.length,
        employees: emps.length,
        presentToday: presentCount,
        projects: projs.length,
        customers: crms.length,
        revenue: totalIncome
      })
      setRecentAttendance(atts.slice(0, 4))
      setRecentOrgs(orgs.slice(0, 4))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const cards = [
    { label: 'Organizations', value: stats.organizations, sub: 'Active & Partner Companies', color: '#6558e8', bg: '#f5f3ff' },
    { label: 'Total Employees', value: stats.employees, sub: 'Registered Workforce', color: '#0284c7', bg: '#f0f9ff' },
    { label: 'Present Today', value: stats.presentToday, sub: 'Live Daily Check-ins', color: '#16a34a', bg: '#f0fdf4' },
    { label: 'Active Projects', value: stats.projects, sub: 'Ongoing Deliverables', color: '#d97706', bg: '#fffbeb' },
    { label: 'CRM Leads & Clients', value: stats.customers, sub: 'Sales Pipeline', color: '#db2777', bg: '#fdf2f8' },
    { label: 'Net Finance Balance', value: `₹${stats.revenue.toLocaleString('en-IN')}`, sub: 'Income vs Expenses', color: '#0f766e', bg: '#f0fdfa' }
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{
        background: 'linear-gradient(135deg, #1e293b 0%, #312e81 100%)',
        color: 'white',
        padding: 28,
        borderRadius: 14,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16
      }}>
        <div>
          <span style={{ fontSize: 12, letterSpacing: 1.5, opacity: 0.8 }}>ENTERPRISE COMMAND CENTER</span>
          <h1 style={{ margin: '6px 0', fontSize: 26 }}>Welcome back, {userName}</h1>
          <p style={{ margin: 0, opacity: 0.85, fontSize: 14 }}>
            Real-time overview across Organizations, HR, Attendance, Projects, CRM & Finance.
          </p>
        </div>
        <button
          onClick={loadDashboard}
          style={{
            background: 'rgba(255,255,255,0.16)',
            color: 'white',
            border: '1px solid rgba(255,255,255,0.3)',
            padding: '10px 18px',
            borderRadius: 8,
            cursor: 'pointer',
            fontWeight: 600
          }}
        >
          {loading ? 'Syncing...' : 'Refresh Live Data'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        {cards.map(card => (
          <div
            key={card.label}
            style={{
              background: 'white',
              padding: 20,
              borderRadius: 13,
              border: '1px solid #f0f1f5'
            }}
          >
            <span style={{ fontSize: 13, color: '#6b7280', fontWeight: 500 }}>{card.label}</span>
            <div style={{ fontSize: 28, fontWeight: 700, color: card.color, margin: '8px 0 4px' }}>
              {loading ? '...' : card.value}
            </div>
            <span style={{ fontSize: 12, background: card.bg, color: card.color, padding: '3px 8px', borderRadius: 6 }}>
              {card.sub}
            </span>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
        <div style={{ background: 'white', padding: 22, borderRadius: 13 }}>
          <h3 style={{ marginBottom: 14 }}>Recent Attendance Activity</h3>
          {recentAttendance.length === 0 ? (
            <p style={{ color: '#6b7280', fontSize: 14 }}>No check-ins recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentAttendance.map((a: any) => (
                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', padding: 12, background: '#f8fafc', borderRadius: 8 }}>
                  <div>
                    <strong>Employee #{a.employeeId}</strong>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>{a.attendanceDate}</div>
                  </div>
                  <span style={{
                    background: a.checkOut ? '#e0e7ff' : '#dcfce7',
                    color: a.checkOut ? '#3730a3' : '#166534',
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 600,
                    alignSelf: 'center'
                  }}>
                    {a.checkOut ? 'Completed' : 'Checked In'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ background: 'white', padding: 22, borderRadius: 13 }}>
          <h3 style={{ marginBottom: 14 }}>Registered Organizations</h3>
          {recentOrgs.length === 0 ? (
            <p style={{ color: '#6b7280', fontSize: 14 }}>No organizations added yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentOrgs.map((o: any) => (
                <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', padding: 12, background: '#f8fafc', borderRadius: 8 }}>
                  <div>
                    <strong>{o.name}</strong>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>{o.industry || 'Enterprise'} • {o.city || 'India'}</div>
                  </div>
                  <span style={{
                    background: '#dcfce7',
                    color: '#166534',
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 600,
                    alignSelf: 'center'
                  }}>
                    {o.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
