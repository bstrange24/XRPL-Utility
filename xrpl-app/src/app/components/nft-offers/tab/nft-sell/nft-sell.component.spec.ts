import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { NftSellComponent } from './nft-sell.component';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';

import { XrplDateService } from '../../../../core/xrpl-date.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { CreateNftStoreService } from '../../../../services/nft/nft-store/nft-store.service';
import { NftUtilService } from '../../../../services/nft/nft-util/nft-util.service';
import { NftOffersTransactionViewModelService } from '../../../../services/nft/nft-offers-transaction-view-model/nft-offers-transaction-view-model.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { NftTransactionViewModelService } from '../../../../services/nft/nft-transaction-view-model/nft-transaction-view-model.service';
import { NftTransactionOrchestrator } from '../../../../services/nft/nft-orchestrator/nft-orchestrator.service';
import { NftSellService } from '../../../../services/shared/validators/nft-offer/nft-sell/nft-sell.service';
import { NftOfferValidatorService } from '../../../../services/shared/validators/nft-offer/nft-offer-validator/nft-offer-validator.service';
import { NftValidatorService } from '../../../../services/shared/validators/nft/nft-validator/nft-validator.service';
import { TrustlineStoreService } from '../../../../services/trustlines/trustline-store/trustline-store.service';

