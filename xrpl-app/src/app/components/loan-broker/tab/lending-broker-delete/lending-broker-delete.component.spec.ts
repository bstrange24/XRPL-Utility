import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { LendingBrokerDeleteComponent } from './lending-broker-delete.component';
import { LoanBrokerStoreService } from '../../../../services/loan-broker/loan-broker-store/loan-broker-store.service';
import { LoanBrokerUtilService } from '../../../../services/loan-broker/loan-broker-util/loan-broker-util.service';
import { LoanBrokerViewModelService } from '../../../../services/loan-broker/loan-broker-view-model/loan-broker-view-model.service';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';
import { XrplCacheService } from '../../../../services/xrpl-cache/xrpl-cache.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroQuestionMarkCircle, heroCheckCircle, heroExclamationTriangle } from '@ng-icons/heroicons/outline';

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

/* ==================== TEST SUITE ==================== */

describe('LendingBrokerDeleteComponent', () => {
     let component: LendingBrokerDeleteComponent;
     let fixture: ComponentFixture<LendingBrokerDeleteComponent>;
     let loanBrokerStoreService: any;
     let loanBrokerUtilService: any;
     let loanBrokerViewModelService: any;
     let txEnvironmentService: any;
     let xrplCacheService: any;

     const mockBrokerItem = {
          id: 'broker-1',
          display: 'Broker 1',
          secondary: 'rBrokerAddress1',
     };

     const mockBroker = {
          LoanBrokerID: 'broker-1',
          id: 'broker-1',
          index: 'broker-1',
          VaultID: 'vault-1',
          Owner: 'rOwner123',
          Account: 'rPseudoAccount',
          ManagementFeeRate: 5000,
          DebtMaximum: '1000 XRP',
     };

     beforeEach(async () => {
          loanBrokerStoreService = {
               selectedBrokerId: signal(null),
               existingBrokers: signal([mockBroker]),
               setField: jasmine.createSpy('setField'),
          };

          loanBrokerUtilService = {
               brokerItems: jasmine.createSpy('brokerItems').and.returnValue([mockBrokerItem]),
               selectedBrokerItem: jasmine.createSpy('selectedBrokerItem').and.returnValue(null),
               getBrokerById: jasmine.createSpy('getBrokerById').and.returnValue(mockBroker),
               getDisplayAddress: jasmine.createSpy('getDisplayAddress').and.callFake((addr: string) => addr),
          };

          loanBrokerViewModelService = {
               currentWalletData: signal({ address: 'rWallet1' }),
               activeTab: signal('deleteBroker'),
          };

          txEnvironmentService = {
               getValidatedEnvironment: jasmine.createSpy('getValidatedEnvironment').and.resolveTo({
                    client: { request: jasmine.createSpy('request') },
               }),
          };

          xrplCacheService = {
               getBrokerInfo: jasmine.createSpy('getBrokerInfo').and.resolveTo({
                    result: { node: { OwnerCount: 0, DebtTotal: '0', CoverAvailable: '0', Account: 'rPseudoAccount', Owner: 'rOwner123' } },
               }),
               getVaultInfo: jasmine.createSpy('getVaultInfo').and.resolveTo({
                    result: { vault: { Asset: { currency: 'XRP' } } },
               }),
               getAccountObjects: jasmine.createSpy('getAccountObjects').and.resolveTo({
                    result: { account_objects: [] },
               }),
          };

          await TestBed.configureTestingModule({
               imports: [LendingBrokerDeleteComponent, FormsModule, NgIcon],
               providers: [
                    { provide: LoanBrokerStoreService, useValue: loanBrokerStoreService },
                    { provide: LoanBrokerUtilService, useValue: loanBrokerUtilService },
                    { provide: LoanBrokerViewModelService, useValue: loanBrokerViewModelService },
                    { provide: TxEnvironmentService, useValue: txEnvironmentService },
                    { provide: XrplCacheService, useValue: xrplCacheService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({
                         heroQuestionMarkCircle,
                         heroCheckCircle,
                         heroExclamationTriangle,
                    }),
               ],
          })
               .overrideComponent(LendingBrokerDeleteComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubFieldHelperComponent, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(LendingBrokerDeleteComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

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
          it('should render the "Select Loan Broker to Delete" label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectBroker"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Loan Broker to Delete');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the broker description', () => {
               expect(fixture.nativeElement.textContent).toContain('Select an existing Loan Broker to permanently delete from the ledger.');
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
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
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
               expect(dropdown.componentInstance.emptyMessage).toBe('No loan brokers available to delete');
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

          it('should reflect showBrokerSelectorHelper in the field-helper after toggle', () => {
               component.toggleBrokerSelectorHelper();
               fixture.detectChanges();
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showBrokerSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Broker details card — visibility
     // ---------------------------------------------------------------------

     describe('Broker details card — visibility', () => {
          it('should not render the broker details card when selectedBrokerItem is null', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(null);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeNull();
          });

          it('should not render the broker details card when selectedBrokerId is empty', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeNull();
          });

          it('should render the broker details card when both are set', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Broker details card — content
     // ---------------------------------------------------------------------

     describe('Broker details card — content', () => {
          beforeEach(() => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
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
               expect(fixture.nativeElement.textContent).toContain('Vault ID');
               expect(fixture.nativeElement.textContent).toContain('vault-1');
          });

          it('should render the Owner label and value', () => {
               expect(fixture.nativeElement.textContent).toContain('Owner');
               expect(fixture.nativeElement.textContent).toContain('rOwner123');
          });

          it('should render the Management Fee when not null', () => {
               expect(fixture.nativeElement.textContent).toContain('Management Fee');
               expect(fixture.nativeElement.textContent).toContain('5%');
          });

          it('should not render the Management Fee when null', () => {
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, ManagementFeeRate: null });
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const label = labels.find((l: any) => l.textContent.trim() === 'Management Fee');
               expect(label).toBeUndefined();
          });

          it('should render the Debt Maximum when set', () => {
               expect(fixture.nativeElement.textContent).toContain('Debt Maximum');
               expect(fixture.nativeElement.textContent).toContain('1000 XRP');
          });

          it('should not render the Debt Maximum when empty', () => {
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, DebtMaximum: '' });
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const label = labels.find((l: any) => l.textContent.trim() === 'Debt Maximum');
               expect(label).toBeUndefined();
          });

          it('should render the Status label and Active badge', () => {
               expect(fixture.nativeElement.textContent).toContain('Status');
               expect(fixture.nativeElement.textContent).toContain('Active');
          });

          it('should render the heroCheckCircle icon in the Active badge', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroCheckCircle"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Warning messages — loading
     // ---------------------------------------------------------------------

     describe('Warning messages — loading', () => {
          beforeEach(() => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.brokerDeletionCheckLoading.set(true);
               fixture.detectChanges();
          });

          it('should render the "Checking Loan Broker deletion obligations..." message', () => {
               expect(fixture.nativeElement.textContent).toContain('Checking Loan Broker deletion obligations...');
          });

          it('should render the blue card styling for loading', () => {
               const card = fixture.nativeElement.querySelector('.bg-blue-50');
               expect(card).toBeTruthy();
               expect(card.classList.contains('border-blue-200')).toBeTrue();
          });

          it('should not render the Confirmation Required card', () => {
               expect(fixture.nativeElement.textContent).not.toContain('Confirmation Required');
          });
     });

     // ---------------------------------------------------------------------
     // Warning messages — error
     // ---------------------------------------------------------------------

     describe('Warning messages — error', () => {
          beforeEach(() => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.brokerDeletionCheckError.set('Unable to connect to the XRP Ledger.');
               fixture.detectChanges();
          });

          it('should render the "Unable to verify Loan Broker deletion obligations" heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Unable to verify Loan Broker deletion obligations');
          });

          it('should render the error message', () => {
               expect(fixture.nativeElement.textContent).toContain('Unable to connect to the XRP Ledger.');
          });

          it('should render the red card styling for error', () => {
               const card = fixture.nativeElement.querySelector('.bg-red-50');
               expect(card).toBeTruthy();
               expect(card.classList.contains('border-red-200')).toBeTrue();
          });

          it('should not render the Confirmation Required card', () => {
               expect(fixture.nativeElement.textContent).not.toContain('Confirmation Required');
          });
     });

     // ---------------------------------------------------------------------
     // Confirmation section — visibility
     // ---------------------------------------------------------------------

     describe('Confirmation section — visibility', () => {
          beforeEach(() => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.brokerDeletionCheckLoading.set(false);
               component.brokerDeletionCheckError.set('');
               component.brokerDeletionObligations.set([]);
               component.brokerDeletionCheckedId.set('broker-1');
               fixture.detectChanges();
          });

          it('should render the Confirmation Required card when all conditions are met', () => {
               expect(fixture.nativeElement.textContent).toContain('Confirmation Required');
          });

          it('should render the permanent deletion description', () => {
               expect(fixture.nativeElement.textContent).toContain('This action will permanently delete this Loan Broker from the XRPL ledger. This cannot be undone.');
          });

          it('should render the heroExclamationTriangle icon', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });

          it('should render the "I understand that this action is permanent" checkbox', () => {
               expect(fixture.nativeElement.textContent).toContain('I understand that this action is permanent and cannot be undone');
          });

          it('should render the "I confirm I want to delete Loan Broker:" checkbox', () => {
               expect(fixture.nativeElement.textContent).toContain('I confirm I want to delete Loan Broker:');
          });

          it('should render the broker ID in the confirmation label', () => {
               expect(fixture.nativeElement.textContent).toContain('broker-1');
          });

          it('should not render the Confirmation Required card when obligations exist', () => {
               component.brokerDeletionObligations.set(['Loan Broker has 3 active loans']);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Confirmation Required');
          });

          it('should not render the Confirmation Required card when checkedId does not match', () => {
               component.brokerDeletionCheckedId.set('broker-2');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Confirmation Required');
          });
     });

     // ---------------------------------------------------------------------
     // Confirmation checkboxes
     // ---------------------------------------------------------------------

     describe('Confirmation checkboxes', () => {
          beforeEach(() => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.brokerDeletionCheckLoading.set(false);
               component.brokerDeletionCheckError.set('');
               component.brokerDeletionObligations.set([]);
               component.brokerDeletionCheckedId.set('broker-1');
               fixture.detectChanges();
          });

          it('should reflect confirmationChecked in the first checkbox', () => {
               component.confirmationChecked.set(true);
               fixture.detectChanges();
               const checkboxes = fixture.nativeElement.querySelectorAll('input[type="checkbox"]');
               expect((checkboxes[0] as HTMLInputElement).checked).toBeTrue();
          });

          it('should reflect confirmationBrokerIdChecked in the second checkbox', () => {
               component.confirmationBrokerIdChecked.set(true);
               fixture.detectChanges();
               const checkboxes = fixture.nativeElement.querySelectorAll('input[type="checkbox"]');
               expect((checkboxes[1] as HTMLInputElement).checked).toBeTrue();
          });

          it('should update confirmationChecked when the first checkbox changes', () => {
               const checkboxes = fixture.nativeElement.querySelectorAll('input[type="checkbox"]');
               const firstCheckbox: HTMLInputElement = checkboxes[0];
               firstCheckbox.checked = true;
               firstCheckbox.dispatchEvent(new Event('change'));
               expect(component.confirmationChecked()).toBeTrue();
          });

          it('should update confirmationBrokerIdChecked when the second checkbox changes', () => {
               const checkboxes = fixture.nativeElement.querySelectorAll('input[type="checkbox"]');
               const secondCheckbox: HTMLInputElement = checkboxes[1];
               secondCheckbox.checked = true;
               secondCheckbox.dispatchEvent(new Event('change'));
               expect(component.confirmationBrokerIdChecked()).toBeTrue();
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
          it('should update isBrokerSearchValid signal to true', () => {
               component.onBrokerSearchValidationChange(true);
               expect((component as any).isBrokerSearchValid()).toBeTrue();
          });

          it('should update isBrokerSearchValid signal to false', () => {
               component.onBrokerSearchValidationChange(false);
               expect((component as any).isBrokerSearchValid()).toBeFalse();
          });
     });

     describe('onBrokerSelected', () => {
          it('should mark broker selector touched', () => {
               component.onBrokerSelected(mockBrokerItem);
               expect((component as any).isBrokerSelectorTouched()).toBeTrue();
          });

          it('should call loanBrokerStoreService.setField with the selected broker id', () => {
               component.onBrokerSelected(mockBrokerItem);
               expect(loanBrokerStoreService.setField).toHaveBeenCalledWith('selectedBrokerId', 'broker-1');
          });

          it('should reset confirmations when broker changes', () => {
               component.confirmationChecked.set(true);
               component.confirmationBrokerIdChecked.set(true);
               component.onBrokerSelected(mockBrokerItem);
               expect(component.confirmationChecked()).toBeFalse();
               expect(component.confirmationBrokerIdChecked()).toBeFalse();
          });

          it('should handle null selection', () => {
               component.onBrokerSelected(null);
               expect(loanBrokerStoreService.setField).toHaveBeenCalledWith('selectedBrokerId', null);
          });
     });

     // ---------------------------------------------------------------------
     // Obligation check logic
     // ---------------------------------------------------------------------

     describe('checkBrokerDeletionObligations', () => {
          it('should set brokerDeletionCheckedId when called', async () => {
               await (component as any).checkBrokerDeletionObligations('broker-1');
               expect(component.brokerDeletionCheckedId()).toBe('broker-1');
          });

          it('should set brokerDeletionCheckError when environment fails', async () => {
               txEnvironmentService.getValidatedEnvironment.and.resolveTo(null);
               await (component as any).checkBrokerDeletionObligations('broker-1');
               expect(component.brokerDeletionCheckError()).toContain('Unable to connect to the XRP Ledger.');
          });

          it('should set brokerDeletionCheckError when broker not found', async () => {
               xrplCacheService.getBrokerInfo.and.resolveTo({ result: { node: null } });
               await (component as any).checkBrokerDeletionObligations('broker-1');
               expect(component.brokerDeletionCheckError()).toContain('Unable to load the selected Loan Broker.');
          });

          it('should add OwnerCount obligation when OwnerCount > 0', async () => {
               xrplCacheService.getBrokerInfo.and.resolveTo({
                    result: { node: { OwnerCount: 3, DebtTotal: '0', CoverAvailable: '0', Account: 'rPseudoAccount', Owner: 'rOwner123' } },
               });
               await (component as any).checkBrokerDeletionObligations('broker-1');
               expect(component.brokerDeletionObligations()).toContain('Loan Broker has 3 active loans or other owned ledger obligations');
          });

          it('should use singular "loan" when OwnerCount is 1', async () => {
               xrplCacheService.getBrokerInfo.and.resolveTo({
                    result: { node: { OwnerCount: 1, DebtTotal: '0', CoverAvailable: '0', Account: 'rPseudoAccount', Owner: 'rOwner123' } },
               });
               await (component as any).checkBrokerDeletionObligations('broker-1');
               expect(component.brokerDeletionObligations()).toContain('Loan Broker has 1 active loan or other owned ledger obligations');
          });

          it('should add DebtTotal obligation when DebtTotal > 0', async () => {
               xrplCacheService.getBrokerInfo.and.resolveTo({
                    result: { node: { OwnerCount: 0, DebtTotal: '100 XRP', CoverAvailable: '0', Account: 'rPseudoAccount', Owner: 'rOwner123' } },
               });
               await (component as any).checkBrokerDeletionObligations('broker-1');
               expect(component.brokerDeletionObligations()).toContain('Loan Broker has remaining debt: 100 XRP');
          });

          it('should add CoverAvailable obligation when CoverAvailable > 0', async () => {
               xrplCacheService.getBrokerInfo.and.resolveTo({
                    result: { node: { OwnerCount: 0, DebtTotal: '0', CoverAvailable: '50 XRP', Account: 'rPseudoAccount', Owner: 'rOwner123', VaultID: 'vault-1' } },
               });
               await (component as any).checkBrokerDeletionObligations('broker-1');
               expect(component.brokerDeletionObligations()).toContain('Loan Broker has cover balance: 50 XRP');
          });

          it('should add frozen trust line obligation when IOU trust line is frozen', async () => {
               xrplCacheService.getBrokerInfo.and.resolveTo({
                    result: { node: { OwnerCount: 0, DebtTotal: '0', CoverAvailable: '50 XRP', Account: 'rPseudoAccount', Owner: 'rOwner123', VaultID: 'vault-1' } },
               });
               xrplCacheService.getVaultInfo.and.resolveTo({
                    result: { vault: { Asset: { currency: 'USD' } } },
               });
               txEnvironmentService.getValidatedEnvironment.and.resolveTo({
                    client: {
                         request: jasmine.createSpy('request').and.resolveTo({
                              result: { lines: [{ currency: 'USD', freeze: true }] },
                         }),
                    },
               });
               await (component as any).checkBrokerDeletionObligations('broker-1');
               expect(component.brokerDeletionObligations()).toContain('Loan Broker cover is blocked by a frozen or locked trust line for rOwner123');
          });

          it('should add pseudo-account OwnerCount obligation when > 0', async () => {
               xrplCacheService.getBrokerInfo.and.resolveTo({
                    result: { node: { OwnerCount: 0, DebtTotal: '0', CoverAvailable: '0', Account: 'rPseudoAccount', Owner: 'rOwner123' } },
               });
               txEnvironmentService.getValidatedEnvironment.and.resolveTo({
                    client: {
                         request: jasmine.createSpy('request').and.resolveTo({
                              result: { account_data: { OwnerCount: 2 } },
                         }),
                    },
               });
               await (component as any).checkBrokerDeletionObligations('broker-1');
               expect(component.brokerDeletionObligations()).toContain('Loan Broker pseudo-account owns 2 ledger objects');
          });

          it('should add Active Loan obligation when pseudo-account owns a Loan', async () => {
               xrplCacheService.getBrokerInfo.and.resolveTo({
                    result: { node: { OwnerCount: 0, DebtTotal: '0', CoverAvailable: '0', Account: 'rPseudoAccount', Owner: 'rOwner123' } },
               });
               txEnvironmentService.getValidatedEnvironment.and.resolveTo({
                    client: {
                         request: jasmine.createSpy('request').and.resolveTo({
                              result: { account_data: { OwnerCount: 0 } },
                         }),
                    },
               });
               xrplCacheService.getAccountObjects.and.resolveTo({
                    result: {
                         account_objects: [{ LedgerEntryType: 'Loan', index: 'loan-1', PaymentRemaining: 5 }],
                    },
               });
               await (component as any).checkBrokerDeletionObligations('broker-1');
               expect(component.brokerDeletionObligations()).toContain('Active Loan owned by Loan Broker: loan-1 (5 payments remaining)');
          });

          it('should add IOU balance obligation when pseudo-account has non-zero RippleState', async () => {
               xrplCacheService.getBrokerInfo.and.resolveTo({
                    result: { node: { OwnerCount: 0, DebtTotal: '0', CoverAvailable: '0', Account: 'rPseudoAccount', Owner: 'rOwner123' } },
               });
               txEnvironmentService.getValidatedEnvironment.and.resolveTo({
                    client: {
                         request: jasmine.createSpy('request').and.resolveTo({
                              result: { account_data: { OwnerCount: 0 } },
                         }),
                    },
               });
               xrplCacheService.getAccountObjects.and.resolveTo({
                    result: {
                         account_objects: [{ LedgerEntryType: 'RippleState', Balance: { value: '100' } }],
                    },
               });
               await (component as any).checkBrokerDeletionObligations('broker-1');
               expect(component.brokerDeletionObligations()).toContain('Loan Broker pseudo-account has an IOU balance: 100');
          });

          it('should add generic ledger object obligation for other types', async () => {
               xrplCacheService.getBrokerInfo.and.resolveTo({
                    result: { node: { OwnerCount: 0, DebtTotal: '0', CoverAvailable: '0', Account: 'rPseudoAccount', Owner: 'rOwner123' } },
               });
               txEnvironmentService.getValidatedEnvironment.and.resolveTo({
                    client: {
                         request: jasmine.createSpy('request').and.resolveTo({
                              result: { account_data: { OwnerCount: 0 } },
                         }),
                    },
               });
               xrplCacheService.getAccountObjects.and.resolveTo({
                    result: {
                         account_objects: [{ LedgerEntryType: 'Offer' }],
                    },
               });
               await (component as any).checkBrokerDeletionObligations('broker-1');
               expect(component.brokerDeletionObligations()).toContain('Loan Broker pseudo-account owns ledger object: Offer');
          });
     });

     // ---------------------------------------------------------------------
     // canDeleteBroker computed
     // ---------------------------------------------------------------------

     describe('canDeleteBroker', () => {
          beforeEach(() => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.brokerDeletionCheckedId.set('broker-1');
               component.brokerDeletionCheckLoading.set(false);
               component.brokerDeletionCheckError.set('');
               component.brokerDeletionObligations.set([]);
               fixture.detectChanges();
          });

          it('should return false when no broker selected', () => {
               loanBrokerStoreService.selectedBrokerId.set(null);
               expect(component.canDeleteBroker()).toBeFalse();
          });

          it('should return false when checkedId does not match', () => {
               component.brokerDeletionCheckedId.set('broker-2');
               expect(component.canDeleteBroker()).toBeFalse();
          });

          it('should return false when loading', () => {
               component.brokerDeletionCheckLoading.set(true);
               expect(component.canDeleteBroker()).toBeFalse();
          });

          it('should return false when error', () => {
               component.brokerDeletionCheckError.set('error');
               expect(component.canDeleteBroker()).toBeFalse();
          });

          it('should return false when obligations exist', () => {
               component.brokerDeletionObligations.set(['obligation']);
               expect(component.canDeleteBroker()).toBeFalse();
          });

          it('should return false when confirmationChecked is false', () => {
               component.confirmationChecked.set(false);
               component.confirmationBrokerIdChecked.set(true);
               expect(component.canDeleteBroker()).toBeFalse();
          });

          it('should return false when confirmationBrokerIdChecked is false', () => {
               component.confirmationChecked.set(true);
               component.confirmationBrokerIdChecked.set(false);
               expect(component.canDeleteBroker()).toBeFalse();
          });

          it('should return true when all conditions are met', () => {
               component.confirmationChecked.set(true);
               component.confirmationBrokerIdChecked.set(true);
               expect(component.canDeleteBroker()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // validationErrorMessages computed
     // ---------------------------------------------------------------------

     describe('validationErrorMessages', () => {
          it('should return empty array when no validation issues', () => {
               expect(component.validationErrorMessages()).toEqual([]);
          });

          it('should add "No matching Loan Broker found." when search interacted and invalid', () => {
               component.handleBrokerSearchQueryChange('rBroker');
               component.onBrokerSearchValidationChange(false);
               expect(component.validationErrorMessages()).toContain('No matching Loan Broker found.');
          });

          it('should add "Please select a Loan Broker to delete." when touched and no selection', () => {
               component.onBrokerSelected(null);
               expect(component.validationErrorMessages()).toContain('Please select a Loan Broker to delete.');
          });

          it('should add loading error when loading', () => {
               component.brokerDeletionCheckLoading.set(true);
               expect(component.validationErrorMessages()).toContain('Checking Loan Broker deletion obligations.');
          });

          it('should add check error when error exists', () => {
               component.brokerDeletionCheckError.set('Check failed');
               expect(component.validationErrorMessages()).toContain('Check failed');
          });

          it('should add obligations when obligations exist', () => {
               component.brokerDeletionObligations.set(['Obligation 1']);
               expect(component.validationErrorMessages()).toContain('Obligation 1');
          });

          it('should add confirmation errors when confirmation section is visible and checkboxes unchecked', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.brokerDeletionCheckedId.set('broker-1');
               component.brokerDeletionCheckLoading.set(false);
               component.brokerDeletionCheckError.set('');
               component.brokerDeletionObligations.set([]);
               component.confirmationChecked.set(false);
               component.confirmationBrokerIdChecked.set(false);
               expect(component.validationErrorMessages()).toContain('Please confirm that you understand this action is permanent.');
               expect(component.validationErrorMessages()).toContain('Please confirm the Loan Broker you want to delete.');
          });
     });

     // ---------------------------------------------------------------------
     // hasValidationErrors computed
     // ---------------------------------------------------------------------

     describe('hasValidationErrors', () => {
          it('should return false when no errors', () => {
               expect(component.hasValidationErrors()).toBeFalse();
          });

          it('should return true when errors exist', () => {
               component.onBrokerSelected(null);
               expect(component.hasValidationErrors()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // resetValidationState
     // ---------------------------------------------------------------------

     describe('resetValidationState', () => {
          it('should reset confirmationChecked', () => {
               component.confirmationChecked.set(true);
               component.resetValidationState();
               expect(component.confirmationChecked()).toBeFalse();
          });

          it('should reset confirmationBrokerIdChecked', () => {
               component.confirmationBrokerIdChecked.set(true);
               component.resetValidationState();
               expect(component.confirmationBrokerIdChecked()).toBeFalse();
          });

          it('should reset isBrokerSelectorTouched', () => {
               component.onBrokerSelected(null);
               component.resetValidationState();
               expect((component as any).isBrokerSelectorTouched()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // selectedBrokerManagementFeeDisplay
     // ---------------------------------------------------------------------

     describe('selectedBrokerManagementFeeDisplay', () => {
          it('should return null when ManagementFeeRate is null', () => {
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, ManagementFeeRate: null });
               expect(component.selectedBrokerManagementFeeDisplay()).toBeNull();
          });

          it('should return null when ManagementFeeRate is undefined', () => {
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, ManagementFeeRate: undefined });
               expect(component.selectedBrokerManagementFeeDisplay()).toBeNull();
          });

          it('should return fee / 1000 when ManagementFeeRate is set', () => {
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, ManagementFeeRate: 5000 });
               expect(component.selectedBrokerManagementFeeDisplay()).toBe(5);
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to selectedBrokerItem changes', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(null);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeNull();

               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeTruthy();
          });

          it('should react to selectedBrokerId changes', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeNull();

               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.rounded-2xl.bg-gray-50')).toBeTruthy();
          });

          it('should react to brokerDeletionCheckLoading changes', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.brokerDeletionCheckLoading.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.bg-blue-50')).toBeNull();

               component.brokerDeletionCheckLoading.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.bg-blue-50')).toBeTruthy();
          });

          it('should react to brokerDeletionCheckError changes', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               component.brokerDeletionCheckError.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.bg-red-50')).toBeNull();

               component.brokerDeletionCheckError.set('error');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.bg-red-50')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty brokerItems', () => {
               loanBrokerUtilService.brokerItems.and.returnValue([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedBrokerItem', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long Loan Broker ID', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('L'.repeat(100));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long Owner address', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, Owner: 'r' + 'a'.repeat(100) });
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
