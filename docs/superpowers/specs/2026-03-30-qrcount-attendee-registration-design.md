# QRCount 参会者登记系统 - 设计文档

**日期：** 2026-03-30
**项目：** QRCount（独立于 QRProject）
**目标：** 参会者扫码填写基础信息，同事在后台查看名单

---

## 1. 概述

为 CMEF 2025 展会制作一个独立的参会者登记系统。参会者扫描展台二维码，填写姓名和手机号；同事访问受密码保护的后台页面，查看并导出参会者名单。

---

## 2. 技术栈

- **框架：** Next.js 14（App Router）
- **数据库：** Supabase（PostgreSQL）
- **部署：** Vercel
- **语言：** TypeScript

---

## 3. 项目结构

```
QRCount/
├── app/
│   ├── page.tsx                  # 参会者填表页
│   ├── admin/
│   │   └── page.tsx              # 后台名单页（密码保护）
│   └── api/
│       ├── register/
│       │   └── route.ts          # POST /api/register — 提交报名
│       └── attendees/
│           └── route.ts          # GET /api/attendees — 查询名单（需密码）
├── lib/
│   └── supabase.ts               # Supabase server-side 客户端
├── .env.local                    # 本地环境变量（不提交 git）
└── .env.example                  # 环境变量示例
```

---

## 4. 数据库设计

**Supabase 表：`attendees`**

```sql
create table attendees (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  phone      text not null,
  created_at timestamptz default now()
);
```

无需 RLS，数据库操作全部通过服务端 API Route 进行，使用 `service_role` key。

---

## 5. API 设计

### POST /api/register
提交参会者信息。

**请求体：**
```json
{ "name": "张三", "phone": "13800138000" }
```

**校验：**
- `name`：非空，最多 50 字符
- `phone`：11 位数字

**响应：**
- `200 OK` — 登记成功
- `400 Bad Request` — 参数校验失败
- `500 Internal Server Error` — 数据库错误

---

### GET /api/attendees
查询全部参会者名单，需在请求头传入密码。

**请求头：**
```
Authorization: Bearer <ADMIN_PASSWORD>
```

**响应：**
```json
{
  "total": 42,
  "attendees": [
    { "id": "...", "name": "张三", "phone": "138****8000", "created_at": "2025-05-01T09:00:00Z" }
  ]
}
```

- `401 Unauthorized` — 密码错误
- 手机号在返回时做中间4位脱敏处理

---

## 6. 页面设计

### 填表页 `/`（参会者）
- 健耕医疗 Logo + "CMEF 2025 参会登记" 标题
- 姓名输入框 + 手机号输入框
- 提交按钮（提交中显示 loading 状态）
- 提交成功后替换为感谢卡片，隐藏表单防止重复提交
- 品牌风格：深蓝（`#1A2744`）+ 红色（`#E8174D`），与 QRProject 一致

### 后台页 `/admin`（同事）
- 进入显示密码输入框
- 验证通过后显示：
  - 顶部：总登记人数
  - 表格：序号 / 姓名 / 手机号 / 登记时间
  - "导出 CSV" 按钮（前端直接从已加载数据生成并下载）
- 密码存在浏览器 `sessionStorage`，刷新需重新输入

---

## 7. 安全

| 措施 | 说明 |
|------|------|
| 服务端操作数据库 | `service_role` key 只在 API Route 中使用，不暴露给浏览器 |
| 后台密码验证 | 每次请求 `/api/attendees` 都服务端验证，密码存 Vercel 环境变量 |
| 手机号脱敏 | API 返回时对手机号中间4位做 `*` 处理 |
| 输入校验 | 前后端双重校验姓名和手机号格式 |

---

## 8. 环境变量

```
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_KEY=eyJ...
ADMIN_PASSWORD=your-password-here
```

---

## 9. 部署流程

1. 本地开发：`npm run dev`
2. 推送到 GitHub
3. Vercel 连接 GitHub 仓库，自动部署
4. 在 Vercel 控制台添加上述 3 个环境变量
5. 在 Supabase 后台手动创建 `attendees` 表（或运行 SQL）
6. 用部署后的域名生成二维码，打印放展台

---

## 10. 不在本次范围内

- 多账号管理
- 实时刷新（名单需手动刷新页面）
- 短信验证码验证
- 重复提交检测（同一手机号多次提交）
