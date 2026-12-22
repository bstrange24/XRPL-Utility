import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, Directive } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';
import * as xrpl from 'xrpl';

import { TrustlineIssueComponent } from './trustline-issue.component';
import { TrustlineViewModelService } from '../../../../services/trustlines/trustline-view-model/trustline-view-model.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroQuestionMarkCircle } from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: '<div data-testid="select-dropdown" [attr.data-placeholder]="placeholder" [attr.data-validate]="validateOn" [attr.data-xrp]="validateXrpAddress" [attr.data-clear]="showClearButton" [attr.data-escape]="clearOnEscape" [attr.data-close]="closeWhenInvalid"></div>',
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() searchQueryInput: any;
     @Input() validateXrpAddress: any;
     @Input() showClearButton: any;
     @Input() clearOnEscape: any;
     @Input() validateOn: any;
     @Input() closeWhenInvalid: any;
     @Input() placeholder: any;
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
     selector: 'app-transaction-options-section',
     standalone: true,
     template: '<div data-testid="tx-options-section" [attr.data-tab]="activeTab"></div>',
})
class StubTransactionOptionsSectionComponent {
     @Input() activeTab: any;
     @Input() permissionedDomainItems: any;
     @Output() optionsValidationChange = new EventEmitter<any>();
}

@Directive({
     selector: '[app-focus-border]',
     standalone: true,
})
class StubFocusBorderDirective {}

/* ==================== TEST SUITE ==================== */

