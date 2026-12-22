import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';

import { VaultCreateComponent } from './vault-create.component';

import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { MptValidatorService } from '../../../../services/shared/validators/mpt/mpt-validator/mpt-validator.service';
import { TagValidatorService } from '../../../../services/shared/validators/tag-validator/tag-validator.service';
import { TransactionDropdownService } from '../../../../services/transaction-dropdown/transaction-dropdown.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { UriValidatorService } from '../../../../services/shared/validators/uri-validator/uri-validator.service';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { VaultViewModelService } from '../../../../services/vault/vault-view-model/vault-view-model.service';
import { PermissionedDomainStoreService } from '../../../../services/permissioned-domain/permissioned-domain-store/permissioned-domain-store.service';
import { DomainIdValidatorService } from '../../../../services/shared/validators/domain-id-validator/domain-id-validator.service';
import { MptTransactionViewModelService } from '../../../../services/mpt/mpt-transaction-view-model/mpt-transaction-view-model.service';
import { ThemeService } from '../../../../services/utils/theme/theme.service';

describe('VaultCreateComponent', () => {
     let component: VaultCreateComponent;
     let fixture: ComponentFixture<VaultCreateComponent>;

     let vaultStore: any;
     let currencyStore: any;
     let mptStore: any;
     let permissionedDomainStore: any;
     let trustlineCurrencyService: any;
     let trustlineUtilService: any;
     let txUiService: any;
     let vaultViewModelService: any;
     let mptUtilService: any;
     let amountValidatorService: any;
     let mptValidatorService: any;
     let domainIdValidatorService: any;
     let xrplTxOptionsStore: any;

     beforeEach(async () => {
          const amount = signal('');
          const vaultMetaData = signal('');
          const assetScale = signal<number | null>(null);
          const vaultKind = signal<'open' | 'closed'>('open');
          const subscriptionDate = signal('');
          const redemptionDate = signal('');
          const domainId = signal('');
          const destination = signal('');

          const tfVaultPrivate = signal(false);
          const tfVaultShareNonTransferable = signal(false);
          const vaultStrategyFirstComeFirstServe = signal(false);

          vaultStore = {
               amount,
               vaultMetaData,
               assetScale,
               vaultKind,
               subscriptionDate,
               redemptionDate,
               domainId,
               destination,

               tfVaultPrivate,
               tfVaultShareNonTransferable,
               vaultStrategyFirstComeFirstServe,

               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    switch (field) {
                         case 'amount':
                              amount.set(value);
                              break;
                         case 'vaultMetaData':
                              vaultMetaData.set(value);
                              break;
                         case 'assetScale':
                              assetScale.set(value);
                              break;
                         case 'vaultKind':
                              vaultKind.set(value);
                              break;
                         case 'subscriptionDate':
                              subscriptionDate.set(value);
                              break;
                         case 'redemptionDate':
                              redemptionDate.set(value);
                              break;
                         case 'domainId':
                              domainId.set(value);
                              break;
                         case 'destination':
                              destination.set(value);
                              break;
                         case 'tfVaultPrivate':
                              tfVaultPrivate.set(value);
                              break;
                         case 'tfVaultShareNonTransferable':
                              tfVaultShareNonTransferable.set(value);
                              break;
                         case 'vaultStrategyFirstComeFirstServe':
                              vaultStrategyFirstComeFirstServe.set(value);
                              break;
                    }
               }),
          };

          const currency = signal('XRP');
          const issuer = signal('');
          const balance = signal('100');

          currencyStore = {
               currency,
               issuer,
               balance,

               setField: jasmine.createSpy('currencySetField').and.callFake((field: string, value: any) => {
                    if (field === 'currency') currency.set(value);
                    if (field === 'issuer') issuer.set(value);
                    if (field === 'balance') balance.set(value);
               }),
          };

          const mptIssuanceId = signal('');
          const existingMpts = signal<any[]>([]);
          const metaData = signal('');

          mptStore = {
               mptIssuanceId,
               existingMpts,
               metaData,

               setField: jasmine.createSpy('mptSetField').and.callFake((field: string, value: any) => {
                    if (field === 'mptIssuanceId') mptIssuanceId.set(value);
                    if (field === 'existingMpts') existingMpts.set(value);
                    if (field === 'metaData') metaData.set(value);
               }),
          };

          const permissionedDomainId = signal('');

          permissionedDomainStore = {
               domainId: permissionedDomainId,

               setField: jasmine.createSpy('permissionedDomainSetField').and.callFake((field: string, value: any) => {
                    if (field === 'domainId') permissionedDomainId.set(value);
               }),
          };

          trustlineCurrencyService = {
               currencyItems: jasmine.createSpy('currencyItems').and.returnValue([
                    { id: 'XRP', display: 'XRP', secondary: 'Native currency' },
                    { id: 'USD', display: 'USD', secondary: 'rIssuer' },
                    { id: 'EUR', display: 'EUR', secondary: 'rIssuer2' },
               ]),
               issuerItems: jasmine.createSpy('issuerItems').and.returnValue([
                    { id: 'rIssuer', display: 'rIssuer' },
                    { id: 'rIssuer2', display: 'rIssuer2' },
               ]),
               selectCurrency: jasmine.createSpy('selectCurrency').and.callFake((value: string) => currency.set(value)),
               selectIssuer: jasmine.createSpy('selectIssuer').and.callFake((value: string) => issuer.set(value)),
               refreshCurrentBalance: jasmine.createSpy('refreshCurrentBalance').and.resolveTo(undefined),
          };

          trustlineUtilService = {
               loadTrustlines: jasmine.createSpy('loadTrustlines').and.resolveTo(undefined),
          };

          const wantsOptions = signal(true);

          txUiService = {
               wantsOptions,
               toggleOptions: jasmine.createSpy('toggleOptions').and.callFake((value: boolean) => wantsOptions.set(value)),
          };

          const selectedDestinationAddress = signal('');
          const destinationSearchQuery = signal('');

          vaultViewModelService = {
               destinationItems: jasmine.createSpy('destinationItems').and.returnValue([{ id: 'rDestination', display: 'rDestination' }]),
               selectedDestinationItem: jasmine.createSpy('selectedDestinationItem').and.returnValue(null),
               selectedDestinationAddress,
               destinationSearchQuery,
               refreshMpts: jasmine.createSpy('refreshMpts').and.resolveTo(undefined),
          };

          mptUtilService = {
               computeMptItems: jasmine.createSpy('computeMptItems').and.callFake((mpts: any[]) =>
                    (mpts ?? []).map((mpt: any) => ({
                         id: mpt.mpt_issuance_id || mpt.MPTokenIssuanceID || mpt.id,
                         display: mpt.name || mpt.mpt_issuance_id || mpt.MPTokenIssuanceID || mpt.id,
                    }))
               ),
               computeSelectedMptItem: jasmine.createSpy('computeSelectedMptItem').and.callFake((items: any[], id: string) => items.find(item => item.id === id) ?? null),
          };

          amountValidatorService = {
               onAmountInput: jasmine.createSpy('onAmountInput'),
               onAmountBlur: jasmine.createSpy('onAmountBlur'),
               onAmountKeyPress: jasmine.createSpy('onAmountKeyPress'),
          };

          mptValidatorService = {
               getAssetScaleErrorMessage: jasmine.createSpy('getAssetScaleErrorMessage').and.returnValue('Invalid asset scale.'),
          };

          domainIdValidatorService = {
               hasInvalidDomainId: jasmine.createSpy('hasInvalidDomainId').and.returnValue(false),
          };

          xrplTxOptionsStore = {
               isMemoEnabled: jasmine.createSpy('isMemoEnabled').and.returnValue(false),
               useMultiSign: jasmine.createSpy('useMultiSign').and.returnValue(false),
               isRegularKeyAddress: jasmine.createSpy('isRegularKeyAddress').and.returnValue(false),
               isTicket: jasmine.createSpy('isTicket').and.returnValue(false),
               isSimulateEnabled: jasmine.createSpy('isSimulateEnabled').and.returnValue(false),
          };

          await TestBed.configureTestingModule({
               imports: [VaultCreateComponent],
               providers: [
                    { provide: CurrencyStoreService, useValue: currencyStore },
                    { provide: MptStoreService, useValue: mptStore },
                    { provide: MptUtilService, useValue: mptUtilService },
                    { provide: AmountValidatorService, useValue: amountValidatorService },
                    { provide: MptValidatorService, useValue: mptValidatorService },
                    { provide: TagValidatorService, useValue: {} },
                    { provide: TransactionDropdownService, useValue: {} },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: TrustlineCurrencyService, useValue: trustlineCurrencyService },
                    { provide: TrustlineUtilService, useValue: trustlineUtilService },
                    { provide: CopyUtilService, useValue: {} },
                    { provide: UtilsService, useValue: { preventNegative: jasmine.createSpy('preventNegative') } },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStore },
                    { provide: UriValidatorService, useValue: {} },
                    { provide: VaultStoreService, useValue: vaultStore },
                    { provide: VaultViewModelService, useValue: vaultViewModelService },
                    { provide: PermissionedDomainStoreService, useValue: permissionedDomainStore },
                    { provide: DomainIdValidatorService, useValue: domainIdValidatorService },
                    { provide: MptTransactionViewModelService, useValue: {} },
                    {
                         provide: ThemeService,
                         useValue: {
                              darkMode$: of(false),
                              isDark: false,
                         },
                    },
               ],
          })
               .overrideComponent(VaultCreateComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(VaultCreateComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          fixture.destroy();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // -------------------------------------------------------------------------
     // Inputs and outputs
     // -------------------------------------------------------------------------

     it('should initialize input defaults', () => {
          expect(component.wantsOptions()).toBeTrue();
          expect(component.canSubmit()).toBeFalse();
          expect(component.showValidationErrors()).toBeFalse();
          expect(component.currentAddress()).toBe('');
          expect(component.permissionedDomainItems()).toEqual([]);
     });

     it('should emit can-create and validation status from its constructor effect', () => {
          const canCreateSpy = jasmine.createSpy('canCreate');
          const validationSpy = jasmine.createSpy('validationErrors');

          component.canCreateVaultChange.subscribe(canCreateSpy);
          component.validationErrorsChange.subscribe(validationSpy);

          fixture.detectChanges();

          expect(canCreateSpy).toHaveBeenCalledWith(false);
          expect(validationSpy).toHaveBeenCalledWith([]);
     });

     it('should expose permissioned domain items and select the matching domain', () => {
          fixture.componentRef.setInput('permissionedDomainItems', [
               { id: 'domain-1', display: 'Domain One' },
               { id: 'domain-2', display: 'Domain Two' },
          ]);

          fixture.detectChanges();

          expect(component.selectedPermissionedDomainItem()).toBeNull();

          component.domainid = 'domain-2';

          expect(component.selectedPermissionedDomainItem()?.id).toBe('domain-2');
     });

     // -------------------------------------------------------------------------
     // Currency and asset type
     // -------------------------------------------------------------------------

     it('should identify XRP, MPT, and IOU currencies', () => {
          currencyStore.currency.set('XRP');

          expect(component.isXRP()).toBeTrue();
          expect(component.isMPT()).toBeFalse();
          expect(component.isIOU()).toBeFalse();
          expect(component.showIssuer()).toBeFalse();
          expect(component.showAssetScale()).toBeFalse();
          expect(component.showMptSelection()).toBeFalse();

          currencyStore.currency.set('MPT');

          expect(component.isXRP()).toBeFalse();
          expect(component.isMPT()).toBeTrue();
          expect(component.isIOU()).toBeFalse();
          expect(component.showTokenMetadata()).toBeTrue();
          expect(component.showMptFields()).toBeTrue();

          currencyStore.currency.set('USD');

          expect(component.isIOU()).toBeTrue();
          expect(component.showIssuer()).toBeTrue();
          expect(component.showAssetScale()).toBeTrue();
          expect(component.showTokenMetadata()).toBeFalse();
     });

     it('should return currency items and the selected currency item', () => {
          expect(component.currencyItems().length).toBe(3);
          expect(component.selectedCurrencyItem()?.id).toBe('XRP');

          currencyStore.currency.set('USD');

          expect(component.selectedCurrencyItem()?.id).toBe('USD');

          currencyStore.currency.set('UNKNOWN');

          expect(component.selectedCurrencyItem()).toBeNull();
     });

     it('should select a currency and refresh trustlines and balance for non-MPT currencies', async () => {
          await component.onCurrencySelected({ id: 'USD', display: 'USD' });

          expect(trustlineCurrencyService.selectCurrency).toHaveBeenCalledWith('USD');
          expect(trustlineUtilService.loadTrustlines).toHaveBeenCalledWith(false);
          expect(trustlineCurrencyService.refreshCurrentBalance).toHaveBeenCalled();
          expect(currencyStore.currency()).toBe('USD');
     });

     it('should refresh MPTs when selecting MPT currency', async () => {
          await component.onCurrencySelected({ id: 'MPT', display: 'MPT' });

          expect(trustlineCurrencyService.selectCurrency).toHaveBeenCalledWith('MPT');
          expect(vaultViewModelService.refreshMpts).toHaveBeenCalled();
          expect(trustlineUtilService.loadTrustlines).not.toHaveBeenCalled();
     });

     it('should reset currency search state when clearing the currency selection', async () => {
          component.handleCurrencySearchQueryChange('missing');

          await component.onCurrencySelected(null);

          expect(trustlineCurrencyService.selectCurrency).toHaveBeenCalledWith('XRP');
          expect(component.validationErrorMessages()).not.toContain('No matching currency found.');
     });

     it('should return issuer items and the selected issuer item', () => {
          expect(component.issuerItems().length).toBe(2);
          expect(component.selectedIssuerItem()).toBeNull();

          currencyStore.issuer.set('rIssuer');

          expect(component.selectedIssuerItem()?.id).toBe('rIssuer');

          currencyStore.issuer.set('rUnknown');

          expect(component.selectedIssuerItem()).toBeNull();
     });

     it('should select an issuer and refresh trustlines and balance', async () => {
          currencyStore.currency.set('USD');

          await component.onIssuerSelected({ id: 'rIssuer', display: 'rIssuer' });

          expect(trustlineCurrencyService.selectIssuer).toHaveBeenCalledWith('rIssuer');
          expect(trustlineUtilService.loadTrustlines).toHaveBeenCalledWith(false);
          expect(trustlineCurrencyService.refreshCurrentBalance).toHaveBeenCalled();
          expect(currencyStore.issuer()).toBe('rIssuer');
     });

     it('should not refresh trustlines when clearing the issuer selection', async () => {
          currencyStore.currency.set('USD');

          await component.onIssuerSelected(null);

          expect(trustlineCurrencyService.selectIssuer).toHaveBeenCalledWith('');
          expect(trustlineUtilService.loadTrustlines).not.toHaveBeenCalled();
     });

     // -------------------------------------------------------------------------
     // Currency, issuer, MPT, and domain search
     // -------------------------------------------------------------------------

     it('should track currency search queries and validation', () => {
          component.handleCurrencySearchQueryChange('  missing  ');
          component.onCurrencySearchValidationChange(false);

          expect(component.validationErrorMessages()).toContain('No matching currency found.');

          component.handleCurrencySearchQueryChange(' USD ');
          component.onCurrencySearchValidationChange(true);

          expect(component.validationErrorMessages()).not.toContain('No matching currency found.');
     });

     it('should validate issuer search queries', () => {
          component.handleIssuerSearchQueryChange('not-an-address');
          component.onIssuerSearchValidationChange(true);

          expect(component.validationErrorMessages()).toContain('No matching issuer found.');

          component.handleIssuerSearchQueryChange('');
          expect(component.validationErrorMessages()).not.toContain('No matching issuer found.');
     });

     it('should track MPT search queries and validation', () => {
          mptStore.existingMpts.set([{ mpt_issuance_id: 'MPT123', name: 'Test MPT' }]);

          component.handleMptSearchQueryChange('missing');

          expect(component.validationErrorMessages()).toContain('No matching MPT found.');

          component.handleMptSearchQueryChange('MPT123');
          component.onMptSearchValidationChange(true);

          expect(component.validationErrorMessages()).not.toContain('No matching MPT found.');
     });

     it('should track permissioned domain search queries and validation', () => {
          fixture.componentRef.setInput('permissionedDomainItems', [{ id: 'domain-1', display: 'Domain One' }]);

          component.handlePermissionedDomainSearchQueryChange('missing');

          expect(component.validationErrorMessages()).toContain('No matching Permissioned Domain found.');

          component.handlePermissionedDomainSearchQueryChange('domain-1');
          component.onPermissionedDomainSearchValidationChange(true);

          expect(component.validationErrorMessages()).not.toContain('No matching Permissioned Domain found.');
     });

     it('should clear currency, issuer, MPT, and domain search state when their selections are cleared', async () => {
          component.handleCurrencySearchQueryChange('missing');
          await component.onCurrencySelected(null);

          component.handleIssuerSearchQueryChange('missing');
          await component.onIssuerSelected(null);

          component.handleMptSearchQueryChange('missing');
          component.selectedMPT(null);

          component.handlePermissionedDomainSearchQueryChange('missing');
          component.onPermissionedDomainSelected(null);

          expect(component.validationErrorMessages()).toEqual([]);
     });

     // -------------------------------------------------------------------------
     // MPT selection and metadata
     // -------------------------------------------------------------------------

     it('should compute MPT items and the selected MPT item', () => {
          mptStore.existingMpts.set([
               { mpt_issuance_id: 'MPT123', name: 'Test MPT' },
               { mpt_issuance_id: 'MPT456', name: 'Another MPT' },
          ]);

          mptStore.mptIssuanceId.set('MPT123');

          expect(component.mptItems().length).toBe(2);
          expect(component.selectedMptItem()?.id).toBe('MPT123');
     });

     it('should return null when there is no selected MPT issuance ID', () => {
          mptStore.mptIssuanceId.set('');

          expect(component.selectedMptItem()).toBeNull();
     });

     it('should set and clear the selected MPT issuance ID', () => {
          component.selectedMPT({ id: 'MPT123', display: 'Test MPT' });

          expect(mptStore.mptIssuanceId()).toBe('MPT123');

          component.selectedMPT(null);

          expect(mptStore.mptIssuanceId()).toBe('');
     });

     it('should clear the MPT issuance ID when onMptSelection receives an empty item', () => {
          mptStore.mptIssuanceId.set('MPT123');

          component.onMptSelection(null);

          expect(mptStore.mptIssuanceId()).toBe('');
     });

     it('should find selected MPT metadata using the issuance ID', () => {
          mptStore.mptIssuanceId.set('MPT123');
          mptStore.existingMpts.set([
               {
                    mpt_issuance_id: 'MPT123',
                    MPTokenMetadata: { name: 'Test Vault Token' },
               },
          ]);

          expect(component.selectedMptMetadata()).toEqual({ name: 'Test Vault Token' });
          expect(component.selectedMptMetadataLength()).toBeGreaterThan(0);
     });

     it('should support alternate MPT issuance ID property names', () => {
          mptStore.mptIssuanceId.set('MPT123');
          mptStore.existingMpts.set([
               {
                    MPTokenIssuanceID: 'MPT123',
                    MPTokenMetadata: { name: 'Test Token' },
               },
          ]);

          expect(component.selectedMptMetadata()).toEqual({ name: 'Test Token' });

          mptStore.existingMpts.set([
               {
                    id: 'MPT123',
                    MPTokenMetadata: { name: 'Another Token' },
               },
          ]);

          expect(component.selectedMptMetadata()).toEqual({ name: 'Another Token' });
     });

     it('should parse JSON MPT metadata', () => {
          mptStore.mptIssuanceId.set('MPT123');
          mptStore.existingMpts.set([
               {
                    mpt_issuance_id: 'MPT123',
                    MPTokenMetadata: '{"name":"Vault","version":1}',
               },
          ]);

          expect(component.selectedMptMetadata()).toEqual({
               name: 'Vault',
               version: 1,
          });
     });

     it('should return the original string when MPT metadata contains invalid JSON', () => {
          mptStore.mptIssuanceId.set('MPT123');
          mptStore.existingMpts.set([
               {
                    mpt_issuance_id: 'MPT123',
                    MPTokenMetadata: '{"name":',
               },
          ]);

          expect(component.selectedMptMetadata()).toBe('{"name":');
     });

     it('should return plain-text MPT metadata unchanged', () => {
          mptStore.mptIssuanceId.set('MPT123');
          mptStore.existingMpts.set([
               {
                    mpt_issuance_id: 'MPT123',
                    MPTokenMetadata: 'plain metadata',
               },
          ]);

          expect(component.selectedMptMetadata()).toBe('plain metadata');
     });

     it('should ignore empty and N/A MPT metadata', () => {
          mptStore.mptIssuanceId.set('MPT123');

          mptStore.existingMpts.set([{ mpt_issuance_id: 'MPT123', MPTokenMetadata: 'N/A' }]);

          expect(component.selectedMptMetadata()).toBeNull();

          mptStore.existingMpts.set([{ mpt_issuance_id: 'MPT123', MPTokenMetadata: '   ' }]);

          expect(component.selectedMptMetadata()).toBeNull();
     });

     it('should return null when the selected MPT has no metadata', () => {
          mptStore.mptIssuanceId.set('MPT123');
          mptStore.existingMpts.set([{ mpt_issuance_id: 'MPT123' }]);

          expect(component.selectedMptMetadata()).toBeNull();
          expect(component.selectedMptMetadataLength()).toBe(0);
     });

     // -------------------------------------------------------------------------
     // Amount and asset scale
     // -------------------------------------------------------------------------

     it('should get and set the maximum asset amount', () => {
          component.amount = '10.5';

          expect(vaultStore.amount()).toBe('10.5');
          expect(component.amount).toBe('10.5');
     });

     it('should validate maximum asset amounts', () => {
          vaultStore.amount.set('');

          expect(component.isMaximumAmountInvalid()).toBeTrue();

          vaultStore.amount.set('10');

          expect(component.isMaximumAmountInvalid()).toBeFalse();

          vaultStore.amount.set('0');

          expect(component.isMaximumAmountInvalid()).toBeFalse();

          vaultStore.amount.set('.5');

          expect(component.isMaximumAmountInvalid()).toBeFalse();

          vaultStore.amount.set('10.');

          expect(component.isMaximumAmountInvalid()).toBeFalse();
     });

     it('should reject negative, non-numeric, and unsupported maximum amounts', () => {
          vaultStore.amount.set('-1');
          expect(component.isMaximumAmountInvalid()).toBeTrue();

          vaultStore.amount.set('abc');
          expect(component.isMaximumAmountInvalid()).toBeTrue();

          vaultStore.amount.set('1.2.3');
          expect(component.isMaximumAmountInvalid()).toBeTrue();

          vaultStore.amount.set('Infinity');
          expect(component.isMaximumAmountInvalid()).toBeTrue();

          vaultStore.amount.set('999999999999999999999999999999');
          expect(component.isMaximumAmountInvalid()).toBeTrue();
     });

     it('should get and set asset scale', () => {
          component.assetScale = 6;

          expect(component.assetScale).toBe(6);
          expect(vaultStore.assetScale()).toBe(6);
     });

     it('should accept asset scales from 0 through 15', () => {
          component.assetScale = 0;
          expect(component.isVaultAssetScaleInvalid()).toBeFalse();

          component.assetScale = 6;
          expect(component.isVaultAssetScaleInvalid()).toBeFalse();

          component.assetScale = 15;
          expect(component.isVaultAssetScaleInvalid()).toBeFalse();
     });

     it('should reject asset scales outside the supported range', () => {
          component.assetScale = -1;
          expect(component.isVaultAssetScaleInvalid()).toBeTrue();

          component.assetScale = 16;
          expect(component.isVaultAssetScaleInvalid()).toBeTrue();

          component.assetScale = 2.5;
          expect(component.isVaultAssetScaleInvalid()).toBeTrue();
     });

     it('should treat an unset asset scale as valid', () => {
          component.clearField('assetScale');

          expect(component.assetScale).toBeNull();
          expect(component.isVaultAssetScaleInvalid()).toBeFalse();
     });

     it('should set asset scale presets', () => {
          component.setPresetAssetScale(9);

          expect(vaultStore.assetScale()).toBe(9);
     });

     // -------------------------------------------------------------------------
     // Vault metadata
     // -------------------------------------------------------------------------

     it('should get and set vault metadata', () => {
          component.vaultMetaData = '{"name":"Vault"}';

          expect(component.vaultMetaData).toBe('{"name":"Vault"}');
          expect(vaultStore.vaultMetaData()).toBe('{"name":"Vault"}');
     });

     it('should calculate vault metadata byte length', () => {
          component.vaultMetaData = 'metadata';

          expect(component.vaultMetadataByteLength()).toBe(8);
     });

     it('should calculate metadata length using UTF-8 bytes', () => {
          component.vaultMetaData = 'é';

          expect(component.vaultMetadataByteLength()).toBe(2);
     });

     it('should accept vault metadata up to 256 bytes', () => {
          component.vaultMetaData = 'a'.repeat(256);

          expect(component.vaultMetadataByteLength()).toBe(256);
          expect(component.vaultMetadataError()).toBe('');
     });

     it('should reject vault metadata exceeding 256 bytes', () => {
          component.vaultMetaData = 'a'.repeat(257);

          expect(component.vaultMetadataError()).toContain('256 byte limit');
          expect(component.vaultMetadataError()).toContain('257 bytes');
     });

     it('should return no metadata error for empty metadata', () => {
          component.vaultMetaData = '';

          expect(component.vaultMetadataByteLength()).toBe(0);
          expect(component.vaultMetadataError()).toBe('');
     });

     // -------------------------------------------------------------------------
     // Domain ID and MPT metadata setters
     // -------------------------------------------------------------------------

     it('should get and set the domain ID in both stores', () => {
          component.domainid = 'AABBCCDD';

          expect(component.domainid).toBe('AABBCCDD');
          expect(permissionedDomainStore.domainId()).toBe('AABBCCDD');
          expect(vaultStore.domainId()).toBe('AABBCCDD');
     });

     it('should clear the domain ID when no permissioned domain is selected', () => {
          component.domainid = 'AABBCCDD';

          component.onPermissionedDomainSelected(null);

          expect(component.domainid).toBe('');
          expect(vaultStore.domainId()).toBe('');
          expect(permissionedDomainStore.domainId()).toBe('');
     });

     it('should set MPT metadata', () => {
          component.metaData = '{"name":"Token"}';

          expect(component.metaData).toBe('{"name":"Token"}');
          expect(mptStore.metaData()).toBe('{"name":"Token"}');
     });

     it('should trim MPT metadata when it changes', () => {
          component.onMetadataChanged('  {"name":"Token"}  ');

          expect(mptStore.metaData()).toBe('{"name":"Token"}');
     });

     // -------------------------------------------------------------------------
     // Destination handling
     // -------------------------------------------------------------------------

     it('should return destination items and selected destination information', () => {
          expect(component.destinationItems()).toEqual([{ id: 'rDestination', display: 'rDestination', secondary: 'rDestination', isCurrentAccount: false }]);

          expect(component.selectedDestinationItem()).toBeNull();
          expect(component.destinationSearchQuery()).toBe('');
     });

     it('should update destination search query', () => {
          component.handleSearchQueryChange('rDestination');

          expect(vaultViewModelService.destinationSearchQuery()).toBe('rDestination');
     });

     it('should set the selected destination in the view model and vault store', () => {
          component.handleDestinationChange({
               id: 'rDestination',
               display: 'Destination',
          });

          expect(vaultViewModelService.selectedDestinationAddress()).toBe('rDestination');
          expect(vaultStore.destination()).toBe('rDestination');
     });

     it('should clear the selected destination when given null', () => {
          component.handleDestinationChange({
               id: 'rDestination',
               display: 'Destination',
          });

          component.handleDestinationChange(null);

          expect(vaultViewModelService.selectedDestinationAddress()).toBe('');
          expect(vaultStore.destination()).toBe('');
     });

     it('should update destination validation state', () => {
          component.onDestinationValidationChange(true);

          expect(component.isDestinationValid()).toBeTrue();

          component.onDestinationValidationChange(false);

          expect(component.isDestinationValid()).toBeFalse();
     });

     // -------------------------------------------------------------------------
     // Vault flags
     // -------------------------------------------------------------------------

     it('should enable Vault Private when selected', () => {
          component.selectFlag('tfVaultPrivate');

          expect(vaultStore.tfVaultPrivate()).toBeTrue();
          expect(vaultStore.tfVaultShareNonTransferable()).toBeFalse();
     });

     it('should disable Vault Private when selected a second time', () => {
          component.selectFlag('tfVaultPrivate');
          component.selectFlag('tfVaultPrivate');

          expect(vaultStore.tfVaultPrivate()).toBeFalse();
          expect(vaultStore.tfVaultShareNonTransferable()).toBeFalse();
     });

     it('should enable Share Non Transferable and disable Vault Private', () => {
          component.selectFlag('tfVaultPrivate');
          component.selectFlag('tfVaultShareNonTransferable');

          expect(vaultStore.tfVaultPrivate()).toBeFalse();
          expect(vaultStore.tfVaultShareNonTransferable()).toBeTrue();
     });

     it('should disable Share Non Transferable when selected a second time', () => {
          component.selectFlag('tfVaultShareNonTransferable');
          component.selectFlag('tfVaultShareNonTransferable');

          expect(vaultStore.tfVaultPrivate()).toBeFalse();
          expect(vaultStore.tfVaultShareNonTransferable()).toBeFalse();
     });

     it('should toggle First Come First Serve independently', () => {
          component.selectFlag('vaultStrategyFirstComeFirstServe');

          expect(vaultStore.vaultStrategyFirstComeFirstServe()).toBeTrue();
          expect(vaultStore.tfVaultPrivate()).toBeFalse();
          expect(vaultStore.tfVaultShareNonTransferable()).toBeFalse();

          component.selectFlag('vaultStrategyFirstComeFirstServe');

          expect(vaultStore.vaultStrategyFirstComeFirstServe()).toBeFalse();
     });

     // -------------------------------------------------------------------------
     // Vault type and expiration dates
     // -------------------------------------------------------------------------

     it('should change the vault kind', () => {
          component.onVaultKindChange('closed');

          expect(vaultStore.vaultKind()).toBe('closed');
     });

     it('should initialize subscription and redemption dates when switching to closed-ended', () => {
          vaultStore.subscriptionDate.set('');
          vaultStore.redemptionDate.set('');

          component.onVaultKindChange('closed');

          expect(vaultStore.subscriptionDate()).not.toBe('');
          expect(vaultStore.redemptionDate()).not.toBe('');

          expect(new Date(vaultStore.subscriptionDate()).getTime()).toBeGreaterThan(Date.now());
          expect(new Date(vaultStore.redemptionDate()).getTime()).toBeGreaterThan(new Date(vaultStore.subscriptionDate()).getTime());
     });

     it('should preserve existing dates when switching to closed-ended', () => {
          const subscription = '2027-01-01T10:00';
          const redemption = '2027-01-01T11:00';

          vaultStore.subscriptionDate.set(subscription);
          vaultStore.redemptionDate.set(redemption);

          component.onVaultKindChange('closed');

          expect(vaultStore.subscriptionDate()).toBe(subscription);
          expect(vaultStore.redemptionDate()).toBe(redemption);
     });

     it('should not initialize dates when switching to open-ended', () => {
          vaultStore.subscriptionDate.set('');
          vaultStore.redemptionDate.set('');

          component.onVaultKindChange('open');

          expect(vaultStore.vaultKind()).toBe('open');
          expect(vaultStore.subscriptionDate()).toBe('');
          expect(vaultStore.redemptionDate()).toBe('');
     });

     it('should set subscription and redemption dates through their callbacks', () => {
          component.setSubscriptionDate('2027-01-01T10:00');
          component.setRedemptionDate('2027-01-01T12:00');

          expect(vaultStore.subscriptionDate()).toBe('2027-01-01T10:00');
          expect(vaultStore.redemptionDate()).toBe('2027-01-01T12:00');
     });

     it('should not require dates for open-ended vaults', () => {
          vaultStore.vaultKind.set('open');
          vaultStore.subscriptionDate.set('');
          vaultStore.redemptionDate.set('');

          expect(component.subscriptionDateError()).toBe('');
          expect(component.redemptionDateError()).toBe('');
     });

     it('should require a subscription date for closed-ended vaults', () => {
          vaultStore.vaultKind.set('closed');
          vaultStore.subscriptionDate.set('');

          expect(component.subscriptionDateError()).toBe('Subscription Date is required for closed-ended vaults.');
     });

     it('should require a redemption date for closed-ended vaults', () => {
          vaultStore.vaultKind.set('closed');
          vaultStore.redemptionDate.set('');

          expect(component.redemptionDateError()).toBe('Redemption Date is required for closed-ended vaults.');
     });

     it('should reject subscription dates in the past', () => {
          vaultStore.vaultKind.set('closed');
          vaultStore.subscriptionDate.set('2020-01-01T00:00');

          expect(component.subscriptionDateError()).toBe('Subscription Date must be a future date/time.');
     });

     it('should reject redemption dates in the past', () => {
          vaultStore.vaultKind.set('closed');
          vaultStore.redemptionDate.set('2020-01-01T00:00');

          expect(component.redemptionDateError()).toBe('Redemption Date must be a future date/time.');
     });

     it('should require redemption to be at least three minutes after subscription', () => {
          const subscription = new Date(Date.now() + 10 * 60 * 1000);
          const redemption = new Date(subscription.getTime() + 2 * 60 * 1000);

          vaultStore.vaultKind.set('closed');
          vaultStore.subscriptionDate.set(subscription.toISOString());
          vaultStore.redemptionDate.set(redemption.toISOString());

          expect(component.redemptionDateError()).toBe('Redemption Date must be at least 3 minutes after the Subscription Date.');
     });

     it('should accept valid closed-ended dates with the required interval', () => {
          const subscription = new Date(Date.now() + 10 * 60 * 1000);
          const redemption = new Date(subscription.getTime() + 3 * 60 * 1000);

          vaultStore.vaultKind.set('closed');
          vaultStore.subscriptionDate.set(subscription.toISOString());
          vaultStore.redemptionDate.set(redemption.toISOString());

          expect(component.subscriptionDateError()).toBe('');
          expect(component.redemptionDateError()).toBe('');
     });

     // -------------------------------------------------------------------------
     // Transaction options
     // -------------------------------------------------------------------------

     it('should toggle transaction options through the UI service', () => {
          component.onOptionsToggled(false);

          expect(txUiService.wantsOptions()).toBeFalse();
          expect(txUiService.toggleOptions).toHaveBeenCalledWith(false);
     });

     it('should emit the optionsToggled output', () => {
          const optionsSpy = jasmine.createSpy('optionsToggled');

          component.optionsToggled.subscribe(optionsSpy);

          component.onOptionsToggled(false);

          expect(optionsSpy).toHaveBeenCalledWith(false);
     });

     it('should store transaction option validation errors', () => {
          component.onOptionsValidationChange({
               hasError: true,
               message: 'Invalid transaction options',
               errors: ['Invalid memo', 'Invalid ticket'],
          });

          expect(component.canCreateVault()).toBeFalse();
     });

     it('should allow vault creation when options are disabled despite option errors', () => {
          component.onOptionsValidationChange({
               hasError: true,
               message: 'Invalid transaction options',
               errors: ['Invalid memo'],
          });

          txUiService.toggleOptions(false);

          vaultStore.amount.set('10');

          expect(component.canCreateVault()).toBeTrue();
     });

     it('should include option errors in validation messages when options are enabled', () => {
          component.onOptionsValidationChange({
               hasError: true,
               message: 'Invalid transaction options',
               errors: ['Invalid memo', 'Invalid ticket'],
          });

          fixture.componentRef.setInput('showValidationErrors', true);
          vaultStore.amount.set('10');

          expect(component.validationErrorMessages()).toContain('Invalid memo');
          expect(component.validationErrorMessages()).toContain('Invalid ticket');
     });

     it('should report whether any XRPL transaction option is enabled', () => {
          expect(component.hasAnyOptionEnabled()).toBeFalse();

          xrplTxOptionsStore.isMemoEnabled.and.returnValue(true);

          expect(component.hasAnyOptionEnabled()).toBeTrue();
     });

     // -------------------------------------------------------------------------
     // Maximum amount and vault creation validation
     // -------------------------------------------------------------------------

     it('should require a maximum asset amount when validation is displayed', () => {
          vaultStore.amount.set('');

          fixture.componentRef.setInput('showValidationErrors', true);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain('Maximum asset amount is required.');
     });

     it('should report an invalid maximum asset amount when validation is displayed', () => {
          vaultStore.amount.set('-1');

          fixture.componentRef.setInput('showValidationErrors', true);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain(jasmine.stringMatching('Maximum asset amount must be between 0 and'));
     });

     it('should not include required-field errors before validation is displayed', () => {
          vaultStore.amount.set('');

          fixture.componentRef.setInput('showValidationErrors', false);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).not.toContain('Maximum asset amount is required.');
     });

     it('should prevent vault creation when the amount is invalid', () => {
          vaultStore.amount.set('-1');

          expect(component.canCreateVault()).toBeFalse();
     });

     it('should allow vault creation with a valid XRP amount', () => {
          currencyStore.currency.set('XRP');
          vaultStore.amount.set('10');

          expect(component.canCreateVault()).toBeTrue();
     });

     it('should prevent vault creation when an MPT issuance has not been selected', () => {
          currencyStore.currency.set('MPT');
          vaultStore.amount.set('10');
          mptStore.mptIssuanceId.set('');

          expect(component.canCreateVault()).toBeFalse();
     });

     it('should allow vault creation when an MPT issuance is selected', () => {
          currencyStore.currency.set('MPT');
          vaultStore.amount.set('10');
          mptStore.mptIssuanceId.set('MPT123');

          expect(component.canCreateVault()).toBeTrue();
     });

     it('should prevent vault creation when an IOU issuer is missing', () => {
          currencyStore.currency.set('USD');
          currencyStore.issuer.set('');
          vaultStore.amount.set('10');

          expect(component.canCreateVault()).toBeFalse();
     });

     it('should allow vault creation when an IOU issuer is selected', () => {
          currencyStore.currency.set('USD');
          currencyStore.issuer.set('rIssuer');
          vaultStore.amount.set('10');

          expect(component.canCreateVault()).toBeTrue();
     });

     it('should prevent vault creation when asset scale is invalid', () => {
          currencyStore.currency.set('USD');
          currencyStore.issuer.set('rIssuer');
          vaultStore.amount.set('10');
          vaultStore.assetScale.set(16);

          expect(component.canCreateVault()).toBeFalse();
     });

     it('should prevent vault creation when the domain ID is invalid', () => {
          vaultStore.amount.set('10');
          domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);

          expect(component.canCreateVault()).toBeFalse();
     });

     it('should prevent vault creation when metadata exceeds the limit', () => {
          vaultStore.amount.set('10');
          vaultStore.vaultMetaData.set('a'.repeat(257));

          expect(component.canCreateVault()).toBeFalse();
     });

     it('should prevent vault creation when closed-ended dates are invalid', () => {
          vaultStore.amount.set('10');
          vaultStore.vaultKind.set('closed');
          vaultStore.subscriptionDate.set('');
          vaultStore.redemptionDate.set('');

          expect(component.canCreateVault()).toBeFalse();
     });

     it('should allow vault creation with valid closed-ended dates', () => {
          const subscription = new Date(Date.now() + 10 * 60 * 1000);
          const redemption = new Date(subscription.getTime() + 3 * 60 * 1000);

          vaultStore.amount.set('10');
          vaultStore.vaultKind.set('closed');
          vaultStore.subscriptionDate.set(subscription.toISOString());
          vaultStore.redemptionDate.set(redemption.toISOString());

          expect(component.canCreateVault()).toBeTrue();
     });

     // -------------------------------------------------------------------------
     // Validation messages
     // -------------------------------------------------------------------------

     it('should include the missing MPT issuance validation message', () => {
          currencyStore.currency.set('MPT');
          mptStore.mptIssuanceId.set('');
          vaultStore.amount.set('10');

          fixture.componentRef.setInput('showValidationErrors', true);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain('Select an MPT issuance.');
     });

     it('should include the missing issuer validation message', () => {
          currencyStore.currency.set('USD');
          currencyStore.issuer.set('');
          vaultStore.amount.set('10');

          fixture.componentRef.setInput('showValidationErrors', true);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain('Select an issuer for the issued currency.');
     });

     it('should include the invalid asset scale validation message', () => {
          currencyStore.currency.set('USD');
          currencyStore.issuer.set('rIssuer');
          vaultStore.amount.set('10');
          vaultStore.assetScale.set(16);

          fixture.componentRef.setInput('showValidationErrors', true);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain('Asset Scale must be a whole number between 0 and 15.');
     });

     it('should include the invalid domain ID validation message', () => {
          vaultStore.amount.set('10');
          domainIdValidatorService.hasInvalidDomainId.and.returnValue(true);

          fixture.componentRef.setInput('showValidationErrors', true);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain('Domain ID must contain an even number of hexadecimal characters.');
     });

     it('should include the vault metadata validation message', () => {
          vaultStore.amount.set('10');
          vaultStore.vaultMetaData.set('a'.repeat(257));

          fixture.componentRef.setInput('showValidationErrors', true);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain(jasmine.stringMatching('Vault metadata exceeds the 256 byte limit'));
     });

     it('should include subscription and redemption date errors for closed-ended vaults', () => {
          vaultStore.amount.set('10');
          vaultStore.vaultKind.set('closed');
          vaultStore.subscriptionDate.set('');
          vaultStore.redemptionDate.set('');

          fixture.componentRef.setInput('showValidationErrors', true);
          fixture.detectChanges();

          expect(component.validationErrorMessages()).toContain('Subscription Date is required for closed-ended vaults.');
          expect(component.validationErrorMessages()).toContain('Redemption Date is required for closed-ended vaults.');
     });

     it('should update hasValidationErrors based on validation messages', () => {
          expect(component.hasValidationErrors()).toBeFalse();

          component.handleCurrencySearchQueryChange('missing');

          expect(component.hasValidationErrors()).toBeTrue();

          component.handleCurrencySearchQueryChange('');

          expect(component.hasValidationErrors()).toBeFalse();
     });

     // -------------------------------------------------------------------------
     // Focus and helpers
     // -------------------------------------------------------------------------

     it('should select the input when onFocus is called', () => {
          const input = document.createElement('input');
          spyOn(input, 'select');

          component.onFocus({ target: input } as any);

          expect(input.select).toHaveBeenCalled();
     });

     it('should toggle the currency code helper', () => {
          component.toggleCurrencyCodeHelper();
          expect(component.showEscrowCurrencyCodeHelper()).toBeTrue();

          component.toggleCurrencyCodeHelper();
          expect(component.showEscrowCurrencyCodeHelper()).toBeFalse();
     });

     it('should toggle the amount helper', () => {
          component.toggleAmountHelper();
          expect(component.showEscrowAmountHelper()).toBeTrue();

          component.toggleAmountHelper();
          expect(component.showEscrowAmountHelper()).toBeFalse();
     });

     it('should toggle the issuer helper', () => {
          component.toggleIssuerHelper();
          expect(component.showEscrowIssuerHelper()).toBeTrue();

          component.toggleIssuerHelper();
          expect(component.showEscrowIssuerHelper()).toBeFalse();
     });

     it('should toggle the MPT helper', () => {
          component.toggleMptHelper();
          expect(component.showEscrowMptHelper()).toBeTrue();

          component.toggleMptHelper();
          expect(component.showEscrowMptHelper()).toBeFalse();
     });

     it('should toggle the destination helper', () => {
          component.toggleDestinationHelper();
          expect(component.showEscrowDestinationHelper()).toBeTrue();

          component.toggleDestinationHelper();
          expect(component.showEscrowDestinationHelper()).toBeFalse();
     });

     it('should toggle the destination tag helper', () => {
          component.toggleDestinationTagHelper();
          expect(component.showEscrowDestTagHelper()).toBeTrue();

          component.toggleDestinationTagHelper();
          expect(component.showEscrowDestTagHelper()).toBeFalse();
     });

     it('should toggle the condition helper', () => {
          component.toggleConditionHelper();
          expect(component.showEscrowConditionHelper()).toBeTrue();

          component.toggleConditionHelper();
          expect(component.showEscrowConditionHelper()).toBeFalse();
     });

     it('should toggle the fulfillment helper', () => {
          component.toggleFulfillmentHelper();
          expect(component.showEscrowFulfillmentHelper()).toBeTrue();

          component.toggleFulfillmentHelper();
          expect(component.showEscrowFulfillmentHelper()).toBeFalse();
     });

     it('should toggle the URI helper', () => {
          component.toggleUriHelper();
          expect(component.showUriHelper()).toBeTrue();

          component.toggleUriHelper();
          expect(component.showUriHelper()).toBeFalse();
     });

     it('should toggle the optional fields helper', () => {
          component.toggleOptionalFieldsHelper();
          expect(component.showOptionalFieldsHelper()).toBeTrue();

          component.toggleOptionalFieldsHelper();
          expect(component.showOptionalFieldsHelper()).toBeFalse();
     });

     it('should toggle the asset scale helper', () => {
          component.toggleAssetScaleHelper();
          expect(component.showAssetScaleHelper()).toBeTrue();

          component.toggleAssetScaleHelper();
          expect(component.showAssetScaleHelper()).toBeFalse();
     });

     it('should toggle the MPT metadata helper', () => {
          component.toggleMptMetadataHelper();
          expect(component.showMptMetadataHelper()).toBeTrue();

          component.toggleMptMetadataHelper();
          expect(component.showMptMetadataHelper()).toBeFalse();
     });

     it('should expose the asset scale presets and helper item collections', () => {
          expect(component.assetScalePresets).toEqual(jasmine.any(Array));
          expect(component.escrowCurrencyCodeHelperItems).toEqual(jasmine.any(Array));
          expect(component.escrowAmountHelperItems).toEqual(jasmine.any(Array));
          expect(component.escrowIssuerHelperItems).toEqual(jasmine.any(Array));
          expect(component.escrowMptHelperItems).toEqual(jasmine.any(Array));
          expect(component.assetScaleHelperItems).toEqual(jasmine.any(Array));
          expect(component.optionalFieldsHelperItems).toEqual(jasmine.any(Array));
     });

     it('should expose theme state from ThemeService', () => {
          expect(component.isDarkTheme()).toBeFalse();
     });

     it('should reset validation state without throwing', () => {
          expect(() => component.resetValidationState()).not.toThrow();
     });
});
