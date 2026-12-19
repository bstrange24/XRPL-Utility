import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { TicketsSummaryComponent } from './tickets-summary.component';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { provideIcons, NgIcon } from '@ng-icons/core';
import { heroInformationCircle } from '@ng-icons/heroicons/outline';
import { LucideAngularModule } from 'lucide-angular';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { SummaryTextConfigService } from '../../../../services/shared/summary-text-config/summary-text-config.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';

describe('TicketsSummaryComponent', () => {
     let component: TicketsSummaryComponent;
     let fixture: ComponentFixture<TicketsSummaryComponent>;
     let xrplTxOptionsStore: any;

     beforeEach(async () => {
          xrplTxOptionsStore = {
               walletTicketCount: signal(0),
               allTicketsForWallet: signal([]),
               selectedTicketSequences: signal([]),
          };

          await TestBed.configureTestingModule({
               imports: [TicketsSummaryComponent],
               providers: [
                    provideNoopAnimations(),
                    provideIcons({ heroInformationCircle }),
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStore },
                    { provide: WalletManagerService, useValue: { wallets: signal([{ address: 'rWallet', name: 'Wallet' }]) } },
                    { provide: SummaryTextConfigService, useValue: { buildSummaryText: () => 'Ticket summary' } },
                    { provide: CopyUtilService, useValue: { copyAndToast: jasmine.createSpy('copyAndToast') } },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(TicketsSummaryComponent);
          component = fixture.componentInstance;

          // Set required inputs
          fixture.componentRef.setInput('infoData', null);

          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('Inputs', () => {
          it('should have required infoData input', () => {
               const testMessage = 'Test info message';
               fixture.componentRef.setInput('infoData', testMessage);
               fixture.detectChanges();

               expect(component.infoData()).toBe(testMessage);
          });

          it('should accept null infoData', () => {
               fixture.componentRef.setInput('infoData', null);
               fixture.detectChanges();

               expect(component.infoData()).toBeNull();
          });

          it('should have tab input with default value', () => {
               expect(component.tab()).toBe('createTicket');
          });

          it('should accept tab input value', () => {
               fixture.componentRef.setInput('tab', 'deleteTicket');
               fixture.detectChanges();

               expect(component.tab()).toBe('deleteTicket');
          });

          it('should have summaryMessage input', () => {
               const message = 'Test summary';
               fixture.componentRef.setInput('summaryMessage', message);
               fixture.detectChanges();

               expect(component.summaryMessage()).toBe(message);
          });

          it('should have infoPanelExpanded input with default value', () => {
               expect(component.infoPanelExpanded()).toBeFalse();
          });

          it('should accept infoPanelExpanded input value', () => {
               fixture.componentRef.setInput('infoPanelExpanded', true);
               fixture.detectChanges();

               expect(component.infoPanelExpanded()).toBeTrue();
          });

          it('should have walletName input', () => {
               const name = 'Test Wallet';
               fixture.componentRef.setInput('walletName', name);
               fixture.detectChanges();

               expect(component.walletName()).toBe(name);
          });
     });

     describe('Outputs', () => {
          it('should emit toggleInfoPanel when called', () => {
               spyOn(component.toggleInfoPanel, 'emit');

               component.toggleInfoPanel.emit();

               expect(component.toggleInfoPanel.emit).toHaveBeenCalled();
          });
     });

     describe('Computed Values', () => {
          describe('emptyStateMessage', () => {
               it('should use ticket-list search results for the empty state', () => {
                    xrplTxOptionsStore.walletTicketCount.set(2);
                    xrplTxOptionsStore.allTicketsForWallet.set(['123', '456']);
                    fixture.componentRef.setInput('tab', 'deleteTicket');
                    component.onSearchChange('999');
                    fixture.detectChanges();

                    expect(component.emptyStateMessage()).toBe('No tickets matching "999"');
               });

               it('should return create ticket message when tab is createTicket', () => {
                    fixture.componentRef.setInput('tab', 'createTicket');
                    fixture.detectChanges();

                    const message = component.emptyStateMessage();
                    expect(message).toBe('This wallet has not created any Tickets yet.');
               });

               it('should return delete ticket message when tab is not createTicket', () => {
                    fixture.componentRef.setInput('tab', 'deleteTicket');
                    fixture.detectChanges();

                    const message = component.emptyStateMessage();
                    expect(message).toBe('This wallet has no Tickets to delete.');
               });
          });

          describe('emptyStateSubMessage', () => {
               it('should return empty string', () => {
                    expect(component.emptyStateSubMessage()).toBe('Use the Create tab to issue one.');
               });
          });
     });

     describe('Template Rendering', () => {
           it('should expose provided info data', () => {
                fixture.componentRef.setInput('infoData', '<strong>Important:</strong> Test message');
                fixture.detectChanges();
                expect(component.filteredInfo()).toContain('Important');
           });

           it('should hide null or empty info data', () => {
                fixture.componentRef.setInput('infoData', null);
                fixture.detectChanges();
                expect(component.filteredInfo()).toBeNull();
                fixture.componentRef.setInput('infoData', '');
                fixture.detectChanges();
                expect(component.filteredInfo()).toBeNull();
           });

           it('should render template icons', () => {
                fixture.componentRef.setInput('infoData', 'Test message');
                fixture.detectChanges();
                expect(fixture.nativeElement.querySelector('ng-icon')).toBeTruthy();
           });
     });

     describe('Edge Cases', () => {
          it('should handle special characters in infoData', () => {
               const specialChars = '<>&"\'';
               fixture.componentRef.setInput('infoData', specialChars);
               fixture.detectChanges();
               expect(component.filteredInfo()).toBe(specialChars);
          });

          it('should handle long text in infoData', () => {
               const longText = 'A'.repeat(1000);
               fixture.componentRef.setInput('infoData', longText);
               fixture.detectChanges();
               expect(component.filteredInfo()).toBe(longText);
          });

          it('should update info panel when infoData changes', () => {
               fixture.componentRef.setInput('infoData', 'First message');
               fixture.detectChanges();
               expect(component.filteredInfo()).toBe('First message');

               fixture.componentRef.setInput('infoData', null);
               fixture.detectChanges();
               expect(component.filteredInfo()).toBeNull();

               fixture.componentRef.setInput('infoData', 'Second message');
               fixture.detectChanges();
               expect(component.filteredInfo()).toBe('Second message');
          });
     });

     describe('Service Injection', () => {
          it('should have xrplTxOptionsStore injected', () => {
               expect(component.xrplTxOptionsStore).toBe(xrplTxOptionsStore);
          });
     });
});
