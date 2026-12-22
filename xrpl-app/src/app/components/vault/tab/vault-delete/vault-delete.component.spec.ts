import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VaultDeleteComponent } from './vault-delete.component';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';
import { XrplCacheService } from '../../../../services/xrpl-cache/xrpl-cache.service';

describe('VaultDeleteComponent', () => {
     let component: VaultDeleteComponent;
     let fixture: ComponentFixture<VaultDeleteComponent>;
     let txEnv: TxEnvironmentService;
     let xrplCache: XrplCacheService;

     const vaultId = 'vault-1';
     const owner = 'rOwner';
     const pseudo = 'rPseudo';

     const makeVault = (overrides: any = {}) => ({
          index: vaultId,
          Asset: { currency: 'XRP' },
          AssetsAvailable: '0',
          AssetsTotal: '0',
          ...overrides,
     });

     const makeClient = (requestResult: any = { result: {} }) => ({
          request: jasmine.createSpy('request').and.resolveTo(requestResult),
     });

     const configureCheck = (
          vault: any,
          options: {
               ownerObjects?: any[];
               pseudoObjects?: any[];
               brokerObjects?: Record<string, any[]>;
               vaultResult?: any;
               request?: jasmine.Spy;
               environment?: any;
               getObjectsError?: boolean;
          } = {}
     ) => {
          const client = {
               request: options.request ?? jasmine.createSpy('request').and.resolveTo({ result: {} }),
          };

          spyOn(txEnv, 'getValidatedEnvironment').and.resolveTo(options.environment === undefined ? ({ client } as any) : options.environment);

          spyOn(xrplCache, 'getVaultInfo').and.resolveTo(options.vaultResult ?? ({ result: { vault } } as any));

          spyOn(xrplCache, 'getAccountObjects').and.callFake(async (_client: any, account: string) => {
               if (options.getObjectsError) {
                    throw new Error('Account objects unavailable');
               }

               const objects = options.brokerObjects?.[account] ?? (account === owner ? (options.ownerObjects ?? []) : account === pseudo ? (options.pseudoObjects ?? []) : []);

               return {
                    result: {
                         account_objects: objects,
                    },
               } as any;
          });

          return client;
     };

     const selectStoreVault = (id: string | null = vaultId) => {
          component.vaultStoreService.setField('selectedVaultId', id);
     };

     const runCheck = async (id: string = vaultId) => {
          selectStoreVault(id);
          await (component as any).checkVaultDeletionObligations(id);
     };

     beforeEach(async () => {
          await TestBed.configureTestingModule({
               imports: [VaultDeleteComponent],
          })
               .overrideComponent(VaultDeleteComponent, {
                    set: { template: '' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(VaultDeleteComponent);
          component = fixture.componentInstance;

          txEnv = TestBed.inject(TxEnvironmentService);
          xrplCache = TestBed.inject(XrplCacheService);

          fixture.detectChanges();
     });

     // ---------------------------------------------------------
     // Component initialization
     // ---------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('initializes all helper signals as false', () => {
          expect(component.showVaultSelectorHelper()).toBeFalse();
          expect(component.showVaultSequenceHelper()).toBeFalse();
          expect(component.showVaultOwnerHelper()).toBeFalse();
          expect(component.showVaultAmountHelper()).toBeFalse();
          expect(component.showVaultWithdrawalPolicyHelper()).toBeFalse();
          expect(component.showVaultFlagsHelper()).toBeFalse();
          expect(component.showVaultShareMPTIDHelper()).toBeFalse();
          expect(component.showVaultDataHelper()).toBeFalse();
     });

     it('exposes the active tab from the view model', () => {
          expect(component.activeTab).toBe(component.viewModel.activeTab());
     });

     // ---------------------------------------------------------
     // Search validation
     // ---------------------------------------------------------

     it('does not report validation errors before search interaction', () => {
          component.onVaultSearchValidationChange(false);

          expect(component.validationErrorMessages()).toEqual([]);
     });

     it('does not report validation errors for a valid search', () => {
          component.handleVaultSearchQueryChange('vault-1');
          component.onVaultSearchValidationChange(true);

          expect(component.validationErrorMessages()).toEqual([]);
     });

     it('reports an invalid vault search', () => {
          component.handleVaultSearchQueryChange('vault-1');
          component.onVaultSearchValidationChange(false);

          expect(component.validationErrorMessages()).toEqual(['No matching vault found.']);
     });

     it('trims search queries before storing them', () => {
          component.handleVaultSearchQueryChange('  vault-1  ');

          expect((component as any).vaultSearchQuery()).toBe('vault-1');
          expect((component as any).vaultSearchInteracted()).toBeTrue();
     });

     it('clears the search interaction state for an empty query', () => {
          component.handleVaultSearchQueryChange('vault-1');
          component.handleVaultSearchQueryChange('   ');

          expect((component as any).vaultSearchQuery()).toBe('');
          expect((component as any).vaultSearchInteracted()).toBeFalse();
          expect(component.validationErrorMessages()).toEqual([]);
     });

     it('handles null search queries', () => {
          component.handleVaultSearchQueryChange(null as any);

          expect((component as any).vaultSearchQuery()).toBe('');
          expect((component as any).vaultSearchInteracted()).toBeFalse();
     });

     // ---------------------------------------------------------
     // Helper toggles
     // ---------------------------------------------------------

     it('toggles the vault selector helper', () => {
          component.toggleVaultSelectorHelper();
          expect(component.showVaultSelectorHelper()).toBeTrue();

          component.toggleVaultSelectorHelper();
          expect(component.showVaultSelectorHelper()).toBeFalse();
     });

     it('toggles the vault sequence helper', () => {
          component.toggleVaultSequenceHelper();
          expect(component.showVaultSequenceHelper()).toBeTrue();

          component.toggleVaultSequenceHelper();
          expect(component.showVaultSequenceHelper()).toBeFalse();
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

     it('toggles the withdrawal policy helper', () => {
          component.toggleVaultWithdrawalPolicyHelper();
          expect(component.showVaultWithdrawalPolicyHelper()).toBeTrue();

          component.toggleVaultWithdrawalPolicyHelper();
          expect(component.showVaultWithdrawalPolicyHelper()).toBeFalse();
     });

     it('toggles the vault flags helper', () => {
          component.toggleVaultFlagsHelper();
          expect(component.showVaultFlagsHelper()).toBeTrue();

          component.toggleVaultFlagsHelper();
          expect(component.showVaultFlagsHelper()).toBeFalse();
     });

     it('toggles the share MPT ID helper', () => {
          component.toggleVaultShareMPTIDHelper();
          expect(component.showVaultShareMPTIDHelper()).toBeTrue();

          component.toggleVaultShareMPTIDHelper();
          expect(component.showVaultShareMPTIDHelper()).toBeFalse();
     });

     it('toggles the vault data helper', () => {
          component.toggleVaultDataHelper();
          expect(component.showVaultDataHelper()).toBeTrue();

          component.toggleVaultDataHelper();
          expect(component.showVaultDataHelper()).toBeFalse();
     });

     it('executes resetValidationState without errors', () => {
          expect(() => component.resetValidationState()).not.toThrow();
     });

     // ---------------------------------------------------------
     // Vault selection and lookup
     // ---------------------------------------------------------

     it('returns vault items using the selected wallet address', () => {
          const walletManager = (component as any).walletManager;
          const vaultUtil = component.vaultUtilService;
          const store = component.vaultStoreService;

          store.setField('existingVaults', []);

          spyOn(walletManager, 'getSelectedWallet').and.returnValue({
               address: 'rWallet',
          });

          const itemsSpy = spyOn(vaultUtil, 'vaultItems').and.returnValue([]);

          expect(component.vaultItems()).toEqual([]);
          expect(itemsSpy).toHaveBeenCalledWith([], 'rWallet');
     });

     it('uses an empty address when no wallet is selected', () => {
          const walletManager = (component as any).walletManager;
          const vaultUtil = component.vaultUtilService;

          spyOn(walletManager, 'getSelectedWallet').and.returnValue(null);
          const itemsSpy = spyOn(vaultUtil, 'vaultItems').and.returnValue([]);

          component.vaultItems();

          expect(itemsSpy).toHaveBeenCalledWith(component.vaultStoreService.existingVaults(), '');
     });

     it('returns the selected vault item', () => {
          const vaultUtil = component.vaultUtilService;

          spyOn(component, 'vaultItems').and.returnValue([{ id: vaultId, display: 'Vault 1' }] as any);

          const selectedSpy = spyOn(vaultUtil, 'selectedVaultItem').and.returnValue({ id: vaultId, display: 'Vault 1' } as any);

          expect(component.selectedVaultItem()).toEqual({
               id: vaultId,
               display: 'Vault 1',
          });

          expect(selectedSpy).toHaveBeenCalledWith([{ id: vaultId, display: 'Vault 1' }], component.vaultStoreService.selectedVaultId());
     });

     it('returns null when no vault is selected', () => {
          component.vaultStoreService.setField('existingVaults', [makeVault()]);

          selectStoreVault(null);

          expect(component.getSelectedVault()).toBeNull();
     });

     it('finds a vault using its index', () => {
          component.vaultStoreService.setField('existingVaults', [makeVault()]);

          selectStoreVault(vaultId);

          expect(component.getSelectedVault()?.index).toBe(vaultId);
     });

     it('finds a vault using its ID when the index does not match', () => {
          component.vaultStoreService.setField('existingVaults', [{ id: vaultId }]);

          selectStoreVault(vaultId);

          expect(component.getSelectedVault()?.id).toBe(vaultId);
     });

     it('returns null when the selected vault does not exist', () => {
          component.vaultStoreService.setField('existingVaults', []);

          selectStoreVault('missing-vault');

          expect(component.getSelectedVault()).toBeNull();
     });

     it('selects a vault and stores its sequence', () => {
          component.vaultStoreService.setField('existingVaults', [
               makeVault({
                    VaultSequence: 25,
               }),
          ]);

          const spy = spyOn(component as any, 'checkVaultDeletionObligations').and.resolveTo();

          component.onVaultSelected({
               id: vaultId,
               display: 'Vault 1',
          } as any);

          expect(component.vaultStoreService.selectedVaultId()).toBe(vaultId);
          expect(component.vaultStoreService.selectedVaultSequence()).toBe(25);
          expect(spy).toHaveBeenCalledWith(vaultId);
     });

     it('uses Sequence when VaultSequence is unavailable', () => {
          component.vaultStoreService.setField('existingVaults', [
               makeVault({
                    VaultSequence: undefined,
                    Sequence: 50,
               }),
          ]);

          spyOn(component as any, 'checkVaultDeletionObligations').and.resolveTo();

          component.onVaultSelected({
               id: vaultId,
               display: 'Vault 1',
          } as any);

          expect(component.vaultStoreService.selectedVaultSequence()).toBe(50);
     });

     it('does nothing when the selected vault cannot be found', () => {
          component.vaultStoreService.setField('existingVaults', []);

          const spy = spyOn(component as any, 'checkVaultDeletionObligations').and.resolveTo();

          component.onVaultSelected({
               id: 'missing-vault',
               display: 'Missing',
          } as any);

          expect(spy).not.toHaveBeenCalled();
     });

     it('clears the vault selection when a null item is selected', () => {
          selectStoreVault(vaultId);

          component.vaultDeletionCheckedVaultId.set(vaultId);
          component.vaultDeletionObligations.set(['Assets Total: 10']);
          component.vaultDeletionCheckError.set('Error');
          component.vaultDeletionCheckLoading.set(true);
          component.handleVaultSearchQueryChange('vault');

          component.onVaultSelected(null);

          expect(component.vaultStoreService.selectedVaultId()).toBeNull();
          expect(component.vaultStoreService.selectedVaultSequence()).toBeNull();
          expect(component.vaultDeletionCheckedVaultId()).toBeNull();
          expect(component.vaultDeletionObligations()).toEqual([]);
          expect(component.vaultDeletionCheckError()).toBe('');
          expect(component.vaultDeletionCheckLoading()).toBeFalse();
          expect((component as any).vaultSearchQuery()).toBe('');
          expect((component as any).vaultSearchInteracted()).toBeFalse();
     });

     it('clears the vault selection when an item without an ID is selected', () => {
          selectStoreVault(vaultId);

          component.onVaultSelected({
               display: 'Invalid',
          } as any);

          expect(component.vaultStoreService.selectedVaultId()).toBeNull();
     });

     // ---------------------------------------------------------
     // Vault metadata
     // ---------------------------------------------------------

     it('returns N/A for amount when no vault is selected', () => {
          expect(component.selectedVaultAmount()).toBe('N/A');
          expect(component.selectedVaultAmountFull()).toBe('N/A');
     });

     it('formats XRP vault amounts', () => {
          component.vaultStoreService.setField('existingVaults', [
               makeVault({
                    Asset: 'XRP',
                    AssetsMaximum: '2000000',
               }),
          ]);

          selectStoreVault(vaultId);

          expect(component.selectedVaultAmount()).not.toBe('N/A');
          expect(component.selectedVaultAmountFull()).not.toBe('N/A');
     });

     it('uses SendMax when Asset is unavailable', () => {
          component.vaultStoreService.setField('existingVaults', [
               makeVault({
                    Asset: undefined,
                    SendMax: 'XRP',
                    AssetsMaximum: '1000000',
               }),
          ]);

          selectStoreVault(vaultId);

          expect(component.selectedVaultAmount()).not.toBe('N/A');
     });

     it('returns the asset type and details through the utility service', () => {
          component.vaultStoreService.setField('existingVaults', [makeVault()]);

          selectStoreVault(vaultId);

          expect(component.getAssetType()).toBe(component.vaultUtilService.getAssetType(component.getSelectedVault()));

          expect(component.getAssetDetails()).toEqual(component.vaultUtilService.getAssetDetails(component.getSelectedVault()));
     });

     it('returns empty metadata for an unselected vault', () => {
          selectStoreVault(null);

          expect(component.getAssetDetails()).toEqual({
               currency: '',
               issuer: '',
               mptId: '',
          });

          expect(component.selectedVaultOwner()).toBe('');
          expect(component.selectedVaultShareMPTID()).toBe('N/A');
          expect(component.selectedVaultWithdrawalPolicy()).toBe(-1);
          expect(component.selectedVaultFlags()).toBe(0);
          expect(component.selectedVaultData()).toBe('N/A');
     });

     it('returns the vault owner using the display address utility', () => {
          component.vaultStoreService.setField('existingVaults', [makeVault({ owner })]);

          selectStoreVault(vaultId);

          const spy = spyOn(component.vaultUtilService, 'getDisplayAddress').and.returnValue('Display Owner');

          expect(component.selectedVaultOwner()).toBe('Display Owner');
          expect(spy).toHaveBeenCalledWith(owner);
     });

     it('uses Account when owner is unavailable', () => {
          component.vaultStoreService.setField('existingVaults', [
               makeVault({
                    owner: undefined,
                    Account: pseudo,
               }),
          ]);

          selectStoreVault(vaultId);

          const spy = spyOn(component.vaultUtilService, 'getDisplayAddress').and.returnValue('Display Account');

          expect(component.selectedVaultOwner()).toBe('Display Account');
          expect(spy).toHaveBeenCalledWith(pseudo);
     });

     it('returns decoded vault data', () => {
          component.vaultStoreService.setField('existingVaults', [makeVault({ Data: '3132' })]);

          selectStoreVault(vaultId);

          spyOn(component.vaultUtilService, 'decodeVaultData').and.returnValue('Decoded Data');

          expect(component.selectedVaultData()).toBe('Decoded Data');
     });

     it('returns original vault data when decoding returns an empty value', () => {
          component.vaultStoreService.setField('existingVaults', [makeVault({ Data: '3132' })]);

          selectStoreVault(vaultId);

          spyOn(component.vaultUtilService, 'decodeVaultData').and.returnValue('');

          expect(component.selectedVaultData()).toBe('3132');
     });

     it('returns original vault data when decoding throws', () => {
          component.vaultStoreService.setField('existingVaults', [makeVault({ Data: '3132' })]);

          selectStoreVault(vaultId);

          spyOn(component.vaultUtilService, 'decodeVaultData').and.throwError('Decode failed');

          expect(component.selectedVaultData()).toBe('3132');
     });

     it('returns N/A when vault data is missing', () => {
          component.vaultStoreService.setField('existingVaults', [makeVault({ Data: undefined })]);

          selectStoreVault(vaultId);

          expect(component.selectedVaultData()).toBe('N/A');
     });

     it('returns ShareMPTID when available', () => {
          component.vaultStoreService.setField('existingVaults', [makeVault({ ShareMPTID: 'share-123' })]);

          selectStoreVault(vaultId);

          expect(component.selectedVaultShareMPTID()).toBe('share-123');
     });

     it('returns the withdrawal policy and flags from the vault', () => {
          component.vaultStoreService.setField('existingVaults', [
               makeVault({
                    withdrawalPolicy: 1,
                    flags: 65536,
               }),
          ]);

          selectStoreVault(vaultId);

          expect(component.selectedVaultWithdrawalPolicy()).toBe(1);
          expect(component.selectedVaultFlags()).toBe(65536);
     });

     // ---------------------------------------------------------
     // Labels and flags
     // ---------------------------------------------------------

     it('returns withdrawal policy labels', () => {
          expect(component.getWithdrawalPolicyLabel(0)).toBe('Standard (0)');
          expect(component.getWithdrawalPolicyLabel(1)).toBe('First Come First Serve (1)');
          expect(component.getWithdrawalPolicyLabel(9)).toBe('Unknown (9)');
     });

     it('returns vault flag labels', () => {
          expect(component.getFlag(65536)).toBe('Private Vault (65536)');
          expect(component.getFlag(131072)).toBe('Share NonTransferable (131072)');
          expect(component.getFlag(0)).toBe('Default (0)');
          expect(component.getFlag(42)).toBe('Unknown (42)');
     });

     // ---------------------------------------------------------
     // Computed deletion eligibility
     // ---------------------------------------------------------

     it('does not allow deletion without a selected vault', () => {
          selectStoreVault(null);
          component.vaultDeletionCheckedVaultId.set(null);

          expect(component.canDeleteVault()).toBeFalse();
     });

     it('does not allow deletion before the vault has been checked', () => {
          selectStoreVault(vaultId);
          component.vaultDeletionCheckedVaultId.set(null);

          expect(component.canDeleteVault()).toBeFalse();
     });

     it('does not allow deletion while the check is loading', () => {
          selectStoreVault(vaultId);
          component.vaultDeletionCheckedVaultId.set(vaultId);
          component.vaultDeletionCheckLoading.set(true);

          expect(component.canDeleteVault()).toBeFalse();
     });

     it('does not allow deletion when obligations exist', () => {
          selectStoreVault(vaultId);
          component.vaultDeletionCheckedVaultId.set(vaultId);
          component.vaultDeletionObligations.set(['Assets Total: 10']);

          expect(component.canDeleteVault()).toBeFalse();
     });

     it('does not allow deletion when the check has an error', () => {
          selectStoreVault(vaultId);
          component.vaultDeletionCheckedVaultId.set(vaultId);
          component.vaultDeletionCheckError.set('Unable to verify');

          expect(component.canDeleteVault()).toBeFalse();
     });

     it('allows deletion after a successful check with no obligations', () => {
          selectStoreVault(vaultId);
          component.vaultDeletionCheckedVaultId.set(vaultId);
          component.vaultDeletionObligations.set([]);
          component.vaultDeletionCheckError.set('');
          component.vaultDeletionCheckLoading.set(false);

          expect(component.canDeleteVault()).toBeTrue();
     });

     // ---------------------------------------------------------
     // Non-zero asset value validation
     // ---------------------------------------------------------

     it('recognizes zero asset values', () => {
          const check = (component as any).isNonZeroAssetValue;

          expect(check('0')).toBeFalse();
          expect(check('0.0')).toBeFalse();
          expect(check('0.000')).toBeFalse();
          expect(check('+0')).toBeFalse();
          expect(check('-0.0')).toBeFalse();
          expect(check('   ')).toBeFalse();
          expect(check('')).toBeFalse();
     });

     it('recognizes non-zero asset values', () => {
          const check = (component as any).isNonZeroAssetValue;

          expect(check('1')).toBeTrue();
          expect(check('0.01')).toBeTrue();
          expect(check('-1')).toBeTrue();
          expect(check('+1')).toBeTrue();
          expect(check('abc')).toBeTrue();
     });

     // ---------------------------------------------------------
     // Deletion checks - successful baseline
     // ---------------------------------------------------------

     it('completes a deletion check with no obligations', async () => {
          configureCheck(makeVault());

          await runCheck();

          expect(component.vaultDeletionObligations()).toEqual([]);
          expect(component.vaultDeletionCheckError()).toBe('');
          expect(component.vaultDeletionCheckLoading()).toBeFalse();
          expect(component.vaultDeletionCheckedVaultId()).toBe(vaultId);
          expect(component.canDeleteVault()).toBeTrue();
     });

     it('uses the top-level vault response fallback', async () => {
          configureCheck(makeVault(), {
               vaultResult: {
                    vault: makeVault(),
               },
          });

          await runCheck();

          expect(component.vaultDeletionObligations()).toEqual([]);
     });

     it('uses the result node fallback', async () => {
          configureCheck(null, {
               vaultResult: {
                    result: {
                         node: makeVault(),
                    },
               },
          });

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('');
          expect(component.vaultDeletionObligations()).toEqual([]);
     });

     it('reports a missing vault response', async () => {
          configureCheck(null, {
               vaultResult: {
                    result: {},
               },
          });

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('Unable to load the selected vault.');
          expect(component.vaultDeletionCheckLoading()).toBeFalse();
          expect(component.canDeleteVault()).toBeFalse();
     });

     it('reports a missing XRPL client', async () => {
          configureCheck(makeVault(), {
               environment: null,
          });

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('Unable to connect to the XRP Ledger.');
          expect(component.vaultDeletionCheckLoading()).toBeFalse();
     });

     it('reports an undefined client', async () => {
          configureCheck(makeVault(), {
               environment: {},
          });

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('Unable to connect to the XRP Ledger.');
     });

     it('reports unexpected non-Error exceptions', async () => {
          spyOn(txEnv, 'getValidatedEnvironment').and.rejectWith('Unexpected failure');

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('Unable to check vault deletion obligations.');
          expect(component.vaultDeletionCheckLoading()).toBeFalse();
     });

     // ---------------------------------------------------------
     // Asset obligations
     // ---------------------------------------------------------

     it('reports non-zero available assets', async () => {
          configureCheck(
               makeVault({
                    AssetsAvailable: '10',
               })
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Assets Available: 10');
     });

     it('reports non-zero total assets', async () => {
          configureCheck(
               makeVault({
                    AssetsTotal: '25',
               })
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Assets Total: 25');
     });

     it('reports both available and total assets', async () => {
          configureCheck(
               makeVault({
                    AssetsAvailable: '10',
                    AssetsTotal: '20',
               })
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toEqual(['Assets Available: 10', 'Assets Total: 20']);
     });

     it('treats missing asset values as zero', async () => {
          configureCheck(
               makeVault({
                    AssetsAvailable: undefined,
                    AssetsTotal: undefined,
               })
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toEqual([]);
     });

     // ---------------------------------------------------------
     // Share MPT obligations
     // ---------------------------------------------------------

     it('reports outstanding vault shares from the vault response', async () => {
          configureCheck(
               makeVault({
                    ShareMPTID: 'share-123',
                    shares: {
                         OutstandingAmount: '50',
                    },
               })
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Outstanding vault shares: 50');
     });

     it('uses ShareMPTokenIssuanceID as the share ID fallback', async () => {
          configureCheck(
               makeVault({
                    ShareMPTokenIssuanceID: 'share-123',
               })
          );

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('');
     });

     it('uses lowercase shareMPTID as the share ID fallback', async () => {
          configureCheck(
               makeVault({
                    shareMPTID: 'share-123',
               })
          );

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('');
     });

     it('looks up the share issuance when outstanding amount is zero', async () => {
          const request = jasmine.createSpy('request').and.resolveTo({
               result: {
                    node: {
                         OutstandingAmount: '75',
                    },
               },
          });

          const client = makeClient();
          client.request = request;

          configureCheck(
               makeVault({
                    ShareMPTID: 'share-123',
               }),
               {
                    request,
               }
          );

          await runCheck();

          expect(request).toHaveBeenCalledWith({
               command: 'ledger_entry',
               mpt_issuance: 'share-123',
               ledger_index: 'validated',
          });

          expect(component.vaultDeletionObligations()).toContain('Outstanding vault shares: 75');
     });

     it('supports an object-valued OutstandingAmount from issuance lookup', async () => {
          const request = jasmine.createSpy('request').and.resolveTo({
               result: {
                    node: {
                         OutstandingAmount: {
                              value: '80',
                         },
                    },
               },
          });

          configureCheck(
               makeVault({
                    ShareMPTID: 'share-123',
               }),
               {
                    request,
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Outstanding vault shares: 80');
     });

     it('ignores issuance lookup errors', async () => {
          const request = jasmine.createSpy('request').and.rejectWith(new Error('Issuance unavailable'));

          configureCheck(
               makeVault({
                    ShareMPTID: 'share-123',
               }),
               {
                    request,
               }
          );

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('');
          expect(component.vaultDeletionCheckLoading()).toBeFalse();
     });

     it('does not look up issuance when there is no share MPT ID', async () => {
          const request = jasmine.createSpy('request');

          configureCheck(makeVault(), {
               request,
          });

          await runCheck();

          expect(request).not.toHaveBeenCalled();
     });

     // ---------------------------------------------------------
     // Owner and pseudo-account objects
     // ---------------------------------------------------------

     it('checks owner account objects', async () => {
          const getObjects = spyOn(xrplCache, 'getAccountObjects').and.resolveTo({
               result: {
                    account_objects: [],
               },
          } as any);

          configureCheck(
               makeVault({
                    Owner: owner,
               })
          );

          await runCheck();

          expect(getObjects).toHaveBeenCalledWith(jasmine.anything(), owner, true);
     });

     it('checks pseudo-account objects', async () => {
          const getObjects = spyOn(xrplCache, 'getAccountObjects').and.resolveTo({
               result: {
                    account_objects: [],
               },
          } as any);

          configureCheck(
               makeVault({
                    Account: pseudo,
               })
          );

          await runCheck();

          expect(getObjects).toHaveBeenCalledWith(jasmine.anything(), pseudo, true);
     });

     it('skips owner object lookup when no owner exists', async () => {
          const getObjects = spyOn(xrplCache, 'getAccountObjects').and.resolveTo({
               result: {
                    account_objects: [],
               },
          } as any);

          configureCheck(
               makeVault({
                    Owner: undefined,
               })
          );

          await runCheck();

          expect(getObjects).not.toHaveBeenCalled();
     });

     it('skips pseudo-account lookup when no account exists', async () => {
          const getObjects = spyOn(xrplCache, 'getAccountObjects').and.resolveTo({
               result: {
                    account_objects: [],
               },
          } as any);

          configureCheck(
               makeVault({
                    Account: undefined,
               })
          );

          await runCheck();

          expect(getObjects).not.toHaveBeenCalled();
     });

     it('handles missing account_objects arrays', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
                    Account: pseudo,
               }),
               {
                    ownerObjects: undefined,
                    pseudoObjects: undefined,
               }
          );

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('');
     });

     it('handles account object lookup errors', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    getObjectsError: true,
               }
          );

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('Account objects unavailable');
     });

     // ---------------------------------------------------------
     // Pseudo-account trust lines and MPT issuance
     // ---------------------------------------------------------

     it('reports non-zero pseudo-account IOU trust-line balances', async () => {
          configureCheck(
               makeVault({
                    Account: pseudo,
               }),
               {
                    pseudoObjects: [
                         {
                              LedgerEntryType: 'RippleState',
                              Balance: {
                                   value: '15',
                              },
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Vault pseudo-account has an IOU trust-line balance: 15');
     });

     it('supports string trust-line balances', async () => {
          configureCheck(
               makeVault({
                    Account: pseudo,
               }),
               {
                    pseudoObjects: [
                         {
                              LedgerEntryType: 'RippleState',
                              Balance: '25',
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Vault pseudo-account has an IOU trust-line balance: 25');
     });

     it('ignores zero trust-line balances', async () => {
          configureCheck(
               makeVault({
                    Account: pseudo,
               }),
               {
                    pseudoObjects: [
                         {
                              LedgerEntryType: 'RippleState',
                              Balance: {
                                   value: '0',
                              },
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toEqual([]);
     });

     it('skips the vault share MPT issuance object', async () => {
          configureCheck(
               makeVault({
                    Account: pseudo,
                    ShareMPTID: 'share-123',
               }),
               {
                    pseudoObjects: [
                         {
                              LedgerEntryType: 'MPTokenIssuance',
                              mpt_issuance_id: 'share-123',
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toEqual([]);
     });

     it('supports MPTokenIssuanceID when matching share issuance objects', async () => {
          configureCheck(
               makeVault({
                    Account: pseudo,
                    ShareMPTID: 'share-123',
               }),
               {
                    pseudoObjects: [
                         {
                              LedgerEntryType: 'MPTokenIssuance',
                              MPTokenIssuanceID: 'share-123',
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toEqual([]);
     });

     it('does not skip unrelated MPT issuance objects', async () => {
          configureCheck(
               makeVault({
                    Account: pseudo,
                    ShareMPTID: 'share-123',
               }),
               {
                    pseudoObjects: [
                         {
                              LedgerEntryType: 'MPTokenIssuance',
                              mpt_issuance_id: 'different-share',
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toEqual([]);
     });

     it('does not skip MPT issuance objects when no share ID exists', async () => {
          configureCheck(
               makeVault({
                    Account: pseudo,
               }),
               {
                    pseudoObjects: [
                         {
                              LedgerEntryType: 'MPTokenIssuance',
                              mpt_issuance_id: 'other-share',
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toEqual([]);
     });

     // ---------------------------------------------------------
     // Loan Broker discovery
     // ---------------------------------------------------------

     it('discovers Loan Brokers belonging to the vault owner', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker attached to vault: broker-1');
     });

     it('discovers Loan Brokers belonging to the pseudo-account', async () => {
          configureCheck(
               makeVault({
                    Account: pseudo,
               }),
               {
                    pseudoObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker attached to vault: broker-1');
     });

     it('does not include Loan Brokers belonging to another vault', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: 'different-vault',
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toEqual([]);
     });

     it('does not add duplicate Loan Brokers discovered from both accounts', async () => {
          const broker = {
               LedgerEntryType: 'LoanBroker',
               index: 'broker-1',
               VaultID: vaultId,
          };

          configureCheck(
               makeVault({
                    Owner: owner,
                    Account: pseudo,
               }),
               {
                    ownerObjects: [broker],
                    pseudoObjects: [broker],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations().filter(item => item === 'Loan Broker attached to vault: broker-1').length).toBe(1);
     });

     // ---------------------------------------------------------
     // Loan Broker obligations
     // ---------------------------------------------------------

     it('reports a Loan Broker with no additional obligations', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              OwnerCount: 0,
                              DebtTotal: '0',
                              CoverAvailable: '0',
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker attached to vault: broker-1');

          expect(component.vaultDeletionObligations().length).toBe(1);
     });

     it('uses LoanBrokerID when broker index is unavailable', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              LoanBrokerID: 'broker-id',
                              VaultID: vaultId,
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker attached to vault: broker-id');
     });

     it('uses an unknown broker ID when both identifiers are missing', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              VaultID: vaultId,
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker attached to vault: unknown broker ID');
     });

     it('reports a Loan Broker with one active ledger obligation', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              OwnerCount: 1,
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker broker-1 has 1 active ledger obligation');
     });

     it('reports multiple active Loan Broker ledger obligations', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              OwnerCount: 3,
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker broker-1 has 3 active ledger obligations');
     });

     it('reports remaining Loan Broker debt', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              DebtTotal: '100',
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker broker-1 has remaining debt: 100');
     });

     it('reports available Loan Broker cover', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              CoverAvailable: '50',
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker broker-1 has cover balance: 50');
     });

     it('does not report zero debt or cover balances', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              DebtTotal: '0',
                              CoverAvailable: '0',
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).not.toContain('Loan Broker broker-1 has remaining debt: 0');

          expect(component.vaultDeletionObligations()).not.toContain('Loan Broker broker-1 has cover balance: 0');
     });

     // ---------------------------------------------------------
     // Loan Broker frozen trust lines
     // ---------------------------------------------------------

     it('checks frozen trust lines for non-XRP broker cover', async () => {
          const request = jasmine.createSpy('request').and.callFake(async (args: any) => {
               if (args.command === 'account_lines') {
                    return {
                         result: {
                              lines: [
                                   {
                                        currency: 'USD',
                                        freeze: true,
                                   },
                              ],
                         },
                    };
               }

               return { result: {} };
          });

          configureCheck(
               makeVault({
                    Owner: owner,
                    Asset: {
                         currency: 'USD',
                         issuer: 'rIssuer',
                    },
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              CoverAvailable: '100',
                              Account: 'rBroker',
                         },
                    ],
                    request,
               }
          );

          await runCheck();

          expect(request).toHaveBeenCalledWith(
               jasmine.objectContaining({
                    command: 'account_lines',
                    account: owner,
               })
          );

          expect(component.vaultDeletionObligations()).toContain(`Loan Broker cover is blocked by a frozen or locked trust line for ${owner}`);
     });

     it('checks freeze_peer trust lines', async () => {
          const request = jasmine.createSpy('request').and.callFake(async (args: any) => ({
               result: {
                    lines: args.command === 'account_lines' ? [{ currency: 'USD', freeze_peer: true }] : [],
               },
          }));

          configureCheck(
               makeVault({
                    Owner: owner,
                    Asset: { currency: 'USD' },
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              CoverAvailable: '10',
                         },
                    ],
                    request,
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain(`Loan Broker cover is blocked by a frozen or locked trust line for ${owner}`);
     });

     it('checks deep_freeze trust lines', async () => {
          const request = jasmine.createSpy('request').and.callFake(async (args: any) => ({
               result: {
                    lines: args.command === 'account_lines' ? [{ currency: 'USD', deep_freeze: true }] : [],
               },
          }));

          configureCheck(
               makeVault({
                    Owner: owner,
                    Asset: { currency: 'USD' },
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              CoverAvailable: '10',
                         },
                    ],
                    request,
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain(`Loan Broker cover is blocked by a frozen or locked trust line for ${owner}`);
     });

     it('does not report trust lines with a different currency', async () => {
          const request = jasmine.createSpy('request').and.callFake(async (args: any) => ({
               result: {
                    lines: args.command === 'account_lines' ? [{ currency: 'EUR', freeze: true }] : [],
               },
          }));

          configureCheck(
               makeVault({
                    Owner: owner,
                    Asset: { currency: 'USD' },
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              CoverAvailable: '10',
                         },
                    ],
                    request,
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations().some(item => item.includes('frozen or locked trust line'))).toBeFalse();
     });

     it('does not check frozen trust lines for XRP assets', async () => {
          const request = jasmine.createSpy('request');

          configureCheck(
               makeVault({
                    Owner: owner,
                    Asset: { currency: 'XRP' },
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              CoverAvailable: '10',
                         },
                    ],
                    request,
               }
          );

          await runCheck();

          expect(request).not.toHaveBeenCalled();
     });

     it('ignores account_lines request errors', async () => {
          const request = jasmine.createSpy('request').and.callFake(async (args: any) => {
               if (args.command === 'account_lines') {
                    throw new Error('Lines unavailable');
               }

               return { result: {} };
          });

          configureCheck(
               makeVault({
                    Owner: owner,
                    Asset: { currency: 'USD' },
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              CoverAvailable: '10',
                         },
                    ],
                    request,
               }
          );

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('');
          expect(component.vaultDeletionCheckLoading()).toBeFalse();
     });

     // ---------------------------------------------------------
     // Loan Broker pseudo-account
     // ---------------------------------------------------------

     it('reports a Loan Broker pseudo-account with one owned object', async () => {
          const request = jasmine.createSpy('request').and.callFake(async (args: any) => ({
               result: {
                    account_data: {
                         OwnerCount: 1,
                    },
                    lines: [],
               },
          }));

          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                         },
                    ],
                    request,
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker pseudo-account rBroker owns 1 ledger object');
     });

     it('reports multiple Loan Broker pseudo-account objects', async () => {
          const request = jasmine.createSpy('request').and.callFake(async () => ({
               result: {
                    account_data: {
                         OwnerCount: 5,
                    },
               },
          }));

          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                         },
                    ],
                    request,
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker pseudo-account rBroker owns 5 ledger objects');
     });

     it('does not report zero Loan Broker pseudo-account objects', async () => {
          const request = jasmine.createSpy('request').and.resolveTo({
               result: {
                    account_data: {
                         OwnerCount: 0,
                    },
               },
          });

          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                         },
                    ],
                    request,
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations().some(item => item.includes('pseudo-account rBroker owns'))).toBeFalse();
     });

     it('ignores Loan Broker pseudo-account info request errors', async () => {
          const request = jasmine.createSpy('request').and.rejectWith(new Error('Account info unavailable'));

          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                         },
                    ],
                    request,
               }
          );

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('');
     });

     it('reports Loan Broker pseudo-account IOU balances', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                         },
                    ],
                    brokerObjects: {
                         rBroker: [
                              {
                                   LedgerEntryType: 'RippleState',
                                   Balance: {
                                        value: '12',
                                   },
                              },
                         ],
                    },
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker pseudo-account rBroker has an IOU balance: 12');
     });

     it('supports string Loan Broker pseudo-account IOU balances', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                         },
                    ],
                    brokerObjects: {
                         rBroker: [
                              {
                                   LedgerEntryType: 'RippleState',
                                   Balance: '12',
                              },
                         ],
                    },
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker pseudo-account rBroker has an IOU balance: 12');
     });

     it('ignores Loan Broker pseudo-account object lookup errors', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                         },
                    ],
                    brokerObjects: {
                         rBroker: [],
                    },
               }
          );

          const original = xrplCache.getAccountObjects as jasmine.Spy;

          original.and.callFake(async (_client: any, account: string) => {
               if (account === 'rBroker') {
                    throw new Error('Broker objects unavailable');
               }

               return {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'LoanBroker',
                                   index: 'broker-1',
                                   VaultID: vaultId,
                                   Account: 'rBroker',
                              },
                         ],
                    },
               } as any;
          });

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('');
     });

     // ---------------------------------------------------------
     // Loan discovery and obligations
     // ---------------------------------------------------------

     it('finds loans attached to a Loan Broker', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                         },
                    ],
                    brokerObjects: {
                         rBroker: [
                              {
                                   LedgerEntryType: 'Loan',
                                   index: 'loan-1',
                                   LoanBrokerID: 'broker-1',
                                   PaymentRemaining: 3,
                              },
                         ],
                    },
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan attached to Loan Broker broker-1: loan-1 (3 payments remaining)');
     });

     it('uses LoanID when a loan index is unavailable', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                         },
                    ],
                    brokerObjects: {
                         rBroker: [
                              {
                                   LedgerEntryType: 'Loan',
                                   LoanID: 'loan-id',
                                   LoanBrokerID: 'broker-1',
                                   PaymentRemaining: 2,
                              },
                         ],
                    },
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan attached to Loan Broker broker-1: loan-id (2 payments remaining)');
     });

     it('uses serialized loan data as the final loan identifier fallback', async () => {
          const loan = {
               LedgerEntryType: 'Loan',
               LoanBrokerID: 'broker-1',
               PaymentRemaining: 2,
          };

          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                         },
                    ],
                    brokerObjects: {
                         rBroker: [loan],
                    },
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain(`Loan attached to Loan Broker broker-1: ${JSON.stringify(loan)} (2 payments remaining)`);
     });

     it('does not report loans with no remaining payments', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                         },
                    ],
                    brokerObjects: {
                         rBroker: [
                              {
                                   LedgerEntryType: 'Loan',
                                   index: 'loan-1',
                                   LoanBrokerID: 'broker-1',
                                   PaymentRemaining: 0,
                              },
                         ],
                    },
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations().some(item => item.includes('Loan attached to Loan Broker'))).toBeFalse();
     });

     it('ignores loans belonging to a different broker', async () => {
          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                         },
                    ],
                    brokerObjects: {
                         rBroker: [
                              {
                                   LedgerEntryType: 'Loan',
                                   index: 'loan-1',
                                   LoanBrokerID: 'broker-2',
                                   PaymentRemaining: 5,
                              },
                         ],
                    },
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations().some(item => item.includes('Loan attached to Loan Broker'))).toBeFalse();
     });

     it('deduplicates loans discovered across multiple accounts', async () => {
          const loan = {
               LedgerEntryType: 'Loan',
               index: 'loan-1',
               LoanBrokerID: 'broker-1',
               PaymentRemaining: 3,
          };

          configureCheck(
               makeVault({
                    Owner: owner,
                    Account: pseudo,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                         },
                    ],
                    brokerObjects: {
                         rBroker: [loan],
                         [owner]: [loan],
                         [pseudo]: [loan],
                    },
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations().filter(item => item.includes('Loan attached to Loan Broker')).length).toBe(1);
     });

     it('searches unique broker, owner, pseudo-account and vault accounts', async () => {
          const getObjects = spyOn(xrplCache, 'getAccountObjects').and.resolveTo({
               result: {
                    account_objects: [],
               },
          } as any);

          configureCheck(
               makeVault({
                    Owner: owner,
                    Account: pseudo,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: vaultId,
                              Account: 'rBroker',
                              Owner: owner,
                         },
                    ],
               }
          );

          await runCheck();

          const accounts = getObjects.calls.allArgs().map(args => args[1]);

          expect(accounts).toContain(owner);
          expect(accounts).toContain(pseudo);
          expect(accounts).toContain('rBroker');
          expect(new Set(accounts).size).toBe(accounts.length);
     });

     it('does not search for loans when the broker has no identifier', async () => {
          const getObjects = spyOn(xrplCache, 'getAccountObjects').and.resolveTo({
               result: {
                    account_objects: [],
               },
          } as any);

          configureCheck(
               makeVault({
                    Owner: owner,
               }),
               {
                    ownerObjects: [
                         {
                              LedgerEntryType: 'LoanBroker',
                              VaultID: vaultId,
                         },
                    ],
               }
          );

          await runCheck();

          expect(component.vaultDeletionObligations()).toContain('Loan Broker attached to vault: unknown broker ID');

          expect(getObjects).toHaveBeenCalledTimes(1);
     });

     // ---------------------------------------------------------
     // Request error handling and asynchronous races
     // ---------------------------------------------------------

     it('handles a rejected vault info request', async () => {
          spyOn(txEnv, 'getValidatedEnvironment').and.resolveTo({
               client: makeClient(),
          } as any);

          spyOn(xrplCache, 'getVaultInfo').and.rejectWith(new Error('Vault lookup failed'));

          spyOn(xrplCache, 'getAccountObjects').and.resolveTo({ result: { account_objects: [] } } as any);

          await runCheck();

          expect(component.vaultDeletionCheckError()).toBe('Vault lookup failed');

          expect(component.vaultDeletionCheckLoading()).toBeFalse();
     });

     it('ignores results from an outdated request version', async () => {
          let resolveVault!: (value: any) => void;

          spyOn(txEnv, 'getValidatedEnvironment').and.resolveTo({
               client: makeClient(),
          } as any);

          spyOn(xrplCache, 'getVaultInfo').and.returnValue(
               new Promise(resolve => {
                    resolveVault = resolve;
               }) as any
          );

          spyOn(xrplCache, 'getAccountObjects').and.resolveTo({ result: { account_objects: [] } } as any);

          selectStoreVault(vaultId);

          const firstRequest = (component as any).checkVaultDeletionObligations(vaultId);

          // Advance the request version to make the first request stale.
          (component as any).vaultDeletionCheckRequestVersion++;

          resolveVault({
               result: {
                    vault: makeVault({
                         AssetsAvailable: '100',
                    }),
               },
          });

          await firstRequest;

          expect(component.vaultDeletionObligations()).toEqual([]);
          expect(component.vaultDeletionCheckLoading()).toBeTrue();
     });

     it('does not apply a result when the selected vault changes', async () => {
          let resolveVault!: (value: any) => void;

          spyOn(txEnv, 'getValidatedEnvironment').and.resolveTo({
               client: makeClient(),
          } as any);

          spyOn(xrplCache, 'getVaultInfo').and.returnValue(
               new Promise(resolve => {
                    resolveVault = resolve;
               }) as any
          );

          spyOn(xrplCache, 'getAccountObjects').and.resolveTo({ result: { account_objects: [] } } as any);

          selectStoreVault(vaultId);

          const request = (component as any).checkVaultDeletionObligations(vaultId);

          selectStoreVault('vault-2');

          resolveVault({
               result: {
                    vault: makeVault({
                         AssetsAvailable: '100',
                    }),
               },
          });

          await request;

          expect(component.vaultDeletionObligations()).toEqual([]);
     });

     it('does not apply stale request errors', async () => {
          let rejectVault!: (error: any) => void;

          spyOn(txEnv, 'getValidatedEnvironment').and.resolveTo({
               client: makeClient(),
          } as any);

          spyOn(xrplCache, 'getVaultInfo').and.returnValue(
               new Promise((_resolve, reject) => {
                    rejectVault = reject;
               }) as any
          );

          spyOn(xrplCache, 'getAccountObjects').and.resolveTo({ result: { account_objects: [] } } as any);

          selectStoreVault(vaultId);

          const request = (component as any).checkVaultDeletionObligations(vaultId);

          (component as any).vaultDeletionCheckRequestVersion++;

          rejectVault(new Error('Old request failed'));

          await request;

          expect(component.vaultDeletionCheckError()).toBe('');
          expect(component.vaultDeletionCheckLoading()).toBeTrue();
     });

     it('does not clear loading for an outdated request', async () => {
          let resolveVault!: (value: any) => void;

          spyOn(txEnv, 'getValidatedEnvironment').and.resolveTo({
               client: makeClient(),
          } as any);

          spyOn(xrplCache, 'getVaultInfo').and.returnValue(
               new Promise(resolve => {
                    resolveVault = resolve;
               }) as any
          );

          spyOn(xrplCache, 'getAccountObjects').and.resolveTo({ result: { account_objects: [] } } as any);

          selectStoreVault(vaultId);

          const request = (component as any).checkVaultDeletionObligations(vaultId);

          (component as any).vaultDeletionCheckRequestVersion++;

          resolveVault({
               result: {
                    vault: makeVault(),
               },
          });

          await request;

          expect(component.vaultDeletionCheckLoading()).toBeTrue();
     });

     // ---------------------------------------------------------
     // Active-tab effect
     // ---------------------------------------------------------

     it('clears deletion state when the active delete tab has no selected vault', () => {
          component.vaultDeletionCheckedVaultId.set(vaultId);
          component.vaultDeletionObligations.set(['Assets Total: 10']);
          component.vaultDeletionCheckError.set('Previous error');
          component.vaultDeletionCheckLoading.set(true);

          component.viewModel.activeTab.set('deleteVault' as any);
          selectStoreVault(null);

          fixture.detectChanges();

          expect(component.vaultDeletionCheckedVaultId()).toBeNull();
          expect(component.vaultDeletionObligations()).toEqual([]);
          expect(component.vaultDeletionCheckError()).toBe('');
          expect(component.vaultDeletionCheckLoading()).toBeFalse();
     });

     it('does not check deletion obligations on a different active tab', () => {
          const spy = spyOn(component as any, 'checkVaultDeletionObligations').and.resolveTo();

          component.viewModel.activeTab.set('createVault' as any);
          selectStoreVault(vaultId);

          fixture.detectChanges();

          expect(spy).not.toHaveBeenCalled();
     });
});
