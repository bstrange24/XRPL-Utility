import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { VaultClawbackComponent } from './vault-clawback.component';

import { CurrencyStoreService } from '../../../../services/currency/currency-store/currency-store.service';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';
import { TransactionDropdownService } from '../../../../services/transaction-dropdown/transaction-dropdown.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { CopyUtilService } from '../../../../services/utils/copy-util/copy-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { VaultViewModelService } from '../../../../services/vault/vault-view-model/vault-view-model.service';
import { VaultUtilService } from '../../../../services/vault/vault-util/vault-util.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { AccountConfiguratorStoreService } from '../../../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { VaultCacheService } from '../../../../services/vault/vault-cache/vault-cache.service';
import { XrplCacheService } from '../../../../services/xrpl-cache/xrpl-cache.service';

describe('VaultClawbackComponent', () => {
     let component: VaultClawbackComponent;
     let fixture: ComponentFixture<VaultClawbackComponent>;

     let vaultStore: any;
     let vaultCache: any;
     let vaultViewModel: any;
     let vaultUtil: any;
     let walletManager: any;
     let transactionDropdown: any;
     let mptUtil: any;
     let xrplCache: any;
     let amountValidator: any;
     let utils: any;

     let selectedVaultId: ReturnType<typeof signal<string | null>>;
     let selectedVaultSequence: ReturnType<typeof signal<number | null>>;
     let existingVaults: ReturnType<typeof signal<any[]>>;
     let holder: ReturnType<typeof signal<string>>;
     let clawbackAmount: ReturnType<typeof signal<string>>;

     const HOLDER_A = 'rHolderAddress0000000000000000000001';
     const HOLDER_B = 'rHolderAddress0000000000000000000002';
     const OWNER = 'rVaultOwnerAddress00000000000000001';

     const makeMptVault = (overrides: any = {}) => ({
          id: 'vault-mpt',
          index: 'vault-mpt',
          owner: OWNER,
          VaultSequence: 12,
          AssetsTotal: '1000',
          shareMPTID: 'share-mpt-id',
          Asset: {
               mpt_issuance_id: 'underlying-mpt-id',
          },
          Shares: [
               { Holder: HOLDER_A, Amount: '500' },
               { Holder: HOLDER_B, Amount: '250' },
          ],
          ...overrides,
     });

     const makeIouVault = (overrides: any = {}) => ({
          id: 'vault-iou',
          index: 'vault-iou',
          owner: OWNER,
          VaultSequence: 13,
          AssetsTotal: '250',
          Asset: {
               currency: 'USD',
               issuer: 'rIssuerAddress000000000000000001',
          },
          Shares: [{ Holder: HOLDER_A, Amount: '100' }],
          ...overrides,
     });

     const makeXrpVault = (overrides: any = {}) => ({
          id: 'vault-xrp',
          index: 'vault-xrp',
          owner: OWNER,
          VaultSequence: 14,
          AssetsTotal: '10000000',
          Asset: {
               currency: 'XRP',
          },
          Shares: [],
          ...overrides,
     });

     beforeEach(async () => {
          selectedVaultId = signal<string | null>(null);
          selectedVaultSequence = signal<number | null>(null);
          existingVaults = signal<any[]>([]);
          holder = signal('');
          clawbackAmount = signal('');

          const storeFields: Record<string, any> = {
               selectedVaultId,
               selectedVaultSequence,
               existingVaults,
               holder,
               clawbackAmount,
               assetScale: signal<number | null>(null),
          };

          vaultStore = {
               selectedVaultId,
               selectedVaultSequence,
               existingVaults,
               holder,
               clawbackAmount,

               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    if (storeFields[field]) {
                         storeFields[field].set(value);
                    }
               }),
          };

          const vaultCacheEntries = new Map<string, any>();

          vaultCache = {
               setWalletAddress: jasmine.createSpy('setWalletAddress'),
               getVault: jasmine.createSpy('getVault').and.callFake((id: string) => {
                    return vaultCacheEntries.get(id) ?? null;
               }),
               setVault: jasmine.createSpy('setVault').and.callFake((id: string, vault: any) => {
                    vaultCacheEntries.set(id, vault);
               }),
          };

          const txEnvironmentService = {
               getValidatedEnvironment: jasmine.createSpy('getValidatedEnvironment').and.resolveTo(null),
          };

          vaultViewModel = {
               activeTab: signal('vaultClawback'),
               refreshMpts: jasmine.createSpy('refreshMpts'),
               txEnvironmentService,
          };

          vaultUtil = {
               vaultItems: jasmine.createSpy('vaultItems').and.callFake((vaults: any[]) =>
                    vaults.map(vault => ({
                         id: vault.index || vault.id,
                         display: vault.id || vault.index,
                    }))
               ),

               selectedVaultItem: jasmine.createSpy('selectedVaultItem').and.callFake((items: any[], id: string | null) => items.find(item => item.id === id) ?? null),

               getDisplayAddress: jasmine.createSpy('getDisplayAddress').and.callFake((address: string) => (address ? `Display: ${address}` : '')),

               getAssetType: jasmine.createSpy('getAssetType').and.callFake((vault: any) => {
                    if (!vault) return 'Unknown';

                    const asset = vault.Asset || vault.SendMax;

                    if (asset?.currency === 'XRP') return 'XRP';
                    if (asset?.mpt_issuance_id) return 'MPT';
                    if (asset?.currency && asset?.issuer) return 'IOU';

                    return 'Unknown';
               }),

               getAssetDetails: jasmine.createSpy('getAssetDetails').and.callFake((vault: any) => {
                    const asset = vault?.Asset || vault?.SendMax;

                    if (asset?.mpt_issuance_id) {
                         return {
                              currency: 'MPT',
                              issuer: '',
                              mptId: asset.mpt_issuance_id,
                         };
                    }

                    if (asset?.currency && asset?.issuer) {
                         return {
                              currency: asset.currency,
                              issuer: asset.issuer,
                              mptId: '',
                         };
                    }

                    if (asset?.currency === 'XRP') {
                         return {
                              currency: 'XRP',
                              issuer: '',
                              mptId: '',
                         };
                    }

                    return {
                         currency: '',
                         issuer: '',
                         mptId: '',
                    };
               }),
          };

          walletManager = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue({ address: 'rSelectedWalletAddress' }),
          };

          transactionDropdown = {
               customDestinations: [],
               allDestinations: jasmine.createSpy('allDestinations').and.returnValue(() => []),
               addCustomDestinationIfNew: jasmine.createSpy('addCustomDestinationIfNew'),
          };

          mptUtil = {
               getMptAssetScale: jasmine.createSpy('getMptAssetScale').and.resolveTo(6),
          };

          xrplCache = {
               getMptTokens: jasmine.createSpy('getMptTokens').and.resolveTo({
                    result: {
                         account_objects: [],
                    },
               }),
          };

          amountValidator = {
               isVaultAmountInvalid: jasmine.createSpy('isVaultAmountInvalid').and.returnValue(false),
               onAmountBlur: jasmine.createSpy('onAmountBlur'),
               onAmountKeyPress: jasmine.createSpy('onAmountKeyPress'),
               onAmountInput: jasmine.createSpy('onAmountInput'),
          };

          utils = {
               normalizeCurrencyCode: jasmine.createSpy('normalizeCurrencyCode').and.callFake((currency: string) => currency),
               preventNegative: jasmine.createSpy('preventNegative'),
          };

          await TestBed.configureTestingModule({
               imports: [VaultClawbackComponent],
               providers: [
                    { provide: CurrencyStoreService, useValue: {} },
                    { provide: MptStoreService, useValue: {} },
                    { provide: MptUtilService, useValue: mptUtil },
                    { provide: AmountValidatorService, useValue: amountValidator },
                    { provide: TransactionDropdownService, useValue: transactionDropdown },
                    { provide: TransactionUiService, useValue: {} },
                    { provide: TrustlineCurrencyService, useValue: {} },
                    { provide: TrustlineUtilService, useValue: {} },
                    { provide: CopyUtilService, useValue: {} },
                    { provide: UtilsService, useValue: utils },
                    { provide: XrplTxOptionsStore, useValue: {} },
                    { provide: VaultStoreService, useValue: vaultStore },
                    { provide: VaultViewModelService, useValue: vaultViewModel },
                    { provide: VaultUtilService, useValue: vaultUtil },
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: AccountConfiguratorStoreService, useValue: {} },
                    { provide: VaultCacheService, useValue: vaultCache },
                    { provide: XrplCacheService, useValue: xrplCache },
               ],
          })
               .overrideComponent(VaultClawbackComponent, {
                    set: { template: '' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(VaultClawbackComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // -------------------------------------------------------------------------
     // Inputs, outputs, and constructor effects
     // -------------------------------------------------------------------------

     it('updates the vault cache wallet address when currentAddress changes', () => {
          fixture.componentRef.setInput('currentAddress', 'rCurrentWalletAddress');
          fixture.detectChanges();

          expect(vaultCache.setWalletAddress).toHaveBeenCalledWith('rCurrentWalletAddress');
     });

     it('does not update the vault cache wallet address when currentAddress is empty', () => {
          expect(vaultCache.setWalletAddress).not.toHaveBeenCalled();
     });

     it('emits the current validation state through its outputs', () => {
          const canClawbackSpy = jasmine.createSpy('canClawback');
          const validationSpy = jasmine.createSpy('validationErrors');

          component.canClawbackVaultChange.subscribe(canClawbackSpy);
          component.validationErrorsChange.subscribe(validationSpy);

          fixture.detectChanges();

          expect(canClawbackSpy).toHaveBeenCalledWith(false);
          expect(validationSpy).toHaveBeenCalledWith([]);
     });

     it('refreshes MPTs when a vault is selected', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');

          fixture.detectChanges();

          expect(vaultViewModel.refreshMpts).toHaveBeenCalled();
     });

     // -------------------------------------------------------------------------
     // Vault lookup and selection
     // -------------------------------------------------------------------------

     it('returns no vault items when there are no existing vaults', () => {
          expect(component.vaultItems()).toEqual([]);
     });

     it('excludes XRP vaults from the vault selector', () => {
          existingVaults.set([makeXrpVault(), makeIouVault(), makeMptVault()]);

          const items = component.vaultItems();

          expect(items.map(item => item.id)).toEqual(['vault-iou', 'vault-mpt']);
          expect(vaultUtil.vaultItems).toHaveBeenCalledWith([jasmine.objectContaining({ id: 'vault-iou' }), jasmine.objectContaining({ id: 'vault-mpt' })], 'rSelectedWalletAddress', 'clawback');
     });

     it('uses an empty wallet address when no wallet is selected', () => {
          walletManager.getSelectedWallet.and.returnValue(null);

          component.vaultItems();

          expect(vaultUtil.vaultItems).toHaveBeenCalledWith([], '', 'clawback');
     });

     it('returns the selected vault item', () => {
          existingVaults.set([makeIouVault()]);
          selectedVaultId.set('vault-iou');

          expect(component.selectedVaultItem()).toEqual({
               id: 'vault-iou',
               display: 'vault-iou',
          });
     });

     it('returns null when no vault is selected', () => {
          expect(component.selectedVaultItem()).toBeNull();
     });

     it('gets the selected vault from the cache before checking the store', () => {
          const cachedVault = makeMptVault({ id: 'cached-vault', index: 'cached-vault' });
          vaultCache.getVault.and.returnValue(cachedVault);
          selectedVaultId.set('cached-vault');

          expect(component.getSelectedVault()).toBe(cachedVault);
          expect(vaultCache.getVault).toHaveBeenCalledWith('cached-vault');
     });

     it('falls back to existing vaults when the cache has no match', () => {
          const vault = makeMptVault();
          existingVaults.set([vault]);
          selectedVaultId.set('vault-mpt');

          expect(component.getSelectedVault()).toBe(vault);
     });

     it('returns null when no vault ID is selected', () => {
          expect(component.getSelectedVault()).toBeNull();
          expect(vaultCache.getVault).not.toHaveBeenCalled();
     });

     it('identifies XRP vaults using the Asset property', () => {
          existingVaults.set([makeXrpVault()]);
          selectedVaultId.set('vault-xrp');

          expect(component.isXrpVault()).toBeTrue();
     });

     it('identifies XRP vaults using the SendMax property', () => {
          existingVaults.set([
               makeXrpVault({
                    Asset: undefined,
                    SendMax: { currency: 'XRP' },
               }),
          ]);
          selectedVaultId.set('vault-xrp');

          expect(component.isXrpVault()).toBeTrue();
     });

     it('returns false when the selected vault is not an XRP vault', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');

          expect(component.isXrpVault()).toBeFalse();
     });

     it('selects a vault and resets dependent fields', async () => {
          existingVaults.set([makeMptVault()]);
          holder.set(HOLDER_A);
          clawbackAmount.set('100');
          component.selectedHolder.set({ id: HOLDER_A, display: 'Holder A' });

          await component.onVaultSelected({
               id: 'vault-mpt',
               display: 'Vault MPT',
          });

          expect(selectedVaultId()).toBe('vault-mpt');
          expect(selectedVaultSequence()).toBe(12);
          expect(holder()).toBe('');
          expect(clawbackAmount()).toBe('');
          expect(component.selectedHolder()).toBeNull();
          expect(component.isLoadingHolders()).toBeFalse();
     });

     it('clears the selected vault and holder when a null vault is selected', async () => {
          selectedVaultId.set('vault-mpt');
          selectedVaultSequence.set(12);
          component.selectedHolder.set({ id: HOLDER_A, display: 'Holder A' });
          component.handleVaultSearchQueryChange('some search');

          await component.onVaultSelected(null);

          expect(selectedVaultId()).toBeNull();
          expect(selectedVaultSequence()).toBeNull();
          expect(component.selectedHolder()).toBeNull();
     });

     it('rejects XRP vault selection and clears clawback fields', async () => {
          existingVaults.set([makeXrpVault()]);
          selectedVaultId.set('previous-vault');
          selectedVaultSequence.set(10);
          holder.set(HOLDER_A);
          clawbackAmount.set('100');
          component.selectedHolder.set({ id: HOLDER_A, display: 'Holder A' });

          await component.onVaultSelected({
               id: 'vault-xrp',
               display: 'Vault XRP',
          });

          expect(selectedVaultId()).toBeNull();
          expect(selectedVaultSequence()).toBeNull();
          expect(holder()).toBe('');
          expect(clawbackAmount()).toBe('');
          expect(component.selectedHolder()).toBeNull();
     });

     it('can select a vault from the cache when it is not in the store', async () => {
          const cachedVault = makeMptVault({
               id: 'cached-vault',
               index: 'cached-vault',
               shareMPTID: undefined,
          });

          vaultCache.getVault.and.callFake((id: string) => (id === 'cached-vault' ? cachedVault : null));

          await component.onVaultSelected({
               id: 'cached-vault',
               display: 'Cached Vault',
          });

          expect(selectedVaultId()).toBe('cached-vault');
          expect(selectedVaultSequence()).toBe(12);
     });

     // -------------------------------------------------------------------------
     // Vault and holder search validation
     // -------------------------------------------------------------------------

     it('trims vault search queries and tracks interaction', () => {
          component.handleVaultSearchQueryChange('  vault search  ');

          expect((component as any).vaultSearchQuery()).toBe('vault search');
          expect((component as any).vaultSearchInteracted()).toBeTrue();
     });

     it('clears vault search interaction when the query is empty', () => {
          component.handleVaultSearchQueryChange('vault');
          component.handleVaultSearchQueryChange('   ');

          expect((component as any).vaultSearchQuery()).toBe('');
          expect((component as any).vaultSearchInteracted()).toBeFalse();
     });

     it('trims holder search queries and tracks interaction', () => {
          component.handleHolderSearchQueryChange('  holder search  ');

          expect((component as any).holderSearchQuery()).toBe('holder search');
          expect((component as any).holderSearchInteracted()).toBeTrue();
     });

     it('clears holder search interaction when the query is empty', () => {
          component.handleHolderSearchQueryChange('holder');
          component.handleHolderSearchQueryChange('');

          expect((component as any).holderSearchQuery()).toBe('');
          expect((component as any).holderSearchInteracted()).toBeFalse();
     });

     it('updates vault search validation state', () => {
          component.onVaultSearchValidationChange(false);

          expect((component as any).isVaultSearchValid()).toBeFalse();

          component.onVaultSearchValidationChange(true);

          expect((component as any).isVaultSearchValid()).toBeTrue();
     });

     it('updates holder search validation state', () => {
          component.onHolderSearchValidationChange(false);

          expect((component as any).isHolderSearchValid()).toBeFalse();

          component.onHolderSearchValidationChange(true);

          expect((component as any).isHolderSearchValid()).toBeTrue();
     });

     it('reports invalid vault and holder search results after interaction', () => {
          component.handleVaultSearchQueryChange('missing vault');
          component.onVaultSearchValidationChange(false);

          component.handleHolderSearchQueryChange('missing holder');
          component.onHolderSearchValidationChange(false);

          expect(component.validationErrorMessages()).toContain('No matching vault found.');
          expect(component.validationErrorMessages()).toContain('No matching holder account found.');
     });

     it('does not report search errors before the user enters a query', () => {
          component.onVaultSearchValidationChange(false);
          component.onHolderSearchValidationChange(false);

          expect(component.validationErrorMessages()).toEqual([]);
     });

     // -------------------------------------------------------------------------
     // Holder lists and balances
     // -------------------------------------------------------------------------

     it('returns no holder items when there is no selected vault', () => {
          expect(component.holderItems()).toEqual([]);
          expect(component.holderItemsAll()).toEqual([]);
     });

     it('lists only holders with positive balances', () => {
          existingVaults.set([
               makeMptVault({
                    Shares: [
                         { Holder: HOLDER_A, Amount: '125' },
                         { Holder: HOLDER_B, Amount: '0' },
                         { Holder: 'rNegativeHolder', Amount: '-5' },
                    ],
               }),
          ]);
          selectedVaultId.set('vault-mpt');

          expect(component.holderItems().map(item => item.id)).toEqual([HOLDER_A]);
     });

     it('sorts holder items by descending balance', () => {
          existingVaults.set([
               makeMptVault({
                    Shares: [
                         { Holder: HOLDER_A, Amount: '100' },
                         { Holder: HOLDER_B, Amount: '500' },
                    ],
               }),
          ]);
          selectedVaultId.set('vault-mpt');

          expect(component.holderItems().map(item => item.id)).toEqual([HOLDER_B, HOLDER_A]);
     });

     it('supports Account and value fields when building holder items', () => {
          existingVaults.set([
               makeMptVault({
                    Shares: [{ Account: HOLDER_A, value: '50' }],
               }),
          ]);
          selectedVaultId.set('vault-mpt');

          expect(component.holderItems()[0].id).toBe(HOLDER_A);
          expect(component.holderItems()[0].secondary).toContain('50 MPT');
     });

     it('does not add duplicate holder addresses to holderItems', () => {
          existingVaults.set([
               makeMptVault({
                    Shares: [
                         { Holder: HOLDER_A, Amount: '100' },
                         { Account: HOLDER_A, Amount: '50' },
                    ],
               }),
          ]);
          selectedVaultId.set('vault-mpt');

          expect(component.holderItems().filter(item => item.id === HOLDER_A).length).toBe(1);
     });

     it('builds all holder items from vault shares', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');

          expect(component.holderItemsAll().map(item => item.id)).toEqual([HOLDER_A, HOLDER_B]);
     });

     it('returns the selected holder item', () => {
          const selected = { id: HOLDER_A, display: 'Holder A' };
          component.selectedHolder.set(selected);

          expect(component.selectedHolderItem()).toBe(selected);
     });

     it('returns null when there is no selected holder item', () => {
          expect(component.selectedHolderItem()).toBeNull();
     });

     it('selects a holder and updates the vault store', () => {
          component.onHolderSelected({
               id: HOLDER_A,
               display: 'Holder A',
          });

          expect(component.selectedHolder()?.id).toBe(HOLDER_A);
          expect(holder()).toBe(HOLDER_A);
          expect(transactionDropdown.addCustomDestinationIfNew).toHaveBeenCalledWith(HOLDER_A);
     });

     it('does not add a holder as a custom destination when it already exists', () => {
          transactionDropdown.allDestinations.and.returnValue(() => [{ address: HOLDER_A }]);

          component.onHolderSelected({
               id: HOLDER_A,
               display: 'Holder A',
          });

          expect(transactionDropdown.addCustomDestinationIfNew).not.toHaveBeenCalled();
     });

     it('clears the selected holder when null is selected', () => {
          component.onHolderSelected({
               id: HOLDER_A,
               display: 'Holder A',
          });

          component.onHolderSelected(null);

          expect(component.selectedHolder()).toBeNull();
          expect(holder()).toBe('');
          expect((component as any).holderSearchQuery()).toBe('');
          expect((component as any).holderSearchInteracted()).toBeFalse();
     });

     it('gets the selected holder balance from vault shares', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');
          component.selectedHolder.set({
               id: HOLDER_A,
               display: 'Holder A',
          });

          expect(component.selectedHolderBalance()).toBe('500');
     });

     it('supports Account when looking up a selected holder balance', () => {
          existingVaults.set([
               makeMptVault({
                    Shares: [{ Account: HOLDER_A, value: '75' }],
               }),
          ]);
          selectedVaultId.set('vault-mpt');
          component.selectedHolder.set({
               id: HOLDER_A,
               display: 'Holder A',
          });

          expect(component.selectedHolderBalance()).toBe('75');
     });

     it('returns null when the selected holder has no matching share', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');
          component.selectedHolder.set({
               id: 'rUnknownHolder',
               display: 'Unknown Holder',
          });

          expect(component.selectedHolderBalance()).toBeNull();
     });

     it('formats the selected holder balance for MPT assets', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');
          component.selectedHolder.set({
               id: HOLDER_A,
               display: 'Holder A',
          });

          expect(component.selectedHolderBalanceDisplay()).toBe('500 MPT');
     });

     // -------------------------------------------------------------------------
     // Asset type and asset details
     // -------------------------------------------------------------------------

     it('returns MPT asset details', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');

          expect(component.getAssetType()).toBe('MPT');
          expect(component.getAssetDetails()).toEqual({
               currency: 'MPT',
               issuer: '',
               mptId: 'underlying-mpt-id',
          });
     });

     it('returns IOU asset details', () => {
          existingVaults.set([makeIouVault()]);
          selectedVaultId.set('vault-iou');

          expect(component.getAssetType()).toBe('IOU');
          expect(component.getAssetDetails()).toEqual({
               currency: 'USD',
               issuer: 'rIssuerAddress000000000000000001',
               mptId: '',
          });
     });

     it('returns XRP asset details', () => {
          existingVaults.set([makeXrpVault()]);
          selectedVaultId.set('vault-xrp');

          expect(component.getAssetType()).toBe('XRP');
          expect(component.getAssetDetails()).toEqual({
               currency: 'XRP',
               issuer: '',
               mptId: '',
          });
     });

     it('returns Unknown when there is no selected vault', () => {
          expect(component.getAssetType()).toBe('Unknown');
          expect(component.getAssetDetails()).toEqual({
               currency: '',
               issuer: '',
               mptId: '',
          });
     });

     it('formats MPT vault totals', () => {
          existingVaults.set([makeMptVault({ AssetsTotal: '1250' })]);
          selectedVaultId.set('vault-mpt');

          expect(component.selectedVaultTotalAssets()).toBe('1250 MPT');
     });

     it('formats IOU vault totals using the normalized currency', () => {
          existingVaults.set([makeIouVault({ AssetsTotal: '250' })]);
          selectedVaultId.set('vault-iou');

          expect(component.selectedVaultTotalAssets()).toBe('250 USD');
          expect(utils.normalizeCurrencyCode).toHaveBeenCalledWith('USD');
     });

     it('converts XRP vault totals from drops to XRP', () => {
          existingVaults.set([makeXrpVault({ AssetsTotal: '10000000' })]);
          selectedVaultId.set('vault-xrp');

          expect(component.selectedVaultTotalAssets()).toBe('10 XRP');
     });

     it('keeps non-numeric XRP total values unchanged', () => {
          existingVaults.set([makeXrpVault({ AssetsTotal: 'unknown' })]);
          selectedVaultId.set('vault-xrp');

          expect(component.selectedVaultTotalAssets()).toBe('unknown XRP');
     });

     it('returns N/A when there is no selected vault total', () => {
          expect(component.selectedVaultTotalAssets()).toBe('N/A');
     });

     it('formats the selected vault owner address', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');

          expect(component.selectedVaultOwner()).toBe(`Display: ${OWNER}`);
          expect(vaultUtil.getDisplayAddress).toHaveBeenCalledWith(OWNER);
     });

     it('returns an empty owner address when there is no selected vault', () => {
          expect(component.selectedVaultOwner()).toBe('Display: ');
     });

     // -------------------------------------------------------------------------
     // Amount formatting and validation
     // -------------------------------------------------------------------------

     it('returns the clawback amount through its getter', () => {
          clawbackAmount.set('250');

          expect(component.clawbackAmount).toBe('250');
     });

     it('updates the clawback amount through its setter', () => {
          component.clawbackAmount = '300';

          expect(clawbackAmount()).toBe('300');
     });

     it('allows an empty clawback amount to represent all funds', () => {
          expect(component.isAllAmount('')).toBeTrue();
          expect(component.isAllAmount('0')).toBeTrue();
          expect(component.isAllAmount('0.0')).toBeTrue();
     });

     it('does not treat a positive amount as all funds', () => {
          expect(component.isAllAmount('1')).toBeFalse();
          expect(component.isAllAmount('100')).toBeFalse();
     });

     it('accepts a whole-number MPT clawback amount', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');

          expect(component.getClawbackAmountInBaseUnits('344')).toBe('344');
     });

     it('trims whitespace from a whole-number MPT amount', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');

          expect(component.getClawbackAmountInBaseUnits(' 344 ')).toBe('344');
     });

     it('rejects decimal MPT clawback amounts', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');

          expect(component.getClawbackAmountInBaseUnits('1.5')).toBeNull();
     });

     it('rejects non-numeric MPT clawback amounts', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');

          expect(component.getClawbackAmountInBaseUnits('abc')).toBeNull();
     });

     it('returns the entered amount unchanged for non-MPT vaults', () => {
          existingVaults.set([makeIouVault()]);
          selectedVaultId.set('vault-iou');

          expect(component.getClawbackAmountInBaseUnits('1.5')).toBe('1.5');
     });

     it('returns the entered amount when there is no selected vault', () => {
          expect(component.getClawbackAmountInBaseUnits('10')).toBe('10');
     });

     it('treats an empty amount as valid', () => {
          clawbackAmount.set('');

          expect(component.isAmountValid()).toBeTrue();
          expect(component.isAmountInvalid()).toBeFalse();
          expect(component.clawbackAmountError()).toBeNull();
     });

     it('validates a whole-number MPT amount', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');
          clawbackAmount.set('100');

          expect(component.isAmountValid()).toBeTrue();
          expect(component.isAmountInvalid()).toBeFalse();
          expect(component.clawbackAmountError()).toBeNull();
     });

     it('rejects a decimal MPT amount', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');
          clawbackAmount.set('10.5');

          expect(component.isAmountValid()).toBeFalse();
          expect(component.isAmountInvalid()).toBeTrue();
          expect(component.clawbackAmountError()).toBe('MPT clawback amount must be a whole base-unit amount.');
     });

     it('reports an invalid amount format when the amount validator rejects it', () => {
          clawbackAmount.set('abc');
          amountValidator.isVaultAmountInvalid.and.returnValue(true);

          expect(component.isAmountValid()).toBeFalse();
          expect(component.isAmountInvalid()).toBeTrue();
          expect(component.clawbackAmountError()).toBe('Invalid amount format.');
          expect(amountValidator.isVaultAmountInvalid).toHaveBeenCalledWith('clawbackAmount');
     });

     it('does not report an amount error when the amount is empty', () => {
          clawbackAmount.set('');
          amountValidator.isVaultAmountInvalid.and.returnValue(true);

          expect(component.clawbackAmountError()).toBeNull();
     });

     it('detects when the clawback amount exceeds the holder balance', () => {
          existingVaults.set([
               makeMptVault({
                    Shares: [{ Holder: HOLDER_A, Amount: '100' }],
               }),
          ]);
          selectedVaultId.set('vault-mpt');
          component.selectedHolder.set({
               id: HOLDER_A,
               display: 'Holder A',
          });
          clawbackAmount.set('101');

          expect(component.isClawbackAmountOverBalance()).toBeTrue();
     });

     it('does not report an over-balance amount when it equals the holder balance', () => {
          existingVaults.set([
               makeMptVault({
                    Shares: [{ Holder: HOLDER_A, Amount: '100' }],
               }),
          ]);
          selectedVaultId.set('vault-mpt');
          component.selectedHolder.set({
               id: HOLDER_A,
               display: 'Holder A',
          });
          clawbackAmount.set('100');

          expect(component.isClawbackAmountOverBalance()).toBeFalse();
     });

     it('does not report an over-balance amount when the amount is empty', () => {
          clawbackAmount.set('');

          expect(component.isClawbackAmountOverBalance()).toBeFalse();
     });

     it('does not report an over-balance amount when the holder has no balance', () => {
          component.selectedHolder.set({
               id: HOLDER_A,
               display: 'Holder A',
          });
          clawbackAmount.set('100');

          expect(component.isClawbackAmountOverBalance()).toBeFalse();
     });

     it('does not compare an invalid MPT amount against the holder balance', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');
          component.selectedHolder.set({
               id: HOLDER_A,
               display: 'Holder A',
          });
          clawbackAmount.set('1.5');

          expect(component.isClawbackAmountOverBalance()).toBeFalse();
     });

     // -------------------------------------------------------------------------
     // Clawback eligibility and validation messages
     // -------------------------------------------------------------------------

     it('does not allow clawback when no vault is selected', () => {
          expect(component.canClawbackVault()).toBeFalse();
     });

     it('does not allow clawback from an XRP vault', () => {
          existingVaults.set([makeXrpVault()]);
          selectedVaultId.set('vault-xrp');
          holder.set(HOLDER_A);

          expect(component.canClawbackVault()).toBeFalse();
     });

     it('requires a holder before allowing clawback', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');
          holder.set('');

          expect(component.canClawbackVault()).toBeFalse();
     });

     it('allows clawback when a non-XRP vault and holder are selected', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');
          holder.set(HOLDER_A);

          expect(component.canClawbackVault()).toBeTrue();
     });

     it('allows an empty amount when all funds are being clawed back', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');
          holder.set(HOLDER_A);
          clawbackAmount.set('');

          expect(component.canClawbackVault()).toBeTrue();
     });

     it('does not allow clawback when the amount validator rejects the amount', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');
          holder.set(HOLDER_A);
          clawbackAmount.set('100');
          amountValidator.isVaultAmountInvalid.and.returnValue(true);

          expect(component.canClawbackVault()).toBeFalse();
     });

     it('does not allow an MPT clawback amount with decimal places', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');
          holder.set(HOLDER_A);
          clawbackAmount.set('10.5');

          expect(component.canClawbackVault()).toBeFalse();
     });

     it('does not allow clawback when the amount exceeds the holder balance', () => {
          existingVaults.set([
               makeMptVault({
                    Shares: [{ Holder: HOLDER_A, Amount: '100' }],
               }),
          ]);
          selectedVaultId.set('vault-mpt');
          holder.set(HOLDER_A);
          component.selectedHolder.set({
               id: HOLDER_A,
               display: 'Holder A',
          });
          clawbackAmount.set('101');

          expect(component.canClawbackVault()).toBeFalse();
     });

     it('allows an amount equal to the holder balance', () => {
          existingVaults.set([
               makeMptVault({
                    Shares: [{ Holder: HOLDER_A, Amount: '100' }],
               }),
          ]);
          selectedVaultId.set('vault-mpt');
          holder.set(HOLDER_A);
          component.selectedHolder.set({
               id: HOLDER_A,
               display: 'Holder A',
          });
          clawbackAmount.set('100');

          expect(component.canClawbackVault()).toBeTrue();
     });

     it('reports vault selection errors only after the vault selector is touched', async () => {
          await component.onVaultSelected(null);

          expect(component.validationErrorMessages()).toContain('Please select a vault.');
     });

     it('reports holder selection errors only after the holder selector is touched', () => {
          component.onHolderSelected(null);

          expect(component.validationErrorMessages()).toContain('Please select a holder account to clawback from.');
     });

     it('reports amount validation errors after the amount is changed', () => {
          existingVaults.set([makeMptVault()]);
          selectedVaultId.set('vault-mpt');
          component.clawbackAmount = '1.5';

          expect(component.validationErrorMessages()).toContain('MPT clawback amount must be a whole base-unit amount.');
     });

     it('reports an amount-over-balance validation error', () => {
          existingVaults.set([
               makeMptVault({
                    Shares: [{ Holder: HOLDER_A, Amount: '10' }],
               }),
          ]);
          selectedVaultId.set('vault-mpt');
          holder.set(HOLDER_A);
          component.selectedHolder.set({
               id: HOLDER_A,
               display: 'Holder A',
          });
          component.clawbackAmount = '20';

          expect(component.validationErrorMessages()).toContain(`Amount exceeds holder's balance of 10 MPT.`);
     });

     it('exposes whether validation errors exist', () => {
          expect(component.hasValidationErrors()).toBeFalse();

          component.handleVaultSearchQueryChange('missing');
          component.onVaultSearchValidationChange(false);

          expect(component.hasValidationErrors()).toBeTrue();
     });

     // -------------------------------------------------------------------------
     // Holder and vault display helpers
     // -------------------------------------------------------------------------

     it('returns the holder display text', () => {
          expect(
               component.getHolderDisplay({
                    id: HOLDER_A,
                    display: 'Holder A Display',
               })
          ).toBe('Holder A Display');
     });

     it('falls back to the holder ID when display text is missing', () => {
          expect(
               component.getHolderDisplay({
                    id: HOLDER_A,
               } as any)
          ).toBe(HOLDER_A);
     });

     it('returns an empty string when there is no holder', () => {
          expect(component.getHolderDisplay(null)).toBe('');
     });

     it('parses numeric strings', () => {
          expect(component.parseFloat('12.5')).toBe(12.5);
     });

     it('returns false for non-MPToken ledger objects', () => {
          expect(component.isMPToken({ LedgerEntryType: 'Vault' })).toBeFalse();
     });

     it('returns true for MPToken ledger objects', () => {
          expect(component.isMPToken({ LedgerEntryType: 'MPToken' })).toBeTrue();
     });

     it('returns false for null MPToken input', () => {
          expect(component.isMPToken(null)).toBeFalse();
     });

     // -------------------------------------------------------------------------
     // Holder refresh and ledger lookup
     // -------------------------------------------------------------------------

     it('clears holder shares when a vault has no share MPT ID', async () => {
          const vault = makeMptVault({
               shareMPTID: undefined,
          });

          existingVaults.set([vault]);

          await component.refreshHolders(vault);

          expect(vaultStore.setField).toHaveBeenCalledWith(
               'existingVaults',
               jasmine.arrayContaining([
                    jasmine.objectContaining({
                         id: 'vault-mpt',
                         Shares: [],
                    }),
               ])
          );
          expect(vaultCache.setVault).toHaveBeenCalledWith('vault-mpt', jasmine.objectContaining({ Shares: [] }));
     });

     it('returns early when the validated environment has no client', async () => {
          vaultViewModel.txEnvironmentService.getValidatedEnvironment.and.resolveTo(null);

          await component.refreshHolders(makeMptVault());

          expect(mptUtil.getMptAssetScale).not.toHaveBeenCalled();
          expect(xrplCache.getMptTokens).not.toHaveBeenCalled();
     });

     it('refreshes MPT holder shares and stores the refreshed vault in the cache', async () => {
          const vault = makeMptVault();
          existingVaults.set([vault]);

          vaultViewModel.txEnvironmentService.getValidatedEnvironment.and.resolveTo({
               client: {},
          });

          const fetchSpy = spyOn(component, 'fetchHoldersFromLedger').and.resolveTo([{ id: HOLDER_A, balance: '700' }]);

          await component.refreshHolders(vault);

          expect(mptUtil.getMptAssetScale).toHaveBeenCalledWith(jasmine.any(Object), 'underlying-mpt-id');
          expect(vaultStore.setField).toHaveBeenCalledWith('assetScale', 6);
          expect(fetchSpy).toHaveBeenCalledWith('share-mpt-id', jasmine.any(Array));
          expect(vaultCache.setVault).toHaveBeenCalledWith(
               'vault-mpt',
               jasmine.objectContaining({
                    Shares: [{ Holder: HOLDER_A, Amount: '700' }],
               })
          );
     });

     it('includes existing share holders when refreshing vault holders', async () => {
          const vault = makeMptVault({
               Shares: [
                    { Holder: HOLDER_A, Amount: '500' },
                    { Account: HOLDER_B, Amount: '250' },
               ],
          });
          existingVaults.set([vault]);

          vaultViewModel.txEnvironmentService.getValidatedEnvironment.and.resolveTo({
               client: {},
          });

          const fetchSpy = spyOn(component, 'fetchHoldersFromLedger').and.resolveTo([]);

          await component.refreshHolders(vault);

          expect(fetchSpy).toHaveBeenCalledWith('share-mpt-id', jasmine.arrayContaining([HOLDER_A, HOLDER_B]));
     });

     it('handles errors while refreshing holders without throwing', async () => {
          const vault = makeMptVault();

          vaultViewModel.txEnvironmentService.getValidatedEnvironment.and.rejectWith(new Error('Environment unavailable'));

          await expectAsync(component.refreshHolders(vault)).toBeResolved();
     });

     it('returns no ledger holders when the validated environment has no client', async () => {
          vaultViewModel.txEnvironmentService.getValidatedEnvironment.and.resolveTo(null);

          await expectAsync(component.fetchHoldersFromLedger('share-mpt-id', [HOLDER_A])).toBeResolvedTo([]);
     });

     it('finds matching MPToken objects and returns positive balances', async () => {
          vaultViewModel.txEnvironmentService.getValidatedEnvironment.and.resolveTo({
               client: {},
          });

          xrplCache.getMptTokens.and.resolveTo({
               result: {
                    account_objects: [
                         {
                              LedgerEntryType: 'MPToken',
                              MPTokenIssuanceID: 'share-mpt-id',
                              MPTAmount: '250',
                         },
                         {
                              LedgerEntryType: 'MPToken',
                              MPTokenIssuanceID: 'another-mpt-id',
                              MPTAmount: '100',
                         },
                    ],
               },
          });

          const result = await component.fetchHoldersFromLedger('share-mpt-id', [HOLDER_A]);

          expect(result).toEqual([{ id: HOLDER_A, balance: '250' }]);
          expect(xrplCache.getMptTokens).toHaveBeenCalledWith(jasmine.any(Object), HOLDER_A, 'share-mpt-id', true);
     });

     it('supports alternate MPT issuance and balance property names', async () => {
          vaultViewModel.txEnvironmentService.getValidatedEnvironment.and.resolveTo({
               client: {},
          });

          xrplCache.getMptTokens.and.resolveTo({
               result: {
                    account_objects: [
                         {
                              LedgerEntryType: 'MPToken',
                              mpt_issuance_id: 'share-mpt-id',
                              balance: '75',
                         },
                    ],
               },
          });

          const result = await component.fetchHoldersFromLedger('share-mpt-id', [HOLDER_A]);

          expect(result).toEqual([{ id: HOLDER_A, balance: '75' }]);
     });

     it('ignores MPToken objects with zero balances', async () => {
          vaultViewModel.txEnvironmentService.getValidatedEnvironment.and.resolveTo({
               client: {},
          });

          xrplCache.getMptTokens.and.resolveTo({
               result: {
                    account_objects: [
                         {
                              LedgerEntryType: 'MPToken',
                              MPTokenIssuanceID: 'share-mpt-id',
                              MPTAmount: '0',
                         },
                    ],
               },
          });

          const result = await component.fetchHoldersFromLedger('share-mpt-id', [HOLDER_A]);

          expect(result).toEqual([]);
     });

     it('continues fetching other holders when one ledger lookup fails', async () => {
          vaultViewModel.txEnvironmentService.getValidatedEnvironment.and.resolveTo({
               client: {},
          });

          xrplCache.getMptTokens.and.callFake(async (_client: any, address: string) => {
               if (address === HOLDER_A) {
                    throw new Error('Request failed');
               }

               return {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'MPToken',
                                   MPTokenIssuanceID: 'share-mpt-id',
                                   MPTAmount: '50',
                              },
                         ],
                    },
               };
          });

          const result = await component.fetchHoldersFromLedger('share-mpt-id', [HOLDER_A, HOLDER_B]);

          expect(result).toEqual([{ id: HOLDER_B, balance: '50' }]);
     });

     it('returns an empty holder list when the outer ledger lookup fails', async () => {
          vaultViewModel.txEnvironmentService.getValidatedEnvironment.and.rejectWith(new Error('Environment unavailable'));

          await expectAsync(component.fetchHoldersFromLedger('share-mpt-id', [HOLDER_A])).toBeResolvedTo([]);
     });

     // -------------------------------------------------------------------------
     // UI helpers and reset methods
     // -------------------------------------------------------------------------

     it('toggles the vault selector helper', () => {
          expect(component.showVaultSelectorHelper()).toBeFalse();

          component.toggleVaultSelectorHelper();
          expect(component.showVaultSelectorHelper()).toBeTrue();

          component.toggleVaultSelectorHelper();
          expect(component.showVaultSelectorHelper()).toBeFalse();
     });

     it('toggles the holder helper', () => {
          component.toggleHolderHelper();
          expect(component.showHolderHelper()).toBeTrue();

          component.toggleHolderHelper();
          expect(component.showHolderHelper()).toBeFalse();
     });

     it('toggles the clawback amount helper', () => {
          component.toggleAmountHelper();
          expect(component.showClawbackAmountHelper()).toBeTrue();

          component.toggleAmountHelper();
          expect(component.showClawbackAmountHelper()).toBeFalse();
     });

     it('toggles the vault owner helper', () => {
          component.toggleVaultOwnerHelper();
          expect(component.showVaultOwnerHelper()).toBeTrue();

          component.toggleVaultOwnerHelper();
          expect(component.showVaultOwnerHelper()).toBeFalse();
     });

     it('toggles the vault amount helper', () => {
          component.toggleVaultAmountHelper();
          expect(component.showVaultAmountHelper()).toBeTrue();

          component.toggleVaultAmountHelper();
          expect(component.showVaultAmountHelper()).toBeFalse();
     });

     it('clears the clawback amount field', () => {
          clawbackAmount.set('100');

          component.clearField('clawbackAmount');

          expect(clawbackAmount()).toBe('');
          expect(vaultStore.setField).toHaveBeenCalledWith('clawbackAmount', '');
     });

     it('resets validation touched and dirty state', () => {
          component.onHolderSelected({
               id: HOLDER_A,
               display: 'Holder A',
          });
          component.clawbackAmount = '100';
          component.handleVaultSearchQueryChange('vault');
          component.onVaultSearchValidationChange(false);

          component.resetValidationState();

          expect((component as any).isVaultSelectorTouched()).toBeFalse();
          expect((component as any).isHolderTouched()).toBeFalse();
          expect((component as any).isAmountTouched()).toBeFalse();
          expect((component as any).isFormDirty()).toBeFalse();
     });

     it('exposes the active tab from the vault view model', () => {
          expect(component.activeTab).toBe('vaultClawback');
     });
});
