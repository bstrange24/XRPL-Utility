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

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [TestHostComponent],
               providers: [
                    provideRouter([]),
                    provideNoopAnimations(), // ✅ Fix animation errors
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
});
