import { useEffect, useState } from 'react'

interface NotificationItem {
  id: string
  category: 'ATTENDANCE' | 'ORGANIZATION' | 'PROJECT' | 'SYSTEM'
  title: string
  detail: string
  time: string
  read: boolean
}

function Notifications({ token }: { token: string }) {
  const [items, setItems] = useState<NotificationItem[]>([])
  const [filter, setFilter] = useState<'ALL' | 'ATTENDANCE' | 'ORGANIZATION' | 'PROJECT'>('ALL')
  const [loading, setLoading] = useState(true)

  const loadNotifications = async () => {
    try {
      setLoading(true)
      const headers = { Authorization: `Bearer ${token}` }
      const [attRes, orgRes, projRes] = await Promise.all([
        fetch('http://localhost:8080/api/attendance', { headers }),
        fetch('http://localhost:8080/api/organizations', { headers }),
        fetch('http://localhost:8080/api/projects', { headers })
      ])

      const readIds: string[] = JSON.parse(localStorage.getItem('nexus_read_notifs') || '[]')
      const list: NotificationItem[] = []

      if (attRes.ok) {
        const atts = await attRes.json()
        atts.slice(0, 6).forEach((a: any) => {
          const nid = `att-${a.id}`
          list.push({
            id: nid,
            category: 'ATTENDANCE',
            title: a.checkOut
              ? `Employee #${a.employeeId} completed shift`
              : `Employee #${a.employeeId} checked in`,
            detail: `Date: ${a.attendanceDate} • Status: ${a.status}`,
            time: a.checkOut || a.checkIn || a.attendanceDate,
            read: readIds.includes(nid)
          })
        })
      }

      if (orgRes.ok) {
        const orgs = await orgRes.json()
        orgs.slice(0, 5).forEach((o: any) => {
          const nid = `org-${o.id}`
          list.push({
            id: nid,
            category: 'ORGANIZATION',
            title: `Organization active: ${o.name}`,
            detail: `${o.industry || 'Enterprise'} • ${o.city || 'India'} (${o.status})`,
            time: o.createdAt || 'Recent',
            read: readIds.includes(nid)
          })
        })
      }

      if (projRes.ok) {
        const projs = await projRes.json()
        projs.slice(0, 5).forEach((p: any) => {
          const nid = `proj-${p.id}`
          list.push({
            id: nid,
            category: 'PROJECT',
            title: `Project update: ${p.name || p.title || `Project #${p.id}`}`,
            detail: `Status: ${p.status || 'IN_PROGRESS'}`,
            time: p.createdAt || 'Recent',
            read: readIds.includes(nid)
          })
        })
      }

      if (list.length === 0) {
        list.push({
          id: 'sys-welcome',
          category: 'SYSTEM',
          title: 'Welcome to NEXUS ONE Enterprise Suite',
          detail: 'All core modules and JWT security services are active.',
          time: new Date().toLocaleDateString(),
          read: readIds.includes('sys-welcome')
        })
      }

      setItems(list)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotifications()
  }, [])

  const markRead = (id: string) => {
    const updated = items.map(item => (item.id === id ? { ...item, read: true } : item))
    setItems(updated)
    localStorage.setItem(
      'nexus_read_notifs',
      JSON.stringify(updated.filter(i => i.read).map(i => i.id))
    )
  }

  const markAllRead = () => {
    const updated = items.map(item => ({ ...item, read: true }))
    setItems(updated)
    localStorage.setItem('nexus_read_notifs', JSON.stringify(updated.map(i => i.id)))
  }

  const filtered = items.filter(i => filter === 'ALL' || i.category === filter)
  const unreadCount = items.filter(i => !i.read).length

  const badgeColors: Record<string, { bg: string; color: string }> = {
    ATTENDANCE: { bg: '#dcfce7', color: '#166534' },
    ORGANIZATION: { bg: '#e0e7ff', color: '#3730a3' },
    PROJECT: { bg: '#fef3c7', color: '#92400e' },
    SYSTEM: { bg: '#f3f4f6', color: '#374151' }
  }

  return (
    <div style={{ background: 'white', padding: 25, borderRadius: 13 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            Notifications & Activity Feed
            {unreadCount > 0 && (
              <span style={{ background: '#6558e8', color: 'white', fontSize: 12, padding: '3px 10px', borderRadius: 999 }}>
                {unreadCount} Unread
              </span>
            )}
          </h2>
          <p style={{ color: '#8993a5', margin: '6px 0 0' }}>
            Real-time alerts from Attendance, Organizations, Projects, and System events.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={markAllRead}
            style={{ background: '#f3f4f6', color: '#1f2937', border: 0, padding: '10px 14px', borderRadius: 8, cursor: 'pointer' }}
          >
            Mark All Read
          </button>
          <button
            onClick={loadNotifications}
            style={{ background: '#222b3d', color: 'white', border: 0, padding: '10px 14px', borderRadius: 8, cursor: 'pointer' }}
          >
            Refresh
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, margin: '20px 0', flexWrap: 'wrap' }}>
        {(['ALL', 'ATTENDANCE', 'ORGANIZATION', 'PROJECT'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            style={{
              background: filter === tab ? '#6558e8' : '#f5f6fa',
              color: filter === tab ? 'white' : '#4b5563',
              border: 0,
              padding: '8px 14px',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <p>Loading notifications...</p>
      ) : filtered.length === 0 ? (
        <p style={{ color: '#6b7280' }}>No notifications in this category.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map(item => {
            const style = badgeColors[item.category] || badgeColors.SYSTEM
            return (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 14,
                  padding: 16,
                  borderRadius: 10,
                  background: item.read ? '#fafafa' : '#f5f3ff',
                  border: item.read ? '1px solid #f0f1f5' : '1px solid #ddd6fe'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ background: style.bg, color: style.color, fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6 }}>
                      {item.category}
                    </span>
                    <strong style={{ color: '#111827' }}>{item.title}</strong>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: '#6b7280' }}>{item.detail}</p>
                </div>

                <div style={{ textAlign: 'right', minWidth: 110 }}>
                  <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 6 }}>
                    {String(item.time).includes('T')
                      ? new Date(item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : item.time}
                  </div>
                  {!item.read ? (
                    <button
                      onClick={() => markRead(item.id)}
                      style={{ background: '#6558e8', color: 'white', border: 0, padding: '5px 10px', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}
                    >
                      Mark Read
                    </button>
                  ) : (
                    <span style={{ fontSize: 12, color: '#16a36a' }}>Read</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Notifications
