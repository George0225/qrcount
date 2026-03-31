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
    .select('id, name, phone, company, title, created_at')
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
