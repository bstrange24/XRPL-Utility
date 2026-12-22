import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { Gem, LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import * as xrpl from 'xrpl';

import { MptUpdateComponent } from './mpt-update.component';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptTransactionViewModelService } from '../../../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { MptValidatorService } from '../../../../services/shared/validators/mpt/mpt-validator/mpt-validator.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { MptConfidentialKeyStoreService } from '../../../../services/mpt/mpt-confidential-key-store/mpt-confidential-key-store.service';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { DomainIdValidatorService } from '../../../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';

describe('MptUpdateComponent', () => {
     let component: MptUpdateComponent;
     let fixture: ComponentFixture<MptUpdateComponent>;

     let mptStoreService: any;
     let viewModel: any;
     let mptUtil: any;
     let mptValidator: any;
     let amountValidatorService: any;
     let utilsService: any;
     let confidentialKeyStore: any;
     let permissionedDomainStoreService: any;
     let domainIdValidatorService: any;
     let copyUtil: any;
     let txUiService: any;

     const mockMpt = {
          LedgerEntryType: 'MPTokenIssuance',
          mpt_issuance_id: 'MPT123',
          Flags: 0,
          ImmutableFlags: 0,
          TransferFee: 0,
     };

     const mockMptItem = {
          id: 'MPT123',
          display: 'MPT • 1000 held',
          secondary: 'Test token',
     };

     const mockDomainItem = {
          id: 'AABBCCDD',
          display: 'Test Domain',
          secondary: 'Permissioned domain',
     };

     const validPublicKey = `02${'A'.repeat(64)}`;
     const validPrivateKey = 'A'.repeat(64);

     beforeEach(async () => {
          mptStoreService = {
               mptIssuanceId: signal(''),
               existingMpts: signal<any[]>([]),
               updateCapabilityFlags: signal(0),
               immutableFlags: signal(0),
               updateMetadataEnabled: signal(false),
               updateTransferFeeEnabled: signal(false),
               transferFee: signal(0),
               metaData: signal(''),
               assetScale: signal(0),
               tokenCount: signal(0),
               issuerEncryptionKey: signal(''),
               auditorEncryptionKey: signal(''),

               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    const storeField = (mptStoreService as any)[field];
                    if (storeField && typeof storeField.set === 'function') {
                         storeField.set(value);
                    }
               }),
          };

          viewModel = {
               updateMptItems: signal<any[]>([mockMptItem]),
               metadataByteLength: signal(0),
          };

          mptUtil = {
               walletManagerService: {
                    getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue({
                         classicAddress: 'rIssuerAddress',
                    }),
               },
               formatMptAmount: jasmine.createSpy('formatMptAmount').and.callFake((amount: string, scale: number) => `${amount} (scale ${scale})`),
          };

          mptValidator = {
               isMetadataValid: jasmine.createSpy('isMetadataValid').and.returnValue(true),
               isTransferFeeInvalid: jasmine.createSpy('isTransferFeeInvalid').and.returnValue(false),
               getMetadataErrorMessage: jasmine.createSpy('getMetadataErrorMessage').and.returnValue(''),
               getTransferFeeErrorMessage: jasmine.createSpy('getTransferFeeErrorMessage').and.returnValue(''),
          };

          amountValidatorService = {};
          utilsService = {};

          confidentialKeyStore = {
               get: jasmine.createSpy('get').and.returnValue(null),
               generate: jasmine.createSpy('generate').and.returnValue({
                    publicKey: validPublicKey,
                    privateKey: validPrivateKey,
               }),
               import: jasmine.createSpy('import').and.returnValue(Promise.resolve()),
               clear: jasmine.createSpy('clear'),
          };

          permissionedDomainStoreService = {
               domainId: signal(''),
               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    if (field === 'domainId') {
                         permissionedDomainStoreService.domainId.set(value);
                    }
               }),
          };

          domainIdValidatorService = {
               hasInvalidDomainId: jasmine.createSpy('hasInvalidDomainId').and.returnValue(false),
          };

          copyUtil = {
               copyAndToast: jasmine.createSpy('copyAndToast'),
          };

          txUiService = {};

          await TestBed.configureTestingModule({
               imports: [MptUpdateComponent],
               providers: [
                    { provide: MptStoreService, useValue: mptStoreService },
                    { provide: MptTransactionViewModelService, useValue: viewModel },
                    { provide: MptUtilService, useValue: mptUtil },
                    { provide: MptValidatorService, useValue: mptValidator },
                    { provide: AmountValidatorService, useValue: amountValidatorService },
                    { provide: UtilsService, useValue: utilsService },
                    { provide: MptConfidentialKeyStoreService, useValue: confidentialKeyStore },
                    { provide: PermissionedDomainStoreService, useValue: permissionedDomainStoreService },
                    { provide: DomainIdValidatorService, useValue: domainIdValidatorService },
                    { provide: CopyUtilService, useValue: copyUtil },
                    { provide: ThemeService, useValue: { darkMode$: of(false) } },
                    { provide: TransactionUiService, useValue: txUiService },
                    {
                         provide: LUCIDE_ICONS,
                         useValue: new LucideIconProvider({ ...icons, Gem }),
                         multi: true,
                    },
               ],
          })
               .overrideComponent(MptUpdateComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(MptUpdateComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('metadataByteLength', 0);
          fixture.componentRef.setInput('metadataIsValid', true);

          fixture.detectChanges();
     });

     function setSelectedMpt(mpt: any = mockMpt): void {
          mptStoreService.existingMpts.set([mpt]);
          component.onMptSelection({
               id: mpt.mpt_issuance_id || mpt.id,
               display: 'MPT',
               secondary: '',
          } as any);
     }

     describe('Creation and inputs', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should inject the expected services', () => {
               expect(component.mptStoreService).toBe(mptStoreService);
               expect(component.viewModel).toBe(viewModel);
               expect(component.mptUtil).toBe(mptUtil);
               expect(component.mptValidator).toBe(mptValidator);
               expect(component.confidentialKeyStore).toBe(confidentialKeyStore);
               expect(component.permissionedDomainStoreService).toBe(permissionedDomainStoreService);
               expect(component.domainIdValidatorService).toBe(domainIdValidatorService);
               expect(component.txUiService).toBe(txUiService);
          });

          it('should accept required metadata inputs', () => {
               expect(component.metadataByteLength()).toBe(0);
               expect(component.metadataIsValid()).toBeTrue();
          });

          it('should update metadata inputs', () => {
               fixture.componentRef.setInput('metadataByteLength', 250);
               fixture.componentRef.setInput('metadataIsValid', false);
               fixture.detectChanges();

               expect(component.metadataByteLength()).toBe(250);
               expect(component.metadataIsValid()).toBeFalse();
          });

          it('should initialize dark mode from the theme observable', () => {
               expect(component.isDark()).toBeFalse();
          });

          it('should initialize helper and focus signals to false', () => {
               expect(component.showAssetScaleHelper()).toBeFalse();
               expect(component.showTransferFeeHelper()).toBeFalse();
               expect(component.showMptMetadataHelper()).toBeFalse();
               expect(component.showMaxTokensHelper()).toBeFalse();
               expect(component.showDomainIdHelper()).toBeFalse();
               expect(component.showOptionalFieldsHelper()).toBeFalse();
               expect(component.isFocused()).toBeFalse();
               expect(component.isFocusedTokenCount()).toBeFalse();
               expect(component.isFocusedAssetScale()).toBeFalse();
               expect(component.isFocusedTransferFee()).toBeFalse();
          });
     });

     describe('Store getters and setters', () => {
          it('should get and set assetScale', () => {
               mptStoreService.assetScale.set(4);
               expect(component.assetScale).toBe(4);

               component.assetScale = 6;

               expect(mptStoreService.setField).toHaveBeenCalledWith('assetScale', 6);
               expect(mptStoreService.assetScale()).toBe(6);
          });

          it('should get and set tokenCount', () => {
               mptStoreService.tokenCount.set(1000);
               expect(component.tokenCount).toBe(1000);

               component.tokenCount = 5000;

               expect(mptStoreService.setField).toHaveBeenCalledWith('tokenCount', 5000);
               expect(mptStoreService.tokenCount()).toBe(5000);
          });

          it('should get and set transferFee', () => {
               mptStoreService.transferFee.set(500);
               expect(component.transferFee).toBe(500);

               component.transferFee = 1000;

               expect(mptStoreService.setField).toHaveBeenCalledWith('transferFee', 1000);
               expect(mptStoreService.transferFee()).toBe(1000);
          });

          it('should get and set metadata', () => {
               mptStoreService.metaData.set('{"name":"Token"}');
               expect(component.metaData).toBe('{"name":"Token"}');

               component.metaData = '{"name":"Updated Token"}';

               expect(mptStoreService.setField).toHaveBeenCalledWith('metaData', '{"name":"Updated Token"}');
               expect(mptStoreService.metaData()).toBe('{"name":"Updated Token"}');
          });

          it('should get and set updateMetadataEnabled', () => {
               mptStoreService.updateMetadataEnabled.set(true);
               expect(component.updateMetadataEnabled).toBeTrue();

               component.updateMetadataEnabled = false;

               expect(mptStoreService.setField).toHaveBeenCalledWith('updateMetadataEnabled', false);
               expect(mptStoreService.updateMetadataEnabled()).toBeFalse();
          });

          it('should get and set updateTransferFeeEnabled', () => {
               mptStoreService.updateTransferFeeEnabled.set(true);
               expect(component.updateTransferFeeEnabled).toBeTrue();

               component.updateTransferFeeEnabled = false;

               expect(mptStoreService.setField).toHaveBeenCalledWith('updateTransferFeeEnabled', false);
               expect(mptStoreService.updateTransferFeeEnabled()).toBeFalse();
          });

          it('should get and set issuerEncryptionKey', () => {
               component.issuerEncryptionKey = validPublicKey;

               expect(mptStoreService.setField).toHaveBeenCalledWith('issuerEncryptionKey', validPublicKey);
               expect(mptStoreService.issuerEncryptionKey()).toBe(validPublicKey);
          });

          it('should get and set auditorEncryptionKey', () => {
               component.auditorEncryptionKey = validPublicKey;

               expect(mptStoreService.setField).toHaveBeenCalledWith('auditorEncryptionKey', validPublicKey);
               expect(mptStoreService.auditorEncryptionKey()).toBe(validPublicKey);
          });
     });

     describe('Preset and field methods', () => {
          it('should set a preset token count', () => {
               component.setPresetTokenCount(25000);

               expect(mptStoreService.setField).toHaveBeenCalledWith('tokenCount', 25000);
               expect(mptStoreService.tokenCount()).toBe(25000);
          });

          it('should set a preset asset scale', () => {
               component.setPresetAssetScale(8);

               expect(mptStoreService.setField).toHaveBeenCalledWith('assetScale', 8);
               expect(mptStoreService.assetScale()).toBe(8);
          });

          it('should set a preset transfer fee', () => {
               component.setPresetTransferFee(250);

               expect(mptStoreService.setField).toHaveBeenCalledWith('transferFee', 250);
               expect(mptStoreService.transferFee()).toBe(250);
          });

          it('should clear tokenCount', () => {
               component.clearField('tokenCount');

               expect(mptStoreService.setField).toHaveBeenCalledWith('tokenCount', null);
          });

          it('should clear assetScale', () => {
               component.clearField('assetScale');

               expect(mptStoreService.setField).toHaveBeenCalledWith('assetScale', null);
          });

          it('should clear transferFee', () => {
               component.clearField('transferFee');

               expect(mptStoreService.setField).toHaveBeenCalledWith('transferFee', null);
          });

          it('should trim metadata when metadata changes', () => {
               component.onMetadataChanged('  {"name":"Token"}  ');

               expect(mptStoreService.setField).toHaveBeenCalledWith('metaData', '{"name":"Token"}');
               expect(mptStoreService.metaData()).toBe('{"name":"Token"}');
          });

          it('should leave empty metadata empty after trimming', () => {
               component.onMetadataChanged('   ');

               expect(mptStoreService.metaData()).toBe('');
          });

          it('should format JSON when the JSON editor is available', () => {
               const formatSpy = jasmine.createSpy('format');
               (component as any).jsonEditor = { format: formatSpy };

               component.formatJson();

               expect(formatSpy).toHaveBeenCalled();
          });

          it('should safely do nothing when the JSON editor is unavailable', () => {
               (component as any).jsonEditor = undefined;

               expect(() => component.formatJson()).not.toThrow();
          });
     });

     describe('MPT selection', () => {
          it('should set the selected issuance ID', () => {
               component.onMptSelection(mockMptItem as any);

               expect(mptStoreService.mptIssuanceId()).toBe('MPT123');
               expect(mptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'MPT123');
          });

          it('should reset pending capability and immutable flags when selecting an MPT', () => {
               mptStoreService.updateCapabilityFlags.set(0x08);
               mptStoreService.immutableFlags.set(0x20000);

               component.onMptSelection(mockMptItem as any);

               expect(mptStoreService.updateCapabilityFlags()).toBe(0);
               expect(mptStoreService.immutableFlags()).toBe(0);
          });

          it('should disable metadata and transfer fee updates when selecting an MPT', () => {
               mptStoreService.updateMetadataEnabled.set(true);
               mptStoreService.updateTransferFeeEnabled.set(true);

               component.onMptSelection(mockMptItem as any);

               expect(mptStoreService.updateMetadataEnabled()).toBeFalse();
               expect(mptStoreService.updateTransferFeeEnabled()).toBeFalse();
          });

          it('should clear encryption keys when selecting an MPT', () => {
               mptStoreService.issuerEncryptionKey.set('issuer-key');
               mptStoreService.auditorEncryptionKey.set('auditor-key');

               component.onMptSelection(mockMptItem as any);

               expect(mptStoreService.issuerEncryptionKey()).toBe('');
               expect(mptStoreService.auditorEncryptionKey()).toBe('');
          });

          it('should clear generated and imported private keys when selecting an MPT', () => {
               component.generatedIssuerPrivateKey.set('issuer-private');
               component.generatedAuditorPrivateKey.set('auditor-private');
               component.issuerPrivateKeyInput.set('issuer-input');
               component.auditorPrivateKeyInput.set('auditor-input');
               component.keyImportError.set('previous error');

               component.onMptSelection(mockMptItem as any);

               expect(component.generatedIssuerPrivateKey()).toBe('');
               expect(component.generatedAuditorPrivateKey()).toBe('');
               expect(component.issuerPrivateKeyInput()).toBe('');
               expect(component.auditorPrivateKeyInput()).toBe('');
               expect(component.keyImportError()).toBe('');
          });

          it('should clear the MPT search query when selecting an MPT', () => {
               component.mptSearchQuery.set('previous search');

               component.onMptSelection(mockMptItem as any);

               expect(component.mptSearchQuery()).toBe('');
          });

          it('should clear the issuance ID and reset fields when selection is null', () => {
               setSelectedMpt();
               component.onMptSelection(null);

               expect(mptStoreService.mptIssuanceId()).toBe('');
               expect(mptStoreService.updateCapabilityFlags()).toBe(0);
               expect(mptStoreService.immutableFlags()).toBe(0);
               expect(mptStoreService.transferFee()).toBe(0);
               expect(mptStoreService.metaData()).toBe('');
          });

          it('should load an existing TransferFee when an MPT is selected', () => {
               setSelectedMpt({
                    ...mockMpt,
                    TransferFee: 500,
               });

               expect(mptStoreService.transferFee()).toBe(500);
               expect(component.updateTransferFeeEnabled).toBeFalse();
          });

          it('should default an absent TransferFee to zero', () => {
               setSelectedMpt({
                    ...mockMpt,
                    TransferFee: undefined,
               });

               expect(mptStoreService.transferFee()).toBe(0);
          });

          it('should default a negative TransferFee to zero', () => {
               setSelectedMpt({
                    ...mockMpt,
                    TransferFee: -1,
               });

               expect(mptStoreService.transferFee()).toBe(0);
          });

          it('should default a non-numeric TransferFee to zero', () => {
               setSelectedMpt({
                    ...mockMpt,
                    TransferFee: 'invalid',
               });

               expect(mptStoreService.transferFee()).toBe(0);
          });

          it('should support MPTokenIssuanceID when finding an existing MPT', () => {
               mptStoreService.existingMpts.set([
                    {
                         MPTokenIssuanceID: 'MPT-ALT',
                         TransferFee: 250,
                    },
               ]);

               component.onMptSelection({
                    id: 'MPT-ALT',
                    display: 'MPT',
                    secondary: '',
               } as any);

               expect(mptStoreService.transferFee()).toBe(250);
          });
     });

     describe('Metadata loading', () => {
          it('should load existing JSON metadata into the update editor', () => {
               setSelectedMpt({
                    ...mockMpt,
                    MPTokenMetadata: '{"t":"TBILL","n":"T-Bill Yield Token"}',
               });

               expect(mptStoreService.metaData()).toBe(
                    JSON.stringify(
                         {
                              t: 'TBILL',
                              n: 'T-Bill Yield Token',
                         },
                         null,
                         2
                    )
               );
               expect(component.updateMetadataEnabled).toBeFalse();
          });

          it('should decode hexadecimal metadata into the update editor', () => {
               const metadata = '{"t":"TBILL","n":"T-Bill Yield Token"}';

               setSelectedMpt({
                    ...mockMpt,
                    MPTokenMetadata: xrpl.convertStringToHex(metadata),
               });

               expect(mptStoreService.metaData()).toBe(
                    JSON.stringify(
                         {
                              t: 'TBILL',
                              n: 'T-Bill Yield Token',
                         },
                         null,
                         2
                    )
               );
          });

          it('should pretty-print object metadata', () => {
               setSelectedMpt({
                    ...mockMpt,
                    MPTokenMetadata: { name: 'Token', symbol: 'TKN' },
               });

               expect(mptStoreService.metaData()).toBe(
                    JSON.stringify(
                         {
                              name: 'Token',
                              symbol: 'TKN',
                         },
                         null,
                         2
                    )
               );
          });

          it('should pretty-print array metadata', () => {
               setSelectedMpt({
                    ...mockMpt,
                    MPTokenMetadata: '[1,2,3]',
               });

               expect(mptStoreService.metaData()).toBe(JSON.stringify([1, 2, 3], null, 2));
          });

          it('should preserve malformed JSON metadata as text', () => {
               setSelectedMpt({
                    ...mockMpt,
                    MPTokenMetadata: '{"name":',
               });

               expect(mptStoreService.metaData()).toBe('{"name":');
          });

          it('should clear metadata when the existing value is absent', () => {
               setSelectedMpt({
                    ...mockMpt,
                    MPTokenMetadata: undefined,
               });

               expect(mptStoreService.metaData()).toBe('');
          });

          it('should clear metadata when the existing value is N/A', () => {
               setSelectedMpt({
                    ...mockMpt,
                    MPTokenMetadata: 'N/A',
               });

               expect(mptStoreService.metaData()).toBe('');
          });

          it('should trim plain-text metadata', () => {
               setSelectedMpt({
                    ...mockMpt,
                    MPTokenMetadata: '  plain metadata  ',
               });

               expect(mptStoreService.metaData()).toBe('plain metadata');
          });

          it('should clear metadata when the selected MPT is null', () => {
               setSelectedMpt({
                    ...mockMpt,
                    MPTokenMetadata: '{"name":"Token"}',
               });

               component.onMptSelection(null);

               expect(mptStoreService.metaData()).toBe('');
          });
     });

     describe('Capability flags', () => {
          beforeEach(() => {
               setSelectedMpt();
          });

          it('should expose all seven capability options', () => {
               expect(component.capabilityOptions.length).toBe(7);
               expect(component.capabilityOptions.map(option => option.value)).toEqual([0x00000004, 0x00000008, 0x00000010, 0x00000020, 0x00000040, 0x00000080, 0x00000100]);
          });

          it('should toggle a capability flag on', () => {
               component.toggleCapability(0x00000008);

               expect(mptStoreService.updateCapabilityFlags()).toBe(0x00000008);
               expect(component.hasCapability(0x00000008)).toBeTrue();
          });

          it('should toggle a capability flag off', () => {
               mptStoreService.updateCapabilityFlags.set(0x00000008);

               component.toggleCapability(0x00000008);

               expect(mptStoreService.updateCapabilityFlags()).toBe(0);
               expect(component.hasCapability(0x00000008)).toBeFalse();
          });

          it('should preserve other capability flags when toggling one flag', () => {
               mptStoreService.updateCapabilityFlags.set(0x00000008);

               component.toggleCapability(0x00000010);

               expect(mptStoreService.updateCapabilityFlags()).toBe(0x00000018);
          });

          it('should not toggle a capability that already exists on the issuance', () => {
               setSelectedMpt({
                    ...mockMpt,
                    Flags: 0x00000004,
               });

               component.toggleCapability(0x00000008);

               expect(mptStoreService.updateCapabilityFlags()).toBe(0);
               expect(component.isExistingCapability(0x00000008)).toBeTrue();
          });

          it('should identify existing capability flags from the ledger Flags field', () => {
               setSelectedMpt({
                    ...mockMpt,
                    Flags: 0x00000002 | 0x00000040 | 0x00000080,
               });

               expect(component.isExistingCapability(0x00000004)).toBeTrue();
               expect(component.isExistingCapability(0x00000080)).toBeTrue();
               expect(component.isExistingCapability(0x00000100)).toBeTrue();
               expect(component.isExistingCapability(0x00000008)).toBeFalse();
          });

          it('should report false for existing capabilities when no issuance is selected', () => {
               component.onMptSelection(null);

               expect(component.isExistingCapability(0x00000004)).toBeFalse();
          });

          it('should return the pending capability flag value', () => {
               mptStoreService.updateCapabilityFlags.set(0x00000018);

               expect(component.capabilityFlagsValue).toBe(0x00000018);
          });

          it('should format capability flags as an uppercase eight-digit hex value', () => {
               mptStoreService.updateCapabilityFlags.set(0x18);

               expect(component.capabilityFlagsHex).toBe('0x00000018');
          });

          it('should format zero capability flags correctly', () => {
               expect(component.capabilityFlagsHex).toBe('0x00000000');
          });

          it('should return true for a capability already present on the issuance', () => {
               setSelectedMpt({
                    ...mockMpt,
                    Flags: 0x00000002,
               });

               expect(component.hasCapability(0x00000004)).toBeTrue();
          });
     });

     describe('Immutable flags', () => {
          beforeEach(() => {
               setSelectedMpt();
          });

          it('should expose all nine immutable options', () => {
               expect(component.immutableOptions.length).toBe(9);
               expect(component.immutableOptions.map(option => option.value)).toEqual([0x00000002, 0x00000004, 0x00000008, 0x00000010, 0x00000020, 0x00000040, 0x00000080, 0x00010000, 0x00020000]);
          });

          it('should toggle an immutable flag on', () => {
               component.toggleImmutable(0x00020000);

               expect(mptStoreService.immutableFlags()).toBe(0x00020000);
               expect(component.hasImmutable(0x00020000)).toBeTrue();
          });

          it('should toggle an immutable flag off', () => {
               mptStoreService.immutableFlags.set(0x00020000);

               component.toggleImmutable(0x00020000);

               expect(mptStoreService.immutableFlags()).toBe(0);
               expect(component.hasImmutable(0x00020000)).toBeFalse();
          });

          it('should preserve other immutable flags when toggling one flag', () => {
               mptStoreService.immutableFlags.set(0x00000004);

               component.toggleImmutable(0x00020000);

               expect(mptStoreService.immutableFlags()).toBe(0x00020004);
          });

          it('should not toggle an immutable flag already present on the issuance', () => {
               setSelectedMpt({
                    ...mockMpt,
                    ImmutableFlags: 0x00000004,
               });

               component.toggleImmutable(0x00000004);

               expect(mptStoreService.immutableFlags()).toBe(0);
               expect(component.isExistingImmutable(0x00000004)).toBeTrue();
          });

          it('should identify existing immutable flags', () => {
               setSelectedMpt({
                    ...mockMpt,
                    ImmutableFlags: 0x00000004 | 0x00020000,
               });

               expect(component.isExistingImmutable(0x00000004)).toBeTrue();
               expect(component.isExistingImmutable(0x00020000)).toBeTrue();
               expect(component.isExistingImmutable(0x00000008)).toBeFalse();
          });

          it('should report false for existing immutable flags when no issuance is selected', () => {
               component.onMptSelection(null);

               expect(component.isExistingImmutable(0x00000004)).toBeFalse();
          });

          it('should return the pending immutable flag value', () => {
               mptStoreService.immutableFlags.set(0x00020004);

               expect(component.immutableFlagsValue).toBe(0x00020004);
          });

          it('should format immutable flags as an uppercase eight-digit hex value', () => {
               mptStoreService.immutableFlags.set(0x20004);

               expect(component.immutableFlagsHex).toBe('0x00020004');
          });

          it('should format zero immutable flags correctly', () => {
               expect(component.immutableFlagsHex).toBe('0x00000000');
          });

          it('should return true for an immutable flag already present on the issuance', () => {
               setSelectedMpt({
                    ...mockMpt,
                    ImmutableFlags: 0x00000004,
               });

               expect(component.hasImmutable(0x00000004)).toBeTrue();
          });
     });

     describe('Capability hover styling', () => {
          it('should apply hover styles when the capability is enabled', () => {
               mptStoreService.updateCapabilityFlags.set(0x00000008);

               const element = document.createElement('div');
               const event = {
                    currentTarget: element,
               } as unknown as MouseEvent;

               component.setCapabilityHover(0x00000008, event);

               expect(element.style.getPropertyValue('border-color')).toBe('#86efac');
               expect(element.style.getPropertyValue('background-color')).toBe('rgba(34, 197, 94, 0.12)');
          });

          it('should not apply hover styles when the capability is not enabled', () => {
               const element = document.createElement('div');
               const event = {
                    currentTarget: element,
               } as unknown as MouseEvent;

               component.setCapabilityHover(0x00000008, event);

               expect(element.style.getPropertyValue('border-color')).toBe('');
               expect(element.style.getPropertyValue('background-color')).toBe('');
          });

          it('should clear hover styles', () => {
               const element = document.createElement('div');
               element.style.setProperty('border-color', '#86efac');
               element.style.setProperty('background-color', 'rgba(34, 197, 94, 0.12)');

               const event = {
                    currentTarget: element,
               } as unknown as MouseEvent;

               component.clearCapabilityHover(event);

               expect(element.style.getPropertyValue('border-color')).toBe('');
               expect(element.style.getPropertyValue('background-color')).toBe('');
          });
     });

     describe('Permissioned domain selection', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('permissionedDomainItems', [mockDomainItem, { id: '11223344', display: 'Another Domain', secondary: '' }]);
               fixture.detectChanges();
          });

          it('should select a permissioned domain', () => {
               component.onPermissionedDomainSelected(mockDomainItem as any);

               expect(permissionedDomainStoreService.setField).toHaveBeenCalledWith('domainId', 'AABBCCDD');
               expect(permissionedDomainStoreService.domainId()).toBe('AABBCCDD');
          });

          it('should clear the domain ID when selection is null', () => {
               component.onPermissionedDomainSelected(null);

               expect(permissionedDomainStoreService.domainId()).toBe('');
          });

          it('should clear the domain search query after selection', () => {
               component.domainSearchQuery.set('old query');

               component.onPermissionedDomainSelected(mockDomainItem as any);

               expect(component.domainSearchQuery()).toBe('');
          });

          it('should find the selected permissioned domain item', () => {
               permissionedDomainStoreService.domainId.set('AABBCCDD');

               expect(component.selectedPermissionedDomainItem()).toEqual(mockDomainItem);
          });

          it('should return null when the selected domain is not in the input list', () => {
               permissionedDomainStoreService.domainId.set('UNKNOWN');

               expect(component.selectedPermissionedDomainItem()).toBeNull();
          });

          it('should return null when no domain is selected', () => {
               permissionedDomainStoreService.domainId.set('');

               expect(component.selectedPermissionedDomainItem()).toBeNull();
          });
     });

     describe('Search query validation', () => {
          it('should update the MPT search query', () => {
               component.onMptSearchQueryChange('TBILL');

               expect(component.mptSearchQuery()).toBe('TBILL');
          });

          it('should update the permissioned domain search query', () => {
               component.onDomainSearchQueryChange('Test Domain');

               expect(component.domainSearchQuery()).toBe('Test Domain');
          });

          it('should not report an MPT search error for a matching ID', () => {
               component.onMptSearchQueryChange('MPT123');

               expect(component.updateValidationErrors()).not.toContain('Selected MPT not found among MPTs issued by this wallet.');
          });

          it('should not report an MPT search error for a matching display value', () => {
               component.onMptSearchQueryChange('mpt • 1000');

               expect(component.updateValidationErrors()).not.toContain('Selected MPT not found among MPTs issued by this wallet.');
          });

          it('should not report an MPT search error for a matching secondary value', () => {
               component.onMptSearchQueryChange('test token');

               expect(component.updateValidationErrors()).not.toContain('Selected MPT not found among MPTs issued by this wallet.');
          });

          it('should report an MPT search error when there is no match', () => {
               component.onMptSearchQueryChange('NOT-FOUND');

               expect(component.updateValidationErrors()).toContain('Selected MPT not found among MPTs issued by this wallet.');
          });

          it('should ignore whitespace-only MPT search queries', () => {
               component.onMptSearchQueryChange('   ');

               expect(component.updateValidationErrors()).not.toContain('Selected MPT not found among MPTs issued by this wallet.');
          });

          it('should not report a domain search error for a matching ID', () => {
               fixture.componentRef.setInput('permissionedDomainItems', [mockDomainItem]);
               component.onDomainSearchQueryChange('AABBCCDD');

               expect(component.updateValidationErrors()).not.toContain('Selected Permissioned Domain was not found for this wallet.');
          });

          it('should not report a domain search error for a matching display value', () => {
               fixture.componentRef.setInput('permissionedDomainItems', [mockDomainItem]);
               component.onDomainSearchQueryChange('test domain');

               expect(component.updateValidationErrors()).not.toContain('Selected Permissioned Domain was not found for this wallet.');
          });

          it('should report a domain search error when there is no match', () => {
               component.onDomainSearchQueryChange('UNKNOWN');

               expect(component.updateValidationErrors()).toContain('Selected Permissioned Domain was not found for this wallet.');
          });

          it('should ignore whitespace-only domain search queries', () => {
               component.onDomainSearchQueryChange('   ');

               expect(component.updateValidationErrors()).not.toContain('Selected Permissioned Domain was not found for this wallet.');
          });
     });

     describe('Metadata and transfer fee validation', () => {
          beforeEach(() => {
               setSelectedMpt();
          });

          it('should report metadata validator errors when metadata updates are enabled', () => {
               component.updateMetadataEnabled = true;
               mptValidator.getMetadataErrorMessage.and.returnValue('Invalid JSON');

               expect(component.updateValidationErrors()).toContain('Metadata: Invalid JSON');
          });

          it('should report metadata exceeding the 1024-byte limit', () => {
               component.updateMetadataEnabled = true;
               viewModel.metadataByteLength.set(1100);

               expect(component.updateValidationErrors()).toContain('Metadata exceeds 1024 byte limit (current: 1100 bytes)');
          });

          it('should not report metadata size error at exactly 1024 bytes', () => {
               component.updateMetadataEnabled = true;
               viewModel.metadataByteLength.set(1024);

               expect(component.updateValidationErrors().some(error => error.includes('Metadata exceeds 1024'))).toBeFalse();
          });

          it('should report transfer fee validator errors when transfer fee updates are enabled', () => {
               component.updateTransferFeeEnabled = true;
               mptValidator.getTransferFeeErrorMessage.and.returnValue('Invalid transfer fee');

               expect(component.updateValidationErrors()).toContain('Invalid transfer fee');
          });

          it('should not report transfer fee errors when transfer fee updates are disabled', () => {
               component.updateTransferFeeEnabled = false;
               mptValidator.getTransferFeeErrorMessage.and.returnValue('Invalid transfer fee');

               expect(component.updateValidationErrors()).not.toContain('Invalid transfer fee');
          });

          it('should report an error when a nonzero transfer fee conflicts with confidential balances', () => {
               component.updateTransferFeeEnabled = true;
               component.transferFee = 500;
               mptStoreService.updateCapabilityFlags.set(0x00000100);

               expect(component.updateValidationErrors()).toContain('TransferFee must be 0 when MPT confidential balances are enabled.');
          });

          it('should not report the transfer fee conflict when the fee is zero', () => {
               component.updateTransferFeeEnabled = true;
               component.transferFee = 0;
               mptStoreService.updateCapabilityFlags.set(0x00000100);

               expect(component.updateValidationErrors()).not.toContain('TransferFee must be 0 when MPT confidential balances are enabled.');
          });

          it('should report an error when enabling confidential balances with an existing nonzero transfer fee', () => {
               setSelectedMpt({
                    ...mockMpt,
                    TransferFee: 500,
               });
               mptStoreService.updateCapabilityFlags.set(0x00000100);

               expect(component.updateValidationErrors()).toContain('Set TransferFee to 0 in this transaction before enabling confidential balances.');
          });

          it('should not report the existing fee conflict when the selected issuance has a zero fee', () => {
               setSelectedMpt({
                    ...mockMpt,
                    TransferFee: 0,
               });
               mptStoreService.updateCapabilityFlags.set(0x00000100);

               expect(component.updateValidationErrors()).not.toContain('Set TransferFee to 0 in this transaction before enabling confidential balances.');
          });

          it('should report an error when no update field is enabled for a selected MPT', () => {
               expect(component.updateValidationErrors()).toContain('Enable at least one field, capability, or immutable option.');
          });

          it('should not report the no-update error when a capability is pending', () => {
               mptStoreService.updateCapabilityFlags.set(0x00000008);

               expect(component.updateValidationErrors()).not.toContain('Enable at least one field, capability, or immutable option.');
          });

          it('should not report the no-update error when an immutable flag is pending', () => {
               mptStoreService.immutableFlags.set(0x00020000);

               expect(component.updateValidationErrors()).not.toContain('Enable at least one field, capability, or immutable option.');
          });
     });

     describe('Domain ID validation', () => {
          it('should report an invalid domain ID when a domain is selected', () => {
               permissionedDomainStoreService.domainId.set('INVALID');
               domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);

               expect(component.updateValidationErrors()).toContain('Domain ID must be a valid hex string with an even number of characters.');
          });

          it('should not report a domain ID error when no domain is selected', () => {
               permissionedDomainStoreService.domainId.set('');
               domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);

               expect(component.updateValidationErrors()).not.toContain('Domain ID must be a valid hex string with an even number of characters.');
          });

          it('should block updates when a selected domain ID is invalid', () => {
               setSelectedMpt();
               mptStoreService.updateCapabilityFlags.set(0x00000008);
               permissionedDomainStoreService.domainId.set('INVALID');
               domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);

               expect(component.canUpdateMpt()).toBeFalse();
          });
     });

     describe('Confidential encryption key validation', () => {
          beforeEach(() => {
               setSelectedMpt();
               mptStoreService.updateCapabilityFlags.set(0x00000100);
          });

          it('should accept a valid compressed issuer public key', () => {
               component.issuerEncryptionKey = validPublicKey;

               expect(component.issuerEncryptionKeyError()).toBe('');
               expect(component.updateValidationErrors()).not.toContain('IssuerEncryptionKey must be a valid 33-byte compressed public key (66 hex characters).');
          });

          it('should reject an invalid issuer public key', () => {
               component.issuerEncryptionKey = 'INVALID';

               expect(component.issuerEncryptionKeyError()).toContain('valid 33-byte compressed public key');
               expect(component.updateValidationErrors()).toContain('IssuerEncryptionKey must be a valid 33-byte compressed public key (66 hex characters).');
          });

          it('should accept a valid compressed auditor public key', () => {
               component.auditorEncryptionKey = validPublicKey;

               expect(component.auditorEncryptionKeyError()).toBe('');
          });

          it('should reject an invalid auditor public key', () => {
               component.auditorEncryptionKey = 'INVALID';

               expect(component.auditorEncryptionKeyError()).toContain('valid 33-byte compressed public key');
               expect(component.updateValidationErrors()).toContain('AuditorEncryptionKey must be a valid 33-byte compressed public key (66 hex characters).');
          });

          it('should accept a valid 32-byte issuer private key', () => {
               component.issuerPrivateKeyInput.set(validPrivateKey);

               expect(component.issuerPrivateKeyError()).toBe('');
          });

          it('should reject an invalid issuer private key', () => {
               component.issuerPrivateKeyInput.set('INVALID');

               expect(component.issuerPrivateKeyError()).toContain('32 bytes');
               expect(component.updateValidationErrors()).toContain('Issuer private key must be 32 bytes (64 hex characters).');
          });

          it('should accept a valid 32-byte auditor private key', () => {
               component.auditorPrivateKeyInput.set(validPrivateKey);

               expect(component.auditorPrivateKeyError()).toBe('');
          });

          it('should reject an invalid auditor private key', () => {
               component.auditorPrivateKeyInput.set('INVALID');

               expect(component.auditorPrivateKeyError()).toContain('32 bytes');
               expect(component.updateValidationErrors()).toContain('Auditor private key must be 32 bytes (64 hex characters).');
          });

          it('should require an issuer key when an auditor key is supplied', () => {
               component.auditorEncryptionKey = validPublicKey;

               expect(component.updateValidationErrors()).toContain('AuditorEncryptionKey must be registered with IssuerEncryptionKey in the same transaction.');
          });

          it('should require confidential-balance enablement before registering encryption keys', () => {
               mptStoreService.updateCapabilityFlags.set(0);
               component.issuerEncryptionKey = validPublicKey;

               expect(component.updateValidationErrors()).toContain('Enable confidential balances in this transaction before registering encryption keys.');
          });

          it('should require an issuer key when enabling confidential balances', () => {
               mptStoreService.updateCapabilityFlags.set(0x00000100);

               expect(component.updateValidationErrors()).toContain('Register IssuerEncryptionKey in the same transaction when enabling confidential balances.');
          });

          it('should not require a new issuer key when one is already registered', () => {
               setSelectedMpt({
                    ...mockMpt,
                    IssuerEncryptionKey: validPublicKey,
               });
               mptStoreService.updateCapabilityFlags.set(0x00000100);

               expect(component.updateValidationErrors()).not.toContain('Register IssuerEncryptionKey in the same transaction when enabling confidential balances.');
          });

          it('should prevent key registration when confidential balances already exist', () => {
               setSelectedMpt({
                    ...mockMpt,
                    ConfidentialOutstandingAmount: '10',
               });
               component.issuerEncryptionKey = validPublicKey;

               expect(component.updateValidationErrors()).toContain('Encryption keys and confidential-balance enablement can only be set before confidential balances exist.');
          });

          it('should prevent changing an already registered issuer key', () => {
               setSelectedMpt({
                    ...mockMpt,
                    IssuerEncryptionKey: validPublicKey,
               });
               component.issuerEncryptionKey = `03${'B'.repeat(64)}`;

               expect(component.updateValidationErrors()).toContain('IssuerEncryptionKey is already registered and cannot be changed.');
          });

          it('should prevent changing an already registered auditor key', () => {
               setSelectedMpt({
                    ...mockMpt,
                    IssuerEncryptionKey: validPublicKey,
                    AuditorEncryptionKey: validPublicKey,
               });
               component.auditorEncryptionKey = `03${'B'.repeat(64)}`;

               expect(component.updateValidationErrors()).toContain('AuditorEncryptionKey is already registered and cannot be changed.');
          });

          it('should prevent enabling confidential balances when the capability is immutable', () => {
               setSelectedMpt({
                    ...mockMpt,
                    Flags: 0,
                    ImmutableFlags: 0x00000080,
               });
               mptStoreService.updateCapabilityFlags.set(0x00000100);

               expect(component.updateValidationErrors()).toContain('Confidential-balance capability was made immutable for this issuance.');
          });

          it('should not report immutable confidential capability error when it is already enabled', () => {
               setSelectedMpt({
                    ...mockMpt,
                    Flags: 0x00000080,
                    ImmutableFlags: 0x00000080,
               });
               mptStoreService.updateCapabilityFlags.set(0x00000100);

               expect(component.updateValidationErrors()).not.toContain('Confidential-balance capability was made immutable for this issuance.');
          });

          it('should include key import errors in validation errors', () => {
               component.keyImportError.set('Key import failed');

               expect(component.updateValidationErrors()).toContain('Key import failed');
          });

          it('should trim whitespace when validating encryption keys', () => {
               component.issuerEncryptionKey = `  ${validPublicKey}  `;

               expect(component.issuerEncryptionKeyError()).toBe('');
          });
     });

     describe('Encryption key generation', () => {
          beforeEach(() => {
               setSelectedMpt();
          });

          it('should generate an issuer keypair', () => {
               component.generateEncryptionKey('issuer');

               expect(confidentialKeyStore.generate).toHaveBeenCalledWith('issuer', 'rIssuerAddress', 'MPT123');
               expect(mptStoreService.issuerEncryptionKey()).toBe(validPublicKey);
               expect(component.generatedIssuerPrivateKey()).toBe(validPrivateKey);
               expect(component.keyImportError()).toBe('');
          });

          it('should generate an auditor keypair', () => {
               component.generateEncryptionKey('auditor');

               expect(confidentialKeyStore.generate).toHaveBeenCalledWith('auditor', 'rIssuerAddress', 'MPT123');
               expect(mptStoreService.auditorEncryptionKey()).toBe(validPublicKey);
               expect(component.generatedAuditorPrivateKey()).toBe(validPrivateKey);
               expect(component.keyImportError()).toBe('');
          });

          it('should not generate a keypair when no wallet is selected', () => {
               mptUtil.walletManagerService.getSelectedWallet.and.returnValue(null);

               component.generateEncryptionKey('issuer');

               expect(confidentialKeyStore.generate).not.toHaveBeenCalled();
               expect(component.keyImportError()).toBe('Select a wallet and MPT issuance before generating a confidential keypair.');
          });

          it('should not generate a keypair when no issuance is selected', () => {
               component.onMptSelection(null);

               component.generateEncryptionKey('issuer');

               expect(confidentialKeyStore.generate).not.toHaveBeenCalled();
               expect(component.keyImportError()).toBe('Select a wallet and MPT issuance before generating a confidential keypair.');
          });

          it('should handle issuer key generation errors', () => {
               confidentialKeyStore.generate.and.throwError('Generation failed');

               component.generateEncryptionKey('issuer');

               expect(component.keyImportError()).toBe('Generation failed');
          });

          it('should handle non-Error key generation failures', () => {
               confidentialKeyStore.generate.and.throwValue('failure');

               component.generateEncryptionKey('issuer');

               expect(component.keyImportError()).toBe('Unable to generate confidential keypair.');
          });
     });

     describe('Encryption key import', () => {
          beforeEach(() => {
               setSelectedMpt();
               component.issuerEncryptionKey = validPublicKey;
               component.issuerPrivateKeyInput.set(validPrivateKey);
          });

          it('should import an issuer keypair', async () => {
               await component.importEncryptionKeypair('issuer');

               expect(confidentialKeyStore.import).toHaveBeenCalledWith('issuer', 'rIssuerAddress', 'MPT123', {
                    publicKey: validPublicKey,
                    privateKey: validPrivateKey,
               });
               expect(component.generatedIssuerPrivateKey()).toBe(validPrivateKey);
               expect(component.keyImportError()).toBe('');
          });

          it('should import an auditor keypair', async () => {
               component.auditorEncryptionKey = validPublicKey;
               component.auditorPrivateKeyInput.set(validPrivateKey);

               await component.importEncryptionKeypair('auditor');

               expect(confidentialKeyStore.import).toHaveBeenCalledWith('auditor', 'rIssuerAddress', 'MPT123', {
                    publicKey: validPublicKey,
                    privateKey: validPrivateKey,
               });
               expect(component.generatedAuditorPrivateKey()).toBe(validPrivateKey);
          });

          it('should uppercase the imported private key', async () => {
               const lowerCasePrivateKey = 'a'.repeat(64);
               component.issuerPrivateKeyInput.set(lowerCasePrivateKey);

               await component.importEncryptionKeypair('issuer');

               expect(component.generatedIssuerPrivateKey()).toBe(lowerCasePrivateKey.toUpperCase());
          });

          it('should not import when no wallet is selected', async () => {
               mptUtil.walletManagerService.getSelectedWallet.and.returnValue(null);

               await component.importEncryptionKeypair('issuer');

               expect(confidentialKeyStore.import).not.toHaveBeenCalled();
          });

          it('should not import when no issuance is selected', async () => {
               component.onMptSelection(null);

               await component.importEncryptionKeypair('issuer');

               expect(confidentialKeyStore.import).not.toHaveBeenCalled();
          });

          it('should report import errors', async () => {
               confidentialKeyStore.import.and.returnValue(Promise.reject(new Error('Invalid keypair')));

               await component.importEncryptionKeypair('issuer');

               expect(component.keyImportError()).toBe('Invalid keypair');
          });

          it('should handle non-Error import failures', async () => {
               confidentialKeyStore.import.and.returnValue(Promise.reject('failure'));

               await component.importEncryptionKeypair('issuer');

               expect(component.keyImportError()).toBe('Unable to import confidential keypair.');
          });
     });

     describe('Encryption key storage cleanup', () => {
          beforeEach(() => {
               setSelectedMpt();
          });

          it('should clear a stored issuer keypair when its public key changes', () => {
               confidentialKeyStore.get.and.returnValue({
                    publicKey: validPublicKey,
                    privateKey: validPrivateKey,
               });

               component.generatedIssuerPrivateKey.set(validPrivateKey);
               component.issuerEncryptionKey = `03${'B'.repeat(64)}`;

               expect(confidentialKeyStore.clear).toHaveBeenCalledWith('issuer', 'rIssuerAddress', 'MPT123');
               expect(component.generatedIssuerPrivateKey()).toBe('');
          });

          it('should preserve a stored issuer keypair when its public key is unchanged', () => {
               confidentialKeyStore.get.and.returnValue({
                    publicKey: validPublicKey,
                    privateKey: validPrivateKey,
               });

               component.generatedIssuerPrivateKey.set(validPrivateKey);
               component.issuerEncryptionKey = validPublicKey;

               expect(confidentialKeyStore.clear).not.toHaveBeenCalled();
               expect(component.generatedIssuerPrivateKey()).toBe(validPrivateKey);
          });

          it('should clear a stored auditor keypair when its public key changes', () => {
               confidentialKeyStore.get.and.returnValue({
                    publicKey: validPublicKey,
                    privateKey: validPrivateKey,
               });

               component.generatedAuditorPrivateKey.set(validPrivateKey);
               component.auditorEncryptionKey = `03${'B'.repeat(64)}`;

               expect(confidentialKeyStore.clear).toHaveBeenCalledWith('auditor', 'rIssuerAddress', 'MPT123');
               expect(component.generatedAuditorPrivateKey()).toBe('');
          });

          it('should not clear a keypair when no stored keypair exists', () => {
               confidentialKeyStore.get.and.returnValue(null);

               component.issuerEncryptionKey = validPublicKey;

               expect(confidentialKeyStore.clear).not.toHaveBeenCalled();
          });

          it('should use an empty address when no wallet is selected', () => {
               mptUtil.walletManagerService.getSelectedWallet.and.returnValue(null);
               confidentialKeyStore.get.and.returnValue({
                    publicKey: validPublicKey,
                    privateKey: validPrivateKey,
               });

               component.issuerEncryptionKey = `03${'B'.repeat(64)}`;

               expect(confidentialKeyStore.get).toHaveBeenCalledWith('issuer', '', 'MPT123');
               expect(confidentialKeyStore.clear).toHaveBeenCalledWith('issuer', '', 'MPT123');
          });
     });

     describe('Copy generated private keys', () => {
          it('should copy the generated issuer private key', () => {
               component.generatedIssuerPrivateKey.set(validPrivateKey);

               component.copyGeneratedPrivateKey('issuer');

               expect(copyUtil.copyAndToast).toHaveBeenCalledWith(validPrivateKey, 'issuer confidential private key');
          });

          it('should copy the generated auditor private key', () => {
               component.generatedAuditorPrivateKey.set(validPrivateKey);

               component.copyGeneratedPrivateKey('auditor');

               expect(copyUtil.copyAndToast).toHaveBeenCalledWith(validPrivateKey, 'auditor confidential private key');
          });

          it('should not copy an empty issuer private key', () => {
               component.copyGeneratedPrivateKey('issuer');

               expect(copyUtil.copyAndToast).not.toHaveBeenCalled();
          });

          it('should not copy an empty auditor private key', () => {
               component.copyGeneratedPrivateKey('auditor');

               expect(copyUtil.copyAndToast).not.toHaveBeenCalled();
          });
     });

     describe('Helper toggles', () => {
          it('should toggle asset scale helper', () => {
               component.toggleAssetScaleHelper();
               expect(component.showAssetScaleHelper()).toBeTrue();

               component.toggleAssetScaleHelper();
               expect(component.showAssetScaleHelper()).toBeFalse();
          });

          it('should toggle transfer fee helper', () => {
               component.toggleTransferFeeHelper();
               expect(component.showTransferFeeHelper()).toBeTrue();

               component.toggleTransferFeeHelper();
               expect(component.showTransferFeeHelper()).toBeFalse();
          });

          it('should toggle metadata helper', () => {
               component.toggleMptMetadataHelper();
               expect(component.showMptMetadataHelper()).toBeTrue();

               component.toggleMptMetadataHelper();
               expect(component.showMptMetadataHelper()).toBeFalse();
          });

          it('should toggle maximum token helper', () => {
               component.toggleMaxTokensHelper();
               expect(component.showMaxTokensHelper()).toBeTrue();

               component.toggleMaxTokensHelper();
               expect(component.showMaxTokensHelper()).toBeFalse();
          });

          it('should toggle domain ID helper', () => {
               component.toggleDomainIdHelper();
               expect(component.showDomainIdHelper()).toBeTrue();

               component.toggleDomainIdHelper();
               expect(component.showDomainIdHelper()).toBeFalse();
          });

          it('should toggle optional fields helper', () => {
               component.toggleOptionalFieldsHelper();
               expect(component.showOptionalFieldsHelper()).toBeTrue();

               component.toggleOptionalFieldsHelper();
               expect(component.showOptionalFieldsHelper()).toBeFalse();
          });
     });

     describe('Transaction options validation', () => {
          it('should store options validation state', () => {
               component.onOptionsValidationChange({
                    hasError: true,
                    message: 'Invalid transaction options',
                    errors: ['Invalid fee', 'Invalid sequence'],
               });

               expect((component as any).optionsHasError()).toBeTrue();
               expect((component as any).optionsErrorMsg()).toBe('Invalid transaction options');
               expect((component as any).optionsErrors()).toEqual(['Invalid fee', 'Invalid sequence']);
          });

          it('should clear options validation state when there are no errors', () => {
               component.onOptionsValidationChange({
                    hasError: false,
                    message: '',
                    errors: [],
               });

               expect((component as any).optionsHasError()).toBeFalse();
               expect((component as any).optionsErrorMsg()).toBe('');
               expect((component as any).optionsErrors()).toEqual([]);
          });

          it('should default a missing options message and errors', () => {
               component.onOptionsValidationChange({
                    hasError: false,
                    message: undefined as any,
                    errors: undefined as any,
               });

               expect((component as any).optionsErrorMsg()).toBe('');
               expect((component as any).optionsErrors()).toEqual([]);
          });
     });

     describe('canUpdateMpt', () => {
          beforeEach(() => {
               setSelectedMpt();
          });

          it('should return false when no MPT issuance is selected', () => {
               component.onMptSelection(null);
               mptStoreService.updateCapabilityFlags.set(0x08);

               expect(component.canUpdateMpt()).toBeFalse();
          });

          it('should return false when no update has been selected', () => {
               expect(component.canUpdateMpt()).toBeFalse();
          });

          it('should return true when a capability update is pending', () => {
               mptStoreService.updateCapabilityFlags.set(0x00000008);

               expect(component.canUpdateMpt()).toBeTrue();
          });

          it('should return true when an immutable update is pending', () => {
               mptStoreService.immutableFlags.set(0x00020000);

               expect(component.canUpdateMpt()).toBeTrue();
          });

          it('should return true when metadata updates are enabled and valid', () => {
               component.updateMetadataEnabled = true;
               mptValidator.isMetadataValid.and.returnValue(true);
               viewModel.metadataByteLength.set(100);

               expect(component.canUpdateMpt()).toBeTrue();
          });

          it('should return false when metadata updates are enabled but invalid', () => {
               component.updateMetadataEnabled = true;
               mptValidator.isMetadataValid.and.returnValue(false);

               expect(component.canUpdateMpt()).toBeFalse();
          });

          it('should return false when metadata exceeds the byte limit', () => {
               component.updateMetadataEnabled = true;
               viewModel.metadataByteLength.set(1025);

               expect(component.canUpdateMpt()).toBeFalse();
          });

          it('should return true when transfer fee updates are enabled and valid', () => {
               component.updateTransferFeeEnabled = true;
               mptValidator.isTransferFeeInvalid.and.returnValue(false);

               expect(component.canUpdateMpt()).toBeTrue();
          });

          it('should return false when transfer fee updates are invalid', () => {
               component.updateTransferFeeEnabled = true;
               mptValidator.isTransferFeeInvalid.and.returnValue(true);

               expect(component.canUpdateMpt()).toBeFalse();
          });

          it('should return false when confidential balances are enabled with a nonzero transfer fee', () => {
               component.updateTransferFeeEnabled = true;
               component.transferFee = 500;
               mptStoreService.updateCapabilityFlags.set(0x00000100);

               expect(component.canUpdateMpt()).toBeFalse();
          });

          it('should return false when update validation errors exist', () => {
               component.onMptSearchQueryChange('NOT-FOUND');
               mptStoreService.updateCapabilityFlags.set(0x00000008);

               expect(component.canUpdateMpt()).toBeFalse();
          });

          it('should return false when a selected permissioned domain is invalid', () => {
               permissionedDomainStoreService.domainId.set('INVALID');
               domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);
               mptStoreService.updateCapabilityFlags.set(0x00000008);

               expect(component.canUpdateMpt()).toBeFalse();
          });
     });

     describe('Output effects', () => {
          it('should expose the validation outputs', () => {
               expect(component.canCreateMptChange).toBeDefined();
               expect(component.validationErrorsChange).toBeDefined();
               expect(component.canCreateMptChange.emit).toBeDefined();
               expect(component.validationErrorsChange.emit).toBeDefined();
          });

          it('should emit the current update eligibility and validation errors', () => {
               const canCreateSpy = spyOn(component.canCreateMptChange, 'emit');
               const errorsSpy = spyOn(component.validationErrorsChange, 'emit');

               mptStoreService.mptIssuanceId.set('MPT123');
               mptStoreService.updateCapabilityFlags.set(0x00000008);
               fixture.detectChanges();

               expect(canCreateSpy).toHaveBeenCalled();
               expect(errorsSpy).toHaveBeenCalled();
               expect(canCreateSpy).toHaveBeenCalledWith(true);
          });
     });
});
