import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, Directive } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import * as xrpl from 'xrpl';

import { TrustlineDelegateComponent } from './trustline-delegate.component';
import { TrustlineStoreService } from '../../../../services/trustlines/trustline-store/trustline-store.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { TrustlineDelegateAction } from '../../constants/trustline.types';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: '<div data-testid="select-dropdown" [attr.data-placeholder]="placeholder" [attr.data-clear]="showClearButton" [attr.data-inline]="showInlineErrorMessage"></div>',
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() showClearButton: any;
     @Input() showInlineErrorMessage: any;
     @Input() placeholder: any;
     @Output() valueChange = new EventEmitter<any>();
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

describe('TrustlineDelegateComponent', () => {
     let component: TrustlineDelegateComponent;
     let fixture: ComponentFixture<TrustlineDelegateComponent>;
     let store: any;
     let walletManagerService: any;

     const mockWallet = { address: 'rSelectedWallet' };

     beforeEach(async () => {
          store = {
               delegatorAddress: signal(''),
               delegateHolder: signal(''),
               delegateCurrency: signal(''),
               delegateAction: signal<TrustlineDelegateAction | null>(null),
               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    if (field in store) {
                         store[field].set(value);
                    }
               }),
          };

          walletManagerService = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue(mockWallet),
          };

          await TestBed.configureTestingModule({
               imports: [TrustlineDelegateComponent, FormsModule, NgIcon],
               providers: [
                    { provide: TrustlineStoreService, useValue: store },
                    { provide: WalletManagerService, useValue: walletManagerService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
               ],
          })
               .overrideComponent(TrustlineDelegateComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubInputIconsComponent, StubFocusBorderDirective, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(TrustlineDelegateComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // enabled input — disabled state
     // ---------------------------------------------------------------------

     describe('enabled input — disabled state', () => {
          it('should not render the content when enabled is false (default)', () => {
               expect(fixture.nativeElement.textContent.trim()).toBe('');
          });

          it('should not render the delegator input when enabled is false', () => {
               expect(fixture.nativeElement.querySelector('input[placeholder="Delegator (issuer) account r..."]')).toBeNull();
          });

          it('should not render the action dropdown when enabled is false', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="select-dropdown"]')).toBeNull();
          });

          it('should not render the holder input when enabled is false', () => {
               expect(fixture.nativeElement.querySelector('#trustlineDelegateHolder')).toBeNull();
          });

          it('should not render the currency input when enabled is false', () => {
               expect(fixture.nativeElement.querySelector('#trustlineDelegateCurrency')).toBeNull();
          });

          it('should render the content when enabled is true', () => {
               fixture.componentRef.setInput('enabled', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent.trim().length).toBeGreaterThan(0);
          });
     });

     // ---------------------------------------------------------------------
     // Structural — enabled state
     // ---------------------------------------------------------------------

     describe('Structural — enabled state', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('enabled', true);
               fixture.detectChanges();
          });

          it('should render the helper description paragraph', () => {
               expect(fixture.nativeElement.textContent).toContain('Authorize, freeze or unfreeze a trust line for another account that delegated these permissions to the selected wallet.');
          });

          it('should render the delegator input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="Delegator (issuer) account r..."]');
               expect(input).toBeTruthy();
               expect(input.classList.contains('input-base-with-validation')).toBeTrue();
          });

          it('should render the app-input-icons for delegator', () => {
               const icons = fixture.nativeElement.querySelectorAll('[data-testid="input-icons"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the Action label', () => {
               expect(fixture.nativeElement.textContent).toContain('Action');
          });

          it('should render the action dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown).toBeTruthy();
          });

          it('should render the Holder label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="trustlineDelegateHolder"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Holder (counterparty) address');
          });

          it('should render the holder input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#trustlineDelegateHolder');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('Holder account r...');
          });

          it('should render the Currency code label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="trustlineDelegateCurrency"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Currency code');
          });

          it('should render the currency input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#trustlineDelegateCurrency');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('USD');
          });

          it('should render the "existing limit is kept" helper text', () => {
               expect(fixture.nativeElement.textContent).toContain("The delegator's existing limit on this trust line is kept; only the selected flag is changed.");
          });
     });

     // ---------------------------------------------------------------------
     // Delegator input
     // ---------------------------------------------------------------------

     describe('Delegator input', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('enabled', true);
               fixture.detectChanges();
          });

          it('should reflect store.delegatorAddress in the input value', () => {
               store.delegatorAddress.set('rDelegator123');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="Delegator (issuer) account r..."]');
               expect(input.value).toBe('rDelegator123');
          });

          it('should call store.setField("delegatorAddress", ...) on input change', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="Delegator (issuer) account r..."]');
               input.value = 'rNewDelegator';
               input.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('delegatorAddress', 'rNewDelegator');
          });

          it('should call clear when input-icons clear is emitted', () => {
               spyOn(component, 'clear');
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               icons[0].componentInstance.clear.emit();
               expect(component.clear).toHaveBeenCalled();
          });

          it('should pass isValid=true to input-icons when delegating and not invalid', () => {
               store.delegatorAddress.set('rValidDelegator');
               spyOn(component, 'isDelegatorInvalid').and.returnValue(false);
               fixture.detectChanges();
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons[0].componentInstance.isValid).toBeTrue();
          });

          it('should pass isInvalid=true to input-icons when delegator is invalid', () => {
               store.delegatorAddress.set('invalid');
               spyOn(component, 'isDelegatorInvalid').and.returnValue(true);
               fixture.detectChanges();
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons[0].componentInstance.isInvalid).toBeTrue();
          });

          it('should pass showClear=true to input-icons when delegating', () => {
               store.delegatorAddress.set('rValidDelegator');
               fixture.detectChanges();
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons[0].componentInstance.showClear).toBeTrue();
          });

          it('should pass showClear=false to input-icons when not delegating', () => {
               store.delegatorAddress.set('');
               fixture.detectChanges();
               const icons = fixture.debugElement.queryAll(By.directive(StubInputIconsComponent));
               expect(icons[0].componentInstance.showClear).toBeFalse();
          });

          it('should render the delegator error message when isDelegatorInvalid is true', () => {
               store.delegatorAddress.set('invalid');
               spyOn(component, 'isDelegatorInvalid').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Enter a valid XRP address different from the selected wallet.');
          });

          it('should not render the delegator error message when isDelegatorInvalid is false', () => {
               store.delegatorAddress.set('rValidDelegator');
               spyOn(component, 'isDelegatorInvalid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Enter a valid XRP address different from the selected wallet.');
          });
     });

     // ---------------------------------------------------------------------
     // Action dropdown
     // ---------------------------------------------------------------------

     describe('Action dropdown', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('enabled', true);
               fixture.detectChanges();
          });

          it('should pass actionItems to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual(component.actionItems);
          });

          it('should pass selectedAction to the dropdown', () => {
               store.delegateAction.set('freeze');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(component.actionItems.find(i => i.id === 'freeze'));
          });

          it('should pass null to the dropdown when no action is selected', () => {
               store.delegateAction.set(null);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toBeNull();
          });

          it('should pass showClearButton=false to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.showClearButton).toBeFalse();
          });

          it('should pass showInlineErrorMessage=false to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.showInlineErrorMessage).toBeFalse();
          });

          it('should pass placeholder "Select action" to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.placeholder).toBe('Select action');
          });

          it('should wire (valueChange) to onActionSelected', () => {
               spyOn(component, 'onActionSelected');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit(component.actionItems[0]);
               expect(component.onActionSelected).toHaveBeenCalledWith(component.actionItems[0]);
          });
     });

     // ---------------------------------------------------------------------
     // Holder input
     // ---------------------------------------------------------------------

     describe('Holder input', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('enabled', true);
               fixture.detectChanges();
          });

          it('should reflect store.delegateHolder in the input value', () => {
               store.delegateHolder.set('rHolder123');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#trustlineDelegateHolder');
               expect(input.value).toBe('rHolder123');
          });

          it('should call store.setField("delegateHolder", ...) on input change', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#trustlineDelegateHolder');
               input.value = 'rNewHolder';
               input.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('delegateHolder', 'rNewHolder');
          });

          it('should render the holder error message when isHolderInvalid is true', () => {
               store.delegateHolder.set('invalid');
               spyOn(component, 'isHolderInvalid').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Enter a valid XRP address different from the delegator.');
          });

          it('should not render the holder error message when isHolderInvalid is false', () => {
               store.delegateHolder.set('rValidHolder');
               spyOn(component, 'isHolderInvalid').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Enter a valid XRP address different from the delegator.');
          });
     });

     // ---------------------------------------------------------------------
     // Currency input
     // ---------------------------------------------------------------------

     describe('Currency input', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('enabled', true);
               fixture.detectChanges();
          });

          it('should reflect store.delegateCurrency in the input value', () => {
               store.delegateCurrency.set('USD');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#trustlineDelegateCurrency');
               expect(input.value).toBe('USD');
          });

          it('should call store.setField("delegateCurrency", ...) on input change', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#trustlineDelegateCurrency');
               input.value = 'EUR';
               input.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('delegateCurrency', 'EUR');
          });
     });

     // ---------------------------------------------------------------------
     // Computed — isDelegating
     // ---------------------------------------------------------------------

     describe('isDelegating', () => {
          it('should return false when enabled is false', () => {
               fixture.componentRef.setInput('enabled', false);
               store.delegatorAddress.set('rDelegator');
               expect(component.isDelegating()).toBeFalse();
          });

          it('should return false when delegatorAddress is empty', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegatorAddress.set('');
               expect(component.isDelegating()).toBeFalse();
          });

          it('should return false when delegatorAddress is whitespace only', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegatorAddress.set('   ');
               expect(component.isDelegating()).toBeFalse();
          });

          it('should return true when enabled and delegatorAddress is set', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegatorAddress.set('rDelegator');
               expect(component.isDelegating()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Computed — isDelegatorInvalid
     // ---------------------------------------------------------------------

     describe('isDelegatorInvalid', () => {
          it('should return false when enabled is false', () => {
               fixture.componentRef.setInput('enabled', false);
               store.delegatorAddress.set('invalid');
               expect(component.isDelegatorInvalid()).toBeFalse();
          });

          it('should return true when enabled and delegatorAddress is empty', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegatorAddress.set('');
               expect(component.isDelegatorInvalid()).toBeTrue();
          });

          it('should return true when enabled and delegatorAddress is whitespace only', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegatorAddress.set('   ');
               expect(component.isDelegatorInvalid()).toBeTrue();
          });

          it('should return true when delegatorAddress is not a valid XRP address', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegatorAddress.set('not-an-address');
               expect(component.isDelegatorInvalid()).toBeTrue();
          });

          it('should return true when delegatorAddress equals the selected wallet address', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegatorAddress.set('rSelectedWallet');
               expect(component.isDelegatorInvalid()).toBeTrue();
          });

          it('should return false when delegatorAddress is valid and differs from the selected wallet', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegatorAddress.set('rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh');
               expect(component.isDelegatorInvalid()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Computed — isHolderInvalid
     // ---------------------------------------------------------------------

     describe('isHolderInvalid', () => {
          it('should return false when delegateHolder is empty', () => {
               store.delegateHolder.set('');
               expect(component.isHolderInvalid()).toBeFalse();
          });

          it('should return false when delegateHolder is whitespace only', () => {
               store.delegateHolder.set('   ');
               expect(component.isHolderInvalid()).toBeFalse();
          });

          it('should return true when delegateHolder is not a valid XRP address', () => {
               store.delegateHolder.set('not-an-address');
               expect(component.isHolderInvalid()).toBeTrue();
          });

          it('should return true when delegateHolder equals the delegator address', () => {
               store.delegatorAddress.set('rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh');
               store.delegateHolder.set('rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh');
               expect(component.isHolderInvalid()).toBeTrue();
          });

          it('should return false when delegateHolder is valid and differs from the delegator', () => {
               store.delegatorAddress.set('rSelectedWallet');
               store.delegateHolder.set('rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh');
               expect(component.isHolderInvalid()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Computed — selectedAction
     // ---------------------------------------------------------------------

     describe('selectedAction', () => {
          it('should return null when delegateAction is null', () => {
               store.delegateAction.set(null);
               expect(component.selectedAction()).toBeNull();
          });

          it('should return the matching action for authorize', () => {
               store.delegateAction.set('authorize');
               const result = component.selectedAction();
               expect(result).toBeTruthy();
               expect(result!.id).toBe('authorize');
          });

          it('should return the matching action for freeze', () => {
               store.delegateAction.set('freeze');
               const result = component.selectedAction();
               expect(result).toBeTruthy();
               expect(result!.id).toBe('freeze');
          });

          it('should return the matching action for unfreeze', () => {
               store.delegateAction.set('unfreeze');
               const result = component.selectedAction();
               expect(result).toBeTruthy();
               expect(result!.id).toBe('unfreeze');
          });

          it('should return null when delegateAction does not match any action', () => {
               store.delegateAction.set('unknown' as any);
               expect(component.selectedAction()).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // actionItems
     // ---------------------------------------------------------------------

     describe('actionItems', () => {
          it('should contain three actions', () => {
               expect(component.actionItems.length).toBe(3);
          });

          it('should contain authorize action', () => {
               const item = component.actionItems.find(i => i.id === 'authorize');
               expect(item).toBeTruthy();
               expect(item!.display).toBe('Authorize trust line (TrustlineAuthorize)');
          });

          it('should contain freeze action', () => {
               const item = component.actionItems.find(i => i.id === 'freeze');
               expect(item).toBeTruthy();
               expect(item!.display).toBe('Freeze trust line (TrustlineFreeze)');
          });

          it('should contain unfreeze action', () => {
               const item = component.actionItems.find(i => i.id === 'unfreeze');
               expect(item).toBeTruthy();
               expect(item!.display).toBe('Unfreeze trust line (TrustlineUnfreeze)');
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('onActionSelected', () => {
          it('should set the action when item is provided', () => {
               component.onActionSelected({ id: 'freeze', display: 'Freeze' });
               expect(store.setField).toHaveBeenCalledWith('delegateAction', 'freeze');
          });

          it('should not set the action when item is null', () => {
               store.setField.calls.reset();
               component.onActionSelected(null);
               expect(store.setField).not.toHaveBeenCalled();
          });
     });

     describe('setAction', () => {
          it('should set the action', () => {
               component.setAction('authorize');
               expect(store.setField).toHaveBeenCalledWith('delegateAction', 'authorize');
          });

          it('should set the action for freeze', () => {
               component.setAction('freeze');
               expect(store.setField).toHaveBeenCalledWith('delegateAction', 'freeze');
          });

          it('should set the action for unfreeze', () => {
               component.setAction('unfreeze');
               expect(store.setField).toHaveBeenCalledWith('delegateAction', 'unfreeze');
          });
     });

     describe('clear', () => {
          it('should clear delegatorAddress', () => {
               component.clear();
               expect(store.setField).toHaveBeenCalledWith('delegatorAddress', '');
          });

          it('should clear delegateHolder', () => {
               component.clear();
               expect(store.setField).toHaveBeenCalledWith('delegateHolder', '');
          });

          it('should clear delegateCurrency', () => {
               component.clear();
               expect(store.setField).toHaveBeenCalledWith('delegateCurrency', '');
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should render the content when enabled changes from false to true', () => {
               fixture.componentRef.setInput('enabled', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent.trim()).toBe('');

               fixture.componentRef.setInput('enabled', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent.trim().length).toBeGreaterThan(0);
          });

          it('should hide the content when enabled changes from true to false', () => {
               fixture.componentRef.setInput('enabled', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent.trim().length).toBeGreaterThan(0);

               fixture.componentRef.setInput('enabled', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent.trim()).toBe('');
          });

          it('should react to store.delegatorAddress changes', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegatorAddress.set('');
               fixture.detectChanges();
               let input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="Delegator (issuer) account r..."]');
               expect(input.value).toBe('');

               store.delegatorAddress.set('rDelegator');
               fixture.detectChanges();
               input = fixture.nativeElement.querySelector('input[placeholder="Delegator (issuer) account r..."]');
               expect(input.value).toBe('rDelegator');
          });

          it('should react to store.delegateHolder changes', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegateHolder.set('');
               fixture.detectChanges();
               let input: HTMLInputElement = fixture.nativeElement.querySelector('#trustlineDelegateHolder');
               expect(input.value).toBe('');

               store.delegateHolder.set('rHolder');
               fixture.detectChanges();
               input = fixture.nativeElement.querySelector('#trustlineDelegateHolder');
               expect(input.value).toBe('rHolder');
          });

          it('should react to store.delegateCurrency changes', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegateCurrency.set('');
               fixture.detectChanges();
               let input: HTMLInputElement = fixture.nativeElement.querySelector('#trustlineDelegateCurrency');
               expect(input.value).toBe('');

               store.delegateCurrency.set('USD');
               fixture.detectChanges();
               input = fixture.nativeElement.querySelector('#trustlineDelegateCurrency');
               expect(input.value).toBe('USD');
          });

          it('should react to store.delegateAction changes', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegateAction.set(null);
               fixture.detectChanges();
               let dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toBeNull();

               store.delegateAction.set('freeze');
               fixture.detectChanges();
               dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(component.actionItems.find(i => i.id === 'freeze'));
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle null selected wallet', () => {
               walletManagerService.getSelectedWallet.and.returnValue(null);
               fixture.componentRef.setInput('enabled', true);
               store.delegatorAddress.set('rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh');
               expect(() => fixture.detectChanges()).not.toThrow();
               expect(component.isDelegatorInvalid()).toBeFalse();
          });

          it('should handle delegator address with leading/trailing whitespace', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegatorAddress.set('  rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh  ');
               expect(component.isDelegatorInvalid()).toBeFalse();
          });

          it('should handle holder address with leading/trailing whitespace', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegateHolder.set('  rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh  ');
               expect(component.isHolderInvalid()).toBeFalse();
          });

          it('should handle very long currency code', () => {
               fixture.componentRef.setInput('enabled', true);
               store.delegateCurrency.set('A'.repeat(100));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               fixture.componentRef.setInput('enabled', true);
               fixture.detectChanges();
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
