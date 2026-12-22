import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, Directive } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { LendingBrokerCoverDepositComponent } from './lending-broker-cover-deposit.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroQuestionMarkCircle, heroInformationCircle, heroExclamationTriangle } from '@ng-icons/heroicons/outline';
import { LoanBrokerStoreService } from '../../../../services/loan-broker/loan-broker-store/loan-broker-store.service';
import { LoanBrokerUtilService } from '../../../../services/loan-broker/loan-broker-util/loan-broker-util.service';
import { LoanBrokerViewModelService } from '../../../../services/loan-broker/loan-broker-view-model/loan-broker-view-model.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: '<div data-testid="select-dropdown" [attr.data-placeholder]="placeholder" [attr.data-empty]="emptyMessage" [attr.data-mode]="optionCardMode" [attr.data-short]="showShortAddress"></div>',
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() optionCardMode: any;
     @Input() showShortAddress: any;
     @Input() placeholder: any;
     @Input() emptyMessage: any;
     @Output() searchQueryChange = new EventEmitter<string>();
     @Output() valueChange = new EventEmitter<any>();
     @Output() isValid = new EventEmitter<boolean>();
}

@Component({
     selector: 'app-field-helper',
     standalone: true,
     template: '<div data-testid="field-helper" [attr.data-title]="title" [attr.data-show]="show"></div>',
})
class StubFieldHelperComponent {
     @Input() title: any;
     @Input() items: any;
     @Input() show: any;
}

@Component({
     selector: 'app-input-icons',
     standalone: true,
     template: '<div data-testid="input-icons" [attr.data-valid]="isValid" [attr.data-invalid]="isInvalid" [attr.data-clear]="showClear"></div>',
})
class StubInputIconsComponent {
     @Input() isValid: any;
     @Input() isInvalid: any;
     @Input() showClear: any;
     @Output() clear = new EventEmitter<void>();
}

@Directive({
     selector: '[app-focus-border]',
     standalone: true,
})
class StubFocusBorderDirective {}

/* ==================== TEST SUITE ==================== */

