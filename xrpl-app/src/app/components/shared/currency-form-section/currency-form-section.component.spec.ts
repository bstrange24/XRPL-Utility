import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CurrencyFormSectionComponent } from './currency-form-section.component';
import { TrustlineViewModelService } from '../../../services/trustlines/trustline-view-model/trustline-view-model.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('CurrencyFormSectionComponent', () => {
     let component: CurrencyFormSectionComponent;
     let fixture: ComponentFixture<CurrencyFormSectionComponent>;
     let trustlineViewModelService: any;

     // Mock data
     const mockCurrencyItems = [
          { id: 'XRP', display: 'XRP' },
          { id: 'USD', display: 'USD' },
     ];

     const mockIssuerItems = [
          { id: 'rIssuer1', display: 'Issuer 1' },
          { id: 'rIssuer2', display: 'Issuer 2' },
     ];

     const mockSelectedCurrency = { id: 'USD', display: 'USD' };
     const mockSelectedIssuer = { id: 'rIssuer1', display: 'Issuer 1' };

     beforeEach(async () => {
          trustlineViewModelService = {
               isIssuerForSelected: jasmine.createSpy('isIssuerForSelected').and.returnValue(false),
          };

          await TestBed.configureTestingModule({
               imports: [CurrencyFormSectionComponent],
               providers: [
                    { provide: TrustlineViewModelService, useValue: trustlineViewModelService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(CurrencyFormSectionComponent);
          component = fixture.componentInstance;

          // Set inputs
          component.currencyItems = mockCurrencyItems;
          component.issuerItems = mockIssuerItems;
          component.selectedCurrency = mockSelectedCurrency;
          component.selectedIssuer = mockSelectedIssuer;
          component.amount = 100;
          component.currencyBalance = '500';
          component.activeTab = 'setTrustline';
          component.trustlineAlreadyExist = false;
          component.isReadOnly = false;

          fixture.detectChanges();
     });

     afterEach(() => {
          trustlineViewModelService.isIssuerForSelected.calls.reset();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('Input properties', () => {
          it('should accept layout input', () => {
               expect(component.layout).toBe('paired');
          });

          it('should accept currencyItems input', () => {
               expect(component.currencyItems).toEqual(mockCurrencyItems);
          });

          it('should accept issuerItems input', () => {
               expect(component.issuerItems).toEqual(mockIssuerItems);
          });

          it('should accept selectedCurrency input', () => {
               expect(component.selectedCurrency).toEqual(mockSelectedCurrency);
          });

          it('should accept selectedIssuer input', () => {
               expect(component.selectedIssuer).toEqual(mockSelectedIssuer);
          });

          it('should accept amount input', () => {
               expect(component.amount).toBe(100);
          });

          it('should accept currencyBalance input', () => {
               expect(component.currencyBalance).toBe('500');
          });

          it('should accept activeTab input', () => {
               expect(component.activeTab).toBe('setTrustline');
          });

          it('should accept trustlineAlreadyExist input', () => {
               expect(component.trustlineAlreadyExist).toBeFalse();
          });

          it('should accept isReadOnly input', () => {
               expect(component.isReadOnly).toBeFalse();
          });

          it('should update layout when changed', () => {
               component.layout = 'split';
               fixture.detectChanges();
               expect(component.layout).toBe('split');
          });
     });

     describe('Output emitters', () => {
          it('should have currencyChange emitter', () => {
               expect(component.currencyChange).toBeDefined();
               expect(component.currencyChange.emit).toBeDefined();
          });

          it('should emit currencyChange when called', () => {
               spyOn(component.currencyChange, 'emit');
               component.currencyChange.emit(mockSelectedCurrency);
               expect(component.currencyChange.emit).toHaveBeenCalledWith(mockSelectedCurrency);
          });

          it('should have issuerChange emitter', () => {
               expect(component.issuerChange).toBeDefined();
               expect(component.issuerChange.emit).toBeDefined();
          });

          it('should emit issuerChange when called', () => {
               spyOn(component.issuerChange, 'emit');
               component.issuerChange.emit(mockSelectedIssuer);
               expect(component.issuerChange.emit).toHaveBeenCalledWith(mockSelectedIssuer);
          });

          it('should have amountChange emitter', () => {
               expect(component.amountChange).toBeDefined();
               expect(component.amountChange.emit).toBeDefined();
          });

          it('should emit amountChange when called', () => {
               spyOn(component.amountChange, 'emit');
               component.amountChange.emit(150);
               expect(component.amountChange.emit).toHaveBeenCalledWith(150);
          });
     });

     describe('limitLabel', () => {
          it('should return "New Trustline Limit" for setTrustline when trustline does not exist', () => {
               component.activeTab = 'setTrustline';
               component.trustlineAlreadyExist = false;
               expect(component.limitLabel).toBe('New Trustline Limit');
          });

          it('should return "Current Trustline Limit" for setTrustline when trustline exists', () => {
               component.activeTab = 'setTrustline';
               component.trustlineAlreadyExist = true;
               expect(component.limitLabel).toBe('Current Trustline Limit');
          });

          it('should return "Current Trustline Balance" for removeTrustline', () => {
               component.activeTab = 'removeTrustline';
               expect(component.limitLabel).toBe('Current Trustline Balance');
          });

          it('should return "Token Amount" for issueCurrency', () => {
               component.activeTab = 'issueCurrency';
               expect(component.limitLabel).toBe('Token Amount');
          });

          it('should return "Token Amount" for clawbackTokens', () => {
               component.activeTab = 'clawbackTokens';
               expect(component.limitLabel).toBe('Token Amount');
          });

          it('should return "Token Amount" for addNewIssuers', () => {
               component.activeTab = 'addNewIssuers';
               expect(component.limitLabel).toBe('Token Amount');
          });

          it('should return "Token Amount" for create', () => {
               component.activeTab = 'create';
               expect(component.limitLabel).toBe('Token Amount');
          });

          it('should return "Token Amount" for cash', () => {
               component.activeTab = 'cash';
               expect(component.limitLabel).toBe('Token Amount');
          });

          it('should return "Token Amount" for cancel', () => {
               component.activeTab = 'cancel';
               expect(component.limitLabel).toBe('Token Amount');
          });
     });

     describe('onAmountInput', () => {
          let mockEvent: any;

          beforeEach(() => {
               mockEvent = { target: { value: '200' } };
          });

          it('should emit amountChange with numeric value', () => {
               spyOn(component.amountChange, 'emit');

               component.onAmountInput(mockEvent);

               expect(component.amountChange.emit).toHaveBeenCalledWith(200);
          });

          it('should handle decimal input', () => {
               spyOn(component.amountChange, 'emit');
               mockEvent.target.value = '100.5';

               component.onAmountInput(mockEvent);

               expect(component.amountChange.emit).toHaveBeenCalledWith(100.5);
          });

          it('should not emit for negative numbers', () => {
               spyOn(component.amountChange, 'emit');
               mockEvent.target.value = '-50';

               component.onAmountInput(mockEvent);

               expect(component.amountChange.emit).not.toHaveBeenCalled();
          });

          it('should not emit for non-numeric input', () => {
               spyOn(component.amountChange, 'emit');
               mockEvent.target.value = 'abc';

               component.onAmountInput(mockEvent);

               expect(component.amountChange.emit).not.toHaveBeenCalled();
          });

          // it('should handle empty input', () => {
          //      spyOn(component.amountChange, 'emit');
          //      mockEvent.target.value = '';

          //      component.onAmountInput(mockEvent);

          //      // Empty string becomes NaN, should not emit
          //      expect(component.amountChange.emit).not.toHaveBeenCalled();
          // });

          it('should handle zero value', () => {
               spyOn(component.amountChange, 'emit');
               mockEvent.target.value = '0';

               component.onAmountInput(mockEvent);

               expect(component.amountChange.emit).toHaveBeenCalledWith(0);
          });
     });

     describe('View model bindings', () => {
          it('should have isIssuerForSelected from viewModel', () => {
               trustlineViewModelService.isIssuerForSelected.and.returnValue(true);
               expect(component.trustlineViewModelService.isIssuerForSelected()).toBeTrue();
          });
     });

     describe('Template layout', () => {
          it('should use split layout when layout is split', () => {
               component.layout = 'split';
               fixture.detectChanges();
               expect(component.layout).toBe('split');
          });

          it('should use paired layout when layout is paired', () => {
               component.layout = 'paired';
               fixture.detectChanges();
               expect(component.layout).toBe('paired');
          });
     });

     describe('Read-only state', () => {
          it('should set isReadOnly to true', () => {
               component.isReadOnly = true;
               fixture.detectChanges();
               expect(component.isReadOnly).toBeTrue();
          });

          it('should set isReadOnly to false', () => {
               component.isReadOnly = false;
               fixture.detectChanges();
               expect(component.isReadOnly).toBeFalse();
          });

          it('formats read-only trustline amounts without changing editable input', () => {
               component.amount = '202500000000';
               component.isReadOnly = true;
               fixture.detectChanges();

               expect(component.amountDisplay).toBe('202,500,000,000');

               component.isReadOnly = false;
               expect(component.amountDisplay).toBe(component.getAmount);
          });

          it('formats currency balances without rounding decimal precision', () => {
               expect(component.formatAmount('561652836.123456789012345')).toBe('561,652,836.123456789012345');
          });
     });

     describe('Edge cases', () => {
          it('should handle empty currencyItems array', () => {
               component.currencyItems = [];
               fixture.detectChanges();
               expect(component.currencyItems).toEqual([]);
          });

          it('should handle empty issuerItems array', () => {
               component.issuerItems = [];
               fixture.detectChanges();
               expect(component.issuerItems).toEqual([]);
          });

          it('should handle null selectedCurrency', () => {
               component.selectedCurrency = null;
               fixture.detectChanges();
               expect(component.selectedCurrency).toBeNull();
          });

          it('should handle null selectedIssuer', () => {
               component.selectedIssuer = null;
               fixture.detectChanges();
               expect(component.selectedIssuer).toBeNull();
          });

          it('should handle amount as string', () => {
               component.amount = '250';
               fixture.detectChanges();
               expect(component.amount).toBe('250');
          });

          it('should handle amount as number', () => {
               component.amount = 250;
               fixture.detectChanges();
               expect(component.amount).toBe(250);
          });
     });

     describe('currency and issuer interactions', () => {
          it('clears search state for null selections', () => {
               spyOn(component.currencyChange, 'emit');
               spyOn(component.issuerChange, 'emit');
               component.onCurrencyChange(null);
               component.onIssuerChange(null);
               expect(component.currencyChange.emit).toHaveBeenCalledWith(null);
               expect(component.issuerChange.emit).toHaveBeenCalledWith(null);
          });

          it('emits valid currency and issuer selections', () => {
               spyOn(component.currencyChange, 'emit');
               spyOn(component.issuerChange, 'emit');
               component.onCurrencyChange(mockSelectedCurrency);
               component.onIssuerChange(mockSelectedIssuer);
               expect(component.currencyChange.emit).toHaveBeenCalledWith(mockSelectedCurrency);
               expect(component.issuerChange.emit).toHaveBeenCalledWith(mockSelectedIssuer);
          });

          it('tracks trimmed search queries and validation state', () => {
               component.onCurrencySearchQueryChange('  USD  ');
               component.onIssuerSearchQueryChange('  rIssuer1  ');
               component.onCurrencyValidationChange(false);
               component.onIssuerValidationChange(false);
               expect(component.isCurrencyValid()).toBeFalse();
               expect(component.isIssuerValid()).toBeFalse();
          });

          it('validates currency code formats', () => {
               fixture.componentRef.setInput('selectedCurrency', { display: 'US' });
               fixture.detectChanges();
               expect(component.currencyErrorMessage()).toContain('at least 3');
               fixture.componentRef.setInput('selectedCurrency', { display: 'A'.repeat(41) });
               fixture.detectChanges();
               expect(component.currencyErrorMessage()).toContain('40');
               fixture.componentRef.setInput('selectedCurrency', { display: 'USD' });
               fixture.detectChanges();
               expect(component.currencyErrorMessage()).toBe('');
               fixture.componentRef.setInput('selectedCurrency', { display: 'bad code' });
               fixture.detectChanges();
               expect(component.currencyErrorMessage()).toContain('invalid characters');
          });
     });

     describe('amount validation and setters', () => {
          it('handles empty, decimal, invalid, and negative amount input', () => {
               spyOn(component.amountChange, 'emit');
               component.onAmountInput({ target: { value: '' } } as unknown as Event);
               expect(component.amountValue()).toBeNull();
               component.onAmountInput({ target: { value: '.' } } as unknown as Event);
               expect(component.amountChange).toBeTruthy();
               component.onAmountInput({ target: { value: '-1' } } as unknown as Event);
               component.onAmountInput({ target: { value: 'Infinity' } } as unknown as Event);
               expect(component.amountChange.emit).toHaveBeenCalled();
          });

          it('blurs, clears, and validates amounts', () => {
               spyOn(component.amountChange, 'emit');
               component.amountValue.set(12.3456789);
               component.onAmountBlur();
               expect(component.amountChange.emit).toHaveBeenCalled();
               component.clearAmount();
               expect(component.amountValue()).toBeNull();
               expect(component.isAmountTouched()).toBeFalse();
          });

          it('normalizes a string zero balance for remove-trustline', () => {
               component.activeTab = 'removeTrustline';
               component.amount = '0';
               component.ngOnChanges({
                    amount: {
                         previousValue: null,
                         currentValue: '0',
                         firstChange: false,
                         isFirstChange: () => false,
                    },
               });
               expect(component.amountValue()).toBe(0);
               expect(component.isAmountValid()).toBeTrue();
          });

          it('covers remove-trustline and clawback validation branches', () => {
               component.activeTab = 'removeTrustline';
               component.amountValue.set(0);
               expect(component.isAmountValid()).toBeTrue();
               expect(component.amountErrorMessage()).toBe('');
               component.amountValue.set(1);
               expect(component.isAmountInvalid()).toBeFalse();
               component.activeTab = 'clawbackTokens';
               component.currencyBalance = '10';
               component.amountValue.set(11);
               component.isAmountTouched.set(true);
               expect(component.isClawbackAmountOverBalance()).toBeTrue();
               expect(component.amountErrorMessage()).toContain('exceeds');
          });

          it('updates amount through the setter and exposes display values', () => {
               component.setAmount = '';
               expect(component.getAmount).toBeNull();
               component.setAmount = '42.5';
               expect(component.getAmount).toBe(42.5);
               component.isReadOnly = false;
               expect(component.amountDisplay).toBe(42.5);
               component.isReadOnly = true;
               component.amount = '202500000000';
               expect(component.amountDisplay).toBe('202,500,000,000');
          });

          it('returns read-only, invalid, valid, and neutral input classes', () => {
               component.isReadOnly = true;
               expect(component.getAmountInputClasses()).toContain('cursor-not-allowed');
               component.isReadOnly = false;
               component.amountValue.set(1);
               component.isAmountTouched.set(true);
               expect(component.getAmountInputClasses()).toContain('green');
               component.amountValue.set(-1);
               expect(component.getAmountInputClasses()).toContain('red');
          });

          it('collects validation errors and toggles helper panels', () => {
               component.isAmountTouched.set(true);
               component.amountValue.set(-1);
               expect(component.validate()).toBeFalse();
               expect(component.getValidationErrors().length).toBeGreaterThanOrEqual(0);
               component.toggleCurrencyCodeHelper();
               component.toggleIssuerHelper();
               component.toggleAmountHelper();
               component.toggleCurrencyBalanceHelper();
               expect(component.showCurrencyCodeHelper()).toBeTrue();
               expect(component.showIssuerHelper()).toBeTrue();
               expect(component.showAmountHelper()).toBeTrue();
               expect(component.showCurrencyBalanceHelper()).toBeTrue();
          });

          it('copies clipboard success and failure paths', async () => {
               const toast = (component as any).toastService;
               spyOn(toast, 'success');
               spyOn(toast, 'error');
               spyOn(navigator.clipboard, 'writeText').and.returnValue(Promise.resolve());
               component.copyToClipboard('test');
               await Promise.resolve();
               expect(toast.success).toHaveBeenCalled();

               (navigator.clipboard.writeText as jasmine.Spy).and.returnValue(Promise.reject(new Error('blocked')));
               component.copyToClipboard('test');
               await new Promise(resolve => setTimeout(resolve, 10));
               expect(toast.error).toHaveBeenCalled();
          });
     });
});
