import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { AccountSponsorshipComponent } from './account-sponsorship.component';
import { WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { XrpReserveService } from '../../services/shared/xrp-reserve/xrp-reserve.service';
import { SponsorshipStoreService } from '../../services/sponsorship/sponsorship-store/sponsorship-store.service';
import { SponsorshipTransactionBuilderService } from '../../services/sponsorship/sponsorship-transaction-builder/sponsorship-transaction-builder.service';
import { SponsorshipTransactionOrchestratorService } from '../../services/sponsorship/sponsorship-transaction-orchestrator/sponsorship-transaction-orchestrator.service';
import { SponsorshipTransactionViewModelService } from '../../services/sponsorship/sponsorship-transaction-view-model/sponsorship-transaction-view-model.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';

describe('AccountSponsorshipComponent', () => {
     let store: any;
     let viewModel: any;
     let walletManager: any;
     let txEnvironment: any;
     let reserveService: any;
     let builder: any;
     let orchestrator: any;

     beforeEach(() => {
          store = {
               accountSponsor: signal(null),
               accountObjects: signal([]),
               ledgerObjects: signal([]),
               cosignValidationError: signal(''),
               cosignReferenceFee: signal(''),
               signedTransactionInput: signal(''),
               signedTransactionJson: signal(''),
               signedTransactionBlob: signal(''),
               signingHash: signal(''),
               isLedgerLoading: signal(false),
               getFormState: jasmine.createSpy().and.callFake(() => ({
                    counterpartyAddress: '',
                    feeBudgetDeltaXrp: '',
                    maxFeeXrp: '',
                    ownerCountDelta: '',
                    feeSignatureRequirement: 'unchanged',
                    reserveSignatureRequirement: 'unchanged',
                    transferAction: 'end',
                    objectId: '',
                    transferSponsee: '',
                    newSponsorAddress: '',
                    signedTransactionInput: '',
               })),
               setField: jasmine.createSpy(),
               resetForm: jasmine.createSpy(),
               clearCosignTransaction: jasmine.createSpy(),
               clearSignedTransaction: jasmine.createSpy(),
          };
          walletManager = {
               wallets: signal([]),
               selectedIndex: signal(0),
               selectedWallet: signal(null),
               hasWallets: signal(false),
               getSelectedWallet: jasmine.createSpy().and.returnValue(null),
               getSelectedIndex: jasmine.createSpy().and.returnValue(0),
          };
          txEnvironment = { prepareTxEnvironmentWithWallet: jasmine.createSpy().and.resolveTo(null) };
          reserveService = { network: jasmine.createSpy().and.returnValue('testnet'), clearReserves: jasmine.createSpy(), refreshReserves: jasmine.createSpy() };
          builder = { buildSponsorshipSet: jasmine.createSpy().and.returnValue({ TransactionType: 'SponsorshipSet' }), buildSponsorshipTransfer: jasmine.createSpy().and.returnValue({ TransactionType: 'SponsorshipTransfer' }) };
          orchestrator = { executeTransaction: jasmine.createSpy().and.resolveTo({ success: false, error: 'Failed' }), signAsSponsor: jasmine.createSpy() };
          viewModel = {
               activeTab: signal('manage'),
               accountSummary: signal({ walletName: 'Wallet', sponsorshipEntries: 0, sponsoredEntries: 0 }),
               buildLedgerState: jasmine.createSpy().and.returnValue({ ledgerObjects: [], accountSponsor: null }),
          };

          TestBed.configureTestingModule({
               providers: [
                    { provide: WalletManagerService, useValue: walletManager },
                    {
                         provide: TransactionUiService,
                         useValue: {
                              currentStep: signal('idle'),
                              wantsOptions: signal(false),
                              warningMessage: '',
                              suppressTxClear: signal(false),
                              clearAllOptionsAndMessages: jasmine.createSpy(),
                              clearWarning: jasmine.createSpy(),
                              setWarning: jasmine.createSpy(),
                              setError: jasmine.createSpy(),
                              setInfoMessage: jasmine.createSpy(),
                              resetCurrentStepToIdle: jasmine.createSpy(),
                              clearTxResultsHash: jasmine.createSpy(),
                              clearMessages: jasmine.createSpy(),
                              explorerUrl: signal(''),
                         },
                    },
                    {
                         provide: TransactionDropdownService,
                         useValue: {
                              loadCustomDestinations: jasmine.createSpy(),
                              setupAutoSelectOnValidTypedAddress: jasmine.createSpy(),
                              allDestinations: jasmine.createSpy().and.returnValue(signal([])),
                              destinationMap: jasmine.createSpy().and.returnValue(signal(new Map())),
                              destinationItems: jasmine.createSpy().and.returnValue(signal([])),
                              selectedDestinationItem: jasmine.createSpy().and.returnValue(signal(null)),
                              filteredDestinations: jasmine.createSpy().and.returnValue(signal([])),
                              destinationDisplay: jasmine.createSpy().and.returnValue(signal('')),
                              customDestinations: signal([]),
                         },
                    },
                    { provide: WalletDataService, useValue: {} },
                    { provide: TxEnvironmentService, useValue: txEnvironment },
                    { provide: CopyUtilService, useValue: {} },
                    { provide: ToastService, useValue: { error: jasmine.createSpy(), success: jasmine.createSpy() } },
                    { provide: AcccountDataService, useValue: { refreshUiState: jasmine.createSpy() } },
                    { provide: StorageService, useValue: {} },
                    { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})), queryParams: of({}), snapshot: { queryParams: {}, queryParamMap: convertToParamMap({}) } } },
                    { provide: ConnectionGuardService, useValue: { isConnectionReady: jasmine.createSpy().and.returnValue(true) } },
                    { provide: XrpReserveService, useValue: reserveService },
                    { provide: SponsorshipStoreService, useValue: store },
                    { provide: SponsorshipTransactionBuilderService, useValue: builder },
                    { provide: SponsorshipTransactionOrchestratorService, useValue: orchestrator },
                    { provide: SponsorshipTransactionViewModelService, useValue: viewModel },
                    { provide: RightPanelService, useValue: { setPanel: jasmine.createSpy(), clearPanel: jasmine.createSpy() } },
               ],
          });
     });

     it('creates and validates initial action state', () => {
          const component = TestBed.runInInjectionContext(() => new AccountSponsorshipComponent());
          expect(component).toBeTruthy();
          expect(component.canPerformAction()).toBeFalse();
          expect(component.getButtonTooltip()).toContain('wallet');
     });

     it('covers tab changes and field clearing', () => {
          const component = TestBed.runInInjectionContext(() => new AccountSponsorshipComponent());
          component.setTab('ledger');
          expect(viewModel.activeTab()).toBe('ledger');
          component.clearFields();
          expect(store.resetForm).toHaveBeenCalled();
          component.ngOnDestroy();
          expect(component.validationErrors()).toEqual([]);
     });

     it('covers missing-wallet submission guards', async () => {
          const component = TestBed.runInInjectionContext(() => new AccountSponsorshipComponent());
          await component.submitSponsorshipSet();
          await component.submitSponsorshipTransfer();
          component.signAsSponsor();
     });

     it('covers account details with no selected wallet', async () => {
          const component = TestBed.runInInjectionContext(() => new AccountSponsorshipComponent());
          await component.getAccountDetails();
          expect(store.setField).toHaveBeenCalledWith('ledgerObjects', []);
          expect(store.setField).toHaveBeenCalledWith('isLedgerLoading', false);
     });

     it('covers selected-wallet account details and refresh', async () => {
          const wallet = { classicAddress: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL', address: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL', name: 'Wallet', seed: 'seed' };
          walletManager.wallets.set([wallet]);
          walletManager.selectedWallet.set(wallet);
          walletManager.hasWallets.set(true);
          walletManager.getSelectedWallet.and.returnValue(wallet);
          const env = {
               wallet,
               client: { request: jasmine.createSpy().and.resolveTo({ result: {} }) },
               accountInfo: { result: { account_data: {} } },
               accountObjects: { result: { account_objects: [] } },
          };
          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo(env);
          reserveService.refreshReserves.and.returnValue(undefined);
          const rates = { baseReserve: 1, ownerReserve: 0.2 };
          const component = TestBed.runInInjectionContext(() => new AccountSponsorshipComponent());
          (component as any).xrplCache.getXrpReserve = jasmine.createSpy().and.resolveTo(rates);
          await component.getAccountDetails(true);
          expect(reserveService.clearReserves).toHaveBeenCalled();
          expect(viewModel.buildLedgerState).toHaveBeenCalled();
     });

     it('covers submit and sign methods with a selected wallet', async () => {
          const wallet = { classicAddress: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL', address: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL', name: 'Wallet', seed: 'seed' };
          walletManager.getSelectedWallet.and.returnValue(wallet);
          store.getFormState.and.returnValue({
               counterpartyAddress: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL',
               sponsorshipRole: 'sponsor',
               feeBudgetDeltaXrp: '',
               maxFeeXrp: '',
               ownerCountDelta: '',
               feeSignatureRequirement: 'unchanged',
               reserveSignatureRequirement: 'unchanged',
               deleteSponsorship: false,
               transferAction: 'end',
               transferSponsee: '',
               objectId: '',
               newSponsorAddress: '',
               signedTransactionInput: '',
          });
          const component = TestBed.runInInjectionContext(() => new AccountSponsorshipComponent());
          component.currentWallet.set(wallet);
          await component.submitSponsorshipSet();
          await component.submitSponsorshipSet(true);
          await component.submitSponsorshipTransfer();
          store.signedTransactionInput = signal('{}');
          orchestrator.signAsSponsor.and.returnValue({ tx: {}, txBlob: 'blob', hash: 'hash' });
          component.signAsSponsor();
          expect(builder.buildSponsorshipSet).toHaveBeenCalled();
          expect(builder.buildSponsorshipTransfer).toHaveBeenCalled();
     });

     it('covers tab routing, right panel variants, and invalid tab fallback', async () => {
          const component = TestBed.runInInjectionContext(() => new AccountSponsorshipComponent());
          component.setTab('unknown');
          component.setTab('manage');
          component.setTab('cosign');
          component.setTab('transfer');
          component.setTab('delete');
          component.setTab('ledger');
          expect(viewModel.activeTab()).toBe('ledger');
          component.ngOnInit();
          await (component as any).onSelectedWalletIndexChange();
          (component as any).clearInputFields();
          expect(store.resetForm).toHaveBeenCalled();
     });

     it('covers action eligibility and tooltips across tabs', () => {
          const wallet = { classicAddress: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL', address: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL', name: 'Wallet', seed: 'seed' };
          walletManager.wallets.set([wallet]);
          walletManager.selectedWallet.set(wallet);
          walletManager.hasWallets.set(true);
          walletManager.getSelectedWallet.and.returnValue(wallet);
          const component = TestBed.runInInjectionContext(() => new AccountSponsorshipComponent());
          component.currentWallet.set(wallet);

          store.getFormState.and.returnValue({
               counterpartyAddress: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL',
               feeBudgetDeltaXrp: 'abc',
               maxFeeXrp: '-1',
               ownerCountDelta: '0',
               feeSignatureRequirement: 'unchanged',
               reserveSignatureRequirement: 'unchanged',
               transferAction: 'end',
               objectId: 'bad',
               transferSponsee: 'rAddress',
               newSponsorAddress: 'rAddress',
               signedTransactionInput: '',
          });
          viewModel.activeTab.set('manage');
          expect(component.canPerformAction()).toBeFalse();
          expect(component.getButtonTooltip()).toContain('Fee budget');

          store.getFormState.and.returnValue({
               counterpartyAddress: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL',
               feeBudgetDeltaXrp: '',
               maxFeeXrp: '',
               ownerCountDelta: '',
               feeSignatureRequirement: 'unchanged',
               reserveSignatureRequirement: 'unchanged',
          });
          expect(component.canPerformAction()).toBeFalse();
          expect(component.getButtonTooltip()).toContain('at least');

          store.getFormState.and.returnValue({
               counterpartyAddress: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL',
               feeBudgetDeltaXrp: '1',
               maxFeeXrp: '',
               ownerCountDelta: '',
               feeSignatureRequirement: 'unchanged',
               reserveSignatureRequirement: 'unchanged',
          });
          expect(component.canPerformAction()).toBeTrue();

          viewModel.activeTab.set('delete');
          store.getFormState.and.returnValue({ counterpartyAddress: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL' });
          expect(component.canPerformAction()).toBeTrue();
          store.getFormState.and.returnValue({ counterpartyAddress: 'bad' });
          expect(component.canPerformAction()).toBeFalse();
          expect(component.getButtonTooltip()).toContain('counterparty');

          viewModel.activeTab.set('transfer');
          store.getFormState.and.returnValue({ transferAction: 'end', objectId: 'bad', transferSponsee: '', newSponsorAddress: '' });
          expect(component.canPerformAction()).toBeFalse();
          expect(component.getButtonTooltip()).toContain('64-character');

          store.getFormState.and.returnValue({ transferAction: 'end', objectId: '', transferSponsee: '', newSponsorAddress: '' });
          store.accountSponsor.set({ Account: 'rSponsor' });
          expect(component.canPerformAction()).toBeTrue();
          store.accountSponsor.set(null);
          expect(component.canPerformAction()).toBeFalse();
          expect(component.getButtonTooltip()).toContain('sponsee');

          store.getFormState.and.returnValue({ transferAction: 'end', objectId: '', transferSponsee: 'bad', newSponsorAddress: '' });
          expect(component.canPerformAction()).toBeFalse();
          expect(component.getButtonTooltip()).toContain('valid sponsee');

          store.getFormState.and.returnValue({ transferAction: 'end', objectId: '', transferSponsee: wallet.classicAddress, newSponsorAddress: '' });
          expect(component.canPerformAction()).toBeFalse();
          expect(component.getButtonTooltip()).toContain('differ');

          store.getFormState.and.returnValue({ transferAction: 'create', objectId: '', transferSponsee: '', newSponsorAddress: 'bad' });
          expect(component.canPerformAction()).toBeFalse();
          expect(component.getButtonTooltip()).toContain('new sponsor');
          store.getFormState.and.returnValue({ transferAction: 'create', objectId: '', transferSponsee: '', newSponsorAddress: wallet.classicAddress });
          expect(component.canPerformAction()).toBeFalse();
          expect(component.getButtonTooltip()).toContain('differ');

          viewModel.activeTab.set('cosign');
          store.getFormState.and.returnValue({ signedTransactionInput: '', transferAction: 'end', objectId: '', transferSponsee: '', newSponsorAddress: '' });
          store.signedTransactionInput.set('');
          expect(component.canPerformAction()).toBeFalse();
          expect(component.getButtonTooltip()).toContain('Paste');
          store.signedTransactionInput.set('{}');
          store.cosignValidationError.set('Invalid');
          store.getFormState.and.returnValue({ signedTransactionInput: '{}', transferAction: 'end', objectId: '', transferSponsee: '', newSponsorAddress: '' });
          expect(component.canPerformAction()).toBeFalse();
          expect(component.getButtonTooltip()).toBe('Invalid');

          viewModel.activeTab.set('ledger');
          store.isLedgerLoading.set(true);
          expect(component.canPerformAction()).toBeFalse();
          expect(component.getButtonTooltip()).toContain('loading');
     });

     it('covers account details stale, cache, network, success, and error paths', async () => {
          const wallet = { classicAddress: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL', address: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL', name: 'Wallet', seed: 'seed' };
          walletManager.wallets.set([wallet]);
          walletManager.selectedWallet.set(wallet);
          walletManager.hasWallets.set(true);
          walletManager.getSelectedWallet.and.returnValue(wallet);
          reserveService.network.and.returnValue('testnet');
          const env = {
               wallet,
               client: { request: jasmine.createSpy().and.resolveTo({ result: {} }) },
               accountInfo: { result: { account_data: {} } },
               accountObjects: { result: { account_objects: [{ LedgerEntryType: 'Ticket', index: 'A'.repeat(64) }] } },
          };
          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo(env);
          (TestBed.runInInjectionContext(() => new AccountSponsorshipComponent()) as any).xrplCache.getXrpReserve = jasmine.createSpy().and.resolveTo({ baseReserve: 1, ownerReserve: 0.2 });
          const component = TestBed.runInInjectionContext(() => new AccountSponsorshipComponent());
          (component as any).xrplCache.getXrpReserve = jasmine.createSpy().and.resolveTo({ baseReserve: 1, ownerReserve: 0.2 });

          await component.getAccountDetails(false);
          await component.getAccountDetails(false);
          await component.getAccountDetails(true);
          expect(reserveService.clearReserves).toHaveBeenCalled();
          expect(viewModel.buildLedgerState).toHaveBeenCalled();

          txEnvironment.prepareTxEnvironmentWithWallet.and.rejectWith(new Error('network failure'));
          await component.getAccountDetails(true);

          reserveService.network.and.returnValue('devnet');
          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo(env);
          await component.getAccountDetails(true);
     });

     it('covers submit catch, delete, transfer success paths, and sign failures', async () => {
          const wallet = { classicAddress: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL', address: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL', name: 'Wallet', seed: 'seed' };
          walletManager.getSelectedWallet.and.returnValue(wallet);
          const form = {
               counterpartyAddress: 'rAddress',
               sponsorshipRole: 'sponsor',
               feeBudgetDeltaXrp: '',
               maxFeeXrp: '',
               ownerCountDelta: '',
               feeSignatureRequirement: 'unchanged',
               reserveSignatureRequirement: 'unchanged',
               deleteSponsorship: false,
               transferAction: 'end',
               transferSponsee: 'rSponsee',
               objectId: '',
               newSponsorAddress: '',
               signedTransactionInput: '{}',
          };
          store.getFormState.and.returnValue(form);
          const component = TestBed.runInInjectionContext(() => new AccountSponsorshipComponent());

          builder.buildSponsorshipSet.and.throwError(new Error('build failed'));
          await component.submitSponsorshipSet();
          expect((component as any).toastService.error).toHaveBeenCalled();

          builder.buildSponsorshipSet.and.returnValue({ TransactionType: 'SponsorshipSet' });
          orchestrator.executeTransaction.and.resolveTo({ success: false, error: '' });
          await component.submitSponsorshipSet(true);

          orchestrator.executeTransaction.and.resolveTo({
               success: true,
               needsSponsorSignature: true,
               partialSignedTxBlob: '{"Fee":"10"}',
               partialSignedTxHash: 'hash',
          });
          await (component as any).executeTransaction({ TransactionType: 'SponsorshipSet' });
          expect(viewModel.activeTab()).toBe('cosign');

          orchestrator.executeTransaction.and.resolveTo({ success: true, simulated: true, hash: 'simhash' });
          await component.submitSponsorshipTransfer();

          orchestrator.executeTransaction.and.resolveTo({ success: true });
          await component.submitSponsorshipTransfer();

          orchestrator.signAsSponsor.and.throwError(new Error('sign failed'));
          component.signAsSponsor();
          expect(store.setField).toHaveBeenCalledWith('cosignValidationError', 'sign failed');

          walletManager.getSelectedWallet.and.returnValue(null);
          component.signAsSponsor();
          expect(store.setField).toHaveBeenCalledWith('cosignValidationError', 'Select the sponsor wallet first.');
     });
});
