import { useEffect, useState } from 'react'

interface AttendanceRecord {
  id: number
  employeeId: number
  attendanceDate: string
  status: string
  checkIn: string | null
  checkOut: string | null
}

interface EmployeeOption {
  id: number
  name?: string
  firstName?: string
  lastName?: string
  fullName?: string
  email?: string
}

function Attendance({ token, role }: { token: string; role: string }) {
  const canEdit = role === 'ADMIN' || role === 'HR'
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [employees, setEmployees] = useState<EmployeeOption[]>([])
  const [employeeId, setEmployeeId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const api = 'http://localhost:8080/api/attendance'
  const empApi = 'http://localhost:8080/api/employees'

  const getEmployeeLabel = (emp: EmployeeOption) => {
    const name =
      emp.fullName ||
      emp.name ||
      [emp.firstName, emp.lastName].filter(Boolean).join(' ') ||
      emp.email ||
      'Employee'
    return `${emp.id} - ${name}`
  }

  const getEmployeeNameById = (id: number) => {
    const found = employees.find(e => e.id === id)
    if (!found) return `Employee #${id}`
    return (
      found.fullName ||
      found.name ||
      [found.firstName, found.lastName].filter(Boolean).join(' ') ||
      found.email ||
      `Employee #${id}`
    )
  }

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')
      const [attRes, empRes] = await Promise.all([
        fetch(api, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(empApi, { headers: { Authorization: `Bearer ${token}` } })
      ])

      if (!attRes.ok) throw new Error('Could not load attendance')
      setRecords(await attRes.json())

      if (empRes.ok) {
        const empList: EmployeeOption[] = await empRes.json()
        setEmployees(empList)
        if (empList.length > 0 && !employeeId) {
          setEmployeeId(String(empList[0].id))
        }
      }
    } catch {
      setError('Attendance data load nahi hua. Backend check karo.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const checkIn = async () => {
    if (!employeeId || Number(employeeId) <= 0) {
      alert('Pehle valid Employee select ya enter karo.')
      return
    }

    try {
      setBusy(true)
      const response = await fetch(`${api}/check-in/${employeeId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!response.ok) {
        const text = await response.text()
        let msg = text
        try {
          const parsed = JSON.parse(text)
          msg = parsed.message || parsed.error || text
        } catch {}
        throw new Error(msg || 'Check-in failed')
      }
      alert('Check-in successful!')
      await loadData()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Check-in failed')
    } finally {
      setBusy(false)
    }
  }

  const checkOut = async (id: number) => {
    try {
      setBusy(true)
      const response = await fetch(`${api}/check-out/${id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!response.ok) throw new Error('Check-out failed')
      alert('Check-out successful!')
      await loadData()
    } catch {
      alert('Check-out failed. Please check backend.')
    } finally {
      setBusy(false)
    }
  }

  const formatTime = (value: string | null) =>
    value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—'

  return (
    <div style={{ background: 'white', padding: 25, borderRadius: 13 }}>
      <h2>Attendance Management</h2>
      <p style={{ color: '#8993a5', margin: '10px 0 20px' }}>
        Manage employee check-in, check-out and attendance records.
      </p>

      {employees.length === 0 && !loading && (
        <div style={{
          background: '#fff8e6', border: '1px solid #f59e0b', color: '#92400e',
          padding: '10px 14px', borderRadius: 8, marginBottom: 16, fontSize: 14
        }}>
          Database mein abhi koi Employee nahi hai. Check-in start karne ke liye pehle <b>Employees</b> tab mein jaakar ek employee add karein.
        </div>
      )}

      <div style={{
        display: 'flex', gap: 12, flexWrap: 'wrap',
        alignItems: 'center', marginBottom: 25
      }}>
        {employees.length > 0 ? (
          <select
            value={employeeId}
            onChange={e => setEmployeeId(e.target.value)}
            style={{ padding: 12, border: '1px solid #ddd', borderRadius: 8, minWidth: 220 }}
          >
            {employees.map(emp => (
              <option key={emp.id} value={emp.id}>
                {getEmployeeLabel(emp)}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="number"
            min="1"
            placeholder="Enter Employee ID"
            value={employeeId}
            onChange={e => setEmployeeId(e.target.value)}
            style={{ padding: 12, border: '1px solid #ddd', borderRadius: 8 }}
          />
        )}

        <button disabled={busy || !canEdit} onClick={checkIn}
          style={{
            background: '#16a36a', color: 'white', border: 0,
            padding: '12px 18px', borderRadius: 8,
            cursor: busy || !canEdit ? 'not-allowed' : 'pointer',
            opacity: busy || !canEdit ? 0.6 : 1
          }}>
          Check In
        </button>

        <button disabled={busy} onClick={loadData}
          style={{
            background: '#222b3d', color: 'white', border: 0,
            padding: '12px 18px', borderRadius: 8, cursor: 'pointer'
          }}>
          Refresh Records
        </button>
      </div>

      <h3>Attendance Records</h3>

      {loading && <p>Loading attendance...</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}

      {!loading && !error && (
        records.length === 0 ? <p style={{ color: '#6b7280', marginTop: 10 }}>No attendance records found.</p> : (
          <div style={{ overflowX: 'auto', marginTop: 18 }}>
            <table style={{
              width: '100%', textAlign: 'left',
              borderCollapse: 'collapse', minWidth: 720
            }}>
              <thead>
                <tr style={{ background: '#f5f6fa' }}>
                  <th style={{ padding: 12 }}>ID</th>
                  <th style={{ padding: 12 }}>Employee</th>
                  <th style={{ padding: 12 }}>Date</th>
                  <th style={{ padding: 12 }}>Status</th>
                  <th style={{ padding: 12 }}>Check In</th>
                  <th style={{ padding: 12 }}>Check Out</th>
                  <th style={{ padding: 12 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {records.map(record => (
                  <tr key={record.id} style={{ borderBottom: '1px solid #f0f1f5' }}>
                    <td style={{ padding: 12 }}>{record.id}</td>
                    <td style={{ padding: 12, fontWeight: 500 }}>
                      {getEmployeeNameById(record.employeeId)} <span style={{ color: '#8993a5', fontSize: 12 }}>(#{record.employeeId})</span>
                    </td>
                    <td style={{ padding: 12 }}>{record.attendanceDate}</td>
                    <td style={{ padding: 12 }}>
                      <span style={{
                        background: '#dcfce7', color: '#166534',
                        padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 600
                      }}>
                        {record.status}
                      </span>
                    </td>
                    <td style={{ padding: 12 }}>{formatTime(record.checkIn)}</td>
                    <td style={{ padding: 12 }}>{formatTime(record.checkOut)}</td>
                    <td style={{ padding: 12 }}>
                      {!record.checkOut ? (
                        <button disabled={busy || !canEdit}
                          onClick={() => checkOut(record.id)}
                          style={{
                            background: '#6558e8', color: 'white',
                            border: 0, padding: '8px 12px',
                            borderRadius: 7, cursor: 'pointer'
                          }}>
                          Check Out
                        </button>
                      ) : <span style={{ color: '#16a36a', fontWeight: 500 }}>Completed</span>}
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

export default Attendance
