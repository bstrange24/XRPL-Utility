import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { ChecksCancelComponent } from './checks-cancel.component';
import { ChecksTransactionViewModelService } from '../../../../services/checks/checks-transaction-view-model/checks-transaction-view-model.service';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroQuestionMarkCircle } from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: '<div data-testid="select-dropdown" [attr.data-placeholder]="placeholder" [attr.data-empty]="emptyMessage" [attr.data-reset]="resetTrigger" [attr.data-mode]="optionCardMode"></div>',
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() resetTrigger: any;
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
     selector: 'app-error-message',
     standalone: true,
     template: '<div data-testid="error-message">{{ errorMessage }}</div>',
})
class StubErrorMessageComponent {
     @Input() errorMessage: any;
}

/* ==================== TEST SUITE ==================== */

describe('ChecksCancelComponent', () => {
     let component: ChecksCancelComponent;
     let fixture: ComponentFixture<ChecksCancelComponent>;
     let checksTransactionViewModelService: any;

     const mockCheckItems = [
          { id: 'check123', display: '100 XRP - To rDestination', secondary: 'Created: 2024-01-01' },
          { id: 'check456', display: '250 USD - To rDestination2', secondary: 'Created: 2024-01-02' },
     ] as SelectItem[];

     beforeEach(async () => {
          checksTransactionViewModelService = {
               activeTab: signal('cancelCheck'),
               checkItems: signal(mockCheckItems),
               filteredCheckIds: signal<string[]>(['check123', 'check456']),
               selectedCheckItem: signal<SelectItem | null>(null),
               selectedCheckIsExpired: signal(false),
               explorerLinks: signal(null),
               infoData: signal(null),
               checkIdDisplay: signal(''),
               checkIdInputDisplay: signal(''),
          };

          await TestBed.configureTestingModule({
               imports: [ChecksCancelComponent, NgIcon],
               providers: [{ provide: ChecksTransactionViewModelService, useValue: checksTransactionViewModelService }, { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }, provideIcons({ heroQuestionMarkCircle })],
          })
               .overrideComponent(ChecksCancelComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubFieldHelperComponent, StubErrorMessageComponent, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(ChecksCancelComponent);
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

          it('should have checkItems emitter', () => {
               expect(component.checkItems).toBeDefined();
               expect(component.checkItems.emit).toBeDefined();
          });

          it('should emit checkItems when called', () => {
               spyOn(component.checkItems, 'emit');
               component.checkItems.emit(mockCheckItems[0]);
               expect(component.checkItems.emit).toHaveBeenCalledWith(mockCheckItems[0]);
          });

          it('should emit null for checkItems', () => {
               spyOn(component.checkItems, 'emit');
               component.checkItems.emit(null);
               expect(component.checkItems.emit).toHaveBeenCalledWith(null);
          });

          it('should have checkSelected emitter', () => {
               expect(component.checkSelected).toBeDefined();
               expect(component.checkSelected.emit).toBeDefined();
          });

          it('should emit checkSelected when called', () => {
               spyOn(component.checkSelected, 'emit');
               component.checkSelected.emit(mockCheckItems[1]);
               expect(component.checkSelected.emit).toHaveBeenCalledWith(mockCheckItems[1]);
          });

          it('should emit null for checkSelected', () => {
               spyOn(component.checkSelected, 'emit');
               component.checkSelected.emit(null);
               expect(component.checkSelected.emit).toHaveBeenCalledWith(null);
          });

          it('should have selectedCheckItem emitter', () => {
               expect(component.selectedCheckItem).toBeDefined();
               expect(component.selectedCheckItem.emit).toBeDefined();
          });

          it('should emit selectedCheckItem when called', () => {
               spyOn(component.selectedCheckItem, 'emit');
               component.selectedCheckItem.emit(mockCheckItems[0]);
               expect(component.selectedCheckItem.emit).toHaveBeenCalledWith(mockCheckItems[0]);
          });

          it('should emit null for selectedCheckItem', () => {
               spyOn(component.selectedCheckItem, 'emit');
               component.selectedCheckItem.emit(null);
               expect(component.selectedCheckItem.emit).toHaveBeenCalledWith(null);
          });

          it('should have the checks view model injected', () => {
               expect(component.viewModel).toBe(checksTransactionViewModelService);
          });

          it('should have access to checkItems signal', () => {
               expect(component.viewModel.checkItems()).toEqual(mockCheckItems);
          });

          it('should have access to selectedCheckItem signal', () => {
               expect(component.viewModel.selectedCheckItem()).toBeNull();
          });

          it('should have access to selectedCheckIsExpired signal', () => {
               expect(component.viewModel.selectedCheckIsExpired()).toBeFalse();
          });

          it('should have access to activeTab signal', () => {
               expect(component.viewModel.activeTab()).toBe('cancelCheck');
          });

          it('should have access to explorerLinks signal', () => {
               expect(component.viewModel.explorerLinks()).toBeNull();
          });

          it('should have access to infoData signal', () => {
               expect(component.viewModel.infoData()).toBeNull();
          });

          it('should have checkItems signal available for template binding', () => {
               const items = component.viewModel.checkItems();
               expect(items.length).toBe(2);
          });

          it('should have selectedCheckItem signal available for template', () => {
               expect(component.viewModel.selectedCheckItem()).toBeNull();
          });

          it('should handle check selection through checkSelected output', () => {
               const spy = spyOn(component.checkSelected, 'emit');
               component.checkSelected.emit(mockCheckItems[0]);
               expect(spy).toHaveBeenCalledWith(mockCheckItems[0]);
          });

          it('should handle check selection through selectedCheckItem output', () => {
               const spy = spyOn(component.selectedCheckItem, 'emit');
               component.selectedCheckItem.emit(mockCheckItems[1]);
               expect(spy).toHaveBeenCalledWith(mockCheckItems[1]);
          });

          it('should handle multiple selection events', () => {
               const spy = spyOn(component.checkSelected, 'emit');
               component.checkSelected.emit(mockCheckItems[0]);
               component.checkSelected.emit(mockCheckItems[1]);
               expect(spy).toHaveBeenCalledTimes(2);
          });

          it('should initialize with default values', () => {
               expect(component).toBeDefined();
          });

          it('should maintain component state between change detection cycles', () => {
               fixture.detectChanges();
               expect(component).toBeTruthy();
               fixture.detectChanges();
               expect(component).toBeTruthy();
          });

          it('should handle empty check items list', () => {
               checksTransactionViewModelService.checkItems.set([]);
               expect(component.viewModel.checkItems()).toEqual([]);
          });

          it('should handle undefined selectedCheckItem', () => {
               expect(component.viewModel.selectedCheckItem()).toBeNull();
          });

          it('should handle undefined check items gracefully', () => {
               checksTransactionViewModelService.checkItems.set(undefined);
               expect(component.viewModel.checkItems()).toBeUndefined();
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

          it('should render the Check Details heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.section-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('Check Details');
          });

          it('should render the file-check lucide icon in the heading', () => {
               const icon = fixture.nativeElement.querySelector('.section-heading lucide-icon[name="file-check"]');
               expect(icon).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Check selector field
     // ---------------------------------------------------------------------

     describe('Check selector field', () => {
          it('should render the Select Check to Cancel label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectCheckToCancel"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select Check to Cancel');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the check description text', () => {
               expect(fixture.nativeElement.textContent).toContain('Check ID generated when the check was created.');
          });

          it('should render the check selector helper toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               expect(buttons.length).toBeGreaterThanOrEqual(1);
               expect(buttons[0].querySelector('ng-icon[name="heroQuestionMarkCircle"]')).toBeTruthy();
          });

          it('should call toggleCheckSelectorHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleCheckSelectorHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               (buttons[0] as HTMLButtonElement).click();
               expect(component.toggleCheckSelectorHelper).toHaveBeenCalled();
          });

          it('should render the app-select-search-dropdown', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="select-dropdown"]')).toBeTruthy();
          });

          it('should pass checkItems to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual(mockCheckItems);
          });

          it('should pass selectedCheckItem to the dropdown', () => {
               checksTransactionViewModelService.selectedCheckItem.set(mockCheckItems[1]);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(mockCheckItems[1]);
          });

          it('should pass resetTrigger to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.resetTrigger).toBe(component.resetTrigger());
          });

          it('should pass optionCardMode=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.optionCardMode).toBeTrue();
          });

          it('should pass placeholder to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.placeholder).toBe('Search by amount, address, or Check ID...');
          });

          it('should pass emptyMessage to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.emptyMessage).toBe('No checks available');
          });

          it('should wire (searchQueryChange) to handleCheckSearchQueryChange', () => {
               spyOn(component, 'handleCheckSearchQueryChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.searchQueryChange.emit('check123');
               expect(component.handleCheckSearchQueryChange).toHaveBeenCalledWith('check123');
          });

          it('should wire (valueChange) to onCheckSelected', () => {
               spyOn(component, 'onCheckSelected');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit(mockCheckItems[0]);
               expect(component.onCheckSelected).toHaveBeenCalledWith(mockCheckItems[0]);
          });

          it('should wire (isValid) to onCheckValidationChange', () => {
               spyOn(component, 'onCheckValidationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onCheckValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the field-helper with title "Select Check"', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper).toBeTruthy();
               expect(helper.componentInstance.title).toBe('Select Check');
          });

          it('should pass checkCancelSelectorHelperItems to the field-helper items', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.items).toBe(component.checkCancelSelectorHelperItems);
          });

          it('should pass showCheckCancelSelectorHelper to the field-helper show input', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showCheckCancelSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showCheckCancelSelectorHelper', () => {
               const before = component.showCheckCancelSelectorHelper();
               component.toggleCheckSelectorHelper();
               expect(component.showCheckCancelSelectorHelper()).toBe(!before);
          });

          it('should toggle back to false on second call', () => {
               const before = component.showCheckCancelSelectorHelper();
               component.toggleCheckSelectorHelper();
               component.toggleCheckSelectorHelper();
               expect(component.showCheckCancelSelectorHelper()).toBe(before);
          });

          it('should reflect showCheckCancelSelectorHelper in the field-helper show input after toggle', () => {
               component.toggleCheckSelectorHelper();
               fixture.detectChanges();
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showCheckCancelSelectorHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('handleCheckSearchQueryChange', () => {
          it('should emit the search query on checkItems', () => {
               spyOn(component.checkItems, 'emit');
               component.handleCheckSearchQueryChange('check123');
               expect(component.checkItems.emit).toHaveBeenCalledWith('check123');
          });

          it('should handle empty string', () => {
               spyOn(component.checkItems, 'emit');
               component.handleCheckSearchQueryChange('');
               expect(component.checkItems.emit).toHaveBeenCalledWith('');
          });
     });

     describe('onCheckSelected', () => {
          it('should emit the selected item on checkSelected', () => {
               spyOn(component.checkSelected, 'emit');
               component.onCheckSelected(mockCheckItems[0]);
               expect(component.checkSelected.emit).toHaveBeenCalledWith(mockCheckItems[0]);
          });

          it('should emit null when null is passed', () => {
               spyOn(component.checkSelected, 'emit');
               component.onCheckSelected(null);
               expect(component.checkSelected.emit).toHaveBeenCalledWith(null);
          });
     });

     describe('onCheckValidationChange', () => {
          it('should update checkValid signal to true', () => {
               component.onCheckValidationChange(true);
               expect(component.checkValid()).toBeTrue();
          });

          it('should update checkValid signal to false', () => {
               component.onCheckValidationChange(false);
               expect(component.checkValid()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Expired check warning
     // ---------------------------------------------------------------------

     describe('Expired check warning', () => {
          it('should not render app-error-message when check is not expired', () => {
               checksTransactionViewModelService.selectedCheckIsExpired.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="error-message"]')).toBeNull();
          });

          it('should render app-error-message when check is expired', () => {
               checksTransactionViewModelService.selectedCheckIsExpired.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="error-message"]')).toBeTruthy();
          });

          it('should pass the expired error message to app-error-message', () => {
               checksTransactionViewModelService.selectedCheckIsExpired.set(true);
               fixture.detectChanges();
               const err: HTMLElement = fixture.nativeElement.querySelector('[data-testid="error-message"]');
               expect(err.textContent).toContain('This check has expired and can only be canceled.');
          });

          it('should hide the error message when check is no longer expired', () => {
               checksTransactionViewModelService.selectedCheckIsExpired.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="error-message"]')).toBeTruthy();

               checksTransactionViewModelService.selectedCheckIsExpired.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="error-message"]')).toBeNull();
          });

          it('should react to selectedCheckIsExpired signal changes', () => {
               checksTransactionViewModelService.selectedCheckIsExpired.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="error-message"]')).toBeTruthy();

               checksTransactionViewModelService.selectedCheckIsExpired.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="error-message"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to checkItems signal changes', () => {
               checksTransactionViewModelService.checkItems.set([{ id: 'new', display: 'New check', secondary: 'New' }]);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items.length).toBe(1);
          });

          it('should react to selectedCheckItem signal changes', () => {
               checksTransactionViewModelService.selectedCheckItem.set(mockCheckItems[1]);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(mockCheckItems[1]);
          });

          it('should react to resetTrigger changes', () => {
               (component as any).resetTrigger?.set?.(5);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.resetTrigger).toBeDefined();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty checkItems', () => {
               checksTransactionViewModelService.checkItems.set([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle undefined checkItems', () => {
               checksTransactionViewModelService.checkItems.set(undefined);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedCheckItem', () => {
               checksTransactionViewModelService.selectedCheckItem.set(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
