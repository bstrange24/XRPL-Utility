import { TestBed } from '@angular/core/testing';
import { VaultTransactionOrchestratorService } from './vault-transaction-orchestrator.service';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { TransactionOptionalFieldsService } from '../../transaction-optional-fields/transaction-optional-fields.service';
import { SufficentAccountBalanceService } from '../../utils/sufficent-account-balance/sufficent-account-balance.service';
import { ToastService } from '../../utils/toast/toast.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { XrplTxOptionsStore } from '../../../components/shared/stores/xrpl-tx-options.store';
import { VaultTransactionBuilderService } from '../vault-transaction-builder/vault-transaction-builder.service';
import { VaultUtilService } from '../vault-util/vault-util.service';

describe('VaultTransactionOrchestratorService', () => {
     let service: VaultTransactionOrchestratorService;
     let txEnv: jasmine.SpyObj<TxEnvironmentService>;
     let txUi: jasmine.SpyObj<TransactionUiService>;
     let xrplTx: jasmine.SpyObj<XrplTransactionService>;
     let executor: jasmine.SpyObj<XrplTransactionOrchestratorService>;
     let optional: jasmine.SpyObj<TransactionOptionalFieldsService>;
     let balance: jasmine.SpyObj<SufficentAccountBalanceService>;
     let toast: jasmine.SpyObj<ToastService>;
     let builder: jasmine.SpyObj<VaultTransactionBuilderService>;
     let vaultUtil: jasmine.SpyObj<VaultUtilService>;

     const env: any = {
          client: {},
          wallet: { address: 'rWallet' },
          accountInfo: { result: { account_data: {} } },
          fee: '12',
          ledgerInfo: { lastIndex: 100 },
     };
     const baseConfig: any = {
          vault: { amount: '10', selectedVaultId: 'vault-1', clawbackAmount: '1' },
          mpt: {},
          account: { regularKeyAddress: '', regularKeySeed: '', multiSignAddress: '', multiSignSeeds: [] },
          txOptions: { isSimulateEnabled: false, useMultiSign: false, isRegularKeyAddress: false },
          trustline: {},
          currency: { currency: 'XRP', currencyCode: 'XRP' },
          preFetchedEnv: env,
          wallet: { address: 'rWallet' },
     };

     beforeEach(() => {
          txEnv = jasmine.createSpyObj('TxEnvironmentService', ['prepareTxEnvironment']);
          txUi = jasmine.createSpyObj('TransactionUiService', ['resetCurrentStepToIdle', 'clearAllOptionsAndMessages', 'setTxResultSignal', 'explorerUrl']);
          xrplTx = jasmine.createSpyObj('XrplTransactionService', ['waitForFinalOutcome', 'processTxFinalResult', 'processTxError']);
          executor = jasmine.createSpyObj('XrplTransactionOrchestratorService', ['executeTx']);
          optional = jasmine.createSpyObj('TransactionOptionalFieldsService', ['setTxOptionalFields']);
          balance = jasmine.createSpyObj('SufficentAccountBalanceService', ['checkXrpBalance', 'checkTokenBalance']);
          toast = jasmine.createSpyObj('ToastService', ['success']);
          builder = jasmine.createSpyObj('VaultTransactionBuilderService', ['findSelectedVault', 'buildCreateVaultTx', 'buildModifyVaultTx', 'buildVaultDepositTx', 'buildVaultWithdrawTx', 'buildClawbackVaultTx', 'buildDeleteVaultTx']);
          vaultUtil = jasmine.createSpyObj('VaultUtilService', ['validateClosedEndedVaultAction']);

          txEnv.prepareTxEnvironment.and.resolveTo(env);
          txUi.explorerUrl.and.returnValue('https://explorer/');
          optional.setTxOptionalFields.and.resolveTo();
          balance.checkXrpBalance.and.resolveTo({ success: true, error: '' });
          balance.checkTokenBalance.and.resolveTo({ success: true, error: '' });
          executor.executeTx.and.resolveTo({ success: true, hash: 'txHash', mode: 'submit', tx: { TransactionType: 'VaultCreate', Account: 'rWallet', Asset: { currency: 'XRP' } } as any, response: {} } as any);
          xrplTx.waitForFinalOutcome.and.resolveTo({ meta: { TransactionResult: 'tesSUCCESS' } });
          vaultUtil.validateClosedEndedVaultAction.and.returnValue(null);
          builder.findSelectedVault.and.resolveTo({ VaultKind: 0 });
          builder.buildCreateVaultTx.and.returnValue({ TransactionType: 'VaultCreate' } as any);
          builder.buildModifyVaultTx.and.returnValue({ TransactionType: 'VaultSet' } as any);
          builder.buildVaultDepositTx.and.returnValue({ TransactionType: 'VaultDeposit' } as any);
          builder.buildVaultWithdrawTx.and.returnValue({ TransactionType: 'VaultWithdraw' } as any);
          builder.buildClawbackVaultTx.and.returnValue({ TransactionType: 'VaultClawback' } as any);
          builder.buildDeleteVaultTx.and.returnValue({ TransactionType: 'VaultDelete' } as any);

          TestBed.configureTestingModule({
               providers: [
                    VaultTransactionOrchestratorService,
                    { provide: TxEnvironmentService, useValue: txEnv },
                    { provide: TransactionUiService, useValue: txUi },
                    { provide: XrplTransactionService, useValue: xrplTx },
                    { provide: XrplTransactionOrchestratorService, useValue: executor },
                    { provide: TransactionOptionalFieldsService, useValue: optional },
                    { provide: SufficentAccountBalanceService, useValue: balance },
                    { provide: ToastService, useValue: toast },
                    { provide: UtilsService, useValue: { encodeIfNeeded: (value: string) => value } },
                    { provide: XrplTxOptionsStore, useValue: {} },
                    { provide: VaultTransactionBuilderService, useValue: builder },
                    { provide: VaultUtilService, useValue: vaultUtil },
               ],
          });
          service = TestBed.inject(VaultTransactionOrchestratorService);
     });

     it('should execute all Vault transaction types', async () => {
          const types = ['createVault', 'modifyVault', 'depositVault', 'withdrawlVault', 'clawbackVault', 'deleteVault'] as const;
          for (const type of types) {
               executor.executeTx.and.resolveTo({ success: true, hash: `${type}-hash`, mode: 'submit', tx: { TransactionType: 'VaultCreate', Account: 'rWallet', Asset: { currency: 'XRP' } } as any, response: {} } as any);
               const result = await service.executeVaultTx(type, baseConfig);
               expect(result.success).withContext(type).toBeTrue();
          }
     });

     it('should handle simulation mode', async () => {
          executor.executeTx.and.resolveTo({ success: true, hash: 'simHash', mode: 'simulate', tx: { TransactionType: 'VaultCreate', Account: 'rWallet', Asset: { currency: 'XRP' } } as any, response: {} } as any);
          const result = await service.executeVaultTx('createVault', { ...baseConfig, txOptions: { ...baseConfig.txOptions, isSimulateEnabled: true } });
          expect(result.success).toBeTrue();
          expect(toast.success).toHaveBeenCalled();
     });

     it('should block deposit or withdrawal for a closed-ended vault date rule', async () => {
          vaultUtil.validateClosedEndedVaultAction.and.returnValue('Deposits closed');
          const result = await service.executeVaultTx('depositVault', baseConfig);
          expect(result.success).toBeFalse();
          expect(result.validationError).toBeTrue();
          expect(result.error).toBe('Deposits closed');
     });

     it('should return missing network data errors', async () => {
          const result = await service.executeVaultTx('createVault', { ...baseConfig, preFetchedEnv: { client: {}, wallet: {}, accountInfo: null, fee: null, ledgerInfo: null } });
          expect(result.success).toBeFalse();
          expect(result.error).toBe('Required network data missing');
     });

     it('should return insufficient balance errors', async () => {
          balance.checkXrpBalance.and.resolveTo({ success: false, error: 'Insufficient XRP' });
          const result = await service.executeVaultTx('createVault', baseConfig);
          expect(result.success).toBeFalse();
          expect(result.error).toBe('Insufficient XRP');
     });

     it('should return submit failures', async () => {
          executor.executeTx.and.resolveTo({ success: false, error: 'Submit failed', mode: 'submit' } as any);
          const result = await service.executeVaultTx('createVault', baseConfig);
          expect(result.success).toBeFalse();
          expect(result.error).toBe('Submit failed');
     });

     it('should handle execution exceptions and process the error', async () => {
          builder.buildCreateVaultTx.and.throwError(new Error('Build failed'));
          const result = await service.executeVaultTx('createVault', baseConfig);
          expect(result.success).toBeFalse();
          expect(result.error).toBe('Build failed');
          expect(xrplTx.processTxError).toHaveBeenCalled();
     });

     it('should format simulation success messages for every Vault type', () => {
          const types = ['createVault', 'modifyVault', 'depositVault', 'withdrawlVault', 'clawbackVault', 'deleteVault'] as const;
          for (const type of types) {
               const result = service.handleSimulationSuccess(type, { currency: 'XRP', currencyCode: 'XRP' }, baseConfig.vault, 'hash');
               expect(result.success).toBeTrue();
          }
     });
});
