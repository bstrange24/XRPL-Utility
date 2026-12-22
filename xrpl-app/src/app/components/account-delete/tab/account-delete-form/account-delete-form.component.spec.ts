import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AccountDeleteFormComponent } from './account-delete-form.component';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { AccountConfiguratorStoreService } from '../../../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { ActivatedRoute } from '@angular/router';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

describe('AccountDeleteFormComponent', () => {
     let component: AccountDeleteFormComponent;
     let fixture: ComponentFixture<AccountDeleteFormComponent>;

     // Services
     let connectionGuard: any;
     let txUiService: any;
     let accountConfiguratorStoreService: any;
     let route: any;
     let xrplTxOptionsStore: any;
     let walletManager: any;

     // Mock data
     const mockView = {
          deleteBlockers: jasmine.createSpy('deleteBlockers').and.returnValue([]),
          deleteWalletButtonLabel: jasmine.createSpy('deleteWalletButtonLabel').and.returnValue('Delete Account'),
          activeTab: 'deleteAccount',
     };

     const mockInfo = {
          canDelete: true,
     };

     const mockDestinationItems = [
          { id: 'rDest1', display: 'Destination 1' },
          { id: 'rDest2', display: 'Destination 2' },
     ];

     const mockSelectedDestinationItem = { id: 'rDest1', display: 'Destination 1' };
     const mockDestinationSearchQuery = '';

     beforeEach(async () => {
          connectionGuard = {
               isConnectionReady: jasmine.createSpy('isConnectionReady').and.returnValue(true),
          };

          txUiService = {
               wantsOptions: signal(false),
               currentStep: signal('idle'),
          };

          accountConfiguratorStoreService = {
               multiSigningEnabled: signal(false),
               regularKeySigningEnabled: signal(false),
          };

          walletManager = { wallets: signal([]) };
          xrplTxOptionsStore = {
               isMemoEnabled: jasmine.createSpy('isMemoEnabled').and.returnValue(false),
               useMultiSign: jasmine.createSpy('useMultiSign').and.returnValue(false),
               isRegularKeyAddress: jasmine.createSpy('isRegularKeyAddress').and.returnValue(false),
               isTicket: jasmine.createSpy('isTicket').and.returnValue(false),
               isSimulateEnabled: jasmine.createSpy('isSimulateEnabled').and.returnValue(false),
          };

          await TestBed.configureTestingModule({
               imports: [AccountDeleteFormComponent],
               providers: [
                    { provide: ConnectionGuardService, useValue: connectionGuard },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: AccountConfiguratorStoreService, useValue: accountConfiguratorStoreService },
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStore },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    { provide: ActivatedRoute, useValue: route },
               ],
          })
               .overrideComponent(AccountDeleteFormComponent, { set: { template: '<div></div>' } })
               .compileComponents();

          fixture = TestBed.createComponent(AccountDeleteFormComponent);
          component = fixture.componentInstance;

          // Set required inputs
          fixture.componentRef.setInput('view', mockView);
          fixture.componentRef.setInput('info', mockInfo);
          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('selectedDestinationItem', mockSelectedDestinationItem);
          fixture.componentRef.setInput('destinationSearchQuery', mockDestinationSearchQuery);
          fixture.componentRef.setInput('wantsOptions', false);
          fixture.componentRef.setInput('canSubmit', true);
          fixture.componentRef.setInput('tab', 'deleteAccount');

          fixture.detectChanges();
     });

     afterEach(() => {
          connectionGuard.isConnectionReady.calls.reset();
          if (mockView.deleteBlockers) mockView.deleteBlockers.calls.reset();
          if (mockView.deleteWalletButtonLabel) mockView.deleteWalletButtonLabel.calls.reset();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('Input properties', () => {
          it('should accept view input', () => {
               expect(component.view()).toEqual(mockView);
          });

          it('should accept info input', () => {
               expect(component.info()).toEqual(mockInfo);
          });

          it('should accept destinationItems input', () => {
               expect(component.destinationItems()).toEqual(mockDestinationItems);
          });

          it('should accept selectedDestinationItem input', () => {
               expect(component.selectedDestinationItem()).toEqual(mockSelectedDestinationItem);
          });

          it('should accept destinationSearchQuery input', () => {
               expect(component.destinationSearchQuery()).toBe('');
          });

          it('should accept wantsOptions input', () => {
               expect(component.wantsOptions()).toBeFalse();
          });

          it('should accept canSubmit input', () => {
               expect(component.canSubmit()).toBeTrue();
          });

          it('should accept tab input', () => {
               expect(component.tab()).toBe('deleteAccount');
          });

          it('should update canSubmit when changed', () => {
               fixture.componentRef.setInput('canSubmit', false);
               fixture.detectChanges();
               expect(component.canSubmit()).toBeFalse();
          });
     });

     describe('Output emitters', () => {
          it('should have performAction output', () => {
               expect(component.performAction).toBeDefined();
               expect(component.performAction.emit).toBeDefined();
          });

          it('should emit performAction when called', () => {
               spyOn(component.performAction, 'emit');
               component.performAction.emit();
               expect(component.performAction.emit).toHaveBeenCalled();
          });

          it('should have clearFields output', () => {
               expect(component.clearFields).toBeDefined();
               expect(component.clearFields.emit).toBeDefined();
          });

          it('should emit clearFields when called', () => {
               spyOn(component.clearFields, 'emit');
               component.clearFields.emit();
               expect(component.clearFields.emit).toHaveBeenCalled();
          });

          it('should have searchQueryChange output', () => {
               expect(component.searchQueryChange).toBeDefined();
               expect(component.searchQueryChange.emit).toBeDefined();
          });

          it('should emit searchQueryChange when called', () => {
               spyOn(component.searchQueryChange, 'emit');
               component.searchQueryChange.emit('test query');
               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('test query');
          });

          it('should have destinationChange output', () => {
               expect(component.destinationChange).toBeDefined();
               expect(component.destinationChange.emit).toBeDefined();
          });

          it('should emit destinationChange when called', () => {
               spyOn(component.destinationChange, 'emit');
               const mockDestination = { id: 'rDest', display: 'Destination' };
               component.destinationChange.emit(mockDestination);
               expect(component.destinationChange.emit).toHaveBeenCalledWith(mockDestination);
          });

          it('should have toggleOptions output', () => {
               expect(component.toggleOptions).toBeDefined();
               expect(component.toggleOptions.emit).toBeDefined();
          });

          it('should emit toggleOptions when called', () => {
               spyOn(component.toggleOptions, 'emit');
               component.toggleOptions.emit(true);
               expect(component.toggleOptions.emit).toHaveBeenCalledWith(true);
          });
     });

     describe('View bindings', () => {
          // it('should have deleteBlockers from view', () => {
          //      const blockers = component.view().deleteBlockers();
          //      expect(blockers).toEqual([]);
          // });

          it('should have deleteWalletButtonLabel from view', () => {
               const label = component.view().deleteWalletButtonLabel();
               expect(label).toBe('Delete Account');
          });
     });

     describe('Store bindings', () => {
          it('should have multiSigningEnabled from store', () => {
               accountConfiguratorStoreService.multiSigningEnabled.set(true);
               fixture.detectChanges();
               expect(accountConfiguratorStoreService.multiSigningEnabled()).toBeTrue();
          });

          it('should have regularKeySigningEnabled from store', () => {
               accountConfiguratorStoreService.regularKeySigningEnabled.set(true);
               fixture.detectChanges();
               expect(accountConfiguratorStoreService.regularKeySigningEnabled()).toBeTrue();
          });
     });

     describe('Connection guard bindings', () => {
          it('should have isConnectionReady from connectionGuard', () => {
               expect(component.connectionGuard.isConnectionReady()).toBeTrue();
          });
     });

     describe('TxUiService bindings', () => {
          it('should have wantsOptions from txUiService', () => {
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(component.txUiService.wantsOptions()).toBeTrue();
          });
     });

     describe('Validation and helper behavior', () => {
          it('should compute wallet presence', () => {
               walletManager.wallets.set([{ address: 'rWallet' }]);
               expect(component.hasWallets()).toBeTrue();
               walletManager.wallets.set([]);
               expect(component.hasWallets()).toBeFalse();
          });

          it('should return false for deletion when destination validation fails', () => {
               component.onDestinationValidationChange(false);
               expect(component.canDeleteWallet()).toBeFalse();
          });

          it('should normalize missing options validation fields', () => {
               component.onOptionsValidationChange({ hasError: true, message: '', errors: null as any });
               expect(component.validationErrorMessages()).not.toContain('');
          });

          it('should report options errors through hasValidationErrors', () => {
               component.onDestinationValidationChange(true);
               component.onOptionsValidationChange({ hasError: true, message: '', errors: ['Invalid URI'] });
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(component.hasValidationErrors()).toBeTrue();
               txUiService.wantsOptions.set(false);
               fixture.detectChanges();
               expect(component.hasValidationErrors()).toBeFalse();
          });

          it('should detect each enabled transaction option', () => {
               xrplTxOptionsStore.useMultiSign.and.returnValue(true);
               expect(component.hasAnyOptionEnabled()).toBeTrue();
               xrplTxOptionsStore.useMultiSign.and.returnValue(false);
               xrplTxOptionsStore.isRegularKeyAddress.and.returnValue(true);
               expect(component.hasAnyOptionEnabled()).toBeTrue();
               xrplTxOptionsStore.isRegularKeyAddress.and.returnValue(false);
               xrplTxOptionsStore.isTicket.and.returnValue(true);
               expect(component.hasAnyOptionEnabled()).toBeTrue();
               xrplTxOptionsStore.isTicket.and.returnValue(false);
               xrplTxOptionsStore.isSimulateEnabled.and.returnValue(true);
               expect(component.hasAnyOptionEnabled()).toBeTrue();
          });
          it('should enable deletion only with a valid destination and valid options', () => {
               component.onDestinationValidationChange(true);
               component.onOptionsValidationChange({ hasError: false, message: '', errors: [] });
               expect(component.canDeleteWallet()).toBeTrue();

               component.onOptionsValidationChange({ hasError: true, message: 'Invalid option', errors: ['Invalid URI'] });
               fixture.componentRef.setInput('wantsOptions', true);
               fixture.detectChanges();
               expect(component.canDeleteWallet()).toBeFalse();
               expect(component.validationErrorMessages()).toContain('Invalid URI');
          });

          it('should expose destination and options validation errors', () => {
               component.onDestinationValidationChange(false);
               fixture.componentRef.setInput('wantsOptions', false);
               fixture.detectChanges();
               expect(component.validationErrorMessages()).toContain('Destination address is invalid. Please enter a valid XRP address.');
               expect(component.hasValidationErrors()).toBeTrue();
          });

          it('should toggle destination and optional-field helpers', () => {
               component.toggleDestinationHelper();
               component.toggleOptionalFieldsHelper();
               expect(component.showDeleteDestinationHelper()).toBeTrue();
               expect(component.showOptionalFieldsHelper()).toBeTrue();
          });

          it('should detect enabled transaction options', () => {
               xrplTxOptionsStore.isMemoEnabled.and.returnValue(true);
               expect(component.hasAnyOptionEnabled()).toBeTrue();
          });

          it('should detect regular-key-only transaction options', () => {
               xrplTxOptionsStore.isMemoEnabled.and.returnValue(false);
               xrplTxOptionsStore.useMultiSign.and.returnValue(false);
               xrplTxOptionsStore.isRegularKeyAddress.and.returnValue(true);
               xrplTxOptionsStore.isTicket.and.returnValue(false);
               xrplTxOptionsStore.isSimulateEnabled.and.returnValue(false);
               expect(component.hasAnyOptionEnabled()).toBeTrue();
          });

          it('should detect ticket-only transaction options', () => {
               xrplTxOptionsStore.isMemoEnabled.and.returnValue(false);
               xrplTxOptionsStore.useMultiSign.and.returnValue(false);
               xrplTxOptionsStore.isRegularKeyAddress.and.returnValue(false);
               xrplTxOptionsStore.isTicket.and.returnValue(true);
               xrplTxOptionsStore.isSimulateEnabled.and.returnValue(false);
               expect(component.hasAnyOptionEnabled()).toBeTrue();
          });

          it('should detect simulate-only transaction options', () => {
               xrplTxOptionsStore.isMemoEnabled.and.returnValue(false);
               xrplTxOptionsStore.useMultiSign.and.returnValue(false);
               xrplTxOptionsStore.isRegularKeyAddress.and.returnValue(false);
               xrplTxOptionsStore.isTicket.and.returnValue(false);
               xrplTxOptionsStore.isSimulateEnabled.and.returnValue(true);
               expect(component.hasAnyOptionEnabled()).toBeTrue();
          });
     });

     describe('Template bindings (indirect tests)', () => {
          it('should have destinationItems available for template', () => {
               expect(component.destinationItems()).toEqual(mockDestinationItems);
          });

          it('should have selectedDestinationItem available for template', () => {
               expect(component.selectedDestinationItem()).toEqual(mockSelectedDestinationItem);
          });

          it('should have tab available for template', () => {
               expect(component.tab()).toBe('deleteAccount');
          });

          it('should show optional fields when wantsOptions is true', () => {
               fixture.componentRef.setInput('wantsOptions', true);
               fixture.detectChanges();
               expect(component.wantsOptions()).toBeTrue();
          });

          it('should hide optional fields when wantsOptions is false', () => {
               fixture.componentRef.setInput('wantsOptions', false);
               fixture.detectChanges();
               expect(component.wantsOptions()).toBeFalse();
          });
     });

     describe('Edge cases', () => {
          it('should handle canSubmit being false', () => {
               fixture.componentRef.setInput('canSubmit', false);
               fixture.detectChanges();
               expect(component.canSubmit()).toBeFalse();
          });

          it('should handle connection not ready', () => {
               connectionGuard.isConnectionReady.and.returnValue(false);
               expect(component.connectionGuard.isConnectionReady()).toBeFalse();
          });

          it('should handle deleteBlockers having blockers', () => {
               mockView.deleteBlockers.and.returnValue(['Blocked reason 1', 'Blocked reason 2']);
               fixture.detectChanges();
               const blockers = component.view().deleteBlockers();
               expect(blockers.length).toBeGreaterThan(0);
          });

          it('should handle empty destinationItems', () => {
               fixture.componentRef.setInput('destinationItems', []);
               fixture.detectChanges();
               expect(component.destinationItems()).toEqual([]);
          });

          it('should handle null selectedDestinationItem', () => {
               fixture.componentRef.setInput('selectedDestinationItem', null);
               fixture.detectChanges();
               expect(component.selectedDestinationItem()).toBeNull();
          });
     });
});

