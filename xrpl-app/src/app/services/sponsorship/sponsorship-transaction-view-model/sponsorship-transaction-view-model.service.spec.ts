import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { SponsorshipStoreService } from '../sponsorship-store/sponsorship-store.service';
import { SponsorshipTransactionViewModelService } from './sponsorship-transaction-view-model.service';

describe('SponsorshipTransactionViewModelService', () => {
     let service: SponsorshipTransactionViewModelService;
     let walletManager: any;
     let store: any;
     let txUi: any;

     beforeEach(() => {
          walletManager = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue({ classicAddress: 'rWallet', address: 'rWallet', name: 'My Wallet' }),
               wallets: signal([
                    { classicAddress: 'rWallet', address: 'rWallet', name: 'My Wallet' },
                    { classicAddress: 'rSponsor', address: 'rSponsor', name: 'Sponsor Wallet' },
               ]),
          };
          store = {
               ledgerObjects: signal([
                    { LedgerEntryType: 'Sponsorship', Owner: 'rWallet' },
                    { LedgerEntryType: 'Ticket', Sponsor: 'rSponsor', index: 'A'.repeat(64) },
               ]),
               accountSponsor: signal('rSponsor'),
          };
          txUi = {
               currentStep: signal('idle'),
               stepMessage: jasmine.createSpy('stepMessage').and.returnValue('Working'),
          };
          TestBed.configureTestingModule({
               providers: [
                    SponsorshipTransactionViewModelService,
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: SponsorshipStoreService, useValue: store },
                    { provide: TransactionUiService, useValue: txUi },
               ],
          });
          service = TestBed.inject(SponsorshipTransactionViewModelService);
     });

     it('creates account summary and button labels', () => {
          expect(service.accountSummary()).toEqual({
               address: 'rWallet',
               walletName: 'My Wallet',
               sponsorshipEntries: 1,
               sponsoredEntries: 1,
               accountSponsor: 'rSponsor',
          });
          expect(service.manageButtonLabel()).toBe('Submit Sponsorship');
          txUi.currentStep.set('waiting_validation');
          expect(service.manageButtonLabel()).toBe('Submit Sponsorship');
          txUi.currentStep.set('in_progress');
          expect(service.manageButtonLabel()).toBe('Working');
     });

     it('returns null summary without a wallet', () => {
          walletManager.getSelectedWallet.and.returnValue(null);
          expect(service.accountSummary()).toBeNull();
     });

     it('uses wallet address and name fallbacks', () => {
          walletManager.getSelectedWallet.and.returnValue({ address: 'rFallback', name: '' });
          expect(service.accountSummary()).toEqual(jasmine.objectContaining({
               address: 'rFallback',
               walletName: 'Selected wallet',
          }));
          expect(service.getDisplayAddress('rFallback')).toBe('rFallback');
     });

     it('builds ledger state and resolves entry sponsors and types', () => {
          const env: any = {
               accountObjects: { result: { account_objects: store.ledgerObjects() } },
               accountInfo: { result: { account_data: { Sponsor: 'rSponsor' } } },
          };
          expect(service.buildLedgerState(env)).toEqual({
               ledgerObjects: store.ledgerObjects(),
               accountSponsor: 'rSponsor',
          });
          expect(service.getLedgerEntrySponsor(store.ledgerObjects()[0])).toBeNull();
          expect(service.getLedgerEntrySponsor(store.ledgerObjects()[1])).toBe('rSponsor');
          expect(service.getLedgerEntryType(store.ledgerObjects()[0])).toBe('Sponsorship');
          expect(service.getLedgerEntryType({} as any)).toBe('Sponsored ledger entry');
     });

     it('builds empty ledger state when environment data is missing', () => {
          expect(service.buildLedgerState({} as any)).toEqual({ ledgerObjects: [], accountSponsor: null });
     });

     it('displays wallet names and formats ledger fields', () => {
          expect(service.getDisplayAddress('rspOnSor')).toBe('Sponsor Wallet');
          expect(service.getDisplayAddress('rUnknown')).toBe('rUnknown');
          expect(service.getDisplayAddress('')).toBe('');

          expect(service.getLedgerFields({
               LedgerEntryType: 'Sponsorship',
               Owner: 'rSponsor',
               Sponsee: 'rWallet',
               FeeAmount: '500000',
               MaxFee: '500',
               RemainingOwnerCount: '2',
               index: 'A'.repeat(64),
               Extra: { value: 1 },
          } as any)).toEqual(jasmine.arrayWithExactContents([
               { key: 'Owner', value: 'Sponsor Wallet' },
               { key: 'Sponsee', value: 'My Wallet' },
               { key: 'FeeAmount', value: '0.500000 Drops' },
               { key: 'MaxFee', value: '0.000500 Drops' },
               { key: 'RemainingOwnerCount', value: '2' },
               { key: 'Object ID', value: 'N/A - account-level sponsorship' },
               { key: 'Extra', value: '{"value":1}' },
          ]));

          expect(service.getLedgerFields({ LedgerEntryType: 'Ticket', index: 'B'.repeat(64), ObjectID: 'C'.repeat(64) } as any))
               .toEqual(jasmine.arrayWithExactContents([
                    { key: 'Object ID', value: 'C'.repeat(64) },
                    { key: 'ObjectID', value: 'C'.repeat(64) },
               ]));

     });
     it('provides relationship labels and readable ledger field labels', () => {
          expect(service.getLedgerRelationshipType({ LedgerEntryType: 'Sponsorship' } as any)).toBe('Prefunded sponsorship relationship');
          expect(service.getLedgerRelationshipType({ LedgerEntryType: 'Ticket', Sponsor: 'rSponsor' } as any)).toBe('Sponsored ledger object');
          expect(service.getLedgerRelationshipType({ LedgerEntryType: 'Ticket' } as any)).toBe('Ledger entry');
          expect(service.getLedgerFieldLabel('RemainingOwnerCount')).toBe('Remaining reserve allowance');
          expect(service.getLedgerFieldLabel('FeeAmount')).toBe('Fee budget');
     });
});
