import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { AmmPoolTotalFieldsComponent } from './amm-pool-total-fields.component';
import { AmmStoreService } from '../../../../services/amm/amm-store/amm-store.service';
import { AmmTransactionViewModelService } from '../../../../services/amm/amm-transaction-view-model/amm-transaction-view-model.service';
import { AmmUtilsService } from '../../../../services/amm/amm-utils/amm-utils.service';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroQuestionMarkCircle } from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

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

/* ==================== MOCK STORE ==================== */

class MockAmmStore {
     assetPool1Balance = signal('0');
     assetPool2Balance = signal('0');
}

/* ==================== TEST SUITE ==================== */

describe('AmmPoolTotalFieldsComponent', () => {
     let component: AmmPoolTotalFieldsComponent;
     let fixture: ComponentFixture<AmmPoolTotalFieldsComponent>;
     let store: MockAmmStore;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [AmmPoolTotalFieldsComponent, NgIcon],
               providers: [{ provide: AmmStoreService, useClass: MockAmmStore }, { provide: AmmTransactionViewModelService, useValue: {} }, { provide: AmmUtilsService, useValue: {} }, { provide: ConnectionGuardService, useValue: {} }, { provide: TransactionUiService, useValue: {} }, { provide: UtilsService, useValue: {} }, { provide: WalletManagerService, useValue: {} }, { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }, provideIcons({ heroQuestionMarkCircle })],
          })
               .overrideComponent(AmmPoolTotalFieldsComponent, {
                    set: {
                         imports: [StubFieldHelperComponent, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(AmmPoolTotalFieldsComponent);
          component = fixture.componentInstance;
          store = TestBed.inject(AmmStoreService) as any;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the side-by-side-fields container', () => {
               expect(fixture.nativeElement.querySelector('.side-by-side-fields')).toBeTruthy();
          });

          it('should render two field-label containers', () => {
               const labels = fixture.nativeElement.querySelectorAll('.field-label');
               expect(labels.length).toBe(2);
          });

          it('should render two text-secondary descriptions', () => {
               const descs = fixture.nativeElement.querySelectorAll('.text-secondary');
               expect(descs.length).toBe(2);
          });

          it('should render two readonly input-disabled fields', () => {
               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect(inputs.length).toBe(2);
               expect((inputs[0] as HTMLInputElement).readOnly).toBeTrue();
               expect((inputs[1] as HTMLInputElement).readOnly).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Asset 1 Pool Total field
     // ---------------------------------------------------------------------

     describe('Asset 1 Pool Total field', () => {
          it('should render the Asset 1 Pool Total label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="poolTotalAsset1"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Asset 1 Pool Total');
          });

          it('should render the Asset 1 Pool Total description', () => {
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[0];
               expect(desc.textContent).toContain('Amount of Asset 1 to use in the pool.');
          });

          it('should render the asset 1 helper toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               expect(buttons.length).toBeGreaterThanOrEqual(1);
               expect(buttons[0].querySelector('ng-icon[name="heroQuestionMarkCircle"]')).toBeTruthy();
          });

          it('should call togglePoolTotal1AmountHelper when the asset 1 toggle is clicked', () => {
               spyOn(component, 'togglePoolTotal1AmountHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               (buttons[0] as HTMLButtonElement).click();
               expect(component.togglePoolTotal1AmountHelper).toHaveBeenCalled();
          });

          it('should render the assetPool1Balance in the readonly input', () => {
               store.assetPool1Balance.set('1234.5678');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelectorAll('input.input-disabled')[0];
               expect(input.value).toBe('1234.5678');
          });

          it('should fall back to "0" when assetPool1Balance is empty', () => {
               store.assetPool1Balance.set('');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelectorAll('input.input-disabled')[0];
               expect(input.value).toBe('0');
          });

          it('should pass title "Asset 1 Pool Total" to the asset 1 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.title).toBe('Asset 1 Pool Total');
          });

          it('should pass showPoolTotalAmount1HelperItems to the asset 1 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.items).toBe(component.showPoolTotalAmount1HelperItems);
          });

          it('should pass showPoolTotalAmount1Helper to the asset 1 field-helper show input', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.show).toBe(component.showPoolTotalAmount1Helper());
          });
     });

     // ---------------------------------------------------------------------
     // Asset 2 Pool Total field
     // ---------------------------------------------------------------------

     describe('Asset 2 Pool Total field', () => {
          it('should render the Asset 2 Pool Total label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="poolTotalAsset2"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Asset 2 Pool Total');
          });

          it('should render the Asset 2 Pool Total description', () => {
               const desc: HTMLElement = fixture.nativeElement.querySelectorAll('.text-secondary')[1];
               expect(desc.textContent).toContain('Amount of Asset 2 to use in the pool.');
          });

          it('should render the asset 2 helper toggle button', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               expect(buttons.length).toBeGreaterThanOrEqual(2);
               expect(buttons[1].querySelector('ng-icon[name="heroQuestionMarkCircle"]')).toBeTruthy();
          });

          it('should call togglePoolTotal2AmountHelper when the asset 2 toggle is clicked', () => {
               spyOn(component, 'togglePoolTotal2AmountHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               (buttons[1] as HTMLButtonElement).click();
               expect(component.togglePoolTotal2AmountHelper).toHaveBeenCalled();
          });

          it('should render the assetPool2Balance in the readonly input', () => {
               store.assetPool2Balance.set('9876.5432');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelectorAll('input.input-disabled')[1];
               expect(input.value).toBe('9876.5432');
          });

          it('should fall back to "0" when assetPool2Balance is empty', () => {
               store.assetPool2Balance.set('');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelectorAll('input.input-disabled')[1];
               expect(input.value).toBe('0');
          });

          it('should pass title "Asset 2 Pool Total" to the asset 2 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.title).toBe('Asset 2 Pool Total');
          });

          it('should pass showPoolTotalAmount2HelperItems to the asset 2 field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.items).toBe(component.showPoolTotalAmount2HelperItems);
          });

          it('should pass showPoolTotalAmount2Helper to the asset 2 field-helper show input', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.show).toBe(component.showPoolTotalAmount2Helper());
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showPoolTotalAmount1Helper', () => {
               const before = component.showPoolTotalAmount1Helper();
               component.togglePoolTotal1AmountHelper();
               expect(component.showPoolTotalAmount1Helper()).toBe(!before);
          });

          it('should toggle showPoolTotalAmount2Helper', () => {
               const before = component.showPoolTotalAmount2Helper();
               component.togglePoolTotal2AmountHelper();
               expect(component.showPoolTotalAmount2Helper()).toBe(!before);
          });

          it('should toggle helpers independently (asset 1 does not affect asset 2)', () => {
               const before2 = component.showPoolTotalAmount2Helper();
               component.togglePoolTotal1AmountHelper();
               expect(component.showPoolTotalAmount2Helper()).toBe(before2);
          });

          it('should reflect showPoolTotalAmount1Helper in the field-helper show input after toggle', () => {
               component.togglePoolTotal1AmountHelper();
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.show).toBe(component.showPoolTotalAmount1Helper());
          });

          it('should reflect showPoolTotalAmount2Helper in the field-helper show input after toggle', () => {
               component.togglePoolTotal2AmountHelper();
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.show).toBe(component.showPoolTotalAmount2Helper());
          });

          it('should toggle back to false on second call (asset 1)', () => {
               const before = component.showPoolTotalAmount1Helper();
               component.togglePoolTotal1AmountHelper();
               component.togglePoolTotal1AmountHelper();
               expect(component.showPoolTotalAmount1Helper()).toBe(before);
          });

          it('should toggle back to false on second call (asset 2)', () => {
               const before = component.showPoolTotalAmount2Helper();
               component.togglePoolTotal2AmountHelper();
               component.togglePoolTotal2AmountHelper();
               expect(component.showPoolTotalAmount2Helper()).toBe(before);
          });
     });

     // ---------------------------------------------------------------------
     // Field helpers
     // ---------------------------------------------------------------------

     describe('Field helpers', () => {
          it('should render two field-helper components', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers.length).toBe(2);
          });

          it('should expose the asset 1 helper items from AppConstants', () => {
               expect(component.showPoolTotalAmount1HelperItems).toBeDefined();
          });

          it('should expose the asset 2 helper items from AppConstants', () => {
               expect(component.showPoolTotalAmount2HelperItems).toBeDefined();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to assetPool1Balance changes', () => {
               store.assetPool1Balance.set('100');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelectorAll('input.input-disabled')[0] as HTMLInputElement).value).toBe('100');

               store.assetPool1Balance.set('200');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelectorAll('input.input-disabled')[0] as HTMLInputElement).value).toBe('200');
          });

          it('should react to assetPool2Balance changes', () => {
               store.assetPool2Balance.set('50');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelectorAll('input.input-disabled')[1] as HTMLInputElement).value).toBe('50');

               store.assetPool2Balance.set('75');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelectorAll('input.input-disabled')[1] as HTMLInputElement).value).toBe('75');
          });

          it('should fall back to "0" for both balances when signals are empty', () => {
               store.assetPool1Balance.set('');
               store.assetPool2Balance.set('');
               fixture.detectChanges();
               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect((inputs[0] as HTMLInputElement).value).toBe('0');
               expect((inputs[1] as HTMLInputElement).value).toBe('0');
          });

          it('should update both inputs independently', () => {
               store.assetPool1Balance.set('111');
               store.assetPool2Balance.set('222');
               fixture.detectChanges();
               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect((inputs[0] as HTMLInputElement).value).toBe('111');
               expect((inputs[1] as HTMLInputElement).value).toBe('222');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should not throw when both signals are empty', () => {
               store.assetPool1Balance.set('');
               store.assetPool2Balance.set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very large balances', () => {
               store.assetPool1Balance.set('999999999999.99999999');
               store.assetPool2Balance.set('888888888888.88888888');
               fixture.detectChanges();
               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect((inputs[0] as HTMLInputElement).value).toBe('999999999999.99999999');
               expect((inputs[1] as HTMLInputElement).value).toBe('888888888888.88888888');
          });

          it('should handle decimal balances', () => {
               store.assetPool1Balance.set('0.0001');
               store.assetPool2Balance.set('1234.5678');
               fixture.detectChanges();
               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect((inputs[0] as HTMLInputElement).value).toBe('0.0001');
               expect((inputs[1] as HTMLInputElement).value).toBe('1234.5678');
          });

          it('should handle negative balances gracefully', () => {
               store.assetPool1Balance.set('-1');
               store.assetPool2Balance.set('-2');
               fixture.detectChanges();
               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect((inputs[0] as HTMLInputElement).value).toBe('-1');
               expect((inputs[1] as HTMLInputElement).value).toBe('-2');
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
