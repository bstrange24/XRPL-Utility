import { TestBed } from '@angular/core/testing';
import * as xrpl from 'xrpl';

import { MptOrchestratorServiceService } from './mpt-orchestrator.service.service';

import { ToastService } from '../../utils/toast/toast.service';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { TransactionOptionalFieldsService } from '../../transaction-optional-fields/transaction-optional-fields.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { ValidationService } from '../../utils/validation/transaction-validation-rule.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { MptUtilService } from '../mpt-util/mpt-util.service';
import { AccountConfiguratorStoreService } from '../../account-configurator/account-configurator-store/account-configurator-store.service';
import { XrplTxOptionsStore } from '../../../components/shared/stores/xrpl-tx-options.store';
import { MptTransactionBuilderService } from '../mpt-transaction-builder/mpt-transaction-builder.service';
import { SufficentAccountBalanceService } from '../../utils/sufficent-account-balance/sufficent-account-balance.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { DelegatePermissionService } from '../../delegate/delegate-permission/delegate-permission.service';
import { AppConstants } from '../../../core/app.constants';

describe('MptOrchestratorServiceService', () => {
     let service: MptOrchestratorServiceService;

     let txEnvironment: jasmine.SpyObj<TxEnvironmentService>;
     let xrplTransaction: jasmine.SpyObj<XrplTransactionService>;
     let toast: jasmine.SpyObj<ToastService>;
     let txUi: jasmine.SpyObj<TransactionUiService>;
     let mptUtil: jasmine.SpyObj<MptUtilService>;
     let builder: jasmine.SpyObj<MptTransactionBuilderService>;
     let balance: jasmine.SpyObj<SufficentAccountBalanceService>;
     let optionalFields: jasmine.SpyObj<TransactionOptionalFieldsService>;
     let transactionOrchestrator: jasmine.SpyObj<XrplTransactionOrchestratorService>;
     let validator: jasmine.SpyObj<ValidationService>;
     let delegatePermission: jasmine.SpyObj<DelegatePermissionService>;

     let consoleErrorSpy: jasmine.Spy;

     const wallet = {
          classicAddress: 'rTestAddress1234567890',
          seed: 'test-seed',
     } as any;

     const delegateAddress = 'rDelegateAddress123456789';
     const delegatorAddress = 'rDelegatorAddress123456789';
     const issuanceId = '0000000000000000000000000000000000000000000000000000000000000001';

     const createTx = (transactionType = 'Payment'): any => ({
          TransactionType: transactionType,
          Account: wallet.classicAddress,
          Fee: '12',
          LastLedgerSequence: 1000,
     });

     const transactions: Record<string, any> = {
          createMpt: {
               ...createTx('MPTokenIssuanceCreate'),
               MaximumAmount: '1000',
               AssetScale: 2,
          },
          unauthorizeMpt: {
               ...createTx('MPTokenAuthorize'),
               MPTokenIssuanceID: issuanceId,
          },
          authorizeMpt: {
               ...createTx('MPTokenAuthorize'),
               MPTokenIssuanceID: issuanceId,
          },
          sendMpt: {
               ...createTx('Payment'),
               Destination: 'rDestination123456789',
               Amount: { mpt_issuance_id: issuanceId, value: '500' },
          },
          lockMpt: {
               ...createTx('MPTokenIssuanceSet'),
               MPTokenIssuanceID: issuanceId,
          },
          unlockMpt: {
               ...createTx('MPTokenIssuanceSet'),
               MPTokenIssuanceID: issuanceId,
          },
          updateMpt: {
               ...createTx('MPTokenIssuanceSet'),
               MPTokenIssuanceID: issuanceId,
          },
          clawbackMpt: {
               ...createTx('Clawback'),
               Holder: 'rHolder123456789',
               Amount: { mpt_issuance_id: issuanceId, value: '500' },
          },
          destroyMpt: {
               ...createTx('MPTokenIssuanceDestroy'),
               MPTokenIssuanceID: issuanceId,
          },
     };

     const createMpt = (overrides: any = {}): any => ({
          tokenCount: 1000,
          amount: '500',
          assetScale: 2,
          assetScaleCache: new Map(),
          metaData: 'test',
          mptIssuanceId: issuanceId,
          authAction: 'authorize',
          lockAction: 'lock',
          metadataError: '',
          canLock: false,
          isRequireAuth: false,
          canEscrow: false,
          canTrade: false,
          canTransfer: false,
          canClawback: false,
          canHoldConfidentialBalance: false,
          totalFlagsValue: 0,
          totalFlagsHex: '0x0',
          existingMpts: [],
          xls89Template: {},
          destination: 'rDestination123456789',
          ...overrides,
     });

     const createEnv = (overrides: any = {}): any => ({
          client: {
               request: jasmine.createSpy('request').and.resolveTo({
                    result: {
                         node: {
                              AssetScale: 2,
                         },
                    },
               }),
          },
          accountInfo: { Balance: '1000000' },
          accountObjects: { result: { account_objects: [] } },
          fee: '12',
          ledgerInfo: { lastIndex: 1000 },
          serverInfo: {},
          wallet,
          ...overrides,
     });

     const createConfig = (overrides: any = {}): any => ({
          mpt: createMpt(),
          account: {
               multiSignAddress: undefined,
               multiSignSeeds: undefined,
               regularKeySeed: undefined,
               regularKeyAddress: undefined,
          },
          txOptions: {
               isSimulateEnabled: false,
               useMultiSign: false,
               isRegularKeyAddress: false,
          },
          wallet,
          ...overrides,
     });

     beforeEach(() => {
          txEnvironment = jasmine.createSpyObj('TxEnvironmentService', ['prepareTxEnvironment']);

          xrplTransaction = jasmine.createSpyObj('XrplTransactionService', ['waitForFinalOutcome', 'processTxFinalResult', 'processTxError']);

          toast = jasmine.createSpyObj('ToastService', ['success', 'error']);

          txUi = jasmine.createSpyObj('TransactionUiService', ['resetCurrentStepToIdle', 'clearAllOptionsAndMessages', 'setTxResultSignal', 'explorerUrl']);

          mptUtil = jasmine.createSpyObj('MptUtilService', ['getIssuerFromMptId']);

          builder = jasmine.createSpyObj('MptTransactionBuilderService', ['buildCreateMptTx', 'buildMptAuthorizeTransaction', 'buildMptSendTransaction', 'buildMptLockTransaction', 'buildMptUpdateTransaction', 'buildMptClawbackTransaction', 'buildMptDestroyTransaction']);

          balance = jasmine.createSpyObj('SufficentAccountBalanceService', ['checkXrpBalance']);

          optionalFields = jasmine.createSpyObj('TransactionOptionalFieldsService', ['setTxOptionalFields']);

          transactionOrchestrator = jasmine.createSpyObj('XrplTransactionOrchestratorService', ['executeTx']);

          validator = jasmine.createSpyObj('ValidationService', ['validate']);

          delegatePermission = jasmine.createSpyObj('DelegatePermissionService', ['validate']);

          txEnvironment.prepareTxEnvironment.and.resolveTo(createEnv());
          xrplTransaction.waitForFinalOutcome.and.resolveTo({
               meta: { TransactionResult: 'tesSUCCESS' },
          } as any);

          txUi.explorerUrl.and.returnValue('https://explorer.xrpl.org/');

          validator.validate.and.resolveTo([]);

          balance.checkXrpBalance.and.resolveTo({
               success: true,
               error: '',
          } as any);

          transactionOrchestrator.executeTx.and.resolveTo({
               success: true,
               hash: 'txHash123',
               mode: 'submit',
               tx: transactions['createMpt'],
               response: {},
          } as any);

          delegatePermission.validate.and.resolveTo(null as any);
          mptUtil.getIssuerFromMptId.and.returnValue(delegatorAddress);

          builder.buildCreateMptTx.and.returnValue(transactions['createMpt']);
          builder.buildMptAuthorizeTransaction.and.returnValue(transactions['authorizeMpt']);
          builder.buildMptSendTransaction.and.returnValue(transactions['sendMpt']);
          builder.buildMptLockTransaction.and.returnValue(transactions['lockMpt']);
          builder.buildMptUpdateTransaction.and.returnValue(transactions['updateMpt']);
          builder.buildMptClawbackTransaction.and.returnValue(transactions['clawbackMpt']);
          builder.buildMptDestroyTransaction.and.returnValue(transactions['destroyMpt']);

          consoleErrorSpy = spyOn(console, 'error');

          TestBed.configureTestingModule({
               providers: [
                    MptOrchestratorServiceService,
                    { provide: TxEnvironmentService, useValue: txEnvironment },
                    { provide: XrplTransactionService, useValue: xrplTransaction },
                    { provide: ToastService, useValue: toast },
                    { provide: TransactionUiService, useValue: txUi },
                    { provide: UtilsService, useValue: {} },
                    { provide: MptUtilService, useValue: mptUtil },
                    { provide: MptTransactionBuilderService, useValue: builder },
                    { provide: AccountConfiguratorStoreService, useValue: {} },
                    { provide: XrplTxOptionsStore, useValue: {} },
                    { provide: SufficentAccountBalanceService, useValue: balance },
                    { provide: TransactionOptionalFieldsService, useValue: optionalFields },
                    { provide: XrplTransactionOrchestratorService, useValue: transactionOrchestrator },
                    { provide: ValidationService, useValue: validator },
                    { provide: DelegatePermissionService, useValue: delegatePermission },
               ],
          });

          service = TestBed.inject(MptOrchestratorServiceService);
     });

     describe('executeMptTx', () => {
          it('resets the transaction UI before execution', async () => {
               await service.executeMptTx('createMpt', createConfig());

               expect(txUi.resetCurrentStepToIdle).toHaveBeenCalled();
               expect(txUi.clearAllOptionsAndMessages).toHaveBeenCalled();
          });

          it('prepares the transaction environment when one is not provided', async () => {
               await service.executeMptTx('createMpt', createConfig());

               expect(txEnvironment.prepareTxEnvironment).toHaveBeenCalledWith({
                    includeAccountInfo: true,
                    includeAccountObject: true,
                    includeFee: true,
                    includeLedgerInfo: true,
                    includeServerInfo: true,
               });
          });

          it('uses the prefetched environment when provided', async () => {
               const env = createEnv();

               await service.executeMptTx('createMpt', createConfig({ preFetchedEnv: env }));

               expect(txEnvironment.prepareTxEnvironment).not.toHaveBeenCalled();
          });

          it('uses the environment wallet when available', async () => {
               const envWallet = {
                    classicAddress: 'rEnvironmentWallet',
                    seed: 'environment-seed',
               };

               const env = createEnv({ wallet: envWallet });

               await service.executeMptTx('createMpt', createConfig({ preFetchedEnv: env }));

               expect(builder.buildCreateMptTx).toHaveBeenCalledWith(envWallet as any, env, jasmine.any(Object), jasmine.any(Object));

               expect(transactionOrchestrator.executeTx).toHaveBeenCalledWith(jasmine.objectContaining({ wallet: envWallet as any }));
          });

          it('falls back to the config wallet when the environment has no wallet', async () => {
               const env = createEnv({ wallet: undefined });

               await service.executeMptTx('createMpt', createConfig({ preFetchedEnv: env }));

               expect(builder.buildCreateMptTx).toHaveBeenCalledWith(wallet, env, jasmine.any(Object), jasmine.any(Object));
          });

          it('returns an error when account information is missing', async () => {
               const result = await service.executeMptTx('createMpt', createConfig({ preFetchedEnv: createEnv({ accountInfo: undefined }) }));

               expect(result).toEqual(
                    jasmine.objectContaining({
                         success: false,
                         error: 'Required network data missing',
                         validationError: false,
                    })
               );

               expect(builder.buildCreateMptTx).not.toHaveBeenCalled();
          });

          it('returns an error when the fee is missing', async () => {
               const result = await service.executeMptTx('createMpt', createConfig({ preFetchedEnv: createEnv({ fee: undefined }) }));

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Required network data missing');
          });

          it('returns an error when the ledger index is missing', async () => {
               const result = await service.executeMptTx(
                    'createMpt',
                    createConfig({
                         preFetchedEnv: createEnv({ ledgerInfo: { lastIndex: 0 } }),
                    })
               );

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Required network data missing');
          });

          it('builds the transaction before validation', async () => {
               await service.executeMptTx('createMpt', createConfig());

               expect(builder.buildCreateMptTx).toHaveBeenCalled();
               expect(validator.validate).toHaveBeenCalled();
          });

          it('passes the expected validation context', async () => {
               const env = createEnv();
               const config = createConfig({ preFetchedEnv: env });

               await service.executeMptTx('createMpt', config);

               expect(validator.validate).toHaveBeenCalledWith(
                    'createMpt',
                    jasmine.objectContaining({
                         inputs: jasmine.objectContaining({
                              tx: transactions['createMpt'],
                              env,
                              wallet,
                              account: config.account,
                              txOptions: config.txOptions,
                         }),
                         client: env.client,
                         accountInfo: env.accountInfo,
                         accountObjects: env.accountObjects,
                         fee: env.fee,
                         currentLedger: env.ledgerInfo.lastIndex,
                         serverInfo: env.serverInfo,
                    })
               );
          });

          it('returns validation errors without executing the transaction', async () => {
               validator.validate.and.resolveTo(['Invalid amount', 'Invalid destination']);

               const result = await service.executeMptTx('createMpt', createConfig());

               expect(result).toEqual({
                    success: false,
                    error: 'Invalid amount, Invalid destination',
                    validationError: true,
               });

               expect(optionalFields.setTxOptionalFields).not.toHaveBeenCalled();
               expect(transactionOrchestrator.executeTx).not.toHaveBeenCalled();
          });

          it('applies optional transaction fields after validation', async () => {
               await service.executeMptTx('createMpt', createConfig());

               expect(optionalFields.setTxOptionalFields).toHaveBeenCalledWith(jasmine.any(Object), transactions['createMpt'], wallet, jasmine.any(Object), 'createMpt', jasmine.any(Object));
          });

          it('checks XRP balance for a non-delegated transaction', async () => {
               await service.executeMptTx('createMpt', createConfig());

               expect(balance.checkXrpBalance).toHaveBeenCalledWith(jasmine.any(Object), transactions['createMpt'], '0');
          });

          it('returns an insufficient balance error', async () => {
               balance.checkXrpBalance.and.resolveTo({
                    success: false,
                    error: 'Insufficient XRP balance',
               } as any);

               const result = await service.executeMptTx('createMpt', createConfig());

               expect(result).toEqual({
                    success: false,
                    error: 'Insufficient XRP balance',
               });

               expect(transactionOrchestrator.executeTx).not.toHaveBeenCalled();
          });

          it('executes the transaction in submit mode by default', async () => {
               await service.executeMptTx('createMpt', createConfig());

               expect(transactionOrchestrator.executeTx).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                         mode: 'submit',
                         skipBalanceCheck: true,
                         ui: { suppressIndividualFeedback: false },
                    })
               );
          });

          it('passes the built transaction through buildTx', async () => {
               await service.executeMptTx('createMpt', createConfig());

               const args = transactionOrchestrator.executeTx.calls.mostRecent().args[0];

               expect((args.buildTx as () => any)()).toBe(transactions['createMpt']);
          });

          it('passes signing options to the transaction orchestrator', async () => {
               const config = createConfig({
                    account: {
                         multiSignAddress: 'rMultiSign',
                         multiSignSeeds: ['seed1', 'seed2'],
                         regularKeySeed: 'regular-seed',
                         regularKeyAddress: 'rRegularKey',
                    },
                    txOptions: {
                         isSimulateEnabled: false,
                         useMultiSign: true,
                         isRegularKeyAddress: true,
                    },
               });

               await service.executeMptTx('createMpt', config);

               expect(transactionOrchestrator.executeTx).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                         signing: {
                              useMultiSign: true,
                              multiSignAddress: 'rMultiSign',
                              multiSignSeeds: ['seed1', 'seed2'],
                              isRegularKeyAddress: true,
                              regularKeySeed: 'regular-seed',
                              regularKeyAddress: 'rRegularKey',
                         },
                    })
               );
          });

          it('returns the submission error when execution fails', async () => {
               transactionOrchestrator.executeTx.and.resolveTo({
                    success: false,
                    error: 'Submission failed',
                    mode: 'submit',
               } as any);

               const result = await service.executeMptTx('createMpt', createConfig());

               expect(result).toEqual({
                    success: false,
                    error: 'Submission failed',
               });

               expect(xrplTransaction.waitForFinalOutcome).not.toHaveBeenCalled();
          });

          it('waits for the final transaction outcome after successful submission', async () => {
               await service.executeMptTx('createMpt', createConfig());

               expect(xrplTransaction.waitForFinalOutcome).toHaveBeenCalledWith(jasmine.any(Object), 'txHash123', transactions['createMpt'].LastLedgerSequence);
          });

          it('sets the final transaction result signal', async () => {
               const finalResult = {
                    meta: { TransactionResult: 'tesSUCCESS' },
               };

               xrplTransaction.waitForFinalOutcome.and.resolveTo(finalResult as any);

               await service.executeMptTx('createMpt', createConfig());

               expect(txUi.setTxResultSignal).toHaveBeenCalledWith(finalResult);
          });

          it('processes the final result with the success message', async () => {
               await service.executeMptTx('createMpt', createConfig());

               expect(xrplTransaction.processTxFinalResult).toHaveBeenCalledWith(jasmine.any(Object), 'Successfully Created MPT with amount 1000', { success: true, hash: 'txHash123' });
          });

          it('returns the transaction and final result on success', async () => {
               const finalResult = {
                    meta: { TransactionResult: 'tesSUCCESS' },
               };

               xrplTransaction.waitForFinalOutcome.and.resolveTo(finalResult as any);

               const result = await service.executeMptTx('createMpt', createConfig());

               expect(result).toEqual({
                    success: true,
                    hash: 'txHash123',
                    tx: transactions['createMpt'],
                    finalResult,
               });
          });

          it('returns a failed result when an unexpected error is thrown', async () => {
               txEnvironment.prepareTxEnvironment.and.rejectWith(new Error('Network unavailable'));

               const result = await service.executeMptTx('createMpt', createConfig());

               expect(result).toEqual({
                    success: false,
                    error: 'Network unavailable',
                    validationError: false,
               });

               expect(xrplTransaction.processTxError).toHaveBeenCalledWith(jasmine.any(Error));

               expect(consoleErrorSpy).toHaveBeenCalled();
          });

          it('uses the fallback error message when an exception has no message', async () => {
               txEnvironment.prepareTxEnvironment.and.rejectWith({});

               const result = await service.executeMptTx('createMpt', createConfig());

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Unexpected error');
               expect(result.validationError).toBeFalse();
          });

          it('resets the UI in the finally block after success', async () => {
               await service.executeMptTx('createMpt', createConfig());

               expect(txUi.resetCurrentStepToIdle).toHaveBeenCalledTimes(2);
          });

          it('resets the UI in the finally block after validation failure', async () => {
               validator.validate.and.resolveTo(['Invalid transaction']);

               await service.executeMptTx('createMpt', createConfig());

               expect(txUi.resetCurrentStepToIdle).toHaveBeenCalledTimes(2);
          });

          it('resets the UI in the finally block after an exception', async () => {
               txEnvironment.prepareTxEnvironment.and.rejectWith(new Error('Network error'));

               await service.executeMptTx('createMpt', createConfig());

               expect(txUi.resetCurrentStepToIdle).toHaveBeenCalledTimes(2);
          });
     });

     describe('MPT transaction builders', () => {
          const builderCases: Array<{
               type: any;
               method: keyof MptTransactionBuilderService;
               tx: any;
               mptOverrides?: any;
          }> = [
               {
                    type: 'createMpt',
                    method: 'buildCreateMptTx',
                    tx: transactions['createMpt'],
               },
               {
                    type: 'unauthorizeMpt',
                    method: 'buildMptAuthorizeTransaction',
                    tx: transactions['unauthorizeMpt'],
               },
               {
                    type: 'authorizeMpt',
                    method: 'buildMptAuthorizeTransaction',
                    tx: transactions['authorizeMpt'],
               },
               {
                    type: 'sendMpt',
                    method: 'buildMptSendTransaction',
                    tx: transactions['sendMpt'],
               },
               {
                    type: 'lockMpt',
                    method: 'buildMptLockTransaction',
                    tx: transactions['lockMpt'],
               },
               {
                    type: 'unlockMpt',
                    method: 'buildMptLockTransaction',
                    tx: transactions['unlockMpt'],
               },
               {
                    type: 'updateMpt',
                    method: 'buildMptUpdateTransaction',
                    tx: transactions['updateMpt'],
               },
               {
                    type: 'clawbackMpt',
                    method: 'buildMptClawbackTransaction',
                    tx: transactions['clawbackMpt'],
               },
               {
                    type: 'destroyMpt',
                    method: 'buildMptDestroyTransaction',
                    tx: transactions['destroyMpt'],
               },
          ];

          for (const testCase of builderCases) {
               it(`builds the correct transaction for ${testCase.type}`, async () => {
                    const result = await service.executeMptTx(
                         testCase.type,
                         createConfig({
                              mpt: createMpt(testCase.mptOverrides),
                         })
                    );

                    expect(result.success).toBeTrue();
                    expect((builder as any)[testCase.method]).toHaveBeenCalled();
               });
          }

          it('passes the normalized MPT object to the builder', async () => {
               const config = createConfig({
                    mpt: createMpt({
                         delegatorAddress: '  ',
                    }),
               });

               await service.executeMptTx('sendMpt', config);

               const builderArgs = builder.buildMptSendTransaction.calls.mostRecent().args;

               expect(builderArgs[2].delegatorAddress).toBe('');
          });

          it('passes the original MPT object values to the builder', async () => {
               const mpt = createMpt({
                    tokenCount: 250,
                    mptIssuanceId: 'test-issuance',
               });

               await service.executeMptTx('createMpt', createConfig({ mpt }));

               expect(builder.buildCreateMptTx.calls.mostRecent().args[2]).toEqual(
                    jasmine.objectContaining({
                         tokenCount: 250,
                         mptIssuanceId: 'test-issuance',
                    })
               );
          });
     });

     describe('simulation', () => {
          beforeEach(() => {
               transactionOrchestrator.executeTx.and.resolveTo({
                    success: true,
                    hash: 'simulation-hash',
                    mode: 'simulate',
               } as any);
          });

          it('uses simulate mode when simulation is enabled', async () => {
               await service.executeMptTx(
                    'createMpt',
                    createConfig({
                         txOptions: { isSimulateEnabled: true },
                    })
               );

               expect(transactionOrchestrator.executeTx).toHaveBeenCalledWith(jasmine.objectContaining({ mode: 'simulate' }));
          });

          it('returns simulation success without waiting for final validation', async () => {
               const result = await service.executeMptTx(
                    'createMpt',
                    createConfig({
                         txOptions: { isSimulateEnabled: true },
                    })
               );

               expect(result).toEqual({
                    success: true,
                    hash: 'simulation-hash',
               });

               expect(xrplTransaction.waitForFinalOutcome).not.toHaveBeenCalled();
               expect(xrplTransaction.processTxFinalResult).not.toHaveBeenCalled();
          });

          it('shows the simulation toast with the explorer URL', async () => {
               await service.executeMptTx(
                    'createMpt',
                    createConfig({
                         txOptions: { isSimulateEnabled: true },
                    })
               );

               expect(toast.success).toHaveBeenCalledWith('Simulated Creating MPT of 1000 ', AppConstants.TOAST.SUCCESS, false, 'simulation-hash', 'https://explorer.xrpl.org/tx/');
          });

          it('resets the UI when simulation succeeds', async () => {
               await service.executeMptTx(
                    'createMpt',
                    createConfig({
                         txOptions: { isSimulateEnabled: true },
                    })
               );

               expect(txUi.resetCurrentStepToIdle).toHaveBeenCalled();
          });
     });

     describe('simulation messages', () => {
          const cases: Array<{
               type: any;
               mpt: any;
               message: string;
          }> = [
               {
                    type: 'createMpt',
                    mpt: { tokenCount: 100 },
                    message: 'Simulated Creating MPT of 100 ',
               },
               {
                    type: 'unauthorizeMpt',
                    mpt: { mptIssuanceId: 'issuance-1' },
                    message: 'Simulated Unauthorizing MPT of issuance-1',
               },
               {
                    type: 'authorizeMpt',
                    mpt: { mptIssuanceId: 'issuance-1' },
                    message: 'Simulated Authorizing MPT of issuance-1',
               },
               {
                    type: 'sendMpt',
                    mpt: { amount: '25' },
                    message: 'Simulated Sending MPT of 25',
               },
               {
                    type: 'lockMpt',
                    mpt: { mptIssuanceId: 'issuance-1' },
                    message: 'Simulated Locking MPT of issuance-1',
               },
               {
                    type: 'unlockMpt',
                    mpt: { mptIssuanceId: 'issuance-1' },
                    message: 'Simulated Unlocking MPT of issuance-1 ',
               },
               {
                    type: 'updateMpt',
                    mpt: { mptIssuanceId: 'issuance-1' },
                    message: 'Simulated Updating MPT of issuance-1 ',
               },
               {
                    type: 'clawbackMpt',
                    mpt: { amount: '25' },
                    message: 'Simulated Clawback MPT of 25',
               },
               {
                    type: 'destroyMpt',
                    mpt: { amount: '25' },
                    message: 'Simulated Destroy MPT of 25',
               },
          ];

          for (const testCase of cases) {
               it(`shows the correct simulation message for ${testCase.type}`, () => {
                    service.handleSimulationSuccess(testCase.type, testCase.mpt, 'test-hash');

                    expect(toast.success).toHaveBeenCalledWith(testCase.message, AppConstants.TOAST.SUCCESS, false, 'test-hash', 'https://explorer.xrpl.org/tx/');
               });
          }
     });

     describe('success messages', () => {
          const cases: Array<{
               type: any;
               mpt: any;
               message: string;
          }> = [
               {
                    type: 'createMpt',
                    mpt: { tokenCount: 100 },
                    message: 'Successfully Created MPT with amount 100',
               },
               {
                    type: 'unauthorizeMpt',
                    mpt: { mptIssuanceId: 'issuance-1' },
                    message: 'Successfully Unauthorizing MPT with amount issuance-1',
               },
               {
                    type: 'authorizeMpt',
                    mpt: { mptIssuanceId: 'issuance-1' },
                    message: 'Successfully Authorized MPT with amount issuance-1',
               },
               {
                    type: 'sendMpt',
                    mpt: { amount: '25' },
                    message: 'Successfully Sent MPT with amount 25',
               },
               {
                    type: 'lockMpt',
                    mpt: { mptIssuanceId: 'issuance-1' },
                    message: 'Successfully Locked MPT with amount issuance-1',
               },
               {
                    type: 'unlockMpt',
                    mpt: { mptIssuanceId: 'issuance-1' },
                    message: 'Successfully Unlocked MPT with amount issuance-1 ',
               },
               {
                    type: 'updateMpt',
                    mpt: { mptIssuanceId: 'issuance-1' },
                    message: 'Successfully Updated MPT issuance-1',
               },
               {
                    type: 'clawbackMpt',
                    mpt: { amount: '25' },
                    message: 'Successfully Clawbacked MPT with amount 25',
               },
               {
                    type: 'destroyMpt',
                    mpt: { amount: '25' },
                    message: 'Successfully Destroyed MPT with amount 25',
               },
          ];

          for (const testCase of cases) {
               it(`uses the correct final success message for ${testCase.type}`, async () => {
                    transactionOrchestrator.executeTx.and.resolveTo({
                         success: true,
                         hash: 'test-hash',
                         mode: 'submit',
                    } as any);

                    await service.executeMptTx(testCase.type, createConfig({ mpt: createMpt(testCase.mpt) }));

                    expect(xrplTransaction.processTxFinalResult).toHaveBeenCalledWith(jasmine.any(Object), testCase.message, { success: true, hash: 'test-hash' });
               });
          }
     });

     describe('handleSimulationSuccess', () => {
          it('returns success and the hash', () => {
               const result = service.handleSimulationSuccess('createMpt', { tokenCount: 100 }, 'simulation-hash');

               expect(result).toEqual({
                    success: true,
                    hash: 'simulation-hash',
               });
          });

          it('returns success when no hash is supplied', () => {
               const result = service.handleSimulationSuccess('createMpt', { tokenCount: 100 });

               expect(result).toEqual({
                    success: true,
                    hash: undefined,
               });
          });

          it('resets the UI before showing the toast', () => {
               service.handleSimulationSuccess('sendMpt', { amount: '10' }, 'simulation-hash');

               expect(txUi.resetCurrentStepToIdle).toHaveBeenCalled();
               expect(toast.success).toHaveBeenCalled();
          });

          it('uses the correct message for each transaction type', () => {
               const cases: Array<{ type: any; mpt: any; message: string }> = [
                    { type: 'createMpt', mpt: { tokenCount: 10 }, message: 'Simulated Creating MPT of 10 ' },
                    { type: 'unauthorizeMpt', mpt: { mptIssuanceId: 'id' }, message: 'Simulated Unauthorizing MPT of id' },
                    { type: 'authorizeMpt', mpt: { mptIssuanceId: 'id' }, message: 'Simulated Authorizing MPT of id' },
                    { type: 'sendMpt', mpt: { amount: '10' }, message: 'Simulated Sending MPT of 10' },
                    { type: 'lockMpt', mpt: { mptIssuanceId: 'id' }, message: 'Simulated Locking MPT of id' },
                    { type: 'unlockMpt', mpt: { mptIssuanceId: 'id' }, message: 'Simulated Unlocking MPT of id ' },
                    { type: 'updateMpt', mpt: { mptIssuanceId: 'id' }, message: 'Simulated Updating MPT of id ' },
                    { type: 'clawbackMpt', mpt: { amount: '10' }, message: 'Simulated Clawback MPT of 10' },
                    { type: 'destroyMpt', mpt: { amount: '10' }, message: 'Simulated Destroy MPT of 10' },
               ];

               for (const testCase of cases) {
                    toast.success.calls.reset();

                    service.handleSimulationSuccess(testCase.type, testCase.mpt);

                    expect(toast.success).toHaveBeenCalledWith(testCase.message, AppConstants.TOAST.SUCCESS, false, undefined, 'https://explorer.xrpl.org/tx/');
               }
          });
     });

     describe('delegation', () => {
          let isValidAddressSpy: jasmine.Spy;

          beforeEach(() => {
               isValidAddressSpy = spyOn(xrpl, 'isValidAddress').and.returnValue(true);
          });

          const delegatedConfig = (type: string, overrides: any = {}): any => {
               const mpt = createMpt({
                    delegatorAddress,
                    mptIssuanceId: issuanceId,
                    destination: 'rDestination123456789',
                    assetScale: 2,
                    assetScaleCache: new Map(),
                    ...overrides,
               });

               return createConfig({ mpt });
          };

          it('does not prepare delegation when no delegator is provided', async () => {
               await service.executeMptTx('sendMpt', createConfig({ mpt: createMpt({ delegatorAddress: '' }) }));

               expect(delegatePermission.validate).not.toHaveBeenCalled();
               expect(balance.checkXrpBalance).toHaveBeenCalled();
          });

          it('trims the delegator address before preparing delegation', async () => {
               const config = delegatedConfig('sendMpt', {
                    delegatorAddress: `  ${delegatorAddress}  `,
               });

               await service.executeMptTx('sendMpt', config);

               expect(delegatePermission.validate).toHaveBeenCalledWith(jasmine.any(Object), delegatorAddress, wallet.classicAddress, ['PaymentMint']);
          });

          it('ignores the delegator field for createMpt', async () => {
               await service.executeMptTx('createMpt', delegatedConfig('createMpt'));

               expect(delegatePermission.validate).not.toHaveBeenCalled();
               expect(balance.checkXrpBalance).toHaveBeenCalled();
          });

          it('ignores the delegator field for authorizeMpt', async () => {
               await service.executeMptTx('authorizeMpt', delegatedConfig('authorizeMpt'));

               expect(delegatePermission.validate).not.toHaveBeenCalled();
          });

          it('ignores the delegator field for unauthorizeMpt', async () => {
               await service.executeMptTx('unauthorizeMpt', delegatedConfig('unauthorizeMpt'));

               expect(delegatePermission.validate).not.toHaveBeenCalled();
          });

          it('ignores the delegator field for updateMpt', async () => {
               await service.executeMptTx('updateMpt', delegatedConfig('updateMpt'));

               expect(delegatePermission.validate).not.toHaveBeenCalled();
          });

          it('ignores the delegator field for clawbackMpt', async () => {
               await service.executeMptTx('clawbackMpt', delegatedConfig('clawbackMpt'));

               expect(delegatePermission.validate).not.toHaveBeenCalled();
          });

          it('ignores the delegator field for destroyMpt', async () => {
               await service.executeMptTx('destroyMpt', delegatedConfig('destroyMpt'));

               expect(delegatePermission.validate).not.toHaveBeenCalled();
          });

          it('rejects an invalid delegator address', async () => {
               isValidAddressSpy.and.returnValue(false);

               const result = await service.executeMptTx('sendMpt', delegatedConfig('sendMpt'));

               expect(result).toEqual({
                    success: false,
                    error: 'Delegator must be a valid address different from the selected wallet.',
                    validationError: true,
               });

               expect(delegatePermission.validate).not.toHaveBeenCalled();
               expect(transactionOrchestrator.executeTx).not.toHaveBeenCalled();
          });

          it('rejects when the delegator is the selected wallet', async () => {
               const result = await service.executeMptTx(
                    'sendMpt',
                    delegatedConfig('sendMpt', {
                         delegatorAddress: wallet.classicAddress,
                    })
               );

               expect(result.success).toBeFalse();
               expect(result.validationError).toBeTrue();
               expect(result.error).toBe('Delegator must be a valid address different from the selected wallet.');
          });

          it('rejects an invalid MPT issuance ID', async () => {
               mptUtil.getIssuerFromMptId.and.returnValue('');

               const result = await service.executeMptTx('sendMpt', delegatedConfig('sendMpt'));

               expect(result).toEqual({
                    success: false,
                    error: 'MPT Issuance ID is invalid.',
                    validationError: true,
               });

               expect(delegatePermission.validate).not.toHaveBeenCalled();
          });

          it('requires PaymentMint when the delegator is the MPT issuer', async () => {
               mptUtil.getIssuerFromMptId.and.returnValue(delegatorAddress);

               await service.executeMptTx('sendMpt', delegatedConfig('sendMpt'));

               expect(delegatePermission.validate).toHaveBeenCalledWith(jasmine.any(Object), delegatorAddress, wallet.classicAddress, ['PaymentMint']);
          });

          it('requires PaymentBurn when the destination is the MPT issuer', async () => {
               mptUtil.getIssuerFromMptId.and.returnValue('rIssuerAddress');

               await service.executeMptTx(
                    'sendMpt',
                    delegatedConfig('sendMpt', {
                         destination: 'rIssuerAddress',
                    })
               );

               expect(delegatePermission.validate).toHaveBeenCalledWith(jasmine.any(Object), delegatorAddress, wallet.classicAddress, ['PaymentBurn']);
          });

          it('rejects a delegated payment when neither delegator nor destination is the issuer', async () => {
               mptUtil.getIssuerFromMptId.and.returnValue('rOtherIssuer');

               const result = await service.executeMptTx('sendMpt', delegatedConfig('sendMpt'));

               expect(result).toEqual({
                    success: false,
                    error: 'A delegated MPT payment must mint (delegator is the issuer) or burn (destination is the issuer).',
                    validationError: true,
               });

               expect(delegatePermission.validate).not.toHaveBeenCalled();
          });

          it('loads the MPT asset scale when it is not available or cached', async () => {
               mptUtil.getIssuerFromMptId.and.returnValue(delegatorAddress);

               const env = createEnv();
               const mpt = createMpt({
                    delegatorAddress,
                    assetScale: undefined,
                    assetScaleCache: new Map(),
               });

               await service.executeMptTx('sendMpt', createConfig({ mpt, preFetchedEnv: env }));

               expect(env.client.request).toHaveBeenCalledWith({
                    command: 'ledger_entry',
                    mpt_issuance: issuanceId,
                    ledger_index: 'validated',
               });

               expect(mpt.assetScaleCache.get(issuanceId)).toBe(2);
          });

          it('uses zero as the asset scale when the ledger entry has no AssetScale', async () => {
               mptUtil.getIssuerFromMptId.and.returnValue(delegatorAddress);

               const env = createEnv();
               env.client.request.and.resolveTo({
                    result: { node: {} },
               });

               const mpt = createMpt({
                    delegatorAddress,
                    assetScale: undefined,
                    assetScaleCache: new Map(),
               });

               await service.executeMptTx('sendMpt', createConfig({ mpt, preFetchedEnv: env }));

               expect(mpt.assetScaleCache.get(issuanceId)).toBe(0);
          });

          it('does not fetch the asset scale when it is already available', async () => {
               mptUtil.getIssuerFromMptId.and.returnValue(delegatorAddress);

               const env = createEnv();
               const mpt = createMpt({
                    delegatorAddress,
                    assetScale: 3,
                    assetScaleCache: new Map(),
               });

               await service.executeMptTx('sendMpt', createConfig({ mpt, preFetchedEnv: env }));

               expect(env.client.request).not.toHaveBeenCalled();
          });

          it('does not fetch the asset scale when it is already cached', async () => {
               mptUtil.getIssuerFromMptId.and.returnValue(delegatorAddress);

               const env = createEnv();
               const cache = new Map([[issuanceId, 4]]);

               const mpt = createMpt({
                    delegatorAddress,
                    assetScale: undefined,
                    assetScaleCache: cache,
               });

               await service.executeMptTx('sendMpt', createConfig({ mpt, preFetchedEnv: env }));

               expect(env.client.request).not.toHaveBeenCalled();
               expect(cache.get(issuanceId)).toBe(4);
          });

          it('requires MPTokenIssuanceLock for delegated lock transactions', async () => {
               mptUtil.getIssuerFromMptId.and.returnValue(delegatorAddress);

               await service.executeMptTx('lockMpt', delegatedConfig('lockMpt'));

               expect(delegatePermission.validate).toHaveBeenCalledWith(jasmine.any(Object), delegatorAddress, wallet.classicAddress, ['MPTokenIssuanceLock']);
          });

          it('requires MPTokenIssuanceUnlock for delegated unlock transactions', async () => {
               mptUtil.getIssuerFromMptId.and.returnValue(delegatorAddress);

               await service.executeMptTx('unlockMpt', delegatedConfig('unlockMpt'));

               expect(delegatePermission.validate).toHaveBeenCalledWith(jasmine.any(Object), delegatorAddress, wallet.classicAddress, ['MPTokenIssuanceUnlock']);
          });

          it('rejects delegated lock when the delegator is not the issuer', async () => {
               mptUtil.getIssuerFromMptId.and.returnValue('rOtherIssuer');

               const result = await service.executeMptTx('lockMpt', delegatedConfig('lockMpt'));

               expect(result.success).toBeFalse();
               expect(result.validationError).toBeTrue();
               expect(result.error).toBe(`${delegatorAddress} is not the issuer of this MPT.`);
               expect(delegatePermission.validate).not.toHaveBeenCalled();
          });

          it('rejects delegated unlock when the delegator is not the issuer', async () => {
               mptUtil.getIssuerFromMptId.and.returnValue('rOtherIssuer');

               const result = await service.executeMptTx('unlockMpt', delegatedConfig('unlockMpt'));

               expect(result.success).toBeFalse();
               expect(result.validationError).toBeTrue();
               expect(result.error).toBe(`${delegatorAddress} is not the issuer of this MPT.`);
          });

          it('returns a delegation permission error', async () => {
               delegatePermission.validate.and.resolveTo('Missing delegated permission' as any);

               const result = await service.executeMptTx('sendMpt', delegatedConfig('sendMpt'));

               expect(result).toEqual({
                    success: false,
                    error: 'Missing delegated permission',
                    validationError: true,
               });

               expect(transactionOrchestrator.executeTx).not.toHaveBeenCalled();
          });

          it('skips the balance check for delegated transactions', async () => {
               await service.executeMptTx('sendMpt', delegatedConfig('sendMpt'));

               expect(balance.checkXrpBalance).not.toHaveBeenCalled();
          });

          it('continues execution after successful delegation validation', async () => {
               const result = await service.executeMptTx('sendMpt', delegatedConfig('sendMpt'));

               expect(result.success).toBeTrue();
               expect(transactionOrchestrator.executeTx).toHaveBeenCalled();
          });

          it('passes an empty delegator address to the builder for non-delegated transactions', async () => {
               const config = createConfig({
                    mpt: createMpt({ delegatorAddress: '   ' }),
               });

               await service.executeMptTx('sendMpt', config);

               expect(builder.buildMptSendTransaction.calls.mostRecent().args[2].delegatorAddress).toBe('');
          });
     });

     describe('delegation error handling', () => {
          beforeEach(() => {
               spyOn(xrpl, 'isValidAddress').and.returnValue(true);
               mptUtil.getIssuerFromMptId.and.returnValue(delegatorAddress);
          });

          it('handles an exception while preparing delegation', async () => {
               const env = createEnv();
               env.client.request.and.rejectWith(new Error('Ledger request failed'));

               const config = createConfig({
                    preFetchedEnv: env,
                    mpt: createMpt({
                         delegatorAddress,
                         assetScale: undefined,
                         assetScaleCache: new Map(),
                    }),
               });

               const result = await service.executeMptTx('sendMpt', config);

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Ledger request failed');
               expect(result.validationError).toBeFalse();
               expect(xrplTransaction.processTxError).toHaveBeenCalled();
          });

          it('handles an exception from delegate permission validation', async () => {
               delegatePermission.validate.and.rejectWith(new Error('Permission lookup failed'));

               const result = await service.executeMptTx(
                    'sendMpt',
                    createConfig({
                         mpt: createMpt({ delegatorAddress }),
                    })
               );

               expect(result.success).toBeFalse();
               expect(result.error).toBe('Permission lookup failed');
               expect(result.validationError).toBeFalse();
          });
     });
});
