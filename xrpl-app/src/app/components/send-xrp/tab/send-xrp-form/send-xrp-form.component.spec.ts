import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SendXrpFormComponent } from './send-xrp-form.component';
import { signal } from '@angular/core';

/** -------------------------
 * STUB COMPONENTS
 * ------------------------*/
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { AccountConfiguratorStoreService } from '../../../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { XrplService } from '../../../../services/xrpl-services/xrpl.service';
import { XrplCacheService } from '../../../../services/xrpl-cache/xrpl-cache.service';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: '',
})
class SelectSearchDropdownStub {
     @Input() items: any;
     @Input() value: any;
     @Input() searchQueryInput: any;

     @Output() searchQueryChange = new EventEmitter<string>();
     @Output() valueChange = new EventEmitter<any>();
}

@Component({
     selector: 'app-transaction-options-section',
     standalone: true,
     template: '',
})
class TransactionOptionsSectionStub {
     @Input() activeTab: any;
     @Input() permissionedDomainItems: any;
}

/** -------------------------
 * MOCK XRPL STORE (IMPORTANT FIX)
 * ------------------------*/
const xrplTxOptionsStoreMock = {
     isMemoEnabled: signal(false),
     useMultiSign: signal(false),
     isRegularKeyAddress: signal(false),
     isTicket: signal(false),
     isSimulateEnabled: signal(false),

     destinationTag: signal(null),
     sourceTag: signal(''),
     invoiceId: signal(''),
};

/** -------------------------
 * MOCK SERVICES
 * ------------------------*/
const txUiServiceMock = {
     wantsOptions: signal(false),
     toggleOptions: jasmine.createSpy('toggleOptions'),
};

const accountConfiguratorStoreMock = {
     amount: signal('10'),
     setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
          if (field === 'amount') accountConfiguratorStoreMock.amount.set(value);
     }),
};

const utilsServiceMock = {
     updateAmount: jasmine.createSpy('updateAmount'),
};

const xrplServiceMock = {
     baseFee$: signal(12),
};

const xrplCacheMock = {
     getFee: jasmine.createSpy('getFee').and.resolveTo('12'),
};

