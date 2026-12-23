import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AccountDeleteOrchestratorService } from './account-delete-orchestrator.service';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { ValidationService } from '../../utils/validation/transaction-validation-rule.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { TransactionOptionalFieldsService } from '../../transaction-optional-fields/transaction-optional-fields.service';
import { ToastService } from '../../utils/toast/toast.service';
import { AccountDeleteTransactionBuilderService } from '../account-delete-transaction-builder/account-delete-transaction-builder.service';
import { AccountDeleteUtilService } from '../account-delete-util/account-delete-util.service';
import { AccountDeleteStoreService } from '../account-delete-store/account-delete-store.service';
import { XrplTxOptionsStore } from '../../../components/shared/stores/xrpl-tx-options.store';

beforeAll(() => {
     const mockPerformance = {
          mark: jasmine.createSpy('mark'),
          measure: jasmine.createSpy('measure'),
          clearMarks: jasmine.createSpy('clearMarks'),
          clearMeasures: jasmine.createSpy('clearMeasures'),
          getEntriesByName: jasmine.createSpy('getEntriesByName').and.returnValue([{ duration: 123.45 } as PerformanceEntry]),
     };
     Object.defineProperty(window, 'performance', {
          value: mockPerformance,
          configurable: true,
          writable: true,
     });
});

