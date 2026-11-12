/**
 * Gestão de datas em America/Sao_Paulo sem dependências externas.
 */

const TIMEZONE = 'America/Sao_Paulo';

/**
 * Retorna a data de hoje formatada como YYYY-MM-DD no fuso de SP.
 */
export function getToday(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find(p => p.type === 'year')?.value;
  const month = parts.find(p => p.type === 'month')?.value;
  const day = parts.find(p => p.type === 'day')?.value;

  return `${year}-${month}-${day}`;
}

/**
 * Calcula a data de vencimento (+30 dias) a partir de uma data YYYY-MM-DD.
 */
export function getDueDate(purchasedOn: string): string {
  const [year, month, day] = purchasedOn.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + 30);
  
  // No fuso de SP para garantir consistência
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const y = parts.find(p => p.type === 'year')?.value;
  const m = parts.find(p => p.type === 'month')?.value;
  const d = parts.find(p => p.type === 'day')?.value;

  return `${y}-${m}-${d}`;
}

/**
 * Calcula os dias de atraso entre uma data de vencimento e hoje.
 */
export function getOverdueDays(dueOn: string, today: string = getToday()): number {
  const [dy, dm, dd] = dueOn.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  
  const due = new Date(dy, dm - 1, dd);
  const current = new Date(ty, tm - 1, td);
  
  const diffTime = current.getTime() - due.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays > 0 ? diffDays : 0;
}

/**
 * Calcula a sequência de dias consecutivos terminando em hoje ou ontem.
 */
export function calculateStreak(dates: string[], today: string = getToday()): number {
  if (dates.length === 0) return 0;
  const sorted = [...new Set(dates)].sort().reverse();
  let streak = 0;
  let currentCheck = new Date(today);

  for (const dateStr of sorted) {
    const d = new Date(dateStr);
    const diff = (currentCheck.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
    
    if (diff === 0 || diff === 1) {
      streak++;
      currentCheck = d;
    } else {
      break;
    }
  }
  return streak;
}

