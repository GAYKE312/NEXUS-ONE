import { useEffect, useRef, useState } from 'react'
import { Bot, Send, User } from 'lucide-react'

type Emp = {
  dept_id: number | null
  salary: number | string | null
  company: string | null
}
type Proj = {
  name: string
  status: string
  budget: number | null
  deadline: string | null
  progress: number
}
type Cust = { status: string; dealValue: number | null }
type Fin = { type: string; amount: number }

type Data = {
  employees: Emp[]
  projects: Proj[]
  customers: Cust[]
  finance: Fin[]
}

type Message = { from: 'user' | 'bot'; text: string }

const API = 'http://localhost:8080'

const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n)

const has = (q: string, words: string[]) => words.some((w) => q.includes(w))

const SUGGESTIONS = [
  'How many employees do we have?',
  'What is the average salary?',
  'Which company has the most employees?',
  'How many projects are active?',
  'Any overdue projects?',
  'Show my sales pipeline',
  'What is my net balance?',
]

const HELP =
  'I can answer questions about your NEXUS ONE data:\n' +
  '• Employees, departments, companies and salaries\n' +
  '• Projects, budgets and overdue deadlines\n' +
  '• CRM leads, pipeline and won deals\n' +
  '• Finance income, expense and balance\n\n' +
  'Try one of the suggestions below.'

function countBy<T>(items: T[], key: (item: T) => string): [string, number][] {
  const m = new Map<string, number>()
  items.forEach((i) => {
    const k = key(i)
    m.set(k, (m.get(k) ?? 0) + 1)
  })
  return Array.from(m).sort((a, b) => b[1] - a[1])
}

function answer(raw: string, d: Data): string {
  const q = raw.toLowerCase().trim()
  const today = new Date().toISOString().slice(0, 10)

  if (!q || ['hi', 'hello', 'hey', 'namaste'].includes(q) || has(q, ['help', 'what can you'])) {
    return HELP
  }

  if (has(q, ['overdue', 'late', 'deadline'])) {
    const late = d.projects.filter(
      (p) => p.deadline && String(p.deadline).slice(0, 10) < today && p.status !== 'COMPLETED',
    )
    if (late.length === 0) return 'No overdue projects. Everything is on schedule.'
    return (
      `${late.length} project(s) are overdue:\n` +
      late.map((p) => `• ${p.name} (due ${String(p.deadline).slice(0, 10)}, ${p.progress}% done)`).join('\n')
    )
  }

  if (has(q, ['project'])) {
    if (d.projects.length === 0) return 'There are no projects yet. Add one from the Projects page.'
    const by = countBy(d.projects, (p) => p.status)
    const budget = d.projects.reduce((s, p) => s + Number(p.budget ?? 0), 0)
    const progress = Math.round(d.projects.reduce((s, p) => s + p.progress, 0) / d.projects.length)
    return (
      `You have ${d.projects.length} project(s).\n` +
      by.map(([s, n]) => `• ${s.replace('_', ' ')}: ${n}`).join('\n') +
      `\nTotal budget: ${inr(budget)}\nAverage progress: ${progress}%`
    )
  }

  if (has(q, ['crm', 'customer', 'lead', 'pipeline', 'deal', 'contact', 'sales'])) {
    if (d.customers.length === 0) return 'There are no CRM contacts yet. Add one from the CRM page.'
    const by = countBy(d.customers, (c) => c.status)
    let pipeline = 0
    let won = 0
    d.customers.forEach((c) => {
      const v = Number(c.dealValue ?? 0)
      if (c.status === 'WON') won += v
      else if (c.status !== 'LOST') pipeline += v
    })
    return (
      `You have ${d.customers.length} CRM contact(s).\n` +
      by.map(([s, n]) => `• ${s}: ${n}`).join('\n') +
      `\nOpen pipeline value: ${inr(pipeline)}\nWon deals value: ${inr(won)}`
    )
  }

  if (has(q, ['finance', 'income', 'expense', 'profit', 'balance', 'revenue', 'spend'])) {
    if (d.finance.length === 0) return 'There are no finance entries yet. Add one from the Finance page.'
    let income = 0
    let expense = 0
    d.finance.forEach((e) => {
      if (e.type === 'INCOME') income += Number(e.amount)
      else expense += Number(e.amount)
    })
    const net = income - expense
    return (
      `Total income: ${inr(income)}\nTotal expense: ${inr(expense)}\n` +
      `Net balance: ${inr(net)} (${net >= 0 ? 'profit' : 'loss'})`
    )
  }

  if (has(q, ['salary', 'pay', 'highest', 'lowest', 'average'])) {
    const s = d.employees.map((e) => Number(e.salary ?? 0)).filter((v) => v > 0)
    if (s.length === 0) return 'No salary data found.'
    const avg = s.reduce((a, b) => a + b, 0) / s.length
    return (
      `Salary summary across ${s.length.toLocaleString('en-IN')} employees:\n` +
      `• Average: ${inr(avg)}\n• Lowest: ${inr(Math.min(...s))}\n• Highest: ${inr(Math.max(...s))}`
    )
  }

  if (has(q, ['company', 'companies'])) {
    const by = countBy(
      d.employees.filter((e) => (e.company ?? '').trim()),
      (e) => (e.company ?? '').trim(),
    )
    if (by.length === 0) return 'No company data found.'
    return (
      `There are ${by.length} companies. Top 5 by headcount:\n` +
      by.slice(0, 5).map(([c, n], i) => `${i + 1}. ${c}: ${n.toLocaleString('en-IN')} employees`).join('\n')
    )
  }

  if (has(q, ['department', 'dept'])) {
    const by = countBy(d.employees, (e) => (e.dept_id == null ? 'Unassigned' : `Department ${e.dept_id}`))
    if (by.length === 0) return 'No department data found.'
    return (
      `There are ${by.length} departments:\n` +
      by.map(([n, c]) => `• ${n}: ${c.toLocaleString('en-IN')} employees`).join('\n')
    )
  }

  if (has(q, ['employee', 'staff', 'headcount', 'people', 'how many'])) {
    return `There are ${d.employees.length.toLocaleString('en-IN')} employees in the company database.`
  }

  return "I'm not sure about that yet. I can answer questions about employees, salaries, companies, projects, CRM and finance. Type \"help\" to see examples."
}

