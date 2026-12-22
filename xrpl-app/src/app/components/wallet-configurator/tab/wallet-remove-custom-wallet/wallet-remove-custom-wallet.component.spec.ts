import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

import { WalletRemoveCustomWalletComponent } from './wallet-remove-custom-wallet.component';
import { WalletConfiguratorComponent } from '../../wallet-configurator.component';

import { WalletsStoreService } from '../../../../services/wallets/wallets-store/wallets-store.service';
import { WalletsViewModelService } from '../../../../services/wallets/wallets-view-model/wallets-view-model.service';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TransactionDropdownService } from '../../../../services/transaction-dropdown/transaction-dropdown.service';
import { WalletDataService } from '../../../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { ToastService } from '../../../../services/utils/toast/toast.service';
import { AcccountDataService } from '../../../../services/account-data/acccount-data.service';
import { StorageService } from '../../../../services/shared/local-storage/storage.service';
import { DialogService } from '../../../../services/shared/dialog/dialog.service';
import { ThemeService } from '../../../../services/utils/theme/theme.service';

describe('WalletRemoveCustomWalletComponent', () => {
     let component: WalletRemoveCustomWalletComponent;
     let fixture: ComponentFixture<WalletRemoveCustomWalletComponent>;

     let walletsStoreMock: any;
     let walletsViewModelMock: any;
     let transactionDropdownMock: any;
     let walletsUtilMock: any;
     let walletConfiguratorMock: any;
     let walletManagerMock: any;
     let transactionUiMock: any;
     let walletDataMock: any;
     let txEnvironmentMock: any;
     let copyUtilMock: any;
     let toastMock: any;
     let accountDataMock: any;
     let storageMock: any;
     let activatedRouteMock: any;
     let dialogMock: any;
     let themeMock: any;

     const mockCustomWallets = [
          { address: 'rABC123', name: 'Test Wallet 1' },
          { address: 'rXYZ789', name: 'Test Wallet 2' },
     ];

     beforeEach(async () => {
          walletsStoreMock = {
               selectedAddress: signal<string | null>(null),

               buttonLoading: signal({
                    deriveWalletFromSecretNumbers: false,
               }),

               setField: jasmine.createSpy('setField').and.callFake((key: string, value: any) => {
                    if (key === 'selectedAddress') {
                         walletsStoreMock.selectedAddress.set(value);
                    }
               }),
          };

          walletsViewModelMock = {
               activeTab: signal('removeCustomWallets'),
          };

          transactionDropdownMock = {
               customDestinations: signal([...mockCustomWallets]),

               allDestinations: jasmine.createSpy('allDestinations').and.returnValue(signal([])),
               destinationMap: jasmine.createSpy('destinationMap').and.returnValue(signal(new Map())),
               destinationItems: jasmine.createSpy('destinationItems').and.returnValue(signal([])),
               selectedDestinationItem: jasmine.createSpy('selectedDestinationItem').and.returnValue(signal(null)),
               filteredDestinations: jasmine.createSpy('filteredDestinations').and.returnValue(signal([])),
               destinationDisplay: jasmine.createSpy('destinationDisplay').and.returnValue(signal('')),

               setupAutoSelectOnValidTypedAddress: jasmine.createSpy('setupAutoSelectOnValidTypedAddress'),
               loadCustomDestinations: jasmine.createSpy('loadCustomDestinations'),
               getFinalDestinationAddress: jasmine.createSpy('getFinalDestinationAddress').and.returnValue(''),
          };

          walletsUtilMock = {
               truncateAddress: jasmine.createSpy('truncateAddress').and.callFake((address: string) => {
                    return address.slice(0, 6) + '...';
               }),
          };

          walletConfiguratorMock = {
               removeCustomWallet: jasmine.createSpy('removeCustomWallet'),
          };

          walletManagerMock = {
               wallets: signal([]),
               selectedIndex: signal(0),
               hasWallets: signal(false),

               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue(null),
               ensureWalletSelected: jasmine.createSpy('ensureWalletSelected').and.returnValue(true),
          };

          transactionUiMock = {
               clearAllOptionsAndMessages: jasmine.createSpy('clearAllOptionsAndMessages'),
               wantsOptions: signal(false),
               explorerUrl: signal('https://testnet.xrpl.org/'),
               setWarning: jasmine.createSpy('setWarning'),
               setError: jasmine.createSpy('setError'),
               setInfoMessage: jasmine.createSpy('setInfoMessage'),
               clearWarning: jasmine.createSpy('clearWarning'),
               clearMessages: jasmine.createSpy('clearMessages'),
               resetCurrentStepToIdle: jasmine.createSpy('resetCurrentStepToIdle'),
               currentStep: signal('idle'),
               txResultSignal: signal(null),
               warningMessage: '',
               errorMessage: '',
               infoMessage: '',
          };

          walletDataMock = {
               refreshWallets: jasmine.createSpy('refreshWallets'),
          };

          txEnvironmentMock = jasmine.createSpyObj('TxEnvironmentService', ['prepareTxEnvironmentWithWallet']);

          copyUtilMock = {
               copyAddress: jasmine.createSpy('copyAddress'),
          };

          toastMock = {
               error: jasmine.createSpy('error'),
               success: jasmine.createSpy('success'),
               info: jasmine.createSpy('info'),
          };

          accountDataMock = jasmine.createSpyObj('AcccountDataService', ['refreshUiState']);

          storageMock = {
               getItem: jasmine.createSpy('getItem'),
               setItem: jasmine.createSpy('setItem'),
               getNet: jasmine.createSpy('getNet').and.returnValue('devnet'),
          };

          activatedRouteMock = {
               snapshot: {},
          };

          dialogMock = {
               confirm: jasmine.createSpy('confirm').and.resolveTo(true),
          };

          themeMock = {
               darkMode$: of(false),
          };

          await TestBed.configureTestingModule({
               imports: [WalletRemoveCustomWalletComponent],
               providers: [
                    provideNoopAnimations(),

                    { provide: ActivatedRoute, useValue: activatedRouteMock },
                    { provide: WalletConfiguratorComponent, useValue: walletConfiguratorMock },

                    { provide: WalletsStoreService, useValue: walletsStoreMock },
                    { provide: WalletsViewModelService, useValue: walletsViewModelMock },
                    { provide: WalletsUtilService, useValue: walletsUtilMock },

                    { provide: TransactionDropdownService, useValue: transactionDropdownMock },
                    { provide: WalletManagerService, useValue: walletManagerMock },
                    { provide: TransactionUiService, useValue: transactionUiMock },
                    { provide: WalletDataService, useValue: walletDataMock },
                    { provide: TxEnvironmentService, useValue: txEnvironmentMock },
                    { provide: CopyUtilService, useValue: copyUtilMock },
                    { provide: ToastService, useValue: toastMock },
                    { provide: AcccountDataService, useValue: accountDataMock },
                    { provide: StorageService, useValue: storageMock },

                    { provide: DialogService, useValue: dialogMock },
                    { provide: ThemeService, useValue: themeMock },
               ],
          })
               .overrideComponent(WalletRemoveCustomWalletComponent, {
                    set: {
                         template: '<div></div>',
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(WalletRemoveCustomWalletComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          fixture.destroy();
     });

     // ----------------------------------------------------------------
     // Initialization
     // ----------------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should initialize typedDestination as an empty string', () => {
          expect(component.typedDestination()).toBe('');
     });

     it('should initialize isDark as false', () => {
          expect(component.isDark()).toBeFalse();
     });

     it('should expose the injected wallets store service', () => {
          expect(component.walletsStoreService).toBe(walletsStoreMock);
     });

     it('should expose the injected wallets view model service', () => {
          expect(component.walletsViewModelService).toBe(walletsViewModelMock);
     });

     it('should expose the injected wallet configurator component', () => {
          expect(component.WalletConfiguratorComponent).toBe(walletConfiguratorMock);
     });

     it('should expose the active tab', () => {
          expect(component.walletsViewModelService.activeTab()).toBe('removeCustomWallets');
     });

     // ----------------------------------------------------------------
     // Custom wallet selection
     // ----------------------------------------------------------------

     describe('onCustomWalletSelected', () => {
          it('should select a wallet from a string value', () => {
               component.onCustomWalletSelected('rABC123');

               expect(walletsStoreMock.setField).toHaveBeenCalledWith('selectedAddress', 'rABC123');

               expect(walletsStoreMock.selectedAddress()).toBe('rABC123');
          });

          it('should select a wallet using the object id property', () => {
               component.onCustomWalletSelected({ id: 'rABC123' });

               expect(walletsStoreMock.selectedAddress()).toBe('rABC123');
          });

          it('should select a wallet using the object address property', () => {
               component.onCustomWalletSelected({ address: 'rXYZ789' });

               expect(walletsStoreMock.selectedAddress()).toBe('rXYZ789');
          });

          it('should select a wallet using the object value property', () => {
               component.onCustomWalletSelected({ value: 'rABC123' });

               expect(walletsStoreMock.selectedAddress()).toBe('rABC123');
          });

          it('should prioritize id over address and value', () => {
               component.onCustomWalletSelected({
                    id: 'rABC123',
                    address: 'rXYZ789',
                    value: 'rOTHER',
               });

               expect(walletsStoreMock.selectedAddress()).toBe('rABC123');
          });

          it('should trim whitespace from a selected address', () => {
               component.onCustomWalletSelected({ id: '  rABC123  ' });

               expect(walletsStoreMock.selectedAddress()).toBe('rABC123');
          });

          it('should not update the selected address for an empty string', () => {
               walletsStoreMock.setField.calls.reset();

               component.onCustomWalletSelected('');

               expect(walletsStoreMock.setField).not.toHaveBeenCalled();
          });

          it('should not update the selected address for whitespace-only input', () => {
               walletsStoreMock.setField.calls.reset();

               component.onCustomWalletSelected('   ');

               expect(walletsStoreMock.setField).not.toHaveBeenCalled();
          });

          it('should clear the selected address when the event is null', () => {
               walletsStoreMock.selectedAddress.set('rABC123');
               component.typedDestination.set('rABC123');

               component.onCustomWalletSelected(null);

               expect(walletsStoreMock.selectedAddress()).toBe('');
               expect(component.typedDestination()).toBe('');
          });

          it('should clear the destination search query when the event is null', () => {
               component.destinationSearchQuery.set('rABC123');

               component.onCustomWalletSelected(null);

               expect(component.destinationSearchQuery()).toBe('');
          });

          it('should clear the selected address when the event is undefined', () => {
               walletsStoreMock.selectedAddress.set('rABC123');

               component.onCustomWalletSelected(undefined);

               expect(walletsStoreMock.selectedAddress()).toBe('');
          });

          it('should clear the destination search query when the event is undefined', () => {
               component.destinationSearchQuery.set('rABC123');

               component.onCustomWalletSelected(undefined);

               expect(component.destinationSearchQuery()).toBe('');
          });

          it('should ignore an object without a usable address', () => {
               walletsStoreMock.setField.calls.reset();

               component.onCustomWalletSelected({});

               expect(walletsStoreMock.setField).not.toHaveBeenCalled();
          });

          it('should ignore an object with an empty id', () => {
               walletsStoreMock.setField.calls.reset();

               component.onCustomWalletSelected({ id: ' ' });

               expect(walletsStoreMock.setField).not.toHaveBeenCalled();
          });
     });

     // ----------------------------------------------------------------
     // customOnlyItems computed
     // ----------------------------------------------------------------

     describe('customOnlyItems', () => {
          it('should map custom destinations to dropdown items', () => {
               const items = component.customOnlyItems();

               expect(items.length).toBe(2);

               expect(items[0]).toEqual({
                    id: 'rABC123',
                    display: 'Test Wallet 1 (rABC12...)',
                    name: 'Test Wallet 1',
                    address: 'rABC123',
               });

               expect(items[1]).toEqual({
                    id: 'rXYZ789',
                    display: 'Test Wallet 2 (rXYZ78...)',
                    name: 'Test Wallet 2',
                    address: 'rXYZ789',
               });
          });

          it('should truncate addresses when creating dropdown items', () => {
               component.customOnlyItems();

               expect(walletsUtilMock.truncateAddress).toHaveBeenCalledWith('rABC123');
               expect(walletsUtilMock.truncateAddress).toHaveBeenCalledWith('rXYZ789');
          });

          it('should return an empty array when there are no custom destinations', () => {
               transactionDropdownMock.customDestinations.set([]);

               expect(component.customOnlyItems()).toEqual([]);
          });

          it('should update when custom destinations change', () => {
               transactionDropdownMock.customDestinations.set([{ address: 'rNEW123', name: 'New Wallet' }]);

               expect(component.customOnlyItems()).toEqual([
                    {
                         id: 'rNEW123',
                         display: 'New Wallet (rNEW12...)',
                         name: 'New Wallet',
                         address: 'rNEW123',
                    },
               ]);
          });
     });

     // ----------------------------------------------------------------
     // selectedCustomItem computed
     // ----------------------------------------------------------------

     describe('selectedCustomItem', () => {
          it('should return null when no address is selected', () => {
               walletsStoreMock.selectedAddress.set(null);

               expect(component.selectedCustomItem()).toBeNull();
          });

          it('should return null when the selected address is empty', () => {
               walletsStoreMock.selectedAddress.set('');

               expect(component.selectedCustomItem()).toBeNull();
          });

          it('should return the matching custom wallet item', () => {
               walletsStoreMock.selectedAddress.set('rABC123');

               expect(component.selectedCustomItem()).toEqual({
                    id: 'rABC123',
                    name: 'Test Wallet 1',
                    display: 'Test Wallet 1',
                    address: 'rABC123',
               });
          });

          it('should use the custom wallet name as its display label', () => {
               walletsStoreMock.selectedAddress.set('rXYZ789');

               const item = component.selectedCustomItem();

               expect(item?.name).toBe('Test Wallet 2');
               expect(item?.display).toBe('Test Wallet 2');
          });

          it('should use a truncated address when the selected address is not a custom destination', () => {
               walletsStoreMock.selectedAddress.set('rUNKNOWN123');

               const item = component.selectedCustomItem();

               expect(walletsUtilMock.truncateAddress).toHaveBeenCalledWith('rUNKNOWN123');

               expect(item).toEqual({
                    id: 'rUNKNOWN123',
                    name: 'rUNKNO...',
                    display: 'rUNKNO...',
                    address: 'rUNKNOWN123',
               });
          });

          it('should update when the selected address changes', () => {
               walletsStoreMock.selectedAddress.set('rABC123');

               expect(component.selectedCustomItem()?.name).toBe('Test Wallet 1');

               walletsStoreMock.selectedAddress.set('rXYZ789');

               expect(component.selectedCustomItem()?.name).toBe('Test Wallet 2');
          });

          it('should use the truncated address when a custom destination has no name', () => {
               transactionDropdownMock.customDestinations.set([{ address: 'rNONAME123', name: '' }]);

               walletsStoreMock.selectedAddress.set('rNONAME123');

               const item = component.selectedCustomItem();

               expect(item?.name).toBe('rNONAM...');
               expect(item?.display).toBe('rNONAM...');
          });
     });

     // ----------------------------------------------------------------
     // Confirm removal
     // ----------------------------------------------------------------

     describe('confirmRemoveWallet', () => {
          it('should open the confirmation dialog with the expected message and title', async () => {
               await component.confirmRemoveWallet();

               expect(dialogMock.confirm).toHaveBeenCalledWith('\n\nRemove this wallet? This cannot be undone and the wallet will need to be imported again.', 'Confirm Removal');
          });

          it('should remove the custom wallet when removal is confirmed', async () => {
               dialogMock.confirm.and.resolveTo(true);

               await component.confirmRemoveWallet();

               expect(walletConfiguratorMock.removeCustomWallet).toHaveBeenCalledTimes(1);
          });

          it('should not show a cancellation toast when removal is confirmed', async () => {
               dialogMock.confirm.and.resolveTo(true);

               await component.confirmRemoveWallet();

               expect(toastMock.info).not.toHaveBeenCalled();
          });

          it('should show an informational toast when removal is cancelled', async () => {
               dialogMock.confirm.and.resolveTo(false);

               await component.confirmRemoveWallet();

               expect(toastMock.info).toHaveBeenCalledWith('Wallet Removal cancelled', jasmine.anything());
          });

          it('should not remove the wallet when removal is cancelled', async () => {
               dialogMock.confirm.and.resolveTo(false);

               await component.confirmRemoveWallet();

               expect(walletConfiguratorMock.removeCustomWallet).not.toHaveBeenCalled();
          });

          it('should not remove the wallet when the dialog returns false', async () => {
               dialogMock.confirm.and.returnValue(Promise.resolve(false));

               await component.confirmRemoveWallet();

               expect(walletConfiguratorMock.removeCustomWallet).not.toHaveBeenCalled();
          });
     });

     // ----------------------------------------------------------------
     // Clear fields
     // ----------------------------------------------------------------

     describe('clearInputFields', () => {
          it('should clear the selected wallet address', () => {
               walletsStoreMock.selectedAddress.set('rABC123');

               (component as any).clearInputFields();

               expect(walletsStoreMock.selectedAddress()).toBe('');
               expect(walletsStoreMock.setField).toHaveBeenCalledWith('selectedAddress', '');
          });

          it('should clear an already empty selected address safely', () => {
               walletsStoreMock.selectedAddress.set('');

               expect(() => (component as any).clearInputFields()).not.toThrow();

               expect(walletsStoreMock.selectedAddress()).toBe('');
          });
     });

     // ----------------------------------------------------------------
     // Overridden protected methods
     // ----------------------------------------------------------------

     describe('overridden methods', () => {
          it('should resolve onSelectedWalletIndexChange without performing an action', async () => {
               await expectAsync((component as any).onSelectedWalletIndexChange()).toBeResolved();
          });

          it('should resolve refreshAccountObject without performing an action', async () => {
               await expectAsync((component as any).refreshAccountObject({})).toBeResolved();
          });
     });

     // ----------------------------------------------------------------
     // Signals and inherited state
     // ----------------------------------------------------------------

     describe('typedDestination', () => {
          it('should update typedDestination', () => {
               component.typedDestination.set('rABC123');

               expect(component.typedDestination()).toBe('rABC123');
          });

          it('should clear typedDestination', () => {
               component.typedDestination.set('rABC123');

               component.onCustomWalletSelected(null);

               expect(component.typedDestination()).toBe('');
          });
     });

     describe('destinationSearchQuery', () => {
          it('should update the inherited destination search query', () => {
               component.destinationSearchQuery.set('Test Wallet');

               expect(component.destinationSearchQuery()).toBe('Test Wallet');
          });

          it('should clear the inherited destination search query when selection is cleared', () => {
               component.destinationSearchQuery.set('rABC123');

               component.onCustomWalletSelected(null);

               expect(component.destinationSearchQuery()).toBe('');
          });
     });

     describe('active tab', () => {
          it('should reflect changes to the active tab', () => {
               walletsViewModelMock.activeTab.set('generate');

               expect(component.walletsViewModelService.activeTab()).toBe('generate');
          });
     });

     describe('theme', () => {
          it('should expose the dark mode value from ThemeService', () => {
               expect(component.isDark()).toBeFalse();
          });
     });
});
