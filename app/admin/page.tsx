'use client'

import { useState } from 'react'

interface Attendee {
  id: string
  name: string
  phone: string
  company: string
  title: string
  created_at: string
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('zh-CN', {
    month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
    hour12: false,
  }).replace(',', '')
}

function downloadCSV(attendees: Attendee[]) {
  const header = '序号,姓名,单位,职务,手机号,登记时间'
  const rows = attendees.map((a, i) =>
    `${i + 1},${a.name},${a.company},${a.title},${a.phone},${formatDate(a.created_at)}`
  )
  const csv = '\uFEFF' + [header, ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `CMEF2025参会名单_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '')}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function AdminPage() {
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [attendees, setAttendees] = useState<Attendee[] | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/attendees', {
        headers: { Authorization: `Bearer ${password}` },
      })
      if (res.status === 401) { setError('密码错误'); return }
      if (!res.ok) { setError('查询失败，请稍后重试'); return }
      const data = await res.json()
      setAttendees(data.attendees)
      sessionStorage.setItem('admin_token', password)
    } catch {
      setError('网络错误，请检查连接')
    } finally {
      setLoading(false)
    }
  }

  async function handleRefresh() {
    const token = sessionStorage.getItem('admin_token')
    if (!token) return
    setLoading(true)
    try {
      const res = await fetch('/api/attendees', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return
      const data = await res.json()
      setAttendees(data.attendees)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('确定删除这条记录吗？')) return
    const token = sessionStorage.getItem('admin_token')
    if (!token) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/attendees/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) { alert('删除失败，请重试'); return }
      setAttendees((prev) => prev ? prev.filter((a) => a.id !== id) : prev)
    } finally {
      setDeletingId(null)
    }
  }

  /* 登录界面 */
  if (attendees === null) {
    return (
      <main
        className="min-h-screen flex items-center justify-center px-4"
        style={{ background: '#F4F6FB' }}
      >
        <div className="w-full max-w-xs">
          <h1 className="text-xl font-bold text-center mb-6" style={{ color: '#1A2744' }}>
            后台管理
          </h1>
          <form
            onSubmit={handleLogin}
            className="rounded-2xl p-6 flex flex-col gap-4"
            style={{ background: '#fff', border: '1px solid rgba(26,39,68,0.1)', boxShadow: '0 2px 16px rgba(26,39,68,0.07)' }}
          >
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入管理密码"
              className="w-full rounded-xl px-4 py-3 text-sm outline-none"
              style={{ background: '#F4F6FB', border: '1px solid rgba(26,39,68,0.1)', color: '#1A2744' }}
            />
            {error && <p className="text-xs text-center" style={{ color: '#E8174D' }}>{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-60"
              style={{ background: '#E8174D' }}
            >
              {loading ? '验证中...' : '进入后台'}
            </button>
          </form>
        </div>
      </main>
    )
  }

  /* 名单界面 */
  return (
    <main className="min-h-screen px-4 py-10" style={{ background: '#F4F6FB' }}>
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold" style={{ color: '#1A2744' }}>参会者名单</h1>
            <p className="text-sm mt-0.5" style={{ color: 'rgba(26,39,68,0.5)' }}>
              共 <span className="font-semibold" style={{ color: '#E8174D' }}>{attendees.length}</span> 人已登记
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleRefresh}
              disabled={loading}
              className="px-4 py-2 rounded-xl text-sm font-medium border disabled:opacity-50"
              style={{ borderColor: 'rgba(26,39,68,0.15)', color: '#1A2744', background: '#fff' }}
            >
              {loading ? '刷新中...' : '刷新'}
            </button>
            <button
              onClick={() => downloadCSV(attendees)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-white"
              style={{ background: '#E8174D' }}
            >
              导出 CSV
            </button>
          </div>
        </div>

        <div
          className="rounded-2xl overflow-hidden"
          style={{ background: '#fff', border: '1px solid rgba(26,39,68,0.1)', boxShadow: '0 2px 16px rgba(26,39,68,0.07)' }}
        >
          {attendees.length === 0 ? (
            <p className="text-center py-12 text-sm" style={{ color: 'rgba(26,39,68,0.4)' }}>
              暂无参会者登记
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(26,39,68,0.08)', background: '#F4F6FB' }}>
                  <th className="py-3 px-4 text-left font-medium" style={{ color: 'rgba(26,39,68,0.5)' }}>#</th>
                  <th className="py-3 px-4 text-left font-medium" style={{ color: 'rgba(26,39,68,0.5)' }}>姓名</th>
                  <th className="py-3 px-4 text-left font-medium" style={{ color: 'rgba(26,39,68,0.5)' }}>单位</th>
                  <th className="py-3 px-4 text-left font-medium" style={{ color: 'rgba(26,39,68,0.5)' }}>职务</th>
                  <th className="py-3 px-4 text-left font-medium" style={{ color: 'rgba(26,39,68,0.5)' }}>手机号</th>
                  <th className="py-3 px-4 text-left font-medium" style={{ color: 'rgba(26,39,68,0.5)' }}>登记时间</th>
                  <th className="py-3 px-4 text-left font-medium" style={{ color: 'rgba(26,39,68,0.5)' }}>操作</th>
                </tr>
              </thead>
              <tbody>
                {attendees.map((a, i) => (
                  <tr
                    key={a.id}
                    style={{ borderBottom: i < attendees.length - 1 ? '1px solid rgba(26,39,68,0.06)' : 'none' }}
                  >
                    <td className="py-3.5 px-4" style={{ color: 'rgba(26,39,68,0.35)' }}>{i + 1}</td>
                    <td className="py-3.5 px-4 font-medium" style={{ color: '#1A2744' }}>{a.name}</td>
                    <td className="py-3.5 px-4" style={{ color: '#1A2744' }}>{a.company}</td>
                    <td className="py-3.5 px-4" style={{ color: 'rgba(26,39,68,0.6)' }}>{a.title}</td>
                    <td className="py-3.5 px-4 font-mono" style={{ color: 'rgba(26,39,68,0.6)' }}>{a.phone}</td>
                    <td className="py-3.5 px-4" style={{ color: 'rgba(26,39,68,0.5)' }}>{formatDate(a.created_at)}</td>
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => handleDelete(a.id)}
                        disabled={deletingId === a.id}
                        className="text-xs px-3 py-1.5 rounded-lg disabled:opacity-50"
                        style={{ color: '#E8174D', border: '1px solid rgba(232,23,77,0.3)', background: 'rgba(232,23,77,0.05)' }}
                      >
                        {deletingId === a.id ? '删除中...' : '删除'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </main>
  )
}
