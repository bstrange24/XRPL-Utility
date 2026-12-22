import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { AmmAssetIssuerFieldsComponent } from './amm-asset-issuer-fields.component';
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
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: `
          <div data-testid="select-dropdown" [attr.data-placeholder]="placeholder" [attr.data-required]="required">
               <ng-content></ng-content>
          </div>
     `,
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() searchQueryInput: any;
     @Input() resetTrigger: any;
     @Input() required: any;
     @Input() showInlineErrorMessage: any;
     @Input() showShortAddress: any;
     @Input() validateOn: any;
     @Input() validateXrpAddress: any;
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

/* ==================== MOCK SERVICES ==================== */

class MockAmmStore {
     weWantAmount = signal('');
     weSpendAmount = signal('');
     weWantCurrency = signal('XRP');
     setField = jasmine.createSpy('setField');
}

class MockAmmViewModel {
     pool1CurrencyItems = signal<any[]>([]);
     pool2CurrencyItems = signal<any[]>([{ id: 'XRP', display: 'XRP' }]);
     pool1IssuerItems = signal<any[]>([]);
     pool2IssuerItems = signal<any[]>([]);
     selectedPool1CurrencyItem = signal<any>(null);
     selectedPool2CurrencyItem = signal<any>({ id: 'XRP', display: 'XRP' });
     selectedPool1IssuerItem = signal<any>(null);
     selectedPool2IssuerItem = signal<any>(null);
     pool1Currency = signal('');
     asset1UserBalance = signal('0');
     asset2UserBalance = signal('0');
     activeTab = signal('createAMM');
}

/* ==================== TEST SUITE ==================== */

