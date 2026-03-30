# QRCount 参会者登记系统 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个 Next.js 应用，参会者扫码填写姓名和手机号，同事通过密码保护的后台查看并导出名单。

**Architecture:** Next.js 14 App Router 提供前端页面和 API Routes；Supabase 存储参会者数据；API Routes 在服务端使用 service_role key 操作数据库，避免密钥暴露；后台通过 Authorization header 传递密码，服务端每次验证。

**Tech Stack:** Next.js 14, TypeScript, Supabase JS client (`@supabase/supabase-js`), Tailwind CSS, Vercel

---

## File Map

| 文件 | 职责 |
|------|------|
| `app/page.tsx` | 参会者填表页（UI + 表单提交逻辑） |
| `app/admin/page.tsx` | 后台名单页（密码验证 + 表格 + 导出） |
| `app/api/register/route.ts` | POST API — 校验并写入参会者数据 |
| `app/api/attendees/route.ts` | GET API — 验证密码并返回名单 |
| `lib/supabase.ts` | Supabase 服务端客户端（单例） |
| `.env.local` | 本地环境变量 |
| `.env.example` | 环境变量模板 |

---

## Task 1: 初始化 Next.js 项目

**Files:**
- Create: `QRCount/` (project root)
- Create: `.env.example`
- Create: `.gitignore`

- [ ] **Step 1: 在 QRCount 目录初始化 Next.js 项目**

```bash
cd D:/ClaudeProject/QRCount
npx create-next-app@14 . --typescript --tailwind --app --no-src-dir --no-import-alias
```

当提示时选择：
- TypeScript: Yes
- ESLint: Yes
- Tailwind CSS: Yes
- `src/` directory: No
- App Router: Yes
- import alias: No

- [ ] **Step 2: 安装 Supabase 客户端**

```bash
npm install @supabase/supabase-js
```

- [ ] **Step 3: 创建 `.env.example`**

```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=eyJ...your-service-role-key
ADMIN_PASSWORD=your-admin-password
```

- [ ] **Step 4: 确认 `.gitignore` 包含 `.env.local`**

打开 `.gitignore`，确认有这一行（`create-next-app` 默认会加）：
```
.env*.local
```

- [ ] **Step 5: 创建本地环境变量文件**

复制 `.env.example` 为 `.env.local`，先填入占位值（正式值在 Task 2 后填入）：
```
SUPABASE_URL=https://placeholder.supabase.co
SUPABASE_SERVICE_KEY=placeholder
ADMIN_PASSWORD=admin123
```

- [ ] **Step 6: 验证项目可启动**

```bash
npm run dev
```

打开 http://localhost:3000，应看到 Next.js 默认首页。

- [ ] **Step 7: Commit**

```bash
git add .
git commit -m "feat: initialize Next.js project with Supabase"
```

---

## Task 2: 配置 Supabase

**Files:**
- Create: `lib/supabase.ts`

> **手动步骤（在浏览器操作）：**
> 1. 登录 https://supabase.com，创建新项目（免费套餐）
> 2. 项目创建完成后，进入 **Project Settings → API**，复制：
>    - `Project URL` → 填入 `.env.local` 的 `SUPABASE_URL`
>    - `service_role` key（Secret）→ 填入 `.env.local` 的 `SUPABASE_SERVICE_KEY`
> 3. 进入 **SQL Editor**，运行以下 SQL 创建表：
>
> ```sql
> create table attendees (
>   id         uuid primary key default gen_random_uuid(),
>   name       text not null,
>   phone      text not null,
>   created_at timestamptz default now()
> );
> ```

- [ ] **Step 1: 创建 `lib/supabase.ts`**

```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!

export const supabase = createClient(supabaseUrl, supabaseServiceKey)
```

- [ ] **Step 2: 更新 `.env.local` 填入真实的 Supabase 值**

从 Supabase 控制台复制真实的 URL 和 service_role key，替换占位值。

- [ ] **Step 3: Commit**

```bash
git add lib/supabase.ts .env.example
git commit -m "feat: add Supabase client"
```

---

## Task 3: 实现 `/api/register` 路由

