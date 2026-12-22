import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TrustlineIssuersComponent } from './trustline-issuers.component';

import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineViewModelService } from '../../../../services/trustlines/trustline-view-model/trustline-view-model.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';

import { SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { ValidationErrorsComponent } from '../../../shared/validation-errors/validation-errors.component';
import { FocusBorderDirective } from '../../../../services/shared/focus-border/focus-border.directive';

import { NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { provideIcons } from '@ng-icons/core';

describe('TrustlineIssuersComponent', () => {
     let component: TrustlineIssuersComponent;
     let fixture: ComponentFixture<TrustlineIssuersComponent>;

     let trustlineCurrencyServiceSpy: any;
     let trustlineViewModelServiceSpy: any;
     let trustlineUtilServiceSpy: any;
     let currencyStoreServiceSpy: any;

     const validAddress = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
     const validHexCurrency = 'A'.repeat(40);

     const mockCurrencyItems = [
          { id: 'USD', display: 'USD', secondary: 'USD', isCurrentCode: false },
          { id: 'EUR', display: 'EUR', secondary: 'EUR', isCurrentCode: false },
          { id: 'XRP', display: 'XRP', secondary: 'XRP', isCurrentCode: false },
     ];

     const mockIssuerItems = [
          { id: 'rIssuer1', display: 'rIssuer1', secondary: 'rIssuer1', isCurrentCode: false },
          { id: 'rIssuer2', display: 'rIssuer2', secondary: 'rIssuer2', isCurrentCode: false },
     ];

     const mockSelectedCurrency = {
          id: 'USD',
          display: 'USD',
          secondary: 'USD',
          isCurrentCode: false,
     };

     const mockSelectedIssuer = {
          id: 'rIssuer1',
          display: 'rIssuer1',
          secondary: 'rIssuer1',
          isCurrentCode: false,
     };

     beforeEach(async () => {
          const newCurrency = signal('');
          const newIssuer = signal('');

          trustlineCurrencyServiceSpy = {};

          trustlineViewModelServiceSpy = {
               currencyItems: signal(mockCurrencyItems),
               issuerItems: signal(mockIssuerItems),
               selectedCurrencyItem: signal(mockSelectedCurrency),
               selectedIssuerItem: signal(mockSelectedIssuer),
               addCurrencyIssuerButtonLabel: signal('Add Currency/Issuer'),
               removeSelectedIssuerButtonLabel: signal('Remove Selected'),
          };

          trustlineUtilServiceSpy = {
               addNewCurrencyIssuer: jasmine.createSpy('addNewCurrencyIssuer'),
               removeCurrentCurrencyIssuer: jasmine.createSpy('removeCurrentCurrencyIssuer'),
               isAddValid: jasmine.createSpy('isAddValid').and.returnValue(true),
               isRemoveValid: jasmine.createSpy('isRemoveValid').and.returnValue(true),
          };

          currencyStoreServiceSpy = {
               newCurrency,
               newIssuer,

               setField: jasmine.createSpy('setField').and.callFake((field: string, value: string) => {
                    if (field === 'newCurrency') {
                         newCurrency.set(value);
                    }

                    if (field === 'newIssuer') {
                         newIssuer.set(value);
                    }
               }),
          };

          await TestBed.configureTestingModule({
               imports: [TrustlineIssuersComponent],
               providers: [
                    provideNoopAnimations(),
                    provideIcons({}),
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    {
                         provide: TrustlineCurrencyService,
                         useValue: trustlineCurrencyServiceSpy,
                    },
                    {
                         provide: TrustlineViewModelService,
                         useValue: trustlineViewModelServiceSpy,
                    },
                    {
                         provide: TrustlineUtilService,
                         useValue: trustlineUtilServiceSpy,
                    },
                    {
                         provide: CurrencyStoreService,
                         useValue: currencyStoreServiceSpy,
                    },
               ],
               schemas: [NO_ERRORS_SCHEMA],
          })
               .overrideComponent(TrustlineIssuersComponent, {
                    remove: {
                         imports: [SelectSearchDropdownComponent, FieldHelperComponent, ValidationErrorsComponent, FocusBorderDirective],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(TrustlineIssuersComponent);
          component = fixture.componentInstance;

          component.isIdle = true;

          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ---------------------------------------------------------
     // Inputs
     // ---------------------------------------------------------

     describe('Inputs', () => {
          it('should default isIdle to false before setting it', () => {
               const newFixture = TestBed.createComponent(TrustlineIssuersComponent);
               const newComponent = newFixture.componentInstance;

               expect(newComponent.isIdle).toBeFalse();

               newFixture.destroy();
          });

          it('should accept isIdle as true', () => {
               component.isIdle = true;

               expect(component.isIdle).toBeTrue();
          });

          it('should accept isIdle as false', () => {
               component.isIdle = false;

               expect(component.isIdle).toBeFalse();
          });
     });

     // ---------------------------------------------------------
     // Outputs
     // ---------------------------------------------------------

     describe('Outputs', () => {
          it('should emit currencySelected with a selected item', () => {
               spyOn(component.currencySelected, 'emit');

               const item = {
                    id: 'BTC',
                    display: 'BTC',
                    secondary: 'BTC',
               };

               component.currencySelected.emit(item);

               expect(component.currencySelected.emit).toHaveBeenCalledWith(item);
          });

          it('should emit null for currencySelected', () => {
               spyOn(component.currencySelected, 'emit');

               component.currencySelected.emit(null);

               expect(component.currencySelected.emit).toHaveBeenCalledWith(null);
          });

          it('should emit issuerSelected with a selected item', () => {
               spyOn(component.issuerSelected, 'emit');

               const item = {
                    id: 'rIssuer3',
                    display: 'rIssuer3',
                    secondary: 'rIssuer3',
               };

               component.issuerSelected.emit(item);

               expect(component.issuerSelected.emit).toHaveBeenCalledWith(item);
          });

          it('should emit null for issuerSelected', () => {
               spyOn(component.issuerSelected, 'emit');

               component.issuerSelected.emit(null);

               expect(component.issuerSelected.emit).toHaveBeenCalledWith(null);
          });
     });

     // ---------------------------------------------------------
     // Service Injection
     // ---------------------------------------------------------

     describe('Service Injection', () => {
          it('should inject TrustlineCurrencyService', () => {
               expect(component.trustlineCurrencyService).toBe(trustlineCurrencyServiceSpy as any);
          });

          it('should inject TrustlineViewModelService', () => {
               expect(component.trustlineViewModelService).toBe(trustlineViewModelServiceSpy as any);
          });

          it('should inject TrustlineUtilService', () => {
               expect(component.trustlineUtilService).toBe(trustlineUtilServiceSpy as any);
          });

          it('should inject CurrencyStoreService', () => {
               expect(component.currencyStoreService).toBe(currencyStoreServiceSpy as any);
          });
     });

     // ---------------------------------------------------------
     // Currency Store
     // ---------------------------------------------------------

     describe('Currency Store', () => {
          it('should initially have an empty new currency', () => {
               expect(currencyStoreServiceSpy.newCurrency()).toBe('');
          });

          it('should initially have an empty new issuer', () => {
               expect(currencyStoreServiceSpy.newIssuer()).toBe('');
          });

          it('should update newCurrency through setField', () => {
               currencyStoreServiceSpy.setField('newCurrency', 'USDC');

               expect(currencyStoreServiceSpy.newCurrency()).toBe('USDC');
               expect(currencyStoreServiceSpy.setField).toHaveBeenCalledWith('newCurrency', 'USDC');
          });

          it('should update newIssuer through setField', () => {
               currencyStoreServiceSpy.setField('newIssuer', validAddress);

               expect(currencyStoreServiceSpy.newIssuer()).toBe(validAddress);
               expect(currencyStoreServiceSpy.setField).toHaveBeenCalledWith('newIssuer', validAddress);
          });
     });

     // ---------------------------------------------------------
     // Currency Code Change
     // ---------------------------------------------------------

     describe('onNewCurrencyChange', () => {
          it('should mark the currency code as touched', () => {
               component.onNewCurrencyChange('USD');

               expect(component.isCurrencyCodeTouched()).toBeTrue();
          });

          it('should update the currency store', () => {
               component.onNewCurrencyChange('USDC');

               expect(currencyStoreServiceSpy.newCurrency()).toBe('USDC');
          });

          it('should accept a three-character currency code', () => {
               component.onNewCurrencyChange('USD');

               expect(component.hasValidCurrencyCode()).toBeTrue();
               expect(component.currencyCodeErrorMessage()).toBe('');
          });

          it('should accept a currency code between 4 and 20 characters', () => {
               component.onNewCurrencyChange('USDC');

               expect(component.hasValidCurrencyCode()).toBeTrue();
               expect(component.currencyCodeErrorMessage()).toBe('');
          });

          it('should accept a 40-character hexadecimal currency code', () => {
               component.onNewCurrencyChange(validHexCurrency);

               expect(component.hasValidCurrencyCode()).toBeTrue();
               expect(component.currencyCodeErrorMessage()).toBe('');
          });

          it('should reject XRP as a currency code', () => {
               component.onNewCurrencyChange('XRP');

               expect(component.hasValidCurrencyCode()).toBeFalse();
               expect(component.currencyCodeErrorMessage()).toBe('XRP is reserved and cannot be added as an issued currency.');
          });

          it('should reject lowercase xrp as a currency code', () => {
               component.onNewCurrencyChange('xrp');

               expect(component.hasValidCurrencyCode()).toBeFalse();
               expect(component.currencyCodeErrorMessage()).toBe('XRP is reserved and cannot be added as an issued currency.');
          });

          it('should reject a currency code shorter than three characters', () => {
               component.onNewCurrencyChange('US');

               expect(component.hasValidCurrencyCode()).toBeFalse();
               expect(component.currencyCodeErrorMessage()).toBe('Currency Code must be at least 3 characters.');
          });

          it('should reject a currency code longer than 20 characters', () => {
               component.onNewCurrencyChange('ABCDEFGHIJKLMNOPQRSTU');

               expect(component.hasValidCurrencyCode()).toBeFalse();
               expect(component.currencyCodeErrorMessage()).toBe('Currency Code must be 3–20 characters or a 40-character hexadecimal code.');
          });

          it('should reject special characters in a currency code', () => {
               component.onNewCurrencyChange('US$');

               expect(component.hasValidCurrencyCode()).toBeFalse();
               expect(component.currencyCodeErrorMessage()).toBe('Currency Code must contain only letters and numbers, or be a 40-character hexadecimal code.');
          });

          it('should accept numeric characters in a currency code', () => {
               component.onNewCurrencyChange('USD123');

               expect(component.hasValidCurrencyCode()).toBeTrue();
          });

          it('should accept mixed letters and numbers', () => {
               component.onNewCurrencyChange('US1D');

               expect(component.hasValidCurrencyCode()).toBeTrue();
          });

          it('should trim whitespace when validating the currency code', () => {
               component.onNewCurrencyChange('  USD  ');

               expect(component.hasValidCurrencyCode()).toBeTrue();
          });

          it('should clear the error message for an empty currency code', () => {
               component.onNewCurrencyChange('INVALID!');
               expect(component.currencyCodeErrorMessage()).not.toBe('');

               component.onNewCurrencyChange('');

               expect(component.currencyCodeErrorMessage()).toBe('');
          });

          it('should clear the error message for a whitespace-only currency code', () => {
               component.onNewCurrencyChange('   ');

               expect(component.currencyCodeErrorMessage()).toBe('');
          });
     });

     // ---------------------------------------------------------
     // Clear New Currency
     // ---------------------------------------------------------

     describe('clearNewCurrency', () => {
          it('should clear the currency store field', () => {
               component.onNewCurrencyChange('USDC');

               component.clearNewCurrency();

               expect(currencyStoreServiceSpy.newCurrency()).toBe('');
          });

          it('should reset the touched state', () => {
               component.onNewCurrencyChange('USDC');

               expect(component.isCurrencyCodeTouched()).toBeTrue();

               component.clearNewCurrency();

               expect(component.isCurrencyCodeTouched()).toBeFalse();
          });

          it('should clear the currency code error message', () => {
               component.onNewCurrencyChange('INVALID!');

               expect(component.currencyCodeErrorMessage()).not.toBe('');

               component.clearNewCurrency();

               expect(component.currencyCodeErrorMessage()).toBe('');
          });

          it('should call setField with an empty newCurrency value', () => {
               component.clearNewCurrency();

               expect(currencyStoreServiceSpy.setField).toHaveBeenCalledWith('newCurrency', '');
          });
     });

     // ---------------------------------------------------------
     // Currency Code Validation
     // ---------------------------------------------------------

     describe('hasValidCurrencyCode', () => {
          it('should return false for an empty currency code', () => {
               expect(component.hasValidCurrencyCode()).toBeFalse();
          });

          it('should return true for a valid three-character code', () => {
               currencyStoreServiceSpy.setField('newCurrency', 'USD');

               expect(component.hasValidCurrencyCode()).toBeTrue();
          });

          it('should return true for a valid 20-character code', () => {
               currencyStoreServiceSpy.setField('newCurrency', 'ABCDEFGHIJKLMNOPQRST');

               expect(component.hasValidCurrencyCode()).toBeTrue();
          });

          it('should return true for a 40-character hexadecimal code', () => {
               currencyStoreServiceSpy.setField('newCurrency', validHexCurrency);

               expect(component.hasValidCurrencyCode()).toBeTrue();
          });

          it('should return false for XRP', () => {
               currencyStoreServiceSpy.setField('newCurrency', 'XRP');

               expect(component.hasValidCurrencyCode()).toBeFalse();
          });

          it('should return false for an invalid code', () => {
               currencyStoreServiceSpy.setField('newCurrency', 'US$');

               expect(component.hasValidCurrencyCode()).toBeFalse();
          });

          it('should return false for a two-character code', () => {
               currencyStoreServiceSpy.setField('newCurrency', 'US');

               expect(component.hasValidCurrencyCode()).toBeFalse();
          });

          it('should return false for a code longer than 20 characters', () => {
               currencyStoreServiceSpy.setField('newCurrency', 'ABCDEFGHIJKLMNOPQRSTU');

               expect(component.hasValidCurrencyCode()).toBeFalse();
          });
     });

     describe('hasInvalidCurrencyCode', () => {
          it('should return false when the currency code is empty', () => {
               expect(component.hasInvalidCurrencyCode()).toBeFalse();
          });

          it('should return false for a valid currency code', () => {
               currencyStoreServiceSpy.setField('newCurrency', 'USD');

               expect(component.hasInvalidCurrencyCode()).toBeFalse();
          });

          it('should return true for an invalid currency code', () => {
               currencyStoreServiceSpy.setField('newCurrency', 'US$');

               expect(component.hasInvalidCurrencyCode()).toBeTrue();
          });

          it('should return true for XRP', () => {
               currencyStoreServiceSpy.setField('newCurrency', 'XRP');

               expect(component.hasInvalidCurrencyCode()).toBeTrue();
          });
     });

     // ---------------------------------------------------------
     // Issuer Address Validation
     // ---------------------------------------------------------

     describe('hasValidAddress', () => {
          it('should return false when the issuer address is empty', () => {
               expect(component.hasValidAddress()).toBeFalse();
          });

          it('should return true for a valid XRPL address', () => {
               currencyStoreServiceSpy.setField('newIssuer', validAddress);

               expect(component.hasValidAddress()).toBeTrue();
          });

          it('should return false for an invalid XRPL address', () => {
               currencyStoreServiceSpy.setField('newIssuer', 'invalid-address');

               expect(component.hasValidAddress()).toBeFalse();
          });

          it('should trim whitespace before validating the issuer address', () => {
               currencyStoreServiceSpy.setField('newIssuer', `  ${validAddress}  `);

               expect(component.hasValidAddress()).toBeTrue();
          });
     });

     describe('isInvalidAddress', () => {
          it('should return false when the issuer address is empty', () => {
               expect(component.isInvalidAddress()).toBeFalse();
          });

          it('should return false for a valid XRPL address', () => {
               currencyStoreServiceSpy.setField('newIssuer', validAddress);

               expect(component.isInvalidAddress()).toBeFalse();
          });

          it('should return true for an invalid XRPL address', () => {
               currencyStoreServiceSpy.setField('newIssuer', 'invalid-address');

               expect(component.isInvalidAddress()).toBeTrue();
          });
     });

     // ---------------------------------------------------------
     // Add Validation Errors
     // ---------------------------------------------------------

     describe('addValidationErrorMessages', () => {
          it('should return no errors when the fields are empty', () => {
               expect(component.addValidationErrorMessages()).toEqual([]);
          });

          it('should return no errors for a valid currency code and issuer', () => {
               component.onNewCurrencyChange('USD');
               currencyStoreServiceSpy.setField('newIssuer', validAddress);

               expect(component.addValidationErrorMessages()).toEqual([]);
          });

          it('should return a currency code error when the touched code is invalid', () => {
               component.onNewCurrencyChange('US$');

               expect(component.addValidationErrorMessages()).toEqual(['Currency Code must contain only letters and numbers, or be a 40-character hexadecimal code.']);
          });

          it('should use the fallback currency error message when no message exists', () => {
               currencyStoreServiceSpy.setField('newCurrency', 'US$');
               component.isCurrencyCodeTouched.set(true);
               component.currencyCodeErrorMessage.set('');

               expect(component.addValidationErrorMessages()).toEqual(['Invalid Currency Code.']);
          });

          it('should return an issuer address error for an invalid address', () => {
               currencyStoreServiceSpy.setField('newIssuer', 'invalid-address');

               expect(component.addValidationErrorMessages()).toEqual(['Please enter a valid XRP address.']);
          });

          it('should return both errors when both fields are invalid', () => {
               component.onNewCurrencyChange('US$');
               currencyStoreServiceSpy.setField('newIssuer', 'invalid-address');

               expect(component.addValidationErrorMessages()).toEqual(['Currency Code must contain only letters and numbers, or be a 40-character hexadecimal code.', 'Please enter a valid XRP address.']);
          });

          it('should not report a currency error until the field has been touched', () => {
               currencyStoreServiceSpy.setField('newCurrency', 'US$');

               expect(component.isCurrencyCodeTouched()).toBeFalse();
               expect(component.addValidationErrorMessages()).toEqual([]);
          });
     });

     // ---------------------------------------------------------
     // Remove Currency Search
     // ---------------------------------------------------------

     describe('handleRemoveCurrencySearchQueryChange', () => {
          it('should store the trimmed search query', () => {
               component.handleRemoveCurrencySearchQueryChange('  USD  ');

               expect(component.removeCurrencySearchQuery()).toBe('USD');
          });

          it('should mark the currency search as interacted with', () => {
               component.handleRemoveCurrencySearchQueryChange('USD');

               expect(component.removeCurrencyInteracted()).toBeTrue();
          });

          it('should not mark the currency search as interacted with when empty', () => {
               component.handleRemoveCurrencySearchQueryChange('');

               expect(component.removeCurrencyInteracted()).toBeFalse();
          });

          it('should handle whitespace-only search queries', () => {
               component.handleRemoveCurrencySearchQueryChange('   ');

               expect(component.removeCurrencySearchQuery()).toBe('');
               expect(component.removeCurrencyInteracted()).toBeFalse();
          });

          it('should handle a null search query', () => {
               component.handleRemoveCurrencySearchQueryChange(null as any);

               expect(component.removeCurrencySearchQuery()).toBe('');
               expect(component.removeCurrencyInteracted()).toBeFalse();
          });
     });

     // ---------------------------------------------------------
     // Remove Issuer Search
     // ---------------------------------------------------------

     describe('handleRemoveIssuerSearchQueryChange', () => {
          it('should store the trimmed search query', () => {
               component.handleRemoveIssuerSearchQueryChange(`  ${validAddress}  `);

               expect(component.removeIssuerSearchQuery()).toBe(validAddress);
          });

          it('should mark the issuer search as interacted with', () => {
               component.handleRemoveIssuerSearchQueryChange(validAddress);

               expect(component.removeIssuerInteracted()).toBeTrue();
          });

          it('should not mark the issuer search as interacted with when empty', () => {
               component.handleRemoveIssuerSearchQueryChange('');

               expect(component.removeIssuerInteracted()).toBeFalse();
          });

          it('should handle whitespace-only search queries', () => {
               component.handleRemoveIssuerSearchQueryChange('   ');

               expect(component.removeIssuerSearchQuery()).toBe('');
               expect(component.removeIssuerInteracted()).toBeFalse();
          });

          it('should handle a null search query', () => {
               component.handleRemoveIssuerSearchQueryChange(null as any);

               expect(component.removeIssuerSearchQuery()).toBe('');
               expect(component.removeIssuerInteracted()).toBeFalse();
          });
     });

     // ---------------------------------------------------------
     // Remove Validation Callbacks
     // ---------------------------------------------------------

     describe('onRemoveCurrencyValidationChange', () => {
          it('should set currency validity to true', () => {
               component.onRemoveCurrencyValidationChange(true);

               expect(component.isRemoveCurrencyValid()).toBeTrue();
          });

          it('should set currency validity to false', () => {
               component.onRemoveCurrencyValidationChange(false);

               expect(component.isRemoveCurrencyValid()).toBeFalse();
          });
     });

     describe('onRemoveIssuerValidationChange', () => {
          it('should set issuer validity to true', () => {
               component.onRemoveIssuerValidationChange(true);

               expect(component.isRemoveIssuerValid()).toBeTrue();
          });

          it('should set issuer validity to false', () => {
               component.onRemoveIssuerValidationChange(false);

               expect(component.isRemoveIssuerValid()).toBeFalse();
          });
     });

     // ---------------------------------------------------------
     // Remove Currency Selection
     // ---------------------------------------------------------

     describe('handleRemoveCurrencyChange', () => {
          it('should emit the selected currency', () => {
               spyOn(component.currencySelected, 'emit');

               component.handleRemoveCurrencyChange(mockSelectedCurrency);

               expect(component.currencySelected.emit).toHaveBeenCalledWith(mockSelectedCurrency);
          });

          it('should clear the search query when selection is null', () => {
               component.handleRemoveCurrencySearchQueryChange('USD');

               component.handleRemoveCurrencyChange(null);

               expect(component.removeCurrencySearchQuery()).toBe('');
          });

          it('should reset the interacted state when selection is null', () => {
               component.handleRemoveCurrencySearchQueryChange('USD');

               component.handleRemoveCurrencyChange(null);

               expect(component.removeCurrencyInteracted()).toBeFalse();
          });

          it('should preserve the search query when a currency is selected', () => {
               component.handleRemoveCurrencySearchQueryChange('USD');

               component.handleRemoveCurrencyChange(mockSelectedCurrency);

               expect(component.removeCurrencySearchQuery()).toBe('USD');
               expect(component.removeCurrencyInteracted()).toBeTrue();
          });
     });

     // ---------------------------------------------------------
     // Remove Issuer Selection
     // ---------------------------------------------------------

     describe('handleRemoveIssuerChange', () => {
          it('should emit the selected issuer', () => {
               spyOn(component.issuerSelected, 'emit');

               component.handleRemoveIssuerChange(mockSelectedIssuer);

               expect(component.issuerSelected.emit).toHaveBeenCalledWith(mockSelectedIssuer);
          });

          it('should clear the search query when selection is null', () => {
               component.handleRemoveIssuerSearchQueryChange(validAddress);

               component.handleRemoveIssuerChange(null);

               expect(component.removeIssuerSearchQuery()).toBe('');
          });

          it('should reset the interacted state when selection is null', () => {
               component.handleRemoveIssuerSearchQueryChange(validAddress);

               component.handleRemoveIssuerChange(null);

               expect(component.removeIssuerInteracted()).toBeFalse();
          });

          it('should preserve the search query when an issuer is selected', () => {
               component.handleRemoveIssuerSearchQueryChange(validAddress);

               component.handleRemoveIssuerChange(mockSelectedIssuer);

               expect(component.removeIssuerSearchQuery()).toBe(validAddress);
               expect(component.removeIssuerInteracted()).toBeTrue();
          });
     });

     // ---------------------------------------------------------
     // Remove Validation Errors
     // ---------------------------------------------------------

     describe('removeValidationErrorMessages', () => {
          it('should return no errors initially', () => {
               expect(component.removeValidationErrorMessages()).toEqual([]);
          });

          it('should return a currency error when an interacted search has no match', () => {
               component.handleRemoveCurrencySearchQueryChange('UNKNOWN');
               component.onRemoveCurrencyValidationChange(false);

               expect(component.removeValidationErrorMessages()).toEqual(['No matching currency found.']);
          });

          it('should not return a currency error when the search has a match', () => {
               component.handleRemoveCurrencySearchQueryChange('USD');
               component.onRemoveCurrencyValidationChange(true);

               expect(component.removeValidationErrorMessages()).toEqual([]);
          });

          it('should not return a currency error before interaction', () => {
               component.removeCurrencySearchQuery.set('UNKNOWN');
               component.removeCurrencyInteracted.set(false);
               component.onRemoveCurrencyValidationChange(false);

               expect(component.removeValidationErrorMessages()).toEqual([]);
          });

          it('should not return a currency error when the search query is empty', () => {
               component.removeCurrencySearchQuery.set('');
               component.removeCurrencyInteracted.set(true);
               component.onRemoveCurrencyValidationChange(false);

               expect(component.removeValidationErrorMessages()).toEqual([]);
          });

          it('should return an issuer error when an interacted search has no match', () => {
               component.handleRemoveIssuerSearchQueryChange('invalid-address');
               component.onRemoveIssuerValidationChange(false);

               expect(component.removeValidationErrorMessages()).toEqual(['No matching issuer found.']);
          });

          it('should not return an issuer error when the search has a match', () => {
               component.handleRemoveIssuerSearchQueryChange(validAddress);
               component.onRemoveIssuerValidationChange(true);

               expect(component.removeValidationErrorMessages()).toEqual([]);
          });

          it('should not return an issuer error before interaction', () => {
               component.removeIssuerSearchQuery.set('invalid-address');
               component.removeIssuerInteracted.set(false);
               component.onRemoveIssuerValidationChange(false);

               expect(component.removeValidationErrorMessages()).toEqual([]);
          });

          it('should not return an issuer error when the search query is empty', () => {
               component.removeIssuerSearchQuery.set('');
               component.removeIssuerInteracted.set(true);
               component.onRemoveIssuerValidationChange(false);

               expect(component.removeValidationErrorMessages()).toEqual([]);
          });

          it('should return both currency and issuer errors when both searches are invalid', () => {
               component.handleRemoveCurrencySearchQueryChange('UNKNOWN');
               component.onRemoveCurrencyValidationChange(false);

               component.handleRemoveIssuerSearchQueryChange('invalid-address');
               component.onRemoveIssuerValidationChange(false);

               expect(component.removeValidationErrorMessages()).toEqual(['No matching currency found.', 'No matching issuer found.']);
          });
     });

     // ---------------------------------------------------------
     // Combined Validation Errors
     // ---------------------------------------------------------

     describe('validationErrorMessages', () => {
          it('should return no errors when all fields are valid or empty', () => {
               expect(component.validationErrorMessages()).toEqual([]);
          });

          it('should include add validation errors', () => {
               component.onNewCurrencyChange('US$');

               expect(component.validationErrorMessages()).toContain('Currency Code must contain only letters and numbers, or be a 40-character hexadecimal code.');
          });

          it('should include remove validation errors', () => {
               component.handleRemoveCurrencySearchQueryChange('UNKNOWN');
               component.onRemoveCurrencyValidationChange(false);

               expect(component.validationErrorMessages()).toContain('No matching currency found.');
          });

          it('should include both add and remove validation errors', () => {
               component.onNewCurrencyChange('US$');
               currencyStoreServiceSpy.setField('newIssuer', 'invalid-address');

               component.handleRemoveCurrencySearchQueryChange('UNKNOWN');
               component.onRemoveCurrencyValidationChange(false);

               expect(component.validationErrorMessages()).toEqual(['Currency Code must contain only letters and numbers, or be a 40-character hexadecimal code.', 'Please enter a valid XRP address.', 'No matching currency found.']);
          });
     });

     // ---------------------------------------------------------
     // Helper Toggles
     // ---------------------------------------------------------

     describe('Helper Toggles', () => {
          it('should toggle the new currency code helper', () => {
               expect(component.showNewCurrencyCodeHelper()).toBeFalse();

               component.toggleNewCurrencyCodeHelper();

               expect(component.showNewCurrencyCodeHelper()).toBeTrue();

               component.toggleNewCurrencyCodeHelper();

               expect(component.showNewCurrencyCodeHelper()).toBeFalse();
          });

          it('should toggle the new issuer helper', () => {
               expect(component.showNewIssuerHelper()).toBeFalse();

               component.toggleNewIssuerHelper();

               expect(component.showNewIssuerHelper()).toBeTrue();

               component.toggleNewIssuerHelper();

               expect(component.showNewIssuerHelper()).toBeFalse();
          });

          it('should toggle the remove currency helper', () => {
               expect(component.showRemoveCurrencyHelper()).toBeFalse();

               component.toggleRemoveCurrencyHelper();

               expect(component.showRemoveCurrencyHelper()).toBeTrue();

               component.toggleRemoveCurrencyHelper();

               expect(component.showRemoveCurrencyHelper()).toBeFalse();
          });

          it('should toggle the remove issuer helper', () => {
               expect(component.showRemoveIssuerHelper()).toBeFalse();

               component.toggleRemoveIssuerHelper();

               expect(component.showRemoveIssuerHelper()).toBeTrue();

               component.toggleRemoveIssuerHelper();

               expect(component.showRemoveIssuerHelper()).toBeFalse();
          });
     });

     // ---------------------------------------------------------
     // View Model Items
     // ---------------------------------------------------------

     describe('View Model Items', () => {
          it('should expose currency items', () => {
               expect(component.trustlineViewModelService.currencyItems()).toEqual(mockCurrencyItems);
          });

          it('should expose issuer items', () => {
               expect(component.trustlineViewModelService.issuerItems()).toEqual(mockIssuerItems);
          });

          it('should expose the selected currency item', () => {
               expect(component.trustlineViewModelService.selectedCurrencyItem()).toEqual(mockSelectedCurrency);
          });

          it('should expose the selected issuer item', () => {
               expect(component.trustlineViewModelService.selectedIssuerItem()).toEqual(mockSelectedIssuer);
          });

          it('should expose the add button label', () => {
               expect(component.trustlineViewModelService.addCurrencyIssuerButtonLabel()).toBe('Add Currency/Issuer');
          });

          it('should expose the remove button label', () => {
               expect(component.trustlineViewModelService.removeSelectedIssuerButtonLabel()).toBe('Remove Selected');
          });
     });

     // ---------------------------------------------------------
     // Add and Remove Actions
     // ---------------------------------------------------------

     describe('Add Currency / Issuer Action', () => {
          it('should call addNewCurrencyIssuer', () => {
               component.trustlineUtilService.addNewCurrencyIssuer();

               expect(trustlineUtilServiceSpy.addNewCurrencyIssuer).toHaveBeenCalled();
          });

          it('should call addNewCurrencyIssuer when the add button is clicked', () => {
               fixture.detectChanges();

               const buttons = fixture.nativeElement.querySelectorAll('button.btn-primary');
               expect(buttons.length).toBe(1);

               buttons[0].click();

               expect(trustlineUtilServiceSpy.addNewCurrencyIssuer).toHaveBeenCalled();
          });

          it('should disable the add button when not idle', () => {
               component.isIdle = false;
               fixture.detectChanges();

               const button = fixture.nativeElement.querySelector('button.btn-primary');

               expect(button.disabled).toBeTrue();
          });

          it('should disable the add button when add validation fails', () => {
               trustlineUtilServiceSpy.isAddValid.and.returnValue(false);
               fixture.detectChanges();

               const button = fixture.nativeElement.querySelector('button.btn-primary');

               expect(button.disabled).toBeTrue();
          });

          it('should enable the add button when idle and valid', () => {
               component.isIdle = true;
               trustlineUtilServiceSpy.isAddValid.and.returnValue(true);
               fixture.detectChanges();

               const button = fixture.nativeElement.querySelector('button.btn-primary');

               expect(button.disabled).toBeFalse();
          });

          it('should display the add button label', () => {
               fixture.detectChanges();

               const button = fixture.nativeElement.querySelector('button.btn-primary');

               expect(button.textContent).toContain('Add Currency/Issuer');
          });
     });

     describe('Remove Currency / Issuer Action', () => {
          it('should call removeCurrentCurrencyIssuer', () => {
               component.trustlineUtilService.removeCurrentCurrencyIssuer();

               expect(trustlineUtilServiceSpy.removeCurrentCurrencyIssuer).toHaveBeenCalled();
          });

          it('should call removeCurrentCurrencyIssuer when the remove button is clicked', () => {
               fixture.detectChanges();

               const button = fixture.nativeElement.querySelector('button.btn-red');

               expect(button).toBeTruthy();

               button.click();

               expect(trustlineUtilServiceSpy.removeCurrentCurrencyIssuer).toHaveBeenCalled();
          });

          it('should disable the remove button when not idle', () => {
               component.isIdle = false;
               fixture.detectChanges();

               const button = fixture.nativeElement.querySelector('button.btn-red');

               expect(button.disabled).toBeTrue();
          });

          it('should disable the remove button when remove validation fails', () => {
               trustlineUtilServiceSpy.isRemoveValid.and.returnValue(false);
               fixture.detectChanges();

               const button = fixture.nativeElement.querySelector('button.btn-red');

               expect(button.disabled).toBeTrue();
          });

          it('should enable the remove button when idle and valid', () => {
               component.isIdle = true;
               trustlineUtilServiceSpy.isRemoveValid.and.returnValue(true);
               fixture.detectChanges();

               const button = fixture.nativeElement.querySelector('button.btn-red');

               expect(button.disabled).toBeFalse();
          });

          it('should display the remove button label', () => {
               fixture.detectChanges();

               const button = fixture.nativeElement.querySelector('button.btn-red');

               expect(button.textContent).toContain('Remove Selected');
          });
     });

     // ---------------------------------------------------------
     // Template
     // ---------------------------------------------------------

     describe('Template', () => {
          it('should display the Add New Currency / Issuer heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Add New Currency / Issuer');
          });

          it('should display the Remove Currency / Issuer heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Remove Currency / Issuer');
          });

          it('should display the Currency Code label', () => {
               expect(fixture.nativeElement.textContent).toContain('Currency Code');
          });

          it('should display the Issuer Address label', () => {
               expect(fixture.nativeElement.textContent).toContain('Issuer Address');
          });

          it('should display the Select Currency label', () => {
               expect(fixture.nativeElement.textContent).toContain('Select Currency');
          });

          it('should display the Select Issuer label', () => {
               expect(fixture.nativeElement.textContent).toContain('Select Issuer');
          });

          it('should display the currency code input placeholder', () => {
               const inputs = fixture.nativeElement.querySelectorAll('input');

               expect(inputs[0].placeholder).toBe('e.g. USDC, EUR, BTC');
          });

          it('should display the issuer address input placeholder', () => {
               const inputs = fixture.nativeElement.querySelectorAll('input');

               expect(inputs[1].placeholder).toBe('r...');
          });

          it('should display a currency validation error after entering an invalid code', () => {
               component.onNewCurrencyChange('US$');
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Currency Code must contain only letters and numbers');
          });

          it('should not display a currency validation error for a valid code', () => {
               component.onNewCurrencyChange('USD');
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).not.toContain('Invalid Currency Code.');
          });

          it('should display an issuer validation error for an invalid address', () => {
               currencyStoreServiceSpy.setField('newIssuer', 'invalid-address');
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Please enter a valid XRP address.');
          });

          it('should not display an issuer validation error for a valid address', () => {
               currencyStoreServiceSpy.setField('newIssuer', validAddress);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).not.toContain('Please enter a valid XRP address.');
          });

          it('should clear the currency code when the clear button is clicked', () => {
               component.onNewCurrencyChange('USDC');
               fixture.detectChanges();

               const clearButton = fixture.nativeElement.querySelector('button[aria-label="Clear currency code"]');

               clearButton.click();

               expect(currencyStoreServiceSpy.newCurrency()).toBe('');
               expect(component.isCurrencyCodeTouched()).toBeFalse();
          });

          it('should clear the issuer address when the clear button is clicked', () => {
               currencyStoreServiceSpy.setField('newIssuer', validAddress);
               fixture.detectChanges();

               const clearButton = fixture.nativeElement.querySelector('button[aria-label="Clear issuer address"]');

               clearButton.click();

               expect(currencyStoreServiceSpy.newIssuer()).toBe('');
          });
     });

     // ---------------------------------------------------------
     // Edge Cases
     // ---------------------------------------------------------

     describe('Edge Cases', () => {
          it('should handle empty currency items', () => {
               trustlineViewModelServiceSpy.currencyItems.set([]);
               fixture.detectChanges();

               expect(component.trustlineViewModelService.currencyItems()).toEqual([]);
          });

          it('should handle empty issuer items', () => {
               trustlineViewModelServiceSpy.issuerItems.set([]);
               fixture.detectChanges();

               expect(component.trustlineViewModelService.issuerItems()).toEqual([]);
          });

          it('should handle an undefined selected currency', () => {
               trustlineViewModelServiceSpy.selectedCurrencyItem.set(undefined);
               fixture.detectChanges();

               expect(component.trustlineViewModelService.selectedCurrencyItem()).toBeUndefined();
          });

          it('should handle an undefined selected issuer', () => {
               trustlineViewModelServiceSpy.selectedIssuerItem.set(undefined);
               fixture.detectChanges();

               expect(component.trustlineViewModelService.selectedIssuerItem()).toBeUndefined();
          });

          it('should handle repeated currency helper toggles', () => {
               component.toggleNewCurrencyCodeHelper();
               component.toggleNewCurrencyCodeHelper();
               component.toggleNewCurrencyCodeHelper();

               expect(component.showNewCurrencyCodeHelper()).toBeTrue();
          });

          it('should handle repeated issuer helper toggles', () => {
               component.toggleNewIssuerHelper();
               component.toggleNewIssuerHelper();
               component.toggleNewIssuerHelper();

               expect(component.showNewIssuerHelper()).toBeTrue();
          });
     });
});
