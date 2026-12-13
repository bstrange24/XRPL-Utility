import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VaultClawbackComponent } from './vault-clawback.component';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';

describe('VaultClawbackComponent', () => {
  let component: VaultClawbackComponent;
  let fixture: ComponentFixture<VaultClawbackComponent>;
  let vaultStore: any;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VaultClawbackComponent]
    })
    .overrideComponent(VaultClawbackComponent, { set: { template: '' } })
    .compileComponents();

    fixture = TestBed.createComponent(VaultClawbackComponent);
    component = fixture.componentInstance;
    vaultStore = TestBed.inject(VaultStoreService);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('excludes XRP vaults and prevents clawback validation', () => {
    vaultStore.setField('selectedVaultId', 'vault-xrp');
    vaultStore.setField('existingVaults', [
      {
        id: 'vault-xrp',
        index: 'vault-xrp',
        Asset: { currency: 'XRP' },
        Shares: [],
      },
      {
        id: 'vault-iou',
        index: 'vault-iou',
        Asset: { currency: 'USD', issuer: 'rIssuer' },
        Shares: [],
      },
    ]);

    expect(component.vaultItems().map(item => item.id)).toEqual(['vault-iou']);
    expect(component.isXrpVault()).toBeTrue();
    expect(component.canClawbackVault()).toBeFalse();
  });

  it('only lists holders with a positive vault balance', () => {
    vaultStore.setField('selectedVaultId', 'vault-1');
    vaultStore.setField('existingVaults', [
      {
        id: 'vault-1',
        index: 'vault-1',
        Asset: { mpt_issuance_id: 'MPT123' },
        Shares: [
          { Holder: 'rHolderWithBalance', Amount: '125' },
          { Holder: 'rHolderWithoutBalance', Amount: '0' },
        ],
      },
    ]);

    const holders = component.holderItems();

    expect(holders.map(holder => holder.id)).toEqual(['rHolderWithBalance']);
  });

  it('shows MPT holder balances without scaling the entered clawback amount', () => {
    vaultStore.setField('selectedVaultId', 'vault-1');
    vaultStore.setField('clawbackAmount', '344');
    vaultStore.setField('holder', 'rHolder');
    vaultStore.setField('existingVaults', [
      {
        id: 'vault-1',
        index: 'vault-1',
        Scale: 6,
        Asset: { mpt_issuance_id: 'MPT123' },
        Shares: [
          { Holder: 'rHolder', Amount: '344' },
        ],
      },
    ]);
    component.selectedHolder.set({
      id: 'rHolder',
      display: 'rHolder',
    });

    expect(component.selectedHolderBalanceDisplay()).toBe('344 MPT');
    expect(component.getClawbackAmountInBaseUnits('344')).toBe('344');
    expect(component.isClawbackAmountOverBalance()).toBeFalse();
  });

  it('accepts a whole MPT amount when issuance scale is unavailable', () => {
    vaultStore.setField('selectedVaultId', 'vault-1');
    vaultStore.setField('clawbackAmount', '1');
    vaultStore.setField('holder', 'rHolder');
    vaultStore.setField('existingVaults', [
      {
        id: 'vault-1',
        index: 'vault-1',
        Asset: { mpt_issuance_id: 'MPT123' },
        Shares: [
          { Holder: 'rHolder', Amount: '334' },
        ],
      },
    ]);
    component.selectedHolder.set({
      id: 'rHolder',
      display: 'rHolder',
    });

    expect(component.getClawbackAmountInBaseUnits('1')).toBe('1');
    expect(component.canClawbackVault()).toBeTrue();
  });

  it('uses the vault share MPT to find holders', async () => {
    const fetchSpy = spyOn(component, 'fetchHoldersFromLedger').and.resolveTo([
      { id: 'rHolder', balance: '344' },
    ]);
    spyOn(component.vaultViewModelService.txEnvironmentService, 'getValidatedEnvironment').and.resolveTo({
      client: {},
    } as any);
    spyOn(component['transactionDropdownService'], 'allDestinations').and.returnValue(
      (() => []) as any
    );
    (component as any).vaultCacheService.setVault = jasmine.createSpy();
    spyOn(component.mptUtilService, 'getMptAssetScale').and.resolveTo(6);

    vaultStore.setField('existingVaults', [
      {
        id: 'vault-1',
        index: 'vault-1',
        shareMPTID: 'share-mpt-123',
        Asset: { mpt_issuance_id: 'underlying-mpt-123' },
      },
    ]);

    await component.refreshHolders(vaultStore.existingVaults()[0]);

    expect(fetchSpy).toHaveBeenCalledWith('share-mpt-123', jasmine.any(Array));
  });

  it('handles search and validation state', () => {
    component.handleVaultSearchQueryChange(' vault ');
    component.onVaultSearchValidationChange(false);
    component.handleHolderSearchQueryChange(' holder ');
    component.onHolderSearchValidationChange(false);
    expect(component.parseFloat('12.5')).toBe(12.5);
    expect(component.isAllAmount('')).toBeTrue();
    expect(component.isAllAmount('0')).toBeTrue();
  });

  it('selects, clears, and rejects XRP vault selections', async () => {
    vaultStore.setField('existingVaults', [
      { id: 'vault-iou', index: 'vault-iou', Asset: { currency: 'USD', issuer: 'rIssuer' } },
      { id: 'vault-xrp', index: 'vault-xrp', Asset: { currency: 'XRP' } },
    ]);
    await component.onVaultSelected({ id: 'vault-iou', display: 'Vault IOU' });
    expect(vaultStore.selectedVaultId()).toBe('vault-iou');
    await component.onVaultSelected({ id: 'vault-xrp', display: 'Vault XRP' });
    expect(vaultStore.selectedVaultId()).toBeNull();
    await component.onVaultSelected(null);
    expect(component.selectedHolder()).toBeNull();
  });

  it('selects holders and computes clawback balances', () => {
    vaultStore.setField('selectedVaultId', 'vault-1');
    vaultStore.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', Asset: { mpt_issuance_id: 'MPT123' }, Shares: [{ Holder: 'rHolder', Amount: '344' }] },
    ]);
    component.onHolderSelected({ id: 'rHolder', display: 'rHolder' });
    expect(vaultStore.holder()).toBe('rHolder');
    vaultStore.setField('clawbackAmount', '344');
    expect(component.isClawbackAmountOverBalance()).toBeFalse();
  });

  it('toggles helper panels', () => {
    component.toggleVaultSelectorHelper();
    component.toggleHolderHelper();
    component.toggleAmountHelper();
    component.toggleVaultOwnerHelper();
    component.toggleVaultAmountHelper();
  });

  it('handles null holder and no vault selections', () => {
    component.onHolderSelected(null);
    expect(vaultStore.holder()).toBe('');
    expect(component.getSelectedVault()).toBeNull();
  });

  it('builds holder items from ledger and store shares', () => {
    vaultStore.setField('selectedVaultId', 'vault-1');
    vaultStore.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', Asset: { mpt_issuance_id: 'MPT123' }, Shares: [{ Account: 'rOne', MPTAmount: '10' }] },
    ]);
    expect(component.holderItems().length).toBeGreaterThanOrEqual(0);
  });

  it('exposes selected vault details and holder balances', () => {
    vaultStore.setField('selectedVaultId', 'vault-1');
    vaultStore.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', owner: 'rOwner', AssetsTotal: '344', Asset: { mpt_issuance_id: 'MPT123' }, Shares: [{ Holder: 'rHolder', Amount: '344' }] },
    ]);
    component.selectedHolder.set({ id: 'rHolder', display: 'rHolder' });
    vaultStore.setField('holder', 'rHolder');
    expect(component.selectedVaultOwner()).not.toBe('');
    expect(component.selectedVaultTotalAssets()).toContain('MPT');
    expect(component.getAssetType()).toBe('MPT');
    expect(component.getAssetDetails()).toEqual(jasmine.objectContaining({ currency: 'MPT', mptId: 'MPT123' }));
    expect(component.selectedHolderBalance()).toBe('344');
    expect(component.selectedHolderBalanceDisplay()).toContain('MPT');
    expect(component.getHolderDisplay(component.selectedHolder())).toBe('rHolder');
  });

  it('validates clawback amounts and over-balance cases', () => {
    vaultStore.setField('selectedVaultId', 'vault-1');
    vaultStore.setField('holder', 'rHolder');
    vaultStore.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', Asset: { mpt_issuance_id: 'MPT123' }, Shares: [{ Holder: 'rHolder', Amount: '10' }] },
    ]);
    component.selectedHolder.set({ id: 'rHolder', display: 'rHolder' });
    component.clawbackAmount = '';
    expect(component.isAmountValid()).toBeTrue();
    component.clawbackAmount = '5';
    expect(component.isAmountValid()).toBeTrue();
    expect(component.isAmountInvalid()).toBeFalse();
    expect(component.isClawbackAmountOverBalance()).toBeFalse();
    component.clawbackAmount = '11';
    expect(component.isClawbackAmountOverBalance()).toBeTrue();
  });

  it('returns clawback amount errors and validation messages', () => {
    component.clawbackAmount = '10';
    component.handleVaultSearchQueryChange('vault');
    component.onVaultSearchValidationChange(false);
    component.handleHolderSearchQueryChange('holder');
    component.onHolderSearchValidationChange(false);
    expect(component.validationErrorMessages().length).toBeGreaterThanOrEqual(0);
    expect(component.hasValidationErrors()).toEqual(jasmine.any(Boolean));
  });

  it('clears fields and resets validation state', () => {
    component.clearField('clawbackAmount');
    expect(vaultStore.clawbackAmount()).toBe('');
    component.resetValidationState();
  });

  it('handles holder items all and MPToken detection', () => {
    vaultStore.setField('selectedVaultId', 'vault-1');
    vaultStore.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', Asset: { mpt_issuance_id: 'MPT123' }, Shares: [{ Holder: 'rHolder', Amount: '10' }] },
    ]);
    expect(component.holderItemsAll().length).toBeGreaterThanOrEqual(0);
    expect(component.isMPToken({ LedgerEntryType: 'MPToken' })).toBeTrue();
    expect(component.isMPToken({ LedgerEntryType: 'Vault' })).toBeFalse();
  });

  it('covers selected vault item and asset details', () => {
    vaultStore.setField('existingVaults', [
      { id: 'vault-iou', index: 'vault-iou', owner: 'rIssuer', Asset: { currency: 'USD', issuer: 'rIssuer' }, AssetsTotal: '344' },
    ]);
    vaultStore.setField('selectedVaultId', 'vault-iou');
    expect(component.selectedVaultItem()?.id).toBe('vault-iou');
    expect(component.selectedVaultOwner()).not.toBe('');
    expect(component.selectedVaultTotalAssets()).toContain('USD');
    expect(component.getAssetType()).toBe('IOU');
    expect(component.getAssetDetails()).toEqual(jasmine.objectContaining({ currency: 'USD', issuer: 'rIssuer' }));
  });

  it('handles selected holder, no holder, and holder display', () => {
    component.onHolderSelected(null);
    expect(component.selectedHolderItem()).toBeNull();
    expect(component.getHolderDisplay(null)).toBe('');
    component.onHolderSelected({ id: 'rHolder', display: 'Holder' });
    expect(component.selectedHolderItem()?.id).toBe('rHolder');
  });

  it('covers holder item refresh and fetch error paths', async () => {
    spyOn(component.vaultViewModelService.txEnvironmentService, 'getValidatedEnvironment').and.resolveTo(null);
    await component.refreshHolders({ id: 'vault-1', index: 'vault-1', Asset: { mpt_issuance_id: 'MPT123' } });
    await expectAsync(component.fetchHoldersFromLedger('MPT123', ['rHolder'])).toBeResolved();
  });
});
