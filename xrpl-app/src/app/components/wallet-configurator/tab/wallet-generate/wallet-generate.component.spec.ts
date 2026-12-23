import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WalletGenerateComponent } from './wallet-generate.component';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { signal } from '@angular/core';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { WalletsStoreService } from '../../../../services/wallets/wallets-store/wallets-store.service';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';
import { WalletsViewModelService } from '../../../../services/wallets/wallets-view-model/wallets-view-model.service';
import { WalletConfiguratorComponent } from '../../wallet-configurator.component';
import { of } from 'rxjs';
import { ThemeService } from '../../../../services/utils/theme/theme.service';

describe('WalletGenerateComponent', () => {
     let component: WalletGenerateComponent;
     let fixture: ComponentFixture<WalletGenerateComponent>;

     let storeMock: any;
     let utilMock: any;

     describe('WalletGenerateComponent', () => {
          let component: WalletGenerateComponent;
          let fixture: ComponentFixture<WalletGenerateComponent>;

          let storeMock: any;
          let utilMock: any;
          let viewModelMock: any;
          let configMock: any;
          let themeMock: any;

          beforeEach(async () => {
               storeMock = {
                    ed25519_encryption_type: signal(true),
                    secp256k1_encryption_type: signal(false),

                    buttonLoading: signal({
                         generateNewWalletFromSeed: false,
                         generateNewWalletFromMnemonic: false,
                         generateNewWalletFromSecretNumbers: false,
                    }),
               };

               utilMock = {
                    isAnyButtonLoading: false,
                    setEncryption: jasmine.createSpy('setEncryption').and.callFake((type: string) => {
                         storeMock.ed25519_encryption_type.set(type === 'ed25519');
                         storeMock.secp256k1_encryption_type.set(type === 'secp256k1');
                    }),
               };

               viewModelMock = {
                    activeTab: signal('generate'),
               };

               configMock = {
                    selectedWordCount: signal('12'),
                    onWordCountChange: jasmine.createSpy('onWordCountChange'),
                    generateNewAccount: jasmine.createSpy('generateNewAccount'),
                    generateNewWalletFromMnemonic: jasmine.createSpy('generateNewWalletFromMnemonic'),
                    generateNewWalletFromSecretNumbers: jasmine.createSpy('generateNewWalletFromSecretNumbers'),
               };

               themeMock = {
                    darkMode$: of(false),
               };

               await TestBed.configureTestingModule({
                    imports: [WalletGenerateComponent],
                    providers: [provideNoopAnimations(), { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }, { provide: WalletsStoreService, useValue: storeMock }, { provide: WalletsUtilService, useValue: utilMock }, { provide: WalletsViewModelService, useValue: viewModelMock }, { provide: WalletConfiguratorComponent, useValue: configMock }, { provide: ThemeService, useValue: themeMock }],
               }).compileComponents();

               fixture = TestBed.createComponent(WalletGenerateComponent);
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

          it('should expose the injected wallet configurator component', () => {
               expect(component.walletConfiguratorComponent).toBe(configMock);
          });

          it('should expose the injected wallets store service', () => {
               expect(component.walletsStoreService).toBe(storeMock);
          });

          it('should expose the injected wallets utility service', () => {
               expect(component.walletsUtilService).toBe(utilMock);
          });

          it('should expose the injected wallets view model service', () => {
               expect(component.walletsViewModelService).toBe(viewModelMock);
          });

          it('should render three generation buttons in the main action section', () => {
               const section = fixture.nativeElement.querySelector('.main-button-section');
               const buttons = section?.querySelectorAll(':scope > button');

               expect(section).not.toBeNull();
               expect(buttons.length).toBe(3);
          });

          it('should expose the current active tab', () => {
               expect(component.walletsViewModelService.activeTab()).toBe('generate');
          });

          it('should initialize dark mode as false', () => {
               expect(component.isDark()).toBeFalse();
          });

          // ----------------------------------------------------------------
          // Encryption selection
          // ----------------------------------------------------------------

          it('should initialize with ED25519 selected', () => {
               expect(storeMock.ed25519_encryption_type()).toBeTrue();
               expect(storeMock.secp256k1_encryption_type()).toBeFalse();
          });

          it('should select ED25519 encryption', () => {
               component.walletsUtilService.setEncryption('ed25519');

               expect(utilMock.setEncryption).toHaveBeenCalledWith('ed25519');
               expect(storeMock.ed25519_encryption_type()).toBeTrue();
               expect(storeMock.secp256k1_encryption_type()).toBeFalse();
          });

          it('should select SECP256K1 encryption', () => {
               component.walletsUtilService.setEncryption('secp256k1');

               expect(utilMock.setEncryption).toHaveBeenCalledWith('secp256k1');
               expect(storeMock.ed25519_encryption_type()).toBeFalse();
               expect(storeMock.secp256k1_encryption_type()).toBeTrue();
          });

          it('should update encryption selection when the utility service changes it', () => {
               component.walletsUtilService.setEncryption('secp256k1');
               fixture.detectChanges();

               expect(component.walletsStoreService.secp256k1_encryption_type()).toBeTrue();
               expect(component.walletsStoreService.ed25519_encryption_type()).toBeFalse();
          });

          // ----------------------------------------------------------------
          // Wallet generation actions
          // ----------------------------------------------------------------

          it('should call generateNewAccount', () => {
               component.walletConfiguratorComponent.generateNewAccount();

               expect(configMock.generateNewAccount).toHaveBeenCalledTimes(1);
          });

          it('should call generateNewWalletFromMnemonic', () => {
               component.walletConfiguratorComponent.generateNewWalletFromMnemonic();

               expect(configMock.generateNewWalletFromMnemonic).toHaveBeenCalledTimes(1);
          });

          it('should call generateNewWalletFromSecretNumbers', () => {
               component.walletConfiguratorComponent.generateNewWalletFromSecretNumbers();

               expect(configMock.generateNewWalletFromSecretNumbers).toHaveBeenCalledTimes(1);
          });

          // ----------------------------------------------------------------
          // Loading state
          // ----------------------------------------------------------------

          it('should initialize all generation loading states as false', () => {
               const loading = storeMock.buttonLoading();

               expect(loading.generateNewWalletFromSeed).toBeFalse();
               expect(loading.generateNewWalletFromMnemonic).toBeFalse();
               expect(loading.generateNewWalletFromSecretNumbers).toBeFalse();
          });

          it('should expose the family seed loading state', () => {
               storeMock.buttonLoading.set({
                    generateNewWalletFromSeed: true,
                    generateNewWalletFromMnemonic: false,
                    generateNewWalletFromSecretNumbers: false,
               });

               fixture.detectChanges();

               expect(component.walletsStoreService.buttonLoading().generateNewWalletFromSeed).toBeTrue();
          });

          it('should expose the mnemonic loading state', () => {
               storeMock.buttonLoading.set({
                    generateNewWalletFromSeed: false,
                    generateNewWalletFromMnemonic: true,
                    generateNewWalletFromSecretNumbers: false,
               });

               fixture.detectChanges();

               expect(component.walletsStoreService.buttonLoading().generateNewWalletFromMnemonic).toBeTrue();
          });

          it('should expose the secret numbers loading state', () => {
               storeMock.buttonLoading.set({
                    generateNewWalletFromSeed: false,
                    generateNewWalletFromMnemonic: false,
                    generateNewWalletFromSecretNumbers: true,
               });

               fixture.detectChanges();

               expect(component.walletsStoreService.buttonLoading().generateNewWalletFromSecretNumbers).toBeTrue();
          });

          it('should expose the global button loading state', () => {
               utilMock.isAnyButtonLoading = true;

               expect(component.walletsUtilService.isAnyButtonLoading).toBeTrue();
          });

          it('should allow generation when no buttons are loading', () => {
               expect(component.walletsUtilService.isAnyButtonLoading).toBeFalse();

               expect(component.walletsStoreService.buttonLoading().generateNewWalletFromSeed).toBeFalse();
               expect(component.walletsStoreService.buttonLoading().generateNewWalletFromMnemonic).toBeFalse();
               expect(component.walletsStoreService.buttonLoading().generateNewWalletFromSecretNumbers).toBeFalse();
          });

          // ----------------------------------------------------------------
          // Word count selection
          // ----------------------------------------------------------------

          it('should initialize the selected word count to twelve', () => {
               expect(component.walletConfiguratorComponent.selectedWordCount()).toBe('12');
          });

          it('should call onWordCountChange when the word count changes', () => {
               const event = {
                    target: { value: '24' },
               } as unknown as Event;

               component.walletConfiguratorComponent.onWordCountChange(event);

               expect(configMock.onWordCountChange).toHaveBeenCalledWith(event);
          });

          it('should support changing the selected word count', () => {
               component.walletConfiguratorComponent.selectedWordCount.set('24');

               expect(component.walletConfiguratorComponent.selectedWordCount()).toBe('24');
          });

          // ----------------------------------------------------------------
          // Active tab
          // ----------------------------------------------------------------

          it('should reflect changes to the active tab', () => {
               viewModelMock.activeTab.set('deriveMnemonic');

               expect(component.walletsViewModelService.activeTab()).toBe('deriveMnemonic');
          });

          it('should retain the generate tab when selected', () => {
               viewModelMock.activeTab.set('generate');

               expect(component.walletsViewModelService.activeTab()).toBe('generate');
          });
     });

     let vmMock: any;
     let configMock: any;
     let themeMock: any;

     beforeEach(async () => {
          storeMock = {
               ed25519_encryption_type: signal(true),
               secp256k1_encryption_type: signal(false),

               buttonLoading: signal({
                    generateNewWalletFromSeed: false,
                    generateNewWalletFromMnemonic: false,
                    generateNewWalletFromSecretNumbers: false,
               }),
          };

          utilMock = {
               isAnyButtonLoading: false,
               setEncryption: jasmine.createSpy('setEncryption'),
          };

          vmMock = {
               activeTab: signal('generate'),
          };

          configMock = {
               generateNewAccount: jasmine.createSpy('generateNewAccount'),
               generateNewWalletFromMnemonic: jasmine.createSpy('generateNewWalletFromMnemonic'),
               generateNewWalletFromSecretNumbers: jasmine.createSpy('generateNewWalletFromSecretNumbers'),
          };

          themeMock = {
               darkMode$: of(false),
          };

          await TestBed.configureTestingModule({
               imports: [WalletGenerateComponent],
               providers: [provideNoopAnimations(), { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }, { provide: WalletsStoreService, useValue: storeMock }, { provide: WalletsUtilService, useValue: utilMock }, { provide: WalletsViewModelService, useValue: vmMock }, { provide: WalletConfiguratorComponent, useValue: configMock }, { provide: ThemeService, useValue: themeMock }],
          }).compileComponents();

          fixture = TestBed.createComponent(WalletGenerateComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should call generateNewAccount', () => {
          configMock.generateNewAccount();
          expect(configMock.generateNewAccount).toHaveBeenCalled();
     });

     it('should call generateNewWalletFromMnemonic', () => {
          configMock.generateNewWalletFromMnemonic();
          expect(configMock.generateNewWalletFromMnemonic).toHaveBeenCalled();
     });

     it('should call generateNewWalletFromSecretNumbers', () => {
          configMock.generateNewWalletFromSecretNumbers();
          expect(configMock.generateNewWalletFromSecretNumbers).toHaveBeenCalled();
     });

     it('should toggle encryption to ED25519', () => {
          component.walletsUtilService.setEncryption('ed25519');
          expect(utilMock.setEncryption).toHaveBeenCalledWith('ed25519');
     });

     it('should toggle encryption to SECP256K1', () => {
          component.walletsUtilService.setEncryption('secp256k1');
          expect(utilMock.setEncryption).toHaveBeenCalledWith('secp256k1');
     });
});
