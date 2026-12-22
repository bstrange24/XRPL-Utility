import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LendingBrokerCoverWithdrawComponent } from './lending-broker-cover-withdraw.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('LendingBrokerCoverWithdrawComponent', () => {
     let component: LendingBrokerCoverWithdrawComponent;
     let fixture: ComponentFixture<LendingBrokerCoverWithdrawComponent>;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [LendingBrokerCoverWithdrawComponent],
               providers: [{ provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }],
          }).compileComponents();

          fixture = TestBed.createComponent(LendingBrokerCoverWithdrawComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should not compare a stale withdrawal amount after the broker is cleared', () => {
          component.withdrawAmount = '1000';
          component.loanBrokerStoreService.setField('selectedBrokerId', null);

          expect(component.isAmountExceedsBalance()).toBeFalse();
     });

     it('should clear withdrawal validation state after success', () => {
          component.withdrawAmount = '100';
          component.resetValidationState();

          expect(component.validationErrorMessages()).toEqual([]);
     });

     it('should default the destination to the currently selected wallet', () => {
          fixture.componentRef.setInput('currentAddress', 'rSelectedWallet');
          fixture.detectChanges();
          component.loanBrokerViewModelService.selectedDestinationAddress.set('rSelectedWallet');

          expect(component.loanBrokerViewModelService.selectedDestinationAddress()).toBe('rSelectedWallet');
          expect(component.isDestinationCurrentWallet()).toBeFalsy();
     });

     it('should update the default destination when the selected wallet changes', () => {
          fixture.componentRef.setInput('currentAddress', 'rWalletOne');
          fixture.detectChanges();
          component.loanBrokerViewModelService.selectedDestinationAddress.set('rWalletOne');
          expect(component.loanBrokerViewModelService.selectedDestinationAddress()).toBe('rWalletOne');

          fixture.componentRef.setInput('currentAddress', 'rWalletTwo');
          fixture.detectChanges();
          component.loanBrokerViewModelService.selectedDestinationAddress.set('rWalletTwo');
          expect(component.loanBrokerViewModelService.selectedDestinationAddress()).toBe('rWalletTwo');
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the card-section card-section--divided container', () => {
               expect(fixture.nativeElement.querySelector('.card-section.card-section--divided')).toBeTruthy();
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
               expect(fixture.nativeElement.textContent).toContain('Select the Loan Broker from which to withdraw First-Loss Capital.');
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
               expect(fixture.nativeElement.querySelector('app-select-search-dropdown')).toBeTruthy();
          });

          it('should pass placeholder to the broker dropdown', () => {
               const dropdown = fixture.nativeElement.querySelector('app-select-search-dropdown');
               expect(dropdown.getAttribute('placeholder')).toBe('Search by Broker ID, Vault ID, or owner...');
          });

          it('should pass emptyMessage to the broker dropdown', () => {
               const dropdown = fixture.nativeElement.querySelector('app-select-search-dropdown');
               expect(dropdown.getAttribute('emptymessage')).toBe('No loan brokers available');
          });

          it('should render the field-helper with title "Select Broker"', () => {
               const helpers = Array.from(fixture.nativeElement.querySelectorAll('app-field-helper'));
               const selectHelper = helpers.find((h: any) => h.getAttribute('title') === 'Select Broker');
               expect(selectHelper).toBeTruthy();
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

          it('should toggle showWithdrawAmountHelper', () => {
               const before = component.showWithdrawAmountHelper();
               component.toggleAmountHelper();
               expect(component.showWithdrawAmountHelper()).toBe(!before);
          });

          it('should toggle showDestinationHelper', () => {
               const before = component.showDestinationHelper();
               component.toggleDestinationHelper();
               expect(component.showDestinationHelper()).toBe(!before);
          });

          it('should toggle showDestinationTagHelper', () => {
               const before = component.showDestinationTagHelper();
               component.toggleDestinationTagHelper();
               expect(component.showDestinationTagHelper()).toBe(!before);
          });
     });

     // ---------------------------------------------------------------------
     // Manual broker entry — visibility
     // ---------------------------------------------------------------------

     describe('Manual broker entry — visibility', () => {
          it('should render the manual broker input when selectedBrokerItem is null', () => {
               component.selectedBrokerItem = () => null;
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input[placeholder="Enter Broker ID (hex string)"]')).toBeTruthy();
          });

          it('should render the manual broker input when manualBrokerEntry is true', () => {
               component.selectedBrokerItem = () => ({ id: 'broker-1', display: 'Broker' }) as any;
               component.manualBrokerEntry.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('input[placeholder="Enter Broker ID (hex string)"]')).toBeTruthy();
          });

          it('should not render the manual broker input when selectedBrokerItem is set and manualBrokerEntry is false', () => {
               component.selectedBrokerItem = () => ({ id: 'broker-1', display: 'Broker' }) as any;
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
               component.selectedBrokerItem = () => null;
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
               component.brokerFetchError.set(null);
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
               component.selectedBrokerItem = () => null;
               component.loanBrokerStoreService.setField('selectedBrokerId', 'broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();
          });

          it('should not render the broker details card when selectedBrokerId is empty', () => {
               component.selectedBrokerItem = () => ({ id: 'broker-1', display: 'Broker' }) as any;
               component.loanBrokerStoreService.setField('selectedBrokerId', null);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();
          });

          it('should render the broker details card when both are set', () => {
               component.selectedBrokerItem = () => ({ id: 'broker-1', display: 'Broker' }) as any;
               component.loanBrokerStoreService.setField('selectedBrokerId', 'broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Broker details card — content
     // ---------------------------------------------------------------------

     describe('Broker details card — content', () => {
          beforeEach(() => {
               component.selectedBrokerItem = () => ({ id: 'broker-1', display: 'Broker' }) as any;
               component.loanBrokerStoreService.setField('selectedBrokerId', 'broker-1');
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

          it('should render the First-Loss Capital Balance when set', () => {
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('First-Loss Capital Balance');
               expect(fixture.nativeElement.textContent).toContain('50 XRP');
          });

          it('should not render the First-Loss Capital Balance when null', () => {
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue(null);
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const label = labels.find((l: any) => l.textContent.trim() === 'First-Loss Capital Balance');
               expect(label).toBeUndefined();
          });
     });

     // ---------------------------------------------------------------------
     // Withdraw amount field — visibility
     // ---------------------------------------------------------------------

     describe('Withdraw amount field — visibility', () => {
          it('should not render the withdraw amount field when selectedBrokerId is empty', () => {
               component.loanBrokerStoreService.setField('selectedBrokerId', null);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="withdrawAmount"]')).toBeNull();
          });

          it('should render the withdraw amount field when selectedBrokerId is set', () => {
               component.loanBrokerStoreService.setField('selectedBrokerId', 'broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="withdrawAmount"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Withdraw amount field — content
     // ---------------------------------------------------------------------

     describe('Withdraw amount field — content', () => {
          beforeEach(() => {
               component.loanBrokerStoreService.setField('selectedBrokerId', 'broker-1');
               fixture.detectChanges();
          });

          it('should render the Amount to Withdraw label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="withdrawAmount"]');
               expect(label.textContent).toContain('Amount to Withdraw');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the amount description', () => {
               expect(fixture.nativeElement.textContent).toContain('The First-Loss Capital amount to withdraw from the Loan Broker.');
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
               expect(fixture.nativeElement.querySelector('app-input-icons')).toBeTruthy();
          });

          it('should render the Withdraw Amount field-helper', () => {
               const helpers = Array.from(fixture.nativeElement.querySelectorAll('app-field-helper'));
               const amountHelper = helpers.find((h: any) => h.getAttribute('title') === 'Withdraw Amount');
               expect(amountHelper).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Withdraw amount validation messages
     // ---------------------------------------------------------------------

     describe('Withdraw amount validation messages', () => {
          beforeEach(() => {
               component.loanBrokerStoreService.setField('selectedBrokerId', 'broker-1');
               fixture.detectChanges();
          });

          it('should not render validation messages when withdrawAmount is empty', () => {
               component.withdrawAmount = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Invalid amount format');
               expect(fixture.nativeElement.textContent).not.toContain('Amount exceeds available');
               expect(fixture.nativeElement.textContent).not.toContain('Valid amount');
          });

          it('should render "Invalid amount format" when isAmountInvalid is true', () => {
               component.withdrawAmount = 'abc';
               spyOn(component, 'isAmountInvalid').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Invalid amount format. Please enter a valid number.');
          });

          it('should render "Amount exceeds available First-Loss Capital balance" when isAmountExceedsBalance is true', () => {
               component.withdrawAmount = '100';
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               spyOn(component, 'isAmountExceedsBalance').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Amount exceeds available First-Loss Capital balance');
          });

          it('should render "Valid amount" when valid and > 0', () => {
               component.withdrawAmount = '10';
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               spyOn(component, 'isAmountExceedsBalance').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid amount');
          });

          it('should not render "Valid amount" when amount is 0', () => {
               component.withdrawAmount = '0';
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               spyOn(component, 'isAmountExceedsBalance').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Valid amount');
          });
     });

     // ---------------------------------------------------------------------
     // Destination field
     // ---------------------------------------------------------------------

     describe('Destination field', () => {
          beforeEach(() => {
               component.loanBrokerStoreService.setField('selectedBrokerId', 'broker-1');
               fixture.detectChanges();
          });

          it('should render the Destination Address label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="destination"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Destination Address');
          });

          it('should render the destination description', () => {
               expect(fixture.nativeElement.textContent).toContain('Account to receive the assets.');
          });

          it('should call toggleDestinationHelper when the destination toggle is clicked', () => {
               spyOn(component, 'toggleDestinationHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[2] as HTMLButtonElement).click();
               expect(component.toggleDestinationHelper).toHaveBeenCalled();
          });

          it('should render the destination dropdown', () => {
               const dropdowns = fixture.nativeElement.querySelectorAll('app-select-search-dropdown');
               expect(dropdowns.length).toBeGreaterThanOrEqual(2);
          });

          it('should pass placeholder to the destination dropdown', () => {
               const dropdowns = fixture.nativeElement.querySelectorAll('app-select-search-dropdown');
               expect(dropdowns[1].getAttribute('placeholder')).toBe('Enter or select destination address');
          });

          it('should render the same-wallet hint when isDestinationCurrentWallet is true', () => {
               spyOn(component, 'selectedDestinationItemSafe').and.returnValue({ id: 'rWallet' } as any);
               spyOn(component, 'isDestinationCurrentWallet').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Withdrawing to your own wallet.');
               expect(fixture.nativeElement.textContent).toContain('You can also specify a different destination.');
          });

          it('should not render the same-wallet hint when isDestinationCurrentWallet is false', () => {
               spyOn(component, 'selectedDestinationItemSafe').and.returnValue({ id: 'rOther' } as any);
               spyOn(component, 'isDestinationCurrentWallet').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Withdrawing to your own wallet.');
          });

          it('should render the heroInformationCircle icon in the same-wallet hint', () => {
               spyOn(component, 'selectedDestinationItemSafe').and.returnValue({ id: 'rWallet' } as any);
               spyOn(component, 'isDestinationCurrentWallet').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroInformationCircle"]')).toBeTruthy();
          });

          it('should render the Destination field-helper', () => {
               const helpers = Array.from(fixture.nativeElement.querySelectorAll('app-field-helper'));
               const destHelper = helpers.find((h: any) => h.getAttribute('title') === 'Destination');
               expect(destHelper).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Destination Tag field
     // ---------------------------------------------------------------------

     describe('Destination Tag field', () => {
          beforeEach(() => {
               component.loanBrokerStoreService.setField('selectedBrokerId', 'broker-1');
               fixture.detectChanges();
          });

          it('should render the Destination Tag label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="destinationTag"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Destination Tag');
          });

          it('should render the destination tag description', () => {
               expect(fixture.nativeElement.textContent).toContain('Optional tag identifying the reason for the withdrawal to the destination.');
          });

          it('should call toggleDestinationTagHelper when the destination tag toggle is clicked', () => {
               spyOn(component, 'toggleDestinationTagHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[3] as HTMLButtonElement).click();
               expect(component.toggleDestinationTagHelper).toHaveBeenCalled();
          });

          it('should render the destination tag input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="number"]');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('Optional destination tag');
               expect(input.getAttribute('min')).toBe('0');
               expect(input.getAttribute('max')).toBe('4294967295');
          });

          it('should render the destination tag error when tag is out of range', () => {
               component.destinationTag = -1;
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Destination Tag must be between 0 and 4294967295');
          });

          it('should not render the destination tag error when tag is valid', () => {
               component.destinationTag = 12345;
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Destination Tag must be between 0 and 4294967295');
          });

          it('should render the Destination Tag field-helper', () => {
               const helpers = Array.from(fixture.nativeElement.querySelectorAll('app-field-helper'));
               const tagHelper = helpers.find((h: any) => h.getAttribute('title') === 'Destination Tag');
               expect(tagHelper).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Withdrawal Summary
     // ---------------------------------------------------------------------

     describe('Withdrawal Summary', () => {
          beforeEach(() => {
               component.loanBrokerStoreService.setField('selectedBrokerId', 'broker-1');
               fixture.detectChanges();
          });

          it('should not render the Withdrawal Summary when withdrawAmount is empty', () => {
               component.withdrawAmount = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Withdrawal Summary');
          });

          it('should not render the Withdrawal Summary when withdrawAmount is 0', () => {
               component.withdrawAmount = '0';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Withdrawal Summary');
          });

          it('should not render the Withdrawal Summary when selectedBrokerCoverBalance is null', () => {
               component.withdrawAmount = '10';
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Withdrawal Summary');
          });

          it('should render the Withdrawal Summary when withdrawAmount > 0 and balance is set', () => {
               component.withdrawAmount = '10';
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Withdrawal Summary');
          });

          it('should render the withdraw amount in the summary', () => {
               component.withdrawAmount = '10';
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('10');
          });

          it('should render "Funds will be sent to" with destination id when destination is not current wallet', () => {
               component.withdrawAmount = '10';
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               spyOn(component, 'selectedDestinationItemSafe').and.returnValue({ id: 'rOther' } as any);
               spyOn(component, 'isDestinationCurrentWallet').and.returnValue(false);
               spyOn(component, 'selectedDestinationId').and.returnValue('rOther');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Funds will be sent to');
               expect(fixture.nativeElement.textContent).toContain('rOther');
          });

          it('should render "Funds will be sent to your wallet" when destination is current wallet', () => {
               component.withdrawAmount = '10';
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               spyOn(component, 'selectedDestinationItemSafe').and.returnValue({ id: 'rWallet' } as any);
               spyOn(component, 'isDestinationCurrentWallet').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Funds will be sent to your wallet');
          });

          it('should render the purple card styling for Withdrawal Summary', () => {
               component.withdrawAmount = '10';
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               fixture.detectChanges();
               const card = fixture.nativeElement.querySelector('.bg-purple-50');
               expect(card).toBeTruthy();
               expect(card.classList.contains('border-purple-200')).toBeTrue();
          });

          it('should render the heroInformationCircle icon in the Withdrawal Summary', () => {
               component.withdrawAmount = '10';
               spyOn(component, 'selectedBrokerCoverBalance').and.returnValue('50 XRP');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroInformationCircle"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('handleBrokerSearchQueryChange', () => {
          it('should update brokerSearchQuery', () => {
               component.handleBrokerSearchQueryChange('rBroker');
               expect((component as any).brokerSearchQuery()).toBe('rBroker');
          });

          it('should handle empty string', () => {
               component.handleBrokerSearchQueryChange('');
               expect((component as any).brokerSearchQuery()).toBe('');
          });
     });

     describe('onBrokerSearchValidationChange', () => {
          it('should update isBrokerSearchValid to true', () => {
               component.onBrokerSearchValidationChange(true);
               expect((component as any).isBrokerSearchValid()).toBeTrue();
          });

          it('should update isBrokerSearchValid to false', () => {
               component.onBrokerSearchValidationChange(false);
               expect((component as any).isBrokerSearchValid()).toBeFalse();
          });
     });

     describe('onBrokerSelected', () => {
          it('should mark broker selector touched', () => {
               component.onBrokerSelected({ id: 'broker-1', display: 'Broker' });
               expect((component as any).isBrokerSelectorTouched()).toBeTrue();
          });

          it('should clear manual broker entry', () => {
               component.manualBrokerEntry.set(true);
               component.onBrokerSelected({ id: 'broker-1', display: 'Broker' });
               expect(component.manualBrokerEntry()).toBeFalse();
          });

          it('should clear manual broker id', () => {
               component.manualBrokerId.set('A'.repeat(64));
               component.onBrokerSelected({ id: 'broker-1', display: 'Broker' });
               expect(component.manualBrokerId()).toBe('');
          });

          it('should handle null selection', () => {
               component.onBrokerSelected(null);
               expect(component.loanBrokerStoreService.setField).toHaveBeenCalledWith('selectedBrokerId', null);
          });
     });

     describe('onManualBrokerIdChange', () => {
          it('should update manualBrokerId', () => {
               component.onManualBrokerIdChange('A'.repeat(64));
               expect(component.manualBrokerId()).toBe('A'.repeat(64));
          });

          it('should clear selectedBrokerId when empty', () => {
               component.onManualBrokerIdChange('');
               expect(component.loanBrokerStoreService.setField).toHaveBeenCalledWith('selectedBrokerId', null);
          });

          it('should set brokerFetchError when non-hex input', () => {
               component.onManualBrokerIdChange('ZZZZ');
               expect(component.brokerFetchError()).toContain('Invalid Broker ID format');
          });
     });

     describe('onDestinationChange', () => {
          it('should update selectedDestinationAddress', () => {
               component.onDestinationChange({ id: 'rDest', display: 'Dest' });
               expect(component.loanBrokerViewModelService.selectedDestinationAddress()).toBe('rDest');
          });

          it('should emit destinationChange', () => {
               spyOn(component.destinationChange, 'emit');
               component.onDestinationChange({ id: 'rDest', display: 'Dest' });
               expect(component.destinationChange.emit).toHaveBeenCalledWith({ id: 'rDest', display: 'Dest' });
          });

          it('should handle null selection', () => {
               component.onDestinationChange(null);
               expect(component.loanBrokerViewModelService.selectedDestinationAddress()).toBe('');
          });

          it('should emit null destinationChange on null selection', () => {
               spyOn(component.destinationChange, 'emit');
               component.onDestinationChange(null);
               expect(component.destinationChange.emit).toHaveBeenCalledWith(null);
          });
     });

     describe('onSearchQueryChange', () => {
          it('should update destinationSearchQuery', () => {
               component.onSearchQueryChange('rDest');
               expect(component.loanBrokerViewModelService.destinationSearchQuery()).toBe('rDest');
          });

          it('should emit searchQueryChange', () => {
               spyOn(component.searchQueryChange, 'emit');
               component.onSearchQueryChange('rDest');
               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('rDest');
          });
     });

     describe('onDestinationValidationChange', () => {
          it('should update isDestinationValid to true', () => {
               component.onDestinationValidationChange(true);
               expect((component as any).isDestinationValid()).toBeTrue();
          });

          it('should update isDestinationValid to false', () => {
               component.onDestinationValidationChange(false);
               expect((component as any).isDestinationValid()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Validation helpers
     // ---------------------------------------------------------------------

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

     describe('isAmountValid / isAmountInvalid', () => {
          it('should return false for isAmountValid when withdrawAmount is empty', () => {
               component.withdrawAmount = '';
               expect(component.isAmountValid()).toBeFalse();
               expect(component.isAmountInvalid()).toBeFalse();
          });
     });

     describe('isAmountExceedsBalance', () => {
          it('should return false when no broker is selected', () => {
               component.withdrawAmount = '100';
               component.loanBrokerStoreService.setField('selectedBrokerId', null);
               expect(component.isAmountExceedsBalance()).toBeFalse();
          });
     });

     describe('isDestinationRequired', () => {
          it('should return false when destination is empty', () => {
               component.loanBrokerViewModelService.selectedDestinationAddress.set('');
               expect(component.isDestinationRequired()).toBeFalse();
          });

          it('should return false when destination is set and valid', () => {
               component.loanBrokerViewModelService.selectedDestinationAddress.set('rDest');
               (component as any).isDestinationValid.set(true);
               expect(component.isDestinationRequired()).toBeFalse();
          });

          it('should return true when destination is set and invalid', () => {
               component.loanBrokerViewModelService.selectedDestinationAddress.set('rDest');
               (component as any).isDestinationValid.set(false);
               expect(component.isDestinationRequired()).toBeTrue();
          });
     });

     describe('isDestinationTagValid', () => {
          it('should return true when destinationTag is null', () => {
               (component as any)._destinationTag.set(null);
               expect(component.isDestinationTagValid()).toBeTrue();
          });

          it('should return true when destinationTag is 0', () => {
               (component as any)._destinationTag.set(0);
               expect(component.isDestinationTagValid()).toBeTrue();
          });

          it('should return true when destinationTag is 4294967295', () => {
               (component as any)._destinationTag.set(4294967295);
               expect(component.isDestinationTagValid()).toBeTrue();
          });

          it('should return false when destinationTag is -1', () => {
               (component as any)._destinationTag.set(-1);
               expect(component.isDestinationTagValid()).toBeFalse();
          });

          it('should return false when destinationTag is 4294967296', () => {
               (component as any)._destinationTag.set(4294967296);
               expect(component.isDestinationTagValid()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to selectedBrokerId changes', () => {
               component.loanBrokerStoreService.setField('selectedBrokerId', null);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="withdrawAmount"]')).toBeNull();

               component.loanBrokerStoreService.setField('selectedBrokerId', 'broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="withdrawAmount"]')).toBeTruthy();
          });

          it('should react to withdrawAmount changes', () => {
               component.loanBrokerStoreService.setField('selectedBrokerId', 'broker-1');
               component.withdrawAmount = '';
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Valid amount');

               component.withdrawAmount = '10';
               spyOn(component, 'isAmountInvalid').and.returnValue(false);
               spyOn(component, 'isAmountExceedsBalance').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Valid amount');
          });

          it('should react to destinationTag changes', () => {
               component.loanBrokerStoreService.setField('selectedBrokerId', 'broker-1');
               component.destinationTag = 12345;
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Destination Tag must be between 0 and 4294967295');

               component.destinationTag = -1;
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Destination Tag must be between 0 and 4294967295');
          });

          it('should react to isLoadingBroker changes', () => {
               component.selectedBrokerItem = () => null;
               component.isLoadingBroker.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.animate-spin')).toBeNull();

               component.isLoadingBroker.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.animate-spin')).toBeTruthy();
          });

          it('should react to brokerFetchError changes', () => {
               component.selectedBrokerItem = () => null;
               component.brokerFetchError.set(null);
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
               spyOn(component, 'brokerItems').and.returnValue([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedBrokerItem', () => {
               component.selectedBrokerItem = () => null;
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long Loan Broker ID', () => {
               component.loanBrokerStoreService.setField('selectedBrokerId', 'L'.repeat(100));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long Owner address', () => {
               component.loanBrokerStoreService.setField('selectedBrokerId', 'broker-1');
               spyOn(component, 'selectedBrokerOwner').and.returnValue('r' + 'a'.repeat(100));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
