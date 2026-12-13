import { TestBed } from '@angular/core/testing';
import { LoanTransactionBuilderService } from './loan-transaction-builder.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { LoanStoreService } from '../loan-store/loan-store.service';
import { MptUtilService } from '../../mpt/mpt-util/mpt-util.service';
import * as xrpl from 'xrpl';

describe('LoanTransactionBuilderService', () => {
     let service: LoanTransactionBuilderService;
     let mptUtilService: jasmine.SpyObj<MptUtilService>;
     let utilsService: jasmine.SpyObj<UtilsService>;

     beforeEach(() => {
          mptUtilService = jasmine.createSpyObj<MptUtilService>('MptUtilService', ['convertToBaseUnits']);
          mptUtilService.convertToBaseUnits.and.callFake((amount, assetScale) => String(Number(amount) * 10 ** assetScale));
          utilsService = jasmine.createSpyObj<UtilsService>('UtilsService', ['encodeIfNeeded']);
          utilsService.encodeIfNeeded.and.callFake(value => value);
          TestBed.configureTestingModule({
               providers: [
                    LoanTransactionBuilderService,
                    { provide: UtilsService, useValue: utilsService },
                    { provide: XrplTransactionService, useValue: jasmine.createSpyObj('XrplTransactionService', ['someMethod']) },
                    { provide: LoanStoreService, useValue: jasmine.createSpyObj('LoanStoreService', ['someMethod']) },
                    { provide: MptUtilService, useValue: mptUtilService },
               ],
          });
          service = TestBed.inject(LoanTransactionBuilderService);
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     it('should honor the amount passed to LoanPay for XRP payments', () => {
          const wallet = { address: 'rWallet' } as any;
          const env = { fee: '12', ledgerInfo: { lastIndex: 100 } } as any;
          const loanState = { paymentAmount: '5', selectedLoanId: 'loan-1', loanBrokerId: 'broker-1' } as any;
          const vault = { existingVaults: [{ id: 'vault-1', Asset: 'XRP' }] };
          const loanBroker = { existingBrokers: [{ id: 'broker-1', VaultID: 'vault-1' }] };

          const tx = service.buildLoanPayTx(wallet, env, loanState, vault, loanBroker, '2.5') as any;

          expect(tx.Amount).toBe(xrpl.xrpToDrops('2.5'));
     });

     it('should convert fractional MPT display units to base units for LoanPay', () => {
          const wallet = { address: 'rWallet' } as any;
          const env = { fee: '12', ledgerInfo: { lastIndex: 100 } } as any;
          const loanState = { loanBrokerId: 'broker-1', assetScale: 6, selectedLoanId: 'loan-1' } as any;
          const vault = { existingVaults: [{ id: 'vault-1', Asset: { mpt_issuance_id: 'mpt-1' } }] };
          const loanBroker = { existingBrokers: [{ id: 'broker-1', VaultID: 'vault-1' }] };

          const tx = service.buildLoanPayTx(wallet, env, loanState, vault, loanBroker, '0.0001') as any;

          expect(tx.Amount).toEqual({ mpt_issuance_id: 'mpt-1', value: '100' });
          expect(mptUtilService.convertToBaseUnits).toHaveBeenCalledWith('0.0001', 6);
     });

     it('should round IOU LoanPay amounts up to the loan scale', () => {
          const wallet = { address: 'rWallet' } as any;
          const env = { fee: '12', ledgerInfo: { lastIndex: 100 } } as any;
          const loanState = {
               loanBrokerId: 'broker-1',
               selectedLoanId: 'loan-1',
               existingLoans: [{ id: 'loan-1', LoanScale: -11 }],
          } as any;
          const vault = {
               existingVaults: [{
                    id: 'vault-1',
                    Asset: { currency: '4150455800000000000000000000000000000000', issuer: 'rIssuer' },
               }],
          };
          const loanBroker = { existingBrokers: [{ id: 'broker-1', VaultID: 'vault-1' }] };

          const tx = service.buildLoanPayTx(wallet, env, loanState, vault, loanBroker, '200.0000000456621005') as any;

          expect(tx.Amount).toEqual({
               currency: '4150455800000000000000000000000000000000',
               value: '200.00000004567',
               issuer: 'rIssuer',
          });
     });
});
