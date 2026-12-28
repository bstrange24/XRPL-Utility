import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SponsorshipStoreService } from '../../../services/sponsorship/sponsorship-store/sponsorship-store.service';
import { WalletManagerService } from '../../../services/wallets/manager/wallet-manager.service';
import { TransactionDropdownService } from '../../../services/transaction-dropdown/transaction-dropdown.service';
import { CopyUtilService } from '../../../services/utils/copy-util/copy-util.service';
import { SponsorshipTransactionViewModelService } from '../../../services/sponsorship/sponsorship-transaction-view-model/sponsorship-transaction-view-model.service';
import { SignTransationStoreService } from '../../../services/sign-transactions/sign-transaction-store/sign-transation-store.service';
import { SignTransactionValidatorService } from '../../../services/shared/validators/sign-transaction-validator/sign-transaction-validator.service';
import { SponsorshipTransactionOrchestratorService } from '../../../services/sponsorship/sponsorship-transaction-orchestrator/sponsorship-transaction-orchestrator.service';
import { SponsorshipManageComponent } from './sponsorship-manage/sponsorship-manage.component';
import { SponsorshipDeleteComponent } from './sponsorship-delete/sponsorship-delete.component';
import { SponsorshipTransferComponent } from './sponsorship-transfer/sponsorship-transfer.component';
import { SponsorshipLedgerComponent } from './sponsorship-ledger/sponsorship-ledger.component';
import { SponsorshipCosignComponent } from './sponsorship-cosign/sponsorship-cosign.component';