describe('LendingBrokerCoverDepositComponent', () => {
     let component: LendingBrokerCoverDepositComponent;
     let fixture: ComponentFixture<LendingBrokerCoverDepositComponent>;
     let loanBrokerStoreService: any;
     let loanBrokerUtilServiceMock: any;
     let loanBrokerViewModelServiceMock: any;
     let amountValidatorServiceMock: any;
     let vaultStoreServiceMock: any;

     const mockBrokerItem = {
          id: 'broker-1',
          display: 'Broker 1',
          secondary: 'rBrokerAddress1',
     };

     beforeEach(async () => {
          loanBrokerStoreService = {
               selectedBrokerId: signal(''),
               brokerItems: signal([mockBrokerItem]),
               existingBrokers: signal([]),
               manuallyFetchedBroker: signal(null),
               debtMaximum: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          loanBrokerUtilServiceMock = {
               selectedBrokerItem: jasmine.createSpy('selectedBrokerItem').and.returnValue(null),
               getBrokerById: jasmine.createSpy('getBrokerById').and.returnValue(null),
               getDisplayAddress: jasmine.createSpy('getDisplayAddress').and.callFake((address: string) => address),
               getBrokerByIdFromLedger: jasmine.createSpy('getBrokerByIdFromLedger'),
          };
          loanBrokerViewModelServiceMock = {
               activeTab: signal('coverDeposit'),
               currentWalletData: jasmine.createSpy('currentWalletData').and.returnValue({ address: 'rTestWallet' }),
               txEnvironmentService: {
                    getValidatedEnvironment: jasmine.createSpy('getValidatedEnvironment'),
               },
          };
          amountValidatorServiceMock = {
               isAmountInvalid: jasmine.createSpy('isAmountInvalid').and.returnValue(false),
               onAmountInput: jasmine.createSpy('onAmountInput'),
               onAmountBlur: jasmine.createSpy('onAmountBlur'),
          };
          vaultStoreServiceMock = {
               existingVaults: signal([]),
          };

          await TestBed.configureTestingModule({
               imports: [LendingBrokerCoverDepositComponent, FormsModule, NgIcon],
               providers: [
                    { provide: LoanBrokerStoreService, useValue: loanBrokerStoreService },
                    { provide: LoanBrokerUtilService, useValue: loanBrokerUtilServiceMock },
                    { provide: LoanBrokerViewModelService, useValue: loanBrokerViewModelServiceMock },
                    { provide: AmountValidatorService, useValue: amountValidatorServiceMock },
                    { provide: VaultStoreService, useValue: vaultStoreServiceMock },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroQuestionMarkCircle,
                         heroInformationCircle,
                         heroExclamationTriangle,
                    }),
               ],
          })
               .overrideComponent(LendingBrokerCoverDepositComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubFieldHelperComponent, StubInputIconsComponent, StubFocusBorderDirective, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(LendingBrokerCoverDepositComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should compare cover balance with the calculated amount rather than the percentage', () => {
               spyOn(component, 'getSelectedBroker').and.returnValue({
                    VaultID: 'vault-1',
                    DebtTotal: '100000000',
                    CoverRateMinimum: 10,
                    CoverAvailable: '0',
               } as any);
               spyOn(component, 'isSelectedBrokerXrp').and.returnValue(true);

               expect(component.selectedBrokerCoverMinimum()).toBe('0.01%');
               expect(component.selectedBrokerMinimumCoverRequired()).toBe('0.01');
               expect(component.isBelowMinimumCover()).toBeTrue();
          });

          it('should not show minimum-cover warning when the required amount is zero', () => {
               spyOn(component, 'getSelectedBroker').and.returnValue({
                    VaultID: 'vault-1',
                    DebtTotal: '0',
                    CoverRateMinimum: 10,
                    CoverAvailable: '0',
               } as any);
               spyOn(component, 'isSelectedBrokerXrp').and.returnValue(true);

               expect(component.isBelowMinimumCover()).toBeFalse();
          });

          it('should clear touched validation state after a successful deposit', () => {
               component.depositAmount = '1000';
               component.onBrokerSelected({
                    id: 'broker-1',
                    display: 'Broker',
               });
               expect(component.validationErrorMessages()).not.toEqual([]);
               component.resetValidationState();
               expect(component.validationErrorMessages()).toEqual([]);
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the card-stack container', () => {
               expect(fixture.nativeElement.querySelector('.card-stack')).toBeTruthy();
          });

          it('should render the card-stack--flush and card-stack--divided classes', () => {
               const stack: HTMLElement = fixture.nativeElement.querySelector('.card-stack');
               expect(stack.classList.contains('card-stack--flush')).toBeTrue();
               expect(stack.classList.contains('card-stack--divided')).toBeTrue();
          });

          it('should render the card-section--divided container', () => {
               expect(fixture.nativeElement.querySelector('.card-section--divided')).toBeTruthy();
          });

          it('should render the stack container', () => {
               expect(fixture.nativeElement.querySelector('.stack')).toBeTruthy();
          });

          it('should render the Loan Broker Details heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.section-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('Loan Broker Details');
          });

          it('should render the Building2 lucide icon in the heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="Building2"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Broker selector field
     // ---------------------------------------------------------------------

     describe('Broker selector field', () => {
          it('should render the "Select Loan Broker" label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectBroker"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Loan Broker');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the broker description', () => {
               expect(fixture.nativeElement.textContent).toContain('Select the Loan Broker to deposit First-Loss Capital into.');
          });

          it('should render the question-mark toggle button', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroQuestionMarkCircle"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call toggleBrokerSelectorHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleBrokerSelectorHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleBrokerSelectorHelper).toHaveBeenCalled();
          });

          it('should render the broker dropdown', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="select-dropdown"]')).toBeTruthy();
          });

          it('should pass brokerItems to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual([mockBrokerItem]);
          });

          it('should pass selectedBrokerItem to the dropdown', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(mockBrokerItem);
          });

          it('should pass optionCardMode=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.optionCardMode).toBeTrue();
          });

          it('should pass showShortAddress=false to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.showShortAddress).toBeFalse();
          });

          it('should pass placeholder to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.placeholder).toBe('Search by Broker ID, Vault ID, or owner...');
          });

          it('should pass emptyMessage to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.emptyMessage).toBe('No loan brokers available');
          });

          it('should wire (searchQueryChange) to handleBrokerSearchQueryChange', () => {
               spyOn(component, 'handleBrokerSearchQueryChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.searchQueryChange.emit('rBroker');
               expect(component.handleBrokerSearchQueryChange).toHaveBeenCalledWith('rBroker');
          });

          it('should wire (valueChange) to onBrokerSelected', () => {
               spyOn(component, 'onBrokerSelected');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit(mockBrokerItem);
               expect(component.onBrokerSelected).toHaveBeenCalledWith(mockBrokerItem);
          });

          it('should wire (isValid) to onBrokerSearchValidationChange', () => {
               spyOn(component, 'onBrokerSearchValidationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onBrokerSearchValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the field-helper with title "Select Broker"', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper).toBeTruthy();
               expect(helper.componentInstance.title).toBe('Select Broker');
          });

          it('should pass brokerSelectorHelperItems to the field-helper items', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.items).toBe(component.brokerSelectorHelperItems);
          });

          it('should pass showBrokerSelectorHelper to the field-helper show input', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showBrokerSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showBrokerSelectorHelper', () => {
               const before = component.showBrokerSelectorHelper();
               component.toggleBrokerSelectorHelper();
               expect(component.showBrokerSelectorHelper()).toBe(!before);
          });

          it('should toggle back to false on second call', () => {
               const before = component.showBrokerSelectorHelper();
               component.toggleBrokerSelectorHelper();
               component.toggleBrokerSelectorHelper();
               expect(component.showBrokerSelectorHelper()).toBe(before);
          });

          it('should toggle showDepositAmountHelper', () => {
               const before = component.showDepositAmountHelper();
               component.toggleAmountHelper();
               expect(component.showDepositAmountHelper()).toBe(!before);
          });

          it('should reflect showBrokerSelectorHelper in the field-helper after toggle', () => {
               component.toggleBrokerSelectorHelper();
               fixture.detectChanges();
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showBrokerSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Manual broker entry — visibility
     // ---------------------------------------------------------------------

     describe('Manual broker entry — visibility', () => {
          it('should render the manual broker input when selectedBrokerItem is null', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input[placeholder="Enter Broker ID (hex string)"]')).toBeTruthy();
          });

          it('should render the manual broker input when manualBrokerEntry is true', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               component.manualBrokerEntry.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input[placeholder="Enter Broker ID (hex string)"]')).toBeTruthy();
          });

          it('should not render the manual broker input when selectedBrokerItem is set and manualBrokerEntry is false', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               component.manualBrokerEntry.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input[placeholder="Enter Broker ID (hex string)"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Manual broker entry — content
     // ---------------------------------------------------------------------

     describe('Manual broker entry — content', () => {
          beforeEach(() => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(null);
               fixture.detectChanges();
          });

          it('should render the "Or enter Broker ID manually:" hint', () => {
               expect(fixture.nativeElement.textContent).toContain('Or enter Broker ID manually:');
          });

          it('should render the manual broker input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="Enter Broker ID (hex string)"]');
               expect(input).toBeTruthy();
          });

          it('should call onManualBrokerIdChange when the manual input changes', () => {
               spyOn(component, 'onManualBrokerIdChange');
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="Enter Broker ID (hex string)"]');
               input.value = 'A'.repeat(64);
               input.dispatchEvent(new Event('input'));
               expect(component.onManualBrokerIdChange).toHaveBeenCalledWith('A'.repeat(64));
          });

          it('should render the app-input-icons for manual broker', () => {
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call onManualBrokerIdChange with empty string when input-icons clear is emitted', () => {
               spyOn(component, 'onManualBrokerIdChange');
               component.manualBrokerId.set('ABC');
               fixture.detectChanges();
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               icons[0].componentInstance.clear.emit();
               expect(component.onManualBrokerIdChange).toHaveBeenCalledWith('');
          });

          it('should render the loading spinner when isLoadingBroker is true', () => {
               component.isLoadingBroker.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.animate-spin')).toBeTruthy();
          });

          it('should not render the loading spinner when isLoadingBroker is false', () => {
               component.isLoadingBroker.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.animate-spin')).toBeNull();
          });

          it('should render the broker fetch error when set', () => {
               component.brokerFetchError.set('Broker not found');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Broker not found');
          });

          it('should not render the broker fetch error when empty', () => {
               component.brokerFetchError.set('');
               fixture.detectChanges();
               const err = fixture.nativeElement.querySelector('.form-error');
               expect(err).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Broker details card — visibility
     // ---------------------------------------------------------------------

     describe('Broker details card — visibility', () => {
          it('should not render the broker details card when selectedBrokerItem is null', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(null);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();
          });

          it('should not render the broker details card when selectedBrokerId is empty', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();
          });

          it('should render the broker details card when both are set', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Broker details card — content
     // ---------------------------------------------------------------------

     describe('Broker details card — content', () => {
          beforeEach(() => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
          });

          it('should render the "Broker Details" sub-heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Broker Details');
          });

          it('should render the Loan Broker ID label and value', () => {
               expect(fixture.nativeElement.textContent).toContain('Loan Broker ID');
               expect(fixture.nativeElement.textContent).toContain('broker-1');
          });

          it('should render the Vault ID label and value', () => {
               spyOn(component, 'selectedBrokerVaultId').and.returnValue('vault-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Vault ID');
               expect(fixture.nativeElement.textContent).toContain('vault-1');
          });

          it('should render the Owner label and value', () => {
               spyOn(component, 'selectedBrokerOwner').and.returnValue('rOwner123');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Owner');
               expect(fixture.nativeElement.textContent).toContain('rOwner123');
          });

          it('should render the Current First-Loss Capital Balance when set', () => {
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Current First-Loss Capital Balance');
               expect(fixture.nativeElement.textContent).toContain('50 XRP');
          });

          it('should not render the Current First-Loss Capital Balance when empty', () => {
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('');
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const label = labels.find((l: any) => l.textContent.trim() === 'Current First-Loss Capital Balance');
               expect(label).toBeUndefined();
          });

          it('should render the Minimum Cover Required when set', () => {
               spyOn(component, 'selectedBrokerCoverMinimum').and.returnValue('10 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Minimum Cover Required');
               expect(fixture.nativeElement.textContent).toContain('10 XRP');
          });

          it('should not render the Minimum Cover Required when empty', () => {
               spyOn(component, 'selectedBrokerCoverMinimum').and.returnValue('');
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const label = labels.find((l: any) => l.textContent.trim() === 'Minimum Cover Required');
               expect(label).toBeUndefined();
          });
     });

     // ---------------------------------------------------------------------
     // Deposit amount field — visibility
     // ---------------------------------------------------------------------

     describe('Deposit amount field — visibility', () => {
          it('should not render the deposit amount field when selectedBrokerId is empty', () => {
               loanBrokerStoreService.selectedBrokerId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="depositAmount"]')).toBeNull();
          });

          it('should render the deposit amount field when selectedBrokerId is set', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="depositAmount"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Deposit amount field — content
     // ---------------------------------------------------------------------

     describe('Deposit amount field — content', () => {
          beforeEach(() => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
          });

          it('should render the Amount to Deposit label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="depositAmount"]');
               expect(label.textContent).toContain('Amount to Deposit');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the amount description', () => {
               expect(fixture.nativeElement.textContent).toContain('The First-Loss Capital amount to deposit into the Loan Broker.');
          });

          it('should call toggleAmountHelper when the amount toggle is clicked', () => {
               spyOn(component, 'toggleAmountHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[1] as HTMLButtonElement).click();
               expect(component.toggleAmountHelper).toHaveBeenCalled();
          });

          it('should render the amount input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('e.g. 1000');
               expect(input.getAttribute('inputmode')).toBe('decimal');
          });

          it('should call utilsService.preventNegative on keydown', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new KeyboardEvent('keydown', { key: '-' }));
               expect(component.utilsService.preventNegative).toHaveBeenCalled();
          });

          it('should call amountValidatorService.onAmountInput on input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new Event('input'));
               expect(component.amountValidatorService.onAmountInput).toHaveBeenCalledWith(jasmine.any(Event), 'loan');
          });

          it('should call amountValidatorService.onAmountBlur on blur', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.dispatchEvent(new FocusEvent('blur'));
               expect(component.amountValidatorService.onAmountBlur).toHaveBeenCalledWith(jasmine.any(FocusEvent), 'loan');
          });

          it('should render the app-input-icons', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="input-icons"]')).toBeTruthy();
          });

          it('should call clear when input-icons clear is emitted', () => {
               component.depositAmount = '10';
               fixture.detectChanges();
               const icons = fixture.debugElement.query(By.directive(StubInputIconsComponent));
               icons.componentInstance.clear.emit();
               expect(component.depositAmount).toBe('');
          });

          it('should render the Deposit Amount field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const amountHelper = helpers.find(h => h.componentInstance.title === 'Deposit Amount');
               expect(amountHelper).toBeTruthy();
          });

          it('should pass depositAmountHelperItems to the Deposit Amount field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const amountHelper = helpers.find(h => h.componentInstance.title === 'Deposit Amount');
               expect(amountHelper!.componentInstance.items).toBe(component.depositAmountHelperItems);
          });

          it('should pass showDepositAmountHelper to the Deposit Amount field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const amountHelper = helpers.find(h => h.componentInstance.title === 'Deposit Amount');
               expect(amountHelper!.componentInstance.show).toBe(component.showDepositAmountHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Deposit amount validation messages
     // ---------------------------------------------------------------------

     describe('Deposit amount validation messages', () => {
          beforeEach(() => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
          });

          it('should not render validation messages when depositAmount is empty', () => {
               component.depositAmount = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Invalid amount format');
               expect(fixture.nativeElement.textContent).not.toContain('Valid amount');
          });

          it('should render "Invalid amount format" when isAmountInvalid is true', () => {
               component.depositAmount = 'abc';
               spyOn(component, 'isAmountInvalid').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Invalid amount format. Please enter a valid number.');
          });

          it('should render "Valid amount" when valid and > 0', () => {
               component.depositAmount = '10';
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid amount');
          });

          it('should not render "Valid amount" when amount is 0', () => {
               component.depositAmount = '0';
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Valid amount');
          });
     });

     // ---------------------------------------------------------------------
     // Asset information
     // ---------------------------------------------------------------------

     describe('Asset information', () => {
          beforeEach(() => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
          });

          it('should render the Asset Information heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Asset Information');
          });

          it('should render the "First-Loss Capital is deposited in the same asset type as the Vault\'s asset." text', () => {
               expect(fixture.nativeElement.textContent).toContain("First-Loss Capital is deposited in the same asset type as the Vault's asset.");
          });

          it('should render the Asset Type when selectedBrokerAssetType is set', () => {
               spyOn(component, 'selectedBrokerAssetType').and.returnValue('XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Asset Type: XRP');
          });

          it('should not render the Asset Type when selectedBrokerAssetType is empty', () => {
               spyOn(component, 'selectedBrokerAssetType').and.returnValue('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Asset Type:');
          });

          it('should render the heroInformationCircle icon in the Asset Information', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroInformationCircle"]')).toBeTruthy();
          });

          it('should render the alert-info class on the Asset Information card', () => {
               expect(fixture.nativeElement.querySelector('.alert-info')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Deposit Summary
     // ---------------------------------------------------------------------

     describe('Deposit Summary', () => {
          beforeEach(() => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
          });

          it('should not render the Deposit Summary when depositAmount is empty', () => {
               component.depositAmount = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Deposit Summary');
          });

          it('should not render the Deposit Summary when depositAmount is 0', () => {
               component.depositAmount = '0';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Deposit Summary');
          });

          it('should render the Deposit Summary when depositAmount > 0', () => {
               component.depositAmount = '10';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Deposit Summary');
          });

          it('should render the deposit amount in the summary', () => {
               component.depositAmount = '10';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('10');
          });

          it('should render the new balance when selectedBrokerCoverBalance is set', () => {
               component.depositAmount = '10';
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('New balance will be:');
               expect(fixture.nativeElement.textContent).toContain('60');
          });

          it('should not render the new balance when selectedBrokerCoverBalance is empty', () => {
               component.depositAmount = '10';
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('New balance will be:');
          });

          it('should render the yellow card styling for Deposit Summary', () => {
               component.depositAmount = '10';
               fixture.detectChanges();
               const card = fixture.nativeElement.querySelector('.bg-yellow-50');
               expect(card).toBeTruthy();
               expect(card.classList.contains('border-yellow-200')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Minimum Cover Warning
     // ---------------------------------------------------------------------

     describe('Minimum Cover Warning', () => {
          beforeEach(() => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
          });

          it('should not render the Minimum Cover Warning when isBelowMinimumCover is false', () => {
               spyOn(component, 'isBelowMinimumCover').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Below Minimum Cover');
          });

          it('should render the Minimum Cover Warning when isBelowMinimumCover is true', () => {
               spyOn(component, 'isBelowMinimumCover').and.returnValue(true);
               spyOn(component, 'selectedBrokerMinimumCoverRequired').and.returnValue('10');
               spyOn(component, 'selectedBrokerAssetType').and.returnValue('XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Below Minimum Cover');
               expect(fixture.nativeElement.textContent).toContain('Current balance is below the minimum cover requirement of');
               expect(fixture.nativeElement.textContent).toContain('10 XRP');
          });

          it('should render the heroExclamationTriangle icon in the Minimum Cover Warning', () => {
               spyOn(component, 'isBelowMinimumCover').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });

          it('should render the red card styling for Minimum Cover Warning', () => {
               spyOn(component, 'isBelowMinimumCover').and.returnValue(true);
               fixture.detectChanges();
               const card = fixture.nativeElement.querySelector('.bg-red-50');
               expect(card).toBeTruthy();
               expect(card.classList.contains('border-red-200')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('handleBrokerSearchQueryChange', () => {
          it('should update brokerSearchQuery signal', () => {
               component.handleBrokerSearchQueryChange('rBroker');
               expect((component as any).brokerSearchQuery()).toBe('rBroker');
          });

          it('should handle empty string', () => {
               component.handleBrokerSearchQueryChange('');
               expect((component as any).brokerSearchQuery()).toBe('');
          });
     });

     describe('onBrokerSearchValidationChange', () => {
          it('should update brokerSearchValid signal to true', () => {
               component.onBrokerSearchValidationChange(true);
               expect((component as any).isBrokerSearchValid()).toBeTrue();
          });

          it('should update brokerSearchValid signal to false', () => {
               component.onBrokerSearchValidationChange(false);
               expect((component as any).isBrokerSearchValid()).toBeFalse();
          });
     });

     describe('onBrokerSelected', () => {
          it('should update selectedBrokerItem signal', () => {
               component.onBrokerSelected(mockBrokerItem);
               expect(component.selectedBrokerItem()).toEqual(mockBrokerItem);
          });

          it('should call loanBrokerStoreService.setField with the selected broker id', () => {
               component.onBrokerSelected(mockBrokerItem);
               expect(loanBrokerStoreService.setField).toHaveBeenCalledWith('selectedBrokerId', 'broker-1');
          });

          it('should handle null selection', () => {
               component.onBrokerSelected(null);
               expect(component.selectedBrokerItem()).toBeNull();
          });
     });

     describe('onManualBrokerIdChange', () => {
          it('should update manualBrokerId', () => {
               component.onManualBrokerIdChange('A'.repeat(64));
               expect(component.manualBrokerId()).toBe('A'.repeat(64));
          });

          it('should handle empty string', () => {
               component.onManualBrokerIdChange('');
               expect(component.manualBrokerId()).toBe('');
          });
     });

     // ---------------------------------------------------------------------
     // Validation helpers
     // ---------------------------------------------------------------------

     describe('isAmountValid / isAmountInvalid', () => {
          it('should return true for isAmountValid when amount is a positive number', () => {
               component.depositAmount = '10';
               expect(component.isAmountValid()).toBeTrue();
               expect(component.isAmountInvalid()).toBeFalse();
          });

          it('should return false for isAmountValid when amount is empty', () => {
               component.depositAmount = '';
               expect(component.isAmountValid()).toBeFalse();
               expect(component.isAmountInvalid()).toBeFalse();
          });

          it('should return true for isAmountInvalid when amount is non-numeric', () => {
               component.depositAmount = 'abc';
               expect(component.isAmountInvalid()).toBeTrue();
          });
     });

     describe('isBrokerIdValid / isBrokerIdInvalid', () => {
          it('should return true for isBrokerIdValid when manualBrokerId is 64-char hex', () => {
               component.manualBrokerId.set('A'.repeat(64));
               expect(component.isBrokerIdValid()).toBeTrue();
               expect(component.isBrokerIdInvalid()).toBeFalse();
          });

          it('should return false for isBrokerIdValid when manualBrokerId is too short', () => {
               component.manualBrokerId.set('ABC');
               expect(component.isBrokerIdValid()).toBeFalse();
               expect(component.isBrokerIdInvalid()).toBeTrue();
          });

          it('should return false for isBrokerIdValid when manualBrokerId has non-hex chars', () => {
               component.manualBrokerId.set('Z'.repeat(64));
               expect(component.isBrokerIdValid()).toBeFalse();
               expect(component.isBrokerIdInvalid()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to selectedBrokerItem changes', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(null);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();

               (component.selectedBrokerItem as jasmine.Spy).and.returnValue(mockBrokerItem);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeTruthy();
          });

          it('should react to selectedBrokerId changes', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();

               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeTruthy();
          });

          it('should react to depositAmount changes', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.depositAmount = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Valid amount');

               component.depositAmount = '10';
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid amount');
          });

          it('should react to selectedBrokerCoverBalance changes', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('50 XRP');

               (component.selectedBrokerCoverBalance as jasmine.Spy).and.returnValue('75 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('75 XRP');
          });

          it('should react to isLoadingBroker changes', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(null);
               component.isLoadingBroker.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.animate-spin')).toBeNull();

               component.isLoadingBroker.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.animate-spin')).toBeTruthy();
          });

          it('should react to brokerFetchError changes', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(null);
               component.brokerFetchError.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.form-error')).toBeNull();

               component.brokerFetchError.set('Broker not found');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Broker not found');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty brokerItems', () => {
               loanBrokerStoreService.brokerItems.set([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle undefined brokerItems', () => {
               loanBrokerStoreService.brokerItems.set(undefined);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedBrokerItem', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long Loan Broker ID', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('L'.repeat(100));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long Owner address', () => {
               spyOn(component, 'selectedBrokerItem').and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               spyOn(component, 'selectedBrokerOwner').and.returnValue('r' + 'a'.repeat(100));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