/* =========================================================================
 * TEMPLATE COVERAGE SUITE
 * Keeps the real AccountDeleteFormComponent template, stubs heavy children.
 * ========================================================================= */

@Component({ selector: 'app-select-search-dropdown', standalone: true, template: '<div data-testid="select-dropdown"></div>' })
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

@Component({ selector: 'app-field-helper', standalone: true, template: '<div data-testid="field-helper"></div>' })
class StubFieldHelperComponent {
     @Input() title: any;
     @Input() items: any;
     @Input() show: any;
}

@Component({ selector: 'app-error-message', standalone: true, template: '<div data-testid="error-message">{{ errorMessage }}</div>' })
class StubErrorMessageComponent {
     @Input() errorMessage: any;
}

@Component({ selector: 'app-toggle-slider', standalone: true, template: '<div data-testid="toggle-slider"></div>' })
class StubToggleSliderComponent {
     @Input() checked: any;
     @Input() iconName: any;
     @Output() checkedChange = new EventEmitter<boolean>();
}

@Component({ selector: 'app-transaction-options-section', standalone: true, template: '<div data-testid="tx-options-section"></div>' })
class StubTransactionOptionsSectionComponent {
     @Input() activeTab: any;
     @Output() optionsValidationChange = new EventEmitter<any>();
}

