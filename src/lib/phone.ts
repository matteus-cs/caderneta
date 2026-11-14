export function validatePhone(phone: string | null | undefined): string | null {
  if (!phone || !phone.trim()) {
    return null;
  }
  // Remove non-digit characters
  const digits = phone.replace(/\D/g, '');
  if (digits === '') {
    return null;
  }
  // Store only the national number because links add Brazil's 55 prefix.
  const hasBrazilCountryCode = digits.startsWith('55') && (digits.length === 12 || digits.length === 13);
  const nationalNumber = hasBrazilCountryCode ? digits.slice(2) : digits;
  if (nationalNumber.length !== 10 && nationalNumber.length !== 11) {
    throw new Error('Telefone inválido. Deve conter DDD e número (10 ou 11 dígitos).');
  }
  return nationalNumber;
}
