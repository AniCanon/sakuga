/** Whether the locale writes its decimals with a comma (pt-BR "1,5") */
export function decimalComma(locale: string): boolean {
  try { return new Intl.NumberFormat(locale).format(1.5).includes(','); } catch { return false; }
}
