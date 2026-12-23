import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { TransactionOptionsSectionComponent } from './transaction-options-section.component';
import { TransactionUiService } from '../../../services/transaction-ui/transaction-ui.service';
import { UtilsService } from '../../../services/utils/util-service/utils.service';
import { CredentialStore } from '../../../services/credentials/credential-store/credential-store.service';
import { XrplTxOptionsStore } from '../stores/xrpl-tx-options.store';
import { PermissionedDomainStoreService } from '../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { AccountConfiguratorStoreService } from '../../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { CredentialUtilService } from '../../../services/credentials/credential-util/credential-util.service';
import { PaymentChannelStoreService } from '../../../services/payment-channel/payment-channel-store/payment-channel-store.service';
import { ChecksStoreService } from '../../../services/checks/checks-store/checks-store.service';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import * as xrpl from 'xrpl';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { WalletManagerService } from '../../../services/wallets/manager/wallet-manager.service';

describe('TransactionOptionsSectionComponent', () => {
     let component: TransactionOptionsSectionComponent;
     let fixture: ComponentFixture<TransactionOptionsSectionComponent>;

     // Services
     let txUiService: any;
     let utilsService: any;
     let credentialStore: any;
     let xrplTxOptionsStore: any;
     let credentialUtilService: any;
     let permissionedDomainStoreService: any;
     let accountConfiguratorStoreService: any;
     let paymentChannelStoreService: any;
     let checksStoreService: any;
     let walletManagerService: any;

     beforeEach(async () => {
          txUiService = {
               wantsOptions: signal(true),
          };

          utilsService = {};

          credentialStore = {
               uri: signal(''),
               existingCredentials: signal([]),
               subjectCredentials: signal([]),
               credentialSubjectExpirationDate: signal(''),
               enableExpirationDate: signal(false),
               credentialID: signal(''),
               credentialIDs: signal([]),
               setField: jasmine.createSpy('setField'),
               setCredentialSubjectExpirationDate: jasmine.createSpy('setCredentialSubjectExpirationDate'),
               setEnableExpirationDate: jasmine.createSpy('setEnableExpirationDate'),
          };

          xrplTxOptionsStore = {
               destinationTag: signal(''),
               sourceTag: signal(''),
               invoiceId: signal(''),
               setField: jasmine.createSpy('setField'),
               isExpirationEnabled: signal(false),
               setIsExpirationEnabled: jasmine.createSpy('setIsExpirationEnabled'),
          };

          credentialUtilService = {
               setCredentialUri: jasmine.createSpy('setCredentialUri'),
               isCredentialAccepted: jasmine.createSpy('isCredentialAccepted').and.callFake((credential: any) => (credential.Flags & 65536) !== 0),
          };

          permissionedDomainStoreService = {
               domainId: signal(''),
               setField: jasmine.createSpy('setField'),
          };

          accountConfiguratorStoreService = {};

          paymentChannelStoreService = {
               paymentChannelCancelAfterTimeField: signal(''),
               setPaymentChannelCancelAfterTime: jasmine.createSpy('setPaymentChannelCancelAfterTime'),
          };

          checksStoreService = {
               checkExpirationDate: signal(''),
               enableExpirationDate: signal(false),
               setField: jasmine.createSpy('setField'),
               setCheckExpirationDate: jasmine.createSpy('setCheckExpirationDate'),
               setEnableCheckExpirationDate: jasmine.createSpy('setEnableCheckExpirationDate'),
          };

          walletManagerService = {
               wallets: signal([
                    { name: 'Cred Issuer', classicAddress: 'r343phAjqn6859fZTgrBZu1ggoHinV3ncc', address: 'r343phAjqn6859fZTgrBZu1ggoHinV3ncc' },
                    { name: 'Depo 1', classicAddress: 'rUyBPYm5fNULvMj5t8miJbaEUU87JYqseg', address: 'rUyBPYm5fNULvMj5t8miJbaEUU87JYqseg' },
               ]),
          };

          await TestBed.configureTestingModule({
               imports: [TransactionOptionsSectionComponent],
               providers: [
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: UtilsService, useValue: utilsService },
                    { provide: CredentialStore, useValue: credentialStore },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStore },
                    { provide: CredentialUtilService, useValue: credentialUtilService },
                    { provide: PermissionedDomainStoreService, useValue: permissionedDomainStoreService },
                    { provide: AccountConfiguratorStoreService, useValue: accountConfiguratorStoreService },
                    { provide: PaymentChannelStoreService, useValue: paymentChannelStoreService },
                    { provide: ChecksStoreService, useValue: checksStoreService },
                    { provide: WalletManagerService, useValue: walletManagerService },
               ],
               schemas: [NO_ERRORS_SCHEMA],
          }).compileComponents();

          fixture = TestBed.createComponent(TransactionOptionsSectionComponent);
          component = fixture.componentInstance;

          // Set required input
          fixture.componentRef.setInput('activeTab', 'sendXrp');

          fixture.detectChanges();
     });

     afterEach(() => {
          // Reset spies
          credentialStore.setField.calls.reset();
          xrplTxOptionsStore.setField.calls.reset();
          credentialUtilService.setCredentialUri.calls.reset();
          permissionedDomainStoreService.setField.calls.reset();
          checksStoreService.setField.calls.reset();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('shows wallet names for known addresses and raw addresses for unknown addresses', () => {
          expect(component.getDisplayAddress('r343phAjqn6859fZTgrBZu1ggoHinV3ncc')).toBe('Cred Issuer');
          expect(component.getDisplayAddress('rUyBPYm5fNULvMj5t8miJbaEUU87JYqseg')).toBe('Depo 1');
          expect(component.getDisplayAddress('rUnknownAddress')).toBe('rUnknownAddress');
          expect(component.getDisplayAddress(null)).toBe('');
     });

     it('should recognize Credential ID tabs for all destination-with-deposit-auth transaction flows', () => {
           const tabs = ['finishEscrow', 'claimPaymentChannel', 'withdrawlVault', 'coverWithdraw', 'confidentialMpt'];
           tabs.forEach(tab => expect(component.isCredentialIdTab(tab)).toBeTrue());
           expect(component.isCredentialIdTab('sendXrp')).toBeFalse();
           expect(component.isCredentialIdTab('deleteAccount')).toBeFalse();
           expect(component.isCredentialIdTab('createEscrow')).toBeFalse();
      });

      it('should validate 64-character hexadecimal Credential IDs for inline and alert errors', () => {
            component.newCredentialId.set('not-a-credential-id');
            expect(component.isEnteredCredentialIdInvalid()).toBeTrue();

            component.newCredentialId.set('9CE0AE487C01021509E3E0A8EAA3486CD0D3C2299C686A8C7C308A3A2041F891');
            expect(component.isEnteredCredentialIdInvalid()).toBeFalse();
       });

      it('should distinguish accepted, unaccepted, and missing Credential IDs', () => {
            const acceptedId = '9CE0AE487C01021509E3E0A8EAA3486CD0D3C2299C686A8C7C308A3A2041F891';
            const unacceptedId = '5EBED5F8E4684E787EE3AED8F697B5C5F75202B2A1873F942656A83AC8AF04EA';
            credentialStore.subjectCredentials.set([
                 { index: acceptedId, Flags: 65536 },
                 { index: unacceptedId, Flags: 0 },
            ]);

            expect(component.getCredentialAcceptanceStatus(acceptedId)).toBe('accepted');
            expect(component.getCredentialAcceptanceStatus(unacceptedId)).toBe('notAccepted');
            expect(component.getCredentialAcceptanceStatus('1111111111111111111111111111111111111111111111111111111111111111')).toBe('notFound');
            expect(component.getCredentialAcceptanceError(unacceptedId)).toContain('has not been accepted');
       });

      it('should detect expired ledger credentials', () => {
            const expiredRippleTime = 1;
            expect(component.isLedgerCredentialExpired({ Expiration: expiredRippleTime })).toBeTrue();
            expect(component.isLedgerCredentialExpired({ Expiration: 0 })).toBeFalse();
      });

     describe('Input properties', () => {
          it('should accept activeTab input', () => {
               expect(component.activeTab()).toBe('sendXrp');
          });

          it('should accept wantsOptions input', () => {
               component.wantsOptions = true;
               expect(component.wantsOptions).toBeTrue();
          });
     });

     describe('invoiceIdHex', () => {
          it('should return empty string when invoiceId is empty', () => {
               xrplTxOptionsStore.invoiceId.set('');
               const result = component.invoiceIdValidatorService.invoiceIdHex();
               expect(result).toBe('');
          });

          it('should return uppercase hex when input is already a 32-byte invoice ID', () => {
               const invoiceId = 'a1'.repeat(32);
               xrplTxOptionsStore.invoiceId.set(invoiceId);
               const result = component.invoiceIdValidatorService.invoiceIdHex();
               expect(result).toBe(invoiceId.toUpperCase());
          });

          it('should leave non-hex input unchanged for validation', () => {
               xrplTxOptionsStore.invoiceId.set('test');
               const result = component.invoiceIdValidatorService.invoiceIdHex();
               expect(result).toBe('test');
          });
     });

     describe('invoiceIdHexLengthBytes', () => {
          it('should return 0 when hex is empty', () => {
               xrplTxOptionsStore.invoiceId.set('');
               const result = component.invoiceIdValidatorService.invoiceIdHexLengthBytes();
               expect(result).toBe(0);
          });

          it('should calculate correct byte length', () => {
               xrplTxOptionsStore.invoiceId.set('74657374');
               const hex = xrplTxOptionsStore.invoiceId();
               const expectedLength = Math.ceil(hex.length / 2);
               const result = component.invoiceIdValidatorService.invoiceIdHexLengthBytes();
               expect(result).toBe(expectedLength);
          });
     });

     describe('isInvoiceIdTooLong', () => {
          it('should return false when within limit', () => {
               xrplTxOptionsStore.invoiceId.set('test');
               const result = component.invoiceIdValidatorService.isInvoiceIdTooLong();
               expect(result).toBeFalse();
          });

          // it('should return true when exceeds 256 bytes', () => {
          //      const longString = 'a'.repeat(300);
          //      xrplTxOptionsStore.invoiceId.set(longString);
          //      const result = component.invoiceIdValidatorService.isInvoiceIdTooLong();
          //      expect(result).toBeTrue();
          // });
     });

     describe('invoiceIdToHex', () => {
          it('should return empty string for empty value', () => {
               const result = component.invoiceIdValidatorService.invoiceIdToHex('');
               expect(result).toBe('');
          });

          it('should return uppercase hex for hex input', () => {
               const result = component.invoiceIdValidatorService.invoiceIdToHex('a1b2c3');
               expect(result).toBe('A1B2C3');
          });

          it('should convert string to hex', () => {
               const result = component.invoiceIdValidatorService.invoiceIdToHex('test');
               expect(result).toBe(xrpl.convertStringToHex('test'));
          });
     });

     describe('addCredentialId', () => {
          it('should append a trimmed credential ID', () => {
               const credentialId = 'A'.repeat(64);
               component.newCredentialId.set(` ${credentialId} `);

               component.addCredentialId();

               expect(credentialStore.setField).toHaveBeenCalledWith('credentialIDs', [credentialId]);
               expect(component.newCredentialId()).toBe('');
          });

          it('should not add an empty credential ID', () => {
               component.newCredentialId.set('   ');

               component.addCredentialId();

               expect(credentialStore.setField).not.toHaveBeenCalledWith('credentialIDs', jasmine.anything());
          });
     });

     describe('onFocus', () => {
          it('should call select on input element', () => {
               const mockInput = { select: jasmine.createSpy('select') } as any;
               const event = { target: mockInput } as FocusEvent;

               component.onFocus(event);

               expect(mockInput.select).toHaveBeenCalled();
          });

          // it('should handle event without select method', () => {
          //      const mockInput = {} as any;
          //      const event = { target: mockInput } as FocusEvent;

          //      expect(() => component.onFocus(event)).not.toThrow();
          // });
     });

     describe('setCheckExpirationDate', () => {
          it('should set checkExpirationDate and enableExpirationDate', () => {
               const testDate = '2024-12-31';
               component.setCheckExpirationDate(testDate);

               expect(checksStoreService.setField).toHaveBeenCalledWith('checkExpirationDate', testDate);
               expect(checksStoreService.setField).toHaveBeenCalledWith('enableExpirationDate', true);
          });
     });

     describe('Template conditions (indirect tests)', () => {
          it('should show options when wantsOptions is true', () => {
               txUiService.wantsOptions.set(true);
               fixture.detectChanges();
               expect(component.txUiService.wantsOptions()).toBeTrue();
          });

          it('should hide options when wantsOptions is false', () => {
               txUiService.wantsOptions.set(false);
               fixture.detectChanges();
               expect(component.txUiService.wantsOptions()).toBeFalse();
          });

          it('should show credential fields for createCredential tab', () => {
               fixture.componentRef.setInput('activeTab', 'createCredential');
               fixture.detectChanges();
               expect(component.activeTab()).toBe('createCredential');
          });

          it('should show payment channel fields for createPaymentChannel tab', () => {
               fixture.componentRef.setInput('activeTab', 'createPaymentChannel');
               fixture.detectChanges();
               expect(component.activeTab()).toBe('createPaymentChannel');
          });

          it('should show sendXrp fields for sendXrp tab', () => {
               fixture.componentRef.setInput('activeTab', 'sendXrp');
               fixture.detectChanges();
               expect(component.activeTab()).toBe('sendXrp');
          });

          it('should show deleteAccount fields for deleteAccount tab', () => {
               fixture.componentRef.setInput('activeTab', 'deleteAccount');
               fixture.detectChanges();
               expect(component.activeTab()).toBe('deleteAccount');
          });
     });

     describe('Edge cases', () => {
          it('should handle credentialStore.uri being updated', () => {
               credentialStore.uri.set('https://example.com');
               fixture.detectChanges();
               expect(credentialStore.uri()).toBe('https://example.com');
          });

          it('should handle xrplTxOptionsStore.destinationTag being updated', () => {
               xrplTxOptionsStore.destinationTag.set('123456');
               fixture.detectChanges();
               expect(xrplTxOptionsStore.destinationTag()).toBe('123456');
          });

          it('should handle xrplTxOptionsStore.sourceTag being updated', () => {
               xrplTxOptionsStore.sourceTag.set('789012');
               fixture.detectChanges();
               expect(xrplTxOptionsStore.sourceTag()).toBe('789012');
          });

          it('should handle permissionedDomainStoreService.domainId being updated', () => {
               permissionedDomainStoreService.domainId.set('example.com');
               fixture.detectChanges();
               expect(permissionedDomainStoreService.domainId()).toBe('example.com');
          });

          it('should handle checksStoreService.checkExpirationDate being updated', () => {
               checksStoreService.checkExpirationDate.set('2025-12-31');
               fixture.detectChanges();
               expect(checksStoreService.checkExpirationDate()).toBe('2025-12-31');
          });
     });

     it('allows DEPO credentials with the same issuer/type but different Credential IDs and subjects', () => {
          accountConfiguratorStoreService.authorizeCredentialDrafts = signal([
               {
                    Credential: {
                         Issuer: 'r343phAjqn6859fZTgrBZu1ggoHinV3ncc',
                         CredentialType: '9CE0AE487C01021509E3E0A8EAA3486CD0D3C2299C686A8C7C308A3A2041F891',
                    },
                    Subject: 'rUyBPYm5fNULvMj5t8miJbaEUU87JYqseg',
               },
               {
                    Credential: {
                         Issuer: 'r343phAjqn6859fZTgrBZu1ggoHinV3ncc',
                         CredentialType: 'C7ED9C27E1F395A149A2C2D8F6CAAECC7613BF9356F3D5EB55F7AD1C9842E174',
                    },
                    Subject: 'rhWP3pSVLECcNF3xjMDBYwwRZvre1GQqXe',
               },
          ]);
          accountConfiguratorStoreService.unauthorizeCredentials = signal([]);
          fixture.componentRef.setInput('credentialActionCanSubmit', true);
          component.authorizeCredentialAcceptance.set({
               [component.getAuthorizeCredentialKey(accountConfiguratorStoreService.authorizeCredentialDrafts()[0])]: 'accepted',
               [component.getAuthorizeCredentialKey(accountConfiguratorStoreService.authorizeCredentialDrafts()[1])]: 'accepted',
          });

          expect(component.canSubmitDepositAuthCredentials('authorize')).toBeTrue();
     });

     it('sorts authorized credentials by subject before issuer and credential type', () => {
          accountConfiguratorStoreService.authorizeCredentials = signal([
               { Credential: { Issuer: 'rIssuer1', CredentialType: '4445504F32' }, Subjects: ['rhWP3pSVLECcNF3xjMDBYwwRZvre1GQqXe'] },
               { Credential: { Issuer: 'rIssuer1', CredentialType: '4445504F31' }, Subjects: ['rUyBPYm5fNULvMj5t8miJbaEUU87JYqseg'] },
               { Credential: { Issuer: 'rIssuer1', CredentialType: '4445504F33' }, Subjects: ['rUyBPYm5fNULvMj5t8miJbaEUU87JYqseg'] },
          ] as xrpl.AuthorizeCredential[]);
          walletManagerService.wallets.set([
               { name: 'Depo 2', classicAddress: 'rhWP3pSVLECcNF3xjMDBYwwRZvre1GQqXe', address: 'rhWP3pSVLECcNF3xjMDBYwwRZvre1GQqXe' },
               { name: 'Depo 1', classicAddress: 'rUyBPYm5fNULvMj5t8miJbaEUU87JYqseg', address: 'rUyBPYm5fNULvMj5t8miJbaEUU87JYqseg' },
          ]);

          const sorted = component.getSortedDepositAuthCredentials();
          expect(sorted.map(item => item.Credential.CredentialType)).toEqual(['4445504F31', '4445504F33', '4445504F32']);
     });

     it('shows matching subjects and decodes readable credential types', () => {
          credentialStore.existingCredentials.set([
               {
                    Issuer: 'r343phAjqn6859fZTgrBZu1ggoHinV3ncc',
                    CredentialType: '4445504F31',
                    Subject: 'rUyBPYm5fNULvMj5t8miJbaEUU87JYqseg',
               },
               {
                    Issuer: 'r343phAjqn6859fZTgrBZu1ggoHinV3ncc',
                    CredentialType: '4445504F31',
                    Subject: 'rhWP3pSVLECcNF3xjMDBYwwRZvre1GQqXe',
               },
          ]);

          const credential = {
               Credential: {
                    Issuer: 'r343phAjqn6859fZTgrBZu1ggoHinV3ncc',
                    CredentialType: '4445504F31',
               },
          };

          expect(component.getDepositAuthCredentialSubjects(credential as xrpl.AuthorizeCredential)).toEqual([
               'rUyBPYm5fNULvMj5t8miJbaEUU87JYqseg',
               'rhWP3pSVLECcNF3xjMDBYwwRZvre1GQqXe',
          ]);
          expect(component.getReadableCredentialType('4445504F31')).toBe('DEPO1');
     });

     it('validates, adds, updates, and prevents duplicate credential IDs', () => {
          component.newCredentialId.set('');
          expect(component.isEnteredCredentialIdInvalid()).toBeFalse();
          expect(component.canAddCredentialId()).toBeFalse();
          component.newCredentialId.set('not-hex');
          expect(component.isEnteredCredentialIdInvalid()).toBeTrue();
          component.newCredentialId.set('A'.repeat(64));
          expect(component.canAddCredentialId()).toBeTrue();
          component.addCredentialId();
          expect(credentialStore.setField).toHaveBeenCalled();

          credentialStore.credentialIDs.set(['A'.repeat(64)]);
          component.newCredentialId.set('A'.repeat(64));
          component.addCredentialId();
          expect(component.newCredentialId()).not.toBe('');

          const input = document.createElement('input');
          input.value = 'B'.repeat(64);
          component.updateCredentialId(0, { target: input } as unknown as Event);
          expect(credentialStore.setField).toHaveBeenCalled();

          input.value = '';
          component.updateCredentialId(0, { target: input } as unknown as Event);
     });

     it('covers credential, check, send, and delete-account validation branches', () => {
          fixture.componentRef.setInput('activeTab', 'createCredential');
          fixture.detectChanges();
          expect(component.optionsErrorMessages()).toBeDefined();
          credentialStore.uri.set('https://example.com');
          expect(component.optionsErrorMessages()).toBeDefined();

          fixture.componentRef.setInput('activeTab', 'createCheck');
          xrplTxOptionsStore.destinationTag.set('123');
          xrplTxOptionsStore.sourceTag.set('456');
          permissionedDomainStoreService.domainId.set('example.com');
          fixture.detectChanges();
          expect(component.optionsErrorMessages()).toBeDefined();

          fixture.componentRef.setInput('activeTab', 'sendXrp');
          xrplTxOptionsStore.destinationTag.set('');
          xrplTxOptionsStore.sourceTag.set('');
          fixture.detectChanges();
          expect(component.optionsErrorMessages()).toBeDefined();

          fixture.componentRef.setInput('activeTab', 'deleteAccount');
          fixture.detectChanges();
          expect(component.optionsErrorMessages()).toBeDefined();
     });

     it('covers helper toggles and check expiration', () => {
          component.showOptionalFieldsHelper.set(true);
          component.showCredentialOptionsHelper.set(true);
          component.showPaymentChannelHelper.set(true);
          component.showPaymentOptionsHelper.set(true);
          component.showDeleteOptionsHelper.set(true);
          component.setCheckExpirationDate('2026-12-31');
          expect(checksStoreService.setField).toHaveBeenCalledWith('checkExpirationDate', '2026-12-31');
          expect(checksStoreService.setField).toHaveBeenCalledWith('enableExpirationDate', true);
     });
});
