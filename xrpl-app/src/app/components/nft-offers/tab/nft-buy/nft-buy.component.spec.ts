import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { NftBuyComponent } from './nft-buy.component';

import { CreateNftStoreService } from '../../../../services/nft/nft-store/nft-store.service';
import { NftUtilService } from '../../../../services/nft/nft-util/nft-util.service';
import { NftOfferValidatorService } from '../../../../services/shared/validators/nft-offer/nft-offer-validator/nft-offer-validator.service';
import { NftBuyService } from '../../../../services/shared/validators/nft-offer/nft-buy/nft-buy.service';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { XrplDateService } from '../../../../core/xrpl-date.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { TrustlineStoreService } from '../../../../services/trustlines/trustline-store/trustline-store.service';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';

describe('NftBuyComponent', () => {
     let component: NftBuyComponent;
     let fixture: ComponentFixture<NftBuyComponent>;

     let nftCreateStoreService: any;
     let nftUtilService: any;
     let nftOfferValidatorService: any;
     let nftBuyService: any;
     let txEnvironmentService: any;
     let walletManagerService: any;
     let xrplDateService: any;
     let currencyStoreService: any;
     let trustlineStoreService: any;

     let nftIdSignal: ReturnType<typeof signal<string>>;
     let nftOfferIdSignal: ReturnType<typeof signal<string>>;
     let availableIOUsSignal: ReturnType<typeof signal<any[]>>;
     let validationErrorsSignal: ReturnType<typeof signal<string[]>>;
     let canBuyOfferSignal: ReturnType<typeof signal<boolean>>;

     const validNftId = 'A'.repeat(64);
     const validOfferId = 'B'.repeat(64);

     const mockWallet = {
          classicAddress: 'rTestWalletAddress123456',
          balance: '100',
          spendableXrp: '90',
     };

     const mockSellOffers = [
          {
               nft_offer_index: validOfferId,
               nFTokenID: validNftId,
               amount: '10000000',
               owner: 'rSellerAddress123456789',
               expiration: 800000000,
          },
          {
               nft_offer_index: 'C'.repeat(64),
               nFTokenID: validNftId,
               amount: '25000000',
               owner: 'rAnotherSellerAddress123456',
          },
     ];

     beforeEach(async () => {
          nftIdSignal = signal('');
          nftOfferIdSignal = signal('');
          availableIOUsSignal = signal([]);
          validationErrorsSignal = signal<string[]>([]);
          canBuyOfferSignal = signal(false);

          nftCreateStoreService = {
               nftId: nftIdSignal,
               nftOfferId: nftOfferIdSignal,
               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    if (field === 'nftId') {
                         nftIdSignal.set(value);
                    }

                    if (field === 'nftOfferId') {
                         nftOfferIdSignal.set(value);
                    }
               }),
          };

          nftUtilService = {};

          nftOfferValidatorService = {
               isNftTokenIdValid: signal(false),
               isNftTokenIdInvalid: signal(false),
               isNftOfferIndexValid: signal(false),
               isNftOfferIndexInvalid: signal(false),

               getNftOfferIndexErrorMessage: jasmine.createSpy('getNftOfferIndexErrorMessage').and.returnValue(''),

               getNftTokenIdErrorMessage: jasmine.createSpy('getNftTokenIdErrorMessage').and.returnValue(''),

               getAllValidationErrors: jasmine.createSpy('getAllValidationErrors').and.callFake(() => validationErrorsSignal()),
          };

          nftBuyService = {
               canBuyOffer: jasmine.createSpy('canBuyOffer').and.callFake(() => canBuyOfferSignal()),
          };

          txEnvironmentService = {
               prepareTxEnvironmentWithWallet: jasmine.createSpy('prepareTxEnvironmentWithWallet').and.resolveTo({
                    nftSellOffersObject: {
                         result: {
                              offers: mockSellOffers,
                         },
                    },
               }),
          };

          walletManagerService = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue(mockWallet),
          };

          xrplDateService = {
               rippleToEst: jasmine.createSpy('rippleToEst').and.returnValue('2025-01-01 12:00 PM'),
          };

          currencyStoreService = {
               balance: signal('100'),
               currency: signal('XRP'),
               issuer: signal(''),
          };

          trustlineStoreService = {
               existingIOUs: availableIOUsSignal,
          };

          await TestBed.configureTestingModule({
               imports: [NftBuyComponent],
               providers: [
                    { provide: CreateNftStoreService, useValue: nftCreateStoreService },
                    { provide: NftUtilService, useValue: nftUtilService },
                    { provide: NftOfferValidatorService, useValue: nftOfferValidatorService },
                    { provide: NftBuyService, useValue: nftBuyService },
                    { provide: TxEnvironmentService, useValue: txEnvironmentService },
                    { provide: WalletManagerService, useValue: walletManagerService },
                    { provide: XrplDateService, useValue: xrplDateService },
                    { provide: CurrencyStoreService, useValue: currencyStoreService },
                    { provide: TrustlineStoreService, useValue: trustlineStoreService },
               ],
          })
               .overrideComponent(NftBuyComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(NftBuyComponent);
          component = fixture.componentInstance;

          fixture.detectChanges();
     });

     // -------------------------------------------------------------------------
     // Component creation
     // -------------------------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // -------------------------------------------------------------------------
     // Constructor effects and validation outputs
     // -------------------------------------------------------------------------

     describe('Validation outputs', () => {
          it('should emit the initial canBuyNft status', () => {
               const emitSpy = spyOn(component.canBuyNftChange, 'emit');

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(false);
          });

          it('should emit the initial validation errors', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith([]);
          });

          it('should emit true when the buy service allows the purchase and there is no balance error', () => {
               const emitSpy = spyOn(component.canBuyNftChange, 'emit');

               canBuyOfferSignal.set(true);
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(true);
          });

          it('should emit false when the buy service does not allow the purchase', () => {
               const emitSpy = spyOn(component.canBuyNftChange, 'emit');

               canBuyOfferSignal.set(false);
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(false);
          });

          it('should emit false when the purchase has an insufficient balance error', () => {
               const emitSpy = spyOn(component.canBuyNftChange, 'emit');

               nftIdSignal.set(validNftId);
               nftOfferIdSignal.set(validOfferId);

               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: '200000000',
                    },
               ]);

               canBuyOfferSignal.set(true);
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(false);
          });

          it('should emit validator errors when there is no balance error', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               validationErrorsSignal.set(['Invalid NFT offer index.']);
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(['Invalid NFT offer index.']);
          });

          it('should append an insufficient balance error to validation errors', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               nftOfferIdSignal.set(validOfferId);
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: '200000000',
                    },
               ]);

               validationErrorsSignal.set(['Invalid NFT offer index.', 'Insufficient balance. Previous balance message.']);

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(['Invalid NFT offer index.', 'Insufficient balance. You have 90.000000 XRP available.']);
          });

          it('should remove existing insufficient balance errors when balance is sufficient', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               nftOfferIdSignal.set(validOfferId);
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: '10000000',
                    },
               ]);

               validationErrorsSignal.set(['Invalid NFT offer index.', 'Insufficient balance. Previous balance message.']);

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(['Invalid NFT offer index.']);
          });
     });

     // -------------------------------------------------------------------------
     // Computed offer items
     // -------------------------------------------------------------------------

     describe('sellOfferItems', () => {
          it('should return an empty array when there are no available offers', () => {
               component.availableSellOffers.set([]);

               expect(component.sellOfferItems()).toEqual([]);
          });

          it('should map offer indexes to dropdown item IDs', () => {
               component.availableSellOffers.set(mockSellOffers);

               const items = component.sellOfferItems();

               expect(items.length).toBe(2);
               expect(items[0].id).toBe(validOfferId);
               expect(items[1].id).toBe('C'.repeat(64));
          });

          it('should format XRP amounts for dropdown items', () => {
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: '10000000',
                    },
               ]);

               expect(component.sellOfferItems()[0].display).toBe('10 XRP');
          });

          it('should include seller and NFT details in dropdown items', () => {
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         nFTokenID: validNftId,
                         amount: '10000000',
                         owner: 'rSellerAddress123456789',
                    },
               ]);

               const item = component.sellOfferItems()[0];

               expect(item.secondary).toContain('NFT ');
               expect(item.secondary).toContain('Seller ');
               expect(item.title).toBe('NFT Sell Offer');
               expect(item.badge).toBe('Sell');
               expect(item.icon).toBe('layers');
          });

          it('should include offer details in detailFields', () => {
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         nFTokenID: validNftId,
                         amount: '10000000',
                         owner: 'rSellerAddress123456789',
                    },
               ]);

               const item = component.sellOfferItems()[0];

               expect(item.detailFields).toEqual([
                    { label: 'NFT Token ID', value: validNftId },
                    { label: 'Offer Index', value: validOfferId },
                    { label: 'Seller', value: 'rSellerAddress123456789' },
               ]);
          });

          it('should include expiration details when the offer has a numeric expiration', () => {
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         nFTokenID: validNftId,
                         amount: '10000000',
                         owner: 'rSellerAddress123456789',
                         expiration: 800000000,
                    },
               ]);

               const item = component.sellOfferItems()[0];

               expect(xrplDateService.rippleToEst).toHaveBeenCalledWith(800000000);
               expect(item.detailFields).toContain({ label: 'Expires', value: '2025-01-01 12:00 PM' });
          });

          it('should support alternate offer index property names', () => {
               const offers = [
                    { offer_index: 'offer1', amount: '1000000' },
                    { nftOfferIndex: 'offer2', amount: '2000000' },
                    { OfferIndex: 'offer3', amount: '3000000' },
               ];

               component.availableSellOffers.set(offers);

               expect(component.sellOfferItems().map(item => item.id)).toEqual(['offer1', 'offer2', 'offer3']);
          });

          it('should use the store NFT ID when the offer does not provide one', () => {
               nftIdSignal.set(validNftId);

               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: '1000000',
                    },
               ]);

               expect((component as any)?.sellOfferItems()[0].detailFields[0].value).toBe(validNftId);
          });
     });

     // -------------------------------------------------------------------------
     // Selected offer computed properties
     // -------------------------------------------------------------------------

     describe('selectedSellOffer', () => {
          it('should return null when no offer ID is selected', () => {
               nftOfferIdSignal.set('');

               expect(component.selectedSellOffer()).toBeNull();
          });

          it('should return the matching sell offer', () => {
               nftOfferIdSignal.set(validOfferId);
               component.availableSellOffers.set(mockSellOffers);

               expect(component.selectedSellOffer()).toEqual(mockSellOffers[0]);
          });

          it('should return null when the offer ID does not match', () => {
               nftOfferIdSignal.set('missing-offer');
               component.availableSellOffers.set(mockSellOffers);

               expect(component.selectedSellOffer()).toBeNull();
          });

          it('should trim whitespace from the selected offer ID', () => {
               nftOfferIdSignal.set(`  ${validOfferId}  `);
               component.availableSellOffers.set(mockSellOffers);

               expect(component.selectedSellOffer()).toEqual(mockSellOffers[0]);
          });

          it('should support alternate offer index property names', () => {
               nftOfferIdSignal.set('alternate-offer');
               component.availableSellOffers.set([{ offer_index: 'alternate-offer', amount: '1000000' }]);

               expect(component.selectedSellOffer()).toEqual({
                    offer_index: 'alternate-offer',
                    amount: '1000000',
               });
          });
     });

     describe('selectedSellOfferItem', () => {
          it('should return null when no offer ID is selected', () => {
               nftOfferIdSignal.set('');

               expect(component.selectedSellOfferItem()).toBeNull();
          });

          it('should return the matching dropdown item', () => {
               nftOfferIdSignal.set(validOfferId);
               component.availableSellOffers.set(mockSellOffers);

               expect(component.selectedSellOfferItem()?.id).toBe(validOfferId);
          });

          it('should return null when the selected offer is unavailable', () => {
               nftOfferIdSignal.set('missing-offer');
               component.availableSellOffers.set(mockSellOffers);

               expect(component.selectedSellOfferItem()).toBeNull();
          });
     });

     // -------------------------------------------------------------------------
     // Store-backed properties
     // -------------------------------------------------------------------------

     describe('nftId getter and setter', () => {
          it('should return the NFT ID from the store', () => {
               nftIdSignal.set(validNftId);

               expect(component.nftId).toBe(validNftId);
          });

          it('should update the NFT ID in the store', () => {
               component.nftId = validNftId;

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', validNftId);
               expect(nftCreateStoreService.nftId()).toBe(validNftId);
          });
     });

     describe('nftOfferId getter and setter', () => {
          it('should return the NFT offer ID from the store', () => {
               nftOfferIdSignal.set(validOfferId);

               expect(component.nftOfferId).toBe(validOfferId);
          });

          it('should update the NFT offer ID in the store', () => {
               component.nftOfferId = validOfferId;

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', validOfferId);
               expect(nftCreateStoreService.nftOfferId()).toBe(validOfferId);
          });
     });

     // -------------------------------------------------------------------------
     // Clear methods
     // -------------------------------------------------------------------------

     describe('clearOfferIndex', () => {
          it('should clear the NFT offer ID', () => {
               nftOfferIdSignal.set(validOfferId);

               component.clearOfferIndex();

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', '');
               expect(nftOfferIdSignal()).toBe('');
          });
     });

     describe('clearNftId', () => {
          it('should clear the NFT ID', () => {
               nftIdSignal.set(validNftId);

               component.clearNftId();

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', '');
               expect(nftIdSignal()).toBe('');
          });

          it('should clear the NFT offer ID', () => {
               nftOfferIdSignal.set(validOfferId);

               component.clearNftId();

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', '');
               expect(nftOfferIdSignal()).toBe('');
          });

          it('should clear available sell offers', () => {
               component.availableSellOffers.set(mockSellOffers);

               component.clearNftId();

               expect(component.availableSellOffers()).toEqual([]);
          });

          it('should clear the offer lookup error', () => {
               component.offerLookupError.set('Previous lookup error');

               component.clearNftId();

               expect(component.offerLookupError()).toBe('');
          });
     });

     // -------------------------------------------------------------------------
     // Manual ID controls
     // -------------------------------------------------------------------------

     describe('toggleManualIds', () => {
          it('should show manual ID fields when hidden', () => {
               expect(component.showManualIds()).toBeFalse();

               component.toggleManualIds();

               expect(component.showManualIds()).toBeTrue();
          });

          it('should hide manual ID fields when visible', () => {
               component.showManualIds.set(true);

               component.toggleManualIds();

               expect(component.showManualIds()).toBeFalse();
          });

          it('should toggle manual ID fields repeatedly', () => {
               component.toggleManualIds();
               component.toggleManualIds();
               component.toggleManualIds();

               expect(component.showManualIds()).toBeTrue();
          });
     });

     // -------------------------------------------------------------------------
     // NFT ID changes
     // -------------------------------------------------------------------------

     describe('onNftIdChange', () => {
          it('should trim the supplied NFT ID', () => {
               spyOn(component, 'lookupSellOffers').and.returnValue(Promise.resolve());

               component.onNftIdChange(`  ${validNftId}  `);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', validNftId);
          });

          it('should clear the selected offer ID when the NFT ID changes', () => {
               spyOn(component, 'lookupSellOffers').and.returnValue(Promise.resolve());

               component.onNftIdChange(validNftId);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', '');
          });

          it('should clear previously available sell offers', () => {
               spyOn(component, 'lookupSellOffers').and.returnValue(Promise.resolve());

               component.availableSellOffers.set(mockSellOffers);

               component.onNftIdChange('new-nft-id');

               expect(component.availableSellOffers()).toEqual([]);
          });

          it('should clear a previous lookup error', () => {
               spyOn(component, 'lookupSellOffers').and.returnValue(Promise.resolve());

               component.offerLookupError.set('Previous error');

               component.onNftIdChange('new-nft-id');

               expect(component.offerLookupError()).toBe('');
          });

          it('should automatically look up offers when the NFT ID is valid', () => {
               const lookupSpy = spyOn(component, 'lookupSellOffers').and.returnValue(Promise.resolve());

               component.onNftIdChange(validNftId);

               expect(lookupSpy).toHaveBeenCalled();
          });

          it('should not automatically look up offers when the NFT ID is invalid', () => {
               const lookupSpy = spyOn(component, 'lookupSellOffers').and.returnValue(Promise.resolve());

               component.onNftIdChange('invalid-id');

               expect(lookupSpy).not.toHaveBeenCalled();
          });

          it('should accept lowercase hexadecimal NFT IDs', () => {
               const lookupSpy = spyOn(component, 'lookupSellOffers').and.returnValue(Promise.resolve());

               component.onNftIdChange('a'.repeat(64));

               expect(lookupSpy).toHaveBeenCalled();
          });

          it('should reject NFT IDs containing non-hexadecimal characters', () => {
               const lookupSpy = spyOn(component, 'lookupSellOffers').and.returnValue(Promise.resolve());

               component.onNftIdChange('G'.repeat(64));

               expect(lookupSpy).not.toHaveBeenCalled();
          });
     });

     // -------------------------------------------------------------------------
     // Lookup sell offers
     // -------------------------------------------------------------------------

     describe('lookupSellOffers', () => {
          it('should reject an invalid NFT ID', async () => {
               nftIdSignal.set('invalid-id');

               await component.lookupSellOffers();

               expect(component.offerLookupError()).toBe('Enter a valid 64-character NFT Token ID.');
               expect(txEnvironmentService.prepareTxEnvironmentWithWallet).not.toHaveBeenCalled();
          });

          it('should reject an NFT ID with non-hexadecimal characters', async () => {
               nftIdSignal.set('G'.repeat(64));

               await component.lookupSellOffers();

               expect(component.offerLookupError()).toBe('Enter a valid 64-character NFT Token ID.');
          });

          it('should require a selected wallet', async () => {
               nftIdSignal.set(validNftId);
               walletManagerService.getSelectedWallet.and.returnValue(null);

               await component.lookupSellOffers();

               expect(component.offerLookupError()).toBe('Select a wallet first.');
               expect(txEnvironmentService.prepareTxEnvironmentWithWallet).not.toHaveBeenCalled();
          });

          it('should prepare the transaction environment with the selected wallet', async () => {
               nftIdSignal.set(validNftId);

               await component.lookupSellOffers();

               expect(txEnvironmentService.prepareTxEnvironmentWithWallet).toHaveBeenCalledWith(mockWallet, {
                    includeAccountInfo: false,
                    includeAccountObject: false,
                    includeFee: false,
                    includeLedgerInfo: true,
                    includeServerInfo: false,
                    includeNftSellOffers: true,
               });
          });

          it('should populate available sell offers after a successful lookup', async () => {
               nftIdSignal.set(validNftId);

               await component.lookupSellOffers();

               expect(component.availableSellOffers()).toEqual(mockSellOffers);
          });

          it('should clear the lookup error before performing a lookup', async () => {
               nftIdSignal.set(validNftId);
               component.offerLookupError.set('Previous error');

               await component.lookupSellOffers();

               expect(component.offerLookupError()).toBe('');
          });

          it('should set the loading state while the lookup is running', async () => {
               nftIdSignal.set(validNftId);

               let resolveEnvironment!: (value: any) => void;

               txEnvironmentService.prepareTxEnvironmentWithWallet.and.returnValue(
                    new Promise(resolve => {
                         resolveEnvironment = resolve;
                    })
               );

               const lookupPromise = component.lookupSellOffers();

               expect(component.isOfferLookupLoading()).toBeTrue();

               resolveEnvironment({
                    nftSellOffersObject: {
                         result: {
                              offers: mockSellOffers,
                         },
                    },
               });

               await lookupPromise;

               expect(component.isOfferLookupLoading()).toBeFalse();
          });

          it('should reset loading state after a successful lookup', async () => {
               nftIdSignal.set(validNftId);

               await component.lookupSellOffers();

               expect(component.isOfferLookupLoading()).toBeFalse();
          });

          it('should display an error when no offers are found', async () => {
               nftIdSignal.set(validNftId);

               txEnvironmentService.prepareTxEnvironmentWithWallet.and.resolveTo({
                    nftSellOffersObject: {
                         result: {
                              offers: [],
                         },
                    },
               });

               await component.lookupSellOffers();

               expect(component.availableSellOffers()).toEqual([]);
               expect(component.offerLookupError()).toBe('No active sell offers were found for this NFT.');
          });

          it('should handle a missing offers property', async () => {
               nftIdSignal.set(validNftId);

               txEnvironmentService.prepareTxEnvironmentWithWallet.and.resolveTo({
                    nftSellOffersObject: {
                         result: {},
                    },
               });

               await component.lookupSellOffers();

               expect(component.availableSellOffers()).toEqual([]);
               expect(component.offerLookupError()).toBe('No active sell offers were found for this NFT.');
          });

          it('should automatically select the only available offer', async () => {
               nftIdSignal.set(validNftId);

               txEnvironmentService.prepareTxEnvironmentWithWallet.and.resolveTo({
                    nftSellOffersObject: {
                         result: {
                              offers: [mockSellOffers[0]],
                         },
                    },
               });

               await component.lookupSellOffers();

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', validOfferId);
          });

          it('should not automatically select an offer when multiple offers are found', async () => {
               nftIdSignal.set(validNftId);

               await component.lookupSellOffers();

               expect(nftCreateStoreService.setField).not.toHaveBeenCalledWith('nftOfferId', validOfferId);
          });

          it('should handle lookup errors returned as Error objects', async () => {
               nftIdSignal.set(validNftId);

               txEnvironmentService.prepareTxEnvironmentWithWallet.and.rejectWith(new Error('Network connection failed'));

               await component.lookupSellOffers();

               expect(component.offerLookupError()).toBe('Network connection failed');
               expect(component.availableSellOffers()).toEqual([]);
               expect(component.isOfferLookupLoading()).toBeFalse();
          });

          it('should handle non-Error lookup failures', async () => {
               nftIdSignal.set(validNftId);

               txEnvironmentService.prepareTxEnvironmentWithWallet.and.rejectWith('Unknown failure');

               await component.lookupSellOffers();

               expect(component.offerLookupError()).toBe('Unable to load NFT sell offers.');
               expect(component.availableSellOffers()).toEqual([]);
               expect(component.isOfferLookupLoading()).toBeFalse();
          });
     });

     // -------------------------------------------------------------------------
     // Selecting a sell offer
     // -------------------------------------------------------------------------

     describe('onSellOfferSelected', () => {
          beforeEach(() => {
               component.availableSellOffers.set(mockSellOffers);
          });

          it('should clear the offer ID when the selected item is null', () => {
               nftOfferIdSignal.set(validOfferId);

               component.onSellOfferSelected(null);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', '');
          });

          it('should set the selected offer ID', () => {
               component.onSellOfferSelected({
                    id: validOfferId,
                    display: '10 XRP',
               } as SelectItem);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', validOfferId);
          });

          it('should update the NFT ID from the selected offer', () => {
               component.onSellOfferSelected({
                    id: validOfferId,
                    display: '10 XRP',
               } as SelectItem);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', validNftId);
          });

          it('should use NFTokenID when nFTokenID is unavailable', () => {
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         NFTokenID: 'D'.repeat(64),
                    },
               ]);

               component.onSellOfferSelected({
                    id: validOfferId,
               } as SelectItem);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', 'D'.repeat(64));
          });

          it('should use nftId when the other NFT ID properties are unavailable', () => {
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         nftId: 'E'.repeat(64),
                    },
               ]);

               component.onSellOfferSelected({
                    id: validOfferId,
               } as SelectItem);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', 'E'.repeat(64));
          });

          it('should retain the current NFT ID when the offer has no NFT ID', () => {
               nftIdSignal.set(validNftId);

               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                    },
               ]);

               component.onSellOfferSelected({
                    id: validOfferId,
               } as SelectItem);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', validOfferId);

               expect(nftCreateStoreService.setField).not.toHaveBeenCalledWith('nftId', jasmine.anything());
          });

          it('should not update the NFT ID when the selected offer cannot be found', () => {
               component.onSellOfferSelected({
                    id: 'unknown-offer',
               } as SelectItem);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', 'unknown-offer');

               expect(nftCreateStoreService.setField).not.toHaveBeenCalledWith('nftId', jasmine.anything());
          });
     });

     // -------------------------------------------------------------------------
     // XRP balance validation
     // -------------------------------------------------------------------------

     describe('getBuyAmountBalanceError - XRP', () => {
          it('should return an empty string when no offer is selected', () => {
               expect(component.getBuyAmountBalanceError()).toBe('');
          });

          it('should return an empty string when the XRP amount is within spendable balance', () => {
               nftOfferIdSignal.set(validOfferId);
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: '10000000',
                    },
               ]);

               expect(component.getBuyAmountBalanceError()).toBe('');
          });

          it('should return an insufficient balance error when the XRP amount exceeds spendable balance', () => {
               nftOfferIdSignal.set(validOfferId);
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: '200000000',
                    },
               ]);

               expect(component.getBuyAmountBalanceError()).toBe('Insufficient balance. You have 90.000000 XRP available.');
          });

          it('should use wallet balance when spendable XRP is zero', () => {
               walletManagerService.getSelectedWallet.and.returnValue({
                    balance: '100',
                    spendableXrp: '0',
               });

               nftOfferIdSignal.set(validOfferId);
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: '110000000',
                    },
               ]);

               expect(component.getBuyAmountBalanceError()).toBe('Insufficient balance. You have 100.000000 XRP available.');
          });

          it('should use currency store balance when wallet balances are unavailable', () => {
               walletManagerService.getSelectedWallet.and.returnValue({
                    balance: '0',
                    spendableXrp: '0',
               });

               currencyStoreService.balance.set('5');

               nftOfferIdSignal.set(validOfferId);
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: '6000000',
                    },
               ]);

               expect(component.getBuyAmountBalanceError()).toBe('Insufficient balance. You have 5.000000 XRP available.');
          });

          it('should not return a balance error for a non-numeric string amount', () => {
               nftOfferIdSignal.set(validOfferId);
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: 'invalid-amount',
                    },
               ]);

               expect(component.getBuyAmountBalanceError()).toBe('');
          });

          it('should not return a balance error for an amount that is not a string or object', () => {
               nftOfferIdSignal.set(validOfferId);
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: 100,
                    },
               ]);

               expect(component.getBuyAmountBalanceError()).toBe('');
          });
     });

     // -------------------------------------------------------------------------
     // IOU balance validation
     // -------------------------------------------------------------------------

     describe('getBuyAmountBalanceError - IOU', () => {
          const iouAmount = {
               value: '50',
               currency: 'USD',
               issuer: 'rIssuerAddress123456',
          };

          it('should return an empty string when the IOU balance is sufficient', () => {
               nftOfferIdSignal.set(validOfferId);

               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: iouAmount,
                    },
               ]);

               availableIOUsSignal.set([
                    {
                         currency: 'USD',
                         issuer: 'rIssuerAddress123456',
                         balance: '100',
                    },
               ]);

               expect(component.getBuyAmountBalanceError()).toBe('');
          });

          it('should return an insufficient balance error when the IOU balance is too low', () => {
               nftOfferIdSignal.set(validOfferId);

               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: iouAmount,
                    },
               ]);

               availableIOUsSignal.set([
                    {
                         currency: 'USD',
                         issuer: 'rIssuerAddress123456',
                         balance: '10',
                    },
               ]);

               expect(component.getBuyAmountBalanceError()).toBe('Insufficient balance. You have 10.000000 USD available.');
          });

          it('should return an insufficient balance error when no matching trustline exists', () => {
               nftOfferIdSignal.set(validOfferId);

               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: iouAmount,
                    },
               ]);

               availableIOUsSignal.set([]);

               expect(component.getBuyAmountBalanceError()).toBe('Insufficient balance. You have 0.000000 USD available.');
          });

          it('should match trustlines using both currency and issuer', () => {
               nftOfferIdSignal.set(validOfferId);

               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: iouAmount,
                    },
               ]);

               availableIOUsSignal.set([
                    {
                         currency: 'USD',
                         issuer: 'different-issuer',
                         balance: '100',
                    },
                    {
                         currency: 'EUR',
                         issuer: 'rIssuerAddress123456',
                         balance: '100',
                    },
               ]);

               expect(component.getBuyAmountBalanceError()).toBe('Insufficient balance. You have 0.000000 USD available.');
          });

          it('should ignore invalid IOU values', () => {
               nftOfferIdSignal.set(validOfferId);

               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: {
                              value: 'invalid',
                              currency: 'USD',
                              issuer: 'rIssuerAddress123456',
                         },
                    },
               ]);

               expect(component.getBuyAmountBalanceError()).toBe('');
          });

          it('should ignore IOU amounts without a currency', () => {
               nftOfferIdSignal.set(validOfferId);

               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: {
                              value: '50',
                              issuer: 'rIssuerAddress123456',
                         },
                    },
               ]);

               expect(component.getBuyAmountBalanceError()).toBe('');
          });

          it('should ignore IOU amounts without an issuer', () => {
               nftOfferIdSignal.set(validOfferId);

               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: {
                              value: '50',
                              currency: 'USD',
                         },
                    },
               ]);

               expect(component.getBuyAmountBalanceError()).toBe('');
          });

          it('should ignore zero or negative IOU amounts', () => {
               nftOfferIdSignal.set(validOfferId);

               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         amount: {
                              value: '0',
                              currency: 'USD',
                              issuer: 'rIssuerAddress123456',
                         },
                    },
               ]);

               expect(component.getBuyAmountBalanceError()).toBe('');
          });
     });

     // -------------------------------------------------------------------------
     // Amount formatting
     // -------------------------------------------------------------------------

     describe('formatOfferAmount', () => {
          it('should format XRP drops as XRP', () => {
               expect(component.formatOfferAmount('10000000')).toBe('10 XRP');
          });

          it('should preserve non-numeric string amounts', () => {
               expect(component.formatOfferAmount('not-a-number')).toBe('not-a-number');
          });

          it('should format IOU amounts with currency and shortened issuer', () => {
               expect(
                    component.formatOfferAmount({
                         value: '25.5',
                         currency: 'USD',
                         issuer: 'rIssuerAddress123456789',
                    })
               ).toBe('25.5 USD (rIssuerA...456789)');
          });

          it('should format IOU amounts without an issuer', () => {
               expect(
                    component.formatOfferAmount({
                         value: '25.5',
                         currency: 'USD',
                    })
               ).toBe('25.5 USD');
          });

          it('should return Amount unavailable for null', () => {
               expect(component.formatOfferAmount(null)).toBe('Amount unavailable');
          });

          it('should return Amount unavailable for undefined', () => {
               expect(component.formatOfferAmount(undefined)).toBe('Amount unavailable');
          });

          it('should return Amount unavailable for unsupported values', () => {
               expect(component.formatOfferAmount(100)).toBe('Amount unavailable');
          });

          it('should handle an empty IOU object', () => {
               expect(component.formatOfferAmount({})).toBe('');
          });
     });

     // -------------------------------------------------------------------------
     // Offer expiration
     // -------------------------------------------------------------------------

     describe('getSelectedOfferExpiration', () => {
          it('should return an empty string when no offer is selected', () => {
               expect(component.getSelectedOfferExpiration()).toBe('');
          });

          it('should convert numeric expiration to an estimated date', () => {
               nftOfferIdSignal.set(validOfferId);
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         expiration: 800000000,
                    },
               ]);

               expect(component.getSelectedOfferExpiration()).toBe('2025-01-01 12:00 PM');
               expect(xrplDateService.rippleToEst).toHaveBeenCalledWith(800000000);
          });

          it('should support the alternate Expiration property', () => {
               nftOfferIdSignal.set(validOfferId);
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         Expiration: 800000000,
                    },
               ]);

               expect(component.getSelectedOfferExpiration()).toBe('2025-01-01 12:00 PM');
          });

          it('should return an empty string when expiration is not numeric', () => {
               nftOfferIdSignal.set(validOfferId);
               component.availableSellOffers.set([
                    {
                         nft_offer_index: validOfferId,
                         expiration: '800000000',
                    },
               ]);

               expect(component.getSelectedOfferExpiration()).toBe('');
          });
     });

     // -------------------------------------------------------------------------
     // Short ID formatting
     // -------------------------------------------------------------------------

     describe('shortId', () => {
          it('should shorten IDs longer than 16 characters', () => {
               expect(component.shortId('1234567890ABCDEFGHIJ')).toBe('12345678...CDEFGHIJ');
          });

          it('should return IDs of 16 characters or fewer unchanged', () => {
               expect(component.shortId('1234567890123456')).toBe('1234567890123456');
          });

          it('should return Unknown for an empty string', () => {
               expect(component.shortId('')).toBe('Unknown');
          });

          it('should return Unknown for null', () => {
               expect(component.shortId(null)).toBe('Unknown');
          });

          it('should return Unknown for a non-string value', () => {
               expect(component.shortId(12345)).toBe('Unknown');
          });
     });

     // -------------------------------------------------------------------------
     // Short address formatting
     // -------------------------------------------------------------------------

     describe('shortAddress', () => {
          it('should shorten addresses longer than 16 characters', () => {
               expect(component.shortAddress('r1234567890ABCDEFGHIJ')).toBe('r1234567...EFGHIJ');
          });

          it('should return addresses of 16 characters or fewer unchanged', () => {
               expect(component.shortAddress('r123456789012345')).toBe('r123456789012345');
          });

          it('should return Unknown for an empty address', () => {
               expect(component.shortAddress('')).toBe('Unknown');
          });

          it('should return Unknown for null', () => {
               expect(component.shortAddress(null)).toBe('Unknown');
          });

          it('should return Unknown for a non-string value', () => {
               expect(component.shortAddress(12345)).toBe('Unknown');
          });
     });

     // -------------------------------------------------------------------------
     // Helper toggles
     // -------------------------------------------------------------------------

     describe('toggleOfferIndexHelper', () => {
          it('should show the offer index helper when hidden', () => {
               component.toggleOfferIndexHelper();

               expect(component.showOfferIndexHelper()).toBeTrue();
          });

          it('should hide the offer index helper when visible', () => {
               component.showOfferIndexHelper.set(true);

               component.toggleOfferIndexHelper();

               expect(component.showOfferIndexHelper()).toBeFalse();
          });
     });

     describe('toggleNftIdHelper', () => {
          it('should show the NFT ID helper when hidden', () => {
               component.toggleNftIdHelper();

               expect(component.showNftIdHelper()).toBeTrue();
          });

          it('should hide the NFT ID helper when visible', () => {
               component.showNftIdHelper.set(true);

               component.toggleNftIdHelper();

               expect(component.showNftIdHelper()).toBeFalse();
          });
     });

     // -------------------------------------------------------------------------
     // Focus handlers
     // -------------------------------------------------------------------------

     describe('Offer index focus handlers', () => {
          it('should set offer index focus to true', () => {
               component.onOfferIndexFocus();

               expect(component.isOfferIndexFocused()).toBeTrue();
          });

          it('should set offer index focus to false on blur', () => {
               component.isOfferIndexFocused.set(true);

               component.onOfferIndexBlur();

               expect(component.isOfferIndexFocused()).toBeFalse();
          });
     });

     describe('NFT ID focus handlers', () => {
          it('should set NFT ID focus to true', () => {
               component.onNftIdFocus();

               expect(component.isNftIdFocused()).toBeTrue();
          });

          it('should set NFT ID focus to false on blur', () => {
               component.isNftIdFocused.set(true);

               component.onNftIdBlur();

               expect(component.isNftIdFocused()).toBeFalse();
          });
     });

     // -------------------------------------------------------------------------
     // Service dependencies
     // -------------------------------------------------------------------------

     describe('Service injections', () => {
          it('should inject CreateNftStoreService', () => {
               expect(component.nftCreateStoreService).toBe(nftCreateStoreService);
          });

          it('should inject NftUtilService', () => {
               expect(component.nftUtilService).toBe(nftUtilService);
          });

          it('should inject NftOfferValidatorService', () => {
               expect(component.nftOfferValidatorService).toBe(nftOfferValidatorService);
          });

          it('should inject NftBuyService', () => {
               expect(component.nftBuyService).toBe(nftBuyService);
          });
     });
});