async function get<T>(path: string, token: string): Promise<T[]> {
  try {
    const res = await fetch(API + path, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) return []
    return (await res.json()) as T[]
  } catch {
    return []
  }
}

export default function Copilot({ token }: { token: string }) {
  const [data, setData] = useState<Data | null>(null)
  const [messages, setMessages] = useState<Message[]>([
    { from: 'bot', text: 'Hi! I am the NEXUS ONE Copilot. Ask me anything about your company data.' },
  ])
  const [input, setInput] = useState('')
  const bottom = useRef<HTMLDivElement>(null)

  const loadData = () => {
    Promise.all([
      get<Emp>('/api/company-employees', token),
      get<Proj>('/api/projects', token),
      get<Cust>('/api/customers', token),
      get<Fin>('/api/finance', token),
    ]).then(([employees, projects, customers, finance]) =>
      setData({ employees, projects, customers, finance }),
    )
  }

  useEffect(loadData, [token])

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const ask = (text: string) => {
    const question = text.trim()
    if (!question) return
    const reply = data
      ? answer(question, data)
      : 'Still loading your data. Please try again in a moment.'
    setMessages((m) => [...m, { from: 'user', text: question }, { from: 'bot', text: reply }])
    setInput('')
  }

  return (
    <div className="company-page">
      <div className="company-heading">
        <div>
          <p className="eyebrow">ASSISTANT</p>
          <h1>AI Copilot</h1>
          <p className="subtitle">Ask questions about your live company data.</p>
        </div>
        <button className="primary-button" onClick={loadData}>
          Refresh Data
        </button>
      </div>

      <div className="panel" style={{ display: 'grid', gap: 16 }}>
        <div style={{ height: 420, overflowY: 'auto', display: 'grid', gap: 14, alignContent: 'start', paddingRight: 6 }}>
          {messages.map((m, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                gap: 10,
                flexDirection: m.from === 'user' ? 'row-reverse' : 'row',
                alignItems: 'flex-start',
              }}
            >
              <span className="stat-icon" style={{ flexShrink: 0 }}>
                {m.from === 'user' ? <User size={18} /> : <Bot size={18} />}
              </span>
              <div
                style={{
                  maxWidth: '75%',
                  padding: '11px 14px',
                  borderRadius: 12,
                  whiteSpace: 'pre-line',
                  fontSize: 14,
                  lineHeight: 1.5,
                  background: m.from === 'user' ? '#6558e8' : '#f6f7fb',
                  color: m.from === 'user' ? 'white' : '#172033',
                }}
              >
                {m.text}
              </div>
            </div>
          ))}
          <div ref={bottom} />
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => ask(s)}
              style={{
                padding: '7px 12px',
                border: '1px solid #e5e8f0',
                borderRadius: 20,
                background: 'white',
                color: '#465168',
                fontSize: 12,
              }}
            >
              {s}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            ask(input)
          }}
          style={{ display: 'flex', gap: 10 }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about employees, projects, CRM or finance..."
            style={{
              flex: 1,
              padding: 12,
              border: '1px solid #dce2ec',
              borderRadius: 9,
              fontSize: 14,
            }}
          />
          <button className="primary-button" type="submit">
            <Send size={17} /> Send
          </button>
        </form>
      </div>
    </div>
  )
}