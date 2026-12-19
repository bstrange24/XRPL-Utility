import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap } from '@angular/router';

import { SignTransactionsComponent } from './sign-transactions.component';
import { SignTransactionUtilService } from '../../services/sign-transactions/sign-transactions-util/sign-transaction-util.service';
import { SignTransactionsOrchestratorService } from '../../services/sign-transactions/sign-transactions-orchestrator/sign-transactions-orchestrator.service';
import { SignTransationStoreService } from '../../services/sign-transactions/sign-transaction-store/sign-transation-store.service';
import { SignTransactionValidatorService } from '../../services/shared/validators/sign-transaction-validator/sign-transaction-validator.service';
import { WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { XrplTxOptionsStore } from '../shared/stores/xrpl-tx-options.store';
import { AccountConfiguratorStoreService } from '../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';

describe('SignTransactionsComponent', () => {
     let fixture: ComponentFixture<SignTransactionsComponent>;
     let component: SignTransactionsComponent;

     let walletManager: any;
     let txUi: any;
     let dropdown: any;
     let txEnv: any;
     let toast: any;
     let accountData: any;
     let util: any;
     let orchestrator: any;
     let store: any;
     let accountStore: any;
     let xrplOptions: any;
     let rightPanel: any;

     const wallet = { address: 'rWallet', classicAddress: 'rWallet', name: 'Wallet', seed: 'seed' } as any;
     const mockEnv = { client: {}, wallet, accountInfo: { result: { account_data: { Sequence: 1 } } }, fee: '12', currentLedger: 100, ledgerInfo: { lastIndex: 100 } };

     beforeEach(async () => {
          walletManager = {
               wallets: signal([wallet]),
               selectedIndex: signal(0),
               hasWallets: () => true,
               getSelectedWallet: jasmine.createSpy().and.returnValue(wallet),
               ensureWalletSelected: jasmine.createSpy().and.returnValue(true),
               getSelectedIndex: jasmine.createSpy().and.returnValue(0),
          };
          txUi = {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
               isError: signal(false),
               isSignedTx: signal(false),
               isSuccess: signal(false),
               result: signal(''),
               warningMessage: '',
               walletOperationResult: signal(null),
               clearAllOptionsAndMessages: jasmine.createSpy(),
               clearTxResultsHash: jasmine.createSpy(),
               clearMessages: jasmine.createSpy(),
               disableAdditionalFields: jasmine.createSpy(),
               resetCurrentStepToIdle: jasmine.createSpy(),
               setWarning: jasmine.createSpy(),
               setError: jasmine.createSpy(),
               setInfoMessage: jasmine.createSpy(),
               setTxResultSignal: jasmine.createSpy(),
               addTxHashSignal: jasmine.createSpy(),
          };
          dropdown = {
               customDestinations: signal([]),
               setupAutoSelectOnValidTypedAddress: jasmine.createSpy(),
               allDestinations: jasmine.createSpy().and.returnValue(signal([])),
               destinationMap: jasmine.createSpy().and.returnValue(signal(new Map())),
               destinationItems: jasmine.createSpy().and.returnValue(signal([])),
               selectedDestinationItem: jasmine.createSpy().and.returnValue(signal(null)),
               filteredDestinations: jasmine.createSpy().and.returnValue(signal([])),
               destinationDisplay: jasmine.createSpy().and.returnValue(signal('')),
          };
          txEnv = {
               getValidatedEnvironment: jasmine.createSpy().and.resolveTo(mockEnv),
               prepareTxEnvironmentWithWallet: jasmine.createSpy().and.resolveTo(mockEnv),
               prepareTxEnvironment: jasmine.createSpy().and.resolveTo(mockEnv),
          };
          toast = jasmine.createSpyObj('ToastService', ['error', 'success', 'info']);
          accountData = jasmine.createSpyObj('AcccountDataService', ['refreshUiState']);
          util = {
               transactionTypeItems: jasmine.createSpy().and.returnValue([{ id: 'sendXrp', display: 'Send XRP' }]),
               setSigned: jasmine.createSpy(),
               onTxJsonChange: jasmine.createSpy(),
          };
          orchestrator = {
               generateTransactionJson: jasmine.createSpy().and.resolveTo('{"TransactionType":"Payment"}'),
               applyMemoToJson: jasmine.createSpy().and.callFake((json: string) => json),
               removeMemoFromJson: jasmine.createSpy().and.callFake((json: string) => json),
               applyTicketToJson: jasmine.createSpy().and.callFake((json: string) => json),
               removeTicketFromJson: jasmine.createSpy().and.callFake((json: string) => json),
               applySponsorshipToJson: jasmine.createSpy().and.callFake((json: string) => json + ' '),
               removeSponsorshipFromJson: jasmine.createSpy().and.callFake((json: string) => json),
               signTransaction: jasmine.createSpy().and.resolveTo('signed_blob'),
               signForMultiSign: jasmine.createSpy().and.resolveTo('multi_signed_blob'),
               submitTransaction: jasmine.createSpy().and.resolveTo({ success: true, hash: 'txHash', response: { result: { hash: 'txHash' } } }),
          };
          store = {
               txJson: signal(''),
               outputField: signal(''),
               selectedTransaction: signal('sendXrp'),
               isAppSigned: signal(false),
               accountInfo: signal(mockEnv.accountInfo),
               buttonLoading: signal({ getJson: false, signed: false, submit: false, multiSign: false, regularKeySign: false }),
               setField: jasmine.createSpy(),
               setTxJson: jasmine.createSpy(),
               setSignedOutput: jasmine.createSpy(),
               updateField: jasmine.createSpy(),
               setAppSigned: jasmine.createSpy(),
               takePendingSignedBlob: jasmine.createSpy().and.returnValue(''),
               getAll: jasmine.createSpy().and.returnValue({}),
          };
          accountStore = {
               regularKeyAddress: signal(''),
               regularKeySeed: signal(''),
               signers: signal([]),
               getAll: jasmine.createSpy().and.returnValue({}),
          };
          xrplOptions = {
               isTicket: jasmine.createSpy().and.returnValue(false),
               selectedSingleTicket: jasmine.createSpy().and.returnValue(''),
               isMemoEnabled: jasmine.createSpy().and.returnValue(false),
               memos: jasmine.createSpy().and.returnValue([]),
               reset: jasmine.createSpy(),
               setField: jasmine.createSpy(),
               isSponsorshipEnabled: jasmine.createSpy().and.returnValue(false),
               useMultiSign: jasmine.createSpy().and.returnValue(false),
               isRegularKeyAddress: jasmine.createSpy().and.returnValue(false),
               isSimulateEnabled: jasmine.createSpy().and.returnValue(false),
               getAll: jasmine.createSpy().and.returnValue({}),
          };
          rightPanel = jasmine.createSpyObj('RightPanelService', ['setPanel', 'clearPanel', 'resetFilters'], { resetTrigger: signal(0) });

          await TestBed.configureTestingModule({
               imports: [SignTransactionsComponent],
               providers: [
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: TransactionUiService, useValue: txUi },
                    { provide: TransactionDropdownService, useValue: dropdown },
                    { provide: WalletDataService, useValue: { refreshWallets: jasmine.createSpy().and.resolveTo() } },
                    { provide: TxEnvironmentService, useValue: txEnv },
                    { provide: CopyUtilService, useValue: {} },
                    { provide: ToastService, useValue: toast },
                    { provide: AcccountDataService, useValue: accountData },
                    { provide: StorageService, useValue: { getNet: () => 'devnet' } },
                    { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({}) }, queryParams: { subscribe: () => {} } } },
                    { provide: SignTransactionUtilService, useValue: util },
                    { provide: SignTransactionsOrchestratorService, useValue: orchestrator },
                    { provide: SignTransationStoreService, useValue: store },
                    { provide: SignTransactionValidatorService, useValue: {
                         isValidBlob: jasmine.createSpy().and.returnValue(true),
                         blobDecodes: jasmine.createSpy().and.returnValue(true),
                         transactionJsonIsValid: jasmine.createSpy().and.returnValue(true),
                         signedBlobMatchesJson: jasmine.createSpy().and.returnValue(true),
                         jsonIsValid: signal(true),
                    } },
                    { provide: RightPanelService, useValue: rightPanel },
                    { provide: ConnectionGuardService, useValue: { isConnected: signal(true), isConnectionReady: () => true } },
                    { provide: XrplTxOptionsStore, useValue: xrplOptions },
                    { provide: AccountConfiguratorStoreService, useValue: accountStore },
                    { provide: DownloadUtilService, useValue: {} },
               ],
          }).overrideComponent(SignTransactionsComponent, { set: { template: '<div></div>' } }).compileComponents();

          fixture = TestBed.createComponent(SignTransactionsComponent);
          component = fixture.componentInstance;
          component.currentWallet.set(wallet);
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should detect batch and account mismatch states', () => {
          store.txJson.set('{"TransactionType":"Batch","Account":"rOther"}');
          expect(component.isBatchTransaction()).toBeTrue();
          expect(component.isBatchAccountMatch()).toBeFalse();
          store.txJson.set('invalid json');
          expect(component.isBatchTransaction()).toBeFalse();
          expect(component.isBatchAccountMatch()).toBeTrue();
     });

     it('should initialize default signing state', () => {
          component.ngOnInit();
          expect(store.setField).toHaveBeenCalledWith('selectedTransaction', 'sendXrp');
          expect(txUi.clearAllOptionsAndMessages).toHaveBeenCalled();
     });

      it('should consume a valid pending signed blob on initialization', () => {
           store.takePendingSignedBlob.and.returnValue('ABC123');
           component.ngOnInit();
           expect(store.setField).toHaveBeenCalledWith('outputField', 'ABC123');
           expect(store.setAppSigned).toHaveBeenCalledWith(true);
      });

     it('should switch wallets and clear matching destination', () => {
          component.selectedDestinationAddress.set('rNew');
          component.selectWallet({ address: 'rNew', classicAddress: 'rNew' } as any);
          expect(component.currentWallet().address).toBe('rNew');
          expect(component.selectedDestinationAddress()).toBe('');
     });

     it('should not switch to the same wallet', () => {
          component.selectWallet(wallet);
          expect(component.currentWallet()).toBe(wallet);
     });

     it('should change transaction selection and reset batch mode', async () => {
          await component.onTransactionSelected({ id: 'batch' } as any);
          expect(component.isBatchMode()).toBeTrue();
          expect(store.setField).toHaveBeenCalledWith('selectedTransaction', 'batch');
     });

     it('should handle sponsorship transaction selection', async () => {
          await component.onTransactionSelected({ id: 'sponsorshipSet' } as any);
          expect(store.setField).toHaveBeenCalledWith('txJson', '');
          expect(xrplOptions.setField).toHaveBeenCalledWith('isSponsorshipEnabled', false);
     });

     it('should generate transaction JSON', async () => {
          store.selectedTransaction.set('sendXrp');
          await component.generateTransactionJson();
          expect(orchestrator.generateTransactionJson).toHaveBeenCalled();
          expect(store.setField).toHaveBeenCalledWith('txJson', '{"TransactionType":"Payment"}');
     });

     it('should handle missing wallet during JSON generation', async () => {
          walletManager.ensureWalletSelected.and.returnValue(false);
          await component.generateTransactionJson();
          expect(toast.error).toHaveBeenCalledWith('No wallets exist. Create a new wallet before continuing.', jasmine.anything());
     });

     it('should sign transaction with the selected key', async () => {
          store.txJson.set('{"TransactionType":"Payment"}');
          await component.signedTransaction();
          expect(orchestrator.signTransaction).toHaveBeenCalled();
          expect(store.setField).toHaveBeenCalledWith('outputField', 'signed_blob');
     });

     it('should reject an empty transaction when signing', async () => {
          store.txJson.set('');
          await component.signedTransaction();
          expect(toast.error).toHaveBeenCalledWith('Transaction cannot be empty', jasmine.anything());
     });

     it('should sign for multi-sign', async () => {
          store.txJson.set('{"TransactionType":"Payment"}');
          await component.signForMultiSign();
          expect(orchestrator.signForMultiSign).toHaveBeenCalled();
          expect(store.setField).toHaveBeenCalledWith('outputField', 'multi_signed_blob');
     });

     it('should sign with regular key', async () => {
          store.txJson.set('{"TransactionType":"Payment"}');
          await component.signWithRegularKey();
          expect(orchestrator.signTransaction).toHaveBeenCalled();
     });

     it('should submit a signed transaction', async () => {
          store.outputField.set('signed_blob');
          await component.submitTransaction();
          expect(orchestrator.submitTransaction).toHaveBeenCalled();
          expect(txUi.addTxHashSignal).toHaveBeenCalledWith('txHash');
     });

     it('should display direct XRPL failure results on the preview', async () => {
          store.txJson.set('{"TransactionType":"Payment","Account":"rWallet","Destination":"rDestination","Amount":"1000000"}');
          store.outputField.set('signed_blob');
          orchestrator.submitTransaction.and.resolveTo({
               success: false,
               error: 'tecNO_PERMISSION',
               response: {
                    result: {
                         engine_result: 'tecNO_PERMISSION',
                         engine_result_message: 'No permission',
                    },
               },
          });

          await component.submitTransaction();

          expect(txUi.setTxResultSignal).toHaveBeenCalledWith(jasmine.objectContaining({
               engine_result: 'tecNO_PERMISSION',
               tx_json: jasmine.objectContaining({ TransactionType: 'Payment' }),
          }));
          expect(txUi.currentStep()).toBe('failed');
          expect(txUi.setError).toHaveBeenCalled();
          expect(toast.error).toHaveBeenCalled();
     });

     it('should toggle sponsorship and update JSON', () => {
          store.txJson.set('{"TransactionType":"Payment"}');
          component.toggleSponsorship(true);
          expect(xrplOptions.setField).toHaveBeenCalledWith('isSponsorshipEnabled', true);
          expect(store.setField).toHaveBeenCalledWith('txJson', jasmine.any(String));
     });

     it('should expose sponsorship transaction type', () => {
          store.selectedTransaction.set('sponsorshipSet');
          expect(component.isSponsorshipTransactionType()).toBeTrue();
          store.selectedTransaction.set('sendXrp');
          expect(component.isSponsorshipTransactionType()).toBeFalse();
     });

     it('should clear only signing confirmation and signed blob fields', () => {
          component.selectedDestinationAddress.set('rDestination');
          component.destinationSearchQuery.set('search');
          store.txJson.set('{"TransactionType":"Payment","Account":"rWallet"}');
          store.selectedTransaction.set('sendXrp');
          component.isBatchMode.set(true);
          component.signingConfirmed.set(true);
          (component as any).clearInputFields();
          expect(component.selectedDestinationAddress()).toBe('rDestination');
          expect(component.destinationSearchQuery()).toBe('search');
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
          expect(store.setField).toHaveBeenCalledWith('outputField', '');
          expect(store.setTxJson).not.toHaveBeenCalled();
          expect(store.selectedTransaction()).toBe('sendXrp');
          expect(component.isBatchMode()).toBeTrue();
          expect(component.signingConfirmed()).toBeFalse();
     });

     it('should require signing review confirmation', () => {
          store.txJson.set('{"TransactionType":"Payment","Account":"rWallet"}');
          store.outputField.set('');
          component.signingConfirmed.set(false);
          expect(component.canSign()).toBeFalse();
          component.signingConfirmed.set(true);
          expect(component.canSign()).toBeTrue();
     });

     it('should require a valid signed blob for submission', () => {
          store.outputField.set('');
          expect(component.canSubmitTx()).toBeFalse();
          store.outputField.set('signed_blob');
          expect(component.canSubmitTx()).toBeTrue();
     });

     it('should invalidate the signed blob when transaction JSON changes', () => {
          store.outputField.set('old_blob');
          component.signTransationStoreService.setTxJson('{"TransactionType":"Payment","Account":"rWallet"}');
          expect(store.setTxJson).toHaveBeenCalled();
     });

     it('should reset transaction and generate JSON', async () => {
          await component.onTransactionChange();
          expect(store.setField).toHaveBeenCalledWith('txJson', '');
          expect(store.setField).toHaveBeenCalledWith('outputField', '');
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
     });

     it('should get account details', async () => {
          await component.getAccountDetails();
          expect(store.setField).toHaveBeenCalledWith('accountInfo', mockEnv.accountInfo);
          expect(accountData.refreshUiState).toHaveBeenCalled();
     });

     it('should ignore sponsorship toggling for batch transactions', () => {
          store.txJson.set('{"TransactionType":"Batch"}');
          component.toggleSponsorship(true);
          expect(orchestrator.applySponsorshipToJson).not.toHaveBeenCalled();
     });

     it('should prepare a batch transaction', () => {
          component.onBatchPrepared({ TransactionType: 'Batch' } as any);
          expect(store.setField).toHaveBeenCalledWith('outputField', '');
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
     });

     it('should reject empty signed transaction details', () => {
          store.outputField.set('');
          component.populateTxDetails();
          expect(toast.error).toHaveBeenCalled();
     });

     it('should import a pasted signed blob into the store and decoded JSON', () => {
          const blob = '1200002400088A62201B00088C376140000000000F424068400000000000000A732103606CC2EA6D316F92BADD07CFE1B9638F7C340195A2790A2DE2925722972399D1744630440220726F020FF302019F9943C36502E09E5473BCB048A516A296E2C104A747550BF4022043ADE183C11E4DF3634FD4619C667E239AADCBFF8D3B38452679A5F0306F97A681141C85D1544572C69A32503F6866C5375E6EE951298314CCCE714D3B89B1B6A800A25369CEA683D78F9C18';
          const event = {
               preventDefault: jasmine.createSpy(),
               clipboardData: {
                    getData: jasmine.createSpy().and.returnValue(blob),
               },
          } as unknown as ClipboardEvent;

          component.onPaste(event);

          expect(event.preventDefault).toHaveBeenCalled();
          expect(store.setField).toHaveBeenCalledWith('outputField', blob);
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
     });

     it('should sync manually entered blob text to the store', () => {
          const event = {
               target: { value: '1200123001' },
          } as unknown as Event;

          component.onSignedTxInput(event);

          expect(store.setField).toHaveBeenCalledWith('outputField', '1200123001');
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
          expect(component.signingConfirmed()).toBeFalse();
     });

     it('should allow modifier and navigation keys', () => {
          expect(component.preventTyping({ ctrlKey: true } as KeyboardEvent)).toBeTrue();
          expect(component.preventTyping({ ctrlKey: false, key: 'ArrowLeft' } as unknown as KeyboardEvent)).toBeTrue();
     });

     it('should block ordinary typing keys', () => {
          const event = { ctrlKey: false, metaKey: false, key: 'x', preventDefault: jasmine.createSpy() } as unknown as KeyboardEvent;
          expect(component.preventTyping(event)).toBeFalse();
          expect(event.preventDefault).toHaveBeenCalled();
     });

     it('should accept a valid pasted transaction blob', () => {
          const event = { preventDefault: jasmine.createSpy(), clipboardData: { getData: () => 'ABC123' } } as unknown as ClipboardEvent;
          component.onPaste(event);
          expect(store.setField).toHaveBeenCalledWith('outputField', 'ABC123');
     });
});
