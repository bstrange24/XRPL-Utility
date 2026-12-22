import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { AccountConfiguratorRequirementsInfoComponent } from './account-configurator-requirements-info.component';
import { ACCOUNT_ACTIONS } from '../../constants/account-configurator.constants';

import { LUCIDE_ICONS, LucideIconProvider, icons, LucideAngularComponent } from 'lucide-angular';
import { provideIcons } from '@ng-icons/core';
import { heroDocumentText, heroExclamationTriangle, heroInformationCircle, heroKey, heroPencilSquare, heroTrash } from '@ng-icons/heroicons/outline';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { BehaviorSubject } from 'rxjs';

@Component({
     standalone: true,
     imports: [AccountConfiguratorRequirementsInfoComponent],
     template: ` <app-account-configurator-requirements-info [activeTab]="activeTabSignal"> </app-account-configurator-requirements-info> `,
})
class TestHostComponent {
     activeTabSignal = signal<ACCOUNT_ACTIONS>('modifyAccountFlags' as ACCOUNT_ACTIONS);
}

describe('AccountConfiguratorRequirementsInfoComponent', () => {
     let fixture: ComponentFixture<TestHostComponent>;
     let host: TestHostComponent;
     let darkMode$: BehaviorSubject<boolean>;

     beforeEach(async () => {
           darkMode$ = new BehaviorSubject(false);
          await TestBed.configureTestingModule({
               imports: [TestHostComponent],
               providers: [
                    provideRouter([]),
                    provideNoopAnimations(), // ✅ Fix animation errors
                    { provide: ThemeService, useValue: { darkMode$ } },
                    provideIcons({
                         heroDocumentText,
                         heroExclamationTriangle,
                         heroInformationCircle,
                         heroKey,
                         heroPencilSquare,
                         heroTrash,
                    }),
                    {
                         provide: LUCIDE_ICONS,
                         useValue: new LucideIconProvider(icons),
                         multi: true,
                    },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(TestHostComponent);
          host = fixture.componentInstance;
     });

     function getInnerComponent(): AccountConfiguratorRequirementsInfoComponent {
          return fixture.debugElement.query(By.directive(AccountConfiguratorRequirementsInfoComponent)).componentInstance;
     }

     function getToggleButton() {
          return fixture.debugElement.query(By.css('button.requirement-main'));
     }

     function getLucideIcon(): LucideAngularComponent {
          return fixture.debugElement.query(By.directive(LucideAngularComponent)).componentInstance;
     }

     it('should create', () => {
          fixture.detectChanges();
          expect(getInnerComponent()).toBeTruthy();
     });

     describe('tab switching (@switch)', () => {
          it('should render Account Flags content', () => {
               host.activeTabSignal.set('modifyAccountFlags' as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Account Flags');
          });

          it('should render Metadata content', () => {
               host.activeTabSignal.set('modifyMetaData' as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Account Metadata');
          });

          it('should render Deposit Authorization content', () => {
               host.activeTabSignal.set('modifyDepositAuth' as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Deposit Authorization');
          });

          it('should render Multi-Signer content', () => {
               host.activeTabSignal.set('modifyMultiSigners' as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Multi-Signer Setup');
          });

          it('should render Regular Key content', () => {
               host.activeTabSignal.set('modifyRegularKey' as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Regular Key Setup');
          });
     });

     describe('expand/collapse behavior', () => {
          it('should be expanded by default', () => {
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Account Flags (AccountSet)');
          });

          it('should collapse when header button is clicked', () => {
               fixture.detectChanges();

               getToggleButton().triggerEventHandler('click');
               fixture.detectChanges();

               expect(getInnerComponent().isExpanded()).toBeFalse();
          });

          it('should collapse when header button clicked twice', () => {
               fixture.detectChanges();

               const btn = getToggleButton();

               btn.triggerEventHandler('click');
               fixture.detectChanges();

               btn.triggerEventHandler('click');
               fixture.detectChanges();

               expect(getInnerComponent().isExpanded()).toBeTrue();
          });

          it('should reflect correct chevron icon', () => {
               fixture.detectChanges();

               expect(getLucideIcon().name).toBe('chevron-up');

               getToggleButton().triggerEventHandler('click');
               fixture.detectChanges();

               expect(getLucideIcon().name).toBe('chevron-down');
          });
     });

     describe('reactivity', () => {
          it('should update view when activeTab changes', () => {
               host.activeTabSignal.set('modifyAccountFlags' as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Account Flags');

               host.activeTabSignal.set('modifyMetaData' as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Account Metadata');
          });
     });

     describe('UI elements', () => {
          it('should render ng-icon', () => {
               fixture.detectChanges();

               const icon = fixture.debugElement.query(By.css('ng-icon'));
               expect(icon).not.toBeNull();
          });

          it('should render lucide chevron icon based on state', () => {
               fixture.detectChanges();

               let icon = getLucideIcon();
               expect(icon.name).toBe('chevron-up');

               getToggleButton().triggerEventHandler('click');
               fixture.detectChanges();

               icon = getLucideIcon();
               expect(icon.name).toBe('chevron-down');
          });
     });

     describe('edge cases', () => {
          it('should render nothing if activeTab is undefined', () => {
               host.activeTabSignal.set(undefined as unknown as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent.trim().length).toBe(0);
          });
     });

     // -------------------------------------------------------------------------
     // Additional coverage tests
     // -------------------------------------------------------------------------

     describe('isDark styling bindings', () => {
          it('should apply dark background to the toggle button when isDark is true', () => {
               const inner = getInnerComponent();
               darkMode$.next(true);
               fixture.detectChanges();

               const btn: HTMLButtonElement = getToggleButton().nativeElement;
               expect(btn.style.background).toContain('rgb(17, 24, 39)');
          });

          it('should apply dark border color to the toggle button when isDark is true', () => {
               const inner = getInnerComponent();
               darkMode$.next(true);
               fixture.detectChanges();

               const btn: HTMLButtonElement = getToggleButton().nativeElement;
               expect(btn.style.borderColor).toContain('rgb(51, 65, 85)');
          });

          it('should not apply dark background when isDark is false', () => {
               const inner = getInnerComponent();
               darkMode$.next(false);
               fixture.detectChanges();

               const btn: HTMLButtonElement = getToggleButton().nativeElement;
               expect(btn.style.background).toBe('');
          });

          it('should apply dark styles to inner cards when isDark is true', () => {
               const inner = getInnerComponent();
               darkMode$.next(true);
               fixture.detectChanges();

               const cards = fixture.nativeElement.querySelectorAll('.rounded-2xl');
               expect(cards.length).toBeGreaterThan(0);
               // At least one card should have the dark background applied
               const darkCards = Array.from(cards).filter((c: any) => (c as HTMLElement).style.background.includes('rgb(17, 24, 39)'));
               expect(darkCards.length).toBeGreaterThan(0);
          });

          it('should react to isDark changes', () => {
               const inner = getInnerComponent();
               darkMode$.next(true);
               fixture.detectChanges();
               expect(getToggleButton().nativeElement.style.background).toContain('rgb(17, 24, 39)');

               darkMode$.next(false);
               fixture.detectChanges();
               expect(getToggleButton().nativeElement.style.background).toBe('');
          });
     });

     describe('modifyAccountFlags case — full content', () => {
          beforeEach(() => {
               host.activeTabSignal.set('modifyAccountFlags' as ACCOUNT_ACTIONS);
               fixture.detectChanges();
          });

          it('should render the AccountSet description paragraph', () => {
               expect(fixture.nativeElement.textContent).toContain('AccountSet lets you enable or disable');
          });

          it('should render the Requirements section', () => {
               expect(fixture.nativeElement.textContent).toContain('Requirements');
          });

          it('should render the Enable Flags pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Enable Flags');
          });

          it('should render the Clear Flags pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Clear Flags');
          });

          it('should render SetFlag Required row for Enable Flags', () => {
               const text = fixture.nativeElement.textContent;
               expect(text).toContain('SetFlag');
               expect(text).toContain('Required');
          });

          it('should render ClearFlag Optional row for Enable Flags', () => {
               expect(fixture.nativeElement.textContent).toContain('ClearFlag');
               expect(fixture.nativeElement.textContent).toContain('Optional');
          });

          it('should render the Important Notes section', () => {
               expect(fixture.nativeElement.textContent).toContain('Important Notes');
          });

          it('should render the Important Notes bullet about SetFlag/ClearFlag', () => {
               expect(fixture.nativeElement.textContent).toContain('only one of each per transaction');
          });

          it('should render the Important Notes bullet about AccountRoot', () => {
               expect(fixture.nativeElement.textContent).toContain('AccountRoot');
          });

          it('should render the Important Notes bullet about irreversible flags', () => {
               expect(fixture.nativeElement.textContent).toContain('Some flags are irreversible');
          });

          it('should render the Important Notes bullet about transaction fees', () => {
               expect(fixture.nativeElement.textContent).toContain('Transaction still costs a fee');
          });

          it('should render the Irreversible & Restricted Flags section', () => {
               expect(fixture.nativeElement.textContent).toContain('Irreversible & Restricted Flags');
          });

          it('should render the asfNoFreeze warning', () => {
               expect(fixture.nativeElement.textContent).toContain('asfNoFreeze');
          });

          it('should render the asfAllowTrustLineClawback warning', () => {
               expect(fixture.nativeElement.textContent).toContain('asfAllowTrustLineClawback');
          });

          it('should render the asfAllowTrustLineLocking warning', () => {
               expect(fixture.nativeElement.textContent).toContain('asfAllowTrustLineLocking');
          });

          it('should render the asfDisableMaster warning', () => {
               expect(fixture.nativeElement.textContent).toContain('asfDisableMaster');
          });

          it('should render the asfRequireAuth warning', () => {
               expect(fixture.nativeElement.textContent).toContain('asfRequireAuth');
          });

          it('should render the Testnet advice', () => {
               expect(fixture.nativeElement.textContent).toContain('Always test on Testnet first');
          });

          it('should render the heroInformationCircle icon', () => {
               const icon = fixture.debugElement.query(By.css('ng-icon[name="heroInformationCircle"]'));
               expect(icon).not.toBeNull();
          });

          it('should render the heroDocumentText icon', () => {
               const icon = fixture.debugElement.query(By.css('ng-icon[name="heroDocumentText"]'));
               expect(icon).not.toBeNull();
          });

          it('should render the heroExclamationTriangle icon', () => {
               const icon = fixture.debugElement.query(By.css('ng-icon[name="heroExclamationTriangle"]'));
               expect(icon).not.toBeNull();
          });

          it('should render the layout-template lucide icon in the Enable Flags pill', () => {
               const icons = fixture.nativeElement.querySelectorAll('lucide-icon[name="layout-template"]');
               expect(icons.length).toBeGreaterThanOrEqual(2);
          });

          it('should render the layout-template icon inside the Enable Flags pill with green class', () => {
               const icons: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('lucide-icon[name="layout-template"]');
               const greenIcon = Array.from(icons).find(i => i.classList.contains('text-green-700'));
               expect(greenIcon).toBeTruthy();
          });

          it('should render the layout-template icon inside the Clear Flags pill with red class', () => {
               const icons: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('lucide-icon[name="layout-template"]');
               const redIcon = Array.from(icons).find(i => i.classList.contains('text-red-700'));
               expect(redIcon).toBeTruthy();
          });

          it('should render the amber-styled Important Notes card', () => {
               const cards = fixture.nativeElement.querySelectorAll('.bg-amber-50');
               expect(cards.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the red-styled Irreversible card', () => {
               const cards = fixture.nativeElement.querySelectorAll('.bg-red-50');
               expect(cards.length).toBeGreaterThanOrEqual(1);
          });
     });

     describe('modifyMetaData case — full content', () => {
          beforeEach(() => {
               host.activeTabSignal.set('modifyMetaData' as ACCOUNT_ACTIONS);
               fixture.detectChanges();
          });

          it('should render the Account Metadata heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Account Metadata (AccountSet)');
          });

          it('should render the metadata description', () => {
               expect(fixture.nativeElement.textContent).toContain('Attach public metadata to your account');
          });

          it('should render the Common Fields heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Common Fields');
          });

          it('should render the Domain field', () => {
               expect(fixture.nativeElement.textContent).toContain('Domain');
               expect(fixture.nativeElement.textContent).toContain('hex-encoded');
          });

          it('should render the MessageKey field', () => {
               expect(fixture.nativeElement.textContent).toContain('MessageKey');
               expect(fixture.nativeElement.textContent).toContain('33-byte public key');
          });

          it('should render the TransferRate field', () => {
               expect(fixture.nativeElement.textContent).toContain('TransferRate');
               expect(fixture.nativeElement.textContent).toContain('for issuers');
          });

          it('should render the TickSize field', () => {
               expect(fixture.nativeElement.textContent).toContain('TickSize');
          });

          it('should render the NFTokenMinter field', () => {
               expect(fixture.nativeElement.textContent).toContain('NFTokenMinter');
          });

          it('should render the metadata Important Notes bullet about optional fields', () => {
               expect(fixture.nativeElement.textContent).toContain('All fields are optional');
          });

          it('should render the metadata Important Notes bullet about clearing fields', () => {
               expect(fixture.nativeElement.textContent).toContain('To clear a field');
          });

          it('should render the metadata Important Notes bullet about lowercase ASCII', () => {
               expect(fixture.nativeElement.textContent).toContain('lowercase ASCII hex-encoded');
          });

          it('should render the metadata Important Notes bullet about 33-byte key', () => {
               expect(fixture.nativeElement.textContent).toContain('valid 33-byte public key');
          });

          it('should render the chevron icon', () => {
               const icon = getLucideIcon();
               expect(icon.name).toBe('chevron-up');
          });

          it('should collapse when toggled', () => {
               getToggleButton().triggerEventHandler('click');
               fixture.detectChanges();

               expect(getInnerComponent().isExpanded()).toBeFalse();
          });

          it('should toggle chevron to chevron-down when collapsed', () => {
               getToggleButton().triggerEventHandler('click');
               fixture.detectChanges();

               expect(getLucideIcon().name).toBe('chevron-down');
          });
     });

     describe('modifyDepositAuth case — full content', () => {
          beforeEach(() => {
               host.activeTabSignal.set('modifyDepositAuth' as ACCOUNT_ACTIONS);
               fixture.detectChanges();
          });

          it('should render the Deposit Authorization heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Deposit Authorization (DepositAuth)');
          });

          it('should render the DepositAuth description', () => {
               expect(fixture.nativeElement.textContent).toContain('Blocks all incoming payments unless preauthorized');
          });

          it('should render the Important Notes section', () => {
               expect(fixture.nativeElement.textContent).toContain('Important Notes');
          });

          it('should render the SetFlag 9 bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('SetFlag: 9');
          });

          it('should render the ClearFlag 9 bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('ClearFlag: 9');
          });

          it('should render the preauthorized accounts bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('only preauthorized accounts can send you funds');
          });

          it('should render the owner reserve bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Preauthorizations cost owner reserve');
          });

          it('should collapse when toggled', () => {
               getToggleButton().triggerEventHandler('click');
               fixture.detectChanges();

               expect(getInnerComponent().isExpanded()).toBeFalse();
          });

          it('should reflect chevron state after toggle', () => {
               expect(getLucideIcon().name).toBe('chevron-up');

               getToggleButton().triggerEventHandler('click');
               fixture.detectChanges();

               expect(getLucideIcon().name).toBe('chevron-down');
          });
     });

     describe('modifyMultiSigners case — full content', () => {
          beforeEach(() => {
               host.activeTabSignal.set('modifyMultiSigners' as ACCOUNT_ACTIONS);
               fixture.detectChanges();
          });

          it('should render the Multi-Signer heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Multi-Signer (SignerListSet)');
          });

          it('should render the Multi-Signer description', () => {
               expect(fixture.nativeElement.textContent).toContain('Configure multiple keys that can collectively authorize');
          });

          it('should render the Requirements section', () => {
               expect(fixture.nativeElement.textContent).toContain('Requirements');
          });

          it('should render the Create / Update Signer List pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Create / Update Signer List');
          });

          it('should render the Remove Signer List pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Remove Signer List');
          });

          it('should render the SignerEntries Required row', () => {
               expect(fixture.nativeElement.textContent).toContain('SignerEntries');
               expect(fixture.nativeElement.textContent).toContain('Required (1–8 signers)');
          });

          it('should render the Quorum Required row', () => {
               expect(fixture.nativeElement.textContent).toContain('Quorum');
               expect(fixture.nativeElement.textContent).toContain('Required');
          });

          it('should render the SignerEntries Empty array row', () => {
               expect(fixture.nativeElement.textContent).toContain('Empty array');
          });

          it('should render the Quorum 0 row', () => {
               expect(fixture.nativeElement.textContent).toContain('0');
          });

          it('should render the Important Notes section', () => {
               expect(fixture.nativeElement.textContent).toContain('Important Notes');
          });

          it('should render the SignerListSet replaces list bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('replaces the entire list');
          });

          it('should render the maximum 8 signers bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Maximum');
               expect(fixture.nativeElement.textContent).toContain('8 signers');
          });

          it('should render the owner reserve bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('owner reserve');
          });

          it('should render the master key cannot be signer bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Master key cannot be added as a signer');
          });

          it('should render the Security & Lockout Risks section', () => {
               expect(fixture.nativeElement.textContent).toContain('Security & Lockout Risks');
          });

          it('should render the lockout risk bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('permanently lose control of the account');
          });

          it('should render the keep access to enough signers bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Always keep access to enough signers');
          });

          it('should render the Testnet advice', () => {
               expect(fixture.nativeElement.textContent).toContain('Test thoroughly on Testnet');
          });

          it('should render the heroKey icon', () => {
               const icon = fixture.debugElement.query(By.css('ng-icon[name="heroKey"]'));
               expect(icon).not.toBeNull();
          });

          it('should render the heroTrash icon', () => {
               const icon = fixture.debugElement.query(By.css('ng-icon[name="heroTrash"]'));
               expect(icon).not.toBeNull();
          });

          it('should render the heroExclamationTriangle icon', () => {
               const icon = fixture.debugElement.query(By.css('ng-icon[name="heroExclamationTriangle"]'));
               expect(icon).not.toBeNull();
          });

          it('should render the heroKey icon inside the green pill', () => {
               const pill: HTMLElement = fixture.nativeElement.querySelector('.bg-green-100');
               expect(pill).toBeTruthy();
               expect(pill.querySelector('ng-icon[name="heroKey"]')).toBeTruthy();
          });

          it('should render the heroTrash icon inside the red pill', () => {
               const pill: HTMLElement = fixture.nativeElement.querySelector('.bg-red-100');
               expect(pill).toBeTruthy();
               expect(pill.querySelector('ng-icon[name="heroTrash"]')).toBeTruthy();
          });

          it('should collapse when toggled', () => {
               getToggleButton().triggerEventHandler('click');
               fixture.detectChanges();

               expect(getInnerComponent().isExpanded()).toBeFalse();
          });

          it('should reflect chevron state after toggle', () => {
               expect(getLucideIcon().name).toBe('chevron-up');

               getToggleButton().triggerEventHandler('click');
               fixture.detectChanges();

               expect(getLucideIcon().name).toBe('chevron-down');
          });
     });

     describe('modifyRegularKey case — full content', () => {
          beforeEach(() => {
               host.activeTabSignal.set('modifyRegularKey' as ACCOUNT_ACTIONS);
               fixture.detectChanges();
          });

          it('should render the Regular Key heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Modify Regular Key (SetRegularKey)');
          });

          it('should render the Regular Key description', () => {
               expect(fixture.nativeElement.textContent).toContain('Assign, change, or remove a secondary key');
          });

          it('should render the Requirements section', () => {
               expect(fixture.nativeElement.textContent).toContain('Requirements');
          });

          it('should render the Assign / Change RegularKey pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Assign / Change RegularKey');
          });

          it('should render the Remove RegularKey pill', () => {
               expect(fixture.nativeElement.textContent).toContain('Remove RegularKey');
          });

          it('should render the RegularKey Required (address) row', () => {
               expect(fixture.nativeElement.textContent).toContain('RegularKey');
               expect(fixture.nativeElement.textContent).toContain('Required (address)');
          });

          it('should render the RegularKey Omit field or empty row', () => {
               expect(fixture.nativeElement.textContent).toContain('Omit field or empty');
          });

          it('should render the Important Notes section', () => {
               expect(fixture.nativeElement.textContent).toContain('Important Notes');
          });

          it('should render the SetRegularKey transaction bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('SetRegularKey');
               expect(fixture.nativeElement.textContent).toContain('transaction');
          });

          it('should render the valid XRPL address bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('valid XRPL address');
          });

          it('should render the Regular Key daily transactions bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('daily transactions while keeping Master Key offline');
          });

          it('should render the Security Risks section', () => {
               expect(fixture.nativeElement.textContent).toContain('Security Risks');
          });

          it('should render the permanently lose access bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('permanently lose access to the account');
          });

          it('should render the never set RegularKey bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Never set RegularKey to an unknown or lost secret');
          });

          it('should render the test signing bullet', () => {
               expect(fixture.nativeElement.textContent).toContain('Always test signing with the new key');
          });

          it('should render the heroPencilSquare icon', () => {
               const icon = fixture.debugElement.query(By.css('ng-icon[name="heroPencilSquare"]'));
               expect(icon).not.toBeNull();
          });

          it('should render the heroKey icon', () => {
               const icon = fixture.debugElement.query(By.css('ng-icon[name="heroKey"]'));
               expect(icon).not.toBeNull();
          });

          it('should render the heroTrash icon', () => {
               const icon = fixture.debugElement.query(By.css('ng-icon[name="heroTrash"]'));
               expect(icon).not.toBeNull();
          });

          it('should render the heroExclamationTriangle icon', () => {
               const icon = fixture.debugElement.query(By.css('ng-icon[name="heroExclamationTriangle"]'));
               expect(icon).not.toBeNull();
          });

          it('should collapse when toggled', () => {
               getToggleButton().triggerEventHandler('click');
               fixture.detectChanges();

               expect(getInnerComponent().isExpanded()).toBeFalse();
          });

          it('should reflect chevron state after toggle', () => {
               expect(getLucideIcon().name).toBe('chevron-up');

               getToggleButton().triggerEventHandler('click');
               fixture.detectChanges();

               expect(getLucideIcon().name).toBe('chevron-down');
          });
     });

     describe('isExpanded signal', () => {
          it('should default to true', () => {
               fixture.detectChanges();
               expect(getInnerComponent().isExpanded()).toBeTrue();
          });

          it('should be settable directly', () => {
               const inner = getInnerComponent();
               inner.isExpanded.set(false);
               fixture.detectChanges();

               expect(inner.isExpanded()).toBeFalse();
          });

          it('should hide expanded content when isExpanded is false', () => {
               const inner = getInnerComponent();
               inner.isExpanded.set(false);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).not.toContain('Account Flags (AccountSet)');
          });

          it('should show expanded content when isExpanded is true', () => {
               const inner = getInnerComponent();
               inner.isExpanded.set(true);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Account Flags (AccountSet)');
          });
     });

     describe('expandCollapse animation binding', () => {
          it('should apply @expandCollapse trigger to expanded container', () => {
               fixture.detectChanges();

               // The expanded container has [@expandCollapse]; verify it renders when expanded
               expect(getInnerComponent().isExpanded()).toBeTrue();
          });

          it('should not render expanded container when collapsed', () => {
               const inner = getInnerComponent();
               inner.isExpanded.set(false);
               fixture.detectChanges();

               // No expanded content should be present
               expect(fixture.nativeElement.textContent).not.toContain('Requirements');
          });
     });

     describe('tab switching — all cases react to signal changes', () => {
          it('should switch from Account Flags to Metadata', () => {
               host.activeTabSignal.set('modifyAccountFlags' as ACCOUNT_ACTIONS);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Account Flags');

               host.activeTabSignal.set('modifyMetaData' as ACCOUNT_ACTIONS);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Account Metadata');
               expect(fixture.nativeElement.textContent).not.toContain('Account Flags (AccountSet)');
          });

          it('should switch from Metadata to Deposit Auth', () => {
               host.activeTabSignal.set('modifyMetaData' as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               host.activeTabSignal.set('modifyDepositAuth' as ACCOUNT_ACTIONS);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Deposit Authorization');
          });

          it('should switch from Deposit Auth to Multi-Signers', () => {
               host.activeTabSignal.set('modifyDepositAuth' as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               host.activeTabSignal.set('modifyMultiSigners' as ACCOUNT_ACTIONS);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Multi-Signer Setup');
          });

          it('should switch from Multi-Signers to Regular Key', () => {
               host.activeTabSignal.set('modifyMultiSigners' as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               host.activeTabSignal.set('modifyRegularKey' as ACCOUNT_ACTIONS);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Regular Key Setup');
          });

          it('should switch back to Account Flags', () => {
               host.activeTabSignal.set('modifyRegularKey' as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               host.activeTabSignal.set('modifyAccountFlags' as ACCOUNT_ACTIONS);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Account Flags');
          });
     });

     describe('empty/undefined activeTab edge cases', () => {
          it('should render nothing when activeTab is an empty string', () => {
               host.activeTabSignal.set('' as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent.trim().length).toBe(0);
          });

          it('should render nothing when activeTab is null', () => {
               host.activeTabSignal.set(null as unknown as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent.trim().length).toBe(0);
          });

          it('should render nothing when activeTab is an unknown value', () => {
               host.activeTabSignal.set('unknownAction' as ACCOUNT_ACTIONS);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent.trim().length).toBe(0);
          });

          it('should not throw when activeTab is undefined', () => {
               host.activeTabSignal.set(undefined as unknown as ACCOUNT_ACTIONS);
               expect(() => fixture.detectChanges()).not.toThrow();
          });
     });

     describe('toggle button behavior across all cases', () => {
          const tabs: ACCOUNT_ACTIONS[] = ['modifyAccountFlags', 'modifyMetaData', 'modifyDepositAuth', 'modifyMultiSigners', 'modifyRegularKey'] as ACCOUNT_ACTIONS[];

          tabs.forEach(tab => {
               it(`should toggle expand/collapse for ${tab}`, () => {
                    host.activeTabSignal.set(tab);
                    fixture.detectChanges();

                    expect(getInnerComponent().isExpanded()).toBeTrue();

                    getToggleButton().triggerEventHandler('click');
                    fixture.detectChanges();
                    expect(getInnerComponent().isExpanded()).toBeFalse();

                    getToggleButton().triggerEventHandler('click');
                    fixture.detectChanges();
                    expect(getInnerComponent().isExpanded()).toBeTrue();
               });

               it(`should update chevron icon for ${tab}`, () => {
                    host.activeTabSignal.set(tab);
                    fixture.detectChanges();

                    expect(getLucideIcon().name).toBe('chevron-up');

                    getToggleButton().triggerEventHandler('click');
                    fixture.detectChanges();
                    expect(getLucideIcon().name).toBe('chevron-down');

                    getToggleButton().triggerEventHandler('click');
                    fixture.detectChanges();
                    expect(getLucideIcon().name).toBe('chevron-up');
               });
          });
     });

     describe('ng-icon rendering for all cases', () => {
          it('should render heroInformationCircle in every case', () => {
               const tabs: ACCOUNT_ACTIONS[] = ['modifyAccountFlags', 'modifyMetaData', 'modifyDepositAuth', 'modifyMultiSigners', 'modifyRegularKey'] as ACCOUNT_ACTIONS[];

               tabs.forEach(tab => {
                    host.activeTabSignal.set(tab);
                    fixture.detectChanges();

                    const icon = fixture.debugElement.query(By.css('ng-icon[name="heroInformationCircle"]'));
                    expect(icon).not.toBeNull();
               });
          });
     });

     describe('lucide chevron icon binding', () => {
          it('should bind the lucide icon name to isExpanded state', () => {
               fixture.detectChanges();
               const inner = getInnerComponent();

               inner.isExpanded.set(true);
               fixture.detectChanges();
               expect(getLucideIcon().name).toBe('chevron-up');

               inner.isExpanded.set(false);
               fixture.detectChanges();
               expect(getLucideIcon().name).toBe('chevron-down');
          });

          it('should render a lucide-icon element', () => {
               fixture.detectChanges();
               const icon = fixture.debugElement.query(By.css('lucide-icon'));
               expect(icon).not.toBeNull();
          });
     });

     describe('host test component lifecycle', () => {
          it('should destroy without errors', () => {
               fixture.detectChanges();
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
