import { TestBed } from '@angular/core/testing';
import { AmmStoreService } from './amm-store.service';

describe('AmmStoreService', () => {
     let store: InstanceType<typeof AmmStoreService>;

     beforeEach(() => {
          TestBed.configureTestingModule({
               providers: [AmmStoreService],
          });

          store = TestBed.inject(AmmStoreService);
     });

     it('should create store with initial state', () => {
          const state = store.getAll();

          expect(state.weSpendCurrency).toBe('XRP');
          expect(state.isCollapsed).toBeFalse();
          expect(state.isLiquidityProvider).toBeFalse();
          expect(state.lpTokenBalanceField).toBe('0');
          expect(state.tradingFeeField).toBe('');
          expect(state.availableCurrencies).toEqual([]);
          expect(state.ammAction).toBe('deposit');
          expect(state.ammPoolCount).toBe(0);
          expect(state.transferFee).toBe(0);
     });

     describe('setField', () => {
          it('should set a primitive field', () => {
               store.setField('destination', 'rDEST');
               expect(store.destination()).toBe('rDEST');
          });

          it('should set an array field', () => {
               store.setField('availableCurrencies', ['XRP', 'USD']);
               expect(store.availableCurrencies()).toEqual(['XRP', 'USD']);
          });

          it('should set a boolean field', () => {
               store.setField('isCollapsed', true);
               expect(store.isCollapsed()).toBeTrue();
          });

          it('should set a numeric field', () => {
               store.setField('transferFee', 15);
               expect(store.transferFee()).toBe(15);
          });
     });

     describe('setExpiration', () => {
          it('should set expiration', () => {
               store.setExpiration('2026-01-01');
               expect(store.expiration()).toBe('2026-01-01');
          });
     });

     describe('updateField', () => {
          it('should update a string field with an updater function', () => {
               store.setField('lpTokenBalanceField', '10');
               store.updateField('lpTokenBalanceField', current => String(Number(current) + 5));
               expect(store.lpTokenBalanceField()).toBe('15');
          });

          it('should update an array immutably', () => {
               store.setField('authorizedAccounts', ['r1', 'r2']);
               store.updateField('authorizedAccounts', current => [...current, 'r3']);
               expect(store.authorizedAccounts()).toEqual(['r1', 'r2', 'r3']);
          });
     });

     describe('resetAll', () => {
          it('should restore the full initial state', () => {
               store.setField('destination', 'rX');
               store.setField('isCollapsed', true);
               store.setField('weSpendAmount', '100');
               store.setField('authorizedAccounts', ['r1']);

               store.resetAll();

               const state = store.getAll();
               expect(state.destination).toBe('');
               expect(state.isCollapsed).toBeFalse();
               expect(state.weSpendCurrency).toBe('XRP');
               expect(state.weSpendAmount).toBe('');
               expect(state.authorizedAccounts).toEqual([]);
               expect(state.ammAction).toBe('deposit');
          });
     });

     describe('clearExpiration', () => {
          it('should clear only the expiration field', () => {
               store.setField('expiration', '2026-01-01');
               store.setField('destination', 'rKeep');

               store.clearExpiration();

               expect(store.expiration()).toBe('');
               expect(store.destination()).toBe('rKeep');
          });
     });

     describe('resetNftIdSelection', () => {
          it('should clear only the amount field', () => {
               store.setField('amount', '123');
               store.setField('destination', 'rKeep');

               store.resetNftIdSelection();

               expect(store.amount()).toBe('');
               expect(store.destination()).toBe('rKeep');
          });
     });

     describe('resetAmmFields', () => {
          it('should reset all AMM-specific fields', () => {
               store.setField('weSpendAmount', '100');
               store.setField('weWantAmount', '50');
               store.setField('holderField', 'holder');
               store.setField('withdrawlLpTokenFromPoolField', '10');
               store.setField('currentTimeInterval', '60');
               store.setField('tradingFeeField', '0.5');
               store.setField('expiration', '2026-01-01');
               store.setField('issuerAddress', 'rIssuer');
               store.setField('destination', 'rDest');
               store.setField('ammIdSearchQuery', 'query');
               store.setField('amount', '999');
               store.setField('transferFee', 5);
               store.setField('bidMaximum', '100');
               store.setField('bidMinimum', '10');
               store.setField('authorizedAccounts', ['r1', 'r2']);
               store.setField('isCollapsed', true);

               store.resetAmmFields();

               expect(store.weSpendAmount()).toBe('');
               expect(store.weWantAmount()).toBe('');
               expect(store.holderField()).toBe('');
               expect(store.withdrawlLpTokenFromPoolField()).toBe('');
               expect(store.currentTimeInterval()).toBe('');
               expect(store.tradingFeeField()).toBe('');
               expect(store.expiration()).toBe('');
               expect(store.issuerAddress()).toBe('');
               expect(store.destination()).toBe('');
               expect(store.ammIdSearchQuery()).toBe('');
               expect(store.amount()).toBe('');
               expect(store.transferFee()).toBe(0);
               expect(store.bidMaximum()).toBe('');
               expect(store.bidMinimum()).toBe('');
               expect(store.authorizedAccounts()).toEqual([]);
               expect(store.isCollapsed()).toBeFalse();
          });
     });

     describe('getAll', () => {
          it('should return a full snapshot of the current state', () => {
               store.setField('destination', 'rSNAP');
               store.setField('isLiquidityProvider', true);
               store.setField('ammAction', 'withdraw');

               const snapshot = store.getAll();

               expect(snapshot.destination).toBe('rSNAP');
               expect(snapshot.isLiquidityProvider).toBeTrue();
               expect(snapshot.ammAction).toBe('withdraw');
          });

          it('should return a new object each time and not throw on method functions', () => {
               const snapshot1 = store.getAll();
               const snapshot2 = store.getAll();

               expect(snapshot1).not.toBe(snapshot2);
               expect(typeof snapshot1).toBe('object');
               expect(snapshot1).toBeTruthy();
          });
     });
});
