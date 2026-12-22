import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, Directive } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { LendingBrokerModifyComponent } from './lending-broker-modify.component';
import { LoanBrokerStoreService } from '../../../../services/loan-broker/loan-broker-store/loan-broker-store.service';
import { LoanBrokerUtilService } from '../../../../services/loan-broker/loan-broker-util/loan-broker-util.service';
import { LoanBrokerViewModelService } from '../../../../services/loan-broker/loan-broker-view-model/loan-broker-view-model.service';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { DomainIdValidatorService } from '../../../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroQuestionMarkCircle } from '@ng-icons/heroicons/outline';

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

describe('LendingBrokerModifyComponent', () => {
     let component: LendingBrokerModifyComponent;
     let fixture: ComponentFixture<LendingBrokerModifyComponent>;
     let loanBrokerStoreService: any;
     let loanBrokerUtilService: any;
     let loanBrokerViewModelService: any;
     let permissionedDomainStoreService: any;
     let domainIdValidatorService: any;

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
          CoverRateMinimum: 10000,
          CoverRateLiquidation: 20000,
          Data: 'ABCD1234',
          DomainID: 'domain-1',
     };

     beforeEach(async () => {
          loanBrokerStoreService = {
               selectedBrokerId: signal(null),
               existingBrokers: signal([mockBroker]),
               data: signal(''),
               managementFeeRate: signal(null),
               debtMaximum: signal(''),
               coverRateMinimum: signal(null),
               coverRateLiquidation: signal(null),
               setField: jasmine.createSpy('setField'),
          };

          loanBrokerUtilService = {
               brokerItems: jasmine.createSpy('brokerItems').and.returnValue([mockBrokerItem]),
               selectedBrokerItem: jasmine.createSpy('selectedBrokerItem').and.returnValue(null),
               getBrokerById: jasmine.createSpy('getBrokerById').and.returnValue(mockBroker),
               getDisplayAddress: jasmine.createSpy('getDisplayAddress').and.callFake((addr: string) => addr),
               validateData: jasmine.createSpy('validateData').and.returnValue(true),
               validateManagementFeeRate: jasmine.createSpy('validateManagementFeeRate').and.returnValue(true),
               validateDebtMaximum: jasmine.createSpy('validateDebtMaximum').and.returnValue(true),
               validateCoverRatePair: jasmine.createSpy('validateCoverRatePair').and.returnValue(true),
          };

          loanBrokerViewModelService = {
               currentWalletData: signal({ address: 'rWallet1' }),
               activeTab: signal('modifyBroker'),
          };

          permissionedDomainStoreService = {
               domainId: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          domainIdValidatorService = {
               isDomainIdValid: jasmine.createSpy('isDomainIdValid').and.returnValue(true),
               hasInvalidDomainId: jasmine.createSpy('hasInvalidDomainId').and.returnValue(false),
          };

          await TestBed.configureTestingModule({
               imports: [LendingBrokerModifyComponent, FormsModule, NgIcon],
               providers: [
                    { provide: LoanBrokerStoreService, useValue: loanBrokerStoreService },
                    { provide: LoanBrokerUtilService, useValue: loanBrokerUtilService },
                    { provide: LoanBrokerViewModelService, useValue: loanBrokerViewModelService },
                    { provide: PermissionedDomainStoreService, useValue: permissionedDomainStoreService },
                    { provide: DomainIdValidatorService, useValue: domainIdValidatorService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroQuestionMarkCircle }),
               ],
          })
               .overrideComponent(LendingBrokerModifyComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubFieldHelperComponent, StubInputIconsComponent, StubFocusBorderDirective, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(LendingBrokerModifyComponent);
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
          it('should render the "Select Loan Broker" label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectBroker"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Loan Broker');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the broker description', () => {
               expect(fixture.nativeElement.textContent).toContain('Select an existing Loan Broker to modify.');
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
               expect(dropdown.componentInstance.emptyMessage).toBe('No loan brokers available to modify');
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

          it('should toggle showDataHelper', () => {
               const before = component.showDataHelper();
               component.toggleDataHelper();
               expect(component.showDataHelper()).toBe(!before);
          });

          it('should toggle showDomainIdHelper', () => {
               const before = component.showDomainIdHelper();
               component.toggleDomainIdHelper();
               expect(component.showDomainIdHelper()).toBe(!before);
          });

          it('should reflect showBrokerSelectorHelper in the field-helper after toggle', () => {
               component.toggleBrokerSelectorHelper();
               fixture.detectChanges();
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showBrokerSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Current broker details card — visibility
     // ---------------------------------------------------------------------

     describe('Current broker details card — visibility', () => {
          it('should not render the broker details card when selectedBrokerItem is null', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(null);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();
          });

          it('should not render the broker details card when selectedBrokerId is empty', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();
          });

          it('should render the broker details card when both are set', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Current broker details card — content
     // ---------------------------------------------------------------------

     describe('Current broker details card — content', () => {
          beforeEach(() => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
          });

          it('should render the "Current Broker Details" sub-heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Current Broker Details');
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

          it('should render the Cover Rate Minimum when not null', () => {
               expect(fixture.nativeElement.textContent).toContain('Cover Rate Minimum');
               expect(fixture.nativeElement.textContent).toContain('10%');
          });

          it('should not render the Cover Rate Minimum when null', () => {
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, CoverRateMinimum: null });
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const label = labels.find((l: any) => l.textContent.trim() === 'Cover Rate Minimum');
               expect(label).toBeUndefined();
          });

          it('should render the Cover Rate Liquidation when not null', () => {
               expect(fixture.nativeElement.textContent).toContain('Cover Rate Liquidation');
               expect(fixture.nativeElement.textContent).toContain('20%');
          });

          it('should not render the Cover Rate Liquidation when null', () => {
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, CoverRateLiquidation: null });
               fixture.detectChanges();
               const labels = Array.from(fixture.nativeElement.querySelectorAll('.text-xs.text-gray-500'));
               const label = labels.find((l: any) => l.textContent.trim() === 'Cover Rate Liquidation');
               expect(label).toBeUndefined();
          });
     });

     // ---------------------------------------------------------------------
     // Modify fields — visibility
     // ---------------------------------------------------------------------

     describe('Modify fields — visibility', () => {
          it('should not render the modify fields when selectedBrokerId is empty', () => {
               loanBrokerStoreService.selectedBrokerId.set(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('textarea')).toBeNull();
          });

          it('should render the modify fields when selectedBrokerId is set', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('textarea')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Data (Metadata) field
     // ---------------------------------------------------------------------

     describe('Data (Metadata) field', () => {
          beforeEach(() => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
          });

          it('should render the Data (Metadata) label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="data"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Data (Metadata)');
          });

          it('should render the Data description', () => {
               expect(fixture.nativeElement.textContent).toContain('Arbitrary metadata in hex format. Limited to 256 bytes.');
          });

          it('should call toggleDataHelper when the data toggle is clicked', () => {
               spyOn(component, 'toggleDataHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[1] as HTMLButtonElement).click();
               expect(component.toggleDataHelper).toHaveBeenCalled();
          });

          it('should render the data textarea with placeholder', () => {
               const textarea: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea');
               expect(textarea).toBeTruthy();
               expect(textarea.placeholder).toBe('New metadata (optional)');
          });

          it('should render the app-input-icons for data', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="input-icons"]')).toBeTruthy();
          });

          it('should render the Data field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const dataHelper = helpers.find(h => h.componentInstance.title === 'Data');
               expect(dataHelper).toBeTruthy();
          });

          it('should pass dataHelperItems to the Data field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const dataHelper = helpers.find(h => h.componentInstance.title === 'Data');
               expect(dataHelper!.componentInstance.items).toBe(component.dataHelperItems);
          });

          it('should pass showDataHelper to the Data field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const dataHelper = helpers.find(h => h.componentInstance.title === 'Data');
               expect(dataHelper!.componentInstance.show).toBe(component.showDataHelper());
          });

          it('should not render the data preview when data is empty', () => {
               loanBrokerStoreService.data.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Data Value');
          });

          it('should render the data preview when data is set', () => {
               loanBrokerStoreService.data.set('ABCD1234');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Data Value');
               expect(fixture.nativeElement.textContent).toContain('ABCD1234');
               expect(fixture.nativeElement.textContent).toContain('Length');
          });

          it('should render the data byte length when data is set', () => {
               loanBrokerStoreService.data.set('ABCD1234');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('/ 256 bytes');
          });

          it('should render the "Data exceeds 256 bytes limit." error when data is invalid', () => {
               loanBrokerStoreService.data.set('A'.repeat(300));
               loanBrokerUtilService.validateData.and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Data exceeds 256 bytes limit.');
          });

          it('should not render the "Data exceeds 256 bytes limit." error when data is valid', () => {
               loanBrokerStoreService.data.set('ABCD');
               loanBrokerUtilService.validateData.and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Data exceeds 256 bytes limit.');
          });
     });

     // ---------------------------------------------------------------------
     // Domain ID field
     // ---------------------------------------------------------------------

     describe('Domain ID field', () => {
          beforeEach(() => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
          });

          it('should render the Domain ID label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="domainId"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Domain ID');
          });

          it('should render the Domain ID description', () => {
               expect(fixture.nativeElement.textContent).toContain('Select an existing Permissioned Domain to attach to this Loan Broker.');
          });

          it('should call toggleDomainIdHelper when the domain toggle is clicked', () => {
               spyOn(component, 'toggleDomainIdHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[2] as HTMLButtonElement).click();
               expect(component.toggleDomainIdHelper).toHaveBeenCalled();
          });

          it('should render the domain dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdowns.length).toBeGreaterThanOrEqual(2);
          });

          it('should pass placeholder to the domain dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.placeholder).toBe('Select a Permissioned Domain ID...');
          });

          it('should pass emptyMessage to the domain dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.emptyMessage).toBe('No Permissioned Domains found for this account');
          });

          it('should render the selected Domain ID when set', () => {
               permissionedDomainStoreService.domainId.set('domain-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Selected Domain ID');
               expect(fixture.nativeElement.textContent).toContain('domain-1');
          });

          it('should render the Domain ID error when invalid', () => {
               permissionedDomainStoreService.domainId.set('invalid');
               domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Domain ID must contain an even number of hexadecimal characters.');
          });

          it('should render the Domain ID field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const domainHelper = helpers.find(h => h.componentInstance.title === 'Domain ID');
               expect(domainHelper).toBeTruthy();
          });

          it('should pass domainIdHelperItems to the Domain ID field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const domainHelper = helpers.find(h => h.componentInstance.title === 'Domain ID');
               expect(domainHelper!.componentInstance.items).toBe(component.domainIdHelperItems);
          });

          it('should pass showDomainIdHelper to the Domain ID field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const domainHelper = helpers.find(h => h.componentInstance.title === 'Domain ID');
               expect(domainHelper!.componentInstance.show).toBe(component.showDomainIdHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Debt Maximum field
     // ---------------------------------------------------------------------

     describe('Debt Maximum field', () => {
          beforeEach(() => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
          });

          it('should render the Debt Maximum label', () => {
               expect(fixture.nativeElement.textContent).toContain('Debt Maximum');
          });

          it('should render the Debt Maximum description', () => {
               expect(fixture.nativeElement.textContent).toContain('Maximum amount the protocol can owe the Vault');
          });

          it('should render the Debt Maximum input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const input = Array.from(inputs).find(i => i.placeholder === 'e.g. 100000');
               expect(input).toBeTruthy();
          });

          it('should render the Debt Maximum error when invalid', () => {
               loanBrokerStoreService.debtMaximum.set('-1');
               loanBrokerUtilService.validateDebtMaximum.and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Debt Maximum must be a non-negative value');
          });

          it('should not render the Debt Maximum error when valid', () => {
               loanBrokerStoreService.debtMaximum.set('1000');
               loanBrokerUtilService.validateDebtMaximum.and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Debt Maximum must be a non-negative value');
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

          it('should pre-populate fields from the selected broker', () => {
               component.onBrokerSelected(mockBrokerItem);
               expect(loanBrokerStoreService.setField).toHaveBeenCalledWith('vaultId', 'vault-1');
               expect(loanBrokerStoreService.setField).toHaveBeenCalledWith('data', 'ABCD1234');
               expect(permissionedDomainStoreService.setField).toHaveBeenCalledWith('domainId', 'domain-1');
               expect(loanBrokerStoreService.setField).toHaveBeenCalledWith('managementFeeRate', 5000);
               expect(loanBrokerStoreService.setField).toHaveBeenCalledWith('debtMaximum', '1000 XRP');
               expect(loanBrokerStoreService.setField).toHaveBeenCalledWith('coverRateMinimum', 10000);
               expect(loanBrokerStoreService.setField).toHaveBeenCalledWith('coverRateLiquidation', 20000);
          });

          it('should handle null selection', () => {
               component.onBrokerSelected(null);
               expect(loanBrokerStoreService.setField).toHaveBeenCalledWith('selectedBrokerId', null);
          });
     });

     describe('onPermissionedDomainSelected', () => {
          it('should set domainId on permissionedDomainStoreService', () => {
               component.onPermissionedDomainSelected({ id: 'domain-1', display: 'Domain 1' });
               expect(permissionedDomainStoreService.setField).toHaveBeenCalledWith('domainId', 'domain-1');
          });

          it('should set empty domainId when null is passed', () => {
               component.onPermissionedDomainSelected(null);
               expect(permissionedDomainStoreService.setField).toHaveBeenCalledWith('domainId', '');
          });
     });

     // ---------------------------------------------------------------------
     // Validation helpers
     // ---------------------------------------------------------------------

     describe('isDataValid / isDataInvalid', () => {
          it('should return true for isDataValid when data is empty', () => {
               loanBrokerStoreService.data.set('');
               expect(component.isDataValid()).toBeTrue();
               expect(component.isDataInvalid()).toBeFalse();
          });

          it('should return true for isDataValid when data is valid', () => {
               loanBrokerStoreService.data.set('ABCD');
               loanBrokerUtilService.validateData.and.returnValue(true);
               expect(component.isDataValid()).toBeTrue();
               expect(component.isDataInvalid()).toBeFalse();
          });

          it('should return false for isDataValid when data is invalid', () => {
               loanBrokerStoreService.data.set('A'.repeat(300));
               loanBrokerUtilService.validateData.and.returnValue(false);
               expect(component.isDataValid()).toBeFalse();
               expect(component.isDataInvalid()).toBeTrue();
          });
     });

     describe('getDataByteLength', () => {
          it('should return 0 for empty data', () => {
               loanBrokerStoreService.data.set('');
               expect(component.getDataByteLength()).toBe(0);
          });

          it('should return byte length for ASCII data', () => {
               loanBrokerStoreService.data.set('ABCD');
               expect(component.getDataByteLength()).toBe(4);
          });

          it('should return byte length for multi-byte data', () => {
               loanBrokerStoreService.data.set('€');
               expect(component.getDataByteLength()).toBe(3);
          });
     });

     describe('isDebtMaximumValid / isDebtMaximumInvalid', () => {
          it('should return true for isDebtMaximumValid when debtMaximum is empty', () => {
               loanBrokerStoreService.debtMaximum.set('');
               expect(component.isDebtMaximumValid()).toBeTrue();
               expect(component.isDebtMaximumInvalid()).toBeFalse();
          });

          it('should return true for isDebtMaximumValid when debtMaximum is valid', () => {
               loanBrokerStoreService.debtMaximum.set('1000');
               loanBrokerUtilService.validateDebtMaximum.and.returnValue(true);
               expect(component.isDebtMaximumValid()).toBeTrue();
               expect(component.isDebtMaximumInvalid()).toBeFalse();
          });

          it('should return false for isDebtMaximumValid when debtMaximum is invalid', () => {
               loanBrokerStoreService.debtMaximum.set('-1');
               loanBrokerUtilService.validateDebtMaximum.and.returnValue(false);
               expect(component.isDebtMaximumValid()).toBeFalse();
               expect(component.isDebtMaximumInvalid()).toBeTrue();
          });
     });

     describe('isDomainIdValid / isDomainIdInvalid', () => {
          it('should return true for isDomainIdValid when domainId is empty', () => {
               permissionedDomainStoreService.domainId.set('');
               expect(component.isDomainIdValid()).toBeTrue();
               expect(component.isDomainIdInvalid()).toBeFalse();
          });

          it('should return true for isDomainIdValid when domainId is valid', () => {
               permissionedDomainStoreService.domainId.set('domain-1');
               domainIdValidatorService.isDomainIdValid.and.returnValue(true);
               expect(component.isDomainIdValid()).toBeTrue();
               expect(component.isDomainIdInvalid()).toBeFalse();
          });

          it('should return false for isDomainIdValid when domainId is invalid', () => {
               permissionedDomainStoreService.domainId.set('invalid');
               domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);
               expect(component.isDomainIdValid()).toBeFalse();
               expect(component.isDomainIdInvalid()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Computed signals
     // ---------------------------------------------------------------------

     describe('selectedBrokerManagementFeeDisplay', () => {
          it('should return null when ManagementFeeRate is null', () => {
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, ManagementFeeRate: null });
               expect(component.selectedBrokerManagementFeeDisplay()).toBeNull();
          });

          it('should return fee / 1000 when ManagementFeeRate is set', () => {
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, ManagementFeeRate: 5000 });
               expect(component.selectedBrokerManagementFeeDisplay()).toBe(5);
          });
     });

     describe('selectedBrokerCoverRateMinimumDisplay', () => {
          it('should return null when CoverRateMinimum is null', () => {
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, CoverRateMinimum: null });
               expect(component.selectedBrokerCoverRateMinimumDisplay()).toBeNull();
          });

          it('should return rate / 1000 when CoverRateMinimum is set', () => {
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, CoverRateMinimum: 10000 });
               expect(component.selectedBrokerCoverRateMinimumDisplay()).toBe(10);
          });
     });

     describe('selectedBrokerCoverRateLiquidationDisplay', () => {
          it('should return null when CoverRateLiquidation is null', () => {
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, CoverRateLiquidation: null });
               expect(component.selectedBrokerCoverRateLiquidationDisplay()).toBeNull();
          });

          it('should return rate / 1000 when CoverRateLiquidation is set', () => {
               loanBrokerUtilService.getBrokerById.and.returnValue({ ...mockBroker, CoverRateLiquidation: 20000 });
               expect(component.selectedBrokerCoverRateLiquidationDisplay()).toBe(20);
          });
     });

     // ---------------------------------------------------------------------
     // hasChanges
     // ---------------------------------------------------------------------

     describe('hasChanges', () => {
          it('should return false when no field is set', () => {
               loanBrokerStoreService.data.set('');
               loanBrokerStoreService.managementFeeRate.set(null);
               loanBrokerStoreService.debtMaximum.set('');
               loanBrokerStoreService.coverRateMinimum.set(null);
               loanBrokerStoreService.coverRateLiquidation.set(null);
               expect(component.hasChanges()).toBeFalse();
          });

          it('should return true when data is set', () => {
               loanBrokerStoreService.data.set('ABCD');
               expect(component.hasChanges()).toBeTrue();
          });

          it('should return true when managementFeeRate is set', () => {
               loanBrokerStoreService.managementFeeRate.set(5000);
               expect(component.hasChanges()).toBeTrue();
          });

          it('should return true when debtMaximum is set', () => {
               loanBrokerStoreService.debtMaximum.set('1000');
               expect(component.hasChanges()).toBeTrue();
          });

          it('should return true when coverRateMinimum is set', () => {
               loanBrokerStoreService.coverRateMinimum.set(10000);
               expect(component.hasChanges()).toBeTrue();
          });

          it('should return true when coverRateLiquidation is set', () => {
               loanBrokerStoreService.coverRateLiquidation.set(20000);
               expect(component.hasChanges()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // canModifyBroker
     // ---------------------------------------------------------------------

     describe('canModifyBroker', () => {
          it('should return false when no broker selected', () => {
               loanBrokerStoreService.selectedBrokerId.set(null);
               expect(component.canModifyBroker()).toBeFalse();
          });

          it('should return false when no changes', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               loanBrokerStoreService.data.set('');
               loanBrokerStoreService.managementFeeRate.set(null);
               loanBrokerStoreService.debtMaximum.set('');
               loanBrokerStoreService.coverRateMinimum.set(null);
               loanBrokerStoreService.coverRateLiquidation.set(null);
               expect(component.canModifyBroker()).toBeFalse();
          });

          it('should return false when data is invalid', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               loanBrokerStoreService.data.set('A'.repeat(300));
               loanBrokerUtilService.validateData.and.returnValue(false);
               expect(component.canModifyBroker()).toBeFalse();
          });

          it('should return false when debtMaximum is invalid', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               loanBrokerStoreService.debtMaximum.set('-1');
               loanBrokerUtilService.validateDebtMaximum.and.returnValue(false);
               expect(component.canModifyBroker()).toBeFalse();
          });

          it('should return true when all conditions are met', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               loanBrokerStoreService.data.set('ABCD');
               loanBrokerUtilService.validateData.and.returnValue(true);
               loanBrokerUtilService.validateManagementFeeRate.and.returnValue(true);
               loanBrokerUtilService.validateDebtMaximum.and.returnValue(true);
               loanBrokerUtilService.validateCoverRatePair.and.returnValue(true);
               expect(component.canModifyBroker()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // validationErrorMessages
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

          it('should add "Please select a Loan Broker to modify." when touched and no selection', () => {
               component.onBrokerSelected(null);
               expect(component.validationErrorMessages()).toContain('Please select a Loan Broker to modify.');
          });

          it('should add "At least one field must be modified." when form dirty and no changes', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               (component as any).isFormDirty.set(true);
               expect(component.validationErrorMessages()).toContain('At least one field must be modified.');
          });

          it('should add "Data exceeds 256 bytes limit." when data touched and invalid', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               loanBrokerStoreService.data.set('A'.repeat(300));
               loanBrokerUtilService.validateData.and.returnValue(false);
               (component as any).isDataTouched.set(true);
               (component as any).isFormDirty.set(true);
               expect(component.validationErrorMessages()).toContain('Data exceeds 256 bytes limit.');
          });

          it('should add "Domain ID must contain an even number of hexadecimal characters." when domain invalid', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               permissionedDomainStoreService.domainId.set('invalid');
               domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);
               (component as any).isFormDirty.set(true);
               expect(component.validationErrorMessages()).toContain('Domain ID must contain an even number of hexadecimal characters.');
          });

          it('should add "Management Fee Rate must be between 0 and 10000." when fee touched and invalid', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               loanBrokerStoreService.managementFeeRate.set(20000);
               loanBrokerUtilService.validateManagementFeeRate.and.returnValue(false);
               (component as any).isFeeTouched.set(true);
               (component as any).isFormDirty.set(true);
               expect(component.validationErrorMessages()).toContain('Management Fee Rate must be between 0 and 10000.');
          });

          it('should add "Debt Maximum must be a non-negative value." when debt touched and invalid', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               loanBrokerStoreService.debtMaximum.set('-1');
               loanBrokerUtilService.validateDebtMaximum.and.returnValue(false);
               (component as any).isDebtTouched.set(true);
               (component as any).isFormDirty.set(true);
               expect(component.validationErrorMessages()).toContain('Debt Maximum must be a non-negative value.');
          });

          it('should add "Cover Rate Minimum and Cover Rate Liquidation must both be zero or both be non-zero." when cover rate touched and invalid', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               loanBrokerStoreService.coverRateMinimum.set(10000);
               loanBrokerStoreService.coverRateLiquidation.set(null);
               loanBrokerUtilService.validateCoverRatePair.and.returnValue(false);
               (component as any).isCoverRateTouched.set(true);
               (component as any).isFormDirty.set(true);
               expect(component.validationErrorMessages()).toContain('Cover Rate Minimum and Cover Rate Liquidation must both be zero or both be non-zero.');
          });
     });

     // ---------------------------------------------------------------------
     // hasValidationErrors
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
          it('should reset isBrokerSelectorTouched', () => {
               component.onBrokerSelected(null);
               component.resetValidationState();
               expect((component as any).isBrokerSelectorTouched()).toBeFalse();
          });

          it('should reset isFormDirty', () => {
               component.onBrokerSelected(null);
               component.resetValidationState();
               expect((component as any).isFormDirty()).toBeFalse();
          });

          it('should reset isDataTouched', () => {
               component.data = 'ABCD';
               component.resetValidationState();
               expect((component as any).isDataTouched()).toBeFalse();
          });

          it('should reset isDebtTouched', () => {
               component.debtMaximum = '1000';
               component.resetValidationState();
               expect((component as any).isDebtTouched()).toBeFalse();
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
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();

               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeTruthy();
          });

          it('should react to selectedBrokerId changes', () => {
               loanBrokerUtilService.selectedBrokerItem.and.returnValue(mockBrokerItem);
               loanBrokerStoreService.selectedBrokerId.set(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeNull();

               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.selected-option-card')).toBeTruthy();
          });

          it('should react to data changes', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               loanBrokerStoreService.data.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Data Value');

               loanBrokerStoreService.data.set('ABCD');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Data Value');
          });

          it('should react to domainId changes', () => {
               loanBrokerStoreService.selectedBrokerId.set('broker-1');
               permissionedDomainStoreService.domainId.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Selected Domain ID');

               permissionedDomainStoreService.domainId.set('domain-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Selected Domain ID');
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