describe('Account sponsorship tab components', () => {
     let store: any;
     let walletManager: any;
     let transactionDropdown: any;
     let cosignOrchestrator: any;
     let signValidator: any;

     beforeEach(() => {
          store = {
               counterpartyAddress: signal(''),
               feeBudgetDeltaXrp: signal(''),
               maxFeeXrp: signal(''),
               ownerCountDelta: signal(''),
               feeSignatureRequirement: signal('unchanged'),
               reserveSignatureRequirement: signal('unchanged'),
               sponsorshipRole: signal('sponsor'),
               transferAction: signal('end'),
               transferSponsee: signal(''),
               newSponsorAddress: signal(''),
               objectId: signal(''),
               accountObjects: signal([]),
               ledgerObjects: signal([]),
               signedTransactionInput: signal(''),
               signedTransactionJson: signal(''),
               signedTransactionBlob: signal(''),
               signingHash: signal(''),
               cosignValidationError: signal(''),
               cosignReferenceFee: signal(''),
               accountSponsor: signal(null),
               setFormField: jasmine.createSpy('setFormField').and.callFake((field: string, value: unknown) => {
                    if (field in store) store[field].set(value);
               }),
               setField: jasmine.createSpy('setField').and.callFake((field: string, value: unknown) => {
                    if (field in store) store[field].set(value);
               }),
               clearCosignTransaction: jasmine.createSpy('clearCosignTransaction'),
               clearSignedTransaction: jasmine.createSpy('clearSignedTransaction'),
          };
          walletManager = {
               selectedWallet: signal(null),
               wallets: signal([]),
               getSelectedWallet: jasmine.createSpy().and.returnValue(null),
          };
          transactionDropdown = {
               customDestinations: signal([]),
               addCustomDestinationIfNew: jasmine.createSpy(),
          };
          cosignOrchestrator = { validateSponsorTransactionInput: jasmine.createSpy() };
          signValidator = { isValidBlob: jasmine.createSpy().and.returnValue(true) };

          TestBed.configureTestingModule({
               providers: [
                    { provide: SponsorshipStoreService, useValue: store },
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: TransactionDropdownService, useValue: transactionDropdown },
                    { provide: CopyUtilService, useValue: { copySignedTx: jasmine.createSpy(), copyAndToast: jasmine.createSpy() } },
                    { provide: SponsorshipTransactionViewModelService, useValue: { getLedgerFieldLabel: jasmine.createSpy().and.returnValue('Field'), getLedgerFields: jasmine.createSpy().and.returnValue([]) } },
                    { provide: SignTransationStoreService, useValue: { setPendingSignedBlob: jasmine.createSpy() } },
                    { provide: SignTransactionValidatorService, useValue: signValidator },
                    { provide: SponsorshipTransactionOrchestratorService, useValue: cosignOrchestrator },
               ],
          });
     });

     it('covers sponsorship manage field validation and selection helpers', () => {
          const component = TestBed.runInInjectionContext(() => new SponsorshipManageComponent());
          fixtureInput(component, 'destinationItems', []);

          component.setField('counterpartyAddress', 'rAddress');
          component.setNumericField('feeBudgetDeltaXrp', 1);
          component.setNumericField('maxFeeXrp', null);
          expect(component.selectedSponseeItem()).toEqual({ id: 'rAddress', display: 'rAddress' });
          component.onSponseeSearchQueryChange('rAddress');
          component.onSponseeSelected({ id: 'rAddress', display: 'Address' });
          component.onSponseeSelected(null);
          expect(component.selectedSignatureRequirementItem('required')).toBeDefined();
          component.updateSignatureRequirement('feeSignatureRequirement', { id: 'required', display: 'Required' });
          component.updateSignatureRequirement('reserveSignatureRequirement', null);
          expect(component.feeBudgetDeltaError()).toBe('');
          expect(component.maxFeeError()).toBe('');
          expect(component.ownerCountDeltaError()).toBe('');
          component.toggleHelper(component.showFeeBudgetHelper);
          expect(component.showFeeBudgetHelper()).toBeTrue();
          store.counterpartyAddress.set('');
          expect(component.selectedSponseeItem()).toBeNull();
          store.feeBudgetDeltaXrp.set('0');
          store.maxFeeXrp.set('-1');
          store.ownerCountDelta.set('0');
          expect(component.feeBudgetDeltaError()).not.toBe('');
          expect(component.maxFeeError()).not.toBe('');
          expect(component.ownerCountDeltaError()).not.toBe('');
          component.updateSignatureRequirement('feeSignatureRequirement', { id: 'not-required', display: 'Not required' });
          expect(component.selectedSignatureRequirementItem('unknown' as any)).toBeNull();
     });

     it('covers delete tab role and counterparty helpers', () => {
          const component = TestBed.runInInjectionContext(() => new SponsorshipDeleteComponent());
          fixtureInput(component, 'destinationItems', []);
          store.counterpartyAddress.set('rAddress');
          expect(component.selectedSponseeItem()).toEqual({ id: 'rAddress', display: 'rAddress' });
          component.onSponseeSearchQueryChange('rAddress');
          component.onSponseeSelected({ id: 'rAddress', display: 'Address' });
          component.onSponseeSelected(null);
          component.updateSponsorshipRole({ id: 'sponsee', display: 'Sponsee' });
          component.updateSponsorshipRole(null);
          component.toggleHelper(component.showCounterpartyHelper);
          expect(component.selectedSponsorshipRoleItem()).toBeDefined();
          store.counterpartyAddress.set('');
          expect(component.selectedSponseeItem()).toBeNull();
          expect(component.selectedSponsorshipRoleItem()).toBeDefined();
     });

     it('covers transfer tab dropdown and validation helpers', () => {
          const component = TestBed.runInInjectionContext(() => new SponsorshipTransferComponent());
          fixtureInput(component, 'destinationItems', []);
          expect(component.isObjectIdValid()).toBeTrue();
          component.updateObjectIdFromInput('invalid');
          expect(component.isObjectIdInvalid()).toBeTrue();
          component.updateObjectIdFromDropdown(null);
          component.updateTransferAction({ id: 'create', display: 'Create' });
          component.updateTransferAction(null);
          component.updateSponsorWallet({ id: 'rSponsor', display: 'Sponsor' });
          component.onNewSponsorSearchQueryChange('rSponsor');
          component.onTransferSponseeSearchQueryChange('rSponsee');
          component.onTransferSponseeSelected({ id: 'rSponsee', display: 'Sponsee' });
          component.toggleHelper(component.showObjectIdHelper);
          expect(component.selectedTransferActionItem()).toBeDefined();
          expect(component.selectedSponsorWalletItem()).toBeNull();
          expect(component.objectIdItems()).toEqual([]);
          walletManager.selectedWallet.set({ classicAddress: 'rSponsor' });
          walletManager.wallets.set([{ classicAddress: 'rSponsor', name: 'Wallet' }]);
          transactionDropdown.customDestinations.set([
               { address: 'rSponsor', name: 'Duplicate' },
               { address: 'rCustom', name: 'Custom' },
          ]);
          store.accountObjects.set([{ LedgerEntryType: 'Ticket', index: 'A'.repeat(64) }, { LedgerEntryType: 'Sponsorship', index: 'B'.repeat(64) }, { LedgerEntryType: 'Offer' }] as any);
          store.objectId.set('C'.repeat(64));
          expect(component.sponsorWalletItems().length).toBe(2);
          expect(component.objectIdItems().length).toBe(1);
          expect(component.selectedObjectIdItem()).toBeNull();
          expect(component.isObjectIdInvalid()).toBeFalse();
          component.onTransferSponseeSelected(null);
          component.updateSponsorWallet(null);
          component.updateObjectIdFromDropdown({ id: 'D'.repeat(64), display: 'Object' });
          component.onNewSponsorSearchQueryChange('');
     });

     it('covers ledger filtering, copying, downloading, and helper toggles', () => {
          const component = TestBed.runInInjectionContext(() => new SponsorshipLedgerComponent());
          store.ledgerObjects.set([
               { LedgerEntryType: 'Sponsorship', index: 'A'.repeat(64) },
               { LedgerEntryType: 'Ticket', index: 'B'.repeat(64) },
          ]);
          expect(component.relationshipCount()).toBe(1);
          expect(component.sponsoredCount()).toBe(1);
          component.setLedgerFilter('relationships');
          expect(component.filteredLedgerObjects().length).toBe(1);
          component.setLedgerFilter('sponsored');
          expect(component.filteredLedgerObjects().length).toBe(1);
          component.setLedgerFilter('all');
          expect(component.filteredLedgerObjects().length).toBe(2);
          expect(component.getObjectId(store.ledgerObjects()[0])).toBe('A'.repeat(64));
          component.copyObjectId(store.ledgerObjects()[0]);
          component.downloadObjectId(store.ledgerObjects()[0]);
          component.downloadObjectId({} as any);
          component.toggleHelper(component.showLedgerHelper);
          expect(component.getObjectId({ ObjectID: 'C'.repeat(64) } as any)).toBe('C'.repeat(64));
          expect(component.getObjectId({} as any)).toBe('');
     });

     it('covers cosign validation, copy, download, clear, and navigation', () => {
          const wallet = { classicAddress: 'rWallet' };
          TestBed.inject(WalletManagerService);
          const component = TestBed.runInInjectionContext(() => new SponsorshipCosignComponent());
          component.updateInput('');
          component.updateInput('{}');
          component.toggleHelper(component.showTransactionHelper);
          component.toggleSignedTxJson();
          component.copyText('');
          component.copyText('signed');
          component.downloadText('', 'blob');
          component.downloadText('{}', 'input');
          component.clearInput();
          component.clearSignedBlob();
          component.goToSignTransactions();
          expect(component.showSignedTxJson()).toBeTrue();
          walletManager.getSelectedWallet.and.returnValue({ classicAddress: 'rSponsor' });
          cosignOrchestrator.validateSponsorTransactionInput.and.callFake(() => {
               throw new Error('Invalid sponsor transaction');
          });
          component.updateInput('{}');
          expect(store.cosignValidationError()).toBe('Invalid sponsor transaction');
          cosignOrchestrator.validateSponsorTransactionInput.and.callFake(() => {
               throw 'invalid';
          });
          component.updateInput('{}');
          expect(store.cosignValidationError()).toBe('The transaction is invalid.');
          signValidator.isValidBlob.and.returnValue(false);
          component.goToSignTransactions();
     });

     it('covers additional manage validation branches', () => {
          const component = TestBed.runInInjectionContext(() => new SponsorshipManageComponent());
          fixtureInput(component, 'destinationItems', [{ id: 'rAddress', display: 'Known' }]);
          component.onSponseeSearchQueryChange('not-an-address');
          store.feeBudgetDeltaXrp.set('abc');
          store.maxFeeXrp.set('abc');
          store.ownerCountDelta.set('9007199254740992');
          expect(component.feeBudgetDeltaError()).not.toBe('');
          expect(component.maxFeeError()).not.toBe('');
          expect(component.ownerCountDeltaError()).not.toBe('');
          store.feeBudgetDeltaXrp.set('');
          store.maxFeeXrp.set('0');
          store.ownerCountDelta.set('-1');
          expect(component.feeBudgetDeltaError()).toBe('');
          expect(component.maxFeeError()).toBe('');
          expect(component.ownerCountDeltaError()).toBe('');
          component.updateSignatureRequirement('feeSignatureRequirement', { id: 'required', display: 'Required' });
          component.updateSignatureRequirement('reserveSignatureRequirement', { id: 'not-required', display: 'Not required' });
          expect(store.feeSignatureRequirement()).toBe('required');
          expect(store.reserveSignatureRequirement()).toBe('not-required');
     });

     it('covers delete interaction validation and role fallbacks', () => {
          const component = TestBed.runInInjectionContext(() => new SponsorshipDeleteComponent());
          fixtureInput(component, 'destinationItems', [{ id: 'rAddress', display: 'Address' }]);
          component.onSponseeSearchQueryChange('rAddress');
          expect(component.selectedSponseeItem()?.display).toBe('Address');
          component.onSponseeSearchQueryChange('invalid');
          component.onSponseeSelected({ id: 'rAddress', display: 'Address' });
          component.onSponseeSelected(null);
          component.updateSponsorshipRole({ id: 'sponsor', display: 'Sponsor' });
          expect(store.sponsorshipRole()).toBe('sponsor');
          component.updateSponsorshipRole({ id: 'unknown', display: 'Unknown' });
          expect(store.sponsorshipRole()).toBe('sponsor');
          store.sponsorshipRole.set('unknown');
          expect(component.selectedSponsorshipRoleItem()).toBeNull();
          component.toggleHelper(component.showAccountRoleHelper);
          component.toggleHelper(component.showDeleteRelationshipHelper);
     });

     it('covers transfer object, action, search, and validation branches', () => {
          const component = TestBed.runInInjectionContext(() => new SponsorshipTransferComponent());
          fixtureInput(component, 'destinationItems', [{ id: 'rSponsee', display: 'Known Sponsee' }]);
          component.updateObjectIdFromInput('');
          expect(component.isObjectIdValid()).toBeTrue();
          expect(component.isObjectIdInvalid()).toBeFalse();
          component.updateObjectIdFromInput('A'.repeat(64));
          expect(component.isObjectIdValid()).toBeTrue();
          component.updateObjectIdFromDropdown({ id: 'B'.repeat(64), display: 'Object' });
          expect(component.selectedObjectIdItem()).toBeNull();

          component.updateTransferAction({ id: 'create', display: 'Create' });
          expect(store.transferAction()).toBe('create');
          component.onNewSponsorSearchQueryChange('rNewSponsor');
          expect(store.newSponsorAddress()).toBe('rNewSponsor');
          component.onNewSponsorSearchQueryChange('');
          component.updateSponsorWallet({ id: 'rSponsor', display: 'Sponsor' });
          expect(store.newSponsorAddress()).toBe('rSponsor');
          component.updateTransferAction({ id: 'reassign', display: 'Reassign' });
          expect(store.transferAction()).toBe('reassign');

          component.updateTransferAction({ id: 'end', display: 'End' });
          component.onTransferSponseeSearchQueryChange('invalid');
          expect(store.transferSponsee()).toBe('invalid');
          component.onTransferSponseeSelected({ id: 'rSponsee', display: 'Known Sponsee' });
          expect(component.selectedTransferSponseeItem()?.display).toBe('Known Sponsee');
          component.onTransferSponseeSelected(null);
          expect(store.transferSponsee()).toBe('');
          component.toggleHelper(component.showTransferActionHelper);
          component.toggleHelper(component.showSponseeHelper);
          component.toggleHelper(component.showNewSponsorHelper);
     });

     it('covers cosign valid input, array/json downloads, and signed blob navigation', () => {
          const wallet = { classicAddress: 'rSponsor' };
          walletManager.getSelectedWallet.and.returnValue(wallet);
          cosignOrchestrator.validateSponsorTransactionInput.and.returnValue({ valid: true });
          signValidator.isValidBlob.and.returnValue(true);
          const component = TestBed.runInInjectionContext(() => new SponsorshipCosignComponent());

          component.updateInput('{}');
          expect(store.cosignValidationError()).toBe('');
          component.downloadText('[]', 'input');
          component.downloadText('blob', 'blob');
          component.toggleSignedTxJson();
          component.clearInput();
          component.clearSignedBlob();
          store.signedTransactionBlob.set('signed-blob');
          component.goToSignTransactions();
          expect(component.showSignedTxJson()).toBeTrue();
     });
});

function fixtureInput(component: any, name: string, value: unknown): void {
     Object.defineProperty(component, name, {
          value: () => value,
          configurable: true,
     });
}
