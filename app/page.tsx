'use client'

import { useState } from 'react'

export default function RegisterPage() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [company, setCompany] = useState('')
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!name.trim()) { setError('请输入姓名'); return }
    if (!company.trim()) { setError('请输入单位名称'); return }
    if (!/^\d{11}$/.test(phone)) { setError('请输入有效的11位手机号'); return }

    setLoading(true)
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), phone, company: company.trim(), title: title.trim() }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || '提交失败，请重试'); return }
      setSuccess(true)
    } catch {
      setError('网络错误，请检查连接后重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
      style={{ background: '#F4F6FB' }}
    >
      <div className="w-full max-w-sm">
        {/* Header */}
        <div className="text-center mb-8">
          <img src="/logo.png" alt="Transnovo 健耕" className="h-10 w-auto mx-auto mb-5" />
          <div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold tracking-widest mb-4"
            style={{
              background: 'rgba(232,23,77,0.08)',
              border: '1px solid rgba(232,23,77,0.2)',
              color: '#E8174D',
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#E8174D] animate-pulse" />
            CMEF 2026 · 上海
          </div>
          <h1 className="text-2xl font-bold" style={{ color: '#1A2744' }}>
            参会者登记
          </h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(26,39,68,0.5)' }}>
            健耕医疗 · Transnovo
          </p>
        </div>

        {success ? (
          /* 成功卡片 */
          <div
            className="rounded-2xl p-8 text-center"
            style={{ background: '#fff', border: '1px solid rgba(26,39,68,0.1)', boxShadow: '0 2px 16px rgba(26,39,68,0.07)' }}
          >
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ background: 'rgba(232,23,77,0.08)' }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                <path d="M5 13l4 4L19 7" stroke="#E8174D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold mb-2" style={{ color: '#1A2744' }}>登记成功！</h2>
            <p className="text-sm" style={{ color: 'rgba(26,39,68,0.5)' }}>
              感谢您参与 CMEF 2026<br />期待与您深入交流
            </p>
          </div>
        ) : (
          /* 表单卡片 */
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl p-6 flex flex-col gap-4"
            style={{ background: '#fff', border: '1px solid rgba(26,39,68,0.1)', boxShadow: '0 2px 16px rgba(26,39,68,0.07)' }}
          >
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium" style={{ color: 'rgba(26,39,68,0.5)' }}>
                姓名
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="请输入您的姓名"
                maxLength={50}
                className="w-full rounded-xl px-4 py-3 text-sm outline-none transition"
                style={{
                  background: '#F4F6FB',
                  border: '1px solid rgba(26,39,68,0.1)',
                  color: '#1A2744',
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium" style={{ color: 'rgba(26,39,68,0.5)' }}>
                单位名称
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="请输入单位名称"
                maxLength={100}
                className="w-full rounded-xl px-4 py-3 text-sm outline-none transition"
                style={{
                  background: '#F4F6FB',
                  border: '1px solid rgba(26,39,68,0.1)',
                  color: '#1A2744',
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium" style={{ color: 'rgba(26,39,68,0.5)' }}>
                职务
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="请输入您的职务（选填）"
                maxLength={50}
                className="w-full rounded-xl px-4 py-3 text-sm outline-none transition"
                style={{
                  background: '#F4F6FB',
                  border: '1px solid rgba(26,39,68,0.1)',
                  color: '#1A2744',
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium" style={{ color: 'rgba(26,39,68,0.5)' }}>
                手机号
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                placeholder="请输入11位手机号"
                className="w-full rounded-xl px-4 py-3 text-sm outline-none transition"
                style={{
                  background: '#F4F6FB',
                  border: '1px solid rgba(26,39,68,0.1)',
                  color: '#1A2744',
                }}
              />
            </div>

            {error && (
              <p className="text-xs text-center" style={{ color: '#E8174D' }}>{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl py-3.5 text-sm font-semibold text-white transition disabled:opacity-60"
              style={{ background: loading ? 'rgba(232,23,77,0.6)' : '#E8174D' }}
            >
              {loading ? '提交中...' : '提交登记'}
            </button>
          </form>
        )}

        <p className="text-center text-xs mt-6" style={{ color: 'rgba(26,39,68,0.3)' }}>
          © 2025 Transnovo 健耕医疗 · 为生命重塑未来
        </p>
      </div>
    </main>
  )
}
