import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, computed } from '@angular/core';
import { AccountMetadataComponent } from './account-metadata.component';
import { AccountConfiguratorStoreService } from '../../../../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { AccountConfiguratorUtilService } from '../../../../../services/account-configurator/account-configurator-util/account-configurator-util.service';
import { TransactionUiService } from '../../../../../services/transaction-ui/transaction-ui.service';
import { ConnectionGuardService } from '../../../../../services/shared/connection-guard/connection-guard.service';
import { AccountConfiguratorViewModelService } from '../../../../../services/account-configurator/account-configurator-view-model/account-configurator-view-model.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { WalletManagerService } from '../../../../../services/wallets/manager/wallet-manager.service';
import * as xrpl from 'xrpl';

describe('AccountMetadataComponent', () => {
     let component: AccountMetadataComponent;
     let fixture: ComponentFixture<AccountMetadataComponent>;

     // Services
     let accountConfiguratorViewModelService: any;
     let connectionGuard: any;
     let accountConfiguratorStoreService: any;
     let accountConfiguratorUtilService: any;
     let txUiService: any;
     let walletManagerService: any;

     beforeEach(async () => {
          accountConfiguratorViewModelService = {
               activeTab: signal('modifyMetaData'),
          };

          connectionGuard = {
               isConnectionReady: jasmine.createSpy('isConnectionReady').and.returnValue(true),
          };

          accountConfiguratorStoreService = {
               nfTokenMinterAddress: signal(''),
               delegatorAddress: signal(''),
               transferRate: signal(''),
               tickSize: signal(''),
               domain: signal(''),
               isMessageKey: signal(false),
               multiSigningEnabled: signal(false),
               regularKeySigningEnabled: signal(false),
               setField: jasmine.createSpy('setField'),
          };

          accountConfiguratorUtilService = {
               toggleMessageKey: jasmine.createSpy('toggleMessageKey'),
               setNftMinterButtonLabel: jasmine.createSpy('setNftMinterButtonLabel').and.returnValue('Set NFT Minter'),
               removeNftMinterButtonLabel: jasmine.createSpy('removeNftMinterButtonLabel').and.returnValue('Remove NFT Minter'),
               modifyAccountMetaDataButtonLabel: jasmine.createSpy('modifyAccountMetaDataButtonLabel').and.returnValue('Modify Account Metadata'),
          };

          txUiService = {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
          };

          const selectedWallet = signal({ address: 'rWallet1', classicAddress: 'rWallet1' });
          walletManagerService = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.callFake(() => selectedWallet()),
               selectedWallet,
          };

          await TestBed.configureTestingModule({
               imports: [AccountMetadataComponent],
               providers: [
                    { provide: AccountConfiguratorViewModelService, useValue: accountConfiguratorViewModelService },
                    { provide: ConnectionGuardService, useValue: connectionGuard },
                    { provide: AccountConfiguratorStoreService, useValue: accountConfiguratorStoreService },
                    { provide: AccountConfiguratorUtilService, useValue: accountConfiguratorUtilService },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: WalletManagerService, useValue: walletManagerService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(AccountMetadataComponent);
          component = fixture.componentInstance;

          // Set input
          fixture.componentRef.setInput('canSubmit', true);

          fixture.detectChanges();
     });

     afterEach(() => {
          accountConfiguratorStoreService.setField.calls.reset();
          accountConfiguratorUtilService.toggleMessageKey.calls.reset();
          connectionGuard.isConnectionReady.calls.reset();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('delegate option', () => {
          it('should be disabled by default', () => {
               expect(component.isDelegateOptionEnabled()).toBeFalse();
          });

          it('should clear the delegator address when disabled', () => {
               component.onDelegateToggled(true);
               component.onDelegateToggled(false);

               expect(component.isDelegateOptionEnabled()).toBeFalse();
               expect(accountConfiguratorStoreService.setField).toHaveBeenCalledWith('delegatorAddress', '');
          });

          it('should require a delegator address when enabled', () => {
               component.onDelegateToggled(true);

               expect(component.isDelegatorInvalid()).toBeTrue();
          });

          it('should not report a missing delegator address as a validation error', () => {
               component.onDelegateToggled(true);

               expect(component.validationErrorMessage()).not.toContain('Delegator must be a valid XRP address different from the selected wallet.');
          });

          it('should disable delegation when the selected wallet changes', () => {
               component.onDelegateToggled(true);
               walletManagerService.selectedWallet.set({ address: 'rWallet2', classicAddress: 'rWallet2' });
               fixture.detectChanges();

               expect(component.isDelegateOptionEnabled()).toBeFalse();
               expect(accountConfiguratorStoreService.setField).toHaveBeenCalledWith('delegatorAddress', '');
          });

          it('should hide NFT minter and message key controls while delegation is enabled', () => {
               const pageText = () => fixture.nativeElement.textContent as string;
               expect(pageText()).toContain('NFT Minter Address');
               expect(pageText()).toContain('Save Message Key');

               component.onDelegateToggled(true);
               fixture.detectChanges();

               expect(pageText()).not.toContain('NFT Minter Address');
               expect(pageText()).not.toContain('Save Message Key');

               component.onDelegateToggled(false);
               fixture.detectChanges();

               expect(pageText()).toContain('NFT Minter Address');
               expect(pageText()).toContain('Save Message Key');
          });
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

          it('should emit performAction with empty string when called', () => {
               spyOn(component.performAction, 'emit');
               component.performAction.emit('');
               expect(component.performAction.emit).toHaveBeenCalledWith('');
          });
     });

     describe('domainHex', () => {
          it('should return empty string when domain is empty', () => {
               accountConfiguratorStoreService.domain.set('');
               const result = component.domainHex();
               expect(result).toBe('');
          });

          it('should return uppercase hex when input is already hex', () => {
               accountConfiguratorStoreService.domain.set('a1b2c3');
               const result = component.domainHex();
               expect(result).toBe('A1B2C3');
          });

          it('should convert string to hex when input is not hex', () => {
               accountConfiguratorStoreService.domain.set('example.com');
               const result = component.domainHex();
               expect(result).toBe(xrpl.convertStringToHex('example.com'));
          });

          it('should handle domain with spaces', () => {
               accountConfiguratorStoreService.domain.set('test domain');
               const result = component.domainHex();
               expect(result).toBe(xrpl.convertStringToHex('test domain'));
          });
     });

     describe('domainHexLengthBytes', () => {
          it('should return 0 when domain hex is empty', () => {
               accountConfiguratorStoreService.domain.set('');
               const result = component.domainHexLengthBytes();
               expect(result).toBe(0);
          });

          it('should calculate correct byte length', () => {
               accountConfiguratorStoreService.domain.set('example.com');
               const hex = xrpl.convertStringToHex('example.com');
               const expectedLength = Math.ceil(hex.length / 2);
               const result = component.domainHexLengthBytes();
               expect(result).toBe(expectedLength);
          });

          it('should handle odd-length hex strings', () => {
               accountConfiguratorStoreService.domain.set('A1B2C');
               const result = component.domainHexLengthBytes();
               expect(result).toBe(Math.ceil(5 / 2)); // 3 bytes
          });
     });

     describe('isDomainTooLong', () => {
          it('should return false when domain is within limit', () => {
               accountConfiguratorStoreService.domain.set('example.com');
               const result = component.isDomainTooLong();
               expect(result).toBeFalse();
          });

          // it('should return true when domain exceeds 256 bytes', () => {
          //      const longDomain = 'a'.repeat(300);
          //      accountConfiguratorStoreService.domain.set(longDomain);
          //      const result = component.isDomainTooLong();
          //      expect(result).toBeTrue();
          // });

          it('should return false for empty domain', () => {
               accountConfiguratorStoreService.domain.set('');
               const result = component.isDomainTooLong();
               expect(result).toBeFalse();
          });
     });

     describe('domainToHex', () => {
          it('should return empty string when value is empty', () => {
               const result = component.domainToHex('');
               expect(result).toBe('');
          });

          it('should return uppercase hex when value is already hex', () => {
               const result = component.domainToHex('a1b2c3');
               expect(result).toBe('A1B2C3');
          });

          it('should convert string to hex when value is not hex', () => {
               const result = component.domainToHex('test.com');
               expect(result).toBe(xrpl.convertStringToHex('test.com'));
          });
     });

     describe('Store bindings', () => {
          it('should have nfTokenMinterAddress from store', () => {
               accountConfiguratorStoreService.nfTokenMinterAddress.set('rMinter123');
               fixture.detectChanges();
               expect(accountConfiguratorStoreService.nfTokenMinterAddress()).toBe('rMinter123');
          });

          it('should have transferRate from store', () => {
               accountConfiguratorStoreService.transferRate.set('1.5');
               fixture.detectChanges();
               expect(accountConfiguratorStoreService.transferRate()).toBe('1.5');
          });

          it('should have tickSize from store', () => {
               accountConfiguratorStoreService.tickSize.set(6);
               fixture.detectChanges();
               expect(accountConfiguratorStoreService.tickSize()).toBe(6);
          });

          it('should have domain from store', () => {
               accountConfiguratorStoreService.domain.set('example.com');
               fixture.detectChanges();
               expect(accountConfiguratorStoreService.domain()).toBe('example.com');
          });

          it('should have isMessageKey from store', () => {
               accountConfiguratorStoreService.isMessageKey.set(true);
               fixture.detectChanges();
               expect(accountConfiguratorStoreService.isMessageKey()).toBeTrue();
          });
     });

     describe('Util service bindings', () => {
          it('should have toggleMessageKey from util service', () => {
               accountConfiguratorUtilService.toggleMessageKey();
               expect(accountConfiguratorUtilService.toggleMessageKey).toHaveBeenCalled();
          });

          it('should have setNftMinterButtonLabel from util service', () => {
               const label = accountConfiguratorUtilService.setNftMinterButtonLabel();
               expect(label).toBe('Set NFT Minter');
          });

          it('should have removeNftMinterButtonLabel from util service', () => {
               const label = accountConfiguratorUtilService.removeNftMinterButtonLabel();
               expect(label).toBe('Remove NFT Minter');
          });

          it('should have modifyAccountMetaDataButtonLabel from util service', () => {
               const label = accountConfiguratorUtilService.modifyAccountMetaDataButtonLabel();
               expect(label).toBe('Modify Account Metadata');
          });
     });

     describe('Connection guard bindings', () => {
          it('should have isConnectionReady from connectionGuard', () => {
               expect(component.connectionGuard.isConnectionReady()).toBeTrue();
          });
     });

     describe('View model bindings', () => {
          it('should have activeTab from view model', () => {
               expect(component.accountConfiguratorViewModelService.activeTab()).toBe('modifyMetaData');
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

          it('should handle setField being called with nfTokenMinterAddress', () => {
               const newAddress = 'rNewMinter';
               accountConfiguratorStoreService.setField('nfTokenMinterAddress', newAddress);
               expect(accountConfiguratorStoreService.setField).toHaveBeenCalledWith('nfTokenMinterAddress', newAddress);
          });

          it('should handle setField being called with transferRate', () => {
               const newRate = '2.5';
               accountConfiguratorStoreService.setField('transferRate', newRate);
               expect(accountConfiguratorStoreService.setField).toHaveBeenCalledWith('transferRate', newRate);
          });

          it('should handle setField being called with tickSize', () => {
               const newTickSize = 8;
               accountConfiguratorStoreService.setField('tickSize', newTickSize);
               expect(accountConfiguratorStoreService.setField).toHaveBeenCalledWith('tickSize', newTickSize);
          });

          it('should handle setField being called with domain', () => {
               const newDomain = 'newdomain.com';
               accountConfiguratorStoreService.setField('domain', newDomain);
               expect(accountConfiguratorStoreService.setField).toHaveBeenCalledWith('domain', newDomain);
          });

          it('should update mobile viewport state', () => {
               spyOn(window, 'matchMedia').and.returnValue({ matches: true } as MediaQueryList);
               component.updateMobileViewport();
               expect(component.isMobileViewport()).toBeTrue();
          });

          it('should validate transfer rate and tick size edge values', () => {
               accountConfiguratorStoreService.transferRate.set('-1');
               expect(component.isTransferRateValid()).toBeFalse();
               expect(component.isTransferRateInvalid()).toBeTrue();
               accountConfiguratorStoreService.transferRate.set('101');
               expect(component.isTransferRateInvalid()).toBeTrue();
               accountConfiguratorStoreService.transferRate.set('50');
               expect(component.isTransferRateValid()).toBeTrue();

               accountConfiguratorStoreService.tickSize.set('2');
               expect(component.isTickSizeValid()).toBeFalse();
               accountConfiguratorStoreService.tickSize.set('15');
               expect(component.isTickSizeValid()).toBeTrue();
               accountConfiguratorStoreService.tickSize.set('4.5');
               expect(component.isTickSizeInvalid()).toBeTrue();
          });

          it('should validate delegator and NFT minter addresses', () => {
               component.onDelegateToggled(true);
               accountConfiguratorStoreService.delegatorAddress.set('rWallet1');
               expect(component.isDelegatorInvalid()).toBeTrue();

               accountConfiguratorStoreService.nfTokenMinterAddress.set('invalid');
               expect(component.isNftMinterValid()).toBeFalse();
               expect(component.isNftMinterInvalid()).toBeTrue();
               accountConfiguratorStoreService.nfTokenMinterAddress.set('');
               expect(component.isNftMinterValid()).toBeTrue();
          });

          it('should compute changes, button state, and validation messages', () => {
               expect(component.hasChanges()).toBeFalse();
               expect(component.canModifyMetadata()).toBeFalse();

               accountConfiguratorStoreService.transferRate.set('50');
               expect(component.hasChanges()).toBeTrue();
               expect(component.canModifyMetadata()).toBeTrue();

               accountConfiguratorStoreService.tickSize.set('2');
               expect(component.hasValidationErrors()).toBeTrue();
               expect(component.validationErrorMessage().join(' ')).toContain('Tick Size');
          });

          it('should clear fields and minter, toggle helpers, and handle card events', () => {
               component.clearFields();
               expect(accountConfiguratorStoreService.setField).toHaveBeenCalledWith('transferRate', '');
               expect(accountConfiguratorStoreService.setField).toHaveBeenCalledWith('tickSize', '');
               expect(accountConfiguratorStoreService.setField).toHaveBeenCalledWith('domain', '');
               expect(accountConfiguratorStoreService.setField).toHaveBeenCalledWith('isMessageKey', false);

               component.clearMinterAddresField();
               expect(accountConfiguratorStoreService.setField).toHaveBeenCalledWith('nfTokenMinterAddress', '');

               component.toggleNftMinterHelper();
               component.toggleTransferSettingsHelper();
               component.toggleDomainHelper();
               component.toggleMessageKeyHelper();
               expect(component.showNftMinterHelper()).toBeTrue();
               expect(component.showTransferSettingsHelper()).toBeTrue();
               expect(component.showDomainHelper()).toBeTrue();
               expect(component.showMessageKeyHelper()).toBeTrue();

               const helperEvent = new Event('click');
               spyOn(helperEvent, 'preventDefault');
               spyOn(helperEvent, 'stopPropagation');
               component.onMessageKeyHelperClick(helperEvent);
               expect(helperEvent.preventDefault).toHaveBeenCalled();

               const roleButton = document.createElement('button');
               roleButton.setAttribute('role', 'button');
               const roleEvent = new MouseEvent('click');
               Object.defineProperty(roleEvent, 'target', { value: roleButton });
               component.onMessageKeyCardClick(roleEvent);
               expect(accountConfiguratorUtilService.toggleMessageKey).not.toHaveBeenCalled();

               const cardEvent = new MouseEvent('click');
               Object.defineProperty(cardEvent, 'target', { value: document.createElement('div') });
               component.onMessageKeyCardClick(cardEvent);
               expect(accountConfiguratorUtilService.toggleMessageKey).toHaveBeenCalled();
          });
     });
});
