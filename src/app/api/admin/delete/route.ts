import { NextResponse } from 'next/server';
import { getAdminFromSession } from '@/lib/auth';
import db from '@/lib/db';

export async function DELETE(request: Request) {
  const admin = await getAdminFromSession();
  
  if (!admin) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }
  
  const body = await request.json();
  const { id } = body;
  
  if (!id || typeof id !== 'number') {
    return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
  }
  
  // Prevent self-deletion
  if (id === admin.id) {
    return NextResponse.json({ error: 'Não é possível remover a si mesmo' }, { status: 400 });
  }
  
  try {
    const result = await db.execute({ sql: 'DELETE FROM admins WHERE id = ?', args: [id] });
    
    if (result.rowsAffected === 0) {
      return NextResponse.json({ error: 'Administrador não encontrado' }, { status: 404 });
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erro ao remover admin:', error);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}
