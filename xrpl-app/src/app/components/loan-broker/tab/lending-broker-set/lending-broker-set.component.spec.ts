import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { LendingBrokerSetComponent } from './lending-broker-set.component';
import { LoanBrokerStoreService } from '../../../../services/loan-broker/loan-broker-store/loan-broker-store.service';
import { LoanBrokerUtilService } from '../../../../services/loan-broker/loan-broker-util/loan-broker-util.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { VaultUtilService } from '../../../../services/vault/vault-util/vault-util.service';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { DomainIdValidatorService } from '../../../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { ToastService } from '../../../../services/utils/toast/toast.service';
import { XrplDateService } from '../../../../core/xrpl-date.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroQuestionMarkCircle, heroInformationCircle } from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: '<div data-testid="select-dropdown" [attr.data-placeholder]="placeholder" [attr.data-empty]="emptyMessage" [attr.data-mode]="optionCardMode"></div>',
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() optionCardMode: any;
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

/* ==================== TEST SUITE ==================== */

describe('LendingBrokerSetComponent', () => {
     let component: LendingBrokerSetComponent;
     let fixture: ComponentFixture<LendingBrokerSetComponent>;
     let loanBrokerStoreService: any;
     let loanBrokerUtilService: any;
     let vaultStoreService: any;
     let vaultUtilService: any;
     let permissionedDomainStoreService: any;
     let domainIdValidatorService: any;
     let walletManagerService: any;
     let toastService: any;
     let xrplDateService: any;

     const mockVaultItem = {
          id: 'vault-1',
          display: 'Vault 1',
          secondary: 'rOwner123',
     };

     const mockVault = {
          index: 'vault-1',
          id: 'vault-1',
          owner: 'rOwner123',
          Account: 'rOwner123',
          vaultKind: 1,
          VaultSequence: 1,
          Sequence: 1,
     };

     beforeEach(async () => {
          loanBrokerStoreService = {
               vaultId: signal(''),
               loanBrokerId: signal(''),
               data: signal(''),
               managementFeeRate: signal(null),
               debtMaximum: signal(''),
               coverRateMinimum: signal(null),
               coverRateLiquidation: signal(null),
               setField: jasmine.createSpy('setField'),
          };

          loanBrokerUtilService = {
               validateVaultId: jasmine.createSpy('validateVaultId').and.returnValue(true),
               validateBrokerId: jasmine.createSpy('validateBrokerId').and.returnValue(true),
               validateData: jasmine.createSpy('validateData').and.returnValue(true),
               validateManagementFeeRate: jasmine.createSpy('validateManagementFeeRate').and.returnValue(true),
               validateDebtMaximum: jasmine.createSpy('validateDebtMaximum').and.returnValue(true),
               validateCoverRatePair: jasmine.createSpy('validateCoverRatePair').and.returnValue(true),
               vaultItems: jasmine.createSpy('vaultItems').and.returnValue([mockVaultItem]),
               selectedVaultItem: jasmine.createSpy('selectedVaultItem').and.returnValue(mockVaultItem),
               getDisplayAddress: jasmine.createSpy('getDisplayAddress').and.callFake((addr: string) => addr),
          };

          vaultStoreService = {
               selectedVaultId: signal(''),
               existingVaults: signal([mockVault]),
               selectedVaultSequence: signal(null),
               setField: jasmine.createSpy('setField'),
          };

          vaultUtilService = {
               vaultItems: jasmine.createSpy('vaultItems').and.returnValue([mockVaultItem]),
               selectedVaultItem: jasmine.createSpy('selectedVaultItem').and.returnValue(mockVaultItem),
          };

          permissionedDomainStoreService = {
               domainId: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          domainIdValidatorService = {
               isDomainIdValid: jasmine.createSpy('isDomainIdValid').and.returnValue(true),
               hasInvalidDomainId: jasmine.createSpy('hasInvalidDomainId').and.returnValue(false),
          };

          walletManagerService = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue({ address: 'rOwner123' }),
          };

          toastService = {
               error: jasmine.createSpy('error'),
               success: jasmine.createSpy('success'),
          };

          xrplDateService = {
               isRippleDateExpired: jasmine.createSpy('isRippleDateExpired').and.returnValue(false),
          };

          await TestBed.configureTestingModule({
               imports: [LendingBrokerSetComponent, FormsModule, NgIcon],
               providers: [
                    { provide: LoanBrokerStoreService, useValue: loanBrokerStoreService },
                    { provide: LoanBrokerUtilService, useValue: loanBrokerUtilService },
                    { provide: AmountValidatorService, useValue: {} },
                    { provide: UtilsService, useValue: {} },
                    { provide: VaultStoreService, useValue: vaultStoreService },
                    { provide: VaultUtilService, useValue: vaultUtilService },
                    { provide: PermissionedDomainStoreService, useValue: permissionedDomainStoreService },
                    { provide: DomainIdValidatorService, useValue: domainIdValidatorService },
                    { provide: WalletManagerService, useValue: walletManagerService },
                    { provide: ToastService, useValue: toastService },
                    { provide: XrplDateService, useValue: xrplDateService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroQuestionMarkCircle, heroInformationCircle }),
               ],
          })
               .overrideComponent(LendingBrokerSetComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubFieldHelperComponent, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(LendingBrokerSetComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should render the card-stack container', () => {
               expect(fixture.nativeElement.querySelector('.card-stack')).toBeTruthy();
          });

          it('should render the card-stack--flush class', () => {
               const stack: HTMLElement = fixture.nativeElement.querySelector('.card-stack');
               expect(stack.classList.contains('card-stack--flush')).toBeTrue();
          });

          it('should render the card-section card-section--divided container', () => {
               expect(fixture.nativeElement.querySelector('.card-section.card-section--divided')).toBeTruthy();
          });

          it('should render the Loan Broker Details heading', () => {
               const headings = Array.from(fixture.nativeElement.querySelectorAll('.section-heading'));
               const loanHeading = headings.find((h: any) => h.textContent.includes('Loan Broker Details'));
               expect(loanHeading).toBeTruthy();
          });

          it('should render the Building2 lucide icon in the Loan Broker Details heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="Building2"]')).toBeTruthy();
          });

          it('should render the Fees & Rates heading', () => {
               const headings = Array.from(fixture.nativeElement.querySelectorAll('.section-heading'));
               const feesHeading = headings.find((h: any) => h.textContent.includes('Fees & Rates'));
               expect(feesHeading).toBeTruthy();
          });

          it('should render the Percent lucide icon in the Fees & Rates heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="Percent"]')).toBeTruthy();
          });

          it('should render the Cover Rates heading', () => {
               const headings = Array.from(fixture.nativeElement.querySelectorAll('.section-heading'));
               const coverHeading = headings.find((h: any) => h.textContent.includes('Cover Rates'));
               expect(coverHeading).toBeTruthy();
          });

          it('should render the Shield lucide icon in the Cover Rates heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="Shield"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // Vault selector field
     // ---------------------------------------------------------------------

     describe('Vault selector field', () => {
          it('should render the Vault ID label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="vaultId"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Vault ID');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the Vault ID description', () => {
               expect(fixture.nativeElement.textContent).toContain('The Vault ID that the Lending Protocol will use to access liquidity.');
          });

          it('should render the question-mark toggle button', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroQuestionMarkCircle"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call toggleVaultIdHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleVaultIdHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleVaultIdHelper).toHaveBeenCalled();
          });

          it('should render the vault dropdown', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="select-dropdown"]')).toBeTruthy();
          });

          it('should pass vaultItems to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual([mockVaultItem]);
          });

          it('should pass selectedVaultItem to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(mockVaultItem);
          });

          it('should pass optionCardMode=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.optionCardMode).toBeTrue();
          });

          it('should pass placeholder to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.placeholder).toBe('Search by Vault ID or owner...');
          });

          it('should pass emptyMessage to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.emptyMessage).toBe('No eligible vaults. A Loan Broker needs a closed-ended vault that you own (create it on the Vault page with Vault Kind = Closed-ended).');
          });

          it('should wire (searchQueryChange) to handleVaultSearchQueryChange', () => {
               spyOn(component, 'handleVaultSearchQueryChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.searchQueryChange.emit('vault');
               expect(component.handleVaultSearchQueryChange).toHaveBeenCalledWith('vault');
          });

          it('should wire (valueChange) to onVaultSelected', () => {
               spyOn(component, 'onVaultSelected');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit(mockVaultItem);
               expect(component.onVaultSelected).toHaveBeenCalledWith(mockVaultItem);
          });

          it('should wire (isValid) to onVaultSearchValidationChange', () => {
               spyOn(component, 'onVaultSearchValidationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onVaultSearchValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the Vault ID field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const vaultHelper = helpers.find(h => h.componentInstance.title === 'Vault ID');
               expect(vaultHelper).toBeTruthy();
          });

          it('should pass vaultIdHelperItems to the Vault ID field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const vaultHelper = helpers.find(h => h.componentInstance.title === 'Vault ID');
               expect(vaultHelper!.componentInstance.items).toBe(component.vaultIdHelperItems);
          });

          it('should pass showVaultIdHelper to the Vault ID field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const vaultHelper = helpers.find(h => h.componentInstance.title === 'Vault ID');
               expect(vaultHelper!.componentInstance.show).toBe(component.showVaultIdHelper());
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showVaultIdHelper', () => {
               const before = component.showVaultIdHelper();
               component.toggleVaultIdHelper();
               expect(component.showVaultIdHelper()).toBe(!before);
          });

          it('should toggle showBrokerIdHelper', () => {
               const before = component.showBrokerIdHelper();
               component.toggleBrokerIdHelper();
               expect(component.showBrokerIdHelper()).toBe(!before);
          });

          it('should toggle showDataHelper', () => {
               const before = component.showDataHelper();
               component.toggleDataHelper();
               expect(component.showDataHelper()).toBe(!before);
          });

          it('should toggle showDomainIdHelper', () => {
               const before = component.showDomainIdHelper();
               component.toggleDomainIdHelper();
               expect(component.showDomainIdHelper()).toBe(!before);
          });

          it('should toggle showOptionalFields', () => {
               component.toggleOptionalFields(true);
               expect(component.showOptionalFields()).toBeTrue();
               component.toggleOptionalFields(false);
               expect(component.showOptionalFields()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Management Fee Rate field
     // ---------------------------------------------------------------------

     describe('Management Fee Rate field', () => {
          it('should render the Management Fee Rate label', () => {
               expect(fixture.nativeElement.textContent).toContain('Management Fee Rate (%)');
          });

          it('should render the Management Fee Rate description', () => {
               expect(fixture.nativeElement.textContent).toContain('1/10th basis point fee (0-10000 = 1%-10%)');
          });

          it('should render the Management Fee Rate input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const input = Array.from(inputs).find(i => i.placeholder === '0 - 10000');
               expect(input).toBeTruthy();
          });

          it('should render the computed % when managementFeeRate > 0', () => {
               loanBrokerStoreService.managementFeeRate.set(5000);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('5%');
          });

          it('should not render the computed % when managementFeeRate is null', () => {
               loanBrokerStoreService.managementFeeRate.set(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('5%');
          });
     });

     // ---------------------------------------------------------------------
     // Debt Maximum field
     // ---------------------------------------------------------------------

     describe('Debt Maximum field', () => {
          it('should render the Debt Maximum label', () => {
               expect(fixture.nativeElement.textContent).toContain('Debt Maximum');
          });

          it('should render the Debt Maximum description', () => {
               expect(fixture.nativeElement.textContent).toContain('Maximum amount the protocol can owe the Vault (in drops for XRP; 0 = no limit)');
          });

          it('should render the Debt Maximum input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const input = Array.from(inputs).find(i => i.placeholder === 'e.g. 100000');
               expect(input).toBeTruthy();
          });

          it('should render the Debt Maximum error when invalid', () => {
               loanBrokerStoreService.debtMaximum.set('-1');
               loanBrokerUtilService.validateDebtMaximum.and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Debt Maximum must be a non-negative value');
          });

          it('should not render the Debt Maximum error when valid', () => {
               loanBrokerStoreService.debtMaximum.set('1000');
               loanBrokerUtilService.validateDebtMaximum.and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Debt Maximum must be a non-negative value');
          });
     });

     // ---------------------------------------------------------------------
     // Cover Rates section
     // ---------------------------------------------------------------------

     describe('Cover Rates section', () => {
          it('should render the Cover Rate Minimum label', () => {
               expect(fixture.nativeElement.textContent).toContain('Cover Rate Minimum (%)');
          });

          it('should render the Cover Rate Liquidation label', () => {
               expect(fixture.nativeElement.textContent).toContain('Cover Rate Liquidation (%)');
          });

          it('should render the Cover Rate Minimum input with placeholder', () => {
               const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input.input-base');
               const input = Array.from(inputs).find(i => i.placeholder === '0 - 100000');
               expect(input).toBeTruthy();
          });

          it('should render the pair description', () => {
               expect(fixture.nativeElement.textContent).toContain('Cover Rate Minimum and Cover Rate Liquidation must both be zero or both be non-zero.');
          });

          it('should render the computed % when coverRateMinimum > 0', () => {
               loanBrokerStoreService.coverRateMinimum.set(10000);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('10%');
          });

          it('should render the computed % when coverRateLiquidation > 0', () => {
               loanBrokerStoreService.coverRateLiquidation.set(20000);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('20%');
          });

          it('should render the pair error when isCoverRatePairInvalid is true', () => {
               loanBrokerStoreService.coverRateMinimum.set(10000);
               loanBrokerStoreService.coverRateLiquidation.set(null);
               loanBrokerUtilService.validateCoverRatePair.and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Cover Rate Minimum and Cover Rate Liquidation must both be zero or both be non-zero.');
          });

          it('should not render the pair error when isCoverRatePairInvalid is false', () => {
               loanBrokerStoreService.coverRateMinimum.set(0);
               loanBrokerStoreService.coverRateLiquidation.set(0);
               loanBrokerUtilService.validateCoverRatePair.and.returnValue(true);
               fixture.detectChanges();
               const errorCards = fixture.nativeElement.querySelectorAll('.bg-red-50');
               expect(errorCards.length).toBe(0);
          });
     });

     // ---------------------------------------------------------------------
     // Cover Rates Note
     // ---------------------------------------------------------------------

     describe('Cover Rates Note', () => {
          it('should render the Cover Rates Note heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Cover Rates Note');
          });

          it('should render the heroInformationCircle icon', () => {
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroInformationCircle"]')).toBeTruthy();
          });

          it('should render the "No first-loss capital is required" text when both rates are 0', () => {
               loanBrokerStoreService.coverRateMinimum.set(0);
               loanBrokerStoreService.coverRateLiquidation.set(0);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('No first-loss capital is required for this Loan Broker.');
          });

          it('should render the "First-loss capital is required" text when rates are non-zero', () => {
               loanBrokerStoreService.coverRateMinimum.set(10000);
               loanBrokerStoreService.coverRateLiquidation.set(20000);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('First-loss capital is required.');
               expect(fixture.nativeElement.textContent).toContain('10%');
               expect(fixture.nativeElement.textContent).toContain('20%');
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('handleVaultSearchQueryChange', () => {
          it('should update vaultSearchQuery signal', () => {
               component.handleVaultSearchQueryChange('vault');
               expect((component as any).vaultSearchQuery()).toBe('vault');
          });

          it('should handle empty string', () => {
               component.handleVaultSearchQueryChange('');
               expect((component as any).vaultSearchQuery()).toBe('');
          });
     });

     describe('onVaultSearchValidationChange', () => {
          it('should update isVaultSearchValid signal to true', () => {
               component.onVaultSearchValidationChange(true);
               expect((component as any).isVaultSearchValid()).toBeTrue();
          });

          it('should update isVaultSearchValid signal to false', () => {
               component.onVaultSearchValidationChange(false);
               expect((component as any).isVaultSearchValid()).toBeFalse();
          });
     });

     describe('handleDomainSearchQueryChange', () => {
          it('should update domainSearchQuery signal', () => {
               component.handleDomainSearchQueryChange('domain');
               expect((component as any).domainSearchQuery()).toBe('domain');
          });

          it('should handle empty string', () => {
               component.handleDomainSearchQueryChange('');
               expect((component as any).domainSearchQuery()).toBe('');
          });
     });

     describe('onDomainSearchValidationChange', () => {
          it('should update isDomainSearchValid signal to true', () => {
               component.onDomainSearchValidationChange(true);
               expect((component as any).isDomainSearchValid()).toBeTrue();
          });

          it('should update isDomainSearchValid signal to false', () => {
               component.onDomainSearchValidationChange(false);
               expect((component as any).isDomainSearchValid()).toBeFalse();
          });
     });

     describe('onVaultSelected', () => {
          it('should set vaultId and selectedVaultId when vault is owned by current wallet', () => {
               component.onVaultSelected(mockVaultItem);
               expect(loanBrokerStoreService.setField).toHaveBeenCalledWith('vaultId', 'vault-1');
               expect(vaultStoreService.setField).toHaveBeenCalledWith('selectedVaultId', 'vault-1');
               expect(vaultStoreService.setField).toHaveBeenCalledWith('selectedVaultSequence', 1);
          });

          it('should show error and clear selection when vault is not owned', () => {
               walletManagerService.getSelectedWallet.and.returnValue({ address: 'rOtherWallet' });
               component.onVaultSelected(mockVaultItem);
               expect(toastService.error).toHaveBeenCalled();
               expect(vaultStoreService.setField).toHaveBeenCalledWith('selectedVaultId', null);
          });

          it('should handle null selection', () => {
               component.onVaultSelected(null);
               expect(vaultStoreService.setField).toHaveBeenCalledWith('selectedVaultId', null);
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

     // ---------------------------------------------------------------------
     // Validation helpers
     // ---------------------------------------------------------------------

     describe('isVaultIdValid / isVaultIdInvalid', () => {
          it('should return false for isVaultIdValid when vaultId is empty', () => {
               loanBrokerStoreService.vaultId.set('');
               expect(component.isVaultIdValid()).toBeFalse();
               expect(component.isVaultIdInvalid()).toBeFalse();
          });

          it('should return true for isVaultIdValid when vaultId is valid', () => {
               loanBrokerStoreService.vaultId.set('vault-1');
               loanBrokerUtilService.validateVaultId.and.returnValue(true);
               expect(component.isVaultIdValid()).toBeTrue();
               expect(component.isVaultIdInvalid()).toBeFalse();
          });

          it('should return false for isVaultIdValid when vaultId is invalid', () => {
               loanBrokerStoreService.vaultId.set('invalid');
               loanBrokerUtilService.validateVaultId.and.returnValue(false);
               expect(component.isVaultIdValid()).toBeFalse();
               expect(component.isVaultIdInvalid()).toBeTrue();
          });
     });

     describe('isBrokerIdValid / isBrokerIdInvalid', () => {
          it('should return true for isBrokerIdValid when loanBrokerId is empty', () => {
               loanBrokerStoreService.loanBrokerId.set('');
               expect(component.isBrokerIdValid()).toBeTrue();
               expect(component.isBrokerIdInvalid()).toBeFalse();
          });

          it('should return true for isBrokerIdValid when loanBrokerId is valid', () => {
               loanBrokerStoreService.loanBrokerId.set('A'.repeat(64));
               loanBrokerUtilService.validateBrokerId.and.returnValue(true);
               expect(component.isBrokerIdValid()).toBeTrue();
               expect(component.isBrokerIdInvalid()).toBeFalse();
          });

          it('should return false for isBrokerIdValid when loanBrokerId is invalid', () => {
               loanBrokerStoreService.loanBrokerId.set('invalid');
               loanBrokerUtilService.validateBrokerId.and.returnValue(false);
               expect(component.isBrokerIdValid()).toBeFalse();
               expect(component.isBrokerIdInvalid()).toBeTrue();
          });
     });

     describe('isDataValid / isDataInvalid', () => {
          it('should return true for isDataValid when data is empty', () => {
               loanBrokerStoreService.data.set('');
               expect(component.isDataValid()).toBeTrue();
               expect(component.isDataInvalid()).toBeFalse();
          });

          it('should return true for isDataValid when data is valid', () => {
               loanBrokerStoreService.data.set('ABCD');
               loanBrokerUtilService.validateData.and.returnValue(true);
               expect(component.isDataValid()).toBeTrue();
               expect(component.isDataInvalid()).toBeFalse();
          });

          it('should return false for isDataValid when data is invalid', () => {
               loanBrokerStoreService.data.set('A'.repeat(300));
               loanBrokerUtilService.validateData.and.returnValue(false);
               expect(component.isDataValid()).toBeFalse();
               expect(component.isDataInvalid()).toBeTrue();
          });
     });

     describe('isManagementFeeValid', () => {
          it('should return true when managementFeeRate is null', () => {
               loanBrokerStoreService.managementFeeRate.set(null);
               expect(component.isManagementFeeValid()).toBeTrue();
          });

          it('should return true when managementFeeRate is valid', () => {
               loanBrokerStoreService.managementFeeRate.set(5000);
               loanBrokerUtilService.validateManagementFeeRate.and.returnValue(true);
               expect(component.isManagementFeeValid()).toBeTrue();
          });

          it('should return false when managementFeeRate is invalid', () => {
               loanBrokerStoreService.managementFeeRate.set(20000);
               loanBrokerUtilService.validateManagementFeeRate.and.returnValue(false);
               expect(component.isManagementFeeValid()).toBeFalse();
          });
     });

     describe('isDebtMaximumValid / isDebtMaximumInvalid', () => {
          it('should return true for isDebtMaximumValid when debtMaximum is empty', () => {
               loanBrokerStoreService.debtMaximum.set('');
               expect(component.isDebtMaximumValid()).toBeTrue();
               expect(component.isDebtMaximumInvalid()).toBeFalse();
          });

          it('should return true for isDebtMaximumValid when debtMaximum is valid', () => {
               loanBrokerStoreService.debtMaximum.set('1000');
               loanBrokerUtilService.validateDebtMaximum.and.returnValue(true);
               expect(component.isDebtMaximumValid()).toBeTrue();
               expect(component.isDebtMaximumInvalid()).toBeFalse();
          });

          it('should return false for isDebtMaximumValid when debtMaximum is invalid', () => {
               loanBrokerStoreService.debtMaximum.set('-1');
               loanBrokerUtilService.validateDebtMaximum.and.returnValue(false);
               expect(component.isDebtMaximumValid()).toBeFalse();
               expect(component.isDebtMaximumInvalid()).toBeTrue();
          });
     });

     describe('isCoverRateValid / isCoverRatePairInvalid', () => {
          it('should return true for isCoverRateValid when both rates are null', () => {
               loanBrokerStoreService.coverRateMinimum.set(null);
               loanBrokerStoreService.coverRateLiquidation.set(null);
               expect(component.isCoverRateValid()).toBeTrue();
               expect(component.isCoverRatePairInvalid()).toBeFalse();
          });

          it('should return true for isCoverRateValid when both rates are valid', () => {
               loanBrokerStoreService.coverRateMinimum.set(10000);
               loanBrokerStoreService.coverRateLiquidation.set(20000);
               loanBrokerUtilService.validateCoverRatePair.and.returnValue(true);
               expect(component.isCoverRateValid()).toBeTrue();
               expect(component.isCoverRatePairInvalid()).toBeFalse();
          });

          it('should return false for isCoverRateValid when pair is invalid', () => {
               loanBrokerStoreService.coverRateMinimum.set(10000);
               loanBrokerStoreService.coverRateLiquidation.set(null);
               loanBrokerUtilService.validateCoverRatePair.and.returnValue(false);
               expect(component.isCoverRateValid()).toBeFalse();
               expect(component.isCoverRatePairInvalid()).toBeTrue();
          });
     });

     describe('isDomainIdValid / isDomainIdInvalid', () => {
          it('should return true for isDomainIdValid when domainId is empty', () => {
               permissionedDomainStoreService.domainId.set('');
               expect(component.isDomainIdValid()).toBeTrue();
               expect(component.isDomainIdInvalid()).toBeFalse();
          });

          it('should return true for isDomainIdValid when domainId is valid', () => {
               permissionedDomainStoreService.domainId.set('domain-1');
               domainIdValidatorService.isDomainIdValid.and.returnValue(true);
               expect(component.isDomainIdValid()).toBeTrue();
               expect(component.isDomainIdInvalid()).toBeFalse();
          });

          it('should return false for isDomainIdValid when domainId is invalid', () => {
               permissionedDomainStoreService.domainId.set('invalid');
               domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);
               expect(component.isDomainIdValid()).toBeFalse();
               expect(component.isDomainIdInvalid()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Computed signals
     // ---------------------------------------------------------------------

     describe('coverRateMinDisplay', () => {
          it('should return 0 when coverRateMinimum is null', () => {
               loanBrokerStoreService.coverRateMinimum.set(null);
               expect(component.coverRateMinDisplay()).toBe(0);
          });

          it('should return rate / 1000 when coverRateMinimum is set', () => {
               loanBrokerStoreService.coverRateMinimum.set(10000);
               expect(component.coverRateMinDisplay()).toBe(10);
          });
     });

     describe('coverRateLiquidDisplay', () => {
          it('should return 0 when coverRateLiquidation is null', () => {
               loanBrokerStoreService.coverRateLiquidation.set(null);
               expect(component.coverRateLiquidDisplay()).toBe(0);
          });

          it('should return rate / 1000 when coverRateLiquidation is set', () => {
               loanBrokerStoreService.coverRateLiquidation.set(20000);
               expect(component.coverRateLiquidDisplay()).toBe(20);
          });
     });

     // ---------------------------------------------------------------------
     // canCreateBroker
     // ---------------------------------------------------------------------

     describe('canCreateBroker', () => {
          it('should return false when vaultId is empty', () => {
               loanBrokerStoreService.vaultId.set('');
               expect(component.canCreateBroker()).toBeFalse();
          });

          it('should return false when vaultId is invalid', () => {
               loanBrokerStoreService.vaultId.set('invalid');
               loanBrokerUtilService.validateVaultId.and.returnValue(false);
               expect(component.canCreateBroker()).toBeFalse();
          });

          it('should return false when loanBrokerId is invalid', () => {
               loanBrokerStoreService.vaultId.set('vault-1');
               loanBrokerUtilService.validateVaultId.and.returnValue(true);
               loanBrokerStoreService.loanBrokerId.set('invalid');
               loanBrokerUtilService.validateBrokerId.and.returnValue(false);
               expect(component.canCreateBroker()).toBeFalse();
          });

          it('should return true when all required fields are valid', () => {
               loanBrokerStoreService.vaultId.set('vault-1');
               loanBrokerUtilService.validateVaultId.and.returnValue(true);
               loanBrokerUtilService.validateBrokerId.and.returnValue(true);
               loanBrokerUtilService.validateData.and.returnValue(true);
               loanBrokerUtilService.validateManagementFeeRate.and.returnValue(true);
               loanBrokerUtilService.validateDebtMaximum.and.returnValue(true);
               loanBrokerUtilService.validateCoverRatePair.and.returnValue(true);
               expect(component.canCreateBroker()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // validationErrorMessages
     // ---------------------------------------------------------------------

     describe('validationErrorMessages', () => {
          it('should return empty array when no validation issues', () => {
               expect(component.validationErrorMessages()).toEqual([]);
          });

          it('should add "No matching vault found." when vault search interacted and invalid', () => {
               component.handleVaultSearchQueryChange('vault');
               component.onVaultSearchValidationChange(false);
               expect(component.validationErrorMessages()).toContain('No matching vault found.');
          });

          it('should add "No matching Permissioned Domain found." when domain search interacted and invalid', () => {
               component.handleDomainSearchQueryChange('domain');
               component.onDomainSearchValidationChange(false);
               expect(component.validationErrorMessages()).toContain('No matching Permissioned Domain found.');
          });

          it('should add "Vault ID is required." when vaultId touched and empty', () => {
               loanBrokerStoreService.vaultId.set('');
               (component as any).isVaultIdTouched.set(true);
               expect(component.validationErrorMessages()).toContain('Vault ID is required.');
          });

          it('should add "Vault ID must be a 64-character hex string." when vaultId touched and invalid', () => {
               loanBrokerStoreService.vaultId.set('invalid');
               loanBrokerUtilService.validateVaultId.and.returnValue(false);
               (component as any).isVaultIdTouched.set(true);
               expect(component.validationErrorMessages()).toContain('Vault ID must be a 64-character hex string.');
          });

          it('should add "Loan Broker ID must be a 64-character hex string." when brokerId touched and invalid', () => {
               loanBrokerStoreService.loanBrokerId.set('invalid');
               loanBrokerUtilService.validateBrokerId.and.returnValue(false);
               (component as any).isBrokerIdTouched.set(true);
               expect(component.validationErrorMessages()).toContain('Loan Broker ID must be a 64-character hex string.');
          });

          it('should add "Data exceeds 256 bytes limit." when data touched and invalid', () => {
               loanBrokerStoreService.data.set('A'.repeat(300));
               loanBrokerUtilService.validateData.and.returnValue(false);
               (component as any).isDataTouched.set(true);
               expect(component.validationErrorMessages()).toContain('Data exceeds 256 bytes limit.');
          });

          it('should add "Domain ID must contain an even number of hexadecimal characters." when domain invalid', () => {
               permissionedDomainStoreService.domainId.set('invalid');
               domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);
               expect(component.validationErrorMessages()).toContain('Domain ID must contain an even number of hexadecimal characters.');
          });

          it('should add "Management Fee Rate must be between 0 and 10000." when fee touched and invalid', () => {
               loanBrokerStoreService.managementFeeRate.set(20000);
               loanBrokerUtilService.validateManagementFeeRate.and.returnValue(false);
               (component as any).isFeeTouched.set(true);
               expect(component.validationErrorMessages()).toContain('Management Fee Rate must be between 0 and 10000.');
          });

          it('should add "Debt Maximum must be a non-negative value." when debt touched and invalid', () => {
               loanBrokerStoreService.debtMaximum.set('-1');
               loanBrokerUtilService.validateDebtMaximum.and.returnValue(false);
               (component as any).isDebtTouched.set(true);
               expect(component.validationErrorMessages()).toContain('Debt Maximum must be a non-negative value.');
          });

          it('should add "Cover Rate Minimum and Cover Rate Liquidation must both be zero or both be non-zero." when cover rate touched and invalid', () => {
               loanBrokerStoreService.coverRateMinimum.set(10000);
               loanBrokerStoreService.coverRateLiquidation.set(null);
               loanBrokerUtilService.validateCoverRatePair.and.returnValue(false);
               (component as any).isCoverRateTouched.set(true);
               expect(component.validationErrorMessages()).toContain('Cover Rate Minimum and Cover Rate Liquidation must both be zero or both be non-zero.');
          });
     });

     // ---------------------------------------------------------------------
     // hasValidationErrors
     // ---------------------------------------------------------------------

     describe('hasValidationErrors', () => {
          it('should return false when no errors', () => {
               expect(component.hasValidationErrors()).toBeFalse();
          });

          it('should return true when errors exist', () => {
               loanBrokerStoreService.vaultId.set('');
               (component as any).isVaultIdTouched.set(true);
               expect(component.hasValidationErrors()).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // resetValidationState
     // ---------------------------------------------------------------------

     describe('resetValidationState', () => {
          it('should reset isVaultIdTouched', () => {
               (component as any).isVaultIdTouched.set(true);
               component.resetValidationState();
               expect((component as any).isVaultIdTouched()).toBeFalse();
          });

          it('should reset isBrokerIdTouched', () => {
               (component as any).isBrokerIdTouched.set(true);
               component.resetValidationState();
               expect((component as any).isBrokerIdTouched()).toBeFalse();
          });

          it('should reset isDataTouched', () => {
               (component as any).isDataTouched.set(true);
               component.resetValidationState();
               expect((component as any).isDataTouched()).toBeFalse();
          });

          it('should reset isFeeTouched', () => {
               (component as any).isFeeTouched.set(true);
               component.resetValidationState();
               expect((component as any).isFeeTouched()).toBeFalse();
          });

          it('should reset isDebtTouched', () => {
               (component as any).isDebtTouched.set(true);
               component.resetValidationState();
               expect((component as any).isDebtTouched()).toBeFalse();
          });

          it('should reset isCoverRateTouched', () => {
               (component as any).isCoverRateTouched.set(true);
               component.resetValidationState();
               expect((component as any).isCoverRateTouched()).toBeFalse();
          });

          it('should reset isFormDirty', () => {
               (component as any).isFormDirty.set(true);
               component.resetValidationState();
               expect((component as any).isFormDirty()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Vault items filtering
     // ---------------------------------------------------------------------

     describe('vaultItems', () => {
          it('should filter vaults by ownership and closed-ended kind', () => {
               const result = component.vaultItems();
               expect(vaultUtilService.vaultItems).toHaveBeenCalledWith([mockVault], 'rOwner123');
          });

          it('should exclude vaults not owned by current wallet', () => {
               walletManagerService.getSelectedWallet.and.returnValue({ address: 'rOtherWallet' });
               const result = component.vaultItems();
               expect(vaultUtilService.vaultItems).toHaveBeenCalledWith([], 'rOtherWallet');
          });

          it('should exclude vaults that are not closed-ended', () => {
               vaultStoreService.existingVaults.set([{ ...mockVault, vaultKind: 0 }]);
               component.vaultItems();
               expect(vaultUtilService.vaultItems).toHaveBeenCalledWith([], 'rOwner123');
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to vaultId changes', () => {
               loanBrokerStoreService.vaultId.set('');
               fixture.detectChanges();
               expect(component.vaultId).toBe('');

               loanBrokerStoreService.vaultId.set('vault-1');
               fixture.detectChanges();
               expect(component.vaultId).toBe('vault-1');
          });

          it('should react to coverRateMinimum changes', () => {
               loanBrokerStoreService.coverRateMinimum.set(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('10%');

               loanBrokerStoreService.coverRateMinimum.set(10000);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('10%');
          });

          it('should react to coverRateLiquidation changes', () => {
               loanBrokerStoreService.coverRateLiquidation.set(null);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('20%');

               loanBrokerStoreService.coverRateLiquidation.set(20000);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('20%');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty vaultItems', () => {
               vaultUtilService.vaultItems.and.returnValue([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedVaultItem', () => {
               vaultUtilService.selectedVaultItem.and.returnValue(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
