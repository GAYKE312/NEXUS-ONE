import { useState } from 'react'

type UserSession = {
  name: string
  email: string
  token: string
  role: string
}

function Settings({
  user,
  onUpdateUser,
  onLogout
}: {
  user: UserSession
  onUpdateUser: (updated: UserSession) => void
  onLogout: () => void
}) {
  const [name, setName] = useState(user.name)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setErr('Name khali nahi ho sakta.')
    try {
      setBusy(true)
      setErr('')
      setMsg('')
      const res = await fetch('http://localhost:8080/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify({ name: name.trim() })
      })
      if (!res.ok) throw new Error('Profile update failed')
      const data = await res.json()
      onUpdateUser({
        name: data.name || name.trim(),
        email: data.email || user.email,
        token: data.token || user.token,
        role: data.role || user.role
      })
      setMsg('Profile name updated successfully!')
    } catch {
      setErr('Profile update nahi hua.')
    } finally {
      setBusy(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword.length < 6) return setErr('New password kam se kam 6 characters ka hona chahiye.')
    if (newPassword !== confirmPassword) return setErr('New password aur Confirm password match nahi kar rahe.')
    try {
      setBusy(true)
      setErr('')
      setMsg('')
      const res = await fetch('http://localhost:8080/api/auth/password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`
        },
        body: JSON.stringify({ currentPassword, newPassword })
      })
      if (!res.ok) {
        const text = await res.text()
        let parsedMsg = 'Password change failed'
        try {
          const j = JSON.parse(text)
          parsedMsg = j.message || parsedMsg
        } catch {}
        throw new Error(parsedMsg)
      }
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setMsg('Password changed successfully!')
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Password change failed')
    } finally {
      setBusy(false)
    }
  }

  const inputStyle = {
    width: '100%',
    padding: 11,
    border: '1px solid #ddd',
    borderRadius: 8,
    marginTop: 6
  }

  return (
    <div style={{ background: 'white', padding: 25, borderRadius: 13 }}>
      <h2>Account & System Settings</h2>
      <p style={{ color: '#8993a5', margin: '6px 0 22px' }}>
        Manage your NEXUS ONE profile, security credentials, and session.
      </p>

      {msg && (
        <div style={{ background: '#dcfce7', color: '#166534', padding: '10px 14px', borderRadius: 8, marginBottom: 16 }}>
          {msg}
        </div>
      )}
      {err && (
        <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 14px', borderRadius: 8, marginBottom: 16 }}>
          {err}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 22 }}>
        <form onSubmit={handleProfileUpdate} style={{ background: '#f8fafc', padding: 20, borderRadius: 12 }}>
          <h3 style={{ marginBottom: 14 }}>Profile Details</h3>

          <label style={{ display: 'block', fontSize: 13, color: '#4b5563', marginBottom: 12 }}>
            Full Name
            <input value={name} onChange={e => setName(e.target.value)} style={inputStyle} />
          </label>

          <label style={{ display: 'block', fontSize: 13, color: '#4b5563', marginBottom: 12 }}>
            Email Address
            <input value={user.email} disabled style={{ ...inputStyle, background: '#eef2f6', color: '#6b7280' }} />
          </label>

          <label style={{ display: 'block', fontSize: 13, color: '#4b5563', marginBottom: 16 }}>
            Assigned Role
            <input value={user.role} disabled style={{ ...inputStyle, background: '#eef2f6', color: '#6b7280' }} />
          </label>

          <button
            type="submit"
            disabled={busy}
            style={{ background: '#6558e8', color: 'white', border: 0, padding: '11px 18px', borderRadius: 8, cursor: 'pointer' }}
          >
            Save Profile
          </button>
        </form>

        <form onSubmit={handlePasswordChange} style={{ background: '#f8fafc', padding: 20, borderRadius: 12 }}>
          <h3 style={{ marginBottom: 14 }}>Change Password</h3>

          <label style={{ display: 'block', fontSize: 13, color: '#4b5563', marginBottom: 12 }}>
            Current Password
            <input
              type="password"
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              style={inputStyle}
            />
          </label>

          <label style={{ display: 'block', fontSize: 13, color: '#4b5563', marginBottom: 12 }}>
            New Password
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              style={inputStyle}
            />
          </label>

          <label style={{ display: 'block', fontSize: 13, color: '#4b5563', marginBottom: 16 }}>
            Confirm New Password
            <input
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              style={inputStyle}
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            style={{ background: '#222b3d', color: 'white', border: 0, padding: '11px 18px', borderRadius: 8, cursor: 'pointer' }}
          >
            Update Password
          </button>
        </form>
      </div>

      <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid #f0f1f5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 13, color: '#6b7280' }}>NEXUS ONE Enterprise Suite v1.0.0</span>
        <button
          type="button"
          onClick={onLogout}
          style={{ background: '#fee2e2', color: '#b91c1c', border: 0, padding: '9px 16px', borderRadius: 8, cursor: 'pointer' }}
        >
          Sign Out
        </button>
      </div>
    </div>
  )
}

export default Settings