describe('AccountDeleteOrchestratorService', () => {
     let service: AccountDeleteOrchestratorService;

     let txEnvironmentServiceMock: any;
     let validatorMock: any;
     let txUiServiceMock: any;
     let xrplTransactionServiceMock: any;
     let xrplTransactionOrchestratorServiceMock: any;
     let transactionOptionalFieldsServiceMock: any;
     let toastServiceMock: any;
     let accountDeleteTransactionBuilderServiceMock: any;
     let accountDeleteUtilServiceMock: any;
     let accountDeleteStoreServiceMock: any;
     let xrplTxOptionsStoreMock: any;

     const mockWallet = { address: 'rTestWallet', classicAddress: 'rTestWallet', seed: 'seed123' };
     const mockClient = { disconnect: jasmine.createSpy('disconnect') };
     const mockEnv = {
          client: mockClient,
          wallet: mockWallet,
          accountInfo: { result: { account_data: { Sequence: 100 } } },
          fee: '12',
          ledgerInfo: { lastIndex: 5000 },
     };
     const mockTxHash = 'txHash123';
     const mockTx = { TransactionType: 'AccountDelete', Sequence: 100, LastLedgerSequence: 5010 };

     beforeEach(() => {
          txEnvironmentServiceMock = {
               prepareTxEnvironment: jasmine.createSpy('prepareTxEnvironment').and.resolveTo(mockEnv),
          };

          validatorMock = {
               validate: jasmine.createSpy('validate').and.resolveTo([]),
          };

          txUiServiceMock = {
               resetCurrentStepToIdle: jasmine.createSpy('resetCurrentStepToIdle'),
               clearAllOptionsAndMessages: jasmine.createSpy('clearAllOptionsAndMessages'),
               setTxResultSignal: jasmine.createSpy('setTxResultSignal'),
               explorerUrl: signal('https://testnet.xrpl.org/'),
               addTxResultSignal: jasmine.createSpy('addTxResultSignal'),
          };

          xrplTransactionServiceMock = {
               waitForFinalOutcome: jasmine.createSpy('waitForFinalOutcome').and.resolveTo({ success: true }),
               processTxFinalResult: jasmine.createSpy('processTxFinalResult'),
               processTxError: jasmine.createSpy('processTxError'),
          };

          xrplTransactionOrchestratorServiceMock = {
               executeTx: jasmine.createSpy('executeTx').and.resolveTo({ success: true, hash: mockTxHash, mode: 'submit' }),
          };

          transactionOptionalFieldsServiceMock = {
               setTxOptionalFields: jasmine.createSpy('setTxOptionalFields').and.resolveTo(),
          };

          toastServiceMock = {
               success: jasmine.createSpy('success'),
               error: jasmine.createSpy('error'),
               info: jasmine.createSpy('info'),
          };

          accountDeleteTransactionBuilderServiceMock = {
               buildAccountDeleteTx: jasmine.createSpy('buildAccountDeleteTx').and.returnValue(mockTx),
          };

          accountDeleteUtilServiceMock = {};
          accountDeleteStoreServiceMock = {};
          xrplTxOptionsStoreMock = {};

          TestBed.configureTestingModule({
               providers: [
                    AccountDeleteOrchestratorService,
                    { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    { provide: ValidationService, useValue: validatorMock },
                    { provide: TransactionUiService, useValue: txUiServiceMock },
                    { provide: XrplTransactionService, useValue: xrplTransactionServiceMock },
                    { provide: XrplTransactionOrchestratorService, useValue: xrplTransactionOrchestratorServiceMock },
                    { provide: TransactionOptionalFieldsService, useValue: transactionOptionalFieldsServiceMock },
                    { provide: ToastService, useValue: toastServiceMock },
                    { provide: AccountDeleteTransactionBuilderService, useValue: accountDeleteTransactionBuilderServiceMock },
                    { provide: AccountDeleteUtilService, useValue: accountDeleteUtilServiceMock },
                    { provide: AccountDeleteStoreService, useValue: accountDeleteStoreServiceMock },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStoreMock },
               ],
          });

          service = TestBed.inject(AccountDeleteOrchestratorService);
     });

     afterEach(() => {
          txEnvironmentServiceMock.prepareTxEnvironment.calls.reset();
          validatorMock.validate.calls.reset();
          xrplTransactionOrchestratorServiceMock.executeTx.calls.reset();
          xrplTransactionServiceMock.processTxError.calls.reset();
          xrplTransactionServiceMock.processTxFinalResult.calls.reset();
     });

     it('should create', () => {
          expect(service).toBeTruthy();
     });

     describe('executeDeleteAccountTx', () => {
          const baseConfig = {
               accountDelete: { destination: 'rDestination' },
               account: { regularKeyAddress: '', regularKeySeed: '', multiSignAddress: '', multiSignSeeds: '' },
               txOptions: { isSimulateEnabled: false, isRegularKeyAddress: false, useMultiSign: false },
               preFetchedEnv: mockEnv,
               wallet: mockWallet,
          };

          it('should succeed and use classicAddress in success message', async () => {
               const result = await service.executeDeleteAccountTx('deleteAccount', baseConfig as any);
               expect(result.success).toBeTrue();
               expect(result.hash).toBe(mockTxHash);
               expect(xrplTransactionServiceMock.processTxFinalResult).toHaveBeenCalled();
               const message = xrplTransactionServiceMock.processTxFinalResult.calls.mostRecent().args[1];
               expect(message).toContain('rTestWallet');
          });

          it('should fall back to "selected wallet" when classicAddress is missing', async () => {
               const envWithoutWallet = { ...mockEnv, wallet: null };
               const config = { ...baseConfig, preFetchedEnv: envWithoutWallet };
               const result = await service.executeDeleteAccountTx('deleteAccount', config as any);
               expect(result.success).toBeTrue();
               const message = xrplTransactionServiceMock.processTxFinalResult.calls.mostRecent().args[1];
               expect(message).toContain('selected wallet');
          });

          it('should fetch environment when preFetchedEnv is not provided', async () => {
               const config = { ...baseConfig, preFetchedEnv: undefined };
               await service.executeDeleteAccountTx('deleteAccount', config as any);
               expect(txEnvironmentServiceMock.prepareTxEnvironment).toHaveBeenCalled();
          });

          it('should return validation error', async () => {
               validatorMock.validate.and.resolveTo(['Error 1', 'Error 2']);
               const result = await service.executeDeleteAccountTx('deleteAccount', baseConfig as any);
               expect(result.success).toBeFalse();
               expect(result.validationError).toBeTrue();
               expect(result.error).toContain('Error 1');
          });

          it('should handle executeTx failure', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({ success: false, error: 'Tx failed' });
               const result = await service.executeDeleteAccountTx('deleteAccount', baseConfig as any);
               expect(result.success).toBeFalse();
               expect(result.error).toBe('Tx failed');
          });

          it('should handle simulation mode', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({ success: true, mode: 'simulate', hash: mockTxHash });
               const config = { ...baseConfig, txOptions: { isSimulateEnabled: true } };
               const result = await service.executeDeleteAccountTx('deleteAccount', config as any);
               expect(result.success).toBeTrue();
               expect(toastServiceMock.success).not.toHaveBeenCalled();
          });

          it('should handle missing required network data', async () => {
               const badEnv = { client: mockClient };
               const config = { ...baseConfig, preFetchedEnv: badEnv };
               const result = await service.executeDeleteAccountTx('deleteAccount', config as any);
               expect(result.success).toBeFalse();
               expect(result.error).toBe('Required network data missing');
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });

          it('should handle waitForFinalOutcome rejection', async () => {
               xrplTransactionServiceMock.waitForFinalOutcome.and.rejectWith(new Error('Final outcome failed'));
               const result = await service.executeDeleteAccountTx('deleteAccount', baseConfig as any);
               expect(result.success).toBeFalse();
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });

          it('should handle generic thrown error with message', async () => {
               txEnvironmentServiceMock.prepareTxEnvironment.and.rejectWith(new Error('Network error'));
               const config = { ...baseConfig, preFetchedEnv: undefined };
               const result = await service.executeDeleteAccountTx('deleteAccount', config as any);
               expect(result.success).toBeFalse();
               expect(result.error).toBe('Network error');
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });

          it('should use fallback error text when thrown value has no message', async () => {
               txEnvironmentServiceMock.prepareTxEnvironment.and.rejectWith({});
               const config = { ...baseConfig, preFetchedEnv: undefined };
               const result = await service.executeDeleteAccountTx('deleteAccount', config as any);
               expect(result.success).toBeFalse();
               expect(result.error).toBe('Unexpected error');
          });

          it('should pass signing options correctly when multi-sign / regular key flags are set', async () => {
               const config = {
                    ...baseConfig,
                    account: {
                         multiSignAddress: 'rMulti',
                         multiSignSeeds: 'seeds',
                         regularKeyAddress: 'rReg',
                         regularKeySeed: 'regSeed',
                    },
                    txOptions: { useMultiSign: true, isRegularKeyAddress: true },
               };
               await service.executeDeleteAccountTx('deleteAccount', config as any);
               const executeArgs = xrplTransactionOrchestratorServiceMock.executeTx.calls.mostRecent().args[0];
               expect(executeArgs.signing.useMultiSign).toBeTrue();
               expect(executeArgs.signing.multiSignAddress).toBe('rMulti');
               expect(executeArgs.signing.isRegularKeyAddress).toBeTrue();
          });
     });

     describe('handleSimulationSuccess', () => {
          it('should reset the UI and return success without showing a duplicate toast', () => {
               const result = service.handleSimulationSuccess(mockTxHash);
               expect(result.success).toBeTrue();
               expect(result.hash).toBe(mockTxHash);
               expect(toastServiceMock.success).not.toHaveBeenCalled();
               expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();
          });

          it('should work without a hash or toast', () => {
               const result = service.handleSimulationSuccess();
               expect(result.success).toBeTrue();
               expect(toastServiceMock.success).not.toHaveBeenCalled();
          });
     });
});
