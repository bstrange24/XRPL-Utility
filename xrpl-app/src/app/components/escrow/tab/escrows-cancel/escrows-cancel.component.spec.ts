import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { EscrowsCancelComponent } from './escrows-cancel.component';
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
     template: '<div data-testid="select-dropdown" [attr.data-placeholder]="placeholder" [attr.data-empty]="emptyMessage" [attr.data-mode]="optionCardMode"></div>',
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() optionCardMode: any;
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

@Component({
     selector: 'app-error-message',
     standalone: true,
     template: '<div data-testid="error-message">{{ errorMessage }}</div>',
})
class StubErrorMessageComponent {
     @Input() errorMessage: any;
}

/* ==================== TEST SUITE ==================== */

describe('EscrowsCancelComponent', () => {
     let component: EscrowsCancelComponent;
     let fixture: ComponentFixture<EscrowsCancelComponent>;

     let escrowStoreService: any;
     let escrowUtilService: jasmine.SpyObj<EscrowUtilService>;
     let viewModel: any;
     let walletManager: any;

     const mockWallet = { address: 'rTestAddress', classicAddress: 'rTestAddress', name: 'Test Wallet' };
     const mockAllEscrows = [
          { EscrowSequence: '123', amount: '100', Sender: 'rTestAddress', Destination: 'rDest1', isExpired: false },
          { EscrowSequence: '456', amount: '250', Sender: 'rOtherAddress', Destination: 'rDest2', isExpired: true },
          { EscrowSequence: '789', amount: '50', Sender: 'rTestAddress', Destination: 'rDest3', isExpired: false },
     ];

     const mockEscrowItems = [
          { id: '123', display: '100 XRP to rDest1', secondary: 'Sender: rTestAddress' },
          { id: '789', display: '50 XRP to rDest3', secondary: 'Sender: rTestAddress' },
     ];

     beforeEach(async () => {
          escrowStoreService = {
               allEscrowsRaw: signal(mockAllEscrows),
               escrowSequenceNumber: signal(''),
               escrowOwner: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          escrowUtilService = jasmine.createSpyObj('EscrowUtilService', ['escrowItems', 'selectedEscrowItem']);
          escrowUtilService.escrowItems.and.returnValue(mockEscrowItems);
          escrowUtilService.selectedEscrowItem.and.returnValue(mockEscrowItems[0]);

          viewModel = {
               activeTab: signal('cancelEscrow'),
               selectedEscrowIsExpired: signal(false),
          };

          walletManager = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue(mockWallet),
          };

          await TestBed.configureTestingModule({
               imports: [EscrowsCancelComponent, NgIcon],
               providers: [
                    { provide: EscrowStoreService, useValue: escrowStoreService },
                    { provide: EscrowUtilService, useValue: escrowUtilService },
                    { provide: EscrowTransactionViewModelService, useValue: viewModel },
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroQuestionMarkCircle }),
               ],
          })
               .overrideComponent(EscrowsCancelComponent, {
                    set: {
                         imports: [
                              StubSelectSearchDropdownComponent,
                              StubFieldHelperComponent,
                              StubEscrowLookupComponent,
                              StubErrorMessageComponent,
                              NgIcon,
                         ],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(EscrowsCancelComponent);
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

          it('should accept isConditional input as false', () => {
               fixture.componentRef.setInput('isConditional', false);
               fixture.detectChanges();
               expect(component.isConditional).toBeFalse();
          });

          it('should return active tab from viewModel', () => {
               expect(component.activeTab).toBe('cancelEscrow');
          });

          it('should call escrowUtilService.escrowItems with correct parameters', () => {
               const items = component.escrowItems();
               expect(escrowUtilService.escrowItems).toHaveBeenCalledWith(mockAllEscrows, mockWallet.address, true);
               expect(items).toEqual(mockEscrowItems);
          });

          it('should handle no selected wallet', () => {
               walletManager.getSelectedWallet.and.returnValue(null);
               escrowUtilService.escrowItems.calls.reset();
               const items = component.escrowItems();
               expect(escrowUtilService.escrowItems).toHaveBeenCalledWith(mockAllEscrows, '', true);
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

          it('should set escrowSequenceNumber and find escrow owner', () => {
               const item = { id: '123', display: 'Test Escrow' } as SelectItem;
               component.onEscrowSelected(item);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowSequenceNumber', '123');
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowOwner', 'rTestAddress');
          });

          it('should handle escrow not found in allEscrowsRaw', () => {
               const item = { id: '999', display: 'Non-existent Escrow' } as SelectItem;
               component.onEscrowSelected(item);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowSequenceNumber', '999');
               const escrowOwnerCalls = escrowStoreService.setField.calls.allArgs().filter((args: string[]) => args[0] === 'escrowOwner');
               expect(escrowOwnerCalls.length).toBe(0);
          });

          it('should handle EscrowSequence as number vs string comparison', () => {
               const escrowWithNumberSequence = [{ EscrowSequence: 123, amount: '100', Sender: 'rTestAddress' }];
               escrowStoreService.allEscrowsRaw.set(escrowWithNumberSequence as any);
               const item = { id: '123', display: 'Test Escrow' } as SelectItem;
               component.onEscrowSelected(item);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowSequenceNumber', '123');
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowOwner', 'rTestAddress');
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

          it('should have isConditional available for template', () => {
               expect(component.isConditional).toBeDefined();
          });

          it('should handle allEscrowsRaw being undefined', () => {
               escrowStoreService.allEscrowsRaw.set(undefined);
               escrowUtilService.escrowItems.and.returnValue([]);
               const items = component.escrowItems();
               expect(items).toEqual([]);
          });

          it('should handle escrow with missing Sender property', () => {
               const escrowWithoutSender = [{ EscrowSequence: '123', amount: '100' }];
               escrowStoreService.allEscrowsRaw.set(escrowWithoutSender as any);
               const item = { id: '123', display: 'Test Escrow' } as SelectItem;
               component.onEscrowSelected(item);
               expect(escrowStoreService.setField).toHaveBeenCalledWith('escrowSequenceNumber', '123');
          });

          it('should handle rapid selection changes', () => {
               const item1 = { id: '123', display: 'Escrow 1' } as SelectItem;
               const item2 = { id: '456', display: 'Escrow 2' } as SelectItem;
               component.onEscrowSelected(item1);
               component.onEscrowSelected(item2);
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

          it('should render the stack container', () => {
               expect(fixture.nativeElement.querySelector('.stack')).toBeTruthy();
          });

          it('should render the Escrow Details heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.section-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('Escrow Details');
          });

          it('should render the lock lucide icon in the heading', () => {
               const icon = fixture.nativeElement.querySelector(
                    '.section-heading lucide-icon[name="lock"]'
               );
               expect(icon).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Selector field
     // ---------------------------------------------------------------------

     describe('Selector field', () => {
          it('should render the "Select Escrow to Cancel" label when activeTab is cancelEscrow', () => {
               viewModel.activeTab.set('cancelEscrow');
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectEscrow"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Escrow to Cancel');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the "Select Escrow to Finish" label when activeTab is finishEscrow', () => {
               viewModel.activeTab.set('finishEscrow');
               fixture.detectChanges();
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectEscrow"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Escrow to Finish');
          });

          it('should render the "cancel" description when activeTab is cancelEscrow', () => {
               viewModel.activeTab.set('cancelEscrow');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Select an existing escrow to cancel.');
          });

          it('should render the "finish" description when activeTab is finishEscrow', () => {
               viewModel.activeTab.set('finishEscrow');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Select an existing escrow to finish.');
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
               expect(dropdown.componentInstance.items).toEqual(component.viewModel.escrowItems());
          });

          it('should pass selectedEscrowItem to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(component.viewModel.selectedEscrowItem());
          });

          it('should pass optionCardMode=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.optionCardMode).toBeTrue();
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

          it('should pass escrowSelectorHelperItems to the field-helper items', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.items).toBe(component.escrowSelectorHelperItems);
          });

          it('should pass showEscrowSelectorHelper to the field-helper show input', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showEscrowSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showEscrowSelectorHelper', () => {
               const before = component.showEscrowSelectorHelper();
               component.toggleEscrowSelectorHelper();
               expect(component.showEscrowSelectorHelper()).toBe(!before);
          });

          it('should toggle back to false on second call', () => {
               const before = component.showEscrowSelectorHelper();
               component.toggleEscrowSelectorHelper();
               component.toggleEscrowSelectorHelper();
               expect(component.showEscrowSelectorHelper()).toBe(before);
          });

          it('should reflect showEscrowSelectorHelper in the field-helper after toggle', () => {
               component.toggleEscrowSelectorHelper();
               fixture.detectChanges();
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showEscrowSelectorHelper());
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
     // Expired warning
     // ---------------------------------------------------------------------

     describe('Expired warning', () => {
          it('should not render app-error-message when selectedEscrowIsExpired is false', () => {
               viewModel.selectedEscrowIsExpired.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="error-message"]')).toBeNull();
          });

          it('should render app-error-message when activeTab is cancelEscrow and expired', () => {
               viewModel.activeTab.set('cancelEscrow');
               viewModel.selectedEscrowIsExpired.set(true);
               fixture.detectChanges();
               const err = fixture.nativeElement.querySelector('[data-testid="error-message"]');
               expect(err).toBeTruthy();
               expect(err.textContent).toContain(
                    'This escrow has expired and can only be cancelled.'
               );
          });

          it('should render the "cannot be finished" suffix when activeTab is finishEscrow and expired', () => {
               viewModel.activeTab.set('finishEscrow');
               viewModel.selectedEscrowIsExpired.set(true);
               fixture.detectChanges();
               const err = fixture.nativeElement.querySelector('[data-testid="error-message"]');
               expect(err.textContent).toContain(
                    'This escrow has expired and can only be cancelled. and cannot be finished.'
               );
          });

          it('should not render app-error-message when activeTab is createEscrow even if expired', () => {
               viewModel.activeTab.set('createEscrow');
               viewModel.selectedEscrowIsExpired.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="error-message"]')).toBeNull();
          });

          it('should hide the error message when selectedEscrowIsExpired flips to false', () => {
               viewModel.activeTab.set('cancelEscrow');
               viewModel.selectedEscrowIsExpired.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="error-message"]')).toBeTruthy();

               viewModel.selectedEscrowIsExpired.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="error-message"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('handleEscrowSearchQueryChange', () => {
          it('should update escrowSearchQuery signal', () => {
               component.handleEscrowSearchQueryChange('123');
               expect((component as any).escrowSearchQuery()).toBe('123');
          });

          it('should handle empty string', () => {
               component.handleEscrowSearchQueryChange('');
               expect((component as any).escrowSearchQuery()).toBe('');
          });
     });

     describe('onEscrowValidationChange', () => {
          it('should update escrowValid signal to true', () => {
               component.onEscrowValidationChange(true);
               expect((component as any).isEscrowValid()).toBeTrue();
          });

          it('should update escrowValid signal to false', () => {
               component.onEscrowValidationChange(false);
               expect((component as any).isEscrowValid()).toBeFalse();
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
               escrowUtilService.escrowItems.and.returnValue(undefined as unknown as any[]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedEscrowItem', () => {
               escrowUtilService.selectedEscrowItem.and.returnValue(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});