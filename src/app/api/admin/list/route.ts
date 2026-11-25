import { NextResponse } from 'next/server';
import { getAdminFromSession, listAdmins } from '@/lib/auth';

export async function GET() {
  const admin = await getAdminFromSession();
  
  if (!admin) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }
  
  const admins = await listAdmins();
  return NextResponse.json(admins);
}
