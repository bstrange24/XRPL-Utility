import { subtractLedgerDecimal } from './loan-amount-math';
describe('subtractLedgerDecimal', () => {
     it('subtracts precise ledger balances', () => {
          expect(subtractLedgerDecimal('100000000000000000.000000000000001', '99999999999999999.999999999999999')).toBe('0.000000000000002');
     });
     it('supports integer and fractional balances', () => {
          expect(subtractLedgerDecimal('10', '7.25')).toBe('2.75');
     });
     it('rejects malformed values', () => {
          expect(() => subtractLedgerDecimal('NaN', '1')).toThrow();
     });
});