@Component({ selector: 'app-transaction-options', standalone: true, template: '<div data-testid="tx-options"></div>' })
class StubTransactionOptionsComponent {
     @Input() activeTab: any;
     @Input() multiSigningEnabled: any;
     @Input() regularKeySigningEnabled: any;
}

@Component({ selector: 'app-button-tooltip', standalone: true, template: '<div data-testid="button-tooltip"><ng-content></ng-content></div>' })
class StubButtonTooltipComponent {
     @Input() tooltipText: any;
}

describe('AccountDeleteFormComponent (template)', () => {
     let component: AccountDeleteFormComponent;
     let fixture: ComponentFixture<AccountDeleteFormComponent>;

     let connectionGuard: any;
     let txUiService: any;
     let accountConfiguratorStoreService: any;
     let xrplTxOptionsStore: any;
     let walletManager: any;

     const mockView: any = {
          deleteBlockers: signal<string[]>([]),
          deleteWalletButtonLabel: signal('Delete Account'),
          activeTab: 'deleteAccount',
          deleteInfo: signal({ deleteFee: '0.2', reserveBase: '1' }),
     };

     const mockDestinationItems = [
          { id: 'rDest1', display: 'Destination 1' },
          { id: 'rDest2', display: 'Destination 2' },
     ];
     const mockSelectedDestinationItem = { id: 'rDest1', display: 'Destination 1' };

     beforeEach(async () => {
          connectionGuard = {
               isConnectionReady: jasmine.createSpy('isConnectionReady').and.returnValue(true),
          };

          txUiService = {
               wantsOptions: signal(false),
               toggleOptions: jasmine.createSpy('toggleOptions'),
          };

          accountConfiguratorStoreService = {
               multiSigningEnabled: signal(false),
               regularKeySigningEnabled: signal(false),
          };

          walletManager = { wallets: signal([{ address: 'rWallet' }]) };

          xrplTxOptionsStore = {
               isMemoEnabled: jasmine.createSpy('isMemoEnabled').and.returnValue(false),
               useMultiSign: jasmine.createSpy('useMultiSign').and.returnValue(false),
               isRegularKeyAddress: jasmine.createSpy('isRegularKeyAddress').and.returnValue(false),
               isTicket: jasmine.createSpy('isTicket').and.returnValue(false),
               isSimulateEnabled: jasmine.createSpy('isSimulateEnabled').and.returnValue(false),
          };

          await TestBed.configureTestingModule({
               imports: [AccountDeleteFormComponent],
               providers: [
                    { provide: ConnectionGuardService, useValue: connectionGuard },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: AccountConfiguratorStoreService, useValue: accountConfiguratorStoreService },
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStore },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    { provide: ActivatedRoute, useValue: { snapshot: { queryParams: {} } } },
               ],
          })
               .overrideComponent(AccountDeleteFormComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubFieldHelperComponent, StubErrorMessageComponent, StubToggleSliderComponent, StubTransactionOptionsSectionComponent, StubTransactionOptionsComponent, StubButtonTooltipComponent],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(AccountDeleteFormComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('view', mockView);
          fixture.componentRef.setInput('info', { canDelete: true } as any);
          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('selectedDestinationItem', mockSelectedDestinationItem);
          fixture.componentRef.setInput('destinationSearchQuery', '');
          fixture.componentRef.setInput('wantsOptions', false);
          fixture.componentRef.setInput('canSubmit', true);
          fixture.componentRef.setInput('tab', 'deleteAccount');
          fixture.componentRef.setInput('lastIntendedDestination', '');
          fixture.componentRef.setInput('currentAddress', '');
          fixture.componentRef.setInput('hasWallets', true);

          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Destination card
     // ---------------------------------------------------------------------

     describe('Destination card', () => {
          it('should render the Destination Details heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Destination Details');
          });

          it('should render the heroMapPin icon in the heading', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroMapPin"]');
               expect(icon).toBeTruthy();
          });

          it('should render the Destination label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="credentialSubject"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Destination');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the destination description text', () => {
               expect(fixture.nativeElement.textContent).toContain('The address that will receive the remaining XRP after deletion.');
          });

          it('should render the destination helper toggle button with question mark icon', () => {
               const icon = fixture.nativeElement.querySelector('ng-icon[name="heroQuestionMarkCircle"]');
               expect(icon).toBeTruthy();
          });

          it('should call toggleDestinationHelper when the helper toggle is clicked', () => {
               spyOn(component, 'toggleDestinationHelper');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]')) as HTMLButtonElement;
               btn.click();
               expect(component.toggleDestinationHelper).toHaveBeenCalled();
          });

          it('should render the select-search-dropdown with destination inputs', () => {
               const dropdown = fixture.nativeElement.querySelector('[data-testid="select-dropdown"]');
               expect(dropdown).toBeTruthy();
          });

          it('should wire (searchQueryChange) from the dropdown', () => {
               spyOn(component.searchQueryChange, 'emit');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.searchQueryChange.emit('abc');
               expect(component.searchQueryChange.emit).toHaveBeenCalledWith('abc');
          });

          it('should wire (valueChange) from the dropdown', () => {
               spyOn(component.destinationChange, 'emit');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               const dest = { id: 'rDest2', display: 'Destination 2' };
               dropdown.componentInstance.valueChange.emit(dest);
               expect(component.destinationChange.emit).toHaveBeenCalledWith(dest);
          });

          it('should wire (isValid) from the dropdown to onDestinationValidationChange', () => {
               spyOn(component, 'onDestinationValidationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onDestinationValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the field-helper with title Destination', () => {
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper).toBeTruthy();
               expect(helper.componentInstance.title).toBe('Destination');
          });

          it('should pass showDeleteDestinationHelper to the field-helper', () => {
               component.toggleDestinationHelper();
               fixture.detectChanges();
               const helper = fixture.debugElement.query(By.directive(StubFieldHelperComponent));
               expect(helper.componentInstance.show).toBeTrue();
          });

          it('should render the error-message when hasWallets is true', () => {
               const err = fixture.nativeElement.querySelector('[data-testid="error-message"]');
               expect(err).toBeTruthy();
          });

          it('should include the delete fee in the error message', () => {
               const err: HTMLElement = fixture.nativeElement.querySelector('[data-testid="error-message"]');
               expect(err.textContent).toContain('deletion fee');
               expect(err.textContent).toContain('0.2');
               expect(err.textContent).toContain('XRP');
          });

          it('should include the reserve base in the error message', () => {
               const err: HTMLElement = fixture.nativeElement.querySelector('[data-testid="error-message"]');
               expect(err.textContent).toContain('base reserve');
               expect(err.textContent).toContain('1');
          });

          it('should fall back to ~0.2 when deleteFee is missing', () => {
               mockView.deleteInfo.set({});
               fixture.detectChanges();
               const err: HTMLElement = fixture.nativeElement.querySelector('[data-testid="error-message"]');
               expect(err.textContent).toContain('~0.2');
          });

          it('should fall back to ~1 when reserveBase is missing', () => {
               mockView.deleteInfo.set({});
               fixture.detectChanges();
               const err: HTMLElement = fixture.nativeElement.querySelector('[data-testid="error-message"]');
               expect(err.textContent).toContain('~1');
          });

          it('should fall back to ~0.2 when deleteInfo is null', () => {
               mockView.deleteInfo.set(null);
               fixture.detectChanges();
               const err: HTMLElement = fixture.nativeElement.querySelector('[data-testid="error-message"]');
               expect(err.textContent).toContain('~0.2');
          });

          it('should fall back to ~1 when deleteInfo is null', () => {
               mockView.deleteInfo.set(null);
               fixture.detectChanges();
               const err: HTMLElement = fixture.nativeElement.querySelector('[data-testid="error-message"]');
               expect(err.textContent).toContain('~1');
          });
     });

     // ---------------------------------------------------------------------
     // Same-address warning
     // ---------------------------------------------------------------------

     describe('Same-address warning', () => {
          it('should render the same-address warning when lastIntendedDestination equals currentAddress', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rSame');
               fixture.componentRef.setInput('currentAddress', 'rSame');
               fixture.detectChanges();

               const warning: HTMLElement = fixture.nativeElement.querySelector('.same-addrress-as-selected-account');
               expect(warning).toBeTruthy();
               expect(warning.textContent).toContain('currently active wallet');
               expect(warning.textContent).toContain('cannot send the remaining XRP to yourself');
          });

          it('should render the heroExclamationTriangle icon in the same-address warning', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rSame');
               fixture.componentRef.setInput('currentAddress', 'rSame');
               fixture.detectChanges();

               const icon = fixture.nativeElement.querySelector('.same-addrress-as-selected-account ng-icon[name="heroExclamationTriangle"]');
               expect(icon).toBeTruthy();
          });

          it('should not render the same-address warning when addresses differ', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rOther');
               fixture.componentRef.setInput('currentAddress', 'rSame');
               fixture.detectChanges();

               const warning = fixture.nativeElement.querySelector('.same-addrress-as-selected-account');
               expect(warning).toBeNull();
          });

          it('should not render the same-address warning when lastIntendedDestination is empty', () => {
               fixture.componentRef.setInput('lastIntendedDestination', '');
               fixture.componentRef.setInput('currentAddress', 'rSame');
               fixture.detectChanges();

               const warning = fixture.nativeElement.querySelector('.same-addrress-as-selected-account');
               expect(warning).toBeNull();
          });

          it('should not render the same-address warning when currentAddress is empty', () => {
               fixture.componentRef.setInput('lastIntendedDestination', 'rSame');
               fixture.componentRef.setInput('currentAddress', '');
               fixture.detectChanges();

               const warning = fixture.nativeElement.querySelector('.same-addrress-as-selected-account');
               expect(warning).toBeNull();
          });

          it('should not render the same-address warning when both are empty', () => {
               fixture.componentRef.setInput('lastIntendedDestination', '');
               fixture.componentRef.setInput('currentAddress', '');
               fixture.detectChanges();

               const warning = fixture.nativeElement.querySelector('.same-addrress-as-selected-account');
               expect(warning).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Optional fields card
     // ---------------------------------------------------------------------

     describe('Optional fields card', () => {
          it('should render the toggle-slider', () => {
               const slider = fixture.nativeElement.querySelector('[data-testid="toggle-slider"]');
               expect(slider).toBeTruthy();
          });

          it('should pass checked from txUiService.wantsOptions', () => {
               const slider = fixture.debugElement.query(By.directive(StubToggleSliderComponent));
               expect(slider.componentInstance.checked).toBeFalse();
          });

          it('should render the option fields as a green text button', () => {
               const button = fixture.nativeElement.querySelector('.option-toggle-row button.text-emerald-600');
               expect(button).toBeTruthy();
               expect(button.textContent.trim()).toBe('Include option fields in transaction');
          });

          it('should toggle options from the option fields button', () => {
               const button = fixture.nativeElement.querySelector('.option-toggle-row button.text-emerald-600');
               button.click();
               expect(txUiService.toggleOptions).toHaveBeenCalledWith(true);
          });

          it('should render the optional-fields helper toggle button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.getAttribute('title') === 'Include option fields in transaction') as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.querySelector('ng-icon[name="heroQuestionMarkCircle"]')).toBeTruthy();
          });

          it('should call toggleOptionalFieldsHelper when the helper toggle is clicked', () => {
               spyOn(component, 'toggleOptionalFieldsHelper');
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.getAttribute('title') === 'Include option fields in transaction') as HTMLButtonElement;
               btn.click();
               expect(component.toggleOptionalFieldsHelper).toHaveBeenCalled();
          });

          it('should render the field-helper with title Optional Fields', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const optionalHelper = helpers.find(h => h.componentInstance.title === 'Optional Fields');
               expect(optionalHelper).toBeTruthy();
          });

          it('should pass showOptionalFieldsHelper to the optional-fields field-helper', () => {
               component.toggleOptionalFieldsHelper();
               fixture.detectChanges();
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const optionalHelper = helpers.find(h => h.componentInstance.title === 'Optional Fields');
               expect(optionalHelper!.componentInstance.show).toBeTrue();
          });

          it('should not render the transaction options section when wantsOptions is false', () => {
               fixture.componentRef.setInput('wantsOptions', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeNull();
          });

          it('should render the transaction options section when wantsOptions is true', () => {
               fixture.componentRef.setInput('wantsOptions', true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeTruthy();
          });

          it('should pass activeTab deleteAccount to the transaction options section', () => {
               fixture.componentRef.setInput('wantsOptions', true);
               fixture.detectChanges();
               const section = fixture.debugElement.query(By.directive(StubTransactionOptionsSectionComponent));
               expect(section.componentInstance.activeTab).toBe('deleteAccount');
          });

          it('should wire (optionsValidationChange) from the options section', () => {
               fixture.componentRef.setInput('wantsOptions', true);
               fixture.detectChanges();
               spyOn(component, 'onOptionsValidationChange');
               const section = fixture.debugElement.query(By.directive(StubTransactionOptionsSectionComponent));
               section.componentInstance.optionsValidationChange.emit({ hasError: true, message: 'bad', errors: ['bad'] });
               expect(component.onOptionsValidationChange).toHaveBeenCalledWith({ hasError: true, message: 'bad', errors: ['bad'] });
          });

          it('should react to wantsOptions signal changes from txUiService', () => {
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeTruthy();

               txUiService.wantsOptions.set(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options-section"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Transaction options
     // ---------------------------------------------------------------------

     describe('Transaction options', () => {
          it('should render the transaction options component', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="tx-options"]')).toBeTruthy();
          });

          it('should pass activeTab from view().activeTab', () => {
               const opts = fixture.debugElement.query(By.directive(StubTransactionOptionsComponent));
               expect(opts.componentInstance.activeTab).toBe('deleteAccount');
          });

          it('should pass multiSigningEnabled from store', () => {
               accountConfiguratorStoreService.multiSigningEnabled.set(true);
               fixture.detectChanges();
               const opts = fixture.debugElement.query(By.directive(StubTransactionOptionsComponent));
               expect(opts.componentInstance.multiSigningEnabled).toBeTrue();
          });

          it('should pass regularKeySigningEnabled from store', () => {
               accountConfiguratorStoreService.regularKeySigningEnabled.set(true);
               fixture.detectChanges();
               const opts = fixture.debugElement.query(By.directive(StubTransactionOptionsComponent));
               expect(opts.componentInstance.regularKeySigningEnabled).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Action buttons
     // ---------------------------------------------------------------------

     describe('Action buttons — validation errors block', () => {
          it('should not render the alert-error when there are no validation errors', () => {
               fixture.componentRef.setInput('wantsOptions', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.alert-error')).toBeNull();
          });

          it('should render the alert-error when there are validation errors', () => {
               component.onDestinationValidationChange(false);
               fixture.componentRef.setInput('wantsOptions', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.alert-error')).toBeTruthy();
          });

          it('should render the heroXCircle icon in the alert', () => {
               component.onDestinationValidationChange(false);
               fixture.detectChanges();
               const icon = fixture.nativeElement.querySelector('.alert-error ng-icon[name="heroXCircle"]');
               expect(icon).toBeTruthy();
          });

          it('should render the "Please fix the following issues:" text', () => {
               component.onDestinationValidationChange(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Please fix the following issues:');
          });

          it('should render one list item per validation error message', () => {
               component.onDestinationValidationChange(false);
               component.onOptionsValidationChange({ hasError: true, message: '', errors: ['Invalid URI', 'Bad memo'] });
               fixture.componentRef.setInput('wantsOptions', true);
               fixture.detectChanges();

               const items = fixture.nativeElement.querySelectorAll('.alert-content-list li');
               expect(items.length).toBe(component.validationErrorMessages().length);
          });

          it('should render each validation error message text', () => {
               component.onOptionsValidationChange({ hasError: true, message: '', errors: ['Invalid URI'] });
               fixture.componentRef.setInput('wantsOptions', true);
               fixture.detectChanges();

               const items: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('.alert-content-list li');
               const texts = Array.from(items).map(i => i.textContent?.trim());
               expect(texts).toContain('Invalid URI');
          });
     });

     describe('Action buttons — delete button', () => {
          it('should render the delete button with label from view()', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.classList.contains('btn-red')) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe('Delete Account');
          });

          it('should render the delete button inside the button-tooltip', () => {
               const tooltip = fixture.debugElement.query(By.directive(StubButtonTooltipComponent));
               expect(tooltip).toBeTruthy();
               expect(tooltip.nativeElement.querySelector('button.btn-red')).toBeTruthy();
          });

          it('should disable the delete button when canDeleteWallet is false', () => {
               component.onDestinationValidationChange(false);
               fixture.detectChanges();
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-red');
               expect(btn.disabled).toBeTrue();
               expect(btn.getAttribute('aria-disabled')).toBe('true');
          });

          it('should enable the delete button when canDeleteWallet is true', () => {
               component.onDestinationValidationChange(true);
               component.onOptionsValidationChange({ hasError: false, message: '', errors: [] });
               fixture.detectChanges();
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-red');
               expect(btn.disabled).toBeFalse();
               expect(btn.getAttribute('aria-disabled')).toBe('false');
          });

          it('should emit performAction when the delete button is clicked and canDeleteWallet is true', () => {
               component.onDestinationValidationChange(true);
               component.onOptionsValidationChange({ hasError: false, message: '', errors: [] });
               fixture.detectChanges();
               spyOn(component.performAction, 'emit');

               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-red');
               btn.click();

               expect(component.performAction.emit).toHaveBeenCalled();
          });

          it('should not emit performAction when the delete button is clicked and canDeleteWallet is false', () => {
               component.onDestinationValidationChange(false);
               fixture.detectChanges();
               spyOn(component.performAction, 'emit');

               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-red');
               btn.click();

               expect(component.performAction.emit).not.toHaveBeenCalled();
          });

          it('should pass the "form is invalid" tooltip when canSubmit is false', () => {
               fixture.componentRef.setInput('canSubmit', false);
               fixture.detectChanges();
               const tooltip = fixture.debugElement.query(By.directive(StubButtonTooltipComponent));
               expect(tooltip.componentInstance.tooltipText).toContain('Form is invalid');
          });

          it('should pass the "blockers" tooltip when deleteBlockers has entries', () => {
               mockView.deleteBlockers.set(['blocker 1']);
               fixture.componentRef.setInput('canSubmit', true);
               fixture.detectChanges();
               const tooltip = fixture.debugElement.query(By.directive(StubButtonTooltipComponent));
               expect(tooltip.componentInstance.tooltipText).toContain('Resolve blockers first');
          });

          it('should pass the "connection not ready" tooltip when connection is not ready', () => {
               connectionGuard.isConnectionReady.and.returnValue(false);
               mockView.deleteBlockers.set([]);
               fixture.componentRef.setInput('canSubmit', true);
               fixture.detectChanges();
               const tooltip = fixture.debugElement.query(By.directive(StubButtonTooltipComponent));
               expect(tooltip.componentInstance.tooltipText).toContain('Connection not ready');
          });

          it('should pass an empty tooltip when everything is ready', () => {
               connectionGuard.isConnectionReady.and.returnValue(true);
               mockView.deleteBlockers.set([]);
               fixture.componentRef.setInput('canSubmit', true);
               fixture.detectChanges();
               const tooltip = fixture.debugElement.query(By.directive(StubButtonTooltipComponent));
               expect(tooltip.componentInstance.tooltipText).toBe('');
          });
     });

     describe('Action buttons — clear fields button', () => {
          it('should render the "Clear All Fields" button', () => {
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.classList.contains('btn-secondary')) as HTMLButtonElement;
               expect(btn).toBeTruthy();
               expect(btn.textContent?.trim()).toBe('Clear All Fields');
          });

          it('should disable the clear button when canSubmit is false', () => {
               fixture.componentRef.setInput('canSubmit', false);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.classList.contains('btn-secondary')) as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should disable the clear button when connection is not ready', () => {
               connectionGuard.isConnectionReady.and.returnValue(false);
               fixture.componentRef.setInput('canSubmit', true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.classList.contains('btn-secondary')) as HTMLButtonElement;
               expect(btn.disabled).toBeTrue();
          });

          it('should enable the clear button when canSubmit and connection is ready', () => {
               connectionGuard.isConnectionReady.and.returnValue(true);
               fixture.componentRef.setInput('canSubmit', true);
               fixture.detectChanges();
               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.classList.contains('btn-secondary')) as HTMLButtonElement;
               expect(btn.disabled).toBeFalse();
          });

          it('should emit clearFields when the clear button is clicked and enabled', () => {
               connectionGuard.isConnectionReady.and.returnValue(true);
               fixture.componentRef.setInput('canSubmit', true);
               fixture.detectChanges();
               spyOn(component.clearFields, 'emit');

               const btn: HTMLButtonElement = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) => b.classList.contains('btn-secondary')) as HTMLButtonElement;
               btn.click();

               expect(component.clearFields.emit).toHaveBeenCalled();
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

          it('should render the card-section--divided for the destination card', () => {
               expect(fixture.nativeElement.querySelector('.card-section--divided')).toBeTruthy();
          });

          it('should render the option-toggle-row', () => {
               expect(fixture.nativeElement.querySelector('.option-toggle-row')).toBeTruthy();
          });

          it('should render the main-button-section', () => {
               expect(fixture.nativeElement.querySelector('.main-button-section')).toBeTruthy();
          });

          it('should render the section-heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading')).toBeTruthy();
          });

          it('should render the field-label', () => {
               expect(fixture.nativeElement.querySelector('.field-label')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to deleteWalletButtonLabel changes', () => {
               mockView.deleteWalletButtonLabel.set('Delete Now');
               fixture.detectChanges();
               const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button.btn-red');
               expect(btn.textContent?.trim()).toBe('Delete Now');
          });

          it('should react to deleteInfo.deleteFee changes', () => {
               mockView.deleteInfo.set({ deleteFee: '0.5', reserveBase: '2' });
               fixture.detectChanges();
               const err: HTMLElement = fixture.nativeElement.querySelector('[data-testid="error-message"]');
               expect(err.textContent).toContain('0.5');
          });

          it('should react to deleteInfo.reserveBase changes', () => {
               mockView.deleteInfo.set({ deleteFee: '0.5', reserveBase: '2' });
               fixture.detectChanges();
               const err: HTMLElement = fixture.nativeElement.querySelector('[data-testid="error-message"]');
               expect(err.textContent).toContain('2');
          });

          it('should react to deleteBlockers changes affecting tooltip', () => {
               mockView.deleteBlockers.set([]);
               fixture.componentRef.setInput('canSubmit', true);
               connectionGuard.isConnectionReady.and.returnValue(true);
               fixture.detectChanges();
               let tooltip = fixture.debugElement.query(By.directive(StubButtonTooltipComponent));
               expect(tooltip.componentInstance.tooltipText).toBe('');

               mockView.deleteBlockers.set(['blocker']);
               fixture.detectChanges();
               tooltip = fixture.debugElement.query(By.directive(StubButtonTooltipComponent));
               expect(tooltip.componentInstance.tooltipText).toContain('Resolve blockers first');
          });

          it('should react to destinationItems changes', () => {
               fixture.componentRef.setInput('destinationItems', [{ id: 'rNew', display: 'New' }]);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual([{ id: 'rNew', display: 'New' }]);
          });

          it('should react to selectedDestinationItem changes', () => {
               const newItem = { id: 'rNew', display: 'New' };
               fixture.componentRef.setInput('selectedDestinationItem', newItem);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(newItem);
          });

          it('should react to destinationSearchQuery changes', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'rDest');
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.searchQueryInput).toBe('rDest');
          });

          it('should react to hasWallets changes', () => {
               fixture.componentRef.setInput('hasWallets', false);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('[data-testid="error-message"]')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should not throw when view().deleteInfo returns undefined', () => {
               mockView.deleteInfo.set(undefined);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should not throw when view().deleteBlockers returns undefined', () => {
               mockView.deleteBlockers.set(undefined as any);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should not throw when validationErrorMessages is empty', () => {
               component.onDestinationValidationChange(true);
               component.onOptionsValidationChange({ hasError: false, message: '', errors: [] });
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('.alert-error')).toBeNull();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
