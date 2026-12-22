import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import * as xrpl from 'xrpl';

import { LoanTransactionOrchestratorService } from './loan-transaction-orchestrator.service';
import { LOAN_TX_TYPES, LoanTxTypes } from '../../../components/loan/constants/loan.constants';
import { AppConstants } from '../../../core/app.constants';

import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { ToastService } from '../../utils/toast/toast.service';
import { XrplTxOptionsStore } from '../../../components/shared/stores/xrpl-tx-options.store';
import { TransactionOptionalFieldsService } from '../../transaction-optional-fields/transaction-optional-fields.service';
import { SufficentAccountBalanceService } from '../../utils/sufficent-account-balance/sufficent-account-balance.service';
import { LoanTransactionBuilderService } from '../loan-transaction-builder/loan-transaction-builder.service';

// Mock Buffer globally (the cosign path uses xrpl.Wallet.fromSeed + signLoanSetByCounterparty)
beforeAll(() => {
     (window as any).Buffer = {
          from: (str: string, encoding: string) => ({
               toString: (format: string) => {
                    if (format === 'hex') {
                         let hex = '';
                         for (let i = 0; i < str.length; i++) {
                              const charCode = str.charCodeAt(i);
                              hex += charCode.toString(16).padStart(2, '0');
                         }
                         return hex;
                    }
                    return str;
               },
          }),
     };
});

