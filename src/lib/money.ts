/**
 * Dinheiro sempre em centavos inteiros.
 * Formatação e parsing rigorosos para BRL.
 */

/**
 * Formata centavos para R$ 0,00
 */
export function formatBRL(cents: number): string {
  const absoluteCents = Math.abs(cents);
  const reals = Math.floor(absoluteCents / 100);
  const c = absoluteCents % 100;
  const formatted = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(reals + c / 100);
  
  return cents < 0 ? `-${formatted}` : formatted;
}

/**
 * Converte entrada mascarada ou string de dígitos em centavos inteiros.
 * "1.234,56" -> 123456
 * "1234" -> 1234 (se interpretado como centavos digitados)
 */
export function parseMaskedCents(input: string): number {
  const digits = input.replace(/\D/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10);
}
