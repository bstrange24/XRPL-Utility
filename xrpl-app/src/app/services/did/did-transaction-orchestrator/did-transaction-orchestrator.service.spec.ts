import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { DidTransactionOrchestratorService } from './did-transaction-orchestrator.service';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { ToastService } from '../../utils/toast/toast.service';
import { TransactionOptionalFieldsService } from '../../transaction-optional-fields/transaction-optional-fields.service';
import { SufficentAccountBalanceService } from '../../utils/sufficent-account-balance/sufficent-account-balance.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { DidTransactionBuilderService } from '../did-transaction-builder/did-transaction-builder.service';
import { DidUtilService } from '../did-util/did-util.service';
import { DidStoreService } from '../did-store/did-store.service';
import { AppConstants } from '../../../core/app.constants';
import didSchema from '../../../components/did/did-schema.json';

// Mock Performance API for PerformanceBaseComponent.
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

describe('DidTransactionOrchestratorService', () => {
     let service: DidTransactionOrchestratorService;

     let txEnvironmentServiceMock: any;
     let xrplTransactionServiceMock: any;
     let txUiServiceMock: any;
     let toastServiceMock: any;
     let transactionOptionalFieldsServiceMock: any;
     let sufficentAccountBalanceServiceMock: any;
     let xrplTransactionOrchestratorServiceMock: any;
     let didTransactionBuilderServiceMock: any;
     let didUtilServiceMock: any;
     let didStoreServiceMock: any;

     const mockWallet = {
          address: 'rTestWallet',
          classicAddress: 'rTestWallet',
          seed: 'seed123',
     };

     const mockClient = {
          disconnect: jasmine.createSpy('disconnect'),
     };

     const mockEnv = {
          client: mockClient,
          wallet: mockWallet,
          accountInfo: {
               result: {
                    account_data: {
                         Sequence: 100,
                    },
               },
          },
          accountObjects: {
               result: {
                    account_objects: [],
               },
          },
          fee: '12',
          ledgerInfo: {
               lastIndex: 5000,
          },
     };

     const mockTxHash = 'txHash123';

     const mockTx = {
          TransactionType: 'DIDSet',
          Account: mockWallet.classicAddress,
          Fee: '12',
          LastLedgerSequence: 6000,
          Sequence: 100,
     };

     const mockFinalResult = {
          meta: {
               TransactionResult: 'tesSUCCESS',
          },
          validated: true,
     };

     const mockDid = {
          didDocumentData: '{"did":"did:example:123"}',
          uriData: 'https://example.com/did',
          didData: '{"did":"did:example:456"}',
     };

     const mockAccount = {
          multiSignAddress: 'rMultiSignAddress',
          multiSignSeeds: ['seed1', 'seed2'],
          regularKeySeed: 'regularSeed',
          regularKeyAddress: 'rRegularKeyAddress',
     };

     const mockTxOptions = {
          isSimulateEnabled: false,
          useMultiSign: false,
          isRegularKeyAddress: false,
     };

     const baseConfig = {
          did: mockDid,
          account: mockAccount,
          txOptions: mockTxOptions,
          preFetchedEnv: mockEnv,
          wallet: mockWallet,
     };

     beforeEach(() => {
          txEnvironmentServiceMock = {
               prepareTxEnvironment: jasmine.createSpy('prepareTxEnvironment').and.resolveTo(mockEnv),
          };

          xrplTransactionServiceMock = {
               waitForFinalOutcome: jasmine.createSpy('waitForFinalOutcome').and.resolveTo(mockFinalResult),
               processTxFinalResult: jasmine.createSpy('processTxFinalResult'),
               processTxError: jasmine.createSpy('processTxError'),
          };

          txUiServiceMock = {
               resetCurrentStepToIdle: jasmine.createSpy('resetCurrentStepToIdle'),
               clearAllOptionsAndMessages: jasmine.createSpy('clearAllOptionsAndMessages'),
               setTxResultSignal: jasmine.createSpy('setTxResultSignal'),
               explorerUrl: signal('https://testnet.xrpl.org/'),
          };

          toastServiceMock = {
               success: jasmine.createSpy('success'),
               error: jasmine.createSpy('error'),
               info: jasmine.createSpy('info'),
          };

          transactionOptionalFieldsServiceMock = {
               setTxOptionalFields: jasmine.createSpy('setTxOptionalFields').and.resolveTo(),
          };

          sufficentAccountBalanceServiceMock = {
               checkXrpBalance: jasmine.createSpy('checkXrpBalance').and.resolveTo({
                    success: true,
               }),
          };

          xrplTransactionOrchestratorServiceMock = {
               executeTx: jasmine.createSpy('executeTx').and.resolveTo({
                    success: true,
                    hash: mockTxHash,
                    mode: 'submit',
               }),
          };

          didTransactionBuilderServiceMock = {
               buildDidSetTransaction: jasmine.createSpy('buildDidSetTransaction').and.returnValue(mockTx),
               buildDidDeleteTransaction: jasmine.createSpy('buildDidDeleteTransaction').and.returnValue({
                    ...mockTx,
                    TransactionType: 'DIDDelete',
               }),
          };

          didUtilServiceMock = {
               validateDidSetFields: jasmine.createSpy('validateDidSetFields').and.returnValue({
                    success: true,
               }),
          };

          didStoreServiceMock = {};

          TestBed.configureTestingModule({
               providers: [
                    DidTransactionOrchestratorService,
                    {
                         provide: TxEnvironmentService,
                         useValue: txEnvironmentServiceMock,
                    },
                    {
                         provide: XrplTransactionService,
                         useValue: xrplTransactionServiceMock,
                    },
                    {
                         provide: TransactionUiService,
                         useValue: txUiServiceMock,
                    },
                    {
                         provide: ToastService,
                         useValue: toastServiceMock,
                    },
                    {
                         provide: TransactionOptionalFieldsService,
                         useValue: transactionOptionalFieldsServiceMock,
                    },
                    {
                         provide: SufficentAccountBalanceService,
                         useValue: sufficentAccountBalanceServiceMock,
                    },
                    {
                         provide: XrplTransactionOrchestratorService,
                         useValue: xrplTransactionOrchestratorServiceMock,
                    },
                    {
                         provide: DidTransactionBuilderService,
                         useValue: didTransactionBuilderServiceMock,
                    },
                    {
                         provide: DidUtilService,
                         useValue: didUtilServiceMock,
                    },
                    {
                         provide: DidStoreService,
                         useValue: didStoreServiceMock,
                    },
               ],
          });

          service = TestBed.inject(DidTransactionOrchestratorService);
     });

     it('should create', () => {
          expect(service).toBeTruthy();
     });

     it('should expose its injected services', () => {
          expect(service.xrplTransactionService).toBe(xrplTransactionServiceMock);
          expect(service.xrplTransactionOrchestratorService).toBe(xrplTransactionOrchestratorServiceMock);
          expect(service.didTransactionBuilderService).toBe(didTransactionBuilderServiceMock);
          expect(service.didUtilService).toBe(didUtilServiceMock);
          expect(service.didStoreService).toBe(didStoreServiceMock);
          expect(service.toastService).toBe(toastServiceMock);
          expect(service.transactionOptionalFieldsService).toBe(transactionOptionalFieldsServiceMock);
          expect(service.sufficentAccountBalanceService).toBe(sufficentAccountBalanceServiceMock);
     });

     describe('executeDidTx', () => {
          describe('setDid', () => {
               it('should execute a setDid transaction successfully', async () => {
                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result.success).toBeTrue();
                    expect(result.hash).toBe(mockTxHash);

                    expect(didUtilServiceMock.validateDidSetFields).toHaveBeenCalledWith(mockDid, didSchema);

                    expect(didTransactionBuilderServiceMock.buildDidSetTransaction).toHaveBeenCalledWith(mockWallet, mockEnv, mockDid);

                    expect(didTransactionBuilderServiceMock.buildDidDeleteTransaction).not.toHaveBeenCalled();
               });

               it('should validate DID fields before preparing the transaction', async () => {
                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(didUtilServiceMock.validateDidSetFields).toHaveBeenCalledBefore(txEnvironmentServiceMock.prepareTxEnvironment);
               });

               it('should return a validation error when DID validation fails', async () => {
                    didUtilServiceMock.validateDidSetFields.and.returnValue({
                         success: false,
                         errors: 'Invalid DID field',
                    });

                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result).toEqual({
                         success: false,
                         error: 'Invalid DID field',
                         validationError: true,
                    });

                    expect(txEnvironmentServiceMock.prepareTxEnvironment).not.toHaveBeenCalled();

                    expect(didTransactionBuilderServiceMock.buildDidSetTransaction).not.toHaveBeenCalled();

                    expect(xrplTransactionOrchestratorServiceMock.executeTx).not.toHaveBeenCalled();

                    expect(xrplTransactionServiceMock.processTxError).not.toHaveBeenCalled();
               });

               it('should reset the transaction UI after validation failure', async () => {
                    didUtilServiceMock.validateDidSetFields.and.returnValue({
                         success: false,
                         errors: 'Invalid DID field',
                    });

                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();
               });

               it('should not clear UI options when validation fails before execution starts', async () => {
                    didUtilServiceMock.validateDidSetFields.and.returnValue({
                         success: false,
                         errors: 'Invalid DID field',
                    });

                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(txUiServiceMock.clearAllOptionsAndMessages).not.toHaveBeenCalled();
               });

               it('should pass the original DID object to the validator', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(didUtilServiceMock.validateDidSetFields.calls.argsFor(0)[0]).toBe(mockDid);
               });

               it('should not proceed when DID validation returns false without an error message', async () => {
                    didUtilServiceMock.validateDidSetFields.and.returnValue({
                         success: false,
                         errors: undefined,
                    });

                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result.success).toBeFalse();
                    expect(result.validationError).toBeTrue();
                    expect(txEnvironmentServiceMock.prepareTxEnvironment).not.toHaveBeenCalled();
               });
          });

          describe('deleteDid', () => {
               it('should execute a deleteDid transaction successfully', async () => {
                    const result = await service.executeDidTx('deleteDid', baseConfig as any);

                    expect(result.success).toBeTrue();
                    expect(result.hash).toBe(mockTxHash);

                    expect(didTransactionBuilderServiceMock.buildDidDeleteTransaction).toHaveBeenCalledWith(mockWallet, mockEnv);

                    expect(didTransactionBuilderServiceMock.buildDidSetTransaction).not.toHaveBeenCalled();
               });

               it('should not validate DID set fields for deleteDid', async () => {
                    await service.executeDidTx('deleteDid', baseConfig as any);

                    expect(didUtilServiceMock.validateDidSetFields).not.toHaveBeenCalled();
               });

               it('should execute deleteDid even when DID validation would fail', async () => {
                    didUtilServiceMock.validateDidSetFields.and.returnValue({
                         success: false,
                         errors: 'Invalid DID field',
                    });

                    const result = await service.executeDidTx('deleteDid', baseConfig as any);

                    expect(result.success).toBeTrue();
                    expect(didUtilServiceMock.validateDidSetFields).not.toHaveBeenCalled();
               });
          });

          describe('Environment preparation', () => {
               it('should use a pre-fetched environment when provided', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(txEnvironmentServiceMock.prepareTxEnvironment).not.toHaveBeenCalled();
               });

               it('should prepare the transaction environment when one is not provided', async () => {
                    const config = {
                         ...baseConfig,
                         preFetchedEnv: undefined,
                    };

                    await service.executeDidTx('setDid', config as any);

                    expect(txEnvironmentServiceMock.prepareTxEnvironment).toHaveBeenCalledWith({
                         includeAccountInfo: true,
                         includeAccountObject: true,
                         includeFee: true,
                         includeLedgerInfo: true,
                         includeServerInfo: true,
                    });
               });

               it('should use the prepared environment for transaction execution', async () => {
                    const config = {
                         ...baseConfig,
                         preFetchedEnv: undefined,
                    };

                    await service.executeDidTx('setDid', config as any);

                    expect(didTransactionBuilderServiceMock.buildDidSetTransaction).toHaveBeenCalledWith(mockWallet, mockEnv, mockDid);
               });

               it('should use env.wallet when it is available', async () => {
                    const environmentWallet = {
                         classicAddress: 'rEnvironmentWallet',
                    };

                    const env = {
                         ...mockEnv,
                         wallet: environmentWallet,
                    };

                    const config = {
                         ...baseConfig,
                         preFetchedEnv: env,
                    };

                    await service.executeDidTx('setDid', config as any);

                    expect(didTransactionBuilderServiceMock.buildDidSetTransaction).toHaveBeenCalledWith(environmentWallet, env, mockDid);

                    expect(xrplTransactionOrchestratorServiceMock.executeTx).toHaveBeenCalledWith(
                         jasmine.objectContaining({
                              wallet: environmentWallet,
                         })
                    );
               });

               it('should fall back to config.wallet when env.wallet is undefined', async () => {
                    const env = {
                         ...mockEnv,
                         wallet: undefined,
                    };

                    const config = {
                         ...baseConfig,
                         preFetchedEnv: env,
                    };

                    await service.executeDidTx('setDid', config as any);

                    expect(didTransactionBuilderServiceMock.buildDidSetTransaction).toHaveBeenCalledWith(mockWallet, env, mockDid);

                    expect(xrplTransactionOrchestratorServiceMock.executeTx).toHaveBeenCalledWith(
                         jasmine.objectContaining({
                              wallet: mockWallet,
                         })
                    );
               });

               it('should return an error when accountInfo is missing', async () => {
                    const env = {
                         ...mockEnv,
                         accountInfo: undefined,
                    };

                    const result = await service.executeDidTx('setDid', {
                         ...baseConfig,
                         preFetchedEnv: env,
                    } as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('Required network data missing');
                    expect(xrplTransactionOrchestratorServiceMock.executeTx).not.toHaveBeenCalled();
               });

               it('should return an error when fee is missing', async () => {
                    const env = {
                         ...mockEnv,
                         fee: undefined,
                    };

                    const result = await service.executeDidTx('setDid', {
                         ...baseConfig,
                         preFetchedEnv: env,
                    } as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('Required network data missing');
               });

               it('should return an error when ledgerInfo is missing', async () => {
                    const env = {
                         ...mockEnv,
                         ledgerInfo: undefined,
                    };

                    const result = await service.executeDidTx('setDid', {
                         ...baseConfig,
                         preFetchedEnv: env,
                    } as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('Required network data missing');
               });

               it('should return an error when lastIndex is missing', async () => {
                    const env = {
                         ...mockEnv,
                         ledgerInfo: {},
                    };

                    const result = await service.executeDidTx('setDid', {
                         ...baseConfig,
                         preFetchedEnv: env,
                    } as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('Required network data missing');
               });

               it('should return an error when lastIndex is zero', async () => {
                    const env = {
                         ...mockEnv,
                         ledgerInfo: {
                              lastIndex: 0,
                         },
                    };

                    const result = await service.executeDidTx('setDid', {
                         ...baseConfig,
                         preFetchedEnv: env,
                    } as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('Required network data missing');
               });

               it('should reset the UI when required network data is missing', async () => {
                    const env = {
                         ...mockEnv,
                         accountInfo: undefined,
                    };

                    await service.executeDidTx('setDid', {
                         ...baseConfig,
                         preFetchedEnv: env,
                    } as any);

                    expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();
               });
          });

          describe('Transaction preparation', () => {
               it('should reset the transaction UI before execution', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();

                    expect(txUiServiceMock.clearAllOptionsAndMessages).toHaveBeenCalled();
               });

               it('should build the DIDSet transaction before setting optional fields', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(didTransactionBuilderServiceMock.buildDidSetTransaction).toHaveBeenCalledBefore(transactionOptionalFieldsServiceMock.setTxOptionalFields);
               });

               it('should build the DIDDelete transaction before setting optional fields', async () => {
                    await service.executeDidTx('deleteDid', baseConfig as any);

                    expect(didTransactionBuilderServiceMock.buildDidDeleteTransaction).toHaveBeenCalledBefore(transactionOptionalFieldsServiceMock.setTxOptionalFields);
               });

               it('should set optional transaction fields with the expected arguments for setDid', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(transactionOptionalFieldsServiceMock.setTxOptionalFields).toHaveBeenCalledWith(mockClient, mockTx, mockWallet, mockDid, 'setDid', mockTxOptions);
               });

               it('should set optional transaction fields with the expected arguments for deleteDid', async () => {
                    await service.executeDidTx('deleteDid', baseConfig as any);

                    expect(transactionOptionalFieldsServiceMock.setTxOptionalFields).toHaveBeenCalledWith(mockClient, jasmine.any(Object), mockWallet, mockDid, 'deleteDid', mockTxOptions);
               });

               it('should await optional field preparation before checking balance', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(transactionOptionalFieldsServiceMock.setTxOptionalFields).toHaveBeenCalledBefore(sufficentAccountBalanceServiceMock.checkXrpBalance);
               });

               it('should check the XRP balance with zero additional reserve', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(sufficentAccountBalanceServiceMock.checkXrpBalance).toHaveBeenCalledWith(mockEnv, mockTx, '0');
               });
          });

          describe('Balance checking', () => {
               it('should continue when the account has sufficient balance', async () => {
                    sufficentAccountBalanceServiceMock.checkXrpBalance.and.resolveTo({
                         success: true,
                    });

                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result.success).toBeTrue();
                    expect(xrplTransactionOrchestratorServiceMock.executeTx).toHaveBeenCalled();
               });

               it('should return an error when the account has insufficient balance', async () => {
                    sufficentAccountBalanceServiceMock.checkXrpBalance.and.resolveTo({
                         success: false,
                         error: 'Insufficient balance',
                    });

                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result).toEqual({
                         success: false,
                         error: 'Insufficient balance',
                    });

                    expect(xrplTransactionOrchestratorServiceMock.executeTx).not.toHaveBeenCalled();
               });

               it('should not wait for final outcome when balance checking fails', async () => {
                    sufficentAccountBalanceServiceMock.checkXrpBalance.and.resolveTo({
                         success: false,
                         error: 'Insufficient balance',
                    });

                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(xrplTransactionServiceMock.waitForFinalOutcome).not.toHaveBeenCalled();
               });
          });

          describe('Transaction submission', () => {
               it('should submit the transaction in submit mode by default', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(xrplTransactionOrchestratorServiceMock.executeTx).toHaveBeenCalledWith(
                         jasmine.objectContaining({
                              client: mockClient,
                              wallet: mockWallet,
                              env: mockEnv,
                              mode: 'submit',
                              skipBalanceCheck: true,
                              ui: {
                                   suppressIndividualFeedback: false,
                              },
                         })
                    );
               });

               it('should pass the signing configuration to the transaction orchestrator', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(xrplTransactionOrchestratorServiceMock.executeTx).toHaveBeenCalledWith(
                         jasmine.objectContaining({
                              signing: {
                                   useMultiSign: false,
                                   multiSignAddress: 'rMultiSignAddress',
                                   multiSignSeeds: ['seed1', 'seed2'],
                                   isRegularKeyAddress: false,
                                   regularKeySeed: 'regularSeed',
                                   regularKeyAddress: 'rRegularKeyAddress',
                              },
                         })
                    );
               });

               it('should pass the transaction through buildTx', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    const executeArgs = xrplTransactionOrchestratorServiceMock.executeTx.calls.argsFor(0)[0];

                    expect(executeArgs.buildTx()).toBe(mockTx);
               });

               it('should use multi-sign settings when enabled', async () => {
                    const config = {
                         ...baseConfig,
                         txOptions: {
                              ...mockTxOptions,
                              useMultiSign: true,
                         },
                    };

                    await service.executeDidTx('setDid', config as any);

                    expect(xrplTransactionOrchestratorServiceMock.executeTx).toHaveBeenCalledWith(
                         jasmine.objectContaining({
                              signing: jasmine.objectContaining({
                                   useMultiSign: true,
                              }),
                         })
                    );
               });

               it('should use regular key settings when enabled', async () => {
                    const config = {
                         ...baseConfig,
                         txOptions: {
                              ...mockTxOptions,
                              isRegularKeyAddress: true,
                         },
                    };

                    await service.executeDidTx('setDid', config as any);

                    expect(xrplTransactionOrchestratorServiceMock.executeTx).toHaveBeenCalledWith(
                         jasmine.objectContaining({
                              signing: jasmine.objectContaining({
                                   isRegularKeyAddress: true,
                                   regularKeySeed: 'regularSeed',
                                   regularKeyAddress: 'rRegularKeyAddress',
                              }),
                         })
                    );
               });

               it('should return an error when transaction submission fails', async () => {
                    xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                         success: false,
                         error: 'Transaction submission failed',
                    });

                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result).toEqual({
                         success: false,
                         error: 'Transaction submission failed',
                    });

                    expect(xrplTransactionServiceMock.waitForFinalOutcome).not.toHaveBeenCalled();
               });

               it('should not process a final result when submission fails', async () => {
                    xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                         success: false,
                         error: 'Submission failed',
                    });

                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(xrplTransactionServiceMock.processTxFinalResult).not.toHaveBeenCalled();
               });
          });

          describe('Final transaction outcome', () => {
               it('should wait for the final transaction outcome', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(xrplTransactionServiceMock.waitForFinalOutcome).toHaveBeenCalledWith(mockClient, mockTxHash, mockTx.LastLedgerSequence);
               });

               it('should set the final transaction result signal', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(txUiServiceMock.setTxResultSignal).toHaveBeenCalledWith(mockFinalResult);
               });

               it('should process the final result with the setDid success message', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(xrplTransactionServiceMock.processTxFinalResult).toHaveBeenCalledWith(mockFinalResult, 'Successfully Set DID', {
                         success: true,
                         hash: mockTxHash,
                    });
               });

               it('should process the final result with the deleteDid success message', async () => {
                    await service.executeDidTx('deleteDid', baseConfig as any);

                    expect(xrplTransactionServiceMock.processTxFinalResult).toHaveBeenCalledWith(mockFinalResult, 'Successfully Deleted DID', {
                         success: true,
                         hash: mockTxHash,
                    });
               });

               it('should return success with the transaction hash after finalization', async () => {
                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result).toEqual({
                         success: true,
                         hash: mockTxHash,
                    });
               });
          });

          describe('Simulation mode', () => {
               it('should execute in simulation mode when enabled', async () => {
                    const config = {
                         ...baseConfig,
                         txOptions: {
                              ...mockTxOptions,
                              isSimulateEnabled: true,
                         },
                    };

                    xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                         success: true,
                         hash: mockTxHash,
                         mode: 'simulate',
                    });

                    await service.executeDidTx('setDid', config as any);

                    expect(xrplTransactionOrchestratorServiceMock.executeTx).toHaveBeenCalledWith(
                         jasmine.objectContaining({
                              mode: 'simulate',
                         })
                    );
               });

               it('should handle successful setDid simulation', async () => {
                    const config = {
                         ...baseConfig,
                         txOptions: {
                              ...mockTxOptions,
                              isSimulateEnabled: true,
                         },
                    };

                    xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                         success: true,
                         hash: mockTxHash,
                         mode: 'simulate',
                    });

                    const result = await service.executeDidTx('setDid', config as any);

                    expect(result).toEqual({
                         success: true,
                         hash: mockTxHash,
                    });

                    expect(toastServiceMock.success).toHaveBeenCalledWith('Simulated Setting DID', AppConstants.TOAST.SUCCESS, false, mockTxHash, 'https://testnet.xrpl.org/tx/');
               });

               it('should handle successful deleteDid simulation', async () => {
                    const config = {
                         ...baseConfig,
                         txOptions: {
                              ...mockTxOptions,
                              isSimulateEnabled: true,
                         },
                    };

                    xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                         success: true,
                         hash: mockTxHash,
                         mode: 'simulate',
                    });

                    const result = await service.executeDidTx('deleteDid', config as any);

                    expect(result).toEqual({
                         success: true,
                         hash: mockTxHash,
                    });

                    expect(toastServiceMock.success).toHaveBeenCalledWith('Simulated Deleting DID', AppConstants.TOAST.SUCCESS, false, mockTxHash, 'https://testnet.xrpl.org/tx/');
               });

               it('should not wait for final outcome after simulation', async () => {
                    const config = {
                         ...baseConfig,
                         txOptions: {
                              ...mockTxOptions,
                              isSimulateEnabled: true,
                         },
                    };

                    xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                         success: true,
                         hash: mockTxHash,
                         mode: 'simulate',
                    });

                    await service.executeDidTx('setDid', config as any);

                    expect(xrplTransactionServiceMock.waitForFinalOutcome).not.toHaveBeenCalled();

                    expect(xrplTransactionServiceMock.processTxFinalResult).not.toHaveBeenCalled();
               });

               it('should not set the final transaction result signal after simulation', async () => {
                    const config = {
                         ...baseConfig,
                         txOptions: {
                              ...mockTxOptions,
                              isSimulateEnabled: true,
                         },
                    };

                    xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                         success: true,
                         hash: mockTxHash,
                         mode: 'simulate',
                    });

                    await service.executeDidTx('setDid', config as any);

                    expect(txUiServiceMock.setTxResultSignal).not.toHaveBeenCalled();
               });
          });

          describe('Error handling', () => {
               it('should handle errors thrown while preparing the environment', async () => {
                    txEnvironmentServiceMock.prepareTxEnvironment.and.rejectWith(new Error('Network error'));

                    const config = {
                         ...baseConfig,
                         preFetchedEnv: undefined,
                    };

                    const result = await service.executeDidTx('setDid', config as any);

                    expect(result).toEqual({
                         success: false,
                         error: 'Network error',
                         validationError: false,
                    });

                    expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalledWith(jasmine.any(Error));
               });

               it('should handle errors thrown while building DIDSet', async () => {
                    didTransactionBuilderServiceMock.buildDidSetTransaction.and.throwError('DIDSet builder failed');

                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('DIDSet builder failed');
                    expect(result.validationError).toBeFalse();

                    expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
               });

               it('should handle errors thrown while building DIDDelete', async () => {
                    didTransactionBuilderServiceMock.buildDidDeleteTransaction.and.throwError('DIDDelete builder failed');

                    const result = await service.executeDidTx('deleteDid', baseConfig as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('DIDDelete builder failed');
                    expect(result.validationError).toBeFalse();

                    expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
               });

               it('should handle errors thrown while setting optional fields', async () => {
                    transactionOptionalFieldsServiceMock.setTxOptionalFields.and.rejectWith(new Error('Optional fields failed'));

                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('Optional fields failed');
                    expect(result.validationError).toBeFalse();

                    expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
               });

               it('should handle errors thrown during balance checking', async () => {
                    sufficentAccountBalanceServiceMock.checkXrpBalance.and.rejectWith(new Error('Balance check failed'));

                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('Balance check failed');
                    expect(result.validationError).toBeFalse();

                    expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
               });

               it('should handle errors thrown during transaction execution', async () => {
                    xrplTransactionOrchestratorServiceMock.executeTx.and.rejectWith(new Error('Execution failed'));

                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('Execution failed');
                    expect(result.validationError).toBeFalse();

                    expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
               });

               it('should handle errors thrown while waiting for final outcome', async () => {
                    xrplTransactionServiceMock.waitForFinalOutcome.and.rejectWith(new Error('Final outcome failed'));

                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('Final outcome failed');
                    expect(result.validationError).toBeFalse();

                    expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
               });

               it('should handle errors thrown while processing the final result', async () => {
                    xrplTransactionServiceMock.processTxFinalResult.and.throwError('Final result processing failed');

                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('Final result processing failed');
                    expect(result.validationError).toBeFalse();

                    expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
               });

               it('should return Unexpected error when a thrown error has no message', async () => {
                    txEnvironmentServiceMock.prepareTxEnvironment.and.rejectWith({});

                    const config = {
                         ...baseConfig,
                         preFetchedEnv: undefined,
                    };

                    const result = await service.executeDidTx('setDid', config as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('Unexpected error');
                    expect(result.validationError).toBeFalse();
               });

               it('should reset the transaction UI after an execution error', async () => {
                    txEnvironmentServiceMock.prepareTxEnvironment.and.rejectWith(new Error('Network error'));

                    const config = {
                         ...baseConfig,
                         preFetchedEnv: undefined,
                    };

                    await service.executeDidTx('setDid', config as any);

                    expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();
               });

               it('should not clear UI options when validation throws before execution starts', async () => {
                    didUtilServiceMock.validateDidSetFields.and.throwError('Validation crashed');

                    const result = await service.executeDidTx('setDid', baseConfig as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('Validation crashed');
                    expect(txUiServiceMock.clearAllOptionsAndMessages).not.toHaveBeenCalled();

                    expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
               });
          });

          describe('Final cleanup', () => {
               it('should reset the transaction UI after successful execution', async () => {
                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();
               });

               it('should reset the transaction UI after insufficient balance', async () => {
                    sufficentAccountBalanceServiceMock.checkXrpBalance.and.resolveTo({
                         success: false,
                         error: 'Insufficient balance',
                    });

                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();
               });

               it('should reset the transaction UI after a failed submission', async () => {
                    xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                         success: false,
                         error: 'Submission failed',
                    });

                    await service.executeDidTx('setDid', baseConfig as any);

                    expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();
               });
          });
     });

     describe('handleSimulationSuccess', () => {
          it('should handle simulation success for setDid', () => {
               const result = service.handleSimulationSuccess('setDid', mockDid, mockTxHash);

               expect(result).toEqual({
                    success: true,
                    hash: mockTxHash,
               });

               expect(toastServiceMock.success).toHaveBeenCalledWith('Simulated Setting DID', AppConstants.TOAST.SUCCESS, false, mockTxHash, 'https://testnet.xrpl.org/tx/');
          });

          it('should handle simulation success for deleteDid', () => {
               const result = service.handleSimulationSuccess('deleteDid', mockDid, mockTxHash);

               expect(result).toEqual({
                    success: true,
                    hash: mockTxHash,
               });

               expect(toastServiceMock.success).toHaveBeenCalledWith('Simulated Deleting DID', AppConstants.TOAST.SUCCESS, false, mockTxHash, 'https://testnet.xrpl.org/tx/');
          });

          it('should reset the transaction UI after simulation success', () => {
               service.handleSimulationSuccess('setDid', mockDid, mockTxHash);

               expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();
          });

          it('should support simulation success without a transaction hash', () => {
               const result = service.handleSimulationSuccess('setDid', mockDid);

               expect(result).toEqual({
                    success: true,
                    hash: undefined,
               });

               expect(toastServiceMock.success).toHaveBeenCalledWith('Simulated Setting DID', AppConstants.TOAST.SUCCESS, false, undefined, 'https://testnet.xrpl.org/tx/');
          });

          it('should use the current explorer URL when displaying the simulation toast', () => {
               txUiServiceMock.explorerUrl.set('https://devnet.xrpl.org/');

               service.handleSimulationSuccess('deleteDid', mockDid, mockTxHash);

               expect(toastServiceMock.success).toHaveBeenCalledWith('Simulated Deleting DID', AppConstants.TOAST.SUCCESS, false, mockTxHash, 'https://devnet.xrpl.org/tx/');
          });
     });
});