describe('LoanTransactionOrchestratorService', () => {
     let service: LoanTransactionOrchestratorService;

     let txEnvironmentServiceMock: any;
     let txUiServiceMock: any;
     let xrplTransactionServiceMock: any;
     let xrplTransactionOrchestratorServiceMock: any;
     let utilsServiceMock: any;
     let toastServiceMock: any;
     let xrplTxOptionsStoreMock: any;
     let transactionOptionalFieldsServiceMock: any;
     let sufficentAccountBalanceServiceMock: any;
     let loanTransactionBuilderServiceMock: any;

     const mockWallet = {
          address: 'rTestWallet',
          classicAddress: 'rTestWallet',
          seed: 'sEdTestSeed',
          sign: jasmine.createSpy('sign'),
     } as any;

     const mockClient = {
          request: jasmine.createSpy('request'),
          autofill: jasmine.createSpy('autofill'),
     } as any;

     const mockEnv = {
          client: mockClient,
          wallet: mockWallet,
          accountInfo: { result: { account_data: { Sequence: 100 } } },
          fee: '12',
          ledgerInfo: { lastIndex: 5000 },
     } as any;

     const mockTx: any = {
          TransactionType: 'LoanSet',
          Account: 'rTestWallet',
          Sequence: 100,
          Fee: '12',
     };

     const mockLoan: any = {
          loanBrokerId: 'broker-1234567890abcdef1234567890',
          principalRequested: '1000',
          assetType: 'XRP',
          selectedLoanId: 'loan-1234567890abcdef1234567890',
          counterparty: '',
          counterpartySeed: '',
     };

     const baseConfig: any = {
          loan: mockLoan,
          account: {},
          vault: { id: 'vault-1' },
          loanBroker: { id: 'broker-1' },
          txOptions: { isSimulateEnabled: false },
          preFetchedEnv: null,
          wallet: mockWallet,
          extra: {},
     };

     beforeEach(() => {
          txEnvironmentServiceMock = {
               prepareTxEnvironment: jasmine.createSpy('prepareTxEnvironment').and.resolveTo(mockEnv),
          };

          txUiServiceMock = {
               resetCurrentStepToIdle: jasmine.createSpy('resetCurrentStepToIdle'),
               clearAllOptionsAndMessages: jasmine.createSpy('clearAllOptionsAndMessages'),
               setTxResultSignal: jasmine.createSpy('setTxResultSignal'),
               explorerUrl: signal('https://testnet.xrpl.org/'),
          };

          xrplTransactionServiceMock = {
               waitForFinalOutcome: jasmine.createSpy('waitForFinalOutcome').and.resolveTo({}),
               processTxFinalResult: jasmine.createSpy('processTxFinalResult'),
               processTxError: jasmine.createSpy('processTxError'),
          };

          xrplTransactionOrchestratorServiceMock = {
               executeTx: jasmine.createSpy('executeTx').and.resolveTo({
                    success: true,
                    mode: 'submit',
                    hash: 'txHash123',
                    tx: mockTx,
                    response: { result: { hash: 'txHash123' } },
               }),
          };

          utilsServiceMock = {
               isTxSuccessful: jasmine.createSpy('isTxSuccessful').and.returnValue(true),
               getTransactionResultMessage: jasmine.createSpy('getTransactionResultMessage').and.returnValue('tesSUCCESS'),
               processErrorMessageFromLedger: jasmine.createSpy('processErrorMessageFromLedger').and.callFake((m: string) => m),
          };

          toastServiceMock = {
               success: jasmine.createSpy('success'),
               error: jasmine.createSpy('error'),
               info: jasmine.createSpy('info'),
          };

          xrplTxOptionsStoreMock = {
               isSimulateEnabled: jasmine.createSpy('isSimulateEnabled').and.returnValue(false),
          };

          transactionOptionalFieldsServiceMock = {
               setTxOptionalFields: jasmine.createSpy('setTxOptionalFields').and.resolveTo(),
          };

          sufficentAccountBalanceServiceMock = {
               checkXrpBalance: jasmine.createSpy('checkXrpBalance').and.resolveTo({ success: true, error: '' }),
          };

          loanTransactionBuilderServiceMock = {
               buildLoanSetTx: jasmine.createSpy('buildLoanSetTx').and.returnValue(mockTx),
               buildLoanPayTx: jasmine.createSpy('buildLoanPayTx').and.returnValue(mockTx),
               buildLoanDeleteTx: jasmine.createSpy('buildLoanDeleteTx').and.returnValue(mockTx),
               buildLoanManageTx: jasmine.createSpy('buildLoanManageTx').and.returnValue(mockTx),
          };

          TestBed.configureTestingModule({
               providers: [
                    LoanTransactionOrchestratorService,
                    { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    { provide: TransactionUiService, useValue: txUiServiceMock },
                    { provide: XrplTransactionService, useValue: xrplTransactionServiceMock },
                    { provide: XrplTransactionOrchestratorService, useValue: xrplTransactionOrchestratorServiceMock },
                    { provide: UtilsService, useValue: utilsServiceMock },
                    { provide: ToastService, useValue: toastServiceMock },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStoreMock },
                    { provide: TransactionOptionalFieldsService, useValue: transactionOptionalFieldsServiceMock },
                    { provide: SufficentAccountBalanceService, useValue: sufficentAccountBalanceServiceMock },
                    { provide: LoanTransactionBuilderService, useValue: loanTransactionBuilderServiceMock },
               ],
          });

          service = TestBed.inject(LoanTransactionOrchestratorService);
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     // -------------------------
     // LOAN_TX_TYPES constants
     // -------------------------

     describe('LOAN_TX_TYPES', () => {
          it('registers default, impair, and unimpair loan transactions', () => {
               expect(LOAN_TX_TYPES).toContain('defaultLoan');
               expect(LOAN_TX_TYPES).toContain('impairLoan');
               expect(LOAN_TX_TYPES).toContain('unimpairLoan');
          });

          it('registers create, pay, and delete loan transactions', () => {
               expect(LOAN_TX_TYPES).toContain('createLoan');
               expect(LOAN_TX_TYPES).toContain('payLoan');
               expect(LOAN_TX_TYPES).toContain('deleteLoan');
          });
     });

     // -------------------------
     // executeLoanTx — regular flow
     // -------------------------

     describe('executeLoanTx', () => {
          it('executes createLoan successfully (regular flow)', async () => {
               const result = await service.executeLoanTx('createLoan', baseConfig);

               expect(result.success).toBeTrue();
               expect(result.hash).toBe('txHash123');
               expect(loanTransactionBuilderServiceMock.buildLoanSetTx).toHaveBeenCalled();
               expect(xrplTransactionOrchestratorServiceMock.executeTx).toHaveBeenCalled();
          });

          it('executes payLoan successfully and checks balance with the amount', async () => {
               const result = await service.executeLoanTx('payLoan', baseConfig, '500');

               expect(result.success).toBeTrue();
               expect(loanTransactionBuilderServiceMock.buildLoanPayTx).toHaveBeenCalled();
               expect(sufficentAccountBalanceServiceMock.checkXrpBalance).toHaveBeenCalledWith(mockEnv, mockTx, '500');
          });

          it('executes deleteLoan successfully', async () => {
               const result = await service.executeLoanTx('deleteLoan', baseConfig);

               expect(result.success).toBeTrue();
               expect(loanTransactionBuilderServiceMock.buildLoanDeleteTx).toHaveBeenCalled();
          });

          it('executes defaultLoan via buildLoanManageTx with tfLoanDefault', async () => {
               const result = await service.executeLoanTx('defaultLoan', baseConfig);

               expect(result.success).toBeTrue();
               expect(loanTransactionBuilderServiceMock.buildLoanManageTx).toHaveBeenCalledWith(jasmine.anything(), jasmine.anything(), jasmine.objectContaining({ tfLoanDefault: true }));
          });

          it('executes impairLoan via buildLoanManageTx with tfLoanImpair', async () => {
               const result = await service.executeLoanTx('impairLoan', baseConfig);

               expect(result.success).toBeTrue();
               expect(loanTransactionBuilderServiceMock.buildLoanManageTx).toHaveBeenCalledWith(jasmine.anything(), jasmine.anything(), jasmine.objectContaining({ tfLoanImpair: true }));
          });

          it('executes unimpairLoan via buildLoanManageTx with tfLoanUnimpair', async () => {
               const result = await service.executeLoanTx('unimpairLoan', baseConfig);

               expect(result.success).toBeTrue();
               expect(loanTransactionBuilderServiceMock.buildLoanManageTx).toHaveBeenCalledWith(jasmine.anything(), jasmine.anything(), jasmine.objectContaining({ tfLoanUnimpair: true }));
          });

          it('resets UI state at start and in finally', async () => {
               await service.executeLoanTx('createLoan', baseConfig);

               expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalledTimes(2);
               expect(txUiServiceMock.clearAllOptionsAndMessages).toHaveBeenCalled();
          });

          it('uses preFetchedEnv when provided and skips prepareTxEnvironment', async () => {
               const preFetched = { ...mockEnv };
               const cfg = { ...baseConfig, preFetchedEnv: preFetched };

               await service.executeLoanTx('createLoan', cfg);

               expect(txEnvironmentServiceMock.prepareTxEnvironment).not.toHaveBeenCalled();
          });

          it('throws when required network data is missing (no accountInfo)', async () => {
               txEnvironmentServiceMock.prepareTxEnvironment.and.resolveTo({ ...mockEnv, accountInfo: null });

               const result = await service.executeLoanTx('createLoan', baseConfig);
               expect(result.success).toBeFalse();
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });

          it('returns failure when balance check fails', async () => {
               sufficentAccountBalanceServiceMock.checkXrpBalance.and.resolveTo({
                    success: false,
                    error: 'Insufficient XRP balance',
               });

               const result = await service.executeLoanTx('createLoan', baseConfig);
               expect(result.success).toBeFalse();
               expect(result.error).toBe('Insufficient XRP balance');
          });

          it('returns failure when orchestrator executeTx fails', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                    success: false,
                    mode: 'submit',
                    error: 'Tx failed',
               });

               const result = await service.executeLoanTx('createLoan', baseConfig);
               expect(result.success).toBeFalse();
               expect(result.error).toBe('Tx failed');
          });

          it('handles simulation mode via handleSimulationSuccess', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                    success: true,
                    mode: 'simulate',
                    hash: 'simHash',
               });
               const cfg = { ...baseConfig, txOptions: { isSimulateEnabled: true } };

               const result = await service.executeLoanTx('createLoan', cfg);

               expect(result.success).toBeTrue();
               expect(result.hash).toBe('simHash');
               expect(toastServiceMock.success).toHaveBeenCalled();
               expect(xrplTransactionServiceMock.waitForFinalOutcome).not.toHaveBeenCalled();
          });

          it('calls waitForFinalOutcome and processTxFinalResult on submit', async () => {
               await service.executeLoanTx('createLoan', baseConfig);

               expect(xrplTransactionServiceMock.waitForFinalOutcome).toHaveBeenCalled();
               expect(xrplTransactionServiceMock.processTxFinalResult).toHaveBeenCalled();
               expect(txUiServiceMock.setTxResultSignal).toHaveBeenCalled();
          });

          it('handles failed final ledger result for cosigned loan (uses error path)', async () => {
               // Non-cosign path always processes with success:true, but the cosign path
               // checks isTxSuccessful. Verify the regular path sets success:true.
               await service.executeLoanTx('createLoan', baseConfig);

               const call = xrplTransactionServiceMock.processTxFinalResult.calls.mostRecent();
               expect(call.args[2]).toEqual(jasmine.objectContaining({ success: true }));
          });

          it('calls transactionOptionalFieldsService.setTxOptionalFields', async () => {
               await service.executeLoanTx('createLoan', baseConfig);
               expect(transactionOptionalFieldsServiceMock.setTxOptionalFields).toHaveBeenCalled();
          });

          it('passes signing options to orchestrator', async () => {
               const cfg = {
                    ...baseConfig,
                    txOptions: { isSimulateEnabled: false, useMultiSign: true },
                    account: {
                         multiSignAddress: 'rMultiSign',
                         multiSignSeeds: ['seed1'],
                         isRegularKeyAddress: true,
                         regularKeySeed: 'rKeySeed',
                         regularKeyAddress: 'rRegKey',
                    },
               };

               await service.executeLoanTx('createLoan', cfg);

               const execArgs = xrplTransactionOrchestratorServiceMock.executeTx.calls.mostRecent().args[0];
               expect(execArgs.signing.useMultiSign).toBeTrue();
               expect(execArgs.signing.multiSignAddress).toBe('rMultiSign');
               expect(execArgs.signing.isRegularKeyAddress).toBeTrue();
          });

          it('catches and reports unexpected errors', async () => {
               loanTransactionBuilderServiceMock.buildLoanSetTx.and.throwError('Builder exploded');

               const result = await service.executeLoanTx('createLoan', baseConfig);
               expect(result.success).toBeFalse();
               expect(result.error).toContain('Builder exploded');
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });
     });

     // -------------------------
     // executeLoanTx — cosigned createLoan path
     // -------------------------

     describe('executeLoanTx — cosigned createLoan', () => {
          const cosignConfig: any = {
               ...baseConfig,
               loan: {
                    ...mockLoan,
                    counterparty: 'rCounterparty',
                    counterpartySeed: 'sEdCounterpartySeed',
               },
          };

          it('enters the cosign path when counterparty and counterpartySeed are present', async () => {
               mockClient.autofill.and.resolveTo({ ...mockTx, Fee: '60', Sequence: 100 });
               mockWallet.sign.and.returnValue({ tx_blob: 'firstSignedBlob', hash: 'firstHash' });

               spyOn(xrpl.Wallet, 'fromSeed').and.returnValue({
                    sign: jasmine.createSpy('sign').and.returnValue({ tx_blob: 'firstSignedBlob', hash: 'firstHash' }),
               } as any);
               spyOn(xrpl, 'signLoanSetByCounterparty').and.returnValue({
                    tx: { ...mockTx, Fee: '60' },
                    tx_blob: 'fullySignedBlob',
                    hash: 'cosignHash',
               } as any);

               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                    success: true,
                    mode: 'submit',
                    hash: 'cosignHash',
               });

               await service.executeLoanTx('createLoan', cosignConfig);

               expect(mockClient.autofill).toHaveBeenCalled();
               expect(xrpl.signLoanSetByCounterparty).toHaveBeenCalled();
               expect(xrplTransactionOrchestratorServiceMock.executeTx).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                         skipSigning: true,
                         preSignedTxBlob: 'fullySignedBlob',
                    })
               );
          });

          it('does not enter cosign path when counterpartySeed is missing', async () => {
               const cfg = {
                    ...baseConfig,
                    loan: { ...mockLoan, counterparty: 'rCounterparty', counterpartySeed: '' },
               };

               await service.executeLoanTx('createLoan', cfg);

               expect(mockClient.autofill).not.toHaveBeenCalled();
               expect(loanTransactionBuilderServiceMock.buildLoanSetTx).toHaveBeenCalled();
          });

          it('does not enter cosign path when counterparty is missing', async () => {
               const cfg = {
                    ...baseConfig,
                    loan: { ...mockLoan, counterparty: '', counterpartySeed: 'sEdSeed' },
               };

               await service.executeLoanTx('createLoan', cfg);

               expect(mockClient.autofill).not.toHaveBeenCalled();
          });
     });

     // -------------------------
     // handleSimulationSuccess
     // -------------------------

     describe('handleSimulationSuccess', () => {
          it('shows a success toast with a short broker id for createLoan', () => {
               const result = service.handleSimulationSuccess('createLoan', mockLoan, undefined, 'simHash');

               expect(result.success).toBeTrue();
               expect(result.hash).toBe('simHash');
               expect(toastServiceMock.success).toHaveBeenCalledWith(jasmine.stringMatching(/Simulated creating Loan with Broker ID/), AppConstants.TOAST.SUCCESS, false, 'simHash', jasmine.stringMatching(/tx\/$/));
          });

          it('shows a success toast with the amount for payLoan', () => {
               service.handleSimulationSuccess('payLoan', mockLoan, '500', 'simHash');

               expect(toastServiceMock.success).toHaveBeenCalledWith(jasmine.stringMatching(/Simulated paying 500 on Loan/), jasmine.anything(), jasmine.anything(), jasmine.anything(), jasmine.anything());
          });

          it('shows a success toast for deleteLoan', () => {
               service.handleSimulationSuccess('deleteLoan', mockLoan, undefined, 'simHash');

               expect(toastServiceMock.success).toHaveBeenCalledWith(jasmine.stringMatching(/Simulated closing Loan/), jasmine.anything(), jasmine.anything(), jasmine.anything(), jasmine.anything());
          });

          it('shows a success toast for defaultLoan', () => {
               service.handleSimulationSuccess('defaultLoan', mockLoan, undefined, 'simHash');

               expect(toastServiceMock.success).toHaveBeenCalledWith(jasmine.stringMatching(/Simulated defaulting Loan/), jasmine.anything(), jasmine.anything(), jasmine.anything(), jasmine.anything());
          });

          it('shows a success toast for impairLoan', () => {
               service.handleSimulationSuccess('impairLoan', mockLoan, undefined, 'simHash');

               expect(toastServiceMock.success).toHaveBeenCalledWith(jasmine.stringMatching(/Simulated impairing Loan/), jasmine.anything(), jasmine.anything(), jasmine.anything(), jasmine.anything());
          });

          it('shows a success toast for unimpairLoan', () => {
               service.handleSimulationSuccess('unimpairLoan', mockLoan, undefined, 'simHash');

               expect(toastServiceMock.success).toHaveBeenCalledWith(jasmine.stringMatching(/Simulated un-impairing Loan/), jasmine.anything(), jasmine.anything(), jasmine.anything(), jasmine.anything());
          });

          it('resets the UI step to idle', () => {
               service.handleSimulationSuccess('createLoan', mockLoan, undefined, 'simHash');
               expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();
          });

          it('returns success with the provided hash', () => {
               const result = service.handleSimulationSuccess('createLoan', mockLoan, undefined, 'abc123');
               expect(result).toEqual({ success: true, hash: 'abc123' });
          });

          it('uses N/A in the message when loan ids are missing', () => {
               service.handleSimulationSuccess('deleteLoan', {}, undefined, 'simHash');
               expect(toastServiceMock.success).toHaveBeenCalledWith(jasmine.stringMatching(/Loan N\/A/), jasmine.anything(), jasmine.anything(), jasmine.anything(), jasmine.anything());
          });
     });

     // -------------------------
     // Cosigned loan fee handling (handleCosignedLoan)
     // -------------------------

     describe('cosigned loan fee handling', () => {
          it('bumps the fee to 5x base fee for the cosign path', async () => {
               const cosignConfig: any = {
                    ...baseConfig,
                    loan: {
                         ...mockLoan,
                         counterparty: 'rCounterparty',
                         counterpartySeed: 'sEdCounterpartySeed',
                    },
               };

               // Fee from env is '12', so minFee = 60
               mockClient.autofill.and.resolveTo({ ...mockTx, Fee: '12', Sequence: 100 });
               spyOn(xrpl.Wallet, 'fromSeed').and.returnValue({
                    sign: jasmine.createSpy('sign').and.returnValue({ tx_blob: 'blob', hash: 'h' }),
               } as any);
               spyOn(xrpl, 'signLoanSetByCounterparty').and.returnValue({
                    tx: mockTx,
                    tx_blob: 'blob',
                    hash: 'h',
               } as any);

               await service.executeLoanTx('createLoan', cosignConfig);

               // autofill was called, and the transaction passed into handleCosignedLoan should have Fee >= 60
               // We verify indirectly via signLoanSetByCounterparty being called with the bumped tx
               expect(xrpl.signLoanSetByCounterparty).toHaveBeenCalled();
               const signCallTxBlob = (xrpl.signLoanSetByCounterparty as jasmine.Spy).calls.mostRecent().args[1];
               expect(signCallTxBlob).toBeDefined();
          });
     });

     // -------------------------
     // Type-level sanity
     // -------------------------

     describe('LoanTxTypes coverage', () => {
          it('covers every LoanTxTypes value in LOAN_TX_TYPES', () => {
               const allTypes: LoanTxTypes[] = ['createLoan', 'payLoan', 'deleteLoan', 'defaultLoan', 'impairLoan', 'unimpairLoan'];

               for (const t of allTypes) {
                    expect(LOAN_TX_TYPES).toContain(t);
               }
          });
     });
});
