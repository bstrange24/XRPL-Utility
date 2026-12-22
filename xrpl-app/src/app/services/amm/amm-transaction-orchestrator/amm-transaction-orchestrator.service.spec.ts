import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AmmTransactionOrchestratorService } from './amm-transaction-orchestrator.service';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { ValidationService } from '../../utils/validation/transaction-validation-rule.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { ToastService } from '../../utils/toast/toast.service';
import { TransactionOptionalFieldsService } from '../../transaction-optional-fields/transaction-optional-fields.service';
import { SufficentAccountBalanceService } from '../../utils/sufficent-account-balance/sufficent-account-balance.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { AmmStoreService } from '../amm-store/amm-store.service';
import { AmmTransactionBuilderService } from '../amm-transaction-builder/amm-transaction-builder.service';
import { XrplService } from '../../xrpl-services/xrpl.service';
import { AppConstants } from '../../../core/app.constants';

describe('AmmTransactionOrchestratorService', () => {
     let service: AmmTransactionOrchestratorService;
     let txEnvironmentServiceMock: any;
     let validatorMock: any;
     let xrplTransactionServiceMock: any;
     let txUiServiceMock: any;
     let toastServiceMock: any;
     let transactionOptionalFieldsServiceMock: any;
     let sufficentAccountBalanceServiceMock: any;
     let xrplTransactionOrchestratorServiceMock: any;
     let ammStoreServiceMock: any;
     let ammTransactionBuilderServiceMock: any;
     let xrplServiceMock: any;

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
          fee: '12',
          ledgerInfo: {
               lastIndex: 5000,
          },
     };

     const mockTxHash = 'txHash123';

     const mockTx = {
          TransactionType: 'AMMCreate',
          Sequence: 100,
          LastLedgerSequence: 5100,
     };

     const mockAmm = {
          weWantCurrency: 'USD',
          weWantIssuer: 'rIssuer1',
          weWantAmount: '100',
          weSpendCurrency: 'XRP',
          weSpendIssuer: '',
          weSpendAmount: '50',
          tradingFeeField: '50',
          withdrawlLpTokenFromPoolField: '100',
          holderField: 'rHolder',
          authorizedAccounts: [],
          bidMinimum: '1',
          bidMaximum: '10',
     };

     const mockAmmInfo = {
          account: 'rAMMAccount',
          lp_token: {
               currency: 'LP_TOKEN',
               issuer: 'rLPIssuer',
               value: '1000',
          },
     };

     const mockLpToken = {
          currency: 'LP_TOKEN',
          issuer: 'rLPIssuer',
          balance: '1000',
     };

     const mockPoolOptions = {
          bothPools: true,
          firstPoolOnly: false,
          secondPoolOnly: false,
     };

     const baseConfig = {
          amm: { ...mockAmm },
          account: {},
          txOptions: {
               isSimulateEnabled: false,
          },
          preFetchedEnv: mockEnv,
          wallet: mockWallet,
          extra: {},
     };

     beforeEach(() => {
          txEnvironmentServiceMock = {
               prepareTxEnvironment: jasmine.createSpy('prepareTxEnvironment').and.resolveTo(mockEnv),
          };

          validatorMock = {
               validate: jasmine.createSpy('validate').and.resolveTo([]),
          };

          xrplTransactionServiceMock = {
               waitForFinalOutcome: jasmine.createSpy('waitForFinalOutcome').and.resolveTo({
                    validated: true,
                    meta: { TransactionResult: 'tesSUCCESS' },
               }),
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

          ammStoreServiceMock = {};

          ammTransactionBuilderServiceMock = {
               buildCreateAmmTx: jasmine.createSpy('buildCreateAmmTx').and.returnValue(mockTx),
               buildDepositToAmmTx: jasmine.createSpy('buildDepositToAmmTx').and.returnValue(mockTx),
               buildWithdrawFromAmmTx: jasmine.createSpy('buildWithdrawFromAmmTx').and.returnValue(mockTx),
               buildClawbackFromAmmTx: jasmine.createSpy('buildClawbackFromAmmTx').and.returnValue(mockTx),
               buildSwapViaAmmTx: jasmine.createSpy('buildSwapViaAmmTx').and.returnValue(mockTx),
               buildVoteAmmTx: jasmine.createSpy('buildVoteAmmTx').and.returnValue(mockTx),
               buildBidAmmTx: jasmine.createSpy('buildBidAmmTx').and.returnValue(mockTx),
               buildDeleteAmmTx: jasmine.createSpy('buildDeleteAmmTx').and.returnValue(mockTx),
               toXRPLCurrency: jasmine.createSpy('toXRPLCurrency').and.callFake((currency: string, issuer: string) => (currency === 'XRP' ? { currency: 'XRP' } : { currency, issuer })),
          };

          xrplServiceMock = {
               getAMMInfo: jasmine.createSpy('getAMMInfo').and.resolveTo({
                    result: {
                         amm: { ...mockAmmInfo },
                    },
               }),
          };

          TestBed.configureTestingModule({
               providers: [
                    AmmTransactionOrchestratorService,
                    { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    { provide: ValidationService, useValue: validatorMock },
                    { provide: XrplTransactionService, useValue: xrplTransactionServiceMock },
                    { provide: TransactionUiService, useValue: txUiServiceMock },
                    { provide: ToastService, useValue: toastServiceMock },
                    { provide: TransactionOptionalFieldsService, useValue: transactionOptionalFieldsServiceMock },
                    { provide: SufficentAccountBalanceService, useValue: sufficentAccountBalanceServiceMock },
                    { provide: XrplTransactionOrchestratorService, useValue: xrplTransactionOrchestratorServiceMock },
                    { provide: AmmStoreService, useValue: ammStoreServiceMock },
                    { provide: AmmTransactionBuilderService, useValue: ammTransactionBuilderServiceMock },
                    { provide: XrplService, useValue: xrplServiceMock },
               ],
          });

          service = TestBed.inject(AmmTransactionOrchestratorService);
     });

     it('should create', () => {
          expect(service).toBeTruthy();
          expect(service.ammStoreService).toBe(ammStoreServiceMock);
          expect(service.ammTransactionBuilderService).toBe(ammTransactionBuilderServiceMock);
     });

     describe('executeAmmTx - environment preparation', () => {
          it('should prepare the transaction environment when no pre-fetched environment is provided', async () => {
               const config = {
                    ...baseConfig,
                    preFetchedEnv: undefined,
               };

               const result = await service.executeAmmTx('createAMM', config as any);

               expect(result.success).toBeTrue();
               expect(txEnvironmentServiceMock.prepareTxEnvironment).toHaveBeenCalledWith({
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
               });
          });

          it('should use the pre-fetched environment without preparing another one', async () => {
               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeTrue();
               expect(txEnvironmentServiceMock.prepareTxEnvironment).not.toHaveBeenCalled();
          });

          it('should return an error when account information is missing', async () => {
               const config = {
                    ...baseConfig,
                    preFetchedEnv: {
                         ...mockEnv,
                         accountInfo: undefined,
                    },
               };

               const result = await service.executeAmmTx('createAMM', config as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Required network data missing');
               expect(result.validationError).toBeFalse();
               expect(xrplTransactionOrchestratorServiceMock.executeTx).not.toHaveBeenCalled();
          });

          it('should return an error when the fee is missing', async () => {
               const config = {
                    ...baseConfig,
                    preFetchedEnv: {
                         ...mockEnv,
                         fee: undefined,
                    },
               };

               const result = await service.executeAmmTx('createAMM', config as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Required network data missing');
          });

          it('should return an error when ledger information is missing', async () => {
               const config = {
                    ...baseConfig,
                    preFetchedEnv: {
                         ...mockEnv,
                         ledgerInfo: undefined,
                    },
               };

               const result = await service.executeAmmTx('createAMM', config as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Required network data missing');
          });

          it('should return an error when the ledger last index is zero', async () => {
               const config = {
                    ...baseConfig,
                    preFetchedEnv: {
                         ...mockEnv,
                         ledgerInfo: { lastIndex: 0 },
                    },
               };

               const result = await service.executeAmmTx('createAMM', config as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Required network data missing');
          });

          it('should handle an environment preparation error', async () => {
               txEnvironmentServiceMock.prepareTxEnvironment.and.rejectWith(new Error('Environment unavailable'));

               const config = {
                    ...baseConfig,
                    preFetchedEnv: undefined,
               };

               const result = await service.executeAmmTx('createAMM', config as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Environment unavailable');
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });
     });

     describe('executeAmmTx - validation', () => {
          it('should validate the selected AMM transaction type', async () => {
               await service.executeAmmTx('createAMM', baseConfig as any);

               expect(validatorMock.validate).toHaveBeenCalledWith(
                    'CreateAMM',
                    jasmine.objectContaining({
                         inputs: jasmine.objectContaining({
                              weWantCurrencyField: 'USD',
                              weWantIssuerField: 'rIssuer1',
                              weWantAmountField: '100',
                              weSpendCurrencyField: 'XRP',
                              weSpendIssuerField: '',
                              weSpendAmountField: '50',
                              firstPoolCurrencyField: 'USD',
                              firstPoolIssuerField: 'rIssuer1',
                              firstPoolAssetAmount: '100',
                              secondPoolCurrencyField: 'XRP',
                              secondPoolIssuerField: '',
                              secondPoolAssetAmount: '50',
                              maximumTokenAmountField: '100',
                              signingAccount: mockWallet.classicAddress,
                         }),
                         client: mockClient,
                         accountInfo: mockEnv.accountInfo,
                    })
               );
          });

          it('should map ticket and regular-key options into validation inputs', async () => {
               const config = {
                    ...baseConfig,
                    account: {
                         regularKeyAddress: 'rRegularKey',
                         regularKeySeed: 'sRegularKey',
                    },
                    txOptions: {
                         isSimulateEnabled: false,
                         isTicket: true,
                         selectedSingleTicket: 123,
                         isRegularKeyAddress: true,
                    },
               };

               await service.executeAmmTx('createAMM', config as any);

               const validationInputs = validatorMock.validate.calls.mostRecent().args[1].inputs;

               expect(validationInputs.isTicket).toBeTrue();
               expect(validationInputs.selectedSingleTicket).toBe(123);
               expect(validationInputs.regularKey).toEqual({
                    isRegularKey: true,
                    address: 'rRegularKey',
                    seed: 'sRegularKey',
               });
               expect(validationInputs.isRegularKey).toEqual(validationInputs.regularKey);
          });

          it('should split, trim, and filter multi-sign seeds', async () => {
               const config = {
                    ...baseConfig,
                    account: {
                         multiSignAddress: 'rMultiSign',
                         multiSignSeeds: ' seed-one, seed-two \n\n seed-three, ',
                    },
                    txOptions: {
                         isSimulateEnabled: false,
                         useMultiSign: true,
                    },
               };

               await service.executeAmmTx('createAMM', config as any);

               const validationInputs = validatorMock.validate.calls.mostRecent().args[1].inputs;

               expect(validationInputs.multiSign).toEqual({
                    enabled: true,
                    seeds: ['seed-one', 'seed-two', 'seed-three'],
               });
               expect(validationInputs.multiSignAddresses).toBe('rMultiSign');
               expect(validationInputs.multiSignSeeds).toBe(' seed-one, seed-two \n\n seed-three, ');
          });

          it('should use an empty seed array when multi-sign seeds are not a string', async () => {
               const config = {
                    ...baseConfig,
                    account: {
                         multiSignSeeds: ['seed-one', 'seed-two'],
                    },
               };

               await service.executeAmmTx('createAMM', config as any);

               const validationInputs = validatorMock.validate.calls.mostRecent().args[1].inputs;

               expect(validationInputs.multiSign.seeds).toEqual([]);
          });

          it('should return validation errors without building or submitting a transaction', async () => {
               validatorMock.validate.and.resolveTo(['Error 1', 'Error 2']);

               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.validationError).toBeTrue();
               expect(result.error).toBe('Error 1\n• Error 2');
               expect(ammTransactionBuilderServiceMock.buildCreateAmmTx).not.toHaveBeenCalled();
               expect(xrplTransactionOrchestratorServiceMock.executeTx).not.toHaveBeenCalled();
          });

          it('should return an empty validation error string when the validator returns an empty array only', async () => {
               validatorMock.validate.and.resolveTo([]);

               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeTrue();
          });

          it('should handle a validator rejection', async () => {
               validatorMock.validate.and.rejectWith(new Error('Validation service failed'));

               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Validation service failed');
               expect(result.validationError).toBeFalse();
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });
     });

     describe('executeAmmTx - transaction builders', () => {
          it('should build createAMM transactions', async () => {
               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildCreateAmmTx).toHaveBeenCalledWith(mockEnv.wallet, baseConfig.amm, mockEnv);
          });

          it('should build depositToAMM transactions with default pool options', async () => {
               const result = await service.executeAmmTx('depositToAMM', baseConfig as any);

               expect(result.success).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildDepositToAmmTx).toHaveBeenCalledWith(mockEnv.wallet, baseConfig.amm, mockEnv, mockPoolOptions);
          });

          it('should pass custom deposit options to the deposit builder', async () => {
               const depositOptions = {
                    bothPools: false,
                    firstPoolOnly: true,
                    secondPoolOnly: false,
               };

               const config = {
                    ...baseConfig,
                    extra: { depositOptions },
               };

               await service.executeAmmTx('depositToAMM', config as any);

               expect(ammTransactionBuilderServiceMock.buildDepositToAmmTx).toHaveBeenCalledWith(mockEnv.wallet, config.amm, mockEnv, depositOptions);
          });

          it('should build withdrawal transactions with the retrieved LP token', async () => {
               const result = await service.executeAmmTx('withdrawalFromAMM', baseConfig as any);

               expect(result.success).toBeTrue();
               expect(xrplServiceMock.getAMMInfo).toHaveBeenCalledWith(mockClient, { currency: 'USD', issuer: 'rIssuer1' }, { currency: 'XRP' }, mockWallet.classicAddress, 'validated');
               expect(ammTransactionBuilderServiceMock.buildWithdrawFromAmmTx).toHaveBeenCalledWith(mockEnv.wallet, baseConfig.amm, mockEnv, mockPoolOptions, {
                    issuer: 'rLPIssuer',
                    currency: 'LP_TOKEN',
                    balance: '1000',
               });
          });

          it('should use the AMM account as the LP token issuer when the LP token issuer is missing', async () => {
               xrplServiceMock.getAMMInfo.and.resolveTo({
                    result: {
                         amm: {
                              account: 'rAMMAccount',
                              lp_token: {
                                   currency: 'LP_TOKEN',
                                   value: '1000',
                              },
                         },
                    },
               });

               await service.executeAmmTx('withdrawalFromAMM', baseConfig as any);

               expect(ammTransactionBuilderServiceMock.buildWithdrawFromAmmTx).toHaveBeenCalledWith(mockEnv.wallet, baseConfig.amm, mockEnv, mockPoolOptions, {
                    issuer: 'rAMMAccount',
                    currency: 'LP_TOKEN',
                    balance: '1000',
               });
          });

          it('should default a missing LP token balance to zero', async () => {
               xrplServiceMock.getAMMInfo.and.resolveTo({
                    result: {
                         amm: {
                              account: 'rAMMAccount',
                              lp_token: {
                                   currency: 'LP_TOKEN',
                                   issuer: 'rLPIssuer',
                              },
                         },
                    },
               });

               await service.executeAmmTx('withdrawalFromAMM', baseConfig as any);

               expect(ammTransactionBuilderServiceMock.buildWithdrawFromAmmTx).toHaveBeenCalledWith(mockEnv.wallet, baseConfig.amm, mockEnv, mockPoolOptions, {
                    issuer: 'rLPIssuer',
                    currency: 'LP_TOKEN',
                    balance: '0',
               });
          });

          it('should pass custom withdrawal options to the withdrawal builder', async () => {
               const withdrawOptions = {
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               };

               const config = {
                    ...baseConfig,
                    extra: { withdrawOptions },
               };

               await service.executeAmmTx('withdrawalFromAMM', config as any);

               expect(ammTransactionBuilderServiceMock.buildWithdrawFromAmmTx).toHaveBeenCalledWith(mockEnv.wallet, config.amm, mockEnv, withdrawOptions, jasmine.any(Object));
          });

          it('should build clawback transactions', async () => {
               const result = await service.executeAmmTx('clawbackFromAMM', baseConfig as any);

               expect(result.success).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildClawbackFromAmmTx).toHaveBeenCalledWith(mockEnv.wallet, baseConfig.amm, mockEnv);
          });

          it('should build swap transactions using the configured destination', async () => {
               const config = {
                    ...baseConfig,
                    extra: {
                         destination: 'rDestination',
                    },
               };

               const result = await service.executeAmmTx('swapViaAMM', config as any);

               expect(result.success).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildSwapViaAmmTx).toHaveBeenCalledWith(mockEnv.wallet, config.amm, mockEnv, 'rDestination');
          });

          it('should default the swap destination to the wallet address', async () => {
               const config = {
                    ...baseConfig,
                    extra: {},
               };

               await service.executeAmmTx('swapViaAMM', config as any);

               expect(ammTransactionBuilderServiceMock.buildSwapViaAmmTx).toHaveBeenCalledWith(mockEnv.wallet, config.amm, mockEnv, mockWallet.address);
          });

          it('should build bid transactions and attach the retrieved AMM information to the AMM state', async () => {
               const config = {
                    ...baseConfig,
                    amm: {
                         ...mockAmm,
                         ammResponse: undefined,
                    },
               };

               const result = await service.executeAmmTx('bidAMM', config as any);

               expect(result.success).toBeTrue();
               expect((config.amm as any).ammResponse).toEqual(jasmine.objectContaining(mockAmmInfo));
               expect(ammTransactionBuilderServiceMock.buildBidAmmTx).toHaveBeenCalledWith(mockEnv.wallet, config.amm, mockEnv);
          });

          it('should build vote transactions', async () => {
               const result = await service.executeAmmTx('voteAMM', baseConfig as any);

               expect(result.success).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildVoteAmmTx).toHaveBeenCalledWith(mockEnv.wallet, baseConfig.amm, mockEnv);
          });

          it('should build delete transactions', async () => {
               const result = await service.executeAmmTx('deleteAMM', baseConfig as any);

               expect(result.success).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildDeleteAmmTx).toHaveBeenCalledWith(mockEnv.wallet, baseConfig.amm, mockEnv);
          });

          it('should use the provided wallet when the environment does not contain a wallet', async () => {
               const config = {
                    ...baseConfig,
                    preFetchedEnv: {
                         ...mockEnv,
                         wallet: undefined,
                    },
               };

               await service.executeAmmTx('createAMM', config as any);

               expect(ammTransactionBuilderServiceMock.buildCreateAmmTx).toHaveBeenCalledWith(mockWallet, config.amm, config.preFetchedEnv);
          });

          it('should use the environment wallet when one is available', async () => {
               const environmentWallet = {
                    address: 'rEnvironmentWallet',
                    classicAddress: 'rEnvironmentWallet',
               };

               const config = {
                    ...baseConfig,
                    preFetchedEnv: {
                         ...mockEnv,
                         wallet: environmentWallet,
                    },
               };

               await service.executeAmmTx('createAMM', config as any);

               expect(ammTransactionBuilderServiceMock.buildCreateAmmTx).toHaveBeenCalledWith(environmentWallet, config.amm, config.preFetchedEnv);
          });

          it('should return an error for an unknown transaction type', async () => {
               const result = await service.executeAmmTx('unknown' as any, baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Unknown AMM transaction type: unknown');
               expect(result.validationError).toBeFalse();
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });

          it('should return an error when a transaction builder throws', async () => {
               ammTransactionBuilderServiceMock.buildCreateAmmTx.and.throwError('Builder failed');

               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Builder failed');
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });
     });

     describe('executeAmmTx - AMM pool lookup', () => {
          const poolOperationTypes = ['withdrawalFromAMM', 'clawbackFromAMM', 'deleteAMM', 'swapViaAMM', 'bidAMM', 'voteAMM'];

          poolOperationTypes.forEach((type: any) => {
               it(`should look up the selected AMM pool for ${type}`, async () => {
                    const result = await service.executeAmmTx(type, baseConfig as any);

                    expect(result.success).toBeTrue();
                    expect(xrplServiceMock.getAMMInfo).toHaveBeenCalledWith(mockClient, { currency: 'USD', issuer: 'rIssuer1' }, { currency: 'XRP' }, type === 'withdrawalFromAMM' ? mockWallet.classicAddress : undefined, 'validated');
               });
          });

          it('should return a validation error when the AMM pool does not exist', async () => {
               xrplServiceMock.getAMMInfo.and.resolveTo({
                    result: {},
               });

               const result = await service.executeAmmTx('deleteAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('AMM pool not found for this asset pair.');
               expect(result.validationError).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildDeleteAmmTx).not.toHaveBeenCalled();
          });

          it('should return a validation error when the AMM response is undefined', async () => {
               xrplServiceMock.getAMMInfo.and.resolveTo(undefined);

               const result = await service.executeAmmTx('swapViaAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('AMM pool not found for this asset pair.');
               expect(result.validationError).toBeTrue();
          });

          it('should return a validation error when the AMM response is an empty array', async () => {
               xrplServiceMock.getAMMInfo.and.resolveTo([]);

               const result = await service.executeAmmTx('voteAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('AMM pool not found for this asset pair.');
               expect(result.validationError).toBeTrue();
          });

          it('should return a validation error when pool lookup throws', async () => {
               xrplServiceMock.getAMMInfo.and.rejectWith(new Error('Pool lookup failed'));

               const result = await service.executeAmmTx('clawbackFromAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Failed to load AMM pool for this asset pair.');
               expect(result.validationError).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildClawbackFromAmmTx).not.toHaveBeenCalled();
          });

          it('should return an error when a withdrawal has no LP token information', async () => {
               xrplServiceMock.getAMMInfo.and.resolveTo({
                    result: {
                         amm: {
                              account: 'rAMMAccount',
                         },
                    },
               });

               const result = await service.executeAmmTx('withdrawalFromAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('No LP token balance found for this account in the selected AMM pool.');
               expect(result.validationError).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildWithdrawFromAmmTx).not.toHaveBeenCalled();
          });

          it('should not require LP token information for non-withdrawal pool operations', async () => {
               xrplServiceMock.getAMMInfo.and.resolveTo({
                    result: {
                         amm: {
                              account: 'rAMMAccount',
                         },
                    },
               });

               const result = await service.executeAmmTx('deleteAMM', baseConfig as any);

               expect(result.success).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildDeleteAmmTx).toHaveBeenCalled();
          });

          it('should not require an LP token balance for swap operations', async () => {
               xrplServiceMock.getAMMInfo.and.resolveTo({
                    result: {
                         amm: {
                              account: 'rAMMAccount',
                         },
                    },
               });

               const result = await service.executeAmmTx('swapViaAMM', baseConfig as any);

               expect(result.success).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildSwapViaAmmTx).toHaveBeenCalled();
          });
     });

     describe('executeAmmTx - withdrawal LP token validation', () => {
          it('should allow a withdrawal equal to the available LP token balance', async () => {
               const config = {
                    ...baseConfig,
                    amm: {
                         ...mockAmm,
                         withdrawlLpTokenFromPoolField: '1,000',
                    },
               };

               const result = await service.executeAmmTx('withdrawalFromAMM', config as any);

               expect(result.success).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildWithdrawFromAmmTx).toHaveBeenCalled();
          });

          it('should allow a withdrawal smaller than the available LP token balance', async () => {
               const result = await service.executeAmmTx('withdrawalFromAMM', baseConfig as any);

               expect(result.success).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildWithdrawFromAmmTx).toHaveBeenCalled();
          });

          it('should reject a withdrawal larger than the available LP token balance', async () => {
               const config = {
                    ...baseConfig,
                    amm: {
                         ...mockAmm,
                         withdrawlLpTokenFromPoolField: '1001',
                    },
               };

               const result = await service.executeAmmTx('withdrawalFromAMM', config as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Insufficient LP token balance. Available: 1000');
               expect(result.validationError).toBeTrue();
               expect(ammTransactionBuilderServiceMock.buildWithdrawFromAmmTx).not.toHaveBeenCalled();
          });

          it('should reject a withdrawal when the LP token balance is not a number', async () => {
               xrplServiceMock.getAMMInfo.and.resolveTo({
                    result: {
                         amm: {
                              account: 'rAMMAccount',
                              lp_token: {
                                   currency: 'LP_TOKEN',
                                   issuer: 'rLPIssuer',
                                   value: 'invalid',
                              },
                         },
                    },
               });

               const result = await service.executeAmmTx('withdrawalFromAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Unable to determine LP token balance for this account.');
               expect(result.validationError).toBeTrue();
          });

          it('should reject a negative LP token balance', async () => {
               xrplServiceMock.getAMMInfo.and.resolveTo({
                    result: {
                         amm: {
                              account: 'rAMMAccount',
                              lp_token: {
                                   currency: 'LP_TOKEN',
                                   issuer: 'rLPIssuer',
                                   value: '-1',
                              },
                         },
                    },
               });

               const result = await service.executeAmmTx('withdrawalFromAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Unable to determine LP token balance for this account.');
          });

          it('should allow a zero LP token balance through balance validation when the requested amount is positive', async () => {
               xrplServiceMock.getAMMInfo.and.resolveTo({
                    result: {
                         amm: {
                              account: 'rAMMAccount',
                              lp_token: {
                                   currency: 'LP_TOKEN',
                                   issuer: 'rLPIssuer',
                                   value: '0',
                              },
                         },
                    },
               });

               const result = await service.executeAmmTx('withdrawalFromAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Insufficient LP token balance. Available: 0');
          });

          ['', '   ', '0', '0.0', '-1', 'invalid', 'Infinity'].forEach(amount => {
               it(`should reject an invalid withdrawal amount: "${amount}"`, async () => {
                    const config = {
                         ...baseConfig,
                         amm: {
                              ...mockAmm,
                              withdrawlLpTokenFromPoolField: amount,
                         },
                    };

                    const result = await service.executeAmmTx('withdrawalFromAMM', config as any);

                    expect(result.success).toBeFalse();
                    expect(result.error).toBe('LP token amount must be a positive number.');
                    expect(result.validationError).toBeTrue();
                    expect(ammTransactionBuilderServiceMock.buildWithdrawFromAmmTx).not.toHaveBeenCalled();
               });
          });
     });

     describe('executeAmmTx - optional transaction fields', () => {
          it('should set optional transaction fields before checking the balance', async () => {
               await service.executeAmmTx('createAMM', baseConfig as any);

               expect(transactionOptionalFieldsServiceMock.setTxOptionalFields).toHaveBeenCalledWith(mockClient, mockTx, mockWallet, baseConfig.amm, 'createAMM', baseConfig.txOptions);

               expect(transactionOptionalFieldsServiceMock.setTxOptionalFields).toHaveBeenCalledBefore(sufficentAccountBalanceServiceMock.checkXrpBalance);
          });

          it('should pass undefined transaction options when they are not supplied', async () => {
               const config = {
                    ...baseConfig,
                    txOptions: undefined,
               };

               await service.executeAmmTx('createAMM', config as any);

               expect(transactionOptionalFieldsServiceMock.setTxOptionalFields).toHaveBeenCalledWith(mockClient, mockTx, mockWallet, config.amm, 'createAMM', undefined);
          });

          it('should handle optional-field service errors', async () => {
               transactionOptionalFieldsServiceMock.setTxOptionalFields.and.rejectWith(new Error('Optional fields failed'));

               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Optional fields failed');
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
               expect(sufficentAccountBalanceServiceMock.checkXrpBalance).not.toHaveBeenCalled();
          });
     });

     describe('executeAmmTx - balance check', () => {
          it('should check the XRP balance using the prepared environment and transaction', async () => {
               await service.executeAmmTx('createAMM', baseConfig as any);

               expect(sufficentAccountBalanceServiceMock.checkXrpBalance).toHaveBeenCalledWith(mockEnv, mockTx, '0');
          });

          it('should return the balance-check error without submitting the transaction', async () => {
               sufficentAccountBalanceServiceMock.checkXrpBalance.and.resolveTo({
                    success: false,
                    error: 'Insufficient XRP balance',
               });

               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Insufficient XRP balance');
               expect(xrplTransactionOrchestratorServiceMock.executeTx).not.toHaveBeenCalled();
               expect(xrplTransactionServiceMock.waitForFinalOutcome).not.toHaveBeenCalled();
          });

          it('should return an undefined error when the balance service does not provide one', async () => {
               sufficentAccountBalanceServiceMock.checkXrpBalance.and.resolveTo({
                    success: false,
               });

               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBeUndefined();
          });

          it('should handle a balance-check rejection', async () => {
               sufficentAccountBalanceServiceMock.checkXrpBalance.and.rejectWith(new Error('Balance check failed'));

               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Balance check failed');
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });
     });

     describe('executeAmmTx - transaction execution', () => {
          it('should submit a transaction using the default submit mode', async () => {
               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeTrue();
               expect(result.hash).toBe(mockTxHash);

               expect(xrplTransactionOrchestratorServiceMock.executeTx).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                         client: mockClient,
                         wallet: mockEnv.wallet,
                         env: mockEnv,
                         mode: 'submit',
                         skipBalanceCheck: true,
                         ui: {
                              suppressIndividualFeedback: false,
                         },
                         buildTx: jasmine.any(Function),
                    })
               );

               const executeArgs = xrplTransactionOrchestratorServiceMock.executeTx.calls.mostRecent().args[0];
               expect(executeArgs.buildTx()).toBe(mockTx);
          });

          it('should pass multi-sign and regular-key options to the transaction orchestrator', async () => {
               const config = {
                    ...baseConfig,
                    account: {
                         multiSignAddress: 'rMultiSign',
                         multiSignSeeds: 'seed-one,seed-two',
                         regularKeyAddress: 'rRegularKey',
                         regularKeySeed: 'sRegularKey',
                    },
                    txOptions: {
                         isSimulateEnabled: false,
                         useMultiSign: true,
                         isRegularKeyAddress: true,
                    },
               };

               await service.executeAmmTx('createAMM', config as any);

               expect(xrplTransactionOrchestratorServiceMock.executeTx).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                         signing: {
                              useMultiSign: true,
                              multiSignAddress: 'rMultiSign',
                              multiSignSeeds: 'seed-one,seed-two',
                              isRegularKeyAddress: true,
                              regularKeySeed: 'sRegularKey',
                              regularKeyAddress: 'rRegularKey',
                         },
                    })
               );
          });

          it('should return the orchestrator error when transaction execution fails', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                    success: false,
                    error: 'Transaction submission failed',
               });

               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Transaction submission failed');
               expect(xrplTransactionServiceMock.waitForFinalOutcome).not.toHaveBeenCalled();
               expect(xrplTransactionServiceMock.processTxFinalResult).not.toHaveBeenCalled();
          });

          it('should return an undefined error when the orchestrator does not provide one', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                    success: false,
               });

               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBeUndefined();
          });

          it('should handle an orchestrator rejection', async () => {
               xrplTransactionOrchestratorServiceMock.executeTx.and.rejectWith(new Error('Submission service failed'));

               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Submission service failed');
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });

          it('should wait for the final validated outcome after successful submission', async () => {
               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeTrue();
               expect(xrplTransactionServiceMock.waitForFinalOutcome).toHaveBeenCalledWith(mockClient, mockTxHash, mockTx.LastLedgerSequence);
          });

          it('should set the final transaction result signal', async () => {
               const finalResult = {
                    validated: true,
                    meta: {
                         TransactionResult: 'tesSUCCESS',
                    },
               };

               xrplTransactionServiceMock.waitForFinalOutcome.and.resolveTo(finalResult);

               await service.executeAmmTx('createAMM', baseConfig as any);

               expect(txUiServiceMock.setTxResultSignal).toHaveBeenCalledWith(finalResult);
          });

          it('should process the final transaction result with the appropriate success message', async () => {
               const finalResult = {
                    validated: true,
                    meta: {
                         TransactionResult: 'tesSUCCESS',
                    },
               };

               xrplTransactionServiceMock.waitForFinalOutcome.and.resolveTo(finalResult);

               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeTrue();
               expect(xrplTransactionServiceMock.processTxFinalResult).toHaveBeenCalledWith(finalResult, 'AMM created successfully!', {
                    success: true,
                    hash: mockTxHash,
               });
          });

          it('should handle an error while waiting for the final outcome', async () => {
               xrplTransactionServiceMock.waitForFinalOutcome.and.rejectWith(new Error('Final outcome unavailable'));

               const result = await service.executeAmmTx('createAMM', baseConfig as any);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Final outcome unavailable');
               expect(xrplTransactionServiceMock.processTxError).toHaveBeenCalled();
          });
     });

     describe('executeAmmTx - simulation mode', () => {
          it('should execute a transaction in simulation mode when enabled', async () => {
               const config = {
                    ...baseConfig,
                    txOptions: {
                         isSimulateEnabled: true,
                    },
               };

               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                    success: true,
                    mode: 'simulate',
                    hash: mockTxHash,
               });

               const result = await service.executeAmmTx('createAMM', config as any);

               expect(result.success).toBeTrue();
               expect(result.hash).toBe(mockTxHash);
               expect(xrplTransactionOrchestratorServiceMock.executeTx).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                         mode: 'simulate',
                    })
               );
               expect(toastServiceMock.success).toHaveBeenCalledWith('Simulated AMM Create successfully!', AppConstants.TOAST.SUCCESS, false, mockTxHash, 'https://testnet.xrpl.org/tx/');
               expect(xrplTransactionServiceMock.waitForFinalOutcome).not.toHaveBeenCalled();
               expect(xrplTransactionServiceMock.processTxFinalResult).not.toHaveBeenCalled();
          });

          [
               ['createAMM', 'Simulated AMM Create successfully!'],
               ['depositToAMM', 'Simulated AMM Deposit successfully!'],
               ['withdrawalFromAMM', 'Simulated AMM Withdraw successfully!'],
               ['clawbackFromAMM', 'Simulated AMM Clawback successfully!'],
               ['swapViaAMM', 'Simulated AMM Swap successfully!'],
               ['voteAMM', 'Simulated AMM Vote successfully!'],
               ['bidAMM', 'Simulated AMM Bid successfully!'],
               ['deleteAMM', 'Simulated AMM Delete successfully!'],
          ].forEach(([type, message]: string[]) => {
               it(`should display the correct simulation message for ${type}`, async () => {
                    const config = {
                         ...baseConfig,
                         txOptions: {
                              isSimulateEnabled: true,
                         },
                    };

                    xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                         success: true,
                         mode: 'simulate',
                         hash: mockTxHash,
                    });

                    await service.executeAmmTx(type as any, config as any);

                    expect(toastServiceMock.success).toHaveBeenCalledWith(message, AppConstants.TOAST.SUCCESS, false, mockTxHash, 'https://testnet.xrpl.org/tx/');
               });
          });

          it('should use the default simulation message for an unknown type', () => {
               expect((service as any).getSimulationMessage('unknown')).toBe('Simulated transaction successfully!');
          });
     });

     describe('executeAmmTx - transaction success messages', () => {
          [
               ['createAMM', 'AMM created successfully!'],
               ['depositToAMM', 'Deposited to AMM successfully!'],
               ['withdrawalFromAMM', 'Withdrew from AMM successfully!'],
               ['clawbackFromAMM', 'Clawback from AMM successful!'],
               ['swapViaAMM', 'Swap via AMM successful!'],
               ['voteAMM', 'Voted on AMM successfully!'],
               ['bidAMM', 'Bid on AMM successfully!'],
               ['deleteAMM', 'AMM deleted successfully!'],
          ].forEach(([type, message]: string[]) => {
               it(`should use the correct final success message for ${type}`, async () => {
                    const result = await service.executeAmmTx(type as any, baseConfig as any);

                    expect(result.success).toBeTrue();
                    expect(xrplTransactionServiceMock.processTxFinalResult).toHaveBeenCalledWith(jasmine.any(Object), message, {
                         success: true,
                         hash: mockTxHash,
                    });
               });
          });

          it('should use the default success message for an unknown type', () => {
               expect((service as any).getSuccessMessage('unknown')).toBe('Transaction successful!');
          });
     });

     describe('executeAmmTx - UI state handling', () => {
          it('should reset the transaction UI to idle before starting', async () => {
               await service.executeAmmTx('createAMM', baseConfig as any);

               expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();
          });

          it('should clear transaction options and messages before starting', async () => {
               await service.executeAmmTx('createAMM', baseConfig as any);

               expect(txUiServiceMock.clearAllOptionsAndMessages).toHaveBeenCalled();
          });

          it('should reset the transaction UI to idle after a successful submission', async () => {
               await service.executeAmmTx('createAMM', baseConfig as any);

               expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalledTimes(2);
          });

          it('should reset the transaction UI to idle after a simulation', async () => {
               const config = {
                    ...baseConfig,
                    txOptions: {
                         isSimulateEnabled: true,
                    },
               };

               xrplTransactionOrchestratorServiceMock.executeTx.and.resolveTo({
                    success: true,
                    mode: 'simulate',
                    hash: mockTxHash,
               });

               await service.executeAmmTx('createAMM', config as any);

               // One reset at the start, one in the simulation branch, and one in finally.
               expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalledTimes(3);
          });

          it('should reset the transaction UI to idle when validation fails', async () => {
               validatorMock.validate.and.resolveTo(['Validation failed']);

               await service.executeAmmTx('createAMM', baseConfig as any);

               expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();
          });

          it('should reset the transaction UI to idle when an exception is thrown', async () => {
               ammTransactionBuilderServiceMock.buildCreateAmmTx.and.throwError('Builder failed');

               await service.executeAmmTx('createAMM', baseConfig as any);

               expect(txUiServiceMock.resetCurrentStepToIdle).toHaveBeenCalled();
          });
     });

     describe('getSimulationMessage', () => {
          it('should return the correct message for createAMM', () => {
               expect((service as any).getSimulationMessage('createAMM')).toBe('Simulated AMM Create successfully!');
          });

          it('should return the correct message for depositToAMM', () => {
               expect((service as any).getSimulationMessage('depositToAMM')).toBe('Simulated AMM Deposit successfully!');
          });

          it('should return the correct message for withdrawalFromAMM', () => {
               expect((service as any).getSimulationMessage('withdrawalFromAMM')).toBe('Simulated AMM Withdraw successfully!');
          });

          it('should return the correct message for clawbackFromAMM', () => {
               expect((service as any).getSimulationMessage('clawbackFromAMM')).toBe('Simulated AMM Clawback successfully!');
          });

          it('should return the correct message for swapViaAMM', () => {
               expect((service as any).getSimulationMessage('swapViaAMM')).toBe('Simulated AMM Swap successfully!');
          });

          it('should return the correct message for voteAMM', () => {
               expect((service as any).getSimulationMessage('voteAMM')).toBe('Simulated AMM Vote successfully!');
          });

          it('should return the correct message for bidAMM', () => {
               expect((service as any).getSimulationMessage('bidAMM')).toBe('Simulated AMM Bid successfully!');
          });

          it('should return the correct message for deleteAMM', () => {
               expect((service as any).getSimulationMessage('deleteAMM')).toBe('Simulated AMM Delete successfully!');
          });

          it('should return the default message for an unknown type', () => {
               expect((service as any).getSimulationMessage('unknown')).toBe('Simulated transaction successfully!');
          });
     });

     describe('getSuccessMessage', () => {
          it('should return the correct message for createAMM', () => {
               expect((service as any).getSuccessMessage('createAMM')).toBe('AMM created successfully!');
          });

          it('should return the correct message for depositToAMM', () => {
               expect((service as any).getSuccessMessage('depositToAMM')).toBe('Deposited to AMM successfully!');
          });

          it('should return the correct message for withdrawalFromAMM', () => {
               expect((service as any).getSuccessMessage('withdrawalFromAMM')).toBe('Withdrew from AMM successfully!');
          });

          it('should return the correct message for clawbackFromAMM', () => {
               expect((service as any).getSuccessMessage('clawbackFromAMM')).toBe('Clawback from AMM successful!');
          });

          it('should return the correct message for swapViaAMM', () => {
               expect((service as any).getSuccessMessage('swapViaAMM')).toBe('Swap via AMM successful!');
          });

          it('should return the correct message for voteAMM', () => {
               expect((service as any).getSuccessMessage('voteAMM')).toBe('Voted on AMM successfully!');
          });

          it('should return the correct message for bidAMM', () => {
               expect((service as any).getSuccessMessage('bidAMM')).toBe('Bid on AMM successfully!');
          });

          it('should return the correct message for deleteAMM', () => {
               expect((service as any).getSuccessMessage('deleteAMM')).toBe('AMM deleted successfully!');
          });

          it('should return the default message for an unknown type', () => {
               expect((service as any).getSuccessMessage('unknown')).toBe('Transaction successful!');
          });
     });
});
