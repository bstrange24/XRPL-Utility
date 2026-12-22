import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { of } from 'rxjs';

import { NftCreateFieldsComponent } from './nft-create-fields.component';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';

import { XrplDateService } from '../../../../core/xrpl-date.service';
import { NftTransactionOrchestrator } from '../../../../services/nft/nft-orchestrator/nft-orchestrator.service';
import { CreateNftStoreService } from '../../../../services/nft/nft-store/nft-store.service';
import { NftTransactionViewModelService } from '../../../../services/nft/nft-transaction-view-model/nft-transaction-view-model.service';
import { NftUtilService } from '../../../../services/nft/nft-util/nft-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { NftOffersTransactionViewModelService } from '../../../../services/nft/nft-offers-transaction-view-model/nft-offers-transaction-view-model.service';

import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { NftCreateValidatorService } from '../../../../services/shared/validators/nft/nft-create-validator/nft-create-validator.service';
import { NftValidatorService } from '../../../../services/shared/validators/nft/nft-validator/nft-validator.service';
import { UriValidatorService } from '../../../../services/shared/validators/uri-validator/uri-validator.service';
import { ThemeService } from '../../../../services/utils/theme/theme.service';

describe('NftCreateFieldsComponent', () => {
     let component: NftCreateFieldsComponent;
     let fixture: ComponentFixture<NftCreateFieldsComponent>;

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
     let amountValidatorService: any;
     let nftCreateValidator: any;
     let nftValidatorService: any;
     let uriValidatorService: any;
     let themeService: any;

     let nftFlagsSignal: WritableSignal<{ burnableNft: boolean; onlyXrpNft: boolean; transferableNft: boolean; mutableNft: boolean }>;
     let canCreateNftSignal: ReturnType<typeof signal>;
     let validationErrorsSignal: ReturnType<typeof signal>;

     const mockCurrencyItems: SelectItem[] = [
          { id: 'XRP', display: 'XRP' },
          { id: 'USD', display: 'USD' },
     ];

     const mockIssuerItems: SelectItem[] = [
          { id: 'rIssuer1', display: 'Issuer 1' },
          { id: 'rIssuer2', display: 'Issuer 2' },
     ];

     const mockDestinationItems: SelectItem[] = [
          { id: 'rDest1', display: 'Destination 1' },
          { id: 'rDest2', display: 'Destination 2' },
     ];

     beforeEach(async () => {
          nftFlagsSignal = signal({
               onlyXrpNft: false,
               burnableNft: false,
               transferableNft: false,
               mutableNft: false,
          });

          canCreateNftSignal = signal(true);
          validationErrorsSignal = signal<string[]>([]);

          txUiService = {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
               explorerUrl: signal('https://testnet.xrpl.org/'),
          };

          currencyStoreService = {
               currency: signal('XRP'),
               issuer: signal(''),
               balance: signal('1000'),
          };

          nftOffersTransactionViewModelService = {
               currencyItems: jasmine.createSpy('currencyItems').and.returnValue(mockCurrencyItems),
               selectedCurrencyItem: jasmine.createSpy('selectedCurrencyItem').and.returnValue(mockCurrencyItems[0]),
               issuerItems: jasmine.createSpy('issuerItems').and.returnValue(mockIssuerItems),
               selectedIssuerItem: jasmine.createSpy('selectedIssuerItem').and.returnValue(mockIssuerItems[0]),
          };

          utilsService = {
               updateAmount: jasmine.createSpy('updateAmount'),
               updateTransferFee: jasmine.createSpy('updateTransferFee'),
               formatAmount: jasmine.createSpy('formatAmount').and.callFake((value: any) => value),
               preventNegative: jasmine.createSpy('preventNegative'),
          };

          trustlineCurrencyService = {
               selectCurrency: jasmine.createSpy('selectCurrency').and.callFake((currency: string) => {
                    currencyStoreService.currency.set(currency);
               }),
               selectIssuer: jasmine.createSpy('selectIssuer'),
               refreshCurrentBalance: jasmine.createSpy('refreshCurrentBalance').and.resolveTo(),
               currencyItems: jasmine.createSpy('currencyItems').and.returnValue(mockCurrencyItems),
               issuerItems: jasmine.createSpy('issuerItems').and.returnValue(mockIssuerItems),
               getExistingIOUs: jasmine.createSpy('getExistingIOUs').and.returnValue([]),
               preferXrpAsDefault: signal(false),
               addXrpInCurrencyDropdown: signal(false),
               addMptInCurrencyDropdown: signal(false),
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
               }),
          };

          nftUtilService = {
               nftFlags: nftFlagsSignal.asReadonly(),
          };

          nftCreateTransactionViewModelService = {};

          nftCreateStoreService = {
               taxon: signal(''),
               transferFee: signal(0),
               initialURI: signal(''),
               nfTokenMinterAddress: signal(''),
               enableExpirationDate: signal(false),
               expiration: signal(''),
               amount: signal(''),
               nftOwnerAddress: signal(''),
               nftId: signal(''),
               nftIdSearchQuery: signal(''),
               destination: signal(''),
               enableSellOnNftCreation: signal(false),
               setField: jasmine.createSpy('setField'),
               setExpiration: jasmine.createSpy('setExpiration'),
               setEnableExpirationDate: jasmine.createSpy('setEnableExpirationDate'),
          };

          nftCreateStoreService.setField.and.callFake((field: string, value: any) => {
               const storeSignals: Record<string, any> = {
                    taxon: nftCreateStoreService.taxon,
                    transferFee: nftCreateStoreService.transferFee,
                    initialURI: nftCreateStoreService.initialURI,
                    nfTokenMinterAddress: nftCreateStoreService.nfTokenMinterAddress,
                    expiration: nftCreateStoreService.expiration,
                    amount: nftCreateStoreService.amount,
                    destination: nftCreateStoreService.destination,
               };

               storeSignals[field]?.set(value);
          });

          nftTransactionOrchestrator = {};

          amountValidatorService = {
               onAmountInput: jasmine.createSpy('onAmountInput'),
               onAmountBlur: jasmine.createSpy('onAmountBlur'),
               onAmountKeyPress: jasmine.createSpy('onAmountKeyPress'),
          };

          nftCreateValidator = {
               canCreateNft: jasmine.createSpy('canCreateNft').and.callFake(() => canCreateNftSignal()),
          };

          nftValidatorService = {
               getAllValidationErrors: jasmine.createSpy('getAllValidationErrors').and.callFake(() => validationErrorsSignal()),
               isTaxonValid: jasmine.createSpy('isTaxonValid').and.returnValue(true),
               isTaxonInvalid: jasmine.createSpy('isTaxonInvalid').and.returnValue(false),
               getTaxonErrorMessage: jasmine.createSpy('getTaxonErrorMessage').and.returnValue('Invalid taxon'),
               isTransferFeeValid: jasmine.createSpy('isTransferFeeValid').and.returnValue(true),
               isTransferFeeInvalid: jasmine.createSpy('isTransferFeeInvalid').and.returnValue(false),
               getTransferFeeErrorMessage: jasmine.createSpy('getTransferFeeErrorMessage').and.returnValue('Invalid transfer fee'),
               isNftMinterValid: jasmine.createSpy('isNftMinterValid').and.returnValue(true),
               isNftMinterInvalid: jasmine.createSpy('isNftMinterInvalid').and.returnValue(false),
               setDestinationValidation: jasmine.createSpy('setDestinationValidation'),
               getDestinationErrorMessage: jasmine.createSpy('getDestinationErrorMessage').and.returnValue(''),
               hasInvalidNftSellExpiration: jasmine.createSpy('hasInvalidNftSellExpiration').and.returnValue(false),
               getNftOfferExpirationErrorMessage: jasmine.createSpy('getNftOfferExpirationErrorMessage').and.returnValue(''),
          };

          uriValidatorService = {
               isNFtCreateUriValid: jasmine.createSpy('isNFtCreateUriValid').and.returnValue(true),
               hasNftCreateInvalidUri: jasmine.createSpy('hasNftCreateInvalidUri').and.returnValue(false),
          };

          themeService = {
               darkMode$: of(false),
          };

          await TestBed.configureTestingModule({
               imports: [NftCreateFieldsComponent],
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
                    { provide: AmountValidatorService, useValue: amountValidatorService },
                    { provide: NftCreateValidatorService, useValue: nftCreateValidator },
                    { provide: NftValidatorService, useValue: nftValidatorService },
                    { provide: UriValidatorService, useValue: uriValidatorService },
                    { provide: ThemeService, useValue: themeService },
               ],
          })
               .overrideComponent(NftCreateFieldsComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(NftCreateFieldsComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('selectedDestinationItem', mockDestinationItems[0]);
          fixture.componentRef.setInput('destinationSearchQuery', '');

          fixture.detectChanges();

          trustlineCurrencyService.selectCurrency.calls.reset();
          trustlineCurrencyService.refreshCurrentBalance.calls.reset();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('Input properties', () => {
          it('should accept destinationItems', () => {
               expect(component.destinationItems()).toEqual(mockDestinationItems);
          });

          it('should accept selectedDestinationItem', () => {
               expect(component.selectedDestinationItem()).toEqual(mockDestinationItems[0]);
          });

          it('should accept destinationSearchQuery', () => {
               expect(component.destinationSearchQuery()).toBe('');
          });

          it('should accept lastIntendedDestination', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rDestination');
               fixture.detectChanges();

               expect(component.lastIntendedDestination()).toBe('rDestination');
          });

          it('should accept currentAddress', () => {
               fixture.componentRef.setInput('currentAddress', 'rCurrentWallet');
               fixture.detectChanges();

               expect(component.currentAddress()).toBe('rCurrentWallet');
          });

          it('should accept selectedDestinationAddr', () => {
               fixture.componentRef.setInput('selectedDestinationAddr', 'rSelectedAddress');
               fixture.detectChanges();

               expect(component.selectedDestinationAddr()).toBe('rSelectedAddress');
          });

          it('should accept an empty destination list', () => {
               fixture.componentRef.setInput('destinationItems', []);
               fixture.detectChanges();

               expect(component.destinationItems()).toEqual([]);
          });

          it('should accept a null selected destination', () => {
               fixture.componentRef.setInput('selectedDestinationItem', null);
               fixture.detectChanges();

               expect(component.selectedDestinationItem()).toBeNull();
          });
     });

     describe('Computed properties', () => {
          it('should return false when onlyXrpNft is disabled', () => {
               expect(component.onlyXrpEnabled()).toBeFalse();
          });

          it('should return true when onlyXrpNft is enabled', () => {
               nftFlagsSignal.update(flags => ({
                    ...flags,
                    onlyXrpNft: true,
               }));

               expect(component.onlyXrpEnabled()).toBeTrue();
          });

          it('should update when the onlyXrpNft flag changes', () => {
               expect(component.onlyXrpEnabled()).toBeFalse();

               nftFlagsSignal.update(flags => ({
                    ...flags,
                    onlyXrpNft: true,
               }));

               expect(component.onlyXrpEnabled()).toBeTrue();
          });
     });

     describe('onlyXrpEnabledSignal', () => {
          it('should return false when Only XRP is disabled', () => {
               expect(component.onlyXrpEnabledSignal).toBeFalse();
          });

          it('should return true when Only XRP is enabled', () => {
               nftFlagsSignal.update(flags => ({
                    ...flags,
                    onlyXrpNft: true,
               }));

               expect(component.onlyXrpEnabledSignal).toBeTrue();
          });
     });

     describe('Currency management', () => {
          it('should select XRP when Only XRP is enabled', () => {
               currencyStoreService.currency.set('USD');

               nftFlagsSignal.update(flags => ({
                    ...flags,
                    onlyXrpNft: true,
               }));

               fixture.detectChanges();

               expect(trustlineCurrencyService.selectCurrency).toHaveBeenCalledWith('XRP');
          });

          it('should refresh the balance when Only XRP is enabled', () => {
               nftFlagsSignal.update(flags => ({
                    ...flags,
                    onlyXrpNft: true,
               }));

               fixture.detectChanges();

               expect(trustlineCurrencyService.refreshCurrentBalance).toHaveBeenCalled();
          });

          it('should remember the previous non-XRP currency', () => {
               currencyStoreService.currency.set('USD');

               nftFlagsSignal.update(flags => ({
                    ...flags,
                    onlyXrpNft: true,
               }));

               fixture.detectChanges();

               expect((component as any).previousNonXrpCurrency()).toBe('USD');
          });

          it('should restore the previous currency when Only XRP is disabled', () => {
               currencyStoreService.currency.set('USD');

               nftFlagsSignal.update(flags => ({
                    ...flags,
                    onlyXrpNft: true,
               }));

               fixture.detectChanges();

               trustlineCurrencyService.selectCurrency.calls.reset();

               nftFlagsSignal.update(flags => ({
                    ...flags,
                    onlyXrpNft: false,
               }));

               fixture.detectChanges();

               expect(trustlineCurrencyService.selectCurrency).toHaveBeenCalledWith('USD');
               expect(currencyStoreService.currency()).toBe('USD');
          });

          it('should clear the previous currency after restoring it', () => {
               currencyStoreService.currency.set('USD');

               nftFlagsSignal.update(flags => ({
                    ...flags,
                    onlyXrpNft: true,
               }));

               fixture.detectChanges();

               nftFlagsSignal.update(flags => ({
                    ...flags,
                    onlyXrpNft: false,
               }));

               fixture.detectChanges();

               expect((component as any).previousNonXrpCurrency()).toBeNull();
          });

          it('should not restore a previous currency when none was saved', () => {
               (component as any).previousNonXrpCurrency.set(null);

               trustlineCurrencyService.selectCurrency.calls.reset();

               (component as any).restorePreviousCurrency();

               expect(trustlineCurrencyService.selectCurrency).not.toHaveBeenCalled();
               expect(trustlineCurrencyService.refreshCurrentBalance).toHaveBeenCalled();
          });

          it('should not restore XRP as a previous currency', () => {
               (component as any).previousNonXrpCurrency.set('XRP');

               trustlineCurrencyService.selectCurrency.calls.reset();

               (component as any).restorePreviousCurrency();

               expect(trustlineCurrencyService.selectCurrency).not.toHaveBeenCalled();
          });

          it('should refresh the balance when restoring the previous currency', () => {
               (component as any).previousNonXrpCurrency.set('USD');

               (component as any).restorePreviousCurrency();

               expect(trustlineCurrencyService.refreshCurrentBalance).toHaveBeenCalled();
          });

          it('should not overwrite the saved currency when current currency is already XRP', () => {
               (component as any).previousNonXrpCurrency.set('USD');
               currencyStoreService.currency.set('XRP');

               (component as any).forceToXrp();

               expect((component as any).previousNonXrpCurrency()).toBe('USD');
          });
     });

     describe('Destination property', () => {
          it('should return the destination from the store', () => {
               nftCreateStoreService.destination.set('rDestination');

               expect(component.destination).toBe('rDestination');
          });

          it('should update the destination in the store', () => {
               component.destination = 'rNewDestination';

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('destination', 'rNewDestination');
               expect(component.destination).toBe('rNewDestination');
          });
     });

     describe('Taxon property', () => {
          it('should return the taxon from the store', () => {
               nftCreateStoreService.taxon.set('123');

               expect(component.taxon).toBe('123');
          });

          it('should update the taxon in the store', () => {
               component.taxon = '456';

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('taxon', '456');
               expect(component.taxon).toBe('456');
          });

          it('should allow an empty taxon value', () => {
               component.taxon = '';

               expect(nftCreateStoreService.taxon()).toBe('');
          });
     });

     describe('Transfer fee property', () => {
          it('should return the transfer fee from the store', () => {
               nftCreateStoreService.transferFee.set(5000);

               expect(component.transferFee).toBe(5000);
          });

          it('should update the transfer fee in the store', () => {
               component.transferFee = 2500;

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('transferFee', 2500);
               expect(component.transferFee).toBe(2500);
          });

          it('should allow a transfer fee of zero', () => {
               component.transferFee = 0;

               expect(nftCreateStoreService.transferFee()).toBe(0);
          });
     });

     describe('URI property', () => {
          it('should return the URI from the store', () => {
               nftCreateStoreService.initialURI.set('https://example.com/nft');

               expect(component.uri).toBe('https://example.com/nft');
          });

          it('should update the URI in the store', () => {
               component.uri = 'https://example.com/metadata';

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('initialURI', 'https://example.com/metadata');

               expect(component.uri).toBe('https://example.com/metadata');
          });

          it('should allow an empty URI', () => {
               component.uri = '';

               expect(nftCreateStoreService.initialURI()).toBe('');
          });
     });

     describe('NFT minter address property', () => {
          it('should return the minter address from the store', () => {
               nftCreateStoreService.nfTokenMinterAddress.set('rMinterAddress');

               expect(component.nftMinterAddress).toBe('rMinterAddress');
          });

          it('should update the minter address in the store', () => {
               component.nftMinterAddress = 'rNewMinterAddress';

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nfTokenMinterAddress', 'rNewMinterAddress');

               expect(component.nftMinterAddress).toBe('rNewMinterAddress');
          });

          it('should allow an empty minter address', () => {
               component.nftMinterAddress = '';

               expect(nftCreateStoreService.nfTokenMinterAddress()).toBe('');
          });
     });

     describe('onFocus()', () => {
          it('should format a decimal number to six decimal places', () => {
               const input = { value: '2.5' } as HTMLInputElement;

               component.onFocus({ target: input } as unknown as FocusEvent);

               expect(input.value).toBe('2.500000');
          });

          it('should format an integer to six decimal places', () => {
               const input = { value: '10' } as HTMLInputElement;

               component.onFocus({ target: input } as unknown as FocusEvent);

               expect(input.value).toBe('10.000000');
          });

          it('should preserve an empty input', () => {
               const input = { value: '' } as HTMLInputElement;

               component.onFocus({ target: input } as unknown as FocusEvent);

               expect(input.value).toBe('');
          });

          it('should preserve non-numeric input', () => {
               const input = { value: 'abc' } as HTMLInputElement;

               component.onFocus({ target: input } as unknown as FocusEvent);

               expect(input.value).toBe('abc');
          });

          it('should format negative numbers without changing their sign', () => {
               const input = { value: '-5.5' } as HTMLInputElement;

               component.onFocus({ target: input } as unknown as FocusEvent);

               expect(input.value).toBe('-5.500000');
          });

          it('should preserve input that cannot be parsed as a number', () => {
               const input = { value: 'not-a-number' } as HTMLInputElement;

               component.onFocus({ target: input } as unknown as FocusEvent);

               expect(input.value).toBe('not-a-number');
          });
     });

     describe('Destination validation', () => {
          it('should update destination validity to true', () => {
               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeTrue();
          });

          it('should update destination validity to false', () => {
               component.onDestinationValidationChange(false);

               expect(component.isDestinationValid()).toBeFalse();
          });

          it('should update the NFT validator service when destination is valid', () => {
               component.onDestinationValidationChange(true);

               expect(nftValidatorService.setDestinationValidation).toHaveBeenCalledWith(true);
          });

          it('should update the NFT validator service when destination is invalid', () => {
               component.onDestinationValidationChange(false);

               expect(nftValidatorService.setDestinationValidation).toHaveBeenCalledWith(false);
          });
     });

     describe('onDestinationChange()', () => {
          it('should save the selected destination address', () => {
               const item: SelectItem = {
                    id: 'rDestination',
                    display: 'Destination',
               };

               component.onDestinationChange(item);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('destination', 'rDestination');
          });

          it('should emit the selected destination address', () => {
               const emittedAddresses: string[] = [];

               component.selectedDestinationAddress.subscribe(address => {
                    emittedAddresses.push(address);
               });

               component.onDestinationChange({
                    id: 'rDestination',
                    display: 'Destination',
               });

               expect(emittedAddresses).toEqual(['rDestination']);
          });

          it('should clear the destination when null is selected', () => {
               component.onDestinationChange(null);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('destination', '');
               expect(component.destination).toBe('');
          });

          it('should emit an empty address when null is selected', () => {
               const emittedAddresses: string[] = [];

               component.selectedDestinationAddress.subscribe(address => {
                    emittedAddresses.push(address);
               });

               component.onDestinationChange(null);

               expect(emittedAddresses).toEqual(['']);
          });

          it('should handle an item with an empty ID', () => {
               component.onDestinationChange({
                    id: '',
                    display: 'Empty destination',
               });

               expect(component.destination).toBe('');
          });
     });

     describe('onSearchQueryChange()', () => {
          it('should emit the search query', () => {
               const emittedQueries: string[] = [];

               component.searchQueryChange.subscribe(query => {
                    emittedQueries.push(query);
               });

               component.onSearchQueryChange('rSearchAddress');

               expect(emittedQueries).toEqual(['rSearchAddress']);
          });

          it('should update the destination in the store', () => {
               component.onSearchQueryChange('rSearchAddress');

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('destination', 'rSearchAddress');
          });

          it('should allow an empty search query', () => {
               component.onSearchQueryChange('');

               expect(component.destination).toBe('');
          });
     });

     describe('setNftExpirationDate()', () => {
          it('should update the expiration field in the store', () => {
               const expiration = '2027-12-31T00:00:00';

               component.setNftExpirationDate(expiration);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('expiration', expiration);
          });

          it('should allow an empty expiration value', () => {
               component.setNftExpirationDate('');

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('expiration', '');
          });
     });

     describe('Preset values', () => {
          it('should expose taxon presets', () => {
               expect(component.taxonPresets).toBeDefined();
               expect(component.taxonPresets.length).toBeGreaterThan(0);
          });

          it('should expose transfer fee presets', () => {
               expect(component.transferFeePresets).toBeDefined();
               expect(component.transferFeePresets.length).toBeGreaterThan(0);
          });

          it('should set the taxon preset as a string', () => {
               component.setPresetTaxon(100);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('taxon', '100');
               expect(component.taxon).toBe('100');
          });

          it('should set a zero taxon preset', () => {
               component.setPresetTaxon(0);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('taxon', '0');
               expect(component.taxon).toBe('0');
          });

          it('should set the transfer fee preset', () => {
               component.setPresetTransferFee(5000);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('transferFee', 5000);
               expect(component.transferFee).toBe(5000);
          });

          it('should set a zero transfer fee preset', () => {
               component.setPresetTransferFee(0);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('transferFee', 0);
               expect(component.transferFee).toBe(0);
          });
     });

     describe('Helper toggles', () => {
          it('should toggle the taxon helper on and off', () => {
               expect(component.showTaxonHelper()).toBeFalse();

               component.toggleTaxonHelper();
               expect(component.showTaxonHelper()).toBeTrue();

               component.toggleTaxonHelper();
               expect(component.showTaxonHelper()).toBeFalse();
          });

          it('should toggle the transfer fee helper on and off', () => {
               expect(component.showTransferFeeHelper()).toBeFalse();

               component.toggleTransferFeeHelper();
               expect(component.showTransferFeeHelper()).toBeTrue();

               component.toggleTransferFeeHelper();
               expect(component.showTransferFeeHelper()).toBeFalse();
          });

          it('should toggle the URI helper on and off', () => {
               expect(component.showUriHelper()).toBeFalse();

               component.toggleUriHelper();
               expect(component.showUriHelper()).toBeTrue();

               component.toggleUriHelper();
               expect(component.showUriHelper()).toBeFalse();
          });

          it('should toggle the minter helper on and off', () => {
               expect(component.showMinterHelper()).toBeFalse();

               component.toggleMinterHelper();
               expect(component.showMinterHelper()).toBeTrue();

               component.toggleMinterHelper();
               expect(component.showMinterHelper()).toBeFalse();
          });

          it('should toggle the destination helper on and off', () => {
               expect(component.showDestinationHelper()).toBeFalse();

               component.toggleDestinationHelper();
               expect(component.showDestinationHelper()).toBeTrue();

               component.toggleDestinationHelper();
               expect(component.showDestinationHelper()).toBeFalse();
          });

          it('should toggle the optional fields helper on and off', () => {
               expect(component.showOptionalFieldsHelper()).toBeFalse();

               component.toggleOptionalFieldsHelper();
               expect(component.showOptionalFieldsHelper()).toBeTrue();

               component.toggleOptionalFieldsHelper();
               expect(component.showOptionalFieldsHelper()).toBeFalse();
          });
     });

     describe('Focus state', () => {
          it('should initialize isFocused to false', () => {
               expect(component.isFocused()).toBeFalse();
          });

          it('should allow isFocused to be updated', () => {
               component.isFocused.set(true);

               expect(component.isFocused()).toBeTrue();

               component.isFocused.set(false);

               expect(component.isFocused()).toBeFalse();
          });
     });

     describe('Helper data', () => {
          it('should expose taxon helper items', () => {
               expect(component.taxonHelperItems).toBeDefined();
          });

          it('should expose transfer fee helper items', () => {
               expect(component.transferFeeHelperItems).toBeDefined();
          });

          it('should expose URI helper items', () => {
               expect(component.uriHelperItems).toBeDefined();
          });

          it('should expose minter helper items', () => {
               expect(component.minterHelperItems).toBeDefined();
          });

          it('should expose destination helper items', () => {
               expect(component.destinationHelperItems).toBeDefined();
          });

          it('should expose optional fields helper items', () => {
               expect(component.optionalFieldsHelperItems).toBeDefined();
          });
     });

     describe('Constructor effects', () => {
          it('should emit the initial NFT creation status', () => {
               const emittedValues: boolean[] = [];

               component.canCreateNftChange.subscribe(value => {
                    emittedValues.push(value);
               });

               canCreateNftSignal.set(false);
               fixture.detectChanges();

               expect(emittedValues).toContain(false);
          });

          it('should emit validation errors when they change', () => {
               const emittedErrors: string[][] = [];

               component.validationErrorsChange.subscribe(errors => {
                    emittedErrors.push(errors);
               });

               validationErrorsSignal.set(['Invalid taxon', 'Invalid URI']);
               fixture.detectChanges();

               expect(emittedErrors[emittedErrors.length - 1]).toEqual(['Invalid taxon', 'Invalid URI']);
          });

          it('should emit an empty validation error list when there are no errors', () => {
               const emittedErrors: string[][] = [];

               component.validationErrorsChange.subscribe(errors => {
                    emittedErrors.push(errors);
               });

               validationErrorsSignal.set([]);
               fixture.detectChanges();

               expect(emittedErrors[emittedErrors.length - 1]).toEqual([]);
          });
     });

     describe('Service injections', () => {
          it('should inject TransactionUiService', () => {
               expect(component.txUiService).toBe(txUiService);
          });

          it('should inject CurrencyStoreService', () => {
               expect(component.currencyStoreService).toBe(currencyStoreService);
          });

          it('should inject NftOffersTransactionViewModelService', () => {
               expect(component.nftOffersTransactionViewModelService).toBe(nftOffersTransactionViewModelService);
          });

          it('should inject UtilsService', () => {
               expect(component.utilsService).toBe(utilsService);
          });

          it('should inject TrustlineCurrencyService', () => {
               expect(component.trustlineCurrencyService).toBe(trustlineCurrencyService);
               expect(component.trustlineCurrency).toBe(trustlineCurrencyService);
          });

          it('should inject TrustlineUtilService', () => {
               expect(component.trustlineUtilService).toBe(trustlineUtilService);
          });

          it('should inject XrplDateService', () => {
               expect(component.xrplDateService).toBe(xrplDateService);
          });

          it('should inject WalletManagerService', () => {
               expect(component.walletManagerService).toBe(walletManagerService);
          });

          it('should inject NftUtilService', () => {
               expect(component.nftUtilService).toBe(nftUtilService);
          });

          it('should inject NftTransactionViewModelService', () => {
               expect(component.nftCreateTransactionViewModelService).toBe(nftCreateTransactionViewModelService);
          });

          it('should inject CreateNftStoreService', () => {
               expect(component.nftCreateStoreService).toBe(nftCreateStoreService);
          });

          it('should inject NftTransactionOrchestrator', () => {
               expect(component.nftTransactionOrchestrator).toBe(nftTransactionOrchestrator);
          });

          it('should inject AmountValidatorService', () => {
               expect(component.amountValidatorService).toBe(amountValidatorService);
          });

          it('should inject NftCreateValidatorService', () => {
               expect(component.nftCreateValidator).toBe(nftCreateValidator);
          });

          it('should inject NftValidatorService', () => {
               expect(component.nftValidatorService).toBe(nftValidatorService);
          });

          it('should inject UriValidatorService', () => {
               expect(component.uriValidatorService).toBe(uriValidatorService);
          });

          it('should initialize the dark mode signal', () => {
               expect(component.isDark()).toBeFalse();
          });
     });
});
