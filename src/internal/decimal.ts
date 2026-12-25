/** Whether the locale writes its decimals with a comma (pt-BR "1,5") */
function decimalComma(locale: string): boolean {
  try { return new Intl.NumberFormat(locale).format(1.5).includes(','); } catch { return false; }
}

/* A typed number, or null where the words aren't one. The unit, spaces and money signs at either end fall away. With both separators
   the last is the decimal; one kind alone groups thousands when it stands before every three digits, unless it is the locale's own
   decimal: "24,990" is 24990 in English and 24.99 in Portuguese, and "1,5" is one and a half in both. */
export function typedNumber(typed: string, unit: string, locale: string): number | null {
  const s = (unit ? typed.replace(unit, '') : typed).replace(/[\s'’]/g, '').replace(/−/g, '-').replace(/^[^\d.,+-]+|[^\d.,]+$/g, '');
  const sign = /^[+-]/.test(s) ? s.charAt(0) : '', n = sign ? s.slice(1) : s;
  if (!/\d/.test(n) || /[^\d.,]/.test(n)) return null;
  const own = decimalComma(locale) ? ',' : '.', comma = n.lastIndexOf(','), dot = n.lastIndexOf('.');
  let decimal = '';
  if (comma >= 0 && dot >= 0) decimal = comma > dot ? ',' : '.';
  else if (comma >= 0 || dot >= 0) {
    const one = comma >= 0 ? ',' : '.';
    if (n.split(one).length === 2 && (one === own || !/^[1-9]\d{0,2}[.,]\d{3}$/.test(n))) decimal = one;
  }
  const parts = decimal ? n.split(decimal) : [n];
  if (parts.length > 2) return null;
  let whole = parts[0];
  if (/[.,]/.test(whole)) {
    if (!/^\d{1,3}([.,]\d{2,3})*[.,]\d{3}$/.test(whole)) return null;
    whole = whole.replace(/[.,]/g, '');
  }
  const out = parseFloat(sign + (whole || '0') + '.' + (parts[1] || '0'));
  return isFinite(out) ? out : null;
}
