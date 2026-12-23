import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AccountConfiguratorOrchestratorService } from './account-configurator-orchestrator.service';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { ValidationService } from '../../utils/validation/transaction-validation-rule.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { TransactionOptionalFieldsService } from '../../transaction-optional-fields/transaction-optional-fields.service';
import { SufficentAccountBalanceService } from '../../utils/sufficent-account-balance/sufficent-account-balance.service';
import { ToastService } from '../../utils/toast/toast.service';
import { AccountConfiguratorTransactionBuilderService } from '../account-configurator-transaction-builder/account-configurator-transaction-builder.service';
import { AccountConfiguratorStoreService } from '../account-configurator-store/account-configurator-store.service';
import { XrplDateService } from '../../../core/xrpl-date.service';
import { DelegatePermissionService } from '../../delegate/delegate-permission/delegate-permission.service';
import { ACCOUNT_CONFIG_TX_TYPES } from '../../../components/account-configurator/constants/account-configurator.constants';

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

describe('AccountConfiguratorOrchestratorService', () => {
     let service: AccountConfiguratorOrchestratorService;

     let txEnvironmentServiceMock: any;
     let txUiServiceMock: any;
     let validatorMock: any;
     let xrplTransactionServiceMock: any;
     let xrplTransactionOrchestratorServiceMock: any;
     let transactionOptionalFieldsServiceMock: any;
     let sufficentAccountBalanceServiceMock: any;
     let toastServiceMock: any;
     let accountConfiguratorTransactionBuilderServiceMock: any;
     let accountConfiguratorStoreServiceMock: any;
     let xrplDateServiceMock: any;
     let delegatePermissionServiceMock: any;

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

     beforeEach(async () => {
          txEnvironmentServiceMock = {
               prepareTxEnvironment: jasmine.createSpy('prepareTxEnvironment').and.resolveTo(mockEnv),
          };

          txUiServiceMock = {
               resetCurrentStepToIdle: jasmine.createSpy('resetCurrentStepToIdle'),
               clearAllOptionsAndMessages: jasmine.createSpy('clearAllOptionsAndMessages'),
               setTxResultSignal: jasmine.createSpy('setTxResultSignal'),
               addTxResultSignal: jasmine.createSpy('addTxResultSignal'),
               explorerUrl: signal('https://testnet.xrpl.org/'),
          };

          validatorMock = {
               validate: jasmine.createSpy('validate').and.resolveTo([]),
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

          sufficentAccountBalanceServiceMock = {
               checkXrpBalance: jasmine.createSpy('checkXrpBalance').and.resolveTo({ success: true }),
          };

          toastServiceMock = {
               success: jasmine.createSpy('success'),
               error: jasmine.createSpy('error'),
               successMultipleHashes: jasmine.createSpy('successMultipleHashes'),
               successMultipleHashesWithDepositAuth: jasmine.createSpy('successMultipleHashesWithDepositAuth'),
               errorMultipleHashes: jasmine.createSpy('errorMultipleHashes'),
               buildMultiErrorMessage: jasmine.createSpy('buildMultiErrorMessage'),
          };

          accountConfiguratorTransactionBuilderServiceMock = {
               buildModifyAccountSetTransaction: jasmine.createSpy('buildModifyAccountSetTransaction').and.returnValue({ TransactionType: 'AccountSet' }),
               buildModifyDepositAuthTransaction: jasmine.createSpy('buildModifyDepositAuthTransaction').and.returnValue({ TransactionType: 'DepositPreauth' }),
               buildModifyMultiSignTransaction: jasmine.createSpy('buildModifyMultiSignTransaction').and.returnValue({ TransactionType: 'SignerListSet' }),
               buildModifySetRegularKeyTransaction: jasmine.createSpy('buildModifySetRegularKeyTransaction').and.returnValue({ TransactionType: 'SetRegularKey' }),
               buildModifyMetaDataTransaction: jasmine.createSpy('buildModifyMetaDataTransaction').and.returnValue({ TransactionType: 'AccountSet' }),
          };

          accountConfiguratorStoreServiceMock = {};
          xrplDateServiceMock = {};

          delegatePermissionServiceMock = {
               validate: jasmine.createSpy('validate').and.resolveTo(null),
          };

          await TestBed.configureTestingModule({
               providers: [
                    AccountConfiguratorOrchestratorService,
                    { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    { provide: TransactionUiService, useValue: txUiServiceMock },
                    { provide: ValidationService, useValue: validatorMock },
                    { provide: XrplTransactionService, useValue: xrplTransactionServiceMock },
                    { provide: XrplTransactionOrchestratorService, useValue: xrplTransactionOrchestratorServiceMock },
                    { provide: TransactionOptionalFieldsService, useValue: transactionOptionalFieldsServiceMock },
                    { provide: SufficentAccountBalanceService, useValue: sufficentAccountBalanceServiceMock },
                    { provide: ToastService, useValue: toastServiceMock },
                    { provide: AccountConfiguratorTransactionBuilderService, useValue: accountConfiguratorTransactionBuilderServiceMock },
                    { provide: AccountConfiguratorStoreService, useValue: accountConfiguratorStoreServiceMock },
                    { provide: XrplDateService, useValue: xrplDateServiceMock },
                    { provide: DelegatePermissionService, useValue: delegatePermissionServiceMock },
               ],
          });

          service = TestBed.inject(AccountConfiguratorOrchestratorService);
     });

     afterEach(() => {
          txEnvironmentServiceMock.prepareTxEnvironment.calls.reset();
          validatorMock.validate.calls.reset();
          xrplTransactionOrchestratorServiceMock.executeTx.calls.reset();
          xrplTransactionServiceMock.processTxError.calls.reset();
     });

     it('should create', () => {
          expect(service).toBeTruthy();
     });

     // ──────────────────────────────────────────────
     // executeModifyAccountTx
     // ──────────────────────────────────────────────
     describe('executeModifyAccountTx', () => {
          const baseConfig = {
               account: { setFlags: ['1'], clearFlags: [] },
               txOptions: { isSimulateEnabled: false },
               preFetchedEnv: mockEnv,
               wallet: mockWallet,
          };

          it('should succeed with pre-fetched env', async () => {
               const result = await service.executeModifyAccountTx('modifyAccountFlags', baseConfig as any);
               expect(result.success).toBeTrue();
               expect(result.hash).toBe(mockTxHash);
               expect(txEnvironmentServiceMock.prepareTxEnvironment).not.toHaveBeenCalled();
          });

          it('should fetch environment when preFetchedEnv is missing', async () => {
               const config = { ...baseConfig, preFetchedEnv: undefined };
               await service.executeModifyAccountTx('modifyAccountFlags', config as any);
               expect(txEnvironmentServiceMock.prepareTxEnvironment).toHaveBeenCalled();
          });

          it('should throw and catch when required network data is missing', async () => {
               const badEnv = { client: mockClient, wallet: mockWallet };
               const config = { ...baseConfig, preFetchedEnv: badEnv };
               const result = await service.executeModifyAccountTx('modifyAccountFlags', config as any);
               expect(result.success).toBeFalse();
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });

          it('should return validation errors', async () => {
               validatorMock.validate.and.resolveTo(['Error 1', 'Error 2']);
               const result = await service.executeModifyAccountTx('modifyAccountFlags', baseConfig as any);
               expect(result.success).toBeFalse();
               expect(result.validationError).toBeTrue();
               expect(result.error).toContain('Error 1');
          });

          it('should return insufficient balance error (non-delegated)', async () => {
               sufficentAccountBalanceServiceMock.checkXrpBalance.and.resolveTo({ success: false, error: 'Insufficient balance' });
               const result = await service.executeModifyAccountTx('modifyAccountFlags', baseConfig as any);
               expect(result.success).toBeFalse();
               expect(result.error).toBe('Insufficient balance');
          });

          it('should skip balance check when Delegate is present', async () => {
               accountConfiguratorTransactionBuilderServiceMock.buildModifyAccountSetTransaction.and.returnValue({
                    TransactionType: 'AccountSet',
                    Delegate: 'rDelegate',
               });
               await service.executeModifyAccountTx('modifyAccountFlags', baseConfig as any);
               expect(sufficentAccountBalanceServiceMock.checkXrpBalance).not.toHaveBeenCalled();
          });

          it('should handle executeTx failure', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({ success: false, error: 'Tx failed' });
               const result = await service.executeModifyAccountTx('modifyAccountFlags', baseConfig as any);
               expect(result.success).toBeFalse();
               expect(result.error).toBe('Tx failed');
          });

          it('should handle simulation mode', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({ success: true, mode: 'simulate', hash: mockTxHash });
               const config = { ...baseConfig, txOptions: { isSimulateEnabled: true } };
               const result = await service.executeModifyAccountTx('modifyAccountFlags', config as any);
               expect(result.success).toBeTrue();
               expect(toastServiceMock.success).toHaveBeenCalled();
          });

          it('should handle waitForFinalOutcome rejection', async () => {
               xrplTransactionServiceMock.waitForFinalOutcome.and.rejectWith(new Error('Final outcome failed'));
               const result = await service.executeModifyAccountTx('modifyAccountFlags', baseConfig as any);
               expect(result.success).toBeFalse();
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });
     });

     // ──────────────────────────────────────────────
     // validateDelegation (exercised via executeModifyAccountTx)
     // ──────────────────────────────────────────────
     describe('validateDelegation paths', () => {
          const baseConfig = {
               account: {},
               txOptions: { isSimulateEnabled: false },
               preFetchedEnv: mockEnv,
               wallet: mockWallet,
          };

          it('should return "Nothing to submit" when Delegate is set but no relevant fields', async () => {
               accountConfiguratorTransactionBuilderServiceMock.buildModifyAccountSetTransaction.and.returnValue({
                    TransactionType: 'AccountSet',
                    Delegate: 'rDelegate',
                    Account: 'rAccount',
               });
               const result = await service.executeModifyAccountTx('modifyAccountFlags', baseConfig as any);
               expect(result.success).toBeFalse();
               expect(result.validationError).toBeTrue();
               expect(result.error).toContain('Nothing to submit');
          });

          it('should call delegatePermissionService with collected permissions', async () => {
               accountConfiguratorTransactionBuilderServiceMock.buildModifyAccountSetTransaction.and.returnValue({
                    TransactionType: 'AccountSet',
                    Delegate: 'rDelegate',
                    Account: 'rAccount',
                    TickSize: 5,
                    TransferRate: 1000000000,
                    Domain: 'example.com',
                    MessageKey: 'key',
               });
               delegatePermissionServiceMock.validate.and.resolveTo('Permission denied');
               const result = await service.executeModifyAccountTx('modifyAccountFlags', baseConfig as any);
               expect(delegatePermissionServiceMock.validate).toHaveBeenCalled();
               expect(result.success).toBeFalse();
               expect(result.error).toBe('Permission denied');
          });

          it('should continue when delegation validation returns null', async () => {
               accountConfiguratorTransactionBuilderServiceMock.buildModifyAccountSetTransaction.and.returnValue({
                    TransactionType: 'AccountSet',
                    Delegate: 'rDelegate',
                    Account: 'rAccount',
                    TickSize: 5,
               });
               delegatePermissionServiceMock.validate.and.resolveTo(null);
               const result = await service.executeModifyAccountTx('modifyAccountFlags', baseConfig as any);
               expect(result.success).toBeTrue();
          });
     });

     // ──────────────────────────────────────────────
     // executeAccountSetFlagsTx
     // ──────────────────────────────────────────────
     describe('executeAccountSetFlagsTx', () => {
          const baseConfig = {
               wallet: mockWallet,
               preFetchedEnv: mockEnv,
               operations: [
                    { operation: 'SetFlag', flagValue: '1', flagName: 'Flag1' },
                    { operation: 'SetFlag', flagValue: '2', flagName: 'Flag2' },
               ],
               account: {},
               txOptions: { isSimulateEnabled: false },
          };

          it('should succeed for multiple operations', async () => {
               const result = await service.executeAccountSetFlagsTx('modifyAccountFlags', baseConfig as any);
               expect(result.success).toBeTrue();
               expect(result.modifyCount).toBe(2);
          });

          it('should succeed with empty operations', async () => {
               const config = { ...baseConfig, operations: [] };
               const result = await service.executeAccountSetFlagsTx('modifyAccountFlags', config as any);
               expect(result.success).toBeTrue();
               expect(result.modifyCount).toBe(0);
          });

          it('should return validation error', async () => {
               validatorMock.validate.and.resolveTo(['Validation error']);
               const result = await service.executeAccountSetFlagsTx('modifyAccountFlags', baseConfig as any);
               expect(result.success).toBeFalse();
               expect(result.validationError).toBeTrue();
          });

          it('should handle simulation early return', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({ success: true, hash: mockTxHash });
               const config = { ...baseConfig, txOptions: { isSimulateEnabled: true } };
               const result = await service.executeAccountSetFlagsTx('modifyAccountFlags', config as any);
               expect(result.success).toBeTrue();
               expect(toastServiceMock.success).toHaveBeenCalled();
          });

          it('should record confirmation failures', async () => {
               xrplTransactionServiceMock.waitForFinalOutcome.and.rejectWith(new Error('Confirm failed'));
               const result = await service.executeAccountSetFlagsTx('modifyAccountFlags', baseConfig as any);
               expect(result.results?.some(r => !r.success)).toBeTrue();
          });

          it('should handle submission failure for an operation', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({ success: false, error: 'Submit failed' });
               const result = await service.executeAccountSetFlagsTx('modifyAccountFlags', baseConfig as any);
               expect(result.results?.every(r => !r.success)).toBeTrue();
          });
     });

     // ──────────────────────────────────────────────
     // executeDepositAuthTx
     // ──────────────────────────────────────────────
     describe('executeDepositAuthTx', () => {
          const baseConfig = {
               wallet: mockWallet,
               preFetchedEnv: mockEnv,
               account: {
                    depositAuthAddresses: [{ account: 'rAddr1' }, { account: 'rAddr2' }],
               },
               txOptions: { isSimulateEnabled: false },
          };

          it('should succeed for multiple addresses', async () => {
               const result = await service.executeDepositAuthTx('modifyDepositAuth', baseConfig as any);
               expect(result.success).toBeTrue();
               expect(result.modifyCount).toBe(2);
          });

          it('should submit separate DepositPreauth transactions for each distinct credential pair', async () => {
              const credentials = [
                   { Credential: { Issuer: 'rISSUER', CredentialType: '4445504F31' } },
                   { Credential: { Issuer: 'rISSUER', CredentialType: '4445504F32' } },
                   { Credential: { Issuer: 'rISSUER', CredentialType: '4445504F33' } },
                   { Credential: { Issuer: 'rISSUER', CredentialType: '4445504F34' } },
                   { Credential: { Issuer: 'rISSUER', CredentialType: '4445504F35' } },
              ];
              const config = {
                   ...baseConfig,
                   authorizeFlag: 'Y',
                   includeCredentialOptions: true,
                   authorizeCredentials: credentials,
              };

              const result = await service.executeDepositAuthTx('modifyDepositAuth', config as any);

              expect(result.success).toBeTrue();
              expect(result.modifyCount).toBe(5);
              expect(xrplTransactionOrchestratorServiceMock.executeTx.calls.count()).toBe(5);
          });

           it('should authorize only a newly added credential when existing credentials are already authorized', async () => {
                const existingCredentials = [
                     { Credential: { Issuer: 'rISSUER', CredentialType: '4445504F31' } },
                     { Credential: { Issuer: 'rISSUER', CredentialType: '4445504F32' } },
                     { Credential: { Issuer: 'rISSUER', CredentialType: '4445504F33' } },
                     { Credential: { Issuer: 'rISSUER', CredentialType: '4445504F34' } },
                     { Credential: { Issuer: 'rISSUER', CredentialType: '4445504F35' } },
                     { Credential: { Issuer: 'rISSUER', CredentialType: '4445504F36' } },
                ];
                const newCredential = { Credential: { Issuer: 'rISSUER', CredentialType: '4445504F37' } };
                const config = {
                     ...baseConfig,
                     authorizeFlag: 'Y',
                     includeCredentialOptions: true,
                     authorizeCredentials: [...existingCredentials, newCredential],
                     authorizeCredentialGroups: [existingCredentials],
                };

                const result = await service.executeDepositAuthTx('modifyDepositAuth', config as any);

                expect(result.success).toBeTrue();
                expect(result.modifyCount).toBe(1);
                expect(xrplTransactionOrchestratorServiceMock.executeTx.calls.count()).toBe(1);
           });

          it('should submit one credential-only transaction regardless of address rows', async () => {
               const config = {
                    ...baseConfig,
                    authorizeFlag: 'N',
                    includeCredentialOptions: true,
                    unauthorizeCredentials: [
                         { Credential: { Issuer: 'rISSUER', CredentialType: '4B594300' } },
                    ],
               };

               const result = await service.executeDepositAuthTx('modifyDepositAuth', config as any);

               expect(result.success).toBeTrue();
               expect(result.modifyCount).toBe(1);
               expect(xrplTransactionOrchestratorServiceMock.executeTx.calls.count()).toBe(1);
          });

          it('should succeed with empty depositAuthAddresses', async () => {
               const config = { ...baseConfig, account: { depositAuthAddresses: [] } };
               const result = await service.executeDepositAuthTx('modifyDepositAuth', config as any);
               expect(result.success).toBeTrue();
               expect(result.modifyCount).toBe(0);
          });

          it('should return validation error', async () => {
               validatorMock.validate.and.resolveTo(['Validation error']);
               const result = await service.executeDepositAuthTx('modifyDepositAuth', baseConfig as any);
               expect(result.success).toBeFalse();
               expect(result.validationError).toBeTrue();
          });

          it('should handle simulation early return', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({ success: true, hash: mockTxHash });
               const config = { ...baseConfig, txOptions: { isSimulateEnabled: true } };
               const result = await service.executeDepositAuthTx('modifyDepositAuth', config as any);
               expect(result.success).toBeTrue();
               expect(toastServiceMock.success).toHaveBeenCalled();
          });
     });

     // ──────────────────────────────────────────────
     // runWithConcurrencyLimit
     // ──────────────────────────────────────────────
     describe('runWithConcurrencyLimit', () => {
          it('should process items with concurrency limit', async () => {
               const items = [1, 2, 3, 4, 5];
               const handler = jasmine.createSpy('handler').and.callFake(async (item: number) => item * 2);
               const results = await service.runWithConcurrencyLimit(items, 3, handler);
               expect(results.length).toBe(5);
               expect(handler).toHaveBeenCalledTimes(5);
          });

          it('should handle empty array', async () => {
               const results = await service.runWithConcurrencyLimit([], 3, async () => 1);
               expect(results).toEqual([]);
          });

          it('should catch errors from handler', async () => {
               const items = [1, 2];
               const handler = jasmine.createSpy('handler').and.callFake(async (item: number) => {
                    if (item === 2) throw new Error('Failed');
                    return item;
               });
               const results = await service.runWithConcurrencyLimit(items, 2, handler);
               expect(results[0]).toBe(1);
               expect(results[1].success).toBeFalse();
          });
     });

     // ──────────────────────────────────────────────
     // handleSimulationSuccess + all meta message branches
     // ──────────────────────────────────────────────
     describe('handleSimulationSuccess and message variants', () => {
          it('should handle static messages', () => {
               service.handleSimulationSuccess('modifyAccountFlags', { account: {} }, mockTxHash);
               service.handleSimulationSuccess('updateMetaData', { account: {} }, mockTxHash);
               expect(toastServiceMock.success).toHaveBeenCalled();
          });

          it('should cover modifyDepositAuth both flags', () => {
               service.handleSimulationSuccess('modifyDepositAuth', { account: { authorizeFlag: 'Y' } }, mockTxHash);
               service.handleSimulationSuccess('modifyDepositAuth', { account: { authorizeFlag: 'N' } }, mockTxHash);
          });

          it('should cover modifyMultiSigners both flags', () => {
               service.handleSimulationSuccess('modifyMultiSigners', { account: { enableMultiSignFlag: 'Y' } }, mockTxHash);
               service.handleSimulationSuccess('modifyMultiSigners', { account: { enableMultiSignFlag: 'N' } }, mockTxHash);
          });

          it('should cover modifyRegularKey both flags (with and without address)', () => {
               service.handleSimulationSuccess('modifyRegularKey', { account: { enableRegularKeyFlag: 'Y', regularKeyAddress: 'rAddr' } }, mockTxHash);
               service.handleSimulationSuccess('modifyRegularKey', { account: { enableRegularKeyFlag: 'N' } }, mockTxHash);
          });

          it('should cover modifyMetaData both flags', () => {
               service.handleSimulationSuccess('modifyMetaData', { account: { enableNftMinter: 'Y', nfTokenMinterAddress: 'rMinter' } }, mockTxHash);
               service.handleSimulationSuccess('modifyMetaData', { account: { enableNftMinter: 'N' } }, mockTxHash);
          });

          it('should also exercise successMessage via a real success path for each type', async () => {
               const types: any[] = ['modifyAccountSetFlags', 'modifyAccountFlags', 'modifyDepositAuth', 'modifyMultiSigners', 'modifyRegularKey', 'modifyMetaData', 'updateMetaData'];

               for (const type of types) {
                    const config: any = {
                         account: {
                              authorizeFlag: 'Y',
                              enableMultiSignFlag: 'Y',
                              enableRegularKeyFlag: 'Y',
                              regularKeyAddress: 'rKey',
                              enableNftMinter: 'Y',
                              nfTokenMinterAddress: 'rMinter',
                         },
                         txOptions: { isSimulateEnabled: false },
                         preFetchedEnv: mockEnv,
                         wallet: mockWallet,
                    };
                    await service.executeModifyAccountTx(type, config);
               }

               expect(xrplTransactionServiceMock.processTxFinalResult).toHaveBeenCalled();
          });
     });
});
