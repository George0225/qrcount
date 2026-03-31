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

  const { name, phone, company, title } = body as { name?: string; phone?: string; company?: string; title?: string }

  if (!name || !validateName(name)) {
    return NextResponse.json({ error: '请输入有效的姓名（1-50字符）' }, { status: 400 })
  }

  if (!company || company.trim().length === 0) {
    return NextResponse.json({ error: '请输入单位名称' }, { status: 400 })
  }

  if (!phone || !validatePhone(phone)) {
    return NextResponse.json({ error: '请输入有效的11位手机号' }, { status: 400 })
  }

  const { error } = await supabase
    .from('attendees')
    .insert({ name: name.trim(), phone, company: company.trim(), title: (title ?? '').trim() })

  if (error) {
    console.error('Supabase insert error:', error)
    return NextResponse.json({ error: '登记失败，请稍后重试' }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