**Files:**
- Create: `app/api/register/route.ts`

- [ ] **Step 1: 创建 `app/api/register/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

function validatePhone(phone: string): boolean {
  return /^\d{11}$/.test(phone)
}

function validateName(name: string): boolean {
  return name.trim().length > 0 && name.trim().length <= 50
}

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: '请求格式错误' }, { status: 400 })
  }

  const { name, phone } = body as { name?: string; phone?: string }

  if (!name || !validateName(name)) {
    return NextResponse.json({ error: '请输入有效的姓名（1-50字符）' }, { status: 400 })
  }

  if (!phone || !validatePhone(phone)) {
    return NextResponse.json({ error: '请输入有效的11位手机号' }, { status: 400 })
  }

  const { error } = await supabase
    .from('attendees')
    .insert({ name: name.trim(), phone })

  if (error) {
    console.error('Supabase insert error:', error)
    return NextResponse.json({ error: '登记失败，请稍后重试' }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
```

- [ ] **Step 2: 手动测试 API**

启动 `npm run dev`，用 curl 或 Postman 测试：

```bash
# 应返回 200
curl -X POST http://localhost:3000/api/register \
  -H "Content-Type: application/json" \
  -d '{"name":"测试用户","phone":"13800138000"}'

# 应返回 400
curl -X POST http://localhost:3000/api/register \
  -H "Content-Type: application/json" \
  -d '{"name":"","phone":"123"}'
```

在 Supabase 后台 **Table Editor → attendees** 确认数据已写入。

- [ ] **Step 3: Commit**

```bash
git add app/api/register/route.ts
git commit -m "feat: add POST /api/register with validation"
```

---

## Task 4: 实现 `/api/attendees` 路由

**Files:**
- Create: `app/api/attendees/route.ts`

- [ ] **Step 1: 创建 `app/api/attendees/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

function maskPhone(phone: string): string {
  return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
}

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = authHeader?.replace('Bearer ', '')

  if (!token || token !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: '密码错误' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('attendees')
    .select('id, name, phone, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Supabase select error:', error)
    return NextResponse.json({ error: '查询失败' }, { status: 500 })
  }

  const attendees = (data ?? []).map((row) => ({
    ...row,
    phone: maskPhone(row.phone),
  }))

  return NextResponse.json({ total: attendees.length, attendees })
}
```

- [ ] **Step 2: 手动测试 API**

```bash
# 应返回 401
curl http://localhost:3000/api/attendees \
  -H "Authorization: Bearer wrongpassword"

# 应返回 200 + 名单（密码为 .env.local 中 ADMIN_PASSWORD 的值）
curl http://localhost:3000/api/attendees \
  -H "Authorization: Bearer admin123"
```

确认返回的手机号已脱敏（中间4位为 `****`）。

- [ ] **Step 3: Commit**

```bash
git add app/api/attendees/route.ts
git commit -m "feat: add GET /api/attendees with auth and phone masking"
```

---

## Task 5: 实现参会者填表页

**Files:**
- Modify: `app/page.tsx`
- Modify: `app/globals.css`

- [ ] **Step 1: 替换 `app/globals.css`，保留 Tailwind 指令**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --navy: #1A2744;
  --crimson: #E8174D;
}
```

- [ ] **Step 2: 替换 `app/page.tsx`**

```tsx
'use client'

import { useState } from 'react'

