/** Exact decimal subtraction for ledger Number fields. Never use JS floating point for balances. */
export function subtractLedgerDecimal(before: string, after: string): string {
     const parts = [before, after].map(value => {
          const match = String(value).match(/^(-?)(\d+)(?:\.(\d+))?$/);
          if (!match) throw new Error('Invalid ledger decimal');
          return { negative: match[1] === '-', whole: match[2], fraction: match[3] ?? '' };
     });
     const places = Math.max(...parts.map(p => p.fraction.length));
     if (places > 100) throw new Error('Unsupported ledger decimal precision');
     const asInt = (p: typeof parts[number]): bigint => (p.negative ? -1n : 1n) * BigInt(p.whole + p.fraction.padEnd(places, '0'));
     const difference = asInt(parts[0]) - asInt(parts[1]);
     const negative = difference < 0n ? '-' : '';
     const digits = (difference < 0n ? -difference : difference).toString().padStart(places + 1, '0');
     if (places === 0) return negative + digits;
     const fractional = digits.slice(-places).replace(/0+$/, '');
     return negative + digits.slice(0, -places) + (fractional ? '.' + fractional : '');
}