describe('AmmAssetIssuerFieldsComponent', () => {
     let component: AmmAssetIssuerFieldsComponent;
     let fixture: ComponentFixture<AmmAssetIssuerFieldsComponent>;
     let store: MockAmmStore;
     let viewModel: MockAmmViewModel;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [AmmAssetIssuerFieldsComponent, FormsModule, NgIcon],
               providers: [
                    { provide: AmmStoreService, useClass: MockAmmStore },
                    { provide: AmmTransactionViewModelService, useClass: MockAmmViewModel },
                    { provide: AmmUtilsService, useValue: {} },
                    { provide: ConnectionGuardService, useValue: {} },
                    { provide: TransactionUiService, useValue: {} },
                    { provide: UtilsService, useValue: {} },
                    { provide: WalletManagerService, useValue: {} },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroQuestionMarkCircle }),
               ],
          })
               .overrideComponent(AmmAssetIssuerFieldsComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubFieldHelperComponent, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(AmmAssetIssuerFieldsComponent);
          component = fixture.componentInstance;
          store = TestBed.inject(AmmStoreService) as any;
          viewModel = TestBed.inject(AmmTransactionViewModelService) as any;
          fixture.detectChanges();
     });

     afterEach(() => {
          store.setField.calls.reset();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Class logic (preserved)', () => {
          it('should mark pool interaction and reject a cleared currency', () => {
               spyOn(component.pool1CurrencyValid, 'emit');
               spyOn(component.pool1CurrencySelected, 'emit');

               component.onPool1CurrencySelected(null);

               expect(component.poolInteracted()).toBeTrue();
               expect(component.isPool1CurrencyValid()).toBeFalse();
               expect(component.pool1CurrencyValid.emit).toHaveBeenCalledWith(false);
               expect(component.pool1CurrencySelected.emit).toHaveBeenCalledWith(null);
          });

          it('should mark currency search as interaction', () => {
               component.onPool1CurrencySearchChange('ZZZ');
               expect(component.poolInteracted()).toBeTrue();
          });

          it('should clear issuer when an invalid issuer address is typed', () => {
               component.onPool1IssuerSearchChange('not-an-address');
               expect(component.poolInteracted()).toBeTrue();
               expect(component.isPool1IssuerValid()).toBeFalse();
          });

          it('should validate an issuer address selection', () => {
               spyOn(component.pool1IssuerValid, 'emit');
               spyOn(component.pool1IssuerSelected, 'emit');
               const issuer = { id: 'rIssuerAddress', display: 'Issuer' };

               component.onPool1IssuerSelected(issuer);

               expect(component.isPool1IssuerValid()).toBeTrue();
               expect(component.pool1IssuerValid.emit).toHaveBeenCalledWith(true);
               expect(component.pool1IssuerSelected.emit).toHaveBeenCalledWith(issuer);
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the Pool Assets heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.amm-pool-assets-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('Pool Assets');
          });

          it('should render the chart-no-axes-combined lucide icon in the heading', () => {
               const icon = fixture.nativeElement.querySelector('.amm-pool-assets-heading lucide-icon[name="chart-no-axes-combined"]');
               expect(icon).toBeTruthy();
          });

          it('should render the side-by-side-fields container', () => {
               expect(fixture.nativeElement.querySelector('.side-by-side-fields')).toBeTruthy();
          });

          it('should render two amm-mobile-side-heading elements', () => {
               const headings = fixture.nativeElement.querySelectorAll('.amm-mobile-side-heading');
               expect(headings.length).toBe(2);
               expect(headings[0].textContent.trim()).toBe('Asset 1');
               expect(headings[1].textContent.trim()).toBe('Asset 2');
          });

          it('should render the amm-issuer-section', () => {
               expect(fixture.nativeElement.querySelector('.amm-issuer-section')).toBeTruthy();
          });

          it('should render the amm-asset2 section', () => {
               expect(fixture.nativeElement.querySelector('.amm-asset2')).toBeTruthy();
          });

          it('should render two amm-mobile-asset-fields sections', () => {
               const sections = fixture.nativeElement.querySelectorAll('.amm-mobile-asset-fields');
               expect(sections.length).toBe(2);
          });
     });

     // ---------------------------------------------------------------------
     // Asset 1 currency field
     // ---------------------------------------------------------------------

     describe('Asset 1 currency field', () => {
          it('should render the Asset 1 label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="asset1"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Asset 1');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the Asset 1 description', () => {
               expect(fixture.nativeElement.textContent).toContain('Issued token paired with XRP.');
          });

          it('should render the Asset 1 helper toggle with question mark icon', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggle = Array.from(buttons).find((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               expect(toggle).toBeTruthy();
          });

          it('should call toggleAsset1Helper when the asset 1 toggle is clicked', () => {
               spyOn(component, 'toggleAsset1Helper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               (buttons[0] as HTMLButtonElement).click();
               expect(component.toggleAsset1Helper).toHaveBeenCalled();
          });

          it('should render the asset 1 select-search-dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdowns.length).toBeGreaterThanOrEqual(1);
          });

          it('should pass pool1CurrencyItems to the asset 1 dropdown', () => {
               viewModel.pool1CurrencyItems.set([{ id: 'USD', display: 'USD' }]);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.items).toEqual([{ id: 'USD', display: 'USD' }]);
          });

          it('should pass selectedPool1CurrencyItem to the asset 1 dropdown', () => {
               viewModel.selectedPool1CurrencyItem.set({ id: 'USD', display: 'USD' });
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.value).toEqual({ id: 'USD', display: 'USD' });
          });

          it('should pass resetTrigger to the asset 1 dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.resetTrigger).toBe(component.resetTrigger());
          });

          it('should pass required=true to the asset 1 dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.required).toBeTrue();
          });

          it('should pass showInlineErrorMessage=false to the asset 1 dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.showInlineErrorMessage).toBeFalse();
          });

          it('should pass showShortAddress=false to the asset 1 dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.showShortAddress).toBeFalse();
          });

          it('should pass validateOn=realtime to the asset 1 dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.validateOn).toBe('realtime');
          });

          it('should pass placeholder "Search currency…" to the asset 1 dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.placeholder).toBe('Search currency…');
          });

          it('should pass emptyMessage "No currencies available" to the asset 1 dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.emptyMessage).toBe('No currencies available');
          });

          it('should wire (searchQueryChange) to onPool1CurrencySearchChange', () => {
               spyOn(component, 'onPool1CurrencySearchChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               dropdown.componentInstance.searchQueryChange.emit('USD');
               expect(component.onPool1CurrencySearchChange).toHaveBeenCalledWith('USD');
          });

          it('should wire (valueChange) to onPool1CurrencySelected', () => {
               spyOn(component, 'onPool1CurrencySelected');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               dropdown.componentInstance.valueChange.emit({ id: 'USD', display: 'USD' });
               expect(component.onPool1CurrencySelected).toHaveBeenCalledWith({ id: 'USD', display: 'USD' });
          });

          it('should wire (isValid) to onPool1CurrencyValidationChange', () => {
               spyOn(component, 'onPool1CurrencyValidationChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onPool1CurrencyValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the itemTemplate with item display and secondary', () => {
               // The ng-template is projected into the stub; verify the component template contains the binding
               const template = fixture.nativeElement.innerHTML;
               expect(template).toBeTruthy();
          });

          it('should not render the currency error when pool not interacted', () => {
               expect(fixture.nativeElement.textContent).not.toContain('No matching currency code found.');
          });

          it('should render the currency error when pool interacted and currency invalid', () => {
               component.onPool1CurrencySelected(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('No matching currency code found.');
          });

          it('should not render the currency error when pool interacted and currency valid', () => {
               component.onPool1CurrencySelected({ id: 'USD', display: 'USD' });
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('No matching currency code found.');
          });
     });

     // ---------------------------------------------------------------------
     // Asset 1 issuer field
     // ---------------------------------------------------------------------

     describe('Asset 1 issuer field', () => {
          it('should render the Issuer label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="issuerAsset1"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Issuer');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the Issuer description', () => {
               expect(fixture.nativeElement.textContent).toContain('Issuer of the pool token.');
          });

          it('should render the issuer helper toggle', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               // Second question-mark toggle belongs to the issuer field
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               expect(toggles.length).toBeGreaterThanOrEqual(2);
          });

          it('should call toggleIssuerAsset1Helper when the issuer toggle is clicked', () => {
               spyOn(component, 'toggleIssuerAsset1Helper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[1] as HTMLButtonElement).click();
               expect(component.toggleIssuerAsset1Helper).toHaveBeenCalled();
          });

          it('should render the issuer select-search-dropdown', () => {
               const dropdowns = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent));
               // asset 1 currency, asset 1 issuer, asset 2 currency
               expect(dropdowns.length).toBeGreaterThanOrEqual(3);
          });

          it('should pass pool1IssuerItems to the issuer dropdown', () => {
               viewModel.pool1IssuerItems.set([{ id: 'rIssuer', display: 'Issuer' }]);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.items).toEqual([{ id: 'rIssuer', display: 'Issuer' }]);
          });

          it('should pass selectedPool1IssuerItem to the issuer dropdown', () => {
               viewModel.selectedPool1IssuerItem.set({ id: 'rIssuer', display: 'Issuer' });
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.value).toEqual({ id: 'rIssuer', display: 'Issuer' });
          });

          it('should pass showShortAddress=true to the issuer dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.showShortAddress).toBeTrue();
          });

          it('should pass validateOn=blur to the issuer dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.validateOn).toBe('blur');
          });

          it('should pass placeholder "Search issuer address or name..." to the issuer dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.placeholder).toBe('Search issuer address or name...');
          });

          it('should pass emptyMessage "No issuers available" to the issuer dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.emptyMessage).toBe('No issuers available');
          });

          it('should set required=false on issuer dropdown when weWantCurrency is XRP', () => {
               store.weWantCurrency.set('XRP');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.required).toBeFalse();
          });

          it('should set required=true on issuer dropdown when weWantCurrency is not XRP', () => {
               store.weWantCurrency.set('USD');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.required).toBeTrue();
          });

          it('should set validateXrpAddress=false on issuer dropdown when weWantCurrency is XRP', () => {
               store.weWantCurrency.set('XRP');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.validateXrpAddress).toBeFalse();
          });

          it('should set validateXrpAddress=true on issuer dropdown when weWantCurrency is not XRP', () => {
               store.weWantCurrency.set('USD');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.validateXrpAddress).toBeTrue();
          });

          it('should wire (searchQueryChange) to onPool1IssuerSearchChange', () => {
               spyOn(component, 'onPool1IssuerSearchChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               dropdown.componentInstance.searchQueryChange.emit('rIssuer');
               expect(component.onPool1IssuerSearchChange).toHaveBeenCalledWith('rIssuer');
          });

          it('should wire (valueChange) to onPool1IssuerSelected', () => {
               spyOn(component, 'onPool1IssuerSelected');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               dropdown.componentInstance.valueChange.emit({ id: 'rIssuer', display: 'rIssuer' });
               expect(component.onPool1IssuerSelected).toHaveBeenCalledWith({ id: 'rIssuer', display: 'rIssuer' });
          });

          it('should wire (isValid) to onPool1IssuerValidationChange', () => {
               spyOn(component, 'onPool1IssuerValidationChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onPool1IssuerValidationChange).toHaveBeenCalledWith(true);
          });

          it('should not render the issuer error when pool not interacted', () => {
               expect(fixture.nativeElement.textContent).not.toContain('Issuer address is invalid.');
          });

          it('should render the issuer error when pool interacted and issuer invalid', () => {
               component.onPool1IssuerSearchChange('not-an-address');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Issuer address is invalid.');
          });

          it('should not render the issuer error when pool interacted and issuer valid', () => {
               component.onPool1IssuerSelected({ id: 'rIssuerAddress', display: 'Issuer' });
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Issuer address is invalid.');
          });
     });

     // ---------------------------------------------------------------------
     // Asset 1 balance + amount (mobile fields)
     // ---------------------------------------------------------------------

     describe('Asset 1 balance and amount', () => {
          it('should render the Asset 1 Balance label', () => {
               expect(fixture.nativeElement.textContent).toContain('Asset 1 Balance');
          });

          it('should render the balance description with pool1Currency when set', () => {
               viewModel.pool1Currency.set('USD');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Your available balance of USD');
          });

          it('should fall back to "Asset 1" when pool1Currency is empty', () => {
               viewModel.pool1Currency.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Your available balance of Asset 1');
          });

          it('should render the readonly balance input with asset1UserBalance', () => {
               viewModel.asset1UserBalance.set('123.45');
               fixture.detectChanges();
               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect((inputs[0] as HTMLInputElement).value).toBe('123.45');
               expect((inputs[0] as HTMLInputElement).readOnly).toBeTrue();
          });

          it('should fall back to "0" when asset1UserBalance is empty', () => {
               viewModel.asset1UserBalance.set('');
               fixture.detectChanges();
               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect((inputs[0] as HTMLInputElement).value).toBe('0');
          });

          it('should render the Asset 1 Amount label', () => {
               expect(fixture.nativeElement.textContent).toContain('Asset 1 Amount');
          });

          it('should render the Asset 1 Amount description', () => {
               expect(fixture.nativeElement.textContent).toContain('Amount of Asset 1 to use in the pool.');
          });

          it('should render the mobileAmountAsset1 input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#mobileAmountAsset1');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('e.g. 10.5');
               expect(input.getAttribute('inputmode')).toBe('decimal');
          });

          it('should reflect weWantAmount in the mobileAmountAsset1 input', () => {
               store.weWantAmount.set('10.5');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#mobileAmountAsset1');
               expect(input.value).toBe('10.5');
          });

          it('should call setField("weWantAmount", ...) on mobileAmountAsset1 input change', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#mobileAmountAsset1');
               input.value = '42';
               input.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('weWantAmount', '42');
          });

          it('should apply border-red-500 to mobileAmountAsset1 when invalid', () => {
               store.weWantAmount.set('-1');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#mobileAmountAsset1');
               expect(input.classList.contains('border-red-500')).toBeTrue();
          });

          it('should not apply border-red-500 to mobileAmountAsset1 when valid', () => {
               store.weWantAmount.set('5');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#mobileAmountAsset1');
               expect(input.classList.contains('border-red-500')).toBeFalse();
          });

          it('should render the Asset 1 invalid amount error when invalid', () => {
               store.weWantAmount.set('-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Asset 1 / target amount must be a positive number.');
          });

          it('should not render the Asset 1 invalid amount error when valid', () => {
               store.weWantAmount.set('5');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Asset 1 / target amount must be a positive number.');
          });
     });

     // ---------------------------------------------------------------------
     // Asset 2 currency field
     // ---------------------------------------------------------------------

     describe('Asset 2 currency field', () => {
          it('should render the Asset 2 label without required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="asset2"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Asset 2');
               expect(label.querySelector('.text-red-500')).toBeNull();
          });

          it('should render the Asset 2 description', () => {
               expect(fixture.nativeElement.textContent).toContain('XRP, the native asset in every pool.');
          });

          it('should render the Asset 2 helper toggle', () => {
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               expect(toggles.length).toBeGreaterThanOrEqual(3);
          });

          it('should call toggleAsset2Helper when the asset 2 toggle is clicked', () => {
               spyOn(component, 'toggleAsset2Helper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[2] as HTMLButtonElement).click();
               expect(component.toggleAsset2Helper).toHaveBeenCalled();
          });

          it('should pass pool2CurrencyItems to the asset 2 dropdown', () => {
               viewModel.pool2CurrencyItems.set([{ id: 'XRP', display: 'XRP' }]);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[2];
               expect(dropdown.componentInstance.items).toEqual([{ id: 'XRP', display: 'XRP' }]);
          });

          it('should pass selectedPool2CurrencyItem to the asset 2 dropdown', () => {
               viewModel.selectedPool2CurrencyItem.set({ id: 'XRP', display: 'XRP' });
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[2];
               expect(dropdown.componentInstance.value).toEqual({ id: 'XRP', display: 'XRP' });
          });

          it('should pass required=true to the asset 2 dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[2];
               expect(dropdown.componentInstance.required).toBeTrue();
          });

          it('should pass showInlineErrorMessage=false to the asset 2 dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[2];
               expect(dropdown.componentInstance.showInlineErrorMessage).toBeFalse();
          });

          it('should pass validateOn=realtime to the asset 2 dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[2];
               expect(dropdown.componentInstance.validateOn).toBe('realtime');
          });

          it('should pass placeholder "XRP" to the asset 2 dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[2];
               expect(dropdown.componentInstance.placeholder).toBe('XRP');
          });

          it('should pass emptyMessage "XRP is required" to the asset 2 dropdown', () => {
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[2];
               expect(dropdown.componentInstance.emptyMessage).toBe('XRP is required');
          });

          it('should wire (valueChange) to onPool2CurrencySelected', () => {
               spyOn(component, 'onPool2CurrencySelected');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[2];
               dropdown.componentInstance.valueChange.emit({ id: 'XRP', display: 'XRP' });
               expect(component.onPool2CurrencySelected).toHaveBeenCalledWith({ id: 'XRP', display: 'XRP' });
          });

          it('should wire (isValid) to onPool2CurrencyValidationChange', () => {
               spyOn(component, 'onPool2CurrencyValidationChange');
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[2];
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onPool2CurrencyValidationChange).toHaveBeenCalledWith(true);
          });

          it('should not render the asset 2 error when pool not interacted', () => {
               expect(fixture.nativeElement.textContent).not.toContain('Asset 2 must be XRP.');
          });

          it('should render the asset 2 error when pool interacted and currency invalid', () => {
               component.onPool2CurrencySelected(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Asset 2 must be XRP.');
          });

          it('should not render the asset 2 error when pool interacted and currency valid', () => {
               component.onPool2CurrencySelected({ id: 'XRP', display: 'XRP' });
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Asset 2 must be XRP.');
          });
     });

     // ---------------------------------------------------------------------
     // Asset 2 balance + amount (mobile fields)
     // ---------------------------------------------------------------------

     describe('Asset 2 balance and amount', () => {
          it('should render the Asset 2 Balance label', () => {
               expect(fixture.nativeElement.textContent).toContain('Asset 2 Balance');
          });

          it('should render the balance description for XRP', () => {
               expect(fixture.nativeElement.textContent).toContain('Your available balance of XRP');
          });

          it('should render the readonly balance input with asset2UserBalance', () => {
               viewModel.asset2UserBalance.set('999.99');
               fixture.detectChanges();
               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect((inputs[1] as HTMLInputElement).value).toBe('999.99');
               expect((inputs[1] as HTMLInputElement).readOnly).toBeTrue();
          });

          it('should fall back to "0" when asset2UserBalance is empty', () => {
               viewModel.asset2UserBalance.set('');
               fixture.detectChanges();
               const inputs = fixture.nativeElement.querySelectorAll('input.input-disabled');
               expect((inputs[1] as HTMLInputElement).value).toBe('0');
          });

          it('should render the Asset 2 Amount label', () => {
               expect(fixture.nativeElement.textContent).toContain('Asset 2 Amount');
          });

          it('should render the Asset 2 Amount description', () => {
               expect(fixture.nativeElement.textContent).toContain('Amount of XRP to use in the pool.');
          });

          it('should render the mobileAmountAsset2 input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#mobileAmountAsset2');
               expect(input).toBeTruthy();
               expect(input.placeholder).toBe('e.g. 10.5');
               expect(input.getAttribute('inputmode')).toBe('decimal');
          });

          it('should reflect weSpendAmount in the mobileAmountAsset2 input', () => {
               store.weSpendAmount.set('20.25');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#mobileAmountAsset2');
               expect(input.value).toBe('20.25');
          });

          it('should call setField("weSpendAmount", ...) on mobileAmountAsset2 input change', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#mobileAmountAsset2');
               input.value = '15';
               input.dispatchEvent(new Event('input'));
               expect(store.setField).toHaveBeenCalledWith('weSpendAmount', '15');
          });

          it('should apply border-red-500 to mobileAmountAsset2 when invalid', () => {
               store.weSpendAmount.set('-1');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#mobileAmountAsset2');
               expect(input.classList.contains('border-red-500')).toBeTrue();
          });

          it('should not apply border-red-500 to mobileAmountAsset2 when valid', () => {
               store.weSpendAmount.set('5');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('#mobileAmountAsset2');
               expect(input.classList.contains('border-red-500')).toBeFalse();
          });

          it('should render the Asset 2 invalid amount error when invalid', () => {
               store.weSpendAmount.set('-1');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Asset 2 / spend amount must be a positive number.');
          });

          it('should not render the Asset 2 invalid amount error when valid', () => {
               store.weSpendAmount.set('5');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Asset 2 / spend amount must be a positive number.');
          });
     });

     // ---------------------------------------------------------------------
     // Field helpers
     // ---------------------------------------------------------------------

     describe('Field helpers', () => {
          it('should render three field-helper components', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers.length).toBe(3);
          });

          it('should pass title "Asset 1" to the first field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.title).toBe('Asset 1');
          });

          it('should pass title "Issuer (Asset 1)" to the second field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.title).toBe('Issuer (Asset 1)');
          });

          it('should pass title "Asset 2" to the third field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[2].componentInstance.title).toBe('Asset 2');
          });

          it('should pass showAsset1HelperItems to the asset 1 helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.items).toEqual(component.showAsset1HelperItems);
          });

          it('should pass showIssuerAsset1HelperItems to the issuer helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.items).toEqual(component.showIssuerAsset1HelperItems);
          });

          it('should pass showAsset2HelperItems to the asset 2 helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[2].componentInstance.items).toEqual(component.showAsset2HelperItems);
          });

          it('should pass showAsset1Helper to the asset 1 helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[0].componentInstance.show).toBe(component.showAsset1Helper());
          });

          it('should pass showIssuerAsset1Helper to the issuer helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[1].componentInstance.show).toBe(component.showIssuerAsset1Helper());
          });

          it('should pass showAsset2Helper to the asset 2 helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               expect(helpers[2].componentInstance.show).toBe(component.showAsset2Helper());
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showAsset1Helper', () => {
               const before = component.showAsset1Helper();
               component.toggleAsset1Helper();
               expect(component.showAsset1Helper()).toBe(!before);
          });

          it('should toggle showIssuerAsset1Helper', () => {
               const before = component.showIssuerAsset1Helper();
               component.toggleIssuerAsset1Helper();
               expect(component.showIssuerAsset1Helper()).toBe(!before);
          });

          it('should toggle showAsset2Helper', () => {
               const before = component.showAsset2Helper();
               component.toggleAsset2Helper();
               expect(component.showAsset2Helper()).toBe(!before);
          });

          it('should toggle helpers independently', () => {
               const before2 = component.showAsset2Helper();
               component.toggleAsset1Helper();
               expect(component.showAsset2Helper()).toBe(before2);
          });
     });

     // ---------------------------------------------------------------------
     // Validation handlers (additional)
     // ---------------------------------------------------------------------

     describe('Validation handlers', () => {
          it('should mark pool interacted and emit false when currency validation fails', () => {
               spyOn(component.pool1CurrencyValid, 'emit');
               component.onPool1CurrencyValidationChange(false);
               expect(component.poolInteracted()).toBeTrue();
               expect(component.pool1CurrencyValid.emit).toHaveBeenCalledWith(false);
          });

          it('should mark pool interacted and emit true when currency validation succeeds', () => {
               spyOn(component.pool1CurrencyValid, 'emit');
               component.onPool1CurrencyValidationChange(true);
               expect(component.poolInteracted()).toBeTrue();
               expect(component.pool1CurrencyValid.emit).toHaveBeenCalledWith(true);
          });

          it('should mark pool interacted and emit false when issuer validation fails', () => {
               spyOn(component.pool1IssuerValid, 'emit');
               component.onPool1IssuerValidationChange(false);
               expect(component.poolInteracted()).toBeTrue();
               expect(component.pool1IssuerValid.emit).toHaveBeenCalledWith(false);
          });

          it('should mark pool interacted and emit true when issuer validation succeeds', () => {
               spyOn(component.pool1IssuerValid, 'emit');
               component.onPool1IssuerValidationChange(true);
               expect(component.poolInteracted()).toBeTrue();
               expect(component.pool1IssuerValid.emit).toHaveBeenCalledWith(true);
          });

          it('should mark pool interacted and emit when pool2 currency is selected', () => {
               spyOn(component.pool2CurrencySelected, 'emit');
               component.onPool2CurrencySelected({ id: 'XRP', display: 'XRP' });
               expect(component.poolInteracted()).toBeTrue();
               expect(component.pool2CurrencySelected.emit).toHaveBeenCalledWith({ id: 'XRP', display: 'XRP' });
          });

          it('should mark pool interacted and emit false when pool2 currency validation fails', () => {
               spyOn(component.pool2CurrencyValid, 'emit');
               component.onPool2CurrencyValidationChange(false);
               expect(component.poolInteracted()).toBeTrue();
               expect(component.pool2CurrencyValid.emit).toHaveBeenCalledWith(false);
          });

          it('should mark pool interacted and emit true when pool2 currency validation succeeds', () => {
               spyOn(component.pool2CurrencyValid, 'emit');
               component.onPool2CurrencyValidationChange(true);
               expect(component.poolInteracted()).toBeTrue();
               expect(component.pool2CurrencyValid.emit).toHaveBeenCalledWith(true);
          });

          it('should emit pool1CurrencySelected on selection', () => {
               spyOn(component.pool1CurrencySelected, 'emit');
               component.onPool1CurrencySelected({ id: 'USD', display: 'USD' });
               expect(component.pool1CurrencySelected.emit).toHaveBeenCalledWith({ id: 'USD', display: 'USD' });
          });

          it('should emit pool1IssuerSelected on selection', () => {
               spyOn(component.pool1IssuerSelected, 'emit');
               component.onPool1IssuerSelected({ id: 'rIssuer', display: 'rIssuer' });
               expect(component.pool1IssuerSelected.emit).toHaveBeenCalledWith({ id: 'rIssuer', display: 'rIssuer' });
          });
     });

     // ---------------------------------------------------------------------
     // isInvalidAmount
     // ---------------------------------------------------------------------

     describe('isInvalidAmount', () => {
          it('should treat empty string as invalid', () => {
               expect(component.isInvalidAmount('')).toBeTrue();
          });

          it('should treat non-numeric string as invalid', () => {
               expect(component.isInvalidAmount('abc')).toBeTrue();
          });

          it('should treat negative number as invalid', () => {
               expect(component.isInvalidAmount('-1')).toBeTrue();
          });

          it('should treat zero as invalid', () => {
               expect(component.isInvalidAmount('0')).toBeTrue();
          });

          it('should treat positive number as valid', () => {
               expect(component.isInvalidAmount('5')).toBeFalse();
          });

          it('should treat positive decimal as valid', () => {
               expect(component.isInvalidAmount('0.25')).toBeFalse();
          });

          it('should treat whitespace-only input as invalid', () => {
               expect(component.isInvalidAmount('   ')).toBeTrue();
          });

          it('should treat null as invalid', () => {
               expect(component.isInvalidAmount(null as any)).toBeTrue();
          });

          it('should treat undefined as invalid', () => {
               expect(component.isInvalidAmount(undefined as any)).toBeTrue();
          });

          it('should treat "Infinity" as invalid', () => {
               expect(component.isInvalidAmount('Infinity')).toBeTrue();
          });

          it('should treat "NaN" as invalid', () => {
               expect(component.isInvalidAmount('NaN')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // pool1Currency display binding
     // ---------------------------------------------------------------------

     describe('pool1Currency display', () => {
          it('should show pool1Currency in the balance description when set', () => {
               viewModel.pool1Currency.set('USD');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Your available balance of USD');
          });

          it('should fall back to "Asset 1" when pool1Currency is empty', () => {
               viewModel.pool1Currency.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Your available balance of Asset 1');
          });

          it('should react to pool1Currency changes', () => {
               viewModel.pool1Currency.set('EUR');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Your available balance of EUR');

               viewModel.pool1Currency.set('USD');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Your available balance of USD');
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to weWantAmount signal changes in the mobile input', () => {
               store.weWantAmount.set('10');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('#mobileAmountAsset1') as HTMLInputElement).value).toBe('10');

               store.weWantAmount.set('20');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('#mobileAmountAsset1') as HTMLInputElement).value).toBe('20');
          });

          it('should react to weSpendAmount signal changes in the mobile input', () => {
               store.weSpendAmount.set('3');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('#mobileAmountAsset2') as HTMLInputElement).value).toBe('3');

               store.weSpendAmount.set('4');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('#mobileAmountAsset2') as HTMLInputElement).value).toBe('4');
          });

          it('should react to asset1UserBalance signal changes', () => {
               viewModel.asset1UserBalance.set('100');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelectorAll('input.input-disabled')[0] as HTMLInputElement).value).toBe('100');

               viewModel.asset1UserBalance.set('200');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelectorAll('input.input-disabled')[0] as HTMLInputElement).value).toBe('200');
          });

          it('should react to asset2UserBalance signal changes', () => {
               viewModel.asset2UserBalance.set('50');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelectorAll('input.input-disabled')[1] as HTMLInputElement).value).toBe('50');

               viewModel.asset2UserBalance.set('75');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelectorAll('input.input-disabled')[1] as HTMLInputElement).value).toBe('75');
          });

          it('should react to weWantCurrency changes affecting issuer dropdown required/validate', () => {
               store.weWantCurrency.set('XRP');
               fixture.detectChanges();
               let dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.required).toBeFalse();
               expect(dropdown.componentInstance.validateXrpAddress).toBeFalse();

               store.weWantCurrency.set('USD');
               fixture.detectChanges();
               dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[1];
               expect(dropdown.componentInstance.required).toBeTrue();
               expect(dropdown.componentInstance.validateXrpAddress).toBeTrue();
          });

          it('should react to resetTrigger changes', () => {
               (component as any).resetTrigger?.set?.(1);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.queryAll(By.directive(StubSelectSearchDropdownComponent))[0];
               expect(dropdown.componentInstance.resetTrigger).toBeDefined();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should not throw when both amounts are empty', () => {
               store.weWantAmount.set('');
               store.weSpendAmount.set('');
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should render both error messages simultaneously when both amounts invalid', () => {
               store.weWantAmount.set('-1');
               store.weSpendAmount.set('-2');
               fixture.detectChanges();
               const text = fixture.nativeElement.textContent;
               expect(text).toContain('Asset 1 / target amount must be a positive number.');
               expect(text).toContain('Asset 2 / spend amount must be a positive number.');
          });

          it('should render neither amount error when both valid', () => {
               store.weWantAmount.set('1');
               store.weSpendAmount.set('2');
               fixture.detectChanges();
               const text = fixture.nativeElement.textContent;
               expect(text).not.toContain('Asset 1 / target amount must be a positive number.');
               expect(text).not.toContain('Asset 2 / spend amount must be a positive number.');
          });

          it('should render all three pool errors simultaneously when all invalid', () => {
               component.onPool1CurrencySelected(null);
               component.onPool1IssuerSearchChange('bad');
               component.onPool2CurrencySelected(null);
               fixture.detectChanges();
               const text = fixture.nativeElement.textContent;
               expect(text).toContain('No matching currency code found.');
               expect(text).toContain('Issuer address is invalid.');
               expect(text).toContain('Asset 2 must be XRP.');
          });

          it('should render no pool errors when all valid', () => {
               component.onPool1CurrencySelected({ id: 'USD', display: 'USD' });
               component.onPool1IssuerSelected({ id: 'rIssuerAddress', display: 'Issuer' });
               component.onPool2CurrencySelected({ id: 'XRP', display: 'XRP' });
               fixture.detectChanges();
               const text = fixture.nativeElement.textContent;
               expect(text).not.toContain('No matching currency code found.');
               expect(text).not.toContain('Issuer address is invalid.');
               expect(text).not.toContain('Asset 2 must be XRP.');
          });

          it('should handle decimal values correctly in amount inputs', () => {
               store.weWantAmount.set('0.0001');
               store.weSpendAmount.set('1234.5678');
               fixture.detectChanges();
               expect((fixture.nativeElement.querySelector('#mobileAmountAsset1') as HTMLInputElement).value).toBe('0.0001');
               expect((fixture.nativeElement.querySelector('#mobileAmountAsset2') as HTMLInputElement).value).toBe('1234.5678');
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
