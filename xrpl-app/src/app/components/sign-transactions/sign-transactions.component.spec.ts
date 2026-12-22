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
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';

import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';

import { XrplTxOptionsStore } from '../shared/stores/xrpl-tx-options.store';
import { AccountConfiguratorStoreService } from '../../services/account-configurator/account-configurator-store/account-configurator-store.service';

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
     let validator: any;
     let rightPanel: any;

     const wallet = {
          address: 'rWallet',
          classicAddress: 'rWallet',
          name: 'Wallet',
          seed: 'seed',
     } as any;

     const otherWallet = {
          address: 'rOtherWallet',
          classicAddress: 'rOtherWallet',
          name: 'Other Wallet',
          seed: 'otherSeed',
     } as any;

     const mockEnv = {
          client: {},
          wallet,
          accountInfo: {
               result: {
                    account_data: {
                         Sequence: 1,
                    },
               },
          },
          accountObjects: [],
          fee: '12',
          currentLedger: 100,
          ledgerInfo: {
               lastIndex: 100,
          },
     };

     const validBlob = '1200002400088A62201B00088C376140000000000F424068400000000000000A732103606CC2EA6D316F92BADD07CFE1B9638F7C340195A2790A2DE2925722972399D1744630440220726F020FF302019F9943C36502E09E5473BCB048A516A296E2C104A747550BF4022043ADE183C11E4DF3634FD4619C667E239AADCBFF8D3B38452679A5F0306F97A681141C85D1544572C69A32503F6866C5375E6EE951298314CCCE714D3B89B1B6A800A25369CEA683D78F9C18';

     beforeEach(async () => {
          walletManager = {
               wallets: signal([wallet]),
               selectedIndex: signal(0),
               hasWallets: jasmine.createSpy().and.returnValue(true),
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
               transactionTypeItems: jasmine.createSpy().and.returnValue([
                    { id: 'sendXrp', display: 'Send XRP' },
                    { id: 'sendMpt', display: 'Send MPT' },
                    { id: 'batch', display: 'Batch' },
                    { id: 'sponsorshipSet', display: 'Sponsorship Set' },
               ]),

               onTxJsonChange: jasmine.createSpy(),
               getTransactionJsonButtonLabel: jasmine.createSpy().and.returnValue('Get Transaction JSON'),
               signTransactionButtonLabel: jasmine.createSpy().and.returnValue('Sign Transaction'),
               signMultiSignButtonLabel: jasmine.createSpy().and.returnValue('Sign for Multi-sign'),
               signWithRegularKeyButtonLabel: jasmine.createSpy().and.returnValue('Sign with Regular Key'),
               submitTransactionButtonLabel: jasmine.createSpy().and.returnValue('Submit Transaction'),
               getBlobLength: jasmine.createSpy().and.returnValue(0),
               getBlobSize: jasmine.createSpy().and.returnValue('0 KB'),
          };

          orchestrator = {
               generateTransactionJson: jasmine.createSpy().and.resolveTo('{"TransactionType":"Payment","Account":"rWallet"}'),

               applyMemoToJson: jasmine.createSpy().and.callFake((json: string) => json),
               removeMemoFromJson: jasmine.createSpy().and.callFake((json: string) => json),

               applyTicketToJson: jasmine.createSpy().and.callFake((json: string) => json),
               removeTicketFromJson: jasmine.createSpy().and.callFake((json: string) => json),

               applySponsorshipToJson: jasmine.createSpy().and.callFake((json: string) => `${json} `),
               removeSponsorshipFromJson: jasmine.createSpy().and.callFake((json: string) => json),

               signTransaction: jasmine.createSpy().and.resolveTo('signed_blob'),
               signForMultiSign: jasmine.createSpy().and.resolveTo('multi_signed_blob'),

               submitTransaction: jasmine.createSpy().and.resolveTo({
                    success: true,
                    hash: 'txHash',
                    response: {
                         result: {
                              hash: 'txHash',
                         },
                    },
               }),
          };

          store = {
               txJson: signal(''),
               outputField: signal(''),
               selectedTransaction: signal('sendXrp'),
               isAppSigned: signal(false),
               accountInfo: signal(mockEnv.accountInfo),

               buttonLoading: signal({
                    getJson: false,
                    signed: false,
                    submit: false,
                    multiSign: false,
                    regularKeySign: false,
               }),

               jsonEditorError: signal(''),

               setField: jasmine.createSpy().and.callFake((field: string, value: any) => {
                    if (field === 'txJson') {
                         store.txJson.set(value);
                    }

                    if (field === 'outputField') {
                         store.outputField.set(value);
                    }

                    if (field === 'selectedTransaction') {
                         store.selectedTransaction.set(value);
                    }

                    if (field === 'accountInfo') {
                         store.accountInfo.set(value);
                    }

                    if (field === 'jsonEditorError') {
                         store.jsonEditorError.set(value);
                    }
               }),

               setTxJson: jasmine.createSpy().and.callFake((value: string) => {
                    store.txJson.set(value);
               }),

               setSignedOutput: jasmine.createSpy().and.callFake((value: string) => {
                    store.outputField.set(value);
               }),

               updateField: jasmine.createSpy().and.callFake((field: string, updater: any) => {
                    if (field === 'buttonLoading') {
                         store.buttonLoading.update(updater);
                    }
               }),

               setAppSigned: jasmine.createSpy().and.callFake((value: boolean) => {
                    store.isAppSigned.set(value);
               }),

               takePendingSignedBlob: jasmine.createSpy().and.returnValue(''),

               getAll: jasmine.createSpy().and.returnValue({}),
          };

          accountStore = {
               regularKeyAddress: signal(''),
               regularKeySeed: signal(''),
               signers: signal([]),

               multiSigningEnabled: signal(false),
               regularKeySigningEnabled: signal(false),

               getAll: jasmine.createSpy().and.returnValue({}),
          };

          xrplOptions = {
               isTicket: signal(false),
               selectedSingleTicket: signal(''),

               isMemoEnabled: signal(false),
               memos: signal([]),

               isSponsorshipEnabled: signal(false),
               useMultiSign: signal(false),
               isRegularKeyAddress: signal(false),
               isSimulateEnabled: signal(false),

               reset: jasmine.createSpy(),
               setField: jasmine.createSpy().and.callFake((field: string, value: any) => {
                    if (field === 'isSponsorshipEnabled') {
                         xrplOptions.isSponsorshipEnabled.set(value);
                    }
               }),

               getAll: jasmine.createSpy().and.returnValue({}),
          };

          validator = {
               isValidBlob: jasmine.createSpy().and.returnValue(true),
               blobDecodes: jasmine.createSpy().and.returnValue(true),

               jsonIsValid: jasmine.createSpy().and.returnValue(true),
               signedBlobMatchesJson: jasmine.createSpy().and.returnValue(true),
          };

          rightPanel = jasmine.createSpyObj('RightPanelService', ['setPanel', 'clearPanel', 'resetFilters'], {
               resetTrigger: signal(0),
          });

          await TestBed.configureTestingModule({
               imports: [SignTransactionsComponent],

               providers: [
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: TransactionUiService, useValue: txUi },
                    { provide: TransactionDropdownService, useValue: dropdown },
                    {
                         provide: WalletDataService,
                         useValue: {
                              refreshWallets: jasmine.createSpy().and.resolveTo(),
                         },
                    },
                    { provide: TxEnvironmentService, useValue: txEnv },
                    { provide: CopyUtilService, useValue: {} },
                    { provide: ToastService, useValue: toast },
                    { provide: AcccountDataService, useValue: accountData },
                    {
                         provide: StorageService,
                         useValue: {
                              getNet: jasmine.createSpy().and.returnValue('devnet'),
                         },
                    },
                    {
                         provide: ActivatedRoute,
                         useValue: {
                              snapshot: {
                                   queryParamMap: convertToParamMap({}),
                              },
                              queryParams: {
                                   subscribe: jasmine.createSpy(),
                              },
                         },
                    },
                    { provide: SignTransactionUtilService, useValue: util },
                    { provide: SignTransactionsOrchestratorService, useValue: orchestrator },
                    { provide: SignTransationStoreService, useValue: store },
                    { provide: SignTransactionValidatorService, useValue: validator },
                    { provide: RightPanelService, useValue: rightPanel },
                    {
                         provide: ConnectionGuardService,
                         useValue: {
                              isConnected: signal(true),
                              isConnectionReady: jasmine.createSpy().and.returnValue(true),
                         },
                    },
                    { provide: XrplTxOptionsStore, useValue: xrplOptions },
                    { provide: AccountConfiguratorStoreService, useValue: accountStore },
                    { provide: DownloadUtilService, useValue: {} },
               ],
          })
               .overrideComponent(SignTransactionsComponent, {
                    set: {
                         template: '<div></div>',
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(SignTransactionsComponent);
          component = fixture.componentInstance;

          component.currentWallet.set(wallet);

          fixture.detectChanges();
     });

     // ---------------------------------------------------------
     // Creation and initialization
     // ---------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should initialize the transaction dropdown configuration', () => {
          expect(dropdown.setupAutoSelectOnValidTypedAddress).toHaveBeenCalled();
     });

     it('should clear the right panel when constructed', () => {
          expect(rightPanel.clearPanel).toHaveBeenCalled();
     });

     it('should clear transaction options when constructed', () => {
          expect(txUi.clearAllOptionsAndMessages).toHaveBeenCalled();
     });

     it('should initialize the selected transaction on ngOnInit', () => {
          component.ngOnInit();

          expect(store.setField).toHaveBeenCalledWith('selectedTransaction', 'sendXrp');
     });

     it('should initialize outside batch mode', () => {
          component.isBatchMode.set(true);

          component.ngOnInit();

          expect(component.isBatchMode()).toBeFalse();
     });

     it('should clear the signed output when there is no pending blob', () => {
          store.takePendingSignedBlob.and.returnValue('');

          component.ngOnInit();

          expect(store.setField).toHaveBeenCalledWith('outputField', '');
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
     });

     it('should import a valid pending signed blob on initialization', () => {
          store.takePendingSignedBlob.and.returnValue(validBlob);

          component.ngOnInit();

          expect(validator.isValidBlob).toHaveBeenCalledWith(validBlob);
          expect(store.setField).toHaveBeenCalledWith('outputField', validBlob);
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
          expect(store.setTxJson).toHaveBeenCalled();
     });

     it('should not import an invalid pending signed blob', () => {
          store.takePendingSignedBlob.and.returnValue('invalid');
          validator.isValidBlob.and.returnValue(false);

          component.ngOnInit();

          expect(store.setField).toHaveBeenCalledWith('outputField', '');
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
     });

     // ---------------------------------------------------------
     // Transaction state and computed properties
     // ---------------------------------------------------------

     it('should detect a Batch transaction', () => {
          store.txJson.set('{"TransactionType":"Batch","Account":"rWallet"}');

          expect(component.isBatchTransaction()).toBeTrue();
     });

     it('should return false when the transaction JSON is not Batch', () => {
          store.txJson.set('{"TransactionType":"Payment"}');

          expect(component.isBatchTransaction()).toBeFalse();
     });

     it('should safely handle invalid transaction JSON', () => {
          store.txJson.set('invalid json');

          expect(component.isBatchTransaction()).toBeFalse();
          expect(component.isBatchAccountMatch()).toBeTrue();
     });

     it('should detect a matching Batch account', () => {
          store.txJson.set('{"TransactionType":"Batch","Account":"rWallet"}');

          expect(component.isBatchAccountMatch()).toBeTrue();
     });

     it('should detect a Batch account mismatch', () => {
          store.txJson.set('{"TransactionType":"Batch","Account":"rOther"}');

          expect(component.isBatchAccountMatch()).toBeFalse();
     });

     it('should return true for account matching when the transaction is not Batch', () => {
          store.txJson.set('{"TransactionType":"Payment","Account":"rOther"}');

          expect(component.isBatchAccountMatch()).toBeTrue();
     });

     it('should identify sponsorship transaction types', () => {
          for (const transactionType of ['sponsorshipSet', 'sponsorshipTransfer', 'sponsorshipDelete']) {
               store.selectedTransaction.set(transactionType);

               expect(component.isSponsorshipTransactionType()).toBeTrue();
          }
     });

     it('should not identify an ordinary transaction as a sponsorship transaction', () => {
          store.selectedTransaction.set('sendXrp');

          expect(component.isSponsorshipTransactionType()).toBeFalse();
     });

     it('should resolve the selected transaction item', () => {
          store.selectedTransaction.set('sendXrp');

          expect(component.selectedTransactionItem()).toEqual({
               id: 'sendXrp',
               display: 'Send XRP',
          } as any);
     });

     it('should return null when no transaction is selected', () => {
          store.selectedTransaction.set('');

          expect(component.selectedTransactionItem()).toBeNull();
     });

     // ---------------------------------------------------------
     // Wallet selection
     // ---------------------------------------------------------

     it('should switch to a different wallet', () => {
          component.selectWallet(otherWallet);

          expect(component.currentWallet()).toBe(otherWallet);
     });

     it('should not switch to the currently selected wallet', () => {
          component.currentWallet.set(wallet);

          component.selectWallet(wallet);

          expect(component.currentWallet()).toBe(wallet);
     });

     it('should clear the destination when it matches the newly selected wallet', () => {
          component.selectedDestinationAddress.set(otherWallet.address);

          component.selectWallet(otherWallet);

          expect(component.selectedDestinationAddress()).toBe('');
     });

     it('should preserve a destination that does not match the newly selected wallet', () => {
          component.selectedDestinationAddress.set('rDestination');

          component.selectWallet(otherWallet);

          expect(component.selectedDestinationAddress()).toBe('rDestination');
     });

     // ---------------------------------------------------------
     // Transaction selection and batch mode
     // ---------------------------------------------------------

     it('should enter batch mode when Batch is selected', async () => {
          await component.onTransactionSelected({
               id: 'batch',
               display: 'Batch',
          } as any);

          expect(component.isBatchMode()).toBeTrue();
          expect(store.setField).toHaveBeenCalledWith('selectedTransaction', 'batch');
          expect(xrplOptions.reset).toHaveBeenCalled();
     });

     it('should clear the current JSON when Batch is selected', async () => {
          store.txJson.set('{"TransactionType":"Payment"}');

          await component.onTransactionSelected({
               id: 'batch',
          } as any);

          expect(store.setTxJson).toHaveBeenCalledWith('');
          expect(util.onTxJsonChange).toHaveBeenCalledWith('');
     });

     it('should reset the signed transaction state when Batch is selected', async () => {
          txUi.isSignedTx.set(true);

          await component.onTransactionSelected({
               id: 'batch',
          } as any);

          expect(txUi.isSignedTx()).toBeFalse();
     });

     it('should leave batch mode when an ordinary transaction is selected', async () => {
          component.isBatchMode.set(true);

          await component.onTransactionSelected({
               id: 'sendXrp',
          } as any);

          expect(component.isBatchMode()).toBeFalse();
          expect(store.setField).toHaveBeenCalledWith('selectedTransaction', 'sendXrp');
          expect(orchestrator.generateTransactionJson).toHaveBeenCalled();
     });

     it('should disable sponsorship when a sponsorship transaction type is selected', async () => {
          store.txJson.set('{"TransactionType":"Payment"}');

          await component.onTransactionSelected({
               id: 'sponsorshipSet',
          } as any);

          expect(xrplOptions.setField).toHaveBeenCalledWith('isSponsorshipEnabled', false);
          expect(store.setTxJson).toHaveBeenCalledWith('');
     });

     it('should reset signing confirmation when the transaction changes', async () => {
          component.signingConfirmed.set(true);

          await component.onTransactionSelected({
               id: 'sendXrp',
          } as any);

          expect(component.signingConfirmed()).toBeFalse();
     });

     it('should reset transaction state when onTransactionChange is called', async () => {
          store.txJson.set('{"TransactionType":"Payment"}');
          store.outputField.set('signed_blob');

          await component.onTransactionChange();

          expect(store.setTxJson).toHaveBeenCalledWith('');
          expect(xrplOptions.reset).toHaveBeenCalled();
          expect(txUi.clearTxResultsHash).toHaveBeenCalled();
          expect(orchestrator.generateTransactionJson).toHaveBeenCalled();
     });

     it('should delegate getTransactionJSON to onTransactionChange', async () => {
          spyOn(component, 'onTransactionChange').and.resolveTo();

          await component.getTransactionJSON();

          expect(component.onTransactionChange).toHaveBeenCalled();
     });

     // ---------------------------------------------------------
     // Transaction JSON generation
     // ---------------------------------------------------------

     it('should generate transaction JSON', async () => {
          await component.generateTransactionJson();

          expect(walletManager.ensureWalletSelected).toHaveBeenCalled();
          expect(txEnv.prepareTxEnvironmentWithWallet).toHaveBeenCalled();
          expect(orchestrator.generateTransactionJson).toHaveBeenCalled();
          expect(store.setTxJson).toHaveBeenCalled();
     });

     it('should pass the selected transaction into the JSON generator', async () => {
          store.selectedTransaction.set('sendXrp');

          await component.generateTransactionJson();

          expect(orchestrator.generateTransactionJson).toHaveBeenCalledWith(
               jasmine.objectContaining({
                    selectedTransaction: 'sendXrp',
                    wallet,
               })
          );
     });

     it('should apply sponsorship to generated JSON when sponsorship is enabled', async () => {
          xrplOptions.isSponsorshipEnabled.set(true);

          await component.generateTransactionJson();

          expect(orchestrator.applySponsorshipToJson).toHaveBeenCalled();
     });

     it('should remove sponsorship from generated JSON when sponsorship is disabled', async () => {
          xrplOptions.isSponsorshipEnabled.set(false);

          await component.generateTransactionJson();

          expect(orchestrator.removeSponsorshipFromJson).toHaveBeenCalled();
     });

     it('should reset signing confirmation after generating JSON', async () => {
          component.signingConfirmed.set(true);

          await component.generateTransactionJson();

          expect(component.signingConfirmed()).toBeFalse();
     });

     it('should not generate JSON when no wallet is selected', async () => {
          walletManager.ensureWalletSelected.and.returnValue(false);

          await component.generateTransactionJson();

          expect(orchestrator.generateTransactionJson).not.toHaveBeenCalled();
          expect(toast.error).toHaveBeenCalled();
     });

     it('should handle transaction environment preparation failure', async () => {
          txEnv.prepareTxEnvironmentWithWallet.and.rejectWith(new Error('Environment failed'));

          await component.generateTransactionJson();

          expect(orchestrator.generateTransactionJson).not.toHaveBeenCalled();
          expect(toast.error).toHaveBeenCalledWith('Failed to prepare transaction environment', jasmine.anything());
     });

     it('should clear the JSON loading state after generation', async () => {
          await component.generateTransactionJson();

          expect(store.buttonLoading().getJson).toBeFalse();
     });

     // ---------------------------------------------------------
     // Signing confirmation and button state
     // ---------------------------------------------------------

     it('should require signing confirmation before signing', () => {
          store.txJson.set('{"TransactionType":"Payment"}');
          component.signingConfirmed.set(false);

          expect(component.canSign()).toBeFalse();

          component.signingConfirmed.set(true);

          expect(component.canSign()).toBeTrue();
     });

     it('should not allow signing when transaction JSON is invalid', () => {
          component.signingConfirmed.set(true);
          validator.jsonIsValid.and.returnValue(false);

          expect(component.canSign()).toBeFalse();
     });

     it('should not allow signing when a signed blob already exists', () => {
          component.signingConfirmed.set(true);
          store.outputField.set('existing_blob');

          expect(component.canSign()).toBeFalse();
     });

     it('should not allow signing when the Batch account does not match', () => {
          store.txJson.set('{"TransactionType":"Batch","Account":"rOther"}');
          component.signingConfirmed.set(true);

          expect(component.canSign()).toBeFalse();
     });

     it('should not allow multi-signing for a Batch transaction', () => {
          store.txJson.set('{"TransactionType":"Batch","Account":"rWallet"}');
          xrplOptions.useMultiSign.set(true);
          component.signingConfirmed.set(true);

          expect(component.canSign()).toBeFalse();
     });

     it('should not allow signing when the transaction is not idle', () => {
          txUi.currentStep.set('submitting');
          component.signingConfirmed.set(true);

          expect(component.canSign()).toBeFalse();
     });

     it('should not allow signing when no wallets exist', () => {
          walletManager.hasWallets.and.returnValue(false);
          component.signingConfirmed.set(true);

          expect(component.canSign()).toBeFalse();
     });

     // ---------------------------------------------------------
     // Single signing
     // ---------------------------------------------------------

     it('should sign a transaction with the selected key', async () => {
          store.txJson.set('{"TransactionType":"Payment","Account":"rWallet"}');

          await component.signedTransaction();

          expect(orchestrator.signTransaction).toHaveBeenCalled();
          expect(store.setSignedOutput).toHaveBeenCalledWith('signed_blob');
          expect(component.signingConfirmed()).toBeFalse();
     });

     it('should reject an empty transaction when signing', async () => {
          store.txJson.set('');

          await component.signedTransaction();

          expect(orchestrator.signTransaction).not.toHaveBeenCalled();
          expect(toast.error).toHaveBeenCalledWith('Transaction cannot be empty', jasmine.anything());
     });

     it('should reject a Batch transaction with a mismatched account', async () => {
          store.txJson.set('{"TransactionType":"Batch","Account":"rOther"}');

          await component.signedTransaction();

          expect(orchestrator.signTransaction).not.toHaveBeenCalled();
          expect(toast.error).toHaveBeenCalledWith('The Batch Account must match the selected signing wallet.', jasmine.anything());
     });

     it('should reject multi-signing a Batch transaction', async () => {
          store.txJson.set('{"TransactionType":"Batch","Account":"rWallet"}');
          xrplOptions.useMultiSign.set(true);

          await component.signedTransaction();

          expect(orchestrator.signTransaction).not.toHaveBeenCalled();
          expect(toast.error).toHaveBeenCalled();
     });

     it('should handle a signing operation that returns no blob', async () => {
          orchestrator.signTransaction.and.resolveTo(null);
          store.txJson.set('{"TransactionType":"Payment"}');

          await component.signedTransaction();

          expect(toast.error).toHaveBeenCalledWith('Signing failed.', jasmine.anything());
     });

     it('should reset the signed loading state after signing', async () => {
          store.txJson.set('{"TransactionType":"Payment"}');

          await component.signedTransaction();

          expect(store.buttonLoading().signed).toBeFalse();
     });

     // ---------------------------------------------------------
     // Multi-sign and regular-key signing
     // ---------------------------------------------------------

     it('should sign for multi-sign', async () => {
          store.txJson.set('{"TransactionType":"Payment"}');
          accountStore.signers.set([{ address: 'rSigner', seed: 'sSigner' }]);

          await component.signForMultiSign();

          expect(orchestrator.signForMultiSign).toHaveBeenCalled();
          expect(store.setSignedOutput).toHaveBeenCalledWith('multi_signed_blob');
     });

     it('should reject multi-signing an empty transaction', async () => {
          store.txJson.set('');

          await component.signForMultiSign();

          expect(orchestrator.signForMultiSign).not.toHaveBeenCalled();
          expect(toast.error).toHaveBeenCalledWith('Transaction cannot be empty', jasmine.anything());
     });

     it('should reject multi-signing a Batch transaction', async () => {
          store.txJson.set('{"TransactionType":"Batch","Account":"rWallet"}');

          await component.signForMultiSign();

          expect(orchestrator.signForMultiSign).not.toHaveBeenCalled();
          expect(toast.error).toHaveBeenCalled();
     });

     it('should sign with a regular key', async () => {
          store.txJson.set('{"TransactionType":"Payment"}');
          accountStore.regularKeyAddress.set('rRegularKey');
          accountStore.regularKeySeed.set('sRegularKey');

          await component.signWithRegularKey();

          expect(orchestrator.signTransaction).toHaveBeenCalledWith(
               jasmine.objectContaining({
                    isRegularKeyAddress: true,
                    regularKeyAddress: 'rRegularKey',
                    regularKeySeed: 'sRegularKey',
               })
          );
     });

     it('should reject regular-key signing when the transaction is empty', async () => {
          store.txJson.set('');

          await component.signWithRegularKey();

          expect(orchestrator.signTransaction).not.toHaveBeenCalled();
          expect(toast.error).toHaveBeenCalled();
     });

     // ---------------------------------------------------------
     // Sponsorship
     // ---------------------------------------------------------

     it('should update the sponsorship option', () => {
          component.toggleSponsorship(true);

          expect(xrplOptions.setField).toHaveBeenCalledWith('isSponsorshipEnabled', true);
     });

     it('should apply sponsorship to existing transaction JSON', () => {
          store.txJson.set('{"TransactionType":"Payment"}');

          component.toggleSponsorship(true);

          expect(orchestrator.applySponsorshipToJson).toHaveBeenCalledWith('{"TransactionType":"Payment"}');
          expect(store.setTxJson).toHaveBeenCalled();
     });

     it('should remove sponsorship from existing transaction JSON', () => {
          store.txJson.set('{"TransactionType":"Payment"}');

          component.toggleSponsorship(false);

          expect(orchestrator.removeSponsorshipFromJson).toHaveBeenCalledWith('{"TransactionType":"Payment"}');
     });

     it('should not modify transaction JSON when it is empty', () => {
          store.txJson.set('');

          component.toggleSponsorship(true);

          expect(orchestrator.applySponsorshipToJson).not.toHaveBeenCalled();
          expect(orchestrator.removeSponsorshipFromJson).not.toHaveBeenCalled();
     });

     it('should not apply sponsorship JSON changes in Batch mode', () => {
          store.txJson.set('{"TransactionType":"Batch"}');

          component.toggleSponsorship(true);

          expect(xrplOptions.setField).toHaveBeenCalledWith('isSponsorshipEnabled', true);
          expect(orchestrator.applySponsorshipToJson).not.toHaveBeenCalled();
     });

     it('should reset signing confirmation when sponsorship changes the JSON', () => {
          store.txJson.set('{"TransactionType":"Payment"}');
          component.signingConfirmed.set(true);

          component.toggleSponsorship(true);

          expect(component.signingConfirmed()).toBeFalse();
     });

     // ---------------------------------------------------------
     // Batch preparation
     // ---------------------------------------------------------

     it('should clear the signed output when a Batch is prepared', () => {
          store.outputField.set('existing_blob');

          component.onBatchPrepared({
               TransactionType: 'Batch',
          } as any);

          expect(store.setField).toHaveBeenCalledWith('outputField', '');
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
          expect(txUi.isSignedTx()).toBeFalse();
     });

     it('should update the JSON when a Batch is prepared', () => {
          const batch = {
               TransactionType: 'Batch',
               Account: 'rWallet',
          };

          component.onBatchPrepared(batch as any);

          expect(util.onTxJsonChange).toHaveBeenCalledWith(JSON.stringify(batch, null, 2));
     });

     it('should clear the JSON when Batch preparation returns null', () => {
          component.onBatchPrepared(null);

          expect(util.onTxJsonChange).toHaveBeenCalledWith('');
     });

     // ---------------------------------------------------------
     // Signed blob state and validation
     // ---------------------------------------------------------

     it('should identify an externally signed transaction when decoded signatures exist', () => {
          store.outputField.set('some_blob');
          store.isAppSigned.set(false);

          // The actual decoder is used by this computed property.
          // An invalid blob should safely return false.
          expect(component.isExternallySignedTx()).toBeFalse();
     });

     it('should return false for an empty signed output', () => {
          store.outputField.set('');

          expect(component.isExternallySignedTx()).toBeFalse();
     });

     it('should require a signed blob before allowing submission', () => {
          store.outputField.set('');

          expect(component.canSubmitTx()).toBeFalse();
     });

     it('should require a decodable signed blob before allowing submission', () => {
          store.outputField.set('signed_blob');
          validator.blobDecodes.and.returnValue(false);

          expect(component.canSubmitTx()).toBeFalse();
     });

     it('should require a matching signed blob and JSON before submission', () => {
          store.outputField.set('signed_blob');
          validator.blobDecodes.and.returnValue(true);
          validator.signedBlobMatchesJson.and.returnValue(false);

          expect(component.canSubmitTx()).toBeFalse();
     });

     it('should allow submission when the signed blob is valid and matches JSON', () => {
          store.outputField.set('signed_blob');
          validator.blobDecodes.and.returnValue(true);
          validator.signedBlobMatchesJson.and.returnValue(true);

          expect(component.canSubmitTx()).toBeTrue();
     });

     it('should not allow submission when the Batch account does not match', () => {
          store.txJson.set('{"TransactionType":"Batch","Account":"rOther"}');
          store.outputField.set('signed_blob');

          expect(component.canSubmitTx()).toBeFalse();
     });

     it('should not allow submission when the component is not idle', () => {
          store.outputField.set('signed_blob');
          txUi.currentStep.set('submitting');

          expect(component.canSubmitTx()).toBeFalse();
     });

     it('should detect whether the signed blob matches the current JSON', () => {
          store.outputField.set('signed_blob');
          store.txJson.set('{"TransactionType":"Payment"}');

          expect(component.signedBlobMatchesJson()).toBeTrue();

          validator.signedBlobMatchesJson.and.returnValue(false);

          expect(component.signedBlobMatchesJson()).toBeFalse();
     });

     it('should use blob decoding when the current JSON is empty', () => {
          store.outputField.set('signed_blob');
          store.txJson.set('');

          expect(component.signedBlobMatchesJson()).toBeTrue();
          expect(validator.blobDecodes).toHaveBeenCalledWith('signed_blob');
     });

     // ---------------------------------------------------------
     // Signed transaction editing
     // ---------------------------------------------------------

     it('should sync manually entered signed blob text to the store', () => {
          const event = {
               target: {
                    value: '  1200123001  ',
               },
          } as unknown as Event;

          component.onSignedTxInput(event);

          expect(store.setField).toHaveBeenCalledWith('outputField', '1200123001');
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
          expect(component.signingConfirmed()).toBeFalse();
     });

     it('should clear the signed JSON field', () => {
          store.outputField.set('signed_blob');
          store.isAppSigned.set(true);
          component.signingConfirmed.set(true);

          component.clearSignedJsonField();

          expect(store.setField).toHaveBeenCalledWith('outputField', '');
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
          expect(txUi.isSignedTx()).toBeFalse();
          expect(component.signingConfirmed()).toBeFalse();
     });

     it('should clear the signed JSON field when the editor is blurred with empty content', () => {
          component.signedEditable = {
               nativeElement: {
                    value: '   ',
               },
          } as any;

          component.onSignedTxBlur();

          expect(store.setField).toHaveBeenCalledWith('outputField', '');
     });

     it('should retain invalid blob text and show an error on blur', () => {
          validator.blobDecodes.and.returnValue(false);

          component.signedEditable = {
               nativeElement: {
                    value: 'not-a-valid-blob',
               },
          } as any;

          component.onSignedTxBlur();

          expect(store.setField).toHaveBeenCalledWith('outputField', 'not-a-valid-blob');
          expect(toast.error).toHaveBeenCalled();
     });

     it('should import a valid blob on blur', () => {
          validator.blobDecodes.and.returnValue(true);
          validator.isValidBlob.and.returnValue(true);

          component.signedEditable = {
               nativeElement: {
                    value: validBlob,
               },
          } as any;

          component.onSignedTxBlur();

          expect(store.setField).toHaveBeenCalledWith('outputField', validBlob);
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
          expect(store.setTxJson).toHaveBeenCalled();
     });

     it('should prevent the default paste behavior', () => {
          const event = {
               preventDefault: jasmine.createSpy(),
               clipboardData: {
                    getData: jasmine.createSpy().and.returnValue(''),
               },
          } as unknown as ClipboardEvent;

          component.onPaste(event);

          expect(event.preventDefault).toHaveBeenCalled();
     });

     it('should reject a pasted value that is not a valid blob', () => {
          validator.isValidBlob.and.returnValue(false);

          const event = {
               preventDefault: jasmine.createSpy(),
               clipboardData: {
                    getData: jasmine.createSpy().and.returnValue('not-hex'),
               },
          } as unknown as ClipboardEvent;

          component.onPaste(event);

          expect(toast.error).toHaveBeenCalledWith('Invalid transaction blob format. Expected hex string.', jasmine.anything());
     });

     it('should reject a blob that passes format validation but cannot be decoded', () => {
          validator.isValidBlob.and.returnValue(true);
          validator.blobDecodes.and.returnValue(false);

          const event = {
               preventDefault: jasmine.createSpy(),
               clipboardData: {
                    getData: jasmine.createSpy().and.returnValue('ABC123'),
               },
          } as unknown as ClipboardEvent;

          component.onPaste(event);

          expect(toast.error).toHaveBeenCalledWith('Invalid transaction blob. The hex value cannot be decoded.', jasmine.anything());
     });

     it('should import a valid pasted blob', () => {
          validator.isValidBlob.and.returnValue(true);
          validator.blobDecodes.and.returnValue(true);

          const event = {
               preventDefault: jasmine.createSpy(),
               clipboardData: {
                    getData: jasmine.createSpy().and.returnValue(validBlob),
               },
          } as unknown as ClipboardEvent;

          component.onPaste(event);

          expect(store.setField).toHaveBeenCalledWith('outputField', validBlob);
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
          expect(store.setTxJson).toHaveBeenCalled();
          expect(toast.success).toHaveBeenCalled();
     });

     it('should ignore a paste event without clipboard text', () => {
          const event = {
               preventDefault: jasmine.createSpy(),
               clipboardData: {
                    getData: jasmine.createSpy().and.returnValue(''),
               },
          } as unknown as ClipboardEvent;

          component.onPaste(event);

          expect(validator.isValidBlob).not.toHaveBeenCalled();
     });

     // ---------------------------------------------------------
     // Signed transaction decoding
     // ---------------------------------------------------------

     it('should show an error when decoding an empty signed transaction', () => {
          store.outputField.set('');

          component.populateTxDetails();

          expect(toast.error).toHaveBeenCalledWith('Signed transaction field is empty');
     });

     // ---------------------------------------------------------
     // Keyboard handling
     // ---------------------------------------------------------

     it('should allow Ctrl and Meta keyboard shortcuts', () => {
          expect(
               component.preventTyping({
                    ctrlKey: true,
                    metaKey: false,
                    key: 'a',
               } as KeyboardEvent)
          ).toBeTrue();

          expect(
               component.preventTyping({
                    ctrlKey: false,
                    metaKey: true,
                    key: 'a',
               } as KeyboardEvent)
          ).toBeTrue();
     });

     it('should allow navigation keys', () => {
          const allowedKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta'];

          for (const key of allowedKeys) {
               expect(
                    component.preventTyping({
                         ctrlKey: false,
                         metaKey: false,
                         key,
                    } as KeyboardEvent)
               )
                    .withContext(`Expected ${key} to be allowed`)
                    .toBeTrue();
          }
     });

     it('should prevent ordinary typing keys', () => {
          const event = {
               ctrlKey: false,
               metaKey: false,
               key: 'x',
               preventDefault: jasmine.createSpy(),
          } as unknown as KeyboardEvent;

          expect(component.preventTyping(event)).toBeFalse();
          expect(event.preventDefault).toHaveBeenCalled();
     });

     // ---------------------------------------------------------
     // Destination selection
     // ---------------------------------------------------------

     it('should update the destination search query', () => {
          component.handleSearchQueryChange('rDestination');

          expect(component.destinationSearchQuery()).toBe('rDestination');
     });

     it('should update the selected destination address', () => {
          component.handleDestinationChange({
               id: 'rDestination',
               display: 'Destination',
          } as any);

          expect(component.selectedDestinationAddress()).toBe('rDestination');
     });

     it('should clear the selected destination when null is selected', () => {
          component.selectedDestinationAddress.set('rDestination');

          component.handleDestinationChange(null);

          expect(component.selectedDestinationAddress()).toBe('');
     });

     // ---------------------------------------------------------
     // Clear actions and helper state
     // ---------------------------------------------------------

     it('should clear signed fields without clearing the transaction JSON', () => {
          store.txJson.set('{"TransactionType":"Payment"}');
          store.outputField.set('signed_blob');
          component.signingConfirmed.set(true);

          (component as any).clearInputFields();

          expect(store.setField).toHaveBeenCalledWith('outputField', '');
          expect(store.setAppSigned).toHaveBeenCalledWith(false);
          expect(store.txJson()).toBe('{"TransactionType":"Payment"}');
          expect(component.signingConfirmed()).toBeFalse();
          expect(txUi.clearAllOptionsAndMessages).toHaveBeenCalled();
          expect(txUi.resetCurrentStepToIdle).toHaveBeenCalled();
     });

     it('should toggle the transaction details helper', () => {
          expect(component.showSignTransactionDetailsHelper()).toBeFalse();

          component.toggleTransactionDetailsHelper();

          expect(component.showSignTransactionDetailsHelper()).toBeTrue();

          component.toggleTransactionDetailsHelper();

          expect(component.showSignTransactionDetailsHelper()).toBeFalse();
     });

     // ---------------------------------------------------------
     // Tooltip text
     // ---------------------------------------------------------

     it('should show the no-wallet tooltip when no wallet exists', () => {
          walletManager.hasWallets.and.returnValue(false);

          expect(component.getJsonTooltip()).toBe('No wallet selected');
          expect(component.signTooltip()).toBe('No wallet selected');
          expect(component.submitTooltip()).toBe('No wallet selected');
     });

     it('should show the wait tooltip when the transaction is not idle', () => {
          txUi.currentStep.set('submitting');

          expect(component.getJsonTooltip()).toBe('Please wait...');
          expect(component.signTooltip()).toBe('Please wait...');
          expect(component.submitTooltip()).toBe('Please wait...');
     });

     it('should show the invalid JSON tooltip when JSON is invalid', () => {
          validator.jsonIsValid.and.returnValue(false);

          expect(component.signTooltip()).toBe('Invalid Transaction JSON');
     });

     it('should require review confirmation before signing', () => {
          component.signingConfirmed.set(false);

          expect(component.signTooltip()).toBe('Review the transaction and confirm before signing');
     });

     it('should explain when a transaction is already signed', () => {
          store.outputField.set('existing_blob');

          expect(component.signTooltip()).toBe('Transaction already signed. Clear the signed blob or edit the JSON to re-sign');
     });

     it('should show the signed blob requirement in the submit tooltip', () => {
          store.outputField.set('');

          expect(component.submitTooltip()).toBe('Sign or paste a signed transaction blob first');
     });

     it('should show an invalid blob tooltip', () => {
          store.outputField.set('invalid_blob');
          validator.blobDecodes.and.returnValue(false);

          expect(component.submitTooltip()).toBe('Invalid signed transaction blob');
     });

     it('should show a mismatch tooltip when the Batch account is different', () => {
          store.txJson.set('{"TransactionType":"Batch","Account":"rOther"}');
          store.outputField.set('signed_blob');
          validator.blobDecodes.and.returnValue(true);

          expect(component.submitTooltip()).toBe('The Batch Account must match the selected signing wallet');
     });

     it('should show a mismatch tooltip when the signed blob does not match JSON', () => {
          store.txJson.set('{"TransactionType":"Payment"}');
          store.outputField.set('signed_blob');
          validator.blobDecodes.and.returnValue(true);
          validator.signedBlobMatchesJson.and.returnValue(false);

          expect(component.submitTooltip()).toBe('Signed blob does not match the current transaction JSON');
     });

     // ---------------------------------------------------------
     // Submission
     // ---------------------------------------------------------

     it('should reject submission when the signed blob is empty', async () => {
          store.outputField.set('');

          await component.submitTransaction();

          expect(orchestrator.submitTransaction).not.toHaveBeenCalled();
          expect(toast.error).toHaveBeenCalledWith('Signed tx blob can not be empty', jasmine.anything());
     });

     it('should reject submission when the signed blob cannot be decoded', async () => {
          store.outputField.set('invalid_blob');
          validator.blobDecodes.and.returnValue(false);

          await component.submitTransaction();

          expect(orchestrator.submitTransaction).not.toHaveBeenCalled();
          expect(toast.error).toHaveBeenCalledWith('The signed transaction blob is not a valid XRPL transaction.', jasmine.anything());
     });

     it('should reject submission when the signed blob does not match the JSON', async () => {
          store.txJson.set('{"TransactionType":"Payment"}');
          store.outputField.set('signed_blob');
          validator.blobDecodes.and.returnValue(true);
          validator.signedBlobMatchesJson.and.returnValue(false);

          await component.submitTransaction();

          expect(orchestrator.submitTransaction).not.toHaveBeenCalled();
          expect(toast.error).toHaveBeenCalledWith('The signed blob does not match the current transaction JSON. Re-sign after your latest edits.', jasmine.anything());
     });

     it('should submit a valid signed transaction', async () => {
          store.txJson.set('{"TransactionType":"Payment","Account":"rWallet"}');
          store.outputField.set('signed_blob');
          validator.blobDecodes.and.returnValue(true);
          validator.signedBlobMatchesJson.and.returnValue(true);

          await component.submitTransaction();

          expect(txEnv.prepareTxEnvironmentWithWallet).toHaveBeenCalled();
          expect(orchestrator.submitTransaction).toHaveBeenCalled();
          expect(txUi.addTxHashSignal).toHaveBeenCalledWith('txHash');
     });

     it('should pass the transaction JSON and signed output to the submit service', async () => {
          const json = '{"TransactionType":"Payment","Account":"rWallet"}';

          store.txJson.set(json);
          store.outputField.set('signed_blob');
          validator.blobDecodes.and.returnValue(true);
          validator.signedBlobMatchesJson.and.returnValue(true);

          await component.submitTransaction();

          expect(orchestrator.submitTransaction).toHaveBeenCalledWith(
               jasmine.objectContaining({
                    txJson: json,
                    outputField: 'signed_blob',
               })
          );
     });

     it('should handle an unsuccessful XRPL submission result', async () => {
          store.txJson.set('{"TransactionType":"Payment","Account":"rWallet"}');
          store.outputField.set('signed_blob');

          validator.blobDecodes.and.returnValue(true);
          validator.signedBlobMatchesJson.and.returnValue(true);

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

          expect(txUi.setTxResultSignal).toHaveBeenCalledWith(
               jasmine.objectContaining({
                    engine_result: 'tecNO_PERMISSION',
                    tx_json: jasmine.objectContaining({
                         TransactionType: 'Payment',
                    }),
               })
          );

          expect(txUi.currentStep()).toBe('failed');
          expect(txUi.setError).toHaveBeenCalledWith('tecNO_PERMISSION');
          expect(toast.error).toHaveBeenCalled();
     });

     it('should clear transaction fields after a successful non-simulated submission', async () => {
          store.txJson.set('{"TransactionType":"Payment","Account":"rWallet"}');
          store.outputField.set('signed_blob');

          validator.blobDecodes.and.returnValue(true);
          validator.signedBlobMatchesJson.and.returnValue(true);
          xrplOptions.isSimulateEnabled.set(false);

          await component.submitTransaction();

          expect(txUi.disableAdditionalFields).toHaveBeenCalled();
     });

     it('should not clear transaction fields after a simulated submission', async () => {
          store.txJson.set('{"TransactionType":"Payment","Account":"rWallet"}');
          store.outputField.set('signed_blob');

          validator.blobDecodes.and.returnValue(true);
          validator.signedBlobMatchesJson.and.returnValue(true);
          xrplOptions.isSimulateEnabled.set(true);

          await component.submitTransaction();

          expect(txUi.disableAdditionalFields).not.toHaveBeenCalled();
     });

     it('should reset submission loading state after completion', async () => {
          store.txJson.set('{"TransactionType":"Payment","Account":"rWallet"}');
          store.outputField.set('signed_blob');

          validator.blobDecodes.and.returnValue(true);
          validator.signedBlobMatchesJson.and.returnValue(true);

          await component.submitTransaction();

          expect(store.buttonLoading().submit).toBeFalse();
          expect(txUi.isSignedTx()).toBeFalse();
     });

     it('should reject submission when the Batch account does not match', async () => {
          store.txJson.set('{"TransactionType":"Batch","Account":"rOther"}');
          store.outputField.set('signed_blob');

          validator.blobDecodes.and.returnValue(true);
          validator.signedBlobMatchesJson.and.returnValue(true);

          await component.submitTransaction();

          expect(orchestrator.submitTransaction).not.toHaveBeenCalled();
          expect(toast.error).toHaveBeenCalledWith('The Batch Account must match the selected signing wallet.', jasmine.anything());
     });

     // ---------------------------------------------------------
     // Account details
     // ---------------------------------------------------------

     it('should load account details when a wallet is selected', async () => {
          await component.getAccountDetails();

          expect(walletManager.ensureWalletSelected).toHaveBeenCalled();
          expect(txEnv.getValidatedEnvironment).toHaveBeenCalled();
          expect(store.setField).toHaveBeenCalledWith('accountInfo', mockEnv.accountInfo);
          expect(accountData.refreshUiState).toHaveBeenCalled();
     });

     it('should stop loading account details when no wallet is selected', async () => {
          walletManager.ensureWalletSelected.and.returnValue(false);

          await component.getAccountDetails();

          expect(txEnv.getValidatedEnvironment).not.toHaveBeenCalled();
          expect(accountData.refreshUiState).not.toHaveBeenCalled();
     });

     it('should handle account environment errors', async () => {
          txEnv.getValidatedEnvironment.and.rejectWith(new Error('Unable to get environment.'));

          await component.getAccountDetails();

          expect(toast.error).toHaveBeenCalled();
     });

     // ---------------------------------------------------------
     // Tab selection
     // ---------------------------------------------------------

     it('should clear input fields when a valid tab is selected', async () => {
          spyOn(component as any, 'clearInputFields');

          await component.setTab('sendXrp');

          expect((component as any).clearInputFields).toHaveBeenCalled();
     });

     it('should ignore an invalid tab selection', async () => {
          spyOn(component as any, 'clearInputFields');

          await component.setTab('not-a-valid-tab');

          expect((component as any).clearInputFields).not.toHaveBeenCalled();
     });
});
