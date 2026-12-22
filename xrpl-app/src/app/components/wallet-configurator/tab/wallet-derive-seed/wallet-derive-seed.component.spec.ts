import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WalletDeriveSeedComponent } from './wallet-derive-seed.component';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { WalletsStoreService } from '../../../../services/wallets/wallets-store/wallets-store.service';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';
import { WalletsViewModelService } from '../../../../services/wallets/wallets-view-model/wallets-view-model.service';
import { WalletConfiguratorComponent } from '../../wallet-configurator.component';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import * as xrpl from 'xrpl';

describe('WalletDeriveSeedComponent', () => {
     let component: WalletDeriveSeedComponent;
     let fixture: ComponentFixture<WalletDeriveSeedComponent>;

     let storeMock: any;
     let utilMock: any;
     let viewModelMock: any;
     let parentMock: any;
     let themeMock: any;

     beforeEach(async () => {
          storeMock = {
               seed: signal(''),
               seedValid: signal(false),
               ed25519_encryption_type: signal(true),
               secp256k1_encryption_type: signal(false),
               buttonLoading: () => ({
                    deriveWalletFromFamilySeed: false,
               }),
               setField: jasmine.createSpy('setField'),
          };

          utilMock = {
               setEncryption: jasmine.createSpy('setEncryption'),
               isAnyButtonLoading: false,
          };

          viewModelMock = {
               activeTab: signal('deriveSeed'),
          };

          parentMock = {
               deriveWalletFromFamilySeed: jasmine.createSpy('deriveWalletFromFamilySeed'),
          };

          themeMock = {
               darkMode$: of(false),
          };

          await TestBed.configureTestingModule({
               imports: [WalletDeriveSeedComponent],
               providers: [provideNoopAnimations(), { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }, { provide: WalletsStoreService, useValue: storeMock }, { provide: WalletsUtilService, useValue: utilMock }, { provide: WalletsViewModelService, useValue: viewModelMock }, { provide: WalletConfiguratorComponent, useValue: parentMock }, { provide: ThemeService, useValue: themeMock }],
          }).compileComponents();

          fixture = TestBed.createComponent(WalletDeriveSeedComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('onSeedChange', () => {
          it('should trim and mark a valid seed as valid', () => {
               spyOn(xrpl.Wallet, 'fromSeed').and.returnValue({} as any);

               component.onSeedChange('  sEdValidSeed123  ');

               expect(storeMock.setField).toHaveBeenCalledWith('seed', 'sEdValidSeed123');
               expect(storeMock.setField).toHaveBeenCalledWith('seedValid', true);
          });

          it('should mark an invalid seed as invalid', () => {
               spyOn(xrpl.Wallet, 'fromSeed').and.throwError('Invalid seed');

               component.onSeedChange('badseed');

               expect(storeMock.setField).toHaveBeenCalledWith('seed', 'badseed');
               expect(storeMock.setField).toHaveBeenCalledWith('seedValid', false);
          });

          it('should treat empty / whitespace-only input as invalid', () => {
               component.onSeedChange('   ');

               expect(storeMock.setField).toHaveBeenCalledWith('seed', '');
               expect(storeMock.setField).toHaveBeenCalledWith('seedValid', false);
          });
     });

     describe('clearSeed', () => {
          it('should clear seed and set seedValid to false', () => {
               component.clearSeed();

               expect(storeMock.setField).toHaveBeenCalledWith('seed', '');
               expect(storeMock.setField).toHaveBeenCalledWith('seedValid', false);
          });
     });

     describe('computed signals', () => {
          it('isSeedValid should return false when seed is empty', () => {
               storeMock.seed.set('');
               storeMock.seedValid.set(true);
               expect(component.isSeedValid()).toBeFalse();
          });

          it('isSeedValid should return false when seed is whitespace', () => {
               storeMock.seed.set('   ');
               storeMock.seedValid.set(true);
               expect(component.isSeedValid()).toBeFalse();
          });

          it('isSeedValid should return the store seedValid flag when seed is present', () => {
               storeMock.seed.set('sValid');
               storeMock.seedValid.set(true);
               expect(component.isSeedValid()).toBeTrue();

               storeMock.seedValid.set(false);
               expect(component.isSeedValid()).toBeFalse();
          });

          it('isSeedInvalid should return false when seed is empty', () => {
               storeMock.seed.set('');
               storeMock.seedValid.set(false);
               expect(component.isSeedInvalid()).toBeFalse();
          });

          it('isSeedInvalid should return true when seed is present and invalid', () => {
               storeMock.seed.set('sInvalid');
               storeMock.seedValid.set(false);
               expect(component.isSeedInvalid()).toBeTrue();
          });

          it('isSeedInvalid should return false when seed is present and valid', () => {
               storeMock.seed.set('sValid');
               storeMock.seedValid.set(true);
               expect(component.isSeedInvalid()).toBeFalse();
          });

          it('hasValidationErrors should mirror isSeedInvalid', () => {
               storeMock.seed.set('sBad');
               storeMock.seedValid.set(false);
               expect(component.hasValidationErrors()).toBeTrue();

               storeMock.seedValid.set(true);
               expect(component.hasValidationErrors()).toBeFalse();
          });

          it('validationErrorMessage should return the invalid-seed message when invalid', () => {
               storeMock.seed.set('sBad');
               storeMock.seedValid.set(false);

               expect(component.validationErrorMessage()).toBe('Invalid XRPL family seed. Seed must start with "s" and be properly encoded.');
          });

          it('validationErrorMessage should return empty string when valid or empty', () => {
               storeMock.seed.set('');
               expect(component.validationErrorMessage()).toBe('');

               storeMock.seed.set('sGood');
               storeMock.seedValid.set(true);
               expect(component.validationErrorMessage()).toBe('');
          });
     });

     describe('template interactions (optional but useful for template coverage)', () => {
          it('should call setEncryption when encryption option is clicked', () => {
               const edButton = fixture.nativeElement.querySelector('button.encryption-option');
               edButton?.click();
               expect(utilMock.setEncryption).toHaveBeenCalled();
          });

          it('should call clearSeed when Clear Seed button is clicked', () => {
               spyOn(component, 'clearSeed');
               const clearBtn = fixture.nativeElement.querySelector('.btn-secondary');
               clearBtn?.click();
               expect(component.clearSeed).toHaveBeenCalled();
          });
     });
});