describe('TrustlineIssueComponent', () => {
     let component: TrustlineIssueComponent;
     let fixture: ComponentFixture<TrustlineIssueComponent>;

     let viewModelSpy: any;
     let xrplTxOptionsStore: any;
     let txUiService: any;
     let permissionedDomainStoreService: any;
     let themeService: any;

     const mockDestinationItems = [
          { id: 'rDest1', display: 'Destination 1', secondary: 'rDest1' },
          { id: 'rDest2', display: 'Destination 2', secondary: 'rDest2' },
     ];

     const mockSelectedItem = { id: 'rDest1', display: 'Destination 1' };

     const mockPermissionedDomainItems = [
          { id: 'domain-1', display: 'Domain 1' },
          { id: 'domain-2', display: 'Domain 2' },
     ];

     beforeEach(async () => {
          viewModelSpy = {
               formTitle: signal('Issue Currency'),
               hintText: signal('Issue a new currency token'),
          };

          xrplTxOptionsStore = {
               destinationTag: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          txUiService = {
               wantsOptions: signal(false),
               toggleOptions: jasmine.createSpy('toggleOptions'),
          };

          permissionedDomainStoreService = {
               domainId: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          themeService = {
               darkMode$: of(false),
          };

          await TestBed.configureTestingModule({
               imports: [TrustlineIssueComponent, FormsModule, NgIcon],
               providers: [
                    provideNoopAnimations(),
                    { provide: TrustlineViewModelService, useValue: viewModelSpy },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStore },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: PermissionedDomainStoreService, useValue: permissionedDomainStoreService },
                    { provide: ThemeService, useValue: themeService },
                    { provide: UtilsService, useValue: {} },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroQuestionMarkCircle }),
               ],
          })
               .overrideComponent(TrustlineIssueComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubFieldHelperComponent, StubTransactionOptionsSectionComponent, StubFocusBorderDirective, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(TrustlineIssueComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('view', {});
          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('selectedDestinationItem', null);
          fixture.componentRef.setInput('destinationSearchQuery', '');
          component.activeTab = 'issueCurrency';
          component.destinationTag = '';

          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should have activeTab input', () => {
               expect(component.activeTab).toBe('issueCurrency');
          });

          it('should accept clawbackTokens tab', () => {
               component.activeTab = 'clawbackTokens';
               expect(component.activeTab).toBe('clawbackTokens');
          });

          it('should have destinationTag input', () => {
               component.destinationTag = '12345';
               expect(component.destinationTag).toBe('12345');
          });

          it('should have empty destinationTag as default', () => {
               expect(component.destinationTag).toBe('');
          });

          it('should have view input', () => {
               const viewData = { test: 'data' };
               fixture.componentRef.setInput('view', viewData);
               fixture.detectChanges();
               expect(component.view()).toEqual(viewData);
          });

          it('should have destinationItems input', () => {
               expect(component.destinationItems()).toEqual(mockDestinationItems);
          });

          it('should have selectedDestinationItem input', () => {
               fixture.componentRef.setInput('selectedDestinationItem', mockSelectedItem);
               fixture.detectChanges();
               expect(component.selectedDestinationItem()).toEqual(mockSelectedItem);
          });

          it('should accept null selectedDestinationItem', () => {
               fixture.componentRef.setInput('selectedDestinationItem', null);
               fixture.detectChanges();
               expect(component.selectedDestinationItem()).toBeNull();
          });

          it('should have destinationSearchQuery input', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'search term');
               fixture.detectChanges();
               expect(component.destinationSearchQuery()).toBe('search term');
          });

          it('should have canSubmit input with default false', () => {
               expect(component.canSubmit()).toBeFalse();
          });

          it('should accept canSubmit as true', () => {
               fixture.componentRef.setInput('canSubmit', true);
               fixture.detectChanges();
               expect(component.canSubmit()).toBeTrue();
          });

          it('should emit performAction when called', () => {
               spyOn(component.performAction, 'emit');
               component.performAction.emit();
               expect(component.performAction.emit).toHaveBeenCalled();
          });

          it('should emit clearFields when called', () => {
               spyOn(component.clearFields, 'emit');
               component.clearFields.emit();
               expect(component.clearFields.emit).toHaveBeenCalled();
          });

          it('should emit searchQueryChange when called', () => {
               spyOn(component.searchQueryChange, 'emit');
               component.searchQueryChange.emit('test query');
               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('test query');
          });

          it('should emit destinationChange when called', () => {
               spyOn(component.destinationChange, 'emit');
               const destination = { id: 'rTest', display: 'Test' };
               component.destinationChange.emit(destination);
               expect(component.destinationChange.emit).toHaveBeenCalledWith(destination);
          });

          it('should emit destinationTagChange when destinationTag changes', () => {
               spyOn(component.destinationTagChange, 'emit');
               component.destinationTag = '67890';
               component.destinationTagChange.emit(component.destinationTag);
               expect(component.destinationTagChange.emit).toHaveBeenCalledWith('67890');
          });

          it('should emit searchQueryChange with the query', () => {
               spyOn(component.searchQueryChange, 'emit');
               component.handleSearchQueryChange('new search');
               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('new search');
          });

          it('should emit empty string when passed empty', () => {
               spyOn(component.searchQueryChange, 'emit');
               component.handleSearchQueryChange('');
               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('');
          });

          it('should emit destinationChange with the item', () => {
               spyOn(component.destinationChange, 'emit');
               const item = { id: 'rNewDest', display: 'New Destination' };
               component.handleDestinationChange(item);
               expect(component.destinationChange.emit).toHaveBeenCalledWith(item);
          });

          it('should emit null when null is passed', () => {
               spyOn(component.destinationChange, 'emit');
               component.handleDestinationChange(null);
               expect(component.destinationChange.emit).toHaveBeenCalledWith(null);
          });

          it('should show different labels based on activeTab', () => {
               expect(component.activeTab).toBe('issueCurrency');
               component.activeTab = 'clawbackTokens';
               expect(component.activeTab).toBe('clawbackTokens');
          });

          it('should show formTitle and hintText from viewModel when activeTab is issueCurrency', () => {
               component.activeTab = 'issueCurrency';
               expect(viewModelSpy.formTitle()).toBe('Issue Currency');
               expect(viewModelSpy.hintText()).toBe('Issue a new currency token');
          });

          it('should show generic destination label when activeTab is clawbackTokens', () => {
               component.activeTab = 'clawbackTokens';
               expect(component.activeTab).toBe('clawbackTokens');
          });

          it('should update destinationTag when ngModel changes', () => {
               component.destinationTag = '99999';
               expect(component.destinationTag).toBe('99999');
          });

          it('should emit destinationTagChange when destination tag is updated', () => {
               spyOn(component.destinationTagChange, 'emit');
               component.destinationTag = '55555';
               component.destinationTagChange.emit('55555');
               expect(component.destinationTagChange.emit).toHaveBeenCalledWith('55555');
          });

          it('should handle empty destination tag', () => {
               component.destinationTag = '';
               expect(component.destinationTag).toBe('');
          });

          it('should handle numeric destination tag as string', () => {
               component.destinationTag = '12345';
               expect(component.destinationTag).toBe('12345');
          });

          it('should have viewModel injected', () => {
               expect(component.viewModel).toBe(viewModelSpy);
          });

          it('should access viewModel properties', () => {
               expect(viewModelSpy.formTitle()).toBeDefined();
               expect(viewModelSpy.hintText()).toBeDefined();
          });

          it('should handle empty destinationItems', () => {
               fixture.componentRef.setInput('destinationItems', []);
               fixture.detectChanges();
               expect(component.destinationItems()).toEqual([]);
          });

          it('should handle undefined selectedDestinationItem', () => {
               fixture.componentRef.setInput('selectedDestinationItem', undefined);
               fixture.detectChanges();
               expect(component.selectedDestinationItem()).toBeUndefined();
          });

          it('should handle empty destinationSearchQuery', () => {
               fixture.componentRef.setInput('destinationSearchQuery', '');
               fixture.detectChanges();
               expect(component.destinationSearchQuery()).toBe('');
          });

          it('should handle undefined view input', () => {
               fixture.componentRef.setInput('view', undefined);
               fixture.detectChanges();
               expect(component.view()).toBeUndefined();
          });

          it('should handle special characters in destinationTag', () => {
               component.destinationTag = '@#$%';
               expect(component.destinationTag).toBe('@#$%');
          });

          it('should handle very long destination tag', () => {
               const longTag = '1'.repeat(100);
               component.destinationTag = longTag;
               expect(component.destinationTag).toBe(longTag);
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the outer space-y-2 container', () => {
               expect(fixture.nativeElement.querySelector('.space-y-2')).toBeTruthy();
          });

          it('should render the option-toggle-row container', () => {
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // activeTab === 'issueCurrency'
     // ---------------------------------------------------------------------

     describe('activeTab === issueCurrency', () => {
          beforeEach(() => {
               component.activeTab = 'issueCurrency';
               fixture.detectChanges();
          });

          it('should render the formTitle from viewModel', () => {
               expect(fixture.nativeElement.textContent).toContain('Issue Currency');
          });

          it('should render the hintText from viewModel', () => {
               expect(fixture.nativeElement.textContent).toContain('Issue a new currency token');
          });

          it('should render the Destination label from formTitle', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="formTitle"]');
               expect(label).toBeTruthy();
          });

          it('should render the question-mark toggle button', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroQuestionMarkCircle"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call toggleDestinationHelper when the destination toggle is clicked', () => {
               spyOn(component, 'toggleDestinationHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleDestinationHelper).toHaveBeenCalled();
          });

          it('should render the destination dropdown', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="select-dropdown"]')).toBeTruthy();
          });

          it('should pass destinationItems to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual(mockDestinationItems);
          });

          it('should pass selectedDestinationItem to the dropdown', () => {
               fixture.componentRef.setInput('selectedDestinationItem', mockSelectedItem);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(mockSelectedItem);
          });

          it('should pass destinationSearchQuery to the dropdown', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'rDest');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.searchQueryInput).toBe('rDest');
          });

          it('should pass validateXrpAddress=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.validateXrpAddress).toBeTrue();
          });

          it('should pass showClearButton=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.showClearButton).toBeTrue();
          });

          it('should pass clearOnEscape=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.clearOnEscape).toBeTrue();
          });

          it('should pass validateOn=blur to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.validateOn).toBe('blur');
          });

          it('should pass closeWhenInvalid=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.closeWhenInvalid).toBeTrue();
          });

          it('should pass placeholder to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.placeholder).toBe('Enter or select destination address');
          });

          it('should wire (searchQueryChange) to handleSearchQueryChange', () => {
               spyOn(component, 'handleSearchQueryChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.searchQueryChange.emit('rDest');
               expect(component.handleSearchQueryChange).toHaveBeenCalledWith('rDest');
          });

          it('should wire (valueChange) to handleDestinationChange', () => {
               spyOn(component, 'handleDestinationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit(mockSelectedItem);
               expect(component.handleDestinationChange).toHaveBeenCalledWith(mockSelectedItem);
          });

          it('should wire (isValid) to onDestinationValidationChange', () => {
               spyOn(component, 'onDestinationValidationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onDestinationValidationChange).toHaveBeenCalledWith(true);
          });

          it('should pass title "Issue To" to the field-helper', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.title).toBe('Issue To');
          });

          it('should pass iouDestinationHelperItems to the field-helper', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.items).toBe(component.iouDestinationHelperItems);
          });

          it('should pass showIouDestinationHelper to the field-helper', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBe(component.showIouDestinationHelper());
          });
     });

     // ---------------------------------------------------------------------
     // activeTab === 'sendCurrency'
     // ---------------------------------------------------------------------

     describe('activeTab === sendCurrency', () => {
          beforeEach(() => {
               component.activeTab = 'sendCurrency';
               fixture.detectChanges();
          });

          it('should render the formTitle from viewModel', () => {
               expect(fixture.nativeElement.textContent).toContain('Issue Currency');
          });

          it('should render the hintText from viewModel', () => {
               expect(fixture.nativeElement.textContent).toContain('Issue a new currency token');
          });

          it('should render the Destination label from formTitle', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="formTitle"]');
               expect(label).toBeTruthy();
          });

          it('should call toggleDestinationHelper when the destination toggle is clicked', () => {
               spyOn(component, 'toggleDestinationHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleDestinationHelper).toHaveBeenCalled();
          });

          it('should pass title "Destination" to the field-helper', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.title).toBe('Destination');
          });
     });

     // ---------------------------------------------------------------------
     // activeTab === 'clawbackTokens' (else branch)
     // ---------------------------------------------------------------------

     describe('activeTab === clawbackTokens', () => {
          beforeEach(() => {
               component.activeTab = 'clawbackTokens';
               fixture.detectChanges();
          });

          it('should render the "Destination" label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="destination"]');
               expect(label).toBeTruthy();
               expect(label.textContent.trim()).toBe('Destination');
          });

          it('should render the generic destination description', () => {
               expect(fixture.nativeElement.textContent).toContain('The unique address of the account receiving the IOU payment.');
          });

          it('should call toggleDestinationHelper when the destination toggle is clicked', () => {
               spyOn(component, 'toggleDestinationHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleDestinationHelper).toHaveBeenCalled();
          });

          it('should pass title "Destination" to the field-helper', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.title).toBe('Destination');
          });
     });

     // ---------------------------------------------------------------------
     // Optional fields toggle
     // ---------------------------------------------------------------------

     describe('Optional fields toggle', () => {
          it('should render the option-toggle-label', () => {
               expect(fixture.nativeElement.querySelector('.option-toggle-label')).toBeTruthy();
          });

          it('should render the sliders-horizontal lucide icon', () => {
               expect(fixture.nativeElement.querySelector('lucide-icon[name="sliders-horizontal"]')).toBeTruthy();
          });

          it('should render the "Include option fields in transaction" text', () => {
               expect(fixture.nativeElement.textContent).toContain('Include option fields in transaction');
          });

          it('should call onOptionalFieldsToggled when the toggle label is clicked', () => {
               spyOn(component, 'onOptionalFieldsToggled');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggleBtn = Array.from(buttons).find((b: any) => b.textContent?.includes('Include option fields in transaction')) as HTMLButtonElement;
               toggleBtn.click();
               expect(component.onOptionalFieldsToggled).toHaveBeenCalledWith(!txUiService.wantsOptions());
          });

          it('should call toggleOptionalFieldsHelper when the optional fields toggle is clicked', () => {
               spyOn(component, 'toggleOptionalFieldsHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggleBtn = Array.from(buttons).find((b: any) => b.getAttribute('title') === 'Include option fields in transaction') as HTMLButtonElement;
               toggleBtn.click();
               expect(component.toggleOptionalFieldsHelper).toHaveBeenCalled();
          });

          it('should render the Optional Fields field-helper', () => {
               expect(fixture.nativeElement.textContent).toContain('Optional Fields');
          });

          it('should pass optionalFieldsHelperItems to the field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const optionalHelper = helpers.find(h => h.componentInstance.title === 'Optional Fields');
               expect(optionalHelper!.componentInstance.items).toBe(component.optionalFieldsHelperItems);
          });

          it('should not render the transaction options section when wantsOptions is false', () => {
               txUiService.wantsOptions.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeNull();
          });

          it('should render the transaction options section when wantsOptions is true', () => {
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeTruthy();
          });

          it('should pass activeTab "issueCurrency" to the transaction options section', () => {
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               const section = fixture.debugElement.query(By.directive(StubTransactionOptionsSectionComponent));
               expect(section.componentInstance.activeTab).toBe('issueCurrency');
          });

          it('should pass permissionedDomainItems to the transaction options section', () => {
               fixture.componentRef.setInput('permissionedDomainItems', mockPermissionedDomainItems);
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               const section = fixture.debugElement.query(By.directive(StubTransactionOptionsSectionComponent));
               expect(section.componentInstance.permissionedDomainItems).toEqual(mockPermissionedDomainItems);
          });

          it('should wire (optionsValidationChange) to onOptionsValidationChange', () => {
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               spyOn(component, 'onOptionsValidationChange');
               const section = fixture.debugElement.query(By.directive(StubTransactionOptionsSectionComponent));
               section.componentInstance.optionsValidationChange.emit({ hasError: true, message: 'bad', errors: ['bad'] });
               expect(component.onOptionsValidationChange).toHaveBeenCalledWith({ hasError: true, message: 'bad', errors: ['bad'] });
          });

          it('should react to wantsOptions changes', () => {
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeTruthy();

               txUiService.wantsOptions.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showIouDestinationHelper', () => {
               const before = component.showIouDestinationHelper();
               component.toggleDestinationHelper();
               expect(component.showIouDestinationHelper()).toBe(!before);
          });

          it('should toggle back to false on second call', () => {
               const before = component.showIouDestinationHelper();
               component.toggleDestinationHelper();
               component.toggleDestinationHelper();
               expect(component.showIouDestinationHelper()).toBe(before);
          });

          it('should toggle showIouDestinationTagHelper', () => {
               const before = component.showIouDestinationTagHelper();
               component.toggleDestinationTagHelper();
               expect(component.showIouDestinationTagHelper()).toBe(!before);
          });

          it('should toggle showOptionalFieldsHelper', () => {
               const before = component.showOptionalFieldsHelper();
               component.toggleOptionalFieldsHelper();
               expect(component.showOptionalFieldsHelper()).toBe(!before);
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('onDestinationValidationChange', () => {
          it('should update isDestinationValid signal to true', () => {
               component.onDestinationValidationChange(true);
               expect(component.isDestinationValid()).toBeTrue();
          });

          it('should update isDestinationValid signal to false', () => {
               component.onDestinationValidationChange(false);
               expect(component.isDestinationValid()).toBeFalse();
          });
     });

     describe('handleSearchQueryChange — additional', () => {
          it('should update destinationSearchValue', () => {
               component.handleSearchQueryChange('rDest');
               expect(component.destinationSearchValue()).toBe('rDest');
          });

          it('should mark destinationInteracted when query is non-empty', () => {
               component.handleSearchQueryChange('rDest');
               expect(component.destinationInteracted()).toBeTrue();
          });

          it('should clear destinationInteracted when query is empty', () => {
               component.handleSearchQueryChange('');
               expect(component.destinationInteracted()).toBeFalse();
          });

          it('should clear destinationInteracted when query is whitespace only', () => {
               component.handleSearchQueryChange('   ');
               expect(component.destinationInteracted()).toBeFalse();
          });

          it('should trim the query before storing', () => {
               component.handleSearchQueryChange('  rDest  ');
               expect(component.destinationSearchValue()).toBe('rDest');
          });
     });

     describe('handleDestinationChange — additional', () => {
          it('should update destinationSearchValue when item is provided', () => {
               component.handleDestinationChange(mockSelectedItem);
               expect(component.destinationSearchValue()).toBe('rDest1');
          });

          it('should mark destinationInteracted when item is provided', () => {
               component.handleDestinationChange(mockSelectedItem);
               expect(component.destinationInteracted()).toBeTrue();
          });

          it('should clear destinationSearchValue when null is passed', () => {
               component.destinationSearchValue.set('rDest1');
               component.handleDestinationChange(null);
               expect(component.destinationSearchValue()).toBe('');
          });

          it('should clear destinationInteracted when null is passed', () => {
               component.destinationSearchValue.set('rDest1');
               component.destinationInteracted.set(true);
               component.handleDestinationChange(null);
               expect(component.destinationInteracted()).toBeFalse();
          });

          it('should set empty destinationSearchValue when item has no id', () => {
               component.handleDestinationChange({ display: 'No ID' });
               expect(component.destinationSearchValue()).toBe('');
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

     describe('onOptionalFieldsToggled', () => {
          it('should call txUiService.toggleOptions with enabled', () => {
               component.onOptionalFieldsToggled(true);
               expect(txUiService.toggleOptions).toHaveBeenCalledWith(true);
          });

          it('should clear destinationTag when disabled', () => {
               component.onOptionalFieldsToggled(false);
               expect(xrplTxOptionsStore.setField).toHaveBeenCalledWith('destinationTag', '');
          });

          it('should clear domainId when disabled', () => {
               component.onOptionalFieldsToggled(false);
               expect(permissionedDomainStoreService.setField).toHaveBeenCalledWith('domainId', '');
          });

          it('should not clear fields when enabled', () => {
               xrplTxOptionsStore.setField.calls.reset();
               permissionedDomainStoreService.setField.calls.reset();
               component.onOptionalFieldsToggled(true);
               expect(xrplTxOptionsStore.setField).not.toHaveBeenCalled();
               expect(permissionedDomainStoreService.setField).not.toHaveBeenCalled();
          });
     });

     describe('onOptionsValidationChange', () => {
          it('should update optionsHasError signal', () => {
               component.onOptionsValidationChange({ hasError: true, message: '', errors: [] });
               expect((component as any).optionsHasError()).toBeTrue();
          });

          it('should update optionsErrorMsg signal', () => {
               component.onOptionsValidationChange({ hasError: true, message: 'Error', errors: [] });
               expect((component as any).optionsErrorMsg()).toBe('Error');
          });

          it('should update optionsErrors signal', () => {
               component.onOptionsValidationChange({ hasError: true, message: '', errors: ['Error 1'] });
               expect((component as any).optionsErrors()).toEqual(['Error 1']);
          });

          it('should handle null message and errors', () => {
               component.onOptionsValidationChange({ hasError: false, message: null as any, errors: null as any });
               expect((component as any).optionsErrorMsg()).toBe('');
               expect((component as any).optionsErrors()).toEqual([]);
          });
     });

     // ---------------------------------------------------------------------
     // Computed signals
     // ---------------------------------------------------------------------

     describe('validationErrorMessages', () => {
          it('should return empty array when no interaction', () => {
               expect(component.validationErrorMessages()).toEqual([]);
          });

          it('should return "Destination address is invalid." when interacted with invalid address', () => {
               component.destinationSearchValue.set('not-an-address');
               component.destinationInteracted.set(true);
               expect(component.validationErrorMessages()).toContain('Destination address is invalid.');
          });

          it('should return empty array when interacted with valid address', () => {
               component.destinationSearchValue.set('rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh');
               component.destinationInteracted.set(true);
               expect(component.validationErrorMessages()).toEqual([]);
          });

          it('should return empty array when interacted but address is empty', () => {
               component.destinationSearchValue.set('');
               component.destinationInteracted.set(true);
               expect(component.validationErrorMessages()).toEqual([]);
          });

          it('should use destinationSearchQuery when destinationSearchValue is empty', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'not-an-address');
               component.destinationSearchValue.set('');
               component.destinationInteracted.set(true);
               fixture.detectChanges();
               expect(component.validationErrorMessages()).toContain('Destination address is invalid.');
          });
     });

     describe('isDestinationTagValid', () => {
          it('should return true when destinationTag is null', () => {
               xrplTxOptionsStore.destinationTag.set(null as any);
               expect(component.isDestinationTagValid()).toBeTrue();
          });

          it('should return true when destinationTag is empty string', () => {
               xrplTxOptionsStore.destinationTag.set('');
               expect(component.isDestinationTagValid()).toBeTrue();
          });

          it('should return true when destinationTag is a valid positive integer', () => {
               xrplTxOptionsStore.destinationTag.set('12345');
               expect(component.isDestinationTagValid()).toBeTrue();
          });

          it('should return true when destinationTag is 4294967295', () => {
               xrplTxOptionsStore.destinationTag.set('4294967295');
               expect(component.isDestinationTagValid()).toBeTrue();
          });

          it('should return false when destinationTag is 0', () => {
               xrplTxOptionsStore.destinationTag.set('0');
               expect(component.isDestinationTagValid()).toBeFalse();
          });

          it('should return false when destinationTag is negative', () => {
               xrplTxOptionsStore.destinationTag.set('-1');
               expect(component.isDestinationTagValid()).toBeFalse();
          });

          it('should return false when destinationTag exceeds 4294967295', () => {
               xrplTxOptionsStore.destinationTag.set('4294967296');
               expect(component.isDestinationTagValid()).toBeFalse();
          });

          it('should return false when destinationTag is not an integer', () => {
               xrplTxOptionsStore.destinationTag.set('12.5');
               expect(component.isDestinationTagValid()).toBeFalse();
          });

          it('should return false when destinationTag is not a number', () => {
               xrplTxOptionsStore.destinationTag.set('abc');
               expect(component.isDestinationTagValid()).toBeFalse();
          });
     });

     describe('isDestinationTagInvalid', () => {
          it('should return false when destinationTag is null', () => {
               xrplTxOptionsStore.destinationTag.set(null as any);
               expect(component.isDestinationTagInvalid()).toBeFalse();
          });

          it('should return false when destinationTag is empty string', () => {
               xrplTxOptionsStore.destinationTag.set('');
               expect(component.isDestinationTagInvalid()).toBeFalse();
          });

          it('should return false when destinationTag is valid', () => {
               xrplTxOptionsStore.destinationTag.set('12345');
               expect(component.isDestinationTagInvalid()).toBeFalse();
          });

          it('should return true when destinationTag is 0', () => {
               xrplTxOptionsStore.destinationTag.set('0');
               expect(component.isDestinationTagInvalid()).toBeTrue();
          });

          it('should return true when destinationTag is negative', () => {
               xrplTxOptionsStore.destinationTag.set('-1');
               expect(component.isDestinationTagInvalid()).toBeTrue();
          });

          it('should return true when destinationTag exceeds max', () => {
               xrplTxOptionsStore.destinationTag.set('4294967296');
               expect(component.isDestinationTagInvalid()).toBeTrue();
          });

          it('should return true when destinationTag is not a number', () => {
               xrplTxOptionsStore.destinationTag.set('abc');
               expect(component.isDestinationTagInvalid()).toBeTrue();
          });
     });

     describe('selectedPermissionedDomainItem', () => {
          it('should return null when domainId is empty', () => {
               permissionedDomainStoreService.domainId.set('');
               fixture.componentRef.setInput('permissionedDomainItems', mockPermissionedDomainItems);
               expect(component.selectedPermissionedDomainItem()).toBeNull();
          });

          it('should return the matching item when domainId is set', () => {
               permissionedDomainStoreService.domainId.set('domain-1');
               fixture.componentRef.setInput('permissionedDomainItems', mockPermissionedDomainItems);
               expect(component.selectedPermissionedDomainItem()).toEqual(mockPermissionedDomainItems[0]);
          });

          it('should return null when domainId does not match any item', () => {
               permissionedDomainStoreService.domainId.set('domain-unknown');
               fixture.componentRef.setInput('permissionedDomainItems', mockPermissionedDomainItems);
               expect(component.selectedPermissionedDomainItem()).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // ThemeService integration
     // ---------------------------------------------------------------------

     describe('ThemeService integration', () => {
          it('should expose isDark signal', () => {
               expect(component.isDark).toBeDefined();
          });

          it('should reflect darkMode$ value', () => {
               expect(component.isDark()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to formTitle changes', () => {
               viewModelSpy.formTitle.set('New Title');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('New Title');
          });

          it('should react to hintText changes', () => {
               viewModelSpy.hintText.set('New Hint');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('New Hint');
          });

          it('should react to wantsOptions changes', () => {
               txUiService.wantsOptions.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeNull();

               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeTruthy();
          });

          it('should react to destinationItems changes', () => {
               fixture.componentRef.setInput('destinationItems', [{ id: 'rNew', display: 'New' }]);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual([{ id: 'rNew', display: 'New' }]);
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty destinationItems', () => {
               fixture.componentRef.setInput('destinationItems', []);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedDestinationItem', () => {
               fixture.componentRef.setInput('selectedDestinationItem', null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle unknown activeTab value', () => {
               component.activeTab = 'unknown' as any;
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle very long destination search query', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'A'.repeat(500));
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
