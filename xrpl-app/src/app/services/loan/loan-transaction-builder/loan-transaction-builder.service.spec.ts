import { TestBed } from '@angular/core/testing';
import { LoanTransactionBuilderService } from './loan-transaction-builder.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { LoanStoreService } from '../loan-store/loan-store.service';
import { MptUtilService } from '../../mpt/mpt-util/mpt-util.service';
import { AppConstants } from '../../../core/app.constants';
import * as xrpl from 'xrpl';

describe('LoanTransactionBuilderService', () => {
     let service: LoanTransactionBuilderService;
     let mptUtilService: jasmine.SpyObj<MptUtilService>;
     let utilsService: jasmine.SpyObj<UtilsService>;

     const wallet = { address: 'rWallet' } as any;
     const env = {
          fee: '12',
          ledgerInfo: { lastIndex: 100 },
     } as any;

     const expectedLastLedgerSequence = 100 + AppConstants.LAST_LEDGER_ADD_TIME;

     const createLoanBroker = (brokerId = 'broker-1', vaultId = 'vault-1') => ({
          existingBrokers: [{ id: brokerId, VaultID: vaultId }],
     });

     const createVault = (asset: any, vaultId = 'vault-1') => ({
          existingVaults: [{ id: vaultId, Asset: asset }],
     });

     beforeEach(() => {
          mptUtilService = jasmine.createSpyObj<MptUtilService>('MptUtilService', ['convertToBaseUnits']);

          mptUtilService.convertToBaseUnits.and.callFake((amount: any, assetScale: any) => String(Number(amount) * 10 ** assetScale));

          utilsService = jasmine.createSpyObj<UtilsService>('UtilsService', ['encodeIfNeeded']);

          utilsService.encodeIfNeeded.and.callFake((value: any) => value);

          TestBed.configureTestingModule({
               providers: [
                    LoanTransactionBuilderService,
                    { provide: UtilsService, useValue: utilsService },
                    {
                         provide: XrplTransactionService,
                         useValue: jasmine.createSpyObj('XrplTransactionService', ['someMethod']),
                    },
                    {
                         provide: LoanStoreService,
                         useValue: jasmine.createSpyObj('LoanStoreService', ['someMethod']),
                    },
                    { provide: MptUtilService, useValue: mptUtilService },
               ],
          });

          service = TestBed.inject(LoanTransactionBuilderService);
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     // ---------------------------------------------------------------------
     // LoanSet
     // ---------------------------------------------------------------------

     describe('buildLoanSetTx', () => {
          it('should build a basic LoanSet transaction', async () => {
               const loanState = {
                    loanBrokerId: 'broker-1',
                    principalRequested: '100',
               };

               const tx = (await service.buildLoanSetTx(wallet, env, loanState)) as any;

               expect(tx).toEqual({
                    TransactionType: 'LoanSet',
                    Account: 'rWallet',
                    LoanBrokerID: 'broker-1',
                    PrincipalRequested: '100',
                    Flags: 0,
                    Fee: '12',
                    LastLedgerSequence: expectedLastLedgerSequence,
               });
          });

          it('should use an empty broker ID when one is not provided', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, {})) as any;

               expect(tx.LoanBrokerID).toBe('');
          });

          it('should use zero as the default principal requested', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, {})) as any;

               expect(tx.PrincipalRequested).toBe('0');
          });

          it('should set the overpayment flag when enabled', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, {
                    tfLoanOverpayment: true,
               })) as any;

               expect(tx.Flags).toBe(0x00010000);
          });

          it('should leave the overpayment flag unset when disabled', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, {
                    tfLoanOverpayment: false,
               })) as any;

               expect(tx.Flags).toBe(0);
          });

          it('should multiply the fee by five when a counterparty is present in the build options', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, {}, true)) as any;

               expect(tx.Fee).toBe('60');
          });

          it('should use the base fee when there is no counterparty build option', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, {}, false)) as any;

               expect(tx.Fee).toBe('12');
          });

          it('should use the default base fee when the environment fee is empty', async () => {
               const tx = (await service.buildLoanSetTx(
                    wallet,
                    {
                         fee: '',
                         ledgerInfo: { lastIndex: 10 },
                    } as any,
                    {}
               )) as any;

               expect(tx.Fee).toBe('12');
          });

          it('should add a non-empty counterparty', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, {
                    counterparty: 'rBorrower',
               })) as any;

               expect(tx.Counterparty).toBe('rBorrower');
          });

          it('should omit an empty or whitespace-only counterparty', async () => {
               const emptyTx = (await service.buildLoanSetTx(wallet, env, { counterparty: '' })) as any;

               const whitespaceTx = (await service.buildLoanSetTx(wallet, env, { counterparty: '   ' })) as any;

               expect(emptyTx.Counterparty).toBeUndefined();
               expect(whitespaceTx.Counterparty).toBeUndefined();
          });

          it('should convert transaction data to hexadecimal', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, {
                    data: 'Loan metadata',
               })) as any;

               expect(tx.Data).toBe(xrpl.convertStringToHex('Loan metadata'));
          });

          it('should omit transaction data when it is empty', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, { data: '' })) as any;

               expect(tx.Data).toBeUndefined();
          });

          it('should format all optional loan asset fees using the asset scale', async () => {
               const loanState = {
                    assetScale: 6,
                    loanOriginationFee: '1.5',
                    loanServiceFee: '2',
                    latePaymentFee: '3',
                    closePaymentFee: '4',
               };

               const tx = (await service.buildLoanSetTx(wallet, env, loanState)) as any;

               expect(tx.LoanOriginationFee).toBe('1500000');
               expect(tx.LoanServiceFee).toBe('2000000');
               expect(tx.LatePaymentFee).toBe('3000000');
               expect(tx.ClosePaymentFee).toBe('4000000');

               expect(mptUtilService.convertToBaseUnits).toHaveBeenCalledTimes(4);
          });

          it('should omit optional asset fees when their values are empty', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, {
                    loanOriginationFee: '',
                    loanServiceFee: '',
                    latePaymentFee: '',
                    closePaymentFee: '',
               })) as any;

               expect(tx.LoanOriginationFee).toBeUndefined();
               expect(tx.LoanServiceFee).toBeUndefined();
               expect(tx.LatePaymentFee).toBeUndefined();
               expect(tx.ClosePaymentFee).toBeUndefined();
          });

          it('should preserve asset fee values when asset scale is undefined', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, {
                    loanOriginationFee: '1.25',
                    assetScale: undefined,
               })) as any;

               expect(tx.LoanOriginationFee).toBe('1.25');
               expect(mptUtilService.convertToBaseUnits).not.toHaveBeenCalled();
          });

          it('should preserve asset fee values when asset scale is null', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, {
                    loanServiceFee: '2.5',
                    assetScale: null,
               })) as any;

               expect(tx.LoanServiceFee).toBe('2.5');
               expect(mptUtilService.convertToBaseUnits).not.toHaveBeenCalled();
          });

          it('should preserve the cleaned amount when MPT conversion throws', async () => {
               mptUtilService.convertToBaseUnits.and.throwError('Conversion failed');

               const tx = (await service.buildLoanSetTx(wallet, env, {
                    loanOriginationFee: ' 1,000 ',
                    assetScale: 6,
               })) as any;

               expect(tx.LoanOriginationFee).toBe('1000');
          });

          it('should include optional numeric fields when they are zero', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, {
                    overpaymentFee: 0,
                    interestRate: 0,
                    lateInterestRate: 0,
                    closeInterestRate: 0,
                    overpaymentInterestRate: 0,
                    paymentTotal: 0,
                    paymentInterval: 0,
                    gracePeriod: 0,
               })) as any;

               expect(tx.OverpaymentFee).toBe(0);
               expect(tx.InterestRate).toBe(0);
               expect(tx.LateInterestRate).toBe(0);
               expect(tx.CloseInterestRate).toBe(0);
               expect(tx.OverpaymentInterestRate).toBe(0);
               expect(tx.PaymentTotal).toBe(0);
               expect(tx.PaymentInterval).toBe(0);
               expect(tx.GracePeriod).toBe(0);
          });

          it('should omit optional numeric fields when they are null or undefined', async () => {
               const tx = (await service.buildLoanSetTx(wallet, env, {
                    overpaymentFee: null,
                    interestRate: undefined,
                    lateInterestRate: null,
                    closeInterestRate: undefined,
                    overpaymentInterestRate: null,
                    paymentTotal: undefined,
                    paymentInterval: null,
                    gracePeriod: undefined,
               })) as any;

               expect(tx.OverpaymentFee).toBeUndefined();
               expect(tx.InterestRate).toBeUndefined();
               expect(tx.LateInterestRate).toBeUndefined();
               expect(tx.CloseInterestRate).toBeUndefined();
               expect(tx.OverpaymentInterestRate).toBeUndefined();
               expect(tx.PaymentTotal).toBeUndefined();
               expect(tx.PaymentInterval).toBeUndefined();
               expect(tx.GracePeriod).toBeUndefined();
          });
     });

     // ---------------------------------------------------------------------
     // Amount formatting
     // ---------------------------------------------------------------------

     describe('formatAmount', () => {
          it('should return zero for an empty amount', () => {
               expect((service as any).formatAmount('')).toBe('0');
          });

          it('should return zero for the string zero', () => {
               expect((service as any).formatAmount('0')).toBe('0');
          });

          it('should preserve a valid amount without converting it to drops', () => {
               expect((service as any).formatAmount('12.345')).toBe('12.345');
          });

          it('should trim whitespace and remove commas and internal spaces', () => {
               expect((service as any).formatAmount(' 1, 234. 56 ')).toBe('1234.56');
          });

          it('should return zero for a non-numeric amount', () => {
               expect((service as any).formatAmount('not-a-number')).toBe('0');
          });

          it('should return zero for a negative amount', () => {
               expect((service as any).formatAmount('-10')).toBe('0');
          });

          it('should preserve a valid zero-like decimal amount', () => {
               expect((service as any).formatAmount('0.00')).toBe('0.00');
          });

          it('should return the original amount when formatting throws', () => {
               const amount = {
                    toString: () => {
                         throw new Error('Conversion failed');
                    },
               };

               spyOn(console, 'warn');

               expect((service as any).formatAmount(amount)).toBe(amount);
               expect(console.warn).toHaveBeenCalled();
          });
     });

     describe('formatLoanAssetAmount', () => {
          it('should return zero without calling the MPT converter for a zero amount', () => {
               expect((service as any).formatLoanAssetAmount('0', 6)).toBe('0');
               expect(mptUtilService.convertToBaseUnits).not.toHaveBeenCalled();
          });

          it('should return the cleaned amount when the asset scale is null', () => {
               expect((service as any).formatLoanAssetAmount('1,000', null)).toBe('1000');
               expect(mptUtilService.convertToBaseUnits).not.toHaveBeenCalled();
          });

          it('should return the cleaned amount when the asset scale is undefined', () => {
               expect((service as any).formatLoanAssetAmount('1,000', undefined)).toBe('1000');
               expect(mptUtilService.convertToBaseUnits).not.toHaveBeenCalled();
          });

          it('should convert the amount to base units when an asset scale is provided', () => {
               expect((service as any).formatLoanAssetAmount('1.5', 6)).toBe('1500000');

               expect(mptUtilService.convertToBaseUnits).toHaveBeenCalledWith('1.5', 6);
          });

          it('should return the cleaned amount when conversion throws', () => {
               mptUtilService.convertToBaseUnits.and.throwError('Conversion failed');

               expect((service as any).formatLoanAssetAmount('1.5', 6)).toBe('1.5');
          });
     });

     // ---------------------------------------------------------------------
     // LoanManage
     // ---------------------------------------------------------------------

     describe('buildLoanManageTx', () => {
          it('should build a basic LoanManage transaction', () => {
               const tx = service.buildLoanManageTx(wallet, env, { selectedLoanId: 'loan-1' }) as any;

               expect(tx).toEqual({
                    TransactionType: 'LoanManage',
                    Account: 'rWallet',
                    LoanID: 'loan-1',
                    Flags: 0,
                    Fee: '12',
                    LastLedgerSequence: expectedLastLedgerSequence,
               });
          });

          it('should use an empty LoanID when no loan is selected', () => {
               const tx = service.buildLoanManageTx(wallet, env, {}) as any;

               expect(tx.LoanID).toBe('');
          });

          it('should set the default flag', () => {
               const tx = service.buildLoanManageTx(wallet, env, { tfLoanDefault: true }) as any;

               expect(tx.Flags).toBe(0x00010000);
          });

          it('should set the impair flag', () => {
               const tx = service.buildLoanManageTx(wallet, env, { tfLoanImpair: true }) as any;

               expect(tx.Flags).toBe(0x00020000);
          });

          it('should set the unimpair flag', () => {
               const tx = service.buildLoanManageTx(wallet, env, { tfLoanUnimpair: true }) as any;

               expect(tx.Flags).toBe(0x00040000);
          });

          it('should combine all LoanManage flags', () => {
               const tx = service.buildLoanManageTx(wallet, env, {
                    tfLoanDefault: true,
                    tfLoanImpair: true,
                    tfLoanUnimpair: true,
               }) as any;

               expect(tx.Flags).toBe(0x00070000);
          });

          it('should not set flags when all options are false', () => {
               const tx = service.buildLoanManageTx(wallet, env, {
                    tfLoanDefault: false,
                    tfLoanImpair: false,
                    tfLoanUnimpair: false,
               }) as any;

               expect(tx.Flags).toBe(0);
          });
     });

     // ---------------------------------------------------------------------
     // LoanPay
     // ---------------------------------------------------------------------

     describe('buildLoanPayTx', () => {
          const loanState = {
               paymentAmount: '5',
               selectedLoanId: 'loan-1',
               loanBrokerId: 'broker-1',
          };

          it('should build a LoanPay transaction using the XRP payment amount', () => {
               const tx = service.buildLoanPayTx(wallet, env, loanState, createVault('XRP'), createLoanBroker()) as any;

               expect(tx).toEqual({
                    TransactionType: 'LoanPay',
                    Account: 'rWallet',
                    LoanID: 'loan-1',
                    Amount: xrpl.xrpToDrops('5'),
                    Flags: 0,
                    Fee: '12',
                    LastLedgerSequence: expectedLastLedgerSequence,
               });
          });

          it('should honor the amount passed to LoanPay instead of the stored payment amount', () => {
               const tx = service.buildLoanPayTx(wallet, env, loanState, createVault('XRP'), createLoanBroker(), '2.5') as any;

               expect(tx.Amount).toBe(xrpl.xrpToDrops('2.5'));
          });

          it('should use the stored payment amount when no override is provided', () => {
               const tx = service.buildLoanPayTx(wallet, env, loanState, createVault('XRP'), createLoanBroker()) as any;

               expect(tx.Amount).toBe(xrpl.xrpToDrops('5'));
          });

          it('should recognize XRP when the vault asset is an XRP currency object', () => {
               const tx = service.buildLoanPayTx(wallet, env, loanState, createVault({ currency: 'XRP' }), createLoanBroker()) as any;

               expect(tx.Amount).toBe(xrpl.xrpToDrops('5'));
          });

          it('should use the broker selected in loan state when a broker ID is not supplied', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         paymentAmount: '5',
                         selectedLoanId: 'loan-1',
                    },
                    createVault('XRP'),
                    {
                         selectedBrokerId: 'broker-1',
                         existingBrokers: [{ id: 'broker-1', VaultID: 'vault-1' }],
                    }
               ) as any;

               expect(tx.Amount).toBe(xrpl.xrpToDrops('5'));
          });

          it('should match a broker by its index', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         paymentAmount: '5',
                         selectedLoanId: 'loan-1',
                         loanBrokerId: 'broker-1',
                    },
                    createVault('XRP'),
                    {
                         existingBrokers: [{ index: 'broker-1', VaultID: 'vault-1' }],
                    }
               ) as any;

               expect(tx.Amount).toBe(xrpl.xrpToDrops('5'));
          });

          it('should match a broker by its LoanBrokerID', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         paymentAmount: '5',
                         selectedLoanId: 'loan-1',
                         loanBrokerId: 'broker-1',
                    },
                    createVault('XRP'),
                    {
                         existingBrokers: [{ LoanBrokerID: 'broker-1', VaultID: 'vault-1' }],
                    }
               ) as any;

               expect(tx.Amount).toBe(xrpl.xrpToDrops('5'));
          });

          it('should match a vault by its index', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    loanState,
                    {
                         existingVaults: [{ index: 'vault-1', Asset: 'XRP' }],
                    },
                    createLoanBroker()
               ) as any;

               expect(tx.Amount).toBe(xrpl.xrpToDrops('5'));
          });

          it('should use SendMax when Asset is not available on the vault', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    loanState,
                    {
                         existingVaults: [{ id: 'vault-1', SendMax: 'XRP' }],
                    },
                    createLoanBroker()
               ) as any;

               expect(tx.Amount).toBe(xrpl.xrpToDrops('5'));
          });

          it('should throw when the payment amount is missing', () => {
               expect(() => service.buildLoanPayTx(wallet, env, { ...loanState, paymentAmount: undefined }, createVault('XRP'), createLoanBroker())).toThrowError('Payment amount is required');
          });

          it('should throw when the payment amount is zero', () => {
               expect(() => service.buildLoanPayTx(wallet, env, { ...loanState, paymentAmount: '0' }, createVault('XRP'), createLoanBroker())).toThrowError('Payment amount is required');
          });

          it('should throw when the payment amount is negative', () => {
               expect(() => service.buildLoanPayTx(wallet, env, { ...loanState, paymentAmount: '-1' }, createVault('XRP'), createLoanBroker())).toThrowError('Payment amount is required');
          });

          it('should throw when the payment amount is not numeric', () => {
               expect(() => service.buildLoanPayTx(wallet, env, { ...loanState, paymentAmount: 'abc' }, createVault('XRP'), createLoanBroker())).toThrowError('Payment amount is required');
          });

          it('should throw when the selected broker cannot be matched', () => {
               expect(() => service.buildLoanPayTx(wallet, env, loanState, createVault('XRP'), { existingBrokers: [] })).toThrowError('The selected loan broker could not be matched to a vault');
          });

          it('should throw when the matched broker has no VaultID', () => {
               expect(() =>
                    service.buildLoanPayTx(wallet, env, loanState, createVault('XRP'), {
                         existingBrokers: [{ id: 'broker-1' }],
                    })
               ).toThrowError('The selected loan broker could not be matched to a vault');
          });

          it('should throw when the broker vault cannot be found', () => {
               expect(() => service.buildLoanPayTx(wallet, env, loanState, { existingVaults: [] }, createLoanBroker())).toThrowError('The loan vault asset could not be determined');
          });

          it('should throw when the vault has no Asset or SendMax', () => {
               expect(() =>
                    service.buildLoanPayTx(
                         wallet,
                         env,
                         loanState,
                         {
                              existingVaults: [{ id: 'vault-1' }],
                         },
                         createLoanBroker()
                    )
               ).toThrowError('The loan vault asset could not be determined');
          });

          // XRP flags

          it('should set the overpayment flag', () => {
               const tx = service.buildLoanPayTx(wallet, env, { ...loanState, tfLoanOverpayment: true }, createVault('XRP'), createLoanBroker()) as any;

               expect(tx.Flags).toBe(0x00010000);
          });

          it('should set the full payment flag when the loan is not found', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         tfLoanFullPayment: true,
                         existingLoans: [],
                    },
                    createVault('XRP'),
                    createLoanBroker()
               ) as any;

               expect(tx.Flags).toBe(0x00020000);
          });

          it('should set the full payment flag when more than one payment remains', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         tfLoanFullPayment: true,
                         existingLoans: [{ id: 'loan-1', PaymentRemaining: 2 }],
                    },
                    createVault('XRP'),
                    createLoanBroker()
               ) as any;

               expect(tx.Flags).toBe(0x00020000);
          });

          it('should not set the full payment flag when one payment remains', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         tfLoanFullPayment: true,
                         existingLoans: [{ id: 'loan-1', PaymentRemaining: 1 }],
                    },
                    createVault('XRP'),
                    createLoanBroker()
               ) as any;

               expect(tx.Flags).toBe(0);
          });

          it('should not set the full payment flag when zero payments remain', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         tfLoanFullPayment: true,
                         existingLoans: [{ id: 'loan-1', PaymentRemaining: 0 }],
                    },
                    createVault('XRP'),
                    createLoanBroker()
               ) as any;

               expect(tx.Flags).toBe(0);
          });

          it('should match a loan by its index when evaluating full payment', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         tfLoanFullPayment: true,
                         existingLoans: [{ index: 'loan-1', PaymentRemaining: 5 }],
                    },
                    createVault('XRP'),
                    createLoanBroker()
               ) as any;

               expect(tx.Flags).toBe(0x00020000);
          });

          it('should match a loan by its LoanID when evaluating full payment', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         tfLoanFullPayment: true,
                         existingLoans: [{ LoanID: 'loan-1', PaymentRemaining: 5 }],
                    },
                    createVault('XRP'),
                    createLoanBroker()
               ) as any;

               expect(tx.Flags).toBe(0x00020000);
          });

          it('should set the late payment flag', () => {
               const tx = service.buildLoanPayTx(wallet, env, { ...loanState, tfLoanLatePayment: true }, createVault('XRP'), createLoanBroker()) as any;

               expect(tx.Flags).toBe(0x00040000);
          });

          it('should combine all LoanPay flags', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         tfLoanOverpayment: true,
                         tfLoanFullPayment: true,
                         tfLoanLatePayment: true,
                         existingLoans: [],
                    },
                    createVault('XRP'),
                    createLoanBroker()
               ) as any;

               expect(tx.Flags).toBe(0x00070000);
          });

          // MPT payments

          it('should convert fractional MPT display units to base units', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         assetScale: 6,
                    },
                    createVault({ mpt_issuance_id: 'mpt-1' }),
                    createLoanBroker(),
                    '0.0001'
               ) as any;

               expect(tx.Amount).toEqual({
                    mpt_issuance_id: 'mpt-1',
                    value: '100',
               });

               expect(mptUtilService.convertToBaseUnits).toHaveBeenCalledWith('0.0001', 6);
          });

          it('should throw when the MPT asset scale is null', () => {
               expect(() =>
                    service.buildLoanPayTx(
                         wallet,
                         env,
                         {
                              ...loanState,
                              assetScale: null,
                         },
                         createVault({ mpt_issuance_id: 'mpt-1' }),
                         createLoanBroker()
                    )
               ).toThrowError('Unable to determine the MPT asset scale for this loan.');
          });

          it('should throw when the MPT asset scale is undefined', () => {
               expect(() =>
                    service.buildLoanPayTx(
                         wallet,
                         env,
                         {
                              ...loanState,
                              assetScale: undefined,
                         },
                         createVault({ mpt_issuance_id: 'mpt-1' }),
                         createLoanBroker()
                    )
               ).toThrowError('Unable to determine the MPT asset scale for this loan.');
          });

          // Issued currency payments

          it('should build an issued currency payment and encode the currency', () => {
               const asset = {
                    currency: 'USD',
                    issuer: 'rIssuer',
               };

               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         existingLoans: [{ id: 'loan-1', LoanScale: -11 }],
                    },
                    createVault(asset),
                    createLoanBroker(),
                    '200.0000000456621005'
               ) as any;

               expect(tx.Amount).toEqual({
                    currency: 'USD',
                    value: '200.00000004567',
                    issuer: 'rIssuer',
               });

               expect(utilsService.encodeIfNeeded).toHaveBeenCalledWith('USD');
          });

          it('should use the default 15 decimal places when the loan is not found', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         existingLoans: [],
                    },
                    createVault({
                         currency: 'USD',
                         issuer: 'rIssuer',
                    }),
                    createLoanBroker(),
                    '1.12345678901234567'
               ) as any;

               expect(tx.Amount.value).toBe('1.123456789012346');
          });

          it('should use the default 15 decimal places when LoanScale is zero', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         existingLoans: [{ id: 'loan-1', LoanScale: 0 }],
                    },
                    createVault({
                         currency: 'USD',
                         issuer: 'rIssuer',
                    }),
                    createLoanBroker(),
                    '1.12345678901234567'
               ) as any;

               expect(tx.Amount.value).toBe('1.123456789012346');
          });

          it('should use the default 15 decimal places when LoanScale is positive', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         existingLoans: [{ id: 'loan-1', LoanScale: 5 }],
                    },
                    createVault({
                         currency: 'USD',
                         issuer: 'rIssuer',
                    }),
                    createLoanBroker(),
                    '1.12345678901234567'
               ) as any;

               expect(tx.Amount.value).toBe('1.123456789012346');
          });

          it('should clamp issued currency decimal places to 15', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         existingLoans: [{ id: 'loan-1', LoanScale: -20 }],
                    },
                    createVault({
                         currency: 'USD',
                         issuer: 'rIssuer',
                    }),
                    createLoanBroker(),
                    '1.12345678901234567'
               ) as any;

               expect(tx.Amount.value).toBe('1.123456789012346');
          });

          it('should support a loan scale of zero decimal places', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         existingLoans: [{ id: 'loan-1', LoanScale: -0 }],
                    },
                    createVault({
                         currency: 'USD',
                         issuer: 'rIssuer',
                    }),
                    createLoanBroker(),
                    '1.75'
               ) as any;

               expect(tx.Amount.value).toBe('2');
          });

          it('should round an issued currency amount upward when discarded digits are nonzero', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         existingLoans: [{ id: 'loan-1', LoanScale: -2 }],
                    },
                    createVault({
                         currency: 'USD',
                         issuer: 'rIssuer',
                    }),
                    createLoanBroker(),
                    '1.231'
               ) as any;

               expect(tx.Amount.value).toBe('1.24');
          });

          it('should not round an issued currency amount when discarded digits are all zero', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         existingLoans: [{ id: 'loan-1', LoanScale: -2 }],
                    },
                    createVault({
                         currency: 'USD',
                         issuer: 'rIssuer',
                    }),
                    createLoanBroker(),
                    '1.2300'
               ) as any;

               expect(tx.Amount.value).toBe('1.23');
          });

          it('should carry the rounded fractional amount into the whole number', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         existingLoans: [{ id: 'loan-1', LoanScale: -2 }],
                    },
                    createVault({
                         currency: 'USD',
                         issuer: 'rIssuer',
                    }),
                    createLoanBroker(),
                    '1.999'
               ) as any;

               expect(tx.Amount.value).toBe('2');
          });

          it('should omit trailing zeros from the rounded issued currency amount', () => {
               const tx = service.buildLoanPayTx(
                    wallet,
                    env,
                    {
                         ...loanState,
                         existingLoans: [{ id: 'loan-1', LoanScale: -4 }],
                    },
                    createVault({
                         currency: 'USD',
                         issuer: 'rIssuer',
                    }),
                    createLoanBroker(),
                    '1.2300'
               ) as any;

               expect(tx.Amount.value).toBe('1.23');
          });

          it('should throw for an unsupported vault asset type', () => {
               expect(() => service.buildLoanPayTx(wallet, env, loanState, createVault({ unsupported: true }), createLoanBroker())).toThrowError('Unsupported asset type for loan payment');
          });

          it('should throw when an issued currency asset has no issuer', () => {
               expect(() => service.buildLoanPayTx(wallet, env, loanState, createVault({ currency: 'USD' }), createLoanBroker())).toThrowError('Unsupported asset type for loan payment');
          });

          it('should throw when an issued currency asset has no currency', () => {
               expect(() => service.buildLoanPayTx(wallet, env, loanState, createVault({ issuer: 'rIssuer' }), createLoanBroker())).toThrowError('Unsupported asset type for loan payment');
          });
     });

     // ---------------------------------------------------------------------
     // normalizeIssuedCurrencyAmount
     // ---------------------------------------------------------------------

     describe('normalizeIssuedCurrencyAmount', () => {
          it('should normalize an integer amount', () => {
               expect((service as any).normalizeIssuedCurrencyAmount('123')).toBe('123');
          });

          it('should normalize an amount with a fractional part', () => {
               expect((service as any).normalizeIssuedCurrencyAmount('123.45')).toBe('123.45');
          });

          it('should remove leading zeros from the whole number', () => {
               expect((service as any).normalizeIssuedCurrencyAmount('000123.45')).toBe('123.45');
          });

          it('should return zero for an all-zero amount', () => {
               expect((service as any).normalizeIssuedCurrencyAmount('000.000')).toBe('0');
          });

          it('should return zero for a fractional amount containing only zeros', () => {
               expect((service as any).normalizeIssuedCurrencyAmount('0.0000')).toBe('0');
          });

          it('should normalize a fractional amount smaller than one', () => {
               expect((service as any).normalizeIssuedCurrencyAmount('0.00123')).toBe('0.00123');
          });

          it('should preserve significant digits up to the supported precision', () => {
               expect((service as any).normalizeIssuedCurrencyAmount('123456789012345678')).toBe('123456789012345700');
          });

          it('should round up when the first discarded digit is five or greater', () => {
               expect((service as any).normalizeIssuedCurrencyAmount('12345678901234567')).toBe('12345678901234570');
          });

          it('should not round up when the first discarded digit is less than five', () => {
               expect((service as any).normalizeIssuedCurrencyAmount('12345678901234561')).toBe('12345678901234560');
          });

          it('should handle rounding that increases the coefficient length', () => {
               expect((service as any).normalizeIssuedCurrencyAmount('99999999999999999')).toBe('100000000000000000');
          });

          it('should normalize a small fractional amount with leading fractional zeros', () => {
               expect((service as any).normalizeIssuedCurrencyAmount('0.00000000000000001')).toBe('0.00000000000000001');
          });

          it('should remove trailing zeros from a normalized fractional amount', () => {
               expect((service as any).normalizeIssuedCurrencyAmount('0.000001230000000000')).toBe('0.00000123');
          });

          it('should throw for a negative amount', () => {
               expect(() => (service as any).normalizeIssuedCurrencyAmount('-1')).toThrowError('Invalid issued currency payment amount');
          });

          it('should throw for a non-numeric amount', () => {
               expect(() => (service as any).normalizeIssuedCurrencyAmount('abc')).toThrowError('Invalid issued currency payment amount');
          });

          it('should throw for an amount with a leading decimal point', () => {
               expect(() => (service as any).normalizeIssuedCurrencyAmount('.5')).toThrowError('Invalid issued currency payment amount');
          });

          it('should throw for an amount with a trailing decimal point followed by no digits only if the format is otherwise invalid', () => {
               expect((service as any).normalizeIssuedCurrencyAmount('5.')).toBe('5');
          });

          it('should throw for an amount containing a comma', () => {
               expect(() => (service as any).normalizeIssuedCurrencyAmount('1,000')).toThrowError('Invalid issued currency payment amount');
          });
     });

     // ---------------------------------------------------------------------
     // roundIssuedCurrencyUp
     // ---------------------------------------------------------------------

     describe('roundIssuedCurrencyUp', () => {
          it('should preserve an integer amount', () => {
               expect((service as any).roundIssuedCurrencyUp('123', 2)).toBe('123');
          });

          it('should preserve a fractional amount within the requested precision', () => {
               expect((service as any).roundIssuedCurrencyUp('1.23', 4)).toBe('1.23');
          });

          it('should pad the fractional part to the requested precision before trimming zeros', () => {
               expect((service as any).roundIssuedCurrencyUp('1.2', 4)).toBe('1.2');
          });

          it('should round upward when discarded fractional digits contain a nonzero digit', () => {
               expect((service as any).roundIssuedCurrencyUp('1.231', 2)).toBe('1.24');
          });

          it('should not round upward when discarded digits are all zero', () => {
               expect((service as any).roundIssuedCurrencyUp('1.2300', 2)).toBe('1.23');
          });

          it('should carry into the whole number when rounding overflows the fractional precision', () => {
               expect((service as any).roundIssuedCurrencyUp('1.999', 2)).toBe('2');
          });

          it('should return the whole number when decimal places are zero', () => {
               expect((service as any).roundIssuedCurrencyUp('12.99', 0)).toBe('12');
          });

          it('should clamp negative decimal places to zero', () => {
               expect((service as any).roundIssuedCurrencyUp('12.99', -2)).toBe('12');
          });

          it('should clamp decimal places above fifteen to fifteen', () => {
               expect((service as any).roundIssuedCurrencyUp('1.12345678901234567', 20)).toBe('1.123456789012346');
          });

          it('should trim trailing zeros from the resulting fractional amount', () => {
               expect((service as any).roundIssuedCurrencyUp('1.5000', 4)).toBe('1.5');
          });

          it('should handle a fractional amount that rounds to a whole number', () => {
               expect((service as any).roundIssuedCurrencyUp('9.999', 2)).toBe('10');
          });

          it('should throw for a negative amount', () => {
               expect(() => (service as any).roundIssuedCurrencyUp('-1', 2)).toThrowError('Invalid issued currency payment amount');
          });

          it('should throw for a non-numeric amount', () => {
               expect(() => (service as any).roundIssuedCurrencyUp('abc', 2)).toThrowError('Invalid issued currency payment amount');
          });

          it('should throw for an amount with a leading decimal point', () => {
               expect(() => (service as any).roundIssuedCurrencyUp('.5', 2)).toThrowError('Invalid issued currency payment amount');
          });

          it('should throw for an amount containing a comma', () => {
               expect(() => (service as any).roundIssuedCurrencyUp('1,000', 2)).toThrowError('Invalid issued currency payment amount');
          });
     });

     // ---------------------------------------------------------------------
     // LoanDelete
     // ---------------------------------------------------------------------

     describe('buildLoanDeleteTx', () => {
          it('should build a LoanDelete transaction', () => {
               const tx = service.buildLoanDeleteTx(wallet, env, { selectedLoanId: 'loan-1' }) as any;

               expect(tx).toEqual({
                    TransactionType: 'LoanDelete',
                    Account: 'rWallet',
                    LoanID: 'loan-1',
                    Fee: '12',
                    LastLedgerSequence: expectedLastLedgerSequence,
               });
          });

          it('should use an empty LoanID when no loan is selected', () => {
               const tx = service.buildLoanDeleteTx(wallet, env, {}) as any;

               expect(tx.LoanID).toBe('');
          });

          it('should preserve the fee from the transaction environment', () => {
               const customEnv = {
                    fee: '25',
                    ledgerInfo: { lastIndex: 500 },
               } as any;

               const tx = service.buildLoanDeleteTx(wallet, customEnv, { selectedLoanId: 'loan-2' }) as any;

               expect(tx.Fee).toBe('25');
               expect(tx.LastLedgerSequence).toBe(500 + AppConstants.LAST_LEDGER_ADD_TIME);
          });
     });
});