export default function RegisterPage() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!name.trim()) { setError('请输入姓名'); return }
    if (!/^\d{11}$/.test(phone)) { setError('请输入有效的11位手机号'); return }

    setLoading(true)
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), phone }),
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
          <div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold tracking-widest mb-4"
            style={{
              background: 'rgba(232,23,77,0.08)',
              border: '1px solid rgba(232,23,77,0.2)',
              color: '#E8174D',
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#E8174D] animate-pulse" />
            CMEF 2025 · 上海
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
              感谢您参与 CMEF 2025<br />期待与您深入交流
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
```

- [ ] **Step 3: 验证填表页**

```bash
npm run dev
```

打开 http://localhost:3000，检查：
- 表单显示正常（姓名、手机号、提交按钮）
- 填入无效手机号提交 → 显示错误提示
- 填入有效数据提交 → 显示成功卡片
- Supabase 后台确认数据写入

- [ ] **Step 4: Commit**

```bash
git add app/page.tsx app/globals.css
git commit -m "feat: add attendee registration form page"
```

---

## Task 6: 实现后台管理页

**Files:**
- Create: `app/admin/page.tsx`

- [ ] **Step 1: 创建 `app/admin/page.tsx`**

```tsx
'use client'

import { useState } from 'react'

interface Attendee {
  id: string
  name: string
  phone: string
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
  const header = '序号,姓名,手机号,登记时间'
  const rows = attendees.map((a, i) =>
    `${i + 1},${a.name},${a.phone},${formatDate(a.created_at)}`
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
                  <th className="py-3 px-4 text-left font-medium" style={{ color: 'rgba(26,39,68,0.5)' }}>手机号</th>
                  <th className="py-3 px-4 text-left font-medium" style={{ color: 'rgba(26,39,68,0.5)' }}>登记时间</th>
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
                    <td className="py-3.5 px-4 font-mono" style={{ color: 'rgba(26,39,68,0.6)' }}>{a.phone}</td>
                    <td className="py-3.5 px-4" style={{ color: 'rgba(26,39,68,0.5)' }}>{formatDate(a.created_at)}</td>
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
```

- [ ] **Step 2: 验证后台页**

```bash
npm run dev
```

打开 http://localhost:3000/admin，检查：
- 输入错误密码 → 显示"密码错误"
- 输入正确密码（`.env.local` 中 `ADMIN_PASSWORD` 的值）→ 显示名单表格
- 点击"导出 CSV" → 下载文件，用 Excel/Numbers 打开确认内容正确
- 点击"刷新" → 重新加载名单

- [ ] **Step 3: Commit**

```bash
git add app/admin/page.tsx
git commit -m "feat: add admin dashboard with password auth and CSV export"
```

---

## Task 7: 配置 Next.js metadata 与部署

**Files:**
- Modify: `app/layout.tsx`
- Create: `.github/workflows/` (无需，Vercel 自动检测)

- [ ] **Step 1: 更新 `app/layout.tsx` 的 metadata**

打开 `app/layout.tsx`，将 `metadata` 对象替换为：

```typescript
export const metadata: Metadata = {
  title: 'CMEF 2025 参会登记 · 健耕医疗',
  description: '健耕医疗 Transnovo CMEF 2025 参会者信息登记',
}
```

- [ ] **Step 2: Final build 检查**

```bash
npm run build
```

应输出 `✓ Compiled successfully`，无 TypeScript 错误。

- [ ] **Step 3: Commit**

```bash
git add app/layout.tsx
git commit -m "feat: update page metadata for CMEF registration"
```

- [ ] **Step 4: 推送到 GitHub 并部署到 Vercel**

```bash
# 在 GitHub 创建新仓库 qrcount，然后：
git remote add origin https://github.com/<your-username>/qrcount.git
git push -u origin main
```

登录 https://vercel.com：
1. 点击 **Add New Project** → 导入 `qrcount` 仓库
2. Framework Preset 选 **Next.js**
3. 点击 **Environment Variables**，添加：
   - `SUPABASE_URL` = 你的 Supabase Project URL
   - `SUPABASE_SERVICE_KEY` = 你的 service_role key
   - `ADMIN_PASSWORD` = 你设定的后台密码
4. 点击 **Deploy**

部署完成后，Vercel 会给你一个域名（如 `qrcount-xxx.vercel.app`）。

- [ ] **Step 5: 用域名生成二维码**

用任意二维码生成工具（如 https://qr.io 或微信"联系我们"中的二维码工具），输入 Vercel 部署的域名，生成二维码图片，打印放展台。

---

## 完成检查清单

- [ ] 参会者扫码可正常打开填表页
- [ ] 提交成功后显示感谢卡片，无法重复提交
- [ ] Supabase 后台可看到参会者数据
- [ ] `/admin` 输入正确密码显示名单
- [ ] 名单手机号已脱敏
- [ ] 导出 CSV 文件内容正确
- [ ] 刷新功能正常
