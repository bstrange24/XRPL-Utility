import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { NftCancelOffersComponent } from './nft-cancel-offers.component';

import { CreateNftStoreService } from '../../../../services/nft/nft-store/nft-store.service';
import { XrplDateService } from '../../../../core/xrpl-date.service';
import { ChecksStoreService } from '../../../../services/checks/checks-store/checks-store.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { NftUtilService } from '../../../../services/nft/nft-util/nft-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { NftOffersTransactionViewModelService } from '../../../../services/nft/nft-offers-transaction-view-model/nft-offers-transaction-view-model.service';
import { NftOfferValidatorService } from '../../../../services/shared/validators/nft-offer/nft-offer-validator/nft-offer-validator.service';
import { NftCancelOfferService } from '../../../../services/shared/validators/nft-offer/nft-cancel-offer/nft-cancel-offer.service';

import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';

describe('NftCancelOffersComponent', () => {
     let component: NftCancelOffersComponent;
     let fixture: ComponentFixture<NftCancelOffersComponent>;

     let txUiService: any;
     let checksStoreService: any;
     let currencyStoreService: any;
     let utilsService: any;
     let trustlineCurrencyService: any;
     let trustlineUtilService: any;
     let xrplDateService: any;
     let nftUtilService: any;
     let nftCreateStoreService: any;
     let nftOffersTransactionViewModelService: any;
     let nftOfferValidatorService: any;
     let nftCancelService: any;

     let nftOfferIdSignal: ReturnType<typeof signal<string>>;
     let nftIdSignal: ReturnType<typeof signal<string>>;
     let offerItemsSignal: ReturnType<typeof signal<SelectItem[]>>;
     let canCancelOfferSignal: ReturnType<typeof signal<boolean>>;
     let validationErrorsSignal: ReturnType<typeof signal<string[]>>;

     const mockOfferItems: SelectItem[] = [{ id: 'offer1', display: '100 XRP offer', secondary: 'NFT123...' } as SelectItem, { id: 'offer2', display: '50 XRP offer', secondary: 'NFT456...' } as SelectItem, { id: 'offer3', display: '200 XRP offer', secondary: 'NFT789...' } as SelectItem];

     const mockDestinationItems: SelectItem[] = [{ id: 'rDest1', display: 'Destination 1' } as SelectItem, { id: 'rDest2', display: 'Destination 2' } as SelectItem];

     beforeEach(async () => {
          nftOfferIdSignal = signal('');
          nftIdSignal = signal('');
          offerItemsSignal = signal(mockOfferItems);
          canCancelOfferSignal = signal(false);
          validationErrorsSignal = signal<string[]>([]);

          txUiService = {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
               explorerUrl: signal('https://testnet.xrpl.org/'),
          };

          checksStoreService = {};

          currencyStoreService = {
               currency: signal('XRP'),
               issuer: signal(''),
               balance: signal('1000'),
          };

          utilsService = {
               updateAmount: jasmine.createSpy('updateAmount'),
               formatAmount: jasmine.createSpy('formatAmount').and.callFake((value: any) => value),
          };

          trustlineCurrencyService = {
               selectCurrency: jasmine.createSpy('selectCurrency'),
               selectIssuer: jasmine.createSpy('selectIssuer'),
               refreshCurrentBalance: jasmine.createSpy('refreshCurrentBalance').and.resolveTo(),
          };

          trustlineUtilService = {
               loadTrustlines: jasmine.createSpy('loadTrustlines').and.resolveTo(),
          };

          xrplDateService = {
               toLocalDateTimeString: jasmine.createSpy('toLocalDateTimeString').and.returnValue('2024-01-01T00:00:00'),
          };

          nftUtilService = {};

          nftCreateStoreService = {
               nftId: nftIdSignal,
               nftOfferId: nftOfferIdSignal,
               expiration: signal(''),
               amount: signal(''),
               enableExpirationDate: signal(false),
               existingSellOffers: signal([]),
               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    if (field === 'nftOfferId') {
                         nftOfferIdSignal.set(value);
                    }

                    if (field === 'nftId') {
                         nftIdSignal.set(value);
                    }
               }),
          };

          nftOffersTransactionViewModelService = {
               offerItems: offerItemsSignal,
               activeTab: signal('cancelNftOffer'),
          };

          nftOfferValidatorService = {
               isNftOfferIndexValid: signal(false),
               isNftOfferIndexInvalid: signal(false),
               getNftOfferIndexErrorMessage: jasmine.createSpy('getNftOfferIndexErrorMessage').and.returnValue(''),
               getAllValidationErrors: jasmine.createSpy('getAllValidationErrors').and.callFake(() => validationErrorsSignal()),
          };

          nftCancelService = {
               canCancelOffer: jasmine.createSpy('canCancelOffer').and.callFake(() => canCancelOfferSignal()),
          };

          await TestBed.configureTestingModule({
               imports: [NftCancelOffersComponent],
               providers: [
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: ChecksStoreService, useValue: checksStoreService },
                    { provide: CurrencyStoreService, useValue: currencyStoreService },
                    { provide: UtilsService, useValue: utilsService },
                    { provide: TrustlineCurrencyService, useValue: trustlineCurrencyService },
                    { provide: TrustlineUtilService, useValue: trustlineUtilService },
                    { provide: XrplDateService, useValue: xrplDateService },
                    { provide: NftUtilService, useValue: nftUtilService },
                    { provide: CreateNftStoreService, useValue: nftCreateStoreService },
                    { provide: NftOffersTransactionViewModelService, useValue: nftOffersTransactionViewModelService },
                    { provide: NftOfferValidatorService, useValue: nftOfferValidatorService },
                    { provide: NftCancelOfferService, useValue: nftCancelService },
               ],
          })
               .overrideComponent(NftCancelOffersComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(NftCancelOffersComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('selectedDestinationItem', mockDestinationItems[0]);
          fixture.componentRef.setInput('destinationSearchQuery', '');

          fixture.detectChanges();
     });

     afterEach(() => {
          nftCreateStoreService.setField.calls.reset();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // -------------------------------------------------------------------------
     // Inputs
     // -------------------------------------------------------------------------

     describe('Input properties', () => {
          it('should accept destinationItems input', () => {
               expect(component.destinationItems()).toEqual(mockDestinationItems);
          });

          it('should accept selectedDestinationItem input', () => {
               expect(component.selectedDestinationItem()).toEqual(mockDestinationItems[0]);
          });

          it('should accept destinationSearchQuery input', () => {
               expect(component.destinationSearchQuery()).toBe('');
          });

          it('should accept an empty destinationItems array', () => {
               fixture.componentRef.setInput('destinationItems', []);
               fixture.detectChanges();

               expect(component.destinationItems()).toEqual([]);
          });

          it('should accept a null selectedDestinationItem', () => {
               fixture.componentRef.setInput('selectedDestinationItem', null);
               fixture.detectChanges();

               expect(component.selectedDestinationItem()).toBeNull();
          });
     });

     // -------------------------------------------------------------------------
     // Outputs and constructor effects
     // -------------------------------------------------------------------------

     describe('Validation outputs', () => {
          it('should emit the initial cancellation status', () => {
               const emitSpy = spyOn(component.canCancelNftOfferChange, 'emit');

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(false);
          });

          it('should emit the initial validation errors', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith([]);
          });

          it('should emit updated cancellation status when the service signal changes', () => {
               const emitSpy = spyOn(component.canCancelNftOfferChange, 'emit');

               canCancelOfferSignal.set(true);
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(true);
          });

          it('should emit validator errors from NftOfferValidatorService', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               validationErrorsSignal.set(['Invalid NFT offer index.']);
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(['Invalid NFT offer index.']);
          });

          it('should emit dropdown validation errors together with offer validator errors', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               component.handleOfferSearchQueryChange('missing offer');
               component.onOfferSearchValidationChange(false);

               validationErrorsSignal.set(['Invalid offer data.']);
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(['No matching NFT offer found.', 'Invalid offer data.']);
          });

          it('should emit only offer validator errors when dropdown validation is valid', () => {
               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               component.handleOfferSearchQueryChange('offer1');
               component.onOfferSearchValidationChange(true);

               validationErrorsSignal.set(['Another validation error.']);
               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(['Another validation error.']);
          });
     });

     // -------------------------------------------------------------------------
     // Offer search
     // -------------------------------------------------------------------------

     describe('handleOfferSearchQueryChange', () => {
          it('should store a trimmed search query', () => {
               component.handleOfferSearchQueryChange('  offer123  ');

               expect(component.offerSearchQuery()).toBe('offer123');
          });

          it('should mark search as interacted when query is not empty', () => {
               component.handleOfferSearchQueryChange('offer123');

               expect(component.offerSearchInteracted()).toBeTrue();
          });

          it('should mark search as not interacted when query is empty', () => {
               component.handleOfferSearchQueryChange('');

               expect(component.offerSearchInteracted()).toBeFalse();
          });

          it('should mark search as not interacted when query contains only whitespace', () => {
               component.handleOfferSearchQueryChange('     ');

               expect(component.offerSearchQuery()).toBe('');
               expect(component.offerSearchInteracted()).toBeFalse();
          });

          it('should handle a null-like query safely', () => {
               component.handleOfferSearchQueryChange(null as any);

               expect(component.offerSearchQuery()).toBe('');
               expect(component.offerSearchInteracted()).toBeFalse();
          });
     });

     describe('onOfferSearchValidationChange', () => {
          it('should update offer search validation to valid', () => {
               component.onOfferSearchValidationChange(true);

               expect(component.isOfferSearchValid()).toBeTrue();
          });

          it('should update offer search validation to invalid', () => {
               component.onOfferSearchValidationChange(false);

               expect(component.isOfferSearchValid()).toBeFalse();
          });
     });

     describe('nftDropdownValidationErrors', () => {
          it('should return an empty array before the user interacts with search', () => {
               component.handleOfferSearchQueryChange('');

               component.onOfferSearchValidationChange(false);

               expect(component.nftDropdownValidationErrors()).toEqual([]);
          });

          it('should return an empty array when the search is valid', () => {
               component.handleOfferSearchQueryChange('offer1');
               component.onOfferSearchValidationChange(true);

               expect(component.nftDropdownValidationErrors()).toEqual([]);
          });

          it('should return an error when an interacted search is invalid', () => {
               component.handleOfferSearchQueryChange('unknown offer');
               component.onOfferSearchValidationChange(false);

               expect(component.nftDropdownValidationErrors()).toEqual(['No matching NFT offer found.']);
          });

          it('should not return an error when the query is empty', () => {
               component.handleOfferSearchQueryChange('   ');
               component.onOfferSearchValidationChange(false);

               expect(component.nftDropdownValidationErrors()).toEqual([]);
          });
     });

     // -------------------------------------------------------------------------
     // Focus handling
     // -------------------------------------------------------------------------

     describe('onFocus', () => {
          it('should format a decimal value to six decimal places', () => {
               const mockInput = { value: '2.5' } as HTMLInputElement;

               component.onFocus({ target: mockInput } as unknown as FocusEvent);

               expect(mockInput.value).toBe('2.500000');
          });

          it('should format an integer to six decimal places', () => {
               const mockInput = { value: '10' } as HTMLInputElement;

               component.onFocus({ target: mockInput } as unknown as FocusEvent);

               expect(mockInput.value).toBe('10.000000');
          });

          it('should not modify an empty input', () => {
               const mockInput = { value: '' } as HTMLInputElement;

               component.onFocus({ target: mockInput } as unknown as FocusEvent);

               expect(mockInput.value).toBe('');
          });

          it('should not modify a non-numeric input', () => {
               const mockInput = { value: 'abc' } as HTMLInputElement;

               component.onFocus({ target: mockInput } as unknown as FocusEvent);

               expect(mockInput.value).toBe('abc');
          });

          it('should parse and format a numeric value with trailing text', () => {
               const mockInput = { value: '12.5 XRP' } as HTMLInputElement;

               component.onFocus({ target: mockInput } as unknown as FocusEvent);

               expect(mockInput.value).toBe('12.500000');
          });
     });

     // -------------------------------------------------------------------------
     // Store-backed properties
     // -------------------------------------------------------------------------

     describe('nftOfferId getter and setter', () => {
          it('should return the NFT offer ID from the store', () => {
               nftOfferIdSignal.set('offer123');

               expect(component.nftOfferId).toBe('offer123');
          });

          it('should update the NFT offer ID in the store', () => {
               component.nftOfferId = 'offer456';

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', 'offer456');
               expect(nftCreateStoreService.nftOfferId()).toBe('offer456');
          });
     });

     describe('setNftExpirationDate', () => {
          it('should set the expiration field in the store', () => {
               const testDate = '2024-12-31T00:00:00';

               component.setNftExpirationDate(testDate);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('expiration', testDate);
          });
     });

     // -------------------------------------------------------------------------
     // Selected offer
     // -------------------------------------------------------------------------

     describe('selectedOfferItem', () => {
          it('should return null when no offer ID is selected', () => {
               nftOfferIdSignal.set('');

               expect(component.selectedOfferItem()).toBeNull();
          });

          it('should return the matching offer item when the offer ID exists', () => {
               nftOfferIdSignal.set('offer2');

               expect(component.selectedOfferItem()).toEqual(mockOfferItems[1] as any);
          });

          it('should return null when the offer ID does not match an available offer', () => {
               nftOfferIdSignal.set('nonexistent');

               expect(component.selectedOfferItem()).toBeNull();
          });

          it('should update when the selected offer ID changes', () => {
               nftOfferIdSignal.set('offer1');
               expect(component.selectedOfferItem()).toEqual(mockOfferItems[0] as any);

               nftOfferIdSignal.set('offer3');
               expect(component.selectedOfferItem()).toEqual(mockOfferItems[2] as any);
          });

          it('should update when the available offer items change', () => {
               nftOfferIdSignal.set('offer2');
               expect(component.selectedOfferItem()).toEqual(mockOfferItems[1] as any);

               offerItemsSignal.set([{ id: 'offer2', display: 'Updated offer' } as SelectItem]);

               expect(component.selectedOfferItem()).toEqual({
                    id: 'offer2',
                    display: 'Updated offer',
               } as any);
          });
     });

     // -------------------------------------------------------------------------
     // NFT selection
     // -------------------------------------------------------------------------

     describe('onNftSelected', () => {
          it('should set nftId when an item is provided', () => {
               const item = { id: 'nft123', display: 'NFT 1' } as SelectItem;

               component.onNftSelected(item);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', 'nft123');
               expect(nftCreateStoreService.nftId()).toBe('nft123');
          });

          it('should not update nftId when the item is null', () => {
               component.onNftSelected(null);

               expect(nftCreateStoreService.setField).not.toHaveBeenCalled();
          });

          it('should set an empty nftId when the selected item has no ID', () => {
               const item = { display: 'NFT without ID' } as SelectItem;

               component.onNftSelected(item);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', '');
          });
     });

     // -------------------------------------------------------------------------
     // Offer selection
     // -------------------------------------------------------------------------

     describe('onOfferSelected', () => {
          it('should set nftOfferId when an offer is selected', () => {
               const item = { id: 'offer123', display: 'Offer 1' } as SelectItem;

               component.onOfferSelected(item);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', 'offer123');
               expect(nftCreateStoreService.nftOfferId()).toBe('offer123');
          });

          it('should clear nftOfferId when the selection is null', () => {
               nftOfferIdSignal.set('offer123');

               component.onOfferSelected(null);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', '');
               expect(nftCreateStoreService.nftOfferId()).toBe('');
          });

          it('should clear nftId when the selection is null', () => {
               nftIdSignal.set('nft123');

               component.onOfferSelected(null);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', '');
               expect(nftCreateStoreService.nftId()).toBe('');
          });

          it('should clear the search query when the selection is null', () => {
               component.handleOfferSearchQueryChange('offer123');

               component.onOfferSelected(null);

               expect(component.offerSearchQuery()).toBe('');
          });

          it('should reset the search interaction state when the selection is null', () => {
               component.handleOfferSearchQueryChange('offer123');

               component.onOfferSelected(null);

               expect(component.offerSearchInteracted()).toBeFalse();
          });

          it('should set an empty offer ID when the selected item has no ID', () => {
               const item = { display: 'Offer without ID' } as SelectItem;

               component.onOfferSelected(item);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', '');
          });
     });

     // -------------------------------------------------------------------------
     // Clear methods
     // -------------------------------------------------------------------------

     describe('clearOfferIndex', () => {
          it('should clear the NFT offer ID in the store', () => {
               nftOfferIdSignal.set('offer123');

               component.clearOfferIndex();

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', '');
               expect(nftCreateStoreService.nftOfferId()).toBe('');
          });
     });

     // -------------------------------------------------------------------------
     // Helper toggles
     // -------------------------------------------------------------------------

     describe('toggleSelectNftHelper', () => {
          it('should show the helper when currently hidden', () => {
               expect(component.showSelectNftHelper()).toBeFalse();

               component.toggleSelectNftHelper();

               expect(component.showSelectNftHelper()).toBeTrue();
          });

          it('should hide the helper when currently visible', () => {
               component.showSelectNftHelper.set(true);

               component.toggleSelectNftHelper();

               expect(component.showSelectNftHelper()).toBeFalse();
          });

          it('should toggle the helper repeatedly', () => {
               component.toggleSelectNftHelper();
               component.toggleSelectNftHelper();
               component.toggleSelectNftHelper();

               expect(component.showSelectNftHelper()).toBeTrue();
          });
     });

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

     // -------------------------------------------------------------------------
     // Offer index focus
     // -------------------------------------------------------------------------

     describe('onOfferIndexFocus', () => {
          it('should set offer index focus state to true', () => {
               component.onOfferIndexFocus();

               expect(component.isOfferIndexFocused()).toBeTrue();
          });
     });

     describe('onOfferIndexBlur', () => {
          it('should set offer index focus state to false', () => {
               component.isOfferIndexFocused.set(true);

               component.onOfferIndexBlur();

               expect(component.isOfferIndexFocused()).toBeFalse();
          });
     });

     // -------------------------------------------------------------------------
     // Service dependencies
     // -------------------------------------------------------------------------

     describe('Service injections', () => {
          it('should inject TransactionUiService', () => {
               expect(component.txUiService).toBe(txUiService);
          });

          it('should inject ChecksStoreService', () => {
               expect(component.checksStoreService).toBe(checksStoreService);
          });

          it('should inject CurrencyStoreService', () => {
               expect(component.currencyStoreService).toBe(currencyStoreService);
          });

          it('should inject UtilsService', () => {
               expect(component.utilsService).toBe(utilsService);
          });

          it('should inject TrustlineCurrencyService', () => {
               expect(component.trustlineCurrencyService).toBe(trustlineCurrencyService);
          });

          it('should inject TrustlineUtilService', () => {
               expect(component.trustlineUtilService).toBe(trustlineUtilService);
          });

          it('should inject XrplDateService', () => {
               expect(component.xrplDateService).toBe(xrplDateService);
          });

          it('should inject NftUtilService', () => {
               expect(component.nftUtilService).toBe(nftUtilService);
          });

          it('should inject CreateNftStoreService', () => {
               expect(component.nftCreateStoreService).toBe(nftCreateStoreService);
          });

          it('should inject NftOffersTransactionViewModelService', () => {
               expect(component.nftOffersTransactionViewModelService).toBe(nftOffersTransactionViewModelService);
          });

          it('should inject NftOfferValidatorService', () => {
               expect(component.nftOfferValidatorService).toBe(nftOfferValidatorService);
          });

          it('should inject NftCancelOfferService', () => {
               expect(component.nftCancelService).toBe(nftCancelService);
          });
     });

     // -------------------------------------------------------------------------
     // Edge cases
     // -------------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle an empty offer items array', () => {
               offerItemsSignal.set([]);

               expect(component.nftOffersTransactionViewModelService.offerItems()).toEqual([]);
               expect(component.selectedOfferItem()).toBeNull();
          });

          it('should handle a long offer ID', () => {
               const longId = 'a'.repeat(1000);

               component.onOfferSelected({ id: longId } as SelectItem);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOfferId', longId);
               expect(nftCreateStoreService.nftOfferId()).toBe(longId);
          });

          it('should handle a null-like search query', () => {
               component.handleOfferSearchQueryChange(null as any);

               expect(component.offerSearchQuery()).toBe('');
               expect(component.nftDropdownValidationErrors()).toEqual([]);
          });
     });
});