describe('NftSellComponent', () => {
     let component: NftSellComponent;
     let fixture: ComponentFixture<NftSellComponent>;

     let txUiService: any;
     let currencyStoreService: any;
     let nftOffersTransactionViewModelService: any;
     let utilsService: any;
     let trustlineCurrencyService: any;
     let trustlineUtilService: any;
     let xrplDateService: any;
     let walletManagerService: any;
     let nftUtilService: any;
     let nftCreateTransactionViewModelService: any;
     let nftCreateStoreService: any;
     let nftTransactionOrchestrator: any;
     let nftOfferValidatorService: any;
     let nftSellService: any;
     let nftValidatorService: any;
     let trustlineStoreService: any;

     let amountSignal: ReturnType<typeof signal<string>>;
     let nftIdSignal: ReturnType<typeof signal<string>>;
     let expirationSignal: ReturnType<typeof signal<string>>;
     let existingNftsSignal: ReturnType<typeof signal<any[]>>;

     let currencySignal: ReturnType<typeof signal<string>>;
     let issuerSignal: ReturnType<typeof signal<string>>;
     let balanceSignal: ReturnType<typeof signal<string>>;
     let trustlinesSignal: ReturnType<typeof signal<any[]>>;

     let canSellSignal: ReturnType<typeof signal<boolean>>;
     let validationErrorsSignal: ReturnType<typeof signal<string[]>>;

     const mockCurrencyItems = [
          { id: 'XRP', display: 'XRP' },
          { id: 'USD', display: 'USD' },
     ];

     const mockIssuerItems = [
          { id: 'rIssuer1', display: 'Issuer 1' },
          { id: 'rIssuer2', display: 'Issuer 2' },
     ];

     const mockNftItems = [
          { id: 'nft1', display: 'NFT 1', secondary: 'Token 1' },
          { id: 'nft2', display: 'NFT 2', secondary: 'Token 2' },
     ];

     const mockDestinationItems = [
          { id: 'rDest1', display: 'Destination 1' },
          { id: 'rDest2', display: 'Destination 2' },
     ];

     beforeEach(async () => {
          amountSignal = signal('');
          nftIdSignal = signal('');
          expirationSignal = signal('');
          existingNftsSignal = signal<any[]>([]);

          currencySignal = signal('XRP');
          issuerSignal = signal('');
          balanceSignal = signal('1000');
          trustlinesSignal = signal<any[]>([]);

          canSellSignal = signal(true);
          validationErrorsSignal = signal<string[]>([]);

          txUiService = {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
               explorerUrl: signal('https://testnet.xrpl.org/'),
          };

          currencyStoreService = {
               currency: currencySignal,
               issuer: issuerSignal,
               balance: balanceSignal,
          };

          nftOffersTransactionViewModelService = {
               currencyItems: jasmine.createSpy('currencyItems').and.returnValue(mockCurrencyItems),
               selectedCurrencyItem: jasmine.createSpy('selectedCurrencyItem').and.returnValue(mockCurrencyItems[0]),
               issuerItems: jasmine.createSpy('issuerItems').and.returnValue(mockIssuerItems),
               selectedIssuerItem: jasmine.createSpy('selectedIssuerItem').and.returnValue(mockIssuerItems[0]),
               activeTab: signal('sellNft'),
          };

          utilsService = {
               updateAmount: jasmine.createSpy('updateAmount'),
               formatAmount: jasmine.createSpy('formatAmount').and.callFake((value: any) => value),
               normalizeCurrencyCode: jasmine.createSpy('normalizeCurrencyCode').and.callFake((currency: string) => currency.toUpperCase()),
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

          walletManagerService = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue({
                    address: 'rTestWallet',
                    spendableXrp: '100',
                    balance: '150',
               }),
          };

          nftUtilService = {
               nftItems: jasmine.createSpy('nftItems').and.returnValue(mockNftItems),
               selectedNftItem: jasmine.createSpy('selectedNftItem').and.returnValue(mockNftItems[0]),
          };

          nftCreateTransactionViewModelService = {};

          nftCreateStoreService = {
               nftId: nftIdSignal,
               amount: amountSignal,
               expiration: expirationSignal,
               enableExpirationDate: signal(false),
               enableSellOnNftCreation: signal(true),
               existingNfts: existingNftsSignal,
               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    switch (field) {
                         case 'nftId':
                              nftIdSignal.set(value);
                              break;
                         case 'amount':
                              amountSignal.set(value);
                              break;
                         case 'expiration':
                              expirationSignal.set(value);
                              break;
                    }
               }),
               setExpiration: jasmine.createSpy('setExpiration'),
               setEnableExpirationDate: jasmine.createSpy('setEnableExpirationDate'),
          };

          nftTransactionOrchestrator = {};

          nftOfferValidatorService = {
               getAllValidationErrors: jasmine.createSpy('getAllValidationErrors').and.callFake(() => validationErrorsSignal()),
               getAmountErrorMessage: jasmine.createSpy('getAmountErrorMessage').and.returnValue(''),
               getNftTokenIdErrorMessage: jasmine.createSpy('getNftTokenIdErrorMessage').and.returnValue(''),
          };

          nftSellService = {
               canSellNft: jasmine.createSpy('canSellNft').and.callFake(() => canSellSignal()),
          };

          nftValidatorService = {
               isNftTokenIdValid: jasmine.createSpy('isNftTokenIdValid').and.returnValue(false),
               isNftTokenIdInvalid: jasmine.createSpy('isNftTokenIdInvalid').and.returnValue(false),
               hasInvalidNftSellExpiration: jasmine.createSpy('hasInvalidNftSellExpiration').and.returnValue(false),
               getNftOfferExpirationErrorMessage: jasmine.createSpy('getNftOfferExpirationErrorMessage').and.returnValue(''),
          };

          trustlineStoreService = {
               existingIOUs: trustlinesSignal,
          };

          await TestBed.configureTestingModule({
               imports: [NftSellComponent],
               providers: [
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: CurrencyStoreService, useValue: currencyStoreService },
                    { provide: NftOffersTransactionViewModelService, useValue: nftOffersTransactionViewModelService },
                    { provide: UtilsService, useValue: utilsService },
                    { provide: TrustlineCurrencyService, useValue: trustlineCurrencyService },
                    { provide: TrustlineUtilService, useValue: trustlineUtilService },
                    { provide: XrplDateService, useValue: xrplDateService },
                    { provide: WalletManagerService, useValue: walletManagerService },
                    { provide: NftUtilService, useValue: nftUtilService },
                    { provide: NftTransactionViewModelService, useValue: nftCreateTransactionViewModelService },
                    { provide: CreateNftStoreService, useValue: nftCreateStoreService },
                    { provide: NftTransactionOrchestrator, useValue: nftTransactionOrchestrator },
                    { provide: NftOfferValidatorService, useValue: nftOfferValidatorService },
                    { provide: NftSellService, useValue: nftSellService },
                    { provide: NftValidatorService, useValue: nftValidatorService },
                    { provide: TrustlineStoreService, useValue: trustlineStoreService },
               ],
          })
               .overrideComponent(NftSellComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(NftSellComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('selectedDestinationItem', mockDestinationItems[0]);
          fixture.componentRef.setInput('destinationSearchQuery', '');

          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Component creation and inputs
     // ---------------------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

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

     // ---------------------------------------------------------------------
     // NFT ID getter and setter
     // ---------------------------------------------------------------------

     describe('nftId getter and setter', () => {
          it('should return the NFT ID from the store', () => {
               nftIdSignal.set('ABC123');

               expect(component.nftId).toBe('ABC123');
          });

          it('should update the NFT ID through the store setter', () => {
               component.nftId = 'NFT123';

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', 'NFT123');
               expect(nftIdSignal()).toBe('NFT123');
          });
     });

     // ---------------------------------------------------------------------
     // Focus formatting
     // ---------------------------------------------------------------------

     describe('onFocus', () => {
          it('should format a decimal number to six decimal places', () => {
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

          it('should not modify non-numeric input', () => {
               const mockInput = { value: 'abc' } as HTMLInputElement;

               component.onFocus({ target: mockInput } as unknown as FocusEvent);

               expect(mockInput.value).toBe('abc');
          });

          it('should format negative numbers to six decimal places', () => {
               const mockInput = { value: '-5.5' } as HTMLInputElement;

               component.onFocus({ target: mockInput } as unknown as FocusEvent);

               expect(mockInput.value).toBe('-5.500000');
          });
     });

     // ---------------------------------------------------------------------
     // Expiration
     // ---------------------------------------------------------------------

     describe('setNftExpirationDate', () => {
          it('should update the expiration field in the store', () => {
               const expiration = '2024-12-31T00:00:00';

               component.setNftExpirationDate(expiration);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('expiration', expiration);
               expect(expirationSignal()).toBe(expiration);
          });

          it('should allow clearing the expiration date', () => {
               expirationSignal.set('2024-12-31T00:00:00');

               component.setNftExpirationDate('');

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('expiration', '');
               expect(expirationSignal()).toBe('');
          });
     });

     // ---------------------------------------------------------------------
     // NFT selection
     // ---------------------------------------------------------------------

     describe('onNftSelected', () => {
          it('should set the NFT ID when an NFT is selected', () => {
               const item = { id: 'nft123', display: 'NFT 1' } as SelectItem;

               component.onNftSelected(item);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', 'nft123');
               expect(nftIdSignal()).toBe('nft123');
          });

          it('should emit the selected NFT item', () => {
               const item = { id: 'nft123', display: 'NFT 1' } as SelectItem;
               const emitSpy = spyOn(component.nftSelected, 'emit');

               component.onNftSelected(item);

               expect(emitSpy).toHaveBeenCalledWith(item);
          });

          it('should clear the NFT ID and URI when selection is cleared', () => {
               const emitSpy = spyOn(component.nftSelected, 'emit');

               component.onNftSelected(null);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', '');
               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('initialURI', '');
               expect(emitSpy).toHaveBeenCalledWith(null);
          });

          it('should use an empty ID when the selected item has no ID', () => {
               const item = { display: 'NFT without ID' } as SelectItem;

               component.onNftSelected(item);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', '');
          });
     });

     describe('clearNftId', () => {
          it('should clear the NFT ID in the store', () => {
               nftIdSignal.set('NFT123');

               component.clearNftId();

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', '');
               expect(nftIdSignal()).toBe('');
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggles
     // ---------------------------------------------------------------------

     describe('Helper toggles', () => {
          it('should toggle the NFT ID helper on and off', () => {
               expect(component.showNftIdHelper()).toBeFalse();

               component.toggleNftIdHelper();
               expect(component.showNftIdHelper()).toBeTrue();

               component.toggleNftIdHelper();
               expect(component.showNftIdHelper()).toBeFalse();
          });

          it('should toggle the offer index helper on and off', () => {
               expect(component.showOfferIndexHelper()).toBeFalse();

               component.toggleOfferIndexHelper();
               expect(component.showOfferIndexHelper()).toBeTrue();

               component.toggleOfferIndexHelper();
               expect(component.showOfferIndexHelper()).toBeFalse();
          });

          it('should toggle the select NFT helper on and off', () => {
               expect(component.showSelectNftHelper()).toBeFalse();

               component.showSelectNftHelper.set(true);
               expect(component.showSelectNftHelper()).toBeTrue();

               component.showSelectNftHelper.set(false);
               expect(component.showSelectNftHelper()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Focus state
     // ---------------------------------------------------------------------

     describe('NFT ID focus handlers', () => {
          it('should set isNftIdFocused to true on focus', () => {
               component.onNftIdFocus();

               expect(component.isNftIdFocused()).toBeTrue();
          });

          it('should set isNftIdFocused to false on blur', () => {
               component.onNftIdFocus();

               component.onNftIdBlur();

               expect(component.isNftIdFocused()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // XRP sell amount balance validation
     // ---------------------------------------------------------------------

     describe('getSellAmountBalanceError', () => {
          beforeEach(() => {
               currencySignal.set('XRP');
               walletManagerService.getSelectedWallet.and.returnValue({
                    spendableXrp: '100',
                    balance: '150',
               });
          });

          it('should return no error when the amount is empty', () => {
               amountSignal.set('');

               expect(component.getSellAmountBalanceError()).toBe('');
          });

          it('should return no error when the amount is zero', () => {
               amountSignal.set('0');

               expect(component.getSellAmountBalanceError()).toBe('');
          });

          it('should return no error when the amount is negative', () => {
               amountSignal.set('-5');

               expect(component.getSellAmountBalanceError()).toBe('');
          });

          it('should return no error when the amount is not numeric', () => {
               amountSignal.set('invalid');

               expect(component.getSellAmountBalanceError()).toBe('');
          });

          it('should return no error when the amount is within spendable XRP', () => {
               amountSignal.set('50');

               expect(component.getSellAmountBalanceError()).toBe('');
          });

          it('should return an error when the amount exceeds spendable XRP', () => {
               amountSignal.set('120');

               expect(component.getSellAmountBalanceError()).toBe('Insufficient balance. You have 100.000000 XRP available.');
          });

          it('should use wallet balance when spendable XRP is zero', () => {
               walletManagerService.getSelectedWallet.and.returnValue({
                    spendableXrp: '0',
                    balance: '150',
               });
               amountSignal.set('120');

               expect(component.getSellAmountBalanceError()).toBe('');
          });

          it('should use currency store balance when wallet balances are unavailable', () => {
               walletManagerService.getSelectedWallet.and.returnValue({
                    spendableXrp: '0',
                    balance: '0',
               });
               balanceSignal.set('75');
               amountSignal.set('80');

               expect(component.getSellAmountBalanceError()).toBe('Insufficient balance. You have 75.000000 XRP available.');
          });

          it('should use currency store balance when no wallet is selected', () => {
               walletManagerService.getSelectedWallet.and.returnValue(null);
               balanceSignal.set('25');
               amountSignal.set('30');

               expect(component.getSellAmountBalanceError()).toBe('Insufficient balance. You have 25.000000 XRP available.');
          });

          it('should not check XRP balance when the selected currency is not XRP', () => {
               currencySignal.set('USD');
               amountSignal.set('100000');

               expect(component.getSellAmountBalanceError()).toBe('');
               expect(walletManagerService.getSelectedWallet).not.toHaveBeenCalled();
          });

          it('should treat lowercase xrp as XRP', () => {
               currencySignal.set('xrp');
               amountSignal.set('120');

               expect(component.getSellAmountBalanceError()).toBe('Insufficient balance. You have 100.000000 XRP available.');
          });
     });

     // ---------------------------------------------------------------------
     // IOU trustline validation
     // ---------------------------------------------------------------------

     describe('getSellIouTrustlineError', () => {
          beforeEach(() => {
               currencySignal.set('USD');
               issuerSignal.set('rIssuer1');
               trustlinesSignal.set([]);
          });

          it('should return no error when currency is empty', () => {
               currencySignal.set('');

               expect(component.getSellIouTrustlineError()).toBe('');
          });

          it('should return no error for XRP', () => {
               currencySignal.set('XRP');

               expect(component.getSellIouTrustlineError()).toBe('');
          });

          it('should return no error for MPT', () => {
               currencySignal.set('MPT');

               expect(component.getSellIouTrustlineError()).toBe('');
          });

          it('should return no error when no issuer is selected', () => {
               issuerSignal.set('');

               expect(component.getSellIouTrustlineError()).toBe('');
          });

          it('should return a trustline error when no matching trustline exists', () => {
               expect(component.getSellIouTrustlineError()).toBe('No trustline exists for USD (rIssuer1).');
          });

          it('should return no error when a matching currency and issuer trustline exists', () => {
               trustlinesSignal.set([{ currency: 'USD', issuer: 'rIssuer1', balance: '100' }]);

               expect(component.getSellIouTrustlineError()).toBe('');
          });

          it('should match a trustline using its account field', () => {
               trustlinesSignal.set([{ currency: 'USD', account: 'rIssuer1', balance: '100' }]);

               expect(component.getSellIouTrustlineError()).toBe('');
          });

          it('should normalize currency codes before comparing', () => {
               trustlinesSignal.set([{ currency: 'usd', issuer: 'rIssuer1', balance: '100' }]);

               expect(component.getSellIouTrustlineError()).toBe('');
               expect(utilsService.normalizeCurrencyCode).toHaveBeenCalledWith('USD');
               expect(utilsService.normalizeCurrencyCode).toHaveBeenCalledWith('usd');
          });

          it('should return an error when the currency matches but the issuer does not', () => {
               trustlinesSignal.set([{ currency: 'USD', issuer: 'rDifferentIssuer', balance: '100' }]);

               expect(component.getSellIouTrustlineError()).toBe('No trustline exists for USD (rIssuer1).');
          });
     });

     // ---------------------------------------------------------------------
     // Formatted balance
     // ---------------------------------------------------------------------

     describe('getFormattedBalance', () => {
          it('should format the balance to six decimal places with the currency', () => {
               balanceSignal.set('123.456');
               currencySignal.set('XRP');

               expect(component.getFormattedBalance()).toBe('123.456000 XRP');
          });

          it('should format a whole-number balance to six decimal places', () => {
               balanceSignal.set('100');
               currencySignal.set('USD');

               expect(component.getFormattedBalance()).toBe('100.000000 USD');
          });

          it('should handle a zero balance', () => {
               balanceSignal.set('0');
               currencySignal.set('XRP');

               expect(component.getFormattedBalance()).toBe('0.000000 XRP');
          });
     });

     // ---------------------------------------------------------------------
     // Validation status and output emissions
     // ---------------------------------------------------------------------

     describe('Validation outputs', () => {
          it('should emit canSellNftChange based on the sell service when there are no balance errors', () => {
               amountSignal.set('50');
               currencySignal.set('XRP');
               canSellSignal.set(true);

               const emitSpy = spyOn(component.canSellNftChange, 'emit');

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(true);
          });

          it('should emit false when the sell service says the NFT cannot be sold', () => {
               canSellSignal.set(false);

               const emitSpy = spyOn(component.canSellNftChange, 'emit');

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(false);
          });

          it('should emit false when there is an insufficient XRP balance', () => {
               amountSignal.set('200');
               currencySignal.set('XRP');

               const emitSpy = spyOn(component.canSellNftChange, 'emit');

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(false);
          });

          it('should emit false when an IOU trustline is missing', () => {
               amountSignal.set('10');
               currencySignal.set('USD');
               issuerSignal.set('rIssuer1');
               trustlinesSignal.set([]);

               const emitSpy = spyOn(component.canSellNftChange, 'emit');

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(false);
          });

          it('should emit validation errors from the offer validator', () => {
               const errors = ['Invalid NFT Token ID'];
               validationErrorsSignal.set(errors);

               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(errors);
          });

          it('should include the insufficient balance error in validation errors', () => {
               amountSignal.set('200');
               currencySignal.set('XRP');
               validationErrorsSignal.set(['Invalid NFT Token ID', 'Insufficient balance. Previous validation error.']);

               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(['Invalid NFT Token ID', 'Insufficient balance. You have 100.000000 XRP available.']);
          });

          it('should include the missing trustline error in validation errors', () => {
               amountSignal.set('10');
               currencySignal.set('USD');
               issuerSignal.set('rIssuer1');
               trustlinesSignal.set([]);
               validationErrorsSignal.set(['Invalid NFT Token ID', 'No trustline exists. Previous validation error.']);

               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(['Invalid NFT Token ID', 'No trustline exists for USD (rIssuer1).']);
          });

          it('should include both balance and trustline errors when both apply', () => {
               amountSignal.set('200');
               currencySignal.set('USD');
               issuerSignal.set('rIssuer1');
               trustlinesSignal.set([]);

               const emitSpy = spyOn(component.validationErrorsChange, 'emit');

               fixture.detectChanges();

               expect(emitSpy).toHaveBeenCalledWith(['Insufficient balance. You have 100.000000 XRP available.', 'No trustline exists for USD (rIssuer1).']);
          });
     });

     // ---------------------------------------------------------------------
     // Service references
     // ---------------------------------------------------------------------

     describe('Service injections', () => {
          it('should inject the transaction UI service', () => {
               expect(component.txUiService).toBe(txUiService);
          });

          it('should inject the currency store service', () => {
               expect(component.currencyStoreService).toBe(currencyStoreService);
          });

          it('should inject the NFT offers view model service', () => {
               expect(component.nftOffersTransactionViewModelService).toBe(nftOffersTransactionViewModelService);
          });

          it('should inject the utility service', () => {
               expect(component.utilsService).toBe(utilsService);
          });

          it('should inject the trustline currency service', () => {
               expect(component.trustlineCurrencyService).toBe(trustlineCurrencyService);
          });

          it('should inject the trustline utility service', () => {
               expect(component.trustlineUtilService).toBe(trustlineUtilService);
          });

          it('should inject the XRPL date service', () => {
               expect(component.xrplDateService).toBe(xrplDateService);
          });

          it('should inject the wallet manager service', () => {
               expect(component.walletManagerService).toBe(walletManagerService);
          });

          it('should inject the NFT utility service', () => {
               expect(component.nftUtilService).toBe(nftUtilService);
          });

          it('should inject the NFT store service', () => {
               expect(component.nftCreateStoreService).toBe(nftCreateStoreService);
          });

          it('should inject the NFT offer validator service', () => {
               expect(component.nftOfferValidatorService).toBe(nftOfferValidatorService);
          });

          it('should inject the NFT sell service', () => {
               expect(component.nftSellService).toBe(nftSellService);
          });

          it('should inject the NFT validator service', () => {
               expect(component.nftValidatorService).toBe(nftValidatorService);
          });
     });
});
