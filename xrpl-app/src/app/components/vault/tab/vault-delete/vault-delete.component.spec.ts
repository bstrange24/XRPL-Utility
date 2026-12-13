import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VaultDeleteComponent } from './vault-delete.component';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';
import { XrplCacheService } from '../../../../services/xrpl-cache/xrpl-cache.service';

describe('VaultDeleteComponent', () => {
  let component: VaultDeleteComponent;
  let fixture: ComponentFixture<VaultDeleteComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VaultDeleteComponent]
    })
    .overrideComponent(VaultDeleteComponent, { set: { template: '' } })
    .compileComponents();

    fixture = TestBed.createComponent(VaultDeleteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('handles search validation and helper toggles', () => {
    component.handleVaultSearchQueryChange('vault');
    component.onVaultSearchValidationChange(false);
    expect(component.validationErrorMessages()).toEqual(['No matching vault found.']);
    component.toggleVaultSelectorHelper();
    component.toggleVaultSequenceHelper();
    component.toggleVaultOwnerHelper();
    component.toggleVaultAmountHelper();
  });

  it('returns withdrawal policy and flag labels', () => {
    expect(component.getWithdrawalPolicyLabel(0)).toContain('Standard');
    expect(component.getWithdrawalPolicyLabel(1)).toContain('First Come');
    expect(component.getWithdrawalPolicyLabel(9)).toContain('Unknown');
    expect(component.getFlag(65536)).toContain('Private');
    expect(component.getFlag(131072)).toContain('NonTransferable');
    expect(component.getFlag(0)).toContain('Default');
    expect(component.getFlag(42)).toContain('Unknown');
  });

  it('selects and clears vaults', () => {
    const store = (component as any).vaultStoreService;
    store.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', Asset: { currency: 'XRP' }, AssetsMaximum: '2000000', Data: '3132' },
    ]);
    component.onVaultSelected({ id: 'vault-1', display: 'Vault 1' });
    expect(store.selectedVaultId()).toBe('vault-1');
    expect(component.selectedVaultAmount()).not.toBe('N/A');
    expect(component.selectedVaultAmountFull()).not.toBe('N/A');
    expect(component.getAssetType()).toBe('XRP');
    expect(component.selectedVaultData()).not.toBe('N/A');
    component.onVaultSelected(null);
    expect(store.selectedVaultId()).toBeNull();
  });

  it('exposes selected vault metadata and negative defaults', () => {
    expect(component.getAssetDetails()).toEqual({ currency: '', issuer: '', mptId: '' });
    expect(component.selectedVaultOwner()).toBe('');
    expect(component.selectedVaultShareMPTID()).toBe('N/A');
    expect(component.selectedVaultWithdrawalPolicy()).toBe(-1);
    expect(component.selectedVaultFlags()).toBe(0);
  });

  it('completes deletion checks with no obligations', async () => {
    const store = (component as any).vaultStoreService;
    store.setField('selectedVaultId', 'vault-1');
    const txEnv = TestBed.inject(TxEnvironmentService);
    const xrplCache = TestBed.inject(XrplCacheService);
    spyOn(txEnv, 'getValidatedEnvironment').and.resolveTo({ client: { request: jasmine.createSpy().and.resolveTo({ result: { node: {} } }) } } as any);
    spyOn(xrplCache, 'getVaultInfo').and.resolveTo({
      result: { vault: { index: 'vault-1', AssetsAvailable: '0', AssetsTotal: '0' } },
    } as any);
    spyOn(xrplCache, 'getAccountObjects').and.resolveTo({ result: { account_objects: [] } } as any);
    await (component as any).checkVaultDeletionObligations('vault-1');
    expect(component.vaultDeletionObligations()).toEqual([]);
    expect(component.vaultDeletionCheckLoading()).toBeFalse();
    expect(component.canDeleteVault()).toBeTrue();
  });

  it('reports assets, shares, and broker obligations', async () => {
    const store = (component as any).vaultStoreService;
    store.setField('selectedVaultId', 'vault-1');
    const txEnv = TestBed.inject(TxEnvironmentService);
    const xrplCache = TestBed.inject(XrplCacheService);
    spyOn(txEnv, 'getValidatedEnvironment').and.resolveTo({ client: { request: jasmine.createSpy().and.resolveTo({ result: { node: { OutstandingAmount: '5' } } }) } } as any);
    spyOn(xrplCache, 'getVaultInfo').and.resolveTo({
      result: { vault: {
        index: 'vault-1',
        AssetsAvailable: '10',
        AssetsTotal: '20',
        ShareMPTID: 'share-1',
        Owner: 'rOwner',
        Account: 'rPseudo',
      } },
    } as any);
    spyOn(xrplCache, 'getAccountObjects').and.callFake(async (_client: any, account: string) => ({
      result: { account_objects: account === 'rOwner'
        ? [{ LedgerEntryType: 'LoanBroker', index: 'broker-1', VaultID: 'vault-1', OwnerCount: 1, DebtTotal: '1', CoverAvailable: '1' }]
        : [] },
    }) as any);
    await (component as any).checkVaultDeletionObligations('vault-1');
    expect(component.vaultDeletionObligations().length).toBeGreaterThan(0);
  });

  it('reports vault deletion check connection and load errors', async () => {
    const store = (component as any).vaultStoreService;
    store.setField('selectedVaultId', 'vault-error');
    const txEnv = TestBed.inject(TxEnvironmentService);
    spyOn(txEnv, 'getValidatedEnvironment').and.resolveTo(null);
    await (component as any).checkVaultDeletionObligations('vault-error');
    expect(component.vaultDeletionCheckError()).toContain('Unable');
    expect(component.vaultDeletionCheckLoading()).toBeFalse();
  });

  it('handles missing and stale vault deletion checks', async () => {
    component.vaultStoreService.setField('selectedVaultId', null);
    component.vaultDeletionCheckedVaultId.set(null);
    component.vaultDeletionObligations.set([]);
    component.vaultDeletionCheckError.set('');
    component.vaultDeletionCheckLoading.set(false);
    await (component as any).checkVaultDeletionObligations('');
    expect(component.vaultDeletionObligations()).toEqual([]);
  });
});
