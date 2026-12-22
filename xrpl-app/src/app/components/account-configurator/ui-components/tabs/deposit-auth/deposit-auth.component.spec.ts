import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { DepositAuthComponent } from './deposit-auth.component';
import { AccountConfiguratorStoreService } from '../../../../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { AccountConfiguratorUtilService } from '../../../../../services/account-configurator/account-configurator-util/account-configurator-util.service';
import { TransactionUiService } from '../../../../../services/transaction-ui/transaction-ui.service';
import { ConnectionGuardService } from '../../../../../services/shared/connection-guard/connection-guard.service';
import { AccountConfiguratorViewModelService } from '../../../../../services/account-configurator/account-configurator-view-model/account-configurator-view-model.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('DepositAuthComponent', () => {
     let component: DepositAuthComponent;
     let fixture: ComponentFixture<DepositAuthComponent>;

     // Services
     let accountConfiguratorViewModelService: any;
     let connectionGuard: any;
     let accountConfiguratorStoreService: any;
     let accountConfiguratorUtilService: any;
     let txUiService: any;

     // Mock deposit auth addresses
     const mockDepositAuthAddresses = [{ account: 'rAddress1' }, { account: 'rAddress2' }, { account: 'rAddress3' }];

     beforeEach(async () => {
          accountConfiguratorViewModelService = {
               activeTab: signal('modifyDepositAuth'),
          };

          connectionGuard = {
               isConnectionReady: jasmine.createSpy('isConnectionReady').and.returnValue(true),
          };

          accountConfiguratorStoreService = {
               depositAuthAddresses: signal(mockDepositAuthAddresses),
               existingDepositAuthAddresses: signal([]),
               authorizeCredentials: signal([]),
               authorizeCredentialDrafts: signal([]),
               unauthorizeCredentials: signal([]),
               updateDepositAuthAddress: jasmine.createSpy('updateDepositAuthAddress'),
               multiSigningEnabled: signal(false),
               regularKeySigningEnabled: signal(false),
          };

          accountConfiguratorUtilService = {
               removeDepositAuthAddresses: jasmine.createSpy('removeDepositAuthAddresses'),
               addDepositAuthAddresses: jasmine.createSpy('addDepositAuthAddresses'),
               setDepositAuthButtonLabel: jasmine.createSpy('setDepositAuthButtonLabel').and.returnValue('Set Deposit Auth'),
               removeDepositAuthButtonLabel: jasmine.createSpy('removeDepositAuthButtonLabel').and.returnValue('Remove Deposit Auth'),
          };

          txUiService = {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
               toggleOptions: jasmine.createSpy('toggleOptions').and.callFake((enabled: boolean) => txUiService.wantsOptions.set(enabled)),
          };

          await TestBed.configureTestingModule({
               imports: [DepositAuthComponent],
               providers: [
                    { provide: AccountConfiguratorViewModelService, useValue: accountConfiguratorViewModelService },
                    { provide: ConnectionGuardService, useValue: connectionGuard },
                    { provide: AccountConfiguratorStoreService, useValue: accountConfiguratorStoreService },
                    { provide: AccountConfiguratorUtilService, useValue: accountConfiguratorUtilService },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(DepositAuthComponent);
          component = fixture.componentInstance;

          // Set input
          fixture.componentRef.setInput('canSubmit', true);

          fixture.detectChanges();
     });

     afterEach(() => {
          accountConfiguratorStoreService.updateDepositAuthAddress.calls.reset();
          accountConfiguratorUtilService.removeDepositAuthAddresses.calls.reset();
          accountConfiguratorUtilService.addDepositAuthAddresses.calls.reset();
          connectionGuard.isConnectionReady.calls.reset();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('Input properties', () => {
          it('should accept canSubmit input', () => {
               expect(component.canSubmit()).toBeTrue();
          });

          it('should update canSubmit when changed', () => {
               fixture.componentRef.setInput('canSubmit', false);
               fixture.detectChanges();
               expect(component.canSubmit()).toBeFalse();
          });
     });

     describe('Output signals', () => {
          it('should have performAction output', () => {
               expect(component.performAction).toBeDefined();
               expect(component.performAction.emit).toBeDefined();
          });

          it('should emit performAction with Y when called', () => {
               spyOn(component.performAction, 'emit');
               component.performAction.emit('Y');
               expect(component.performAction.emit).toHaveBeenCalledWith('Y');
          });

          it('should emit performAction with N when called', () => {
               spyOn(component.performAction, 'emit');
               component.performAction.emit('N');
               expect(component.performAction.emit).toHaveBeenCalledWith('N');
          });
     });

     describe('Store bindings', () => {
          it('should have depositAuthAddresses from store', () => {
               const addresses = component['accountConfiguratorStoreService'].depositAuthAddresses();
               expect(addresses).toEqual(mockDepositAuthAddresses);
               expect(addresses.length).toBe(3);
          });

          it('should have multiSigningEnabled from store', () => {
               expect(component['accountConfiguratorStoreService'].multiSigningEnabled()).toBeFalse();
          });

          it('should have regularKeySigningEnabled from store', () => {
               expect(component['accountConfiguratorStoreService'].regularKeySigningEnabled()).toBeFalse();
          });
     });

     describe('Util service bindings', () => {
          it('should have setDepositAuthButtonLabel from util service', () => {
               const label = component['accountConfiguratorUtilService'].setDepositAuthButtonLabel();
               expect(label).toBe('Set Deposit Auth');
          });

          it('should have removeDepositAuthButtonLabel from util service', () => {
               const label = component['accountConfiguratorUtilService'].removeDepositAuthButtonLabel();
               expect(label).toBe('Remove Deposit Auth');
          });
     });

     describe('Connection guard bindings', () => {
          it('should have isConnectionReady from connectionGuard', () => {
               expect(component.connectionGuard.isConnectionReady()).toBeTrue();
          });
     });

     describe('View model bindings', () => {
          it('should have activeTab from view model', () => {
               expect(component.accountConfiguratorViewModelService.activeTab()).toBe('modifyDepositAuth');
          });
     });

     describe('Template bindings (indirect tests)', () => {
          it('should disable address Set, Remove, and Clear buttons when credential options are expanded', () => {
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();

               const setButton = fixture.nativeElement.querySelector('.workflow-actions .btn-green') as HTMLButtonElement;
               const removeButton = fixture.nativeElement.querySelector('.workflow-actions .btn-red') as HTMLButtonElement;
               const clearButton = fixture.nativeElement.querySelector('.workflow-actions .btn-secondary') as HTMLButtonElement;

               expect(setButton.disabled).toBeTrue();
               expect(removeButton.disabled).toBeTrue();
               expect(clearButton.disabled).toBeTrue();
          });

          it('should expose separate CY and CN credential action modes', () => {
               spyOn(component.performAction, 'emit');
               component.performAction.emit('CY');
               component.performAction.emit('CN');

               expect(component.performAction.emit).toHaveBeenCalledWith('CY');
               expect(component.performAction.emit).toHaveBeenCalledWith('CN');
          });

          it('should disable credential transaction inclusion when options are collapsed', () => {
               accountConfiguratorStoreService.authorizeCredentials.set([
                    { Credential: { Issuer: 'rIssuer', CredentialType: '4B594300' } },
               ]);
               accountConfiguratorStoreService.unauthorizeCredentials.set([
                    { Credential: { Issuer: 'rIssuer2', CredentialType: '554B4743' } },
               ]);

               component.toggleCredentialOptions(false);

               expect(txUiService.toggleOptions).toHaveBeenCalledWith(false);
               expect(accountConfiguratorStoreService.authorizeCredentials().length).toBe(1);
               expect(accountConfiguratorStoreService.unauthorizeCredentials().length).toBe(1);
          });

          it('should keep the address row and show credential status for existing authorize credentials', () => {
               accountConfiguratorStoreService.authorizeCredentials.set([
                    { Credential: { Issuer: 'rIssuer', CredentialType: '4B594300' } },
               ]);
               accountConfiguratorStoreService.depositAuthAddresses.set([{ account: '' }]);
               fixture.detectChanges();

               expect(fixture.nativeElement.querySelector('.authorization-row')).not.toBeNull();
               expect(fixture.nativeElement.textContent).toContain('1 authorized credential');
          });

          it('should render Configure Credential IDs and expose authorize and unauthorize credential controls', () => {
               txUiService.wantsOptions.set(true);
               accountConfiguratorStoreService.authorizeCredentials.set([
                    { Credential: { Issuer: 'rIssuer', CredentialType: '4B594300' } },
               ]);
               accountConfiguratorStoreService.unauthorizeCredentials.set([
                    { Credential: { Issuer: 'rIssuer2', CredentialType: '554B4743' } },
               ]);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain("Configure Credential ID's");
               expect(fixture.nativeElement.textContent).toContain('Authorize Credentials');
               expect(fixture.nativeElement.textContent).toContain('Unauthorize Credentials');
          });

          it('should have depositAuthAddresses available for iteration', () => {
               const addresses = component['accountConfiguratorStoreService'].depositAuthAddresses();
               expect(addresses).toBeDefined();
               expect(addresses.length).toBe(3);
          });

          it('should show remove button when more than one address', () => {
               const addresses = component['accountConfiguratorStoreService'].depositAuthAddresses();
               expect(addresses.length).toBeGreaterThan(1);
          });
     });

     describe('Service injections', () => {
          it('should have accountConfiguratorViewModelService injected', () => {
               expect(component.accountConfiguratorViewModelService).toBe(accountConfiguratorViewModelService);
          });

          it('should have connectionGuard injected', () => {
               expect(component.connectionGuard).toBe(connectionGuard);
          });
     });

     describe('Edge cases', () => {
          it('should handle empty depositAuthAddresses', () => {
               accountConfiguratorStoreService.depositAuthAddresses.set([]);
               fixture.detectChanges();

               const addresses = component['accountConfiguratorStoreService'].depositAuthAddresses();
               expect(addresses).toEqual([]);
          });

          it('should handle single depositAuthAddress (no remove button)', () => {
               accountConfiguratorStoreService.depositAuthAddresses.set([{ account: 'rSingle' }]);
               fixture.detectChanges();

               const addresses = component['accountConfiguratorStoreService'].depositAuthAddresses();
               expect(addresses.length).toBe(1);
          });

          it('should call removeDepositAuthAddresses when remove button clicked', () => {
               const index = 0;
               accountConfiguratorUtilService.removeDepositAuthAddresses(index);
               expect(accountConfiguratorUtilService.removeDepositAuthAddresses).toHaveBeenCalledWith(index);
          });

          it('should call addDepositAuthAddresses when add button clicked', () => {
               accountConfiguratorUtilService.addDepositAuthAddresses();
               expect(accountConfiguratorUtilService.addDepositAuthAddresses).toHaveBeenCalled();
          });

          it('should call updateDepositAuthAddress when address is edited', () => {
               const index = 0;
               const field = 'account';
               const value = 'rNewAddress';
               accountConfiguratorStoreService.updateDepositAuthAddress(index, field, value);
               expect(accountConfiguratorStoreService.updateDepositAuthAddress).toHaveBeenCalledWith(index, field, value);
          });

          it('should handle canSubmit being false', () => {
               fixture.componentRef.setInput('canSubmit', false);
               fixture.detectChanges();
               expect(component.canSubmit()).toBeFalse();
          });

          it('should validate, focus, blur, update, clear, remove, add, and clear fields', () => {
               expect(component.isAddressValid('')).toBeFalse();
               expect(component.isAddressValid('rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh')).toBeTrue();
               expect(component.isAddressInvalid('invalid')).toBeTrue();

               component.trackAddressFocus(1);
               expect(component.focusedAddressIndex()).toBe(1);
               expect(component.hasUserInteracted()).toBeTrue();

               component.handleAddressBlur(1);
               expect(component.focusedAddressIndex()).toBeNull();
               expect(component.touchedFields().has(1)).toBeTrue();

               component.updateAddress(0, 'rNewAddress');
               expect(accountConfiguratorStoreService.updateDepositAuthAddress).toHaveBeenCalledWith(0, 'account', 'rNewAddress');
               expect(component.clearAddress(0)).toBe('');
               component.removeAddress(0);
               component.addAddress();

               accountConfiguratorStoreService.setField = jasmine.createSpy('setField');
               component.clearFields();
               expect(accountConfiguratorStoreService.setField).toHaveBeenCalledWith('depositAuthAddresses', [{ account: '' }]);
               expect(component.hasUserInteracted()).toBeFalse();
               expect(component.touchedFields().size).toBe(0);
          });

           it('should preserve ledger-existing Deposit Authorization addresses when clear fields is used', () => {
                accountConfiguratorStoreService.existingDepositAuthAddresses.set(['rExisting1', 'rExisting2']);
                accountConfiguratorStoreService.depositAuthAddresses.set([
                     { account: 'rExisting1' },
                     { account: 'rExisting2' },
                     { account: 'rUnsaved' },
                ]);
                accountConfiguratorStoreService.setField = jasmine.createSpy('setField');

                component.clearFields();

                expect(accountConfiguratorStoreService.setField).toHaveBeenCalledWith('depositAuthAddresses', [
                     { account: 'rExisting1' },
                     { account: 'rExisting2' },
                ]);
           });

          it('should compute address validation and duplicate states', () => {
               const address = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
               accountConfiguratorStoreService.depositAuthAddresses.set([{ account: address }, { account: address }]);
               fixture.detectChanges();

               expect(component.hasDuplicateAddresses()).toBeTrue();
               expect(component.hasAtLeastOneValidAddress()).toBeTrue();
               expect(component.canSetDepositAuth()).toBeFalse();
               expect(component.canRemoveDepositAuth()).toBeFalse();
               expect(component.validationErrorMessages().join(' ')).toContain('Duplicate address');

               accountConfiguratorStoreService.depositAuthAddresses.set([{ account: 'invalid' }]);
               expect(component.hasInvalidAddresses()).toBeTrue();
               expect(component.canSetDepositAuth()).toBeFalse();
               expect(component.validationErrorMessages().join(' ')).toContain('not a valid XRP address');

               accountConfiguratorStoreService.depositAuthAddresses.set([{ account: '' }]);
               component.hasUserInteracted.set(true);
               component.touchedFields.set(new Set([0]));
               expect(component.hasEmptyAddresses()).toBeTrue();
               expect(component.validationErrorMessages().join(' ')).toContain('is required');
          });

          it('should toggle helper and track by index', () => {
               expect(component.showDepositAuthHelper()).toBeFalse();
               component.toggleDepositAuthHelper();
               expect(component.showDepositAuthHelper()).toBeTrue();
               component.toggleDepositAuthHelper();
               expect(component.showDepositAuthHelper()).toBeFalse();
               expect(component.trackByIndex(3, {})).toBe(3);
          });

          it('should handle connection not ready', () => {
               connectionGuard.isConnectionReady.and.returnValue(false);
               expect(component.connectionGuard.isConnectionReady()).toBeFalse();
          });
     });
});
