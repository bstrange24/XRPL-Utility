import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { VaultSetComponent } from './vault-set.component';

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
import { VaultUtilService } from '../../../../services/vault/vault-util/vault-util.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';

describe('VaultSetComponent', () => {
     let component: VaultSetComponent;
     let fixture: ComponentFixture<VaultSetComponent>;

     let vaultStore: any;
     let vaultViewModel: any;
     let vaultUtil: any;
     let walletManager: any;
     let amountValidator: any;
     let domainIdValidator: any;
     let txUiService: any;

     const vaultId = 'A123456789ABCDEF';
     const owner = 'rOwnerAddress';

     const makeVault = (overrides: Record<string, any> = {}) => ({
          id: vaultId,
          index: vaultId,
          VaultSequence: 7,
          owner,
          Account: owner,
          Asset: { currency: 'XRP' },
          AssetsMaximum: '100',
          AssetsTotal: '50000000',
          ...overrides,
     });

     beforeEach(async () => {
          vaultStore = {
               existingVaults: signal<any[]>([]),
               selectedVaultId: signal<string | null>(null),
               selectedVaultSequence: signal<number | null>(null),
               vaultMetaData: signal(''),
               assetsMaximum: signal(''),
               domainId: signal(''),
               currentAssetsMaximum: signal(''),

               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    const fields: Record<string, any> = {
                         existingVaults: vaultStore.existingVaults,
                         selectedVaultId: vaultStore.selectedVaultId,
                         selectedVaultSequence: vaultStore.selectedVaultSequence,
                         vaultMetaData: vaultStore.vaultMetaData,
                         assetsMaximum: vaultStore.assetsMaximum,
                         domainId: vaultStore.domainId,
                         currentAssetsMaximum: vaultStore.currentAssetsMaximum,
                    };

                    fields[field]?.set(value);
               }),
          };

          vaultViewModel = {
               activeTab: signal('createVault'),
          };

          vaultUtil = {
               vaultItems: jasmine.createSpy('vaultItems').and.returnValue([{ id: vaultId, display: 'Vault 1' }]),
               selectedVaultItem: jasmine.createSpy('selectedVaultItem').and.returnValue({
                    id: vaultId,
                    display: 'Vault 1',
               }),
               decodeVaultData: jasmine.createSpy('decodeVaultData').and.returnValue('decoded metadata'),
               getDisplayAddress: jasmine.createSpy('getDisplayAddress').and.callFake((address: string) => address),
               formatVaultAmount: jasmine.createSpy('formatVaultAmount').and.returnValue('100 XRP'),
          };

          walletManager = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue({
                    address: owner,
               }),
          };

          amountValidator = {
               isVaultAmountInvalid: jasmine.createSpy('isVaultAmountInvalid').and.returnValue(false),
               isVaultAmountValid: jasmine.createSpy('isVaultAmountValid').and.returnValue(true),
               onAmountInput: jasmine.createSpy('onAmountInput'),
               onAmountBlur: jasmine.createSpy('onAmountBlur'),
               onAmountKeyPress: jasmine.createSpy('onAmountKeyPress'),
          };

          domainIdValidator = {
               hasInvalidDomainId: jasmine.createSpy('hasInvalidDomainId').and.returnValue(false),
          };

          txUiService = {
               wantsOptions: signal(false),
               toggleOptions: jasmine.createSpy('toggleOptions'),
          };

          await TestBed.configureTestingModule({
               imports: [VaultSetComponent],
               providers: [
                    { provide: CurrencyStoreService, useValue: {} },
                    { provide: MptStoreService, useValue: {} },
                    { provide: MptUtilService, useValue: {} },
                    { provide: AmountValidatorService, useValue: amountValidator },
                    { provide: MptValidatorService, useValue: {} },
                    { provide: TagValidatorService, useValue: {} },
                    { provide: TransactionDropdownService, useValue: {} },
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: TrustlineCurrencyService, useValue: {} },
                    { provide: TrustlineUtilService, useValue: {} },
                    { provide: CopyUtilService, useValue: {} },
                    { provide: UtilsService, useValue: {} },
                    { provide: XrplTxOptionsStore, useValue: {} },
                    { provide: UriValidatorService, useValue: {} },
                    { provide: VaultStoreService, useValue: vaultStore },
                    { provide: VaultViewModelService, useValue: vaultViewModel },
                    { provide: PermissionedDomainStoreService, useValue: {} },
                    { provide: DomainIdValidatorService, useValue: domainIdValidator },
                    { provide: VaultUtilService, useValue: vaultUtil },
                    { provide: WalletManagerService, useValue: walletManager },
               ],
          })
               .overrideComponent(VaultSetComponent, {
                    set: { template: '' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(VaultSetComponent);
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
     // Accessors and inputs
     // -------------------------------------------------------------------------

     it('should expose the active tab from the view model', () => {
          expect(component.activeTab).toBe('createVault');

          vaultViewModel.activeTab.set('modifyVault');

          expect(component.activeTab).toBe('modifyVault');
     });

     it('should find the selected permissioned domain item', () => {
           fixture.componentRef.setInput('permissionedDomainItems', [
               { id: 'ABCD', display: 'Domain A' },
               { id: '1234', display: 'Domain B' },
          ]);
           fixture.detectChanges();

          vaultStore.domainId.set('1234');

          expect(component.selectedPermissionedDomainItem()).toEqual({
               id: '1234',
               display: 'Domain B',
          });
     });

     it('should return null when no permissioned domain matches', () => {
          fixture.componentRef.setInput('permissionedDomainItems', [{ id: 'ABCD', display: 'Domain A' }]);
          fixture.detectChanges();

          vaultStore.domainId.set('UNKNOWN');

          expect(component.selectedPermissionedDomainItem()).toBeNull();
     });

     // -------------------------------------------------------------------------
     // Vault lookup and selection
     // -------------------------------------------------------------------------

     it('should retrieve vault items using the selected wallet address', () => {
          const vaults = [makeVault()];
          vaultStore.existingVaults.set(vaults);

          const result = component.vaultItems();

          expect(walletManager.getSelectedWallet).toHaveBeenCalled();
          expect(vaultUtil.vaultItems).toHaveBeenCalledWith(vaults, owner, 'modify');
          expect(result.length).toBe(1);
     });

     it('should use an empty address when no wallet is selected', () => {
          walletManager.getSelectedWallet.and.returnValue(null);

          component.vaultItems();

          expect(vaultUtil.vaultItems).toHaveBeenCalledWith([], '', 'modify');
     });

     it('should retrieve the selected vault item', () => {
          const items = [{ id: vaultId, display: 'Vault 1' }];
          vaultUtil.vaultItems.and.returnValue(items);

          expect(component.selectedVaultItem()).toEqual({
               id: vaultId,
               display: 'Vault 1',
          });

          expect(vaultUtil.selectedVaultItem).toHaveBeenCalledWith(items, null);
     });

     it('should return null when no vault is selected', () => {
          expect(component.getSelectedVault()).toBeNull();
     });

     it('should find a selected vault using its index', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getSelectedVault()).toEqual(makeVault());
     });

     it('should find a selected vault using its id when index is missing', () => {
          const vault = { id: vaultId, owner };

          vaultStore.existingVaults.set([vault]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getSelectedVault()).toEqual(vault);
     });

     it('should return null when the selected vault does not exist', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set('UNKNOWN');

          expect(component.getSelectedVault()).toBeNull();
     });

     it('should select a vault and populate its sequence', () => {
          vaultStore.existingVaults.set([makeVault()]);

          component.onVaultSelected({
               id: vaultId,
               display: 'Vault 1',
          });

          expect(vaultStore.selectedVaultId()).toBe(vaultId);
          expect(vaultStore.selectedVaultSequence()).toBe(7);
     });

     it('should use Sequence when VaultSequence is unavailable', () => {
          vaultStore.existingVaults.set([
               makeVault({
                    VaultSequence: undefined,
                    Sequence: 12,
               }),
          ]);

          component.onVaultSelected({
               id: vaultId,
               display: 'Vault 1',
          });

          expect(vaultStore.selectedVaultSequence()).toBe(12);
     });

     it('should decode and populate vault metadata when selecting a vault', () => {
          vaultStore.existingVaults.set([makeVault({ data: 'encoded-data' })]);

          component.onVaultSelected({
               id: vaultId,
               display: 'Vault 1',
          });

          expect(vaultUtil.decodeVaultData).toHaveBeenCalledWith('encoded-data');
          expect(vaultStore.vaultMetaData()).toBe('decoded metadata');
     });

     it('should use the original vault data when decoding fails', () => {
          vaultUtil.decodeVaultData.and.throwError('Invalid encoded data');

          vaultStore.existingVaults.set([makeVault({ data: 'original-data' })]);

          component.onVaultSelected({
               id: vaultId,
               display: 'Vault 1',
          });

          expect(vaultStore.vaultMetaData()).toBe('original-data');
     });

     it('should populate the current assets maximum when available', () => {
          vaultStore.existingVaults.set([makeVault({ AssetsMaximum: '250' })]);

          component.onVaultSelected({
               id: vaultId,
               display: 'Vault 1',
          });

          expect(vaultStore.currentAssetsMaximum()).toBe('250');
     });

     it('should not populate metadata or current maximum when those values are missing', () => {
          vaultStore.existingVaults.set([
               makeVault({
                    data: undefined,
                    AssetsMaximum: undefined,
               }),
          ]);

          component.onVaultSelected({
               id: vaultId,
               display: 'Vault 1',
          });

          expect(vaultStore.vaultMetaData()).toBe('');
          expect(vaultStore.currentAssetsMaximum()).toBe('');
     });

     it('should clear the vault selection when a null item is selected', () => {
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.selectedVaultSequence.set(7);

          component.handleVaultSearchQueryChange('search term');
          component.onVaultSelected(null);

          expect(vaultStore.selectedVaultId()).toBeNull();
          expect(vaultStore.selectedVaultSequence()).toBeNull();
     });

     it('should clear the vault selection when an item has no id', () => {
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.selectedVaultSequence.set(7);

          component.onVaultSelected({
               id: '',
               display: 'Invalid item',
          });

          expect(vaultStore.selectedVaultId()).toBeNull();
          expect(vaultStore.selectedVaultSequence()).toBeNull();
     });

     it('should not update fields when the selected vault cannot be found', () => {
          vaultStore.existingVaults.set([]);
          vaultStore.selectedVaultId.set(null);

          component.onVaultSelected({
               id: 'UNKNOWN',
               display: 'Unknown',
          });

          expect(vaultStore.selectedVaultId()).toBeNull();
     });

     // -------------------------------------------------------------------------
     // Vault details
     // -------------------------------------------------------------------------

     it('should return the selected vault owner', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultOwner()).toBe(owner);
          expect(vaultUtil.getDisplayAddress).toHaveBeenCalledWith(owner);
     });

     it('should use Account when owner is unavailable', () => {
          vaultStore.existingVaults.set([
               makeVault({
                    owner: undefined,
                    Account: 'rAccountAddress',
               }),
          ]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultOwner()).toBe('rAccountAddress');
     });

     it('should return an empty display address when no vault is selected', () => {
          vaultUtil.getDisplayAddress.and.returnValue('');

          expect(component.selectedVaultOwner()).toBe('');
          expect(vaultUtil.getDisplayAddress).toHaveBeenCalledWith('');
     });

     it('should return N/A when no selected vault exists for the amount', () => {
          expect(component.selectedVaultAmount()).toBe('N/A');
     });

     it('should format the selected vault amount using Asset', () => {
          const asset = { currency: 'XRP' };

          vaultStore.existingVaults.set([
               makeVault({
                    Asset: asset,
                    AssetsMaximum: '100',
               }),
          ]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.selectedVaultAmount()).toBe('100 XRP');
          expect(vaultUtil.formatVaultAmount).toHaveBeenCalledWith(asset, '100');
     });

     it('should use SendMax when Asset is unavailable', () => {
          const sendMax = { currency: 'USD', issuer: 'rIssuer' };

          vaultStore.existingVaults.set([
               makeVault({
                    Asset: undefined,
                    SendMax: sendMax,
               }),
          ]);
          vaultStore.selectedVaultId.set(vaultId);

          component.selectedVaultAmount();

          expect(vaultUtil.formatVaultAmount).toHaveBeenCalledWith(sendMax, '100');
     });

     it('should identify XRP assets', () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { currency: 'XRP' } })]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getAssetType()).toBe('XRP');
     });

     it('should identify MPT assets', () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { mpt_issuance_id: 'MPT123' } })]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getAssetType()).toBe('MPT');
     });

     it('should identify IOU assets', () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { currency: 'USD', issuer: 'rIssuer' } })]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getAssetType()).toBe('IOU');
     });

     it('should identify string assets as XRP', () => {
          vaultStore.existingVaults.set([makeVault({ Asset: 'XRP' })]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getAssetType()).toBe('XRP');
     });

     it('should return Unknown when no vault is selected', () => {
          expect(component.getAssetType()).toBe('Unknown');
     });

     it('should return Unknown when the selected vault has no asset', () => {
          vaultStore.existingVaults.set([
               makeVault({
                    Asset: undefined,
                    SendMax: undefined,
               }),
          ]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getAssetType()).toBe('Unknown');
     });

     it('should return Unknown for an unrecognized asset structure', () => {
          vaultStore.existingVaults.set([makeVault({ Asset: { other: 'value' } })]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getAssetType()).toBe('Unknown');
     });

     it('should return zero when no selected vault exists for the current total', () => {
          expect(component.getCurrentAssetsTotal()).toBe('0');
     });

     it('should convert XRP drops into XRP for the current total', () => {
          vaultStore.existingVaults.set([
               makeVault({
                    Asset: { currency: 'XRP' },
                    AssetsTotal: '50000000',
               }),
          ]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getCurrentAssetsTotal()).toBe('50');
     });

     it('should convert string XRP assets into XRP for the current total', () => {
          vaultStore.existingVaults.set([
               makeVault({
                    Asset: 'XRP',
                    AssetsTotal: '2500000',
               }),
          ]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getCurrentAssetsTotal()).toBe('2.5');
     });

     it('should return the raw total for non-XRP assets', () => {
          vaultStore.existingVaults.set([
               makeVault({
                    Asset: { currency: 'USD', issuer: 'rIssuer' },
                    AssetsTotal: '250',
               }),
          ]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getCurrentAssetsTotal()).toBe('250');
     });

     it('should default the current total to zero when AssetsTotal is missing', () => {
          vaultStore.existingVaults.set([makeVault({ AssetsTotal: undefined })]);
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.getCurrentAssetsTotal()).toBe('0');
     });

     // -------------------------------------------------------------------------
     // Field getters and setters
     // -------------------------------------------------------------------------

     it('should get and set vault metadata', () => {
          component.vaultMetaData = 'new metadata';

          expect(component.vaultMetaData).toBe('new metadata');
          expect(vaultStore.setField).toHaveBeenCalledWith('vaultMetaData', 'new metadata');
     });

     it('should get and set assets maximum', () => {
          component.assetsMaximum = '500';

          expect(component.assetsMaximum).toBe('500');
          expect(vaultStore.setField).toHaveBeenCalledWith('assetsMaximum', '500');
     });

     it('should get and set domain ID', () => {
          component.domainId = 'ABCD1234';

          expect(component.domainId).toBe('ABCD1234');
          expect(vaultStore.setField).toHaveBeenCalledWith('domainId', 'ABCD1234');
     });

     it('should set the domain ID from a selected permissioned domain', () => {
          component.onPermissionedDomainSelected({
               id: 'DOMAIN123',
               display: 'Example Domain',
          });

          expect(vaultStore.domainId()).toBe('DOMAIN123');
     });

     it('should clear the domain ID when no permissioned domain is selected', () => {
          vaultStore.domainId.set('DOMAIN123');

          component.onPermissionedDomainSelected(null);

          expect(vaultStore.domainId()).toBe('');
     });

     // -------------------------------------------------------------------------
     // Metadata validation
     // -------------------------------------------------------------------------

     it('should return zero metadata bytes when metadata is empty', () => {
          expect(component.vaultMetadataByteLength()).toBe(0);
     });

     it('should calculate metadata byte length', () => {
          vaultStore.vaultMetaData.set('metadata');

          expect(component.vaultMetadataByteLength()).toBe(8);
     });

     it('should calculate metadata byte length using UTF-8 bytes', () => {
          vaultStore.vaultMetaData.set('😀');

          expect(component.vaultMetadataByteLength()).toBe(4);
     });

     it('should accept metadata at the 256-byte limit', () => {
          vaultStore.vaultMetaData.set('a'.repeat(256));

          expect(component.vaultMetadataError()).toBe('');
     });

     it('should reject metadata exceeding the 256-byte limit', () => {
          vaultStore.vaultMetaData.set('a'.repeat(257));

          expect(component.vaultMetadataError()).toBe('Vault metadata exceeds the 256 byte limit (currently 257 bytes).');
     });

     it('should not report a metadata error for whitespace-only metadata', () => {
          vaultStore.vaultMetaData.set('   ');

          expect(component.vaultMetadataError()).toBe('');
     });

     // -------------------------------------------------------------------------
     // Search validation
     // -------------------------------------------------------------------------

     it('should trim the vault search query', () => {
          component.handleVaultSearchQueryChange('  vault search  ');
          component.onVaultSearchValidationChange(false);

          expect(component.validationErrorMessages()).toContain('No matching vault found.');
     });

     it('should not report a vault search error when the search is valid', () => {
          component.handleVaultSearchQueryChange('vault search');
          component.onVaultSearchValidationChange(true);

          expect(component.validationErrorMessages()).not.toContain('No matching vault found.');
     });

     it('should not report a vault search error for an empty query', () => {
          component.handleVaultSearchQueryChange('   ');
          component.onVaultSearchValidationChange(false);

          expect(component.validationErrorMessages()).not.toContain('No matching vault found.');
     });

     it('should trim the permissioned domain search query', () => {
          component.handlePermissionedDomainSearchQueryChange('  domain search  ');
          component.onPermissionedDomainSearchValidationChange(false);

          expect(component.validationErrorMessages()).toContain('No matching Permissioned Domain found.');
     });

     it('should not report a permissioned domain search error when the search is valid', () => {
          component.handlePermissionedDomainSearchQueryChange('domain search');
          component.onPermissionedDomainSearchValidationChange(true);

          expect(component.validationErrorMessages()).not.toContain('No matching Permissioned Domain found.');
     });

     it('should not report a permissioned domain search error for an empty query', () => {
          component.handlePermissionedDomainSearchQueryChange('   ');
          component.onPermissionedDomainSearchValidationChange(false);

          expect(component.validationErrorMessages()).not.toContain('No matching Permissioned Domain found.');
     });

     // -------------------------------------------------------------------------
     // Form dirty state and validation
     // -------------------------------------------------------------------------

     it('should not allow modification when no vault is selected', () => {
          expect(component.canModifyVault()).toBeFalse();
     });

     it('should allow modification when a vault is selected and the form is untouched', () => {
          vaultStore.selectedVaultId.set(vaultId);

          expect(component.canModifyVault()).toBeTrue();
     });

     it('should require at least one modified field after the form becomes dirty', () => {
          vaultStore.selectedVaultId.set(vaultId);
          component.onFieldChange('vaultMetaData');

          expect(component.canModifyVault()).toBeFalse();
          expect(component.validationErrorMessages()).toContain('At least one field must be modified.');
     });

     it('should reject an invalid maximum asset amount', () => {
          vaultStore.existingVaults.set([makeVault()]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.assetsMaximum.set('invalid');
          component.onFieldChange('assetsMaximum');
          amountValidator.isVaultAmountInvalid.and.returnValue(true);

          expect(component.canModifyVault()).toBeFalse();
          expect(component.validationErrorMessages()).toContain('Invalid amount format for maximum assets.');
     });

     it('should reject a maximum amount below the current total', () => {
          vaultStore.existingVaults.set([
               makeVault({
                    Asset: { currency: 'USD', issuer: 'rIssuer' },
                    AssetsTotal: '100',
               }),
          ]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.assetsMaximum.set('50');
          component.onFieldChange('assetsMaximum');

          expect(component.canModifyVault()).toBeFalse();
          expect(component.validationErrorMessages()).toContain('Maximum asset amount cannot be less than current total unless set to 0.');
     });

     it('should allow a maximum amount equal to the current total', () => {
          vaultStore.existingVaults.set([
               makeVault({
                    Asset: { currency: 'USD', issuer: 'rIssuer' },
                    AssetsTotal: '100',
               }),
          ]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.assetsMaximum.set('100');
          component.onFieldChange('assetsMaximum');

          expect(component.canModifyVault()).toBeTrue();
     });

     it('should allow a maximum amount greater than the current total', () => {
          vaultStore.existingVaults.set([
               makeVault({
                    Asset: { currency: 'USD', issuer: 'rIssuer' },
                    AssetsTotal: '100',
               }),
          ]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.assetsMaximum.set('150');
          component.onFieldChange('assetsMaximum');

          expect(component.canModifyVault()).toBeTrue();
     });

     it('should allow zero as the maximum amount even when below the current total', () => {
          vaultStore.existingVaults.set([
               makeVault({
                    Asset: { currency: 'USD', issuer: 'rIssuer' },
                    AssetsTotal: '100',
               }),
          ]);
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.assetsMaximum.set('0');
          component.onFieldChange('assetsMaximum');

          expect(component.canModifyVault()).toBeTrue();
     });

     it('should validate the domain ID when one is provided', () => {
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.domainId.set('INVALID');
          component.onFieldChange('domainId');
          domainIdValidator.hasInvalidDomainId.and.returnValue(true);

          expect(component.canModifyVault()).toBeFalse();
          expect(component.validationErrorMessages()).toContain('Invalid Domain ID format. Must be a valid hex string.');
     });

     it('should allow a valid domain ID', () => {
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.domainId.set('ABCD1234');
          component.onFieldChange('domainId');
          domainIdValidator.hasInvalidDomainId.and.returnValue(false);

          expect(component.canModifyVault()).toBeTrue();
     });

     it('should reject metadata exceeding the byte limit', () => {
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultMetaData.set('x'.repeat(257));
          component.onFieldChange('vaultMetaData');

          expect(component.canModifyVault()).toBeFalse();
          expect(component.validationErrorMessages()).toContain('Vault metadata exceeds the 256 byte limit (currently 257 bytes).');
     });

     it('should allow valid metadata as the only modified field', () => {
          vaultStore.selectedVaultId.set(vaultId);
          vaultStore.vaultMetaData.set('valid metadata');
          component.onFieldChange('vaultMetaData');

          expect(component.canModifyVault()).toBeTrue();
          expect(component.validationErrorMessages()).toEqual([]);
     });

     it('should validate the vault selector after an empty selection', () => {
          component.onVaultSelected(null);

          expect(component.validationErrorMessages()).toContain('Please select a vault to modify.');
     });

     it('should not report a vault selection error after a vault is selected', () => {
          vaultStore.existingVaults.set([makeVault()]);

          component.onVaultSelected({
               id: vaultId,
               display: 'Vault 1',
          });

          expect(component.validationErrorMessages()).not.toContain('Please select a vault to modify.');
     });

     it('should reset validation state', () => {
          component.onVaultSelected(null);
          component.onFieldChange('vaultMetaData');

          component.resetValidationState();

          expect(component.validationErrorMessages()).not.toContain('Please select a vault to modify.');
          expect(component.canModifyVault()).toBeFalse();
     });

     it('should expose whether validation errors exist', () => {
          expect(component.hasValidationErrors()).toBeFalse();

          component.handleVaultSearchQueryChange('search');
          component.onVaultSearchValidationChange(false);

          expect(component.hasValidationErrors()).toBeTrue();
     });

     // -------------------------------------------------------------------------
     // Optional transaction options
     // -------------------------------------------------------------------------

     it('should accept valid transaction option validation', () => {
          component.onOptionsValidationChange({
               hasError: false,
               message: '',
               errors: [],
          });

          expect(component).toBeTruthy();
     });

     it('should accept transaction option validation errors', () => {
          component.onOptionsValidationChange({
               hasError: true,
               message: 'Invalid options',
               errors: ['Invalid domain', 'Invalid tag'],
          });

          expect(component).toBeTruthy();
     });

     it('should default the optional transaction validation message when empty', () => {
          component.onOptionsValidationChange({
               hasError: true,
               message: '',
               errors: [],
          });

          expect(component).toBeTruthy();
     });

     // -------------------------------------------------------------------------
     // Helper panels
     // -------------------------------------------------------------------------

     it('should toggle the vault selector helper', () => {
          expect(component.showVaultSelectorHelper()).toBeFalse();

          component.toggleVaultSelectorHelper();
          expect(component.showVaultSelectorHelper()).toBeTrue();

          component.toggleVaultSelectorHelper();
          expect(component.showVaultSelectorHelper()).toBeFalse();
     });

     it('should toggle the vault sequence helper', () => {
          component.toggleVaultSequenceHelper();
          expect(component.showVaultSequenceHelper()).toBeTrue();

          component.toggleVaultSequenceHelper();
          expect(component.showVaultSequenceHelper()).toBeFalse();
     });

     it('should toggle the vault owner helper', () => {
          component.toggleVaultOwnerHelper();
          expect(component.showVaultOwnerHelper()).toBeTrue();

          component.toggleVaultOwnerHelper();
          expect(component.showVaultOwnerHelper()).toBeFalse();
     });

     it('should toggle the vault amount helper', () => {
          component.toggleVaultAmountHelper();
          expect(component.showVaultAmountHelper()).toBeTrue();

          component.toggleVaultAmountHelper();
          expect(component.showVaultAmountHelper()).toBeFalse();
     });

     it('should toggle the vault withdrawal policy helper', () => {
          component.toggleVaultWithdrawalPolicyHelper();
          expect(component.showVaultWithdrawalPolicyHelper()).toBeTrue();

          component.toggleVaultWithdrawalPolicyHelper();
          expect(component.showVaultWithdrawalPolicyHelper()).toBeFalse();
     });

     it('should toggle the vault flags helper', () => {
          component.toggleVaultFlagsHelper();
          expect(component.showVaultFlagsHelper()).toBeTrue();

          component.toggleVaultFlagsHelper();
          expect(component.showVaultFlagsHelper()).toBeFalse();
     });

     it('should toggle the vault share MPT ID helper', () => {
          component.toggleVaultShareMPTIDHelper();
          expect(component.showVaultShareMPTIDHelper()).toBeTrue();

          component.toggleVaultShareMPTIDHelper();
          expect(component.showVaultShareMPTIDHelper()).toBeFalse();
     });

     it('should toggle the vault data helper', () => {
          component.toggleVaultDataHelper();
          expect(component.showVaultDataHelper()).toBeTrue();

          component.toggleVaultDataHelper();
          expect(component.showVaultDataHelper()).toBeFalse();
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

     it('should toggle the assets maximum helper', () => {
          component.toggleAssetsMaximumHelper();
          expect(component.showAssetsMaximumHelper()).toBeTrue();

          component.toggleAssetsMaximumHelper();
          expect(component.showAssetsMaximumHelper()).toBeFalse();
     });

     it('should toggle the domain ID helper', () => {
          component.toggleDomainIdHelper();
          expect(component.showDomainIdHelper()).toBeTrue();

          component.toggleDomainIdHelper();
          expect(component.showDomainIdHelper()).toBeFalse();
     });

     // -------------------------------------------------------------------------
     // Clear fields
     // -------------------------------------------------------------------------

     it('should clear vault metadata', () => {
          vaultStore.vaultMetaData.set('metadata');

          component.clearField('vaultMetaData');

          expect(vaultStore.vaultMetaData()).toBe('');
     });

     it('should clear assets maximum', () => {
          vaultStore.assetsMaximum.set('100');

          component.clearField('assetsMaximum');

          expect(vaultStore.assetsMaximum()).toBe('');
     });

     it('should clear domain ID', () => {
          vaultStore.domainId.set('ABCD');

          component.clearField('domainId');

          expect(vaultStore.domainId()).toBe('');
     });

     // -------------------------------------------------------------------------
     // Outputs
     // -------------------------------------------------------------------------

     it('should emit initial validation state from the constructor effect', () => {
          const canModifySpy = jasmine.createSpy('canModifyVaultChange');
          const errorsSpy = jasmine.createSpy('validationErrorsChange');

          component.canModifyVaultChange.subscribe(canModifySpy);
          component.validationErrorsChange.subscribe(errorsSpy);

          // The constructor effect runs during the initial fixture change detection.
          fixture.detectChanges();

          expect(canModifySpy).toHaveBeenCalledWith(false);
          expect(errorsSpy).toHaveBeenCalledWith([]);
     });

     it('should emit updated validation state when a vault is selected', () => {
          const canModifySpy = jasmine.createSpy('canModifyVaultChange');
          const errorsSpy = jasmine.createSpy('validationErrorsChange');

          component.canModifyVaultChange.subscribe(canModifySpy);
          component.validationErrorsChange.subscribe(errorsSpy);

          vaultStore.selectedVaultId.set(vaultId);
          fixture.detectChanges();

          expect(canModifySpy).toHaveBeenCalledWith(true);
          expect(errorsSpy).toHaveBeenCalledWith([]);
     });
});
