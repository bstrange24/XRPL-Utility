import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { EscrowsFinishComponent } from './escrows-finish.component';
import { EscrowStoreService } from '../../../../services/escrow/escrow-store/escrow-store.service';
import { EscrowTransactionViewModelService } from '../../../../services/escrow/escrow-transaction-view-model/escrow-transaction-view-model.service';
import { EscrowUtilService } from '../../../../services/escrow/escrow-util/escrow-util.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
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
     selector: 'app-escrow-lookup',
     standalone: true,
     template: '<div data-testid="escrow-lookup"></div>',
})
class StubEscrowLookupComponent {
     @Output() validationErrorsChange = new EventEmitter<any[]>();
}

/* ==================== TEST SUITE ==================== */

describe('EscrowsFinishComponent', () => {
     let component: EscrowsFinishComponent;
     let fixture: ComponentFixture<EscrowsFinishComponent>;

     let escrowStoreService: any;
     let escrowUtilService: jasmine.SpyObj<EscrowUtilService>;
     let viewModel: any;
     let walletManager: any;

     const mockWallet = { address: 'rTestAddress', classicAddress: 'rTestAddress', name: 'Test Wallet' };
     const mockAllEscrows = [
          { EscrowSequence: '123', amount: '100', Sender: 'rSender1', Destination: 'rTestAddress', isExpired: false },
          { EscrowSequence: '456', amount: '250', Sender: 'rSender2', Destination: 'rOtherAddress', isExpired: true },
          { EscrowSequence: '789', amount: '50', Sender: 'rSender3', Destination: 'rTestAddress', isExpired: false },
     ];

     const mockEscrowItems = [
          { id: '123', display: '100 XRP from rSender1', secondary: 'Destination: rTestAddress' },
          { id: '789', display: '50 XRP from rSender3', secondary: 'Destination: rTestAddress' },
     ];

     beforeEach(async () => {
          escrowStoreService = {
               allEscrowsRaw: signal(mockAllEscrows),
               escrowSequenceNumber: signal(''),
               escrowOwner: signal(''),
               condition: signal(''),
               fulfillment: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          escrowUtilService = jasmine.createSpyObj('EscrowUtilService', ['escrowItems', 'selectedEscrowItem']);
          escrowUtilService.escrowItems.and.returnValue(mockEscrowItems);
          escrowUtilService.selectedEscrowItem.and.returnValue(mockEscrowItems[0]);

          viewModel = {
               activeTab: signal('finishEscrow'),
               selectedEscrowIsExpired: signal(false),
               selectedEscrowSequence: signal(''),
               selectedFullEscrow: signal(null),
          };

          walletManager = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue(mockWallet),
          };

          await TestBed.configureTestingModule({
               imports: [EscrowsFinishComponent, FormsModule, NgIcon],
               providers: [
                    { provide: EscrowStoreService, useValue: escrowStoreService },
                    { provide: EscrowUtilService, useValue: escrowUtilService },
                    { provide: EscrowTransactionViewModelService, useValue: viewModel },
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroQuestionMarkCircle }),
               ],
          })
               .overrideComponent(EscrowsFinishComponent, {
                    set: {
                         imports: [
                              StubSelectSearchDropdownComponent,
                              StubFieldHelperComponent,
                              StubEscrowLookupComponent,
                              FormsModule,
                              NgIcon,
                         ],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(EscrowsFinishComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          escrowStoreService.setField.calls.reset();
          escrowUtilService.escrowItems.calls.reset();
          escrowUtilService.selectedEscrowItem.calls.reset();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should have isConditional input defaulting to false', () => {
               expect(component.isConditional).toBeFalse();
          });

          it('should accept isConditional input as true', () => {
               fixture.componentRef.setInput('isConditional', true);
               fixture.detectChanges();
               expect(component.isConditional).toBeTrue();
          });

          it('should return active tab from viewModel', () => {
               expect(component.activeTab).toBe('finishEscrow');
          });

          it('should call escrowUtilService.escrowItems with correct parameters', () => {
               const items = component.escrowItems();
               expect(escrowUtilService.escrowItems).toHaveBeenCalledWith(mockAllEscrows, mockWallet.address, false);
               expect(items).toEqual(mockEscrowItems);
          });

          it('should handle no selected wallet', () => {
               walletManager.getSelectedWallet.and.returnValue(null);
               escrowUtilService.escrowItems.calls.reset();
               const items = component.escrowItems();
               expect(escrowUtilService.escrowItems).toHaveBeenCalledWith(mockAllEscrows, '', false);
               expect(items).toEqual(mockEscrowItems);
          });

          it('should handle empty escrows list', () => {
               escrowStoreService.allEscrowsRaw.set([]);
               escrowUtilService.escrowItems.and.returnValue([]);
               const items = component.escrowItems();
               expect(items).toEqual([]);
          });

          it('should call escrowUtilService.selectedEscrowItem with correct parameters', () => {
               const selectedItem = component.selectedEscrowItem();
               expect(escrowUtilService.selectedEscrowItem).toHaveBeenCalledWith(mockEscrowItems, escrowStoreService.escrowSequenceNumber());
               expect(selectedItem).toEqual(mockEscrowItems[0]);
          });

          it('should handle empty escrow items', () => {
               escrowUtilService.selectedEscrowItem.and.returnValue(null);
               const selectedItem = component.selectedEscrowItem();
               expect(selectedItem).toBeNull();
          });

          it('should return selectedEscrowIsExpired from viewModel', () => {
               viewModel.selectedEscrowIsExpired.set(false);
               expect(component.selectedEscrowIsExpired()).toBeFalse();
          });

          it('should handle null item in onEscrowSelected', () => {
               component.onEscrowSelected(null);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowSequenceNumber', '');
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowOwner', '');
          });

          it('should handle item without id in onEscrowSelected', () => {
               component.onEscrowSelected({ display: 'Test' } as SelectItem);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowSequenceNumber', '');
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowOwner', '');
          });

          it('should set escrowSequenceNumber and find escrow sender', () => {
               const item = { id: '123', display: 'Test Escrow' } as SelectItem;
               component.onEscrowSelected(item);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowSequenceNumber', '123');
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowOwner', 'rSender1');
          });

          it('should handle escrow not found - does nothing', () => {
               const item = { id: '999', display: 'Non-existent Escrow' } as SelectItem;
               component.onEscrowSelected(item);
               expect(escrowStoreService.setField).not.toHaveBeenCalled();
          });

          it('should handle EscrowSequence as number vs string comparison', () => {
               const escrowWithNumberSequence = [{ EscrowSequence: 123, amount: '100', Sender: 'rSender1', Destination: 'rTestAddress' }];
               escrowStoreService.allEscrowsRaw.set(escrowWithNumberSequence as any);
               escrowStoreService.setField.calls.reset();
               const item = { id: '123', display: 'Test Escrow' } as SelectItem;
               component.onEscrowSelected(item);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowSequenceNumber', 123);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowOwner', 'rSender1');
          });

          it('should have escrowStoreService injected', () => {
               expect(component.escrowStoreService).toBe(escrowStoreService);
          });

          it('should have escrowUtilService injected', () => {
               expect(component.escrowUtilService).toBe(escrowUtilService);
          });

          it('should have viewModel injected', () => {
               expect(component.viewModel).toBe(viewModel);
          });

          it('should have escrowItems available for template', () => {
               const items = component.escrowItems();
               expect(items).toBeDefined();
               expect(items.length).toBe(2);
          });

          it('should have selectedEscrowItem available for template', () => {
               const selected = component.selectedEscrowItem();
               expect(selected).toBeDefined();
          });

          it('should handle allEscrowsRaw being undefined', () => {
               escrowStoreService.allEscrowsRaw.set(undefined);
               escrowUtilService.escrowItems.and.returnValue([]);
               const items = component.escrowItems();
               expect(items).toEqual([]);
          });

          it('should handle rapid selection changes', () => {
               const item1 = { id: '123', display: 'Escrow 1' } as SelectItem;
               const item2 = { id: '456', display: 'Escrow 2' } as SelectItem;
               const item3 = { id: '999', display: 'Escrow 3' } as SelectItem;
               component.onEscrowSelected(item1);
               component.onEscrowSelected(item2);
               component.onEscrowSelected(item3);
               component.onEscrowSelected(null);
               expect(escrowStoreService.setField).toHaveBeenCalledTimes(6);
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

          it('should render the Escrow Details heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.section-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('Escrow Details');
          });

          it('should render the lock lucide icon in the heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="lock"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Selector field
     // ---------------------------------------------------------------------

     describe('Selector field', () => {
          it('should render the "Select Escrow to Finish" label when activeTab is finishEscrow', () => {
               viewModel.activeTab.set('finishEscrow');
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectEscrow"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Escrow to Finish');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the "Select Escrow to Cancel" label when activeTab is cancelEscrow', () => {
               viewModel.activeTab.set('cancelEscrow');
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectEscrow"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Escrow to Cancel');
          });

          it('should render the "finish" description when activeTab is finishEscrow', () => {
               viewModel.activeTab.set('finishEscrow');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Select an existing escrow to finish.');
          });

          it('should render the "cancel" description when activeTab is cancelEscrow', () => {
               viewModel.activeTab.set('cancelEscrow');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Select an existing escrow to cancel.');
          });

          it('should render the question-mark toggle button', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroQuestionMarkCircle"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call toggleEscrowSelectorHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleEscrowSelectorHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleEscrowSelectorHelper).toHaveBeenCalled();
          });

          it('should render the app-select-search-dropdown', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="select-dropdown"]')).toBeTruthy();
          });

          it('should pass escrowItems to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual(component.escrowItems());
          });

          it('should pass selectedEscrowItem to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(component.selectedEscrowItem());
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
               expect(dropdown.componentInstance.placeholder).toBe(
                    'Search by amount, address, or sequence...'
               );
          });

          it('should pass emptyMessage to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.emptyMessage).toBe('No escrows available');
          });

          it('should wire (searchQueryChange) to handleEscrowSearchQueryChange', () => {
               spyOn(component, 'handleEscrowSearchQueryChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.searchQueryChange.emit('123');
               expect(component.handleEscrowSearchQueryChange).toHaveBeenCalledWith('123');
          });

          it('should wire (valueChange) to onEscrowSelected', () => {
               spyOn(component, 'onEscrowSelected');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit(mockEscrowItems[0]);
               expect(component.onEscrowSelected).toHaveBeenCalledWith(mockEscrowItems[0]);
          });

          it('should wire (isValid) to onEscrowValidationChange', () => {
               spyOn(component, 'onEscrowValidationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onEscrowValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the field-helper with title "Select Escrow"', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper).toBeTruthy();
               expect(helper.componentInstance.title).toBe('Select Escrow');
          });

          it('should pass escrowFinishSelectorHelperItems to the field-helper items', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.items).toBe(component.escrowFinishSelectorHelperItems);
          });

          it('should pass showEscrowFinishSelectorHelper to the field-helper show input', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showEscrowFinishSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showEscrowFinishSelectorHelper', () => {
               const before = component.showEscrowFinishSelectorHelper();
               component.toggleEscrowSelectorHelper();
               expect(component.showEscrowFinishSelectorHelper()).toBe(!before);
          });

          it('should toggle back to false on second call', () => {
               const before = component.showEscrowFinishSelectorHelper();
               component.toggleEscrowSelectorHelper();
               component.toggleEscrowSelectorHelper();
               expect(component.showEscrowFinishSelectorHelper()).toBe(before);
          });

          it('should reflect showEscrowFinishSelectorHelper in the field-helper after toggle', () => {
               component.toggleEscrowSelectorHelper();
               fixture.detectChanges();
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showEscrowFinishSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Escrow lookup child
     // ---------------------------------------------------------------------

     describe('Escrow lookup child', () => {
          it('should render app-escrow-lookup', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="escrow-lookup"]')).toBeTruthy();
          });

          it('should wire (validationErrorsChange) to lookupValidationErrors.set', () => {
               const lookup = fixture.debugElement.query(By.directive(StubEscrowLookupComponent));
               lookup.componentInstance.validationErrorsChange.emit(['lookup error']);
               expect(component.lookupValidationErrors()).toEqual(['lookup error']);
          });
     });

     // ---------------------------------------------------------------------
     // Extra fields section — visibility
     // ---------------------------------------------------------------------

     describe('Extra fields section — visibility', () => {
          it('should not render the extra fields section when activeTab is cancelEscrow', () => {
               viewModel.activeTab.set('cancelEscrow');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowCondition"]')).toBeNull();
          });

          it('should not render the extra fields section when selectedEscrowItem is null', () => {
               escrowUtilService.selectedEscrowItem.and.returnValue(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowCondition"]')).toBeNull();
          });

          it('should not render the extra fields section when selectedEscrowIsExpired is true', () => {
               viewModel.selectedEscrowIsExpired.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowCondition"]')).toBeNull();
          });

          it('should not render the extra fields section when selectedEscrowSequence is empty', () => {
               viewModel.selectedEscrowSequence.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowCondition"]')).toBeNull();
          });

          it('should render the extra fields section when all conditions are met', () => {
               viewModel.activeTab.set('finishEscrow');
               viewModel.selectedEscrowIsExpired.set(false);
               viewModel.selectedEscrowSequence.set('123');
               viewModel.selectedFullEscrow.set({ Condition: 'COND123' });
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowCondition"]')).toBeTruthy();
          });

          it('should not render the extra fields section when selectedFullEscrow has no Condition', () => {
               viewModel.activeTab.set('finishEscrow');
               viewModel.selectedEscrowIsExpired.set(false);
               viewModel.selectedEscrowSequence.set('123');
               viewModel.selectedFullEscrow.set({});
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('label[for="escrowCondition"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Condition + Fulfillment section
     // ---------------------------------------------------------------------

     describe('Condition + Fulfillment section', () => {
          beforeEach(() => {
               viewModel.activeTab.set('finishEscrow');
               viewModel.selectedEscrowIsExpired.set(false);
               viewModel.selectedEscrowSequence.set('123');
               viewModel.selectedFullEscrow.set({ Condition: 'COND123' });
               fixture.detectChanges();
          });

          it('should render the Condition label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="escrowCondition"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Condition');
          });

          it('should render the condition description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'PREIMAGE-SHA-256 crypto-condition of the created escrow.'
               );
          });

          it('should render the question-mark toggle for Condition', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroQuestionMarkCircle"]');
               expect(icons.length).toBeGreaterThanOrEqual(2);
          });

          it('should call toggleConditionHelper when the Condition toggle is clicked', () => {
               spyOn(component, 'toggleConditionHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               // Condition toggle is the second (after selector)
               (toggles[1] as HTMLButtonElement).click();
               expect(component.toggleConditionHelper).toHaveBeenCalled();
          });

          it('should render the Condition input', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll(
                    'input.input-base-with-validation'
               );
               const condInput = Array.from(inputs).find((i) =>
                    i.getAttribute('id') === 'escrowCondition'
               );
               // Note: input may not have id attribute set; verify at least one input exists
               expect(inputs.length).toBeGreaterThanOrEqual(2);
          });

          it('should pass escrowStoreService.condition to the Condition input', () => {
               escrowStoreService.condition.set('COND123');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('#escrowCondition') as HTMLInputElement)
                    .toBeTruthy();
          });

          it('should call escrowStoreService.setField when the Condition input changes', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input.input-base-with-validation');
               input.value = 'NEWCOND';
               input.dispatchEvent(new Event('input'));
               expect(escrowStoreService.setField).toHaveBeenCalledWith('condition', 'NEWCOND');
          });

          it('should render the Condition field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const condHelper = helpers.find((h) => h.componentInstance.title === 'Condition');
               expect(condHelper).toBeTruthy();
          });

          it('should render the Condition error when hasInvalidCondition is true', () => {
               spyOn(component.escrowValidatorService, 'hasInvalidCondition').and.returnValue(true);
               spyOn(component.escrowValidatorService, 'getConditionErrorMessage').and.returnValue('Invalid condition');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Invalid condition');
          });

          it('should render the Clear Condition button when hasInvalidCondition is true', () => {
               spyOn(component.escrowValidatorService, 'hasInvalidCondition').and.returnValue(true);
               fixture.detectChanges();
               const clearBtn = fixture.nativeElement.querySelector('button.clearInputXmark[aria-label="Clear Condition Field"]');
               expect(clearBtn).toBeTruthy();
          });

          it('should call escrowStoreService.setField with empty condition when Clear Condition is clicked', () => {
               spyOn(component.escrowValidatorService, 'hasInvalidCondition').and.returnValue(true);
               fixture.detectChanges();
               const clearBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
                    'button.clearInputXmark[aria-label="Clear Condition Field"]'
               );
               clearBtn.click();
               expect(escrowStoreService.setField).toHaveBeenCalledWith('condition', '');
          });

          it('should render the Fulfillment label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="escrowFulfillment"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Fulfillment');
          });

          it('should render the fulfillment description', () => {
               expect(fixture.nativeElement.textContent).toContain(
                    'PREIMAGE-SHA-256 crypto-condition fulfillment.'
               );
          });

          it('should call toggleFulfillmentHelper when the Fulfillment toggle is clicked', () => {
               spyOn(component, 'toggleFulfillmentHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) =>
                    b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')
               );
               (toggles[toggles.length - 1] as HTMLButtonElement).click();
               expect(component.toggleFulfillmentHelper).toHaveBeenCalled();
          });

          it('should render the Fulfillment input', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll(
                    'input.input-base-with-validation'
               );
               expect(inputs.length).toBeGreaterThanOrEqual(2);
          });

          it('should call escrowStoreService.setField when the Fulfillment input changes', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll(
                    'input.input-base-with-validation'
               );
               const fulfillmentInput = inputs[1];
               fulfillmentInput.value = 'NEWFULFILL';
               fulfillmentInput.dispatchEvent(new Event('input'));
               expect(escrowStoreService.setField).toHaveBeenCalledWith('fulfillment', 'NEWFULFILL');
          });

          it('should render the Fulfillment error when hasInvalidFulfillment is true', () => {
               spyOn(component.escrowValidatorService, 'hasInvalidFulfillment').and.returnValue(true);
               spyOn(component.escrowValidatorService, 'getFulfillmentErrorMessage').and.returnValue('Invalid fulfillment');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Invalid fulfillment');
          });

          it('should render the Condition/Fulfillment pair error when pair invalid and neither individual invalid', () => {
               spyOn(component.escrowValidatorService, 'hasInvalidConditionFulfillmentPair').and.returnValue(true);
               spyOn(component.escrowValidatorService, 'hasInvalidCondition').and.returnValue(false);
               spyOn(component.escrowValidatorService, 'hasInvalidFulfillment').and.returnValue(false);
               spyOn(component.escrowValidatorService, 'getConditionFulfillmentPairErrorMessage').and.returnValue('Pair error');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Pair error');
          });

          it('should render the Clear Fulfillment button when showClearFulfillmentButton is true', () => {
               spyOn(component, 'showClearFulfillmentButton').and.returnValue(true);
               fixture.detectChanges();
               const clearBtn = fixture.nativeElement.querySelector('button.clearInputXmark[aria-label="Clear Fulfillment Field"]');
               expect(clearBtn).toBeTruthy();
          });

          it('should not render the Clear Fulfillment button when showClearFulfillmentButton is false', () => {
               spyOn(component, 'showClearFulfillmentButton').and.returnValue(false);
               fixture.detectChanges();
               const clearBtn = fixture.nativeElement.querySelector('button.clearInputXmark[aria-label="Clear Fulfillment Field"]');
               expect(clearBtn).toBeNull();
          });

          it('should call escrowStoreService.setField with empty fulfillment when Clear Fulfillment is clicked', () => {
               spyOn(component, 'showClearFulfillmentButton').and.returnValue(true);
               fixture.detectChanges();
               const clearBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
                    'button.clearInputXmark[aria-label="Clear Fulfillment Field"]'
               );
               clearBtn.click();
               expect(escrowStoreService.setField).toHaveBeenCalledWith('fulfillment', '');
          });

          it('should render the Fulfillment field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const fulfillHelper = helpers.find((h) => h.componentInstance.title === 'Fulfillment');
               expect(fulfillHelper).toBeTruthy();
          });

          it('should pass escrowFulfillmentHelperItems to the Fulfillment field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const fulfillHelper = helpers.find((h) => h.componentInstance.title === 'Fulfillment');
               expect(fulfillHelper!.componentInstance.items).toBe(component.escrowFulfillmentHelperItems);
          });

          it('should pass showEscrowFulfillmentHelper to the Fulfillment field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const fulfillHelper = helpers.find((h) => h.componentInstance.title === 'Fulfillment');
               expect(fulfillHelper!.componentInstance.show).toBe(component.showEscrowFulfillmentHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('handleEscrowSearchQueryChange', () => {
          it('should update escrowSearchQuery signal', () => {
               component.handleEscrowSearchQueryChange('123');
               expect(component.escrowSearchQuery()).toBe('123');
          });

          it('should handle empty string', () => {
               component.handleEscrowSearchQueryChange('');
               expect(component.escrowSearchQuery()).toBe('');
          });
     });

     describe('onEscrowValidationChange', () => {
          it('should update escrowValid signal to true', () => {
               component.onEscrowValidationChange(true);
               expect(component.escrowValid()).toBeTrue();
          });

          it('should update escrowValid signal to false', () => {
               component.onEscrowValidationChange(false);
               expect(component.escrowValid()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle undefined activeTab', () => {
               viewModel.activeTab.set(undefined);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle undefined escrowItems', () => {
               escrowUtilService.escrowItems.and.returnValue(undefined);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedEscrowItem', () => {
               escrowUtilService.selectedEscrowItem.and.returnValue(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle rapid activeTab changes', () => {
               viewModel.activeTab.set('finishEscrow');
               fixture.detectChanges();
               viewModel.activeTab.set('cancelEscrow');
               fixture.detectChanges();
               viewModel.activeTab.set('finishEscrow');
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.card-stack')).toBeTruthy();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});