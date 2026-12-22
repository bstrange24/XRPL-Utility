import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import * as xrpl from 'xrpl';

import { LoanBrokerTransactionOrchestratorService } from './loan-broker-transaction-orchestrator.service';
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
import { LoanBrokerTransactionBuilderService } from '../loan-broker-transaction-builder/loan-broker-transaction-builder.service';
import { LoanTransactionBuilderService } from '../../loan/loan-transaction-builder/loan-transaction-builder.service';

// Mock Buffer globally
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

describe('LoanBrokerTransactionOrchestratorService', () => {
     let service: LoanBrokerTransactionOrchestratorService;

     let txEnvironmentServiceMock: any;
     let txUiServiceMock: any;
     let xrplTransactionServiceMock: any;
     let xrplTransactionOrchestratorServiceMock: any;
     let utilsServiceMock: any;
     let toastServiceMock: any;
     let xrplTxOptionsStoreMock: any;
     let transactionOptionalFieldsServiceMock: any;
     let sufficentAccountBalanceServiceMock: any;
     let loanBrokerTransactionBuilderServiceMock: any;
     let loanTransactionBuilderServiceMock: any;

     const mockWallet: any = {
          address: 'rTestWallet',
          classicAddress: 'rTestWallet',
          seed: 'sEdTestSeed',
     };

     const mockClient: any = {
          request: jasmine.createSpy('request'),
          autofill: jasmine.createSpy('autofill'),
     };

     const mockEnv: any = {
          client: mockClient,
          wallet: mockWallet,
          accountInfo: { result: { account_data: { Sequence: 100 } } },
          fee: '12',
          ledgerInfo: { lastIndex: 5000 },
     };

     const mockTx: any = {
          TransactionType: 'LoanBrokerSet',
          Account: 'rTestWallet',
          Sequence: 100,
          Fee: '12',
     };

     const mockBroker: any = {
          vaultId: 'vault-1234567890abcdef1234567890',
          selectedBrokerId: 'broker-1234567890abcdef1234567890',
          loanBrokerId: 'broker-1234567890abcdef1234567890',
          debtMaximum: '1000',
          destination: 'rDestination',
          destinationTag: 42,
     };

     const mockLoan: any = {
          selectedLoanId: 'loan-1234567890abcdef1234567890',
     };

     const baseConfig: any = {
          broker: mockBroker,
          loan: mockLoan,
          account: {},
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

          utilsServiceMock = {};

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

          loanBrokerTransactionBuilderServiceMock = {
               buildLoanBrokerSetTx: jasmine.createSpy('buildLoanBrokerSetTx').and.returnValue(mockTx),
               buildLoanBrokerDeleteTx: jasmine.createSpy('buildLoanBrokerDeleteTx').and.returnValue(mockTx),
               buildLoanBrokerCoverDepositTx: jasmine.createSpy('buildLoanBrokerCoverDepositTx').and.returnValue(mockTx),
               buildLoanBrokerCoverWithdrawTx: jasmine.createSpy('buildLoanBrokerCoverWithdrawTx').and.returnValue(mockTx),
               buildLoanBrokerCoverClawbackTx: jasmine.createSpy('buildLoanBrokerCoverClawbackTx').and.returnValue(mockTx),
          };

          loanTransactionBuilderServiceMock = {
               buildLoanManageTx: jasmine.createSpy('buildLoanManageTx').and.returnValue(mockTx),
          };

          TestBed.configureTestingModule({
               providers: [
                    LoanBrokerTransactionOrchestratorService,
                    { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    { provide: TransactionUiService, useValue: txUiServiceMock },
                    { provide: XrplTransactionService, useValue: xrplTransactionServiceMock },
                    { provide: XrplTransactionOrchestratorService, useValue: xrplTransactionOrchestratorServiceMock },
                    { provide: UtilsService, useValue: utilsServiceMock },
                    { provide: ToastService, useValue: toastServiceMock },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStoreMock },
                    { provide: TransactionOptionalFieldsService, useValue: transactionOptionalFieldsServiceMock },
                    { provide: SufficentAccountBalanceService, useValue: sufficentAccountBalanceServiceMock },
                    { provide: LoanBrokerTransactionBuilderService, useValue: loanBrokerTransactionBuilderServiceMock },
                    { provide: LoanTransactionBuilderService, useValue: loanTransactionBuilderServiceMock },
               ],
          });

          service = TestBed.inject(LoanBrokerTransactionOrchestratorService);
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     // -------------------------
     // executeLoanBrokerTx — builder dispatch per tx type
     // -------------------------

     describe('executeLoanBrokerTx — builder dispatch', () => {
          it('builds createBroker via buildLoanBrokerSetTx(..., false)', async () => {
               await service.executeLoanBrokerTx('createBroker', baseConfig);

               expect(loanBrokerTransactionBuilderServiceMock.buildLoanBrokerSetTx).toHaveBeenCalledWith(mockClient, mockWallet, mockEnv, mockBroker, false);
          });

          it('builds modifyBroker via buildLoanBrokerSetTx(..., true)', async () => {
               await service.executeLoanBrokerTx('modifyBroker', baseConfig);

               expect(loanBrokerTransactionBuilderServiceMock.buildLoanBrokerSetTx).toHaveBeenCalledWith(mockClient, mockWallet, mockEnv, mockBroker, true);
          });

          it('builds deleteBroker via buildLoanBrokerDeleteTx', async () => {
               await service.executeLoanBrokerTx('deleteBroker', baseConfig);

               expect(loanBrokerTransactionBuilderServiceMock.buildLoanBrokerDeleteTx).toHaveBeenCalledWith(mockWallet, mockEnv, mockBroker);
          });

          it('builds coverDeposit via buildLoanBrokerCoverDepositTx', async () => {
               await service.executeLoanBrokerTx('coverDeposit', baseConfig);

               expect(loanBrokerTransactionBuilderServiceMock.buildLoanBrokerCoverDepositTx).toHaveBeenCalledWith(mockWallet, mockClient, mockEnv, mockBroker);
          });

          it('builds coverWithdraw via buildLoanBrokerCoverWithdrawTx with destination and tag', async () => {
               await service.executeLoanBrokerTx('coverWithdraw', baseConfig);

               expect(loanBrokerTransactionBuilderServiceMock.buildLoanBrokerCoverWithdrawTx).toHaveBeenCalledWith(mockWallet, mockClient, mockEnv, mockBroker, 'rDestination', 42);
          });

          it('builds coverClawback via buildLoanBrokerCoverClawbackTx', async () => {
               await service.executeLoanBrokerTx('coverClawback', baseConfig);

               expect(loanBrokerTransactionBuilderServiceMock.buildLoanBrokerCoverClawbackTx).toHaveBeenCalledWith(mockWallet, mockClient, mockEnv, mockBroker);
          });

          it('builds impairLoan via buildLoanManageTx with tfLoanImpair', async () => {
               await service.executeLoanBrokerTx('impairLoan', baseConfig);

               expect(loanTransactionBuilderServiceMock.buildLoanManageTx).toHaveBeenCalledWith(mockWallet, mockEnv, jasmine.objectContaining({ tfLoanImpair: true }));
          });

          it('builds unimpairLoan via buildLoanManageTx with tfLoanUnimpair', async () => {
               await service.executeLoanBrokerTx('unimpairLoan', baseConfig);

               expect(loanTransactionBuilderServiceMock.buildLoanManageTx).toHaveBeenCalledWith(mockWallet, mockEnv, jasmine.objectContaining({ tfLoanUnimpair: true }));
          });

          it('builds defaultLoan via buildLoanManageTx with tfLoanDefault', async () => {
               await service.executeLoanBrokerTx('defaultLoan', baseConfig);

               expect(loanTransactionBuilderServiceMock.buildLoanManageTx).toHaveBeenCalledWith(mockWallet, mockEnv, jasmine.objectContaining({ tfLoanDefault: true }));
          });
     });

     // -------------------------
     // submit vs simulate flow
     // -------------------------

     describe('executeLoanBrokerTx — submit / simulate flow', () => {
          it('uses submit mode when txOptions.isSimulateEnabled is false', async () => {
               await service.executeLoanBrokerTx('createBroker', baseConfig);

               const execArgs = xrplTransactionOrchestratorServiceMock.executeTx.calls.mostRecent().args[0];
               expect(execArgs.mode).toBe('submit');
          });

          it('uses simulate mode when txOptions.isSimulateEnabled is true', async () => {
               const cfg = { ...baseConfig, txOptions: { isSimulateEnabled: true } };
               await service.executeLoanBrokerTx('deleteBroker', cfg);

               const execArgs = xrplTransactionOrchestratorServiceMock.executeTx.calls.mostRecent().args[0];
               expect(execArgs.mode).toBe('simulate');
          });

          it('returns success early in simulate mode without calling waitForFinalOutcome', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                    success: true,
                    mode: 'simulate',
                    hash: 'SIMHASH',
               });
               const cfg = { ...baseConfig, txOptions: { isSimulateEnabled: true } };

               const result = await service.executeLoanBrokerTx('createBroker', cfg);

               expect(result.success).toBeTrue();
               expect(result.hash).toBe('SIMHASH');
               expect(xrplTransactionServiceMock.waitForFinalOutcome).not.toHaveBeenCalled();
               expect(toastServiceMock.success).toHaveBeenCalled();
          });

          it('calls waitForFinalOutcome and processTxFinalResult in submit mode', async () => {
               await service.executeLoanBrokerTx('createBroker', baseConfig);

               expect(xrplTransactionServiceMock.waitForFinalOutcome).toHaveBeenCalled();
               expect(xrplTransactionServiceMock.processTxFinalResult).toHaveBeenCalled();
               expect(txUiServiceMock.setTxResultSignal).toHaveBeenCalled();
          });

          it('resets UI state at start and in finally (resetCurrentStepToIdle called twice)', async () => {
               await service.executeLoanBrokerTx('createBroker', baseConfig);

               expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalledTimes(2);
               expect(txUiServiceMock.clearAllOptionsAndMessages).toHaveBeenCalled();
          });

          it('uses preFetchedEnv and skips prepareTxEnvironment', async () => {
               const cfg = { ...baseConfig, preFetchedEnv: { ...mockEnv } };
               await service.executeLoanBrokerTx('createBroker', cfg);

               expect(txEnvironmentServiceMock.prepareTxEnvironment).not.toHaveBeenCalled();
          });

          it('calls transactionOptionalFieldsService.setTxOptionalFields', async () => {
               await service.executeLoanBrokerTx('createBroker', baseConfig);
               expect(transactionOptionalFieldsServiceMock.setTxOptionalFields).toHaveBeenCalled();
          });

          it('passes multi-sign / regular-key signing options to orchestrator', async () => {
               const cfg = {
                    ...baseConfig,
                    txOptions: { isSimulateEnabled: false, useMultiSign: true, isRegularKeyAddress: true },
                    account: {
                         multiSignAddress: 'rMultiSign',
                         multiSignSeeds: ['seed1'],
                         regularKeySeed: 'rKeySeed',
                         regularKeyAddress: 'rRegKey',
                    },
               };

               await service.executeLoanBrokerTx('createBroker', cfg);

               const execArgs = xrplTransactionOrchestratorServiceMock.executeTx.calls.mostRecent().args[0];
               expect(execArgs.signing.useMultiSign).toBeTrue();
               expect(execArgs.signing.multiSignAddress).toBe('rMultiSign');
               expect(execArgs.signing.isRegularKeyAddress).toBeTrue();
          });

          it('returns failure when orchestrator executeTx fails', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                    success: false,
                    mode: 'submit',
                    error: 'Tx failed',
               });

               const result = await service.executeLoanBrokerTx('createBroker', baseConfig);
               expect(result.success).toBeFalse();
               expect(result.error).toBe('Tx failed');
          });

          it('throws and reports error when required network data is missing', async () => {
               txEnvironmentServiceMock.prepareTxEnvironment.and.resolveTo({ ...mockEnv, accountInfo: null });

               const result = await service.executeLoanBrokerTx('createBroker', baseConfig);
               expect(result.success).toBeFalse();
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });

          it('catches unexpected builder errors', async () => {
               loanBrokerTransactionBuilderServiceMock.buildLoanBrokerSetTx.and.throwError('Builder exploded');

               const result = await service.executeLoanBrokerTx('createBroker', baseConfig);
               expect(result.success).toBeFalse();
               expect(result.error).toContain('Builder exploded');
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });
     });

     // -------------------------
     // balance check branching
     // -------------------------

     describe('balance check branching', () => {
          it('checks XRP balance with amount for coverDeposit when Amount is XRP string', async () => {
               loanBrokerTransactionBuilderServiceMock.buildLoanBrokerCoverDepositTx.and.returnValue({
                    ...mockTx,
                    Amount: '1000000',
               } as any);

               await service.executeLoanBrokerTx('coverDeposit', baseConfig);

               expect(sufficentAccountBalanceServiceMock.checkXrpBalance).toHaveBeenCalledWith(mockEnv, jasmine.objectContaining({ Amount: '1000000' }), '1000');
          });

          it('checks XRP balance with amount for coverWithdraw when Amount is XRP string', async () => {
               loanBrokerTransactionBuilderServiceMock.buildLoanBrokerCoverWithdrawTx.and.returnValue({
                    ...mockTx,
                    Amount: '1000000',
               } as any);

               await service.executeLoanBrokerTx('coverWithdraw', baseConfig);

               expect(sufficentAccountBalanceServiceMock.checkXrpBalance).toHaveBeenCalledWith(mockEnv, jasmine.objectContaining({ Amount: '1000000' }), '1000');
          });

          it('skips XRP balance check for coverDeposit when Amount is an IOU object', async () => {
               loanBrokerTransactionBuilderServiceMock.buildLoanBrokerCoverDepositTx.and.returnValue({
                    ...mockTx,
                    Amount: { currency: 'USD', issuer: 'rIssuer', value: '100' },
               } as any);

               await service.executeLoanBrokerTx('coverDeposit', baseConfig);

               // checkXrpBalance is not called for coverDeposit when Amount is IOU
               expect(sufficentAccountBalanceServiceMock.checkXrpBalance).not.toHaveBeenCalled();
          });

          it('skips XRP balance check for coverWithdraw when Amount is an MPT object', async () => {
               loanBrokerTransactionBuilderServiceMock.buildLoanBrokerCoverWithdrawTx.and.returnValue({
                    ...mockTx,
                    Amount: { mpt_issuance_id: 'mpt-1', value: '100' },
               } as any);

               await service.executeLoanBrokerTx('coverWithdraw', baseConfig);

               expect(sufficentAccountBalanceServiceMock.checkXrpBalance).not.toHaveBeenCalled();
          });

          it('checks XRP balance with "0" for non-cover transactions', async () => {
               await service.executeLoanBrokerTx('createBroker', baseConfig);

               expect(sufficentAccountBalanceServiceMock.checkXrpBalance).toHaveBeenCalledWith(mockEnv, mockTx, '0');
          });

          it('returns failure when balance check fails', async () => {
               sufficentAccountBalanceServiceMock.checkXrpBalance.and.resolveTo({
                    success: false,
                    error: 'Insufficient XRP balance',
               });

               const result = await service.executeLoanBrokerTx('createBroker', baseConfig);
               expect(result.success).toBeFalse();
               expect(result.error).toBe('Insufficient XRP balance');
          });
     });

     // -------------------------
     // handleSimulationSuccess
     // -------------------------

     describe('handleSimulationSuccess', () => {
          it('includes the selected loan ID in loan-management simulation feedback (impairLoan)', () => {
               const successSpy = spyOn(service.toastService, 'success');

               service.handleSimulationSuccess('impairLoan', {}, undefined, { selectedLoanId: 'loan-123' });

               expect(successSpy.calls.mostRecent().args[0]).toContain('loan-123');
          });

          it('includes the selected loan ID for unimpairLoan', () => {
               service.handleSimulationSuccess('unimpairLoan', {}, undefined, { selectedLoanId: 'loan-456' });

               expect(toastServiceMock.success.calls.mostRecent().args[0]).toContain('loan-456');
          });

          it('includes the selected loan ID for defaultLoan', () => {
               service.handleSimulationSuccess('defaultLoan', {}, undefined, { selectedLoanId: 'loan-789' });

               expect(toastServiceMock.success.calls.mostRecent().args[0]).toContain('loan-789');
          });

          it('shows "N/A" for loan-management types when loan is missing', () => {
               service.handleSimulationSuccess('impairLoan', {}, undefined, undefined);

               expect(toastServiceMock.success.calls.mostRecent().args[0]).toContain('N/A');
          });

          it('includes the vault ID in createBroker feedback', () => {
               service.handleSimulationSuccess('createBroker', mockBroker, 'simHash');

               expect(toastServiceMock.success.calls.mostRecent().args[0]).toContain(mockBroker.vaultId);
          });

          it('includes the broker ID in modifyBroker feedback', () => {
               service.handleSimulationSuccess('modifyBroker', mockBroker, 'simHash');

               expect(toastServiceMock.success.calls.mostRecent().args[0]).toContain(mockBroker.selectedBrokerId);
          });

          it('includes the broker ID in deleteBroker feedback', () => {
               service.handleSimulationSuccess('deleteBroker', mockBroker, 'simHash');

               expect(toastServiceMock.success.calls.mostRecent().args[0]).toContain(mockBroker.selectedBrokerId);
          });

          it('includes the amount in coverDeposit feedback', () => {
               service.handleSimulationSuccess('coverDeposit', mockBroker, 'simHash');

               expect(toastServiceMock.success.calls.mostRecent().args[0]).toContain('1000');
          });

          it('includes the amount in coverWithdraw feedback', () => {
               service.handleSimulationSuccess('coverWithdraw', mockBroker, 'simHash');

               expect(toastServiceMock.success.calls.mostRecent().args[0]).toContain('1000');
          });

          it('includes the amount (or "maximum") in coverClawback feedback', () => {
               service.handleSimulationSuccess('coverClawback', mockBroker, 'simHash');

               expect(toastServiceMock.success.calls.mostRecent().args[0]).toContain('1000');
          });

          it('uses "maximum" when debtMaximum is empty for coverClawback', () => {
               service.handleSimulationSuccess('coverClawback', {}, 'simHash');

               expect(toastServiceMock.success.calls.mostRecent().args[0]).toContain('maximum');
          });

          it('resets the UI step to idle', () => {
               service.handleSimulationSuccess('createBroker', mockBroker, 'simHash');
               expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();
          });

          it('returns success with the provided hash', () => {
               const result = service.handleSimulationSuccess('createBroker', mockBroker, 'abc123');
               expect(result).toEqual({ success: true, hash: 'abc123' });
          });

          it('passes the explorer URL with tx/ suffix to the success toast', () => {
               service.handleSimulationSuccess('createBroker', mockBroker, 'abc123');

               expect(toastServiceMock.success).toHaveBeenCalledWith(jasmine.any(String), AppConstants.TOAST.SUCCESS, false, 'abc123', 'https://testnet.xrpl.org/tx/');
          });
     });

     // -------------------------
     // short ID truncation in successMessage (verified via executeLoanBrokerTx)
     // -------------------------

     describe('successMessage short-id truncation', () => {
          it('truncates long broker IDs in the createBroker success message', async () => {
               const longVaultId = 'vault-1234567890abcdef1234567890abcdef';
               const cfg = { ...baseConfig, broker: { ...mockBroker, vaultId: longVaultId } };

               await service.executeLoanBrokerTx('createBroker', cfg);

               const finalMsgArgs = xrplTransactionServiceMock.processTxFinalResult.calls.mostRecent().args;
               expect(finalMsgArgs[1]).toContain('vault-12...');
               expect(finalMsgArgs[1]).not.toContain(longVaultId);
          });

          it('does not truncate short broker IDs in the createBroker success message', async () => {
               const cfg = { ...baseConfig, broker: { ...mockBroker, vaultId: 'short-id' } };

               await service.executeLoanBrokerTx('createBroker', cfg);

               const finalMsgArgs = xrplTransactionServiceMock.processTxFinalResult.calls.mostRecent().args;
               expect(finalMsgArgs[1]).toContain('short-id');
          });
     });
});
