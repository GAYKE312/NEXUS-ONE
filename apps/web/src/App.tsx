import Attendance from './Attendance'

import Employees from './Employees'
import CompanyEmployees from './CompanyEmployees'
import Analytics from './Analytics'
import Projects from './Projects'
import CRM from './CRM'
import Finance from './Finance'
import Copilot from './Copilot'
import Organizations from './Organizations'
import SettingsPage from './Settings'
import Notifications from './Notifications'
import Dashboard from './Dashboard'
import Login from './Login'
import { useState } from 'react'
import {
  LayoutDashboard, Users, Building2, BriefcaseBusiness,
  Contact, Wallet, Bot, BarChart3, Bell, Settings,
  Search, Menu, ChevronDown, TrendingUp, UserPlus,
  CircleDollarSign, Activity, LogOut
} from 'lucide-react'
import './App.css'

type User = {
  name: string
  email: string
  token: string
  role: string
}

const SESSION_KEY = 'nexus_one_user'

function App() {
  const [active, setActive] = useState('Dashboard')
  const [menuOpen, setMenuOpen] = useState(false)

  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY)
      if (!saved) return null

      const parsed: unknown = JSON.parse(saved)

      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        'name' in parsed &&
        'email' in parsed &&
        'token' in parsed &&
        typeof parsed.name === 'string' &&
        typeof parsed.email === 'string' &&
        typeof parsed.token === 'string' &&
        parsed.token.length > 0
      ) {
        return {
          name: parsed.name,
          email: parsed.email,
          token: parsed.token,
          role: 'role' in parsed && typeof parsed.role === 'string' ? parsed.role : 'VIEWER',
        }
      }
    } catch {
      // Invalid saved session
    }

    localStorage.removeItem(SESSION_KEY)
    return null
  })

  const handleLogin = (nextUser: User) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextUser))
    setUser(nextUser)
  }

  const handleLogout = () => {
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
    setActive('Dashboard')
  }

  if (!user) {
    return <Login onLogin={handleLogin} />
  }

  const navigation = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Organizations', icon: Building2 },
    { name: 'Employees', icon: Users },
    { name: 'Attendance', icon: Activity },
    { name: 'Company Employees', icon: Building2 },
    { name: 'Projects', icon: BriefcaseBusiness },
    { name: 'CRM', icon: Contact },
    { name: 'Finance', icon: Wallet },
    { name: 'AI Copilot', icon: Bot },
    { name: 'Analytics', icon: BarChart3 },
    { name: 'Notifications', icon: Bell },
    { name: 'Settings', icon: Settings },
  ]

  const stats = [
    { title: 'Total Employees', value: '1,248', change: '+12.5%', icon: Users },
    { title: 'Organizations', value: '48', change: '+8.2%', icon: Building2 },
    { title: 'Active Projects', value: '86', change: '+5.4%', icon: BriefcaseBusiness },
    { title: 'Total Revenue', value: '₹24.8L', change: '+18.7%', icon: CircleDollarSign },
  ]

  return (
    <div className="app">
      <aside className={`sidebar ${menuOpen ? 'show' : ''}`}>
        <div className="brand">NEXUS <span>ONE</span></div>
        <p className="nav-label">MAIN MENU</p>

        {navigation.map(item => {
          const Icon = item.icon
          return (
            <button
              key={item.name}
              className={`nav-item ${active === item.name ? 'active' : ''}`}
              onClick={() => {
                setActive(item.name)
                setMenuOpen(false)
              }}
            >
              <Icon size={19} />
              {item.name}
            </button>
          )
        })}

        <div className="sidebar-bottom">
          <div className="admin-avatar">
            H
          </div>
          <div>
            <strong>Hemant Gayake</strong>
            <small>hemantgayake@gmail.com</small>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Menu />
          </button>

          <div className="breadcrumb">
            Pages / <strong>{active}</strong>
          </div>

          <div className="top-actions">
            <div className="search">
              <Search size={17} />
              <input placeholder="Search..." />
            </div>
            <Bell size={21} />
            <div className="profile">
              <div className="admin-avatar">
                H
              </div>
              <ChevronDown size={16} />
            </div>
            <button className="logout-button" onClick={handleLogout}>
              <LogOut size={17} />
              Logout
            </button>
          </div>
        </header>

        <section className="content">
          {active === 'Dashboard' ? (<Dashboard token={user.token} userName={user.name} />) : active === 'Organizations' ? (<Organizations token={user.token} role={user.role} />) : active === 'Employees' ? (
            <Employees token={user.token} role={user.role} />
          ) : active === 'Projects' ? (<Projects token={user.token} role={user.role} />) : active === 'CRM' ? (<CRM token={user.token} role={user.role} />) : active === 'Finance' ? (<Finance token={user.token} role={user.role} />) : active === 'AI Copilot' ? (<Copilot token={user.token} />) : active === 'Attendance' ? (
            <Attendance token={user.token} role={user.role} />
          ) : active === 'Company Employees' ? (
            <CompanyEmployees token={user.token} />
            ) : active === 'Notifications' ? (<Notifications token={user.token} />) : active === 'Settings' ? (<SettingsPage user={user} onUpdateUser={handleLogin} onLogout={handleLogout} />) : active === 'Analytics' ? (
              <Analytics token={user.token} />
          ) : ( 
            <>
              <div className="welcome">
                <div>
                  <p className="eyebrow">OVERVIEW</p>
                  <h1>
                    {active === 'Dashboard'
                      ? 'Welcome to NEXUS ONE'
                      : active}
                  </h1>
                  <p className="subtitle">
                    Manage your business operations from one place.
                  </p>
                </div>
                <button className="primary-button">
                  <UserPlus size={17} /> Add New
                </button>
              </div>

              <div className="stats-grid">
                {stats.map(stat => {
                  const Icon = stat.icon
                  return (
                    <div className="stat-card" key={stat.title}>
                      <div className="stat-top">
                        <span>{stat.title}</span>
                        <div className="stat-icon">
                          <Icon size={21} />
                        </div>
                      </div>
                      <h2>{stat.value}</h2>
                      <p>
                        <TrendingUp size={15} /> {stat.change}
                        <span> from last month</span>
                      </p>
                    </div>
                  )
                })}
              </div>

              <div className="dashboard-grid">
                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Business Overview</h3>
                      <p>Platform performance summary</p>
                    </div>
                    <Activity size={21} />
                  </div>

                  <div className="chart-placeholder">
                    <BarChart3 size={55} />
                    <strong>Analytics Dashboard</strong>
                    <span>Live business analytics will appear here.</span>
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Recent Activity</h3>
                      <p>Latest platform updates</p>
                    </div>
                  </div>

                  <div className="activity">
                    <span className="activity-dot blue"></span>
                    <div>
                      <strong>Admin Dashboard created</strong>
                      <small>NEXUS ONE frontend setup</small>
                    </div>
                  </div>

                  <div className="activity">
                    <span className="activity-dot green"></span>
                    <div>
                      <strong>Backend setup</strong>
                      <small>Spring Boot + MySQL</small>
                    </div>
                  </div>

                  <div className="activity">
                    <span className="activity-dot purple"></span>
                    <div>
                      <strong>Employee module</strong>
                      <small>CRUD API implemented</small>
                    </div>
                  </div>
                </div>
              </div>

              <div className="footer">
                © 2026 NEXUS ONE. All rights reserved.
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

export default App