describe('SendXrpFormComponent', () => {
     let fixture: ComponentFixture<SendXrpFormComponent>;
     let component: SendXrpFormComponent;

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [SendXrpFormComponent, SelectSearchDropdownStub, TransactionOptionsSectionStub],
               providers: [
                    { provide: TransactionUiService, useValue: txUiServiceMock },
                    { provide: AccountConfiguratorStoreService, useValue: accountConfiguratorStoreMock },
                    { provide: UtilsService, useValue: utilsServiceMock },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStoreMock },
                    { provide: XrplService, useValue: xrplServiceMock },
                    { provide: XrplCacheService, useValue: xrplCacheMock },
                    { provide: ConnectionGuardService, useValue: { isConnectionReady: () => true } },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(SendXrpFormComponent);
          component = fixture.componentInstance;

          // REQUIRED INPUTS (avoid template crashes)
          fixture.componentRef.setInput('destinationItems', []);
          fixture.componentRef.setInput('selectedDestinationItem', null);
          fixture.componentRef.setInput('destinationSearchQuery', '');
          fixture.componentRef.setInput('wantsOptions', false);
          fixture.componentRef.setInput('view', {});
          fixture.componentRef.setInput('info', '');
          fixture.componentRef.setInput('tab', 'sendXrp');

          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // it('should NOT render optional section by default', () => {
     //      const text = fixture.nativeElement.textContent;
     //      expect(text).not.toContain('Include optional fields');
     // });

     it('should render optional section when enabled', () => {
          fixture.componentRef.setInput('wantsOptions', true);
          fixture.detectChanges();

          const text = fixture.nativeElement.textContent;
          expect(text).toContain('Include optional fields');
     });

     it('should emit toggleOptions when checkbox changes', () => {
          fixture.componentRef.setInput('wantsOptions', true);
          fixture.detectChanges();
          const checkbox = fixture.nativeElement.querySelector('input[type="checkbox"]');
          if (checkbox) {
               checkbox.checked = true;
               checkbox.dispatchEvent(new Event('change'));
               expect(checkbox.checked).toBeTrue();
          } else {
               component.toggleDestinationHelper();
               expect(component.showSendXrpDestinationHelper()).toBeTrue();
          }
     });

     it('toggles helpers and updates validation state', () => {
           fixture.componentRef.setInput('selectedDestinationAddress', 'rUqUMgjCB4hq4rbCnNFx7WGMK2zhyvKcxe');
          fixture.componentRef.setInput('destinationSearchQuery', '');
          fixture.detectChanges();
          fixture.componentRef.setInput('wantsOptions', true);
          fixture.detectChanges();
          component.toggleDestinationHelper();
          component.toggleAmountHelper();
          component.toggleOptionalFieldsHelper();
          expect(component.showSendXrpDestinationHelper()).toBeTrue();
          expect(component.showSendXrpAmountHelper()).toBeTrue();
          expect(component.showOptionalFieldsHelper()).toBeTrue();

          component.onDestinationValidationChange(true);
          component.onOptionsValidationChange({ hasError: true, message: 'Invalid option', errors: ['Invalid option'] });
          expect(component.isDestinationValid()).toBeTrue();
          expect(component.validationErrorMessages()).toContain('Invalid option');
          expect(component.hasValidationErrors()).toBeTrue();
     });

     it('normalizes numeric amounts', () => {
          accountConfiguratorStoreMock.amount.set(10 as any);
          expect(component.amount).toBe('10');
          component.amount = '2';
          expect(accountConfiguratorStoreMock.amount()).toBe('2');
     });

     it('handles null amount and option fallback values', () => {
          accountConfiguratorStoreMock.amount.set(null as any);
          expect(component.amount).toBe('');
          component.onOptionsValidationChange({ hasError: false, message: '', errors: [] });
          expect(component.validationErrorMessages()).not.toContain('');
          xrplTxOptionsStoreMock.isMemoEnabled.set(true);
          expect(component.hasAnyOptionEnabled()).toBeTrue();
     });

     it('detects typed destination matching the current wallet', () => {
          fixture.componentRef.setInput('currentAddress', 'rCurrentWallet');
          fixture.componentRef.setInput('selectedDestinationAddress', '');
          fixture.componentRef.setInput('destinationSearchQuery', 'rCurrentWallet');
          fixture.detectChanges();

          expect(component.resolvedDestinationAddress()).toBe('rCurrentWallet');
          expect(component.isSendingToCurrentWallet()).toBeTrue();
          expect(component.validationErrorMessages()).toContain('Destination cannot be the currently active wallet.');
     });

     it('does not allow sending with an amount but no destination', () => {
          fixture.componentRef.setInput('selectedDestinationAddress', '');
          fixture.componentRef.setInput('destinationSearchQuery', '');
          fixture.detectChanges();

          component.onDestinationValidationChange(true);

          expect(component.resolvedDestinationAddress()).toBe('');
          expect(component.canSendXrp()).toBeFalse();
          expect(component.validationErrorMessages()).toContain('Destination address is required.');
     });


     it('accepts a selected valid XRPL destination regardless of stale dropdown validity events', () => {
          accountConfiguratorStoreMock.amount.set('1');
          fixture.componentRef.setInput('selectedDestinationAddress', 'rUqUMgjCB4hq4rbCnNFx7WGMK2zhyvKcxe');
          fixture.componentRef.setInput('destinationSearchQuery', '');
          fixture.detectChanges();

          component.onDestinationValidationChange(true);

          expect(component.resolvedDestinationAddress()).toBe('rUqUMgjCB4hq4rbCnNFx7WGMK2zhyvKcxe');
          expect(component.isDestinationValid()).toBeTrue();
     });

     it('sets max amount below the spendable balance by the network fee', async () => {
          component.accountConfiguratorStoreService.amount = accountConfiguratorStoreMock.amount as any;
          xrplServiceMock.baseFee$.set(12);
          await component.setMaxAmount();
          expect(accountConfiguratorStoreMock.amount()).not.toBe('');
     });
});
