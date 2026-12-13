import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VaultSetComponent } from './vault-set.component';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';

describe('VaultSetComponent', () => {
  let component: VaultSetComponent;
  let fixture: ComponentFixture<VaultSetComponent>;
  let vaultStore: any;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VaultSetComponent]
    })
    .overrideComponent(VaultSetComponent, { set: { template: '' } })
    .compileComponents();

    fixture = TestBed.createComponent(VaultSetComponent);
    component = fixture.componentInstance;
    vaultStore = TestBed.inject(VaultStoreService);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should report when vault metadata exceeds 256 bytes', () => {
    vaultStore.setField('vaultMetaData', 'a'.repeat(257));

    expect(component.vaultMetadataError()).toContain('256 byte limit');
  });

  it('should accept vault metadata within 256 bytes', () => {
    vaultStore.setField('vaultMetaData', 'a'.repeat(256));

    expect(component.vaultMetadataError()).toBe('');
  });

  it('sets and clears modify fields and permissioned domain', () => {
    component.vaultMetaData = 'metadata';
    component.assetsMaximum = '100';
    component.domainId = 'ABCD';
    expect(vaultStore.vaultMetaData()).toBe('metadata');
    expect(vaultStore.assetsMaximum()).toBe('100');
    expect(vaultStore.domainId()).toBe('ABCD');
    component.onPermissionedDomainSelected({ id: '1234', display: 'Domain' });
    expect(vaultStore.domainId()).toBe('1234');
    component.clearField('vaultMetaData');
    component.clearField('assetsMaximum');
    component.clearField('domainId');
  });

  it('selects and clears a vault', () => {
    vaultStore.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', VaultSequence: 7, data: 'data', AssetsMaximum: '100' },
    ]);
    component.onVaultSelected({ id: 'vault-1', display: 'Vault 1' });
    expect(vaultStore.selectedVaultId()).toBe('vault-1');
    expect(vaultStore.selectedVaultSequence()).toBe(7);
    component.onVaultSelected(null);
    expect(vaultStore.selectedVaultId()).toBeNull();
  });

  it('provides selected vault details', () => {
    vaultStore.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', owner: 'rOwner', AssetsMaximum: '100', AssetsTotal: '1000000', Asset: { currency: 'XRP' }, Data: '3132' },
    ]);
    vaultStore.setField('selectedVaultId', 'vault-1');
    expect(component.getSelectedVault()?.id).toBe('vault-1');
    expect(component.selectedVaultOwner()).not.toBe('');
    expect(component.getAssetType()).toBe('XRP');
    expect(component.selectedVaultAmount()).toContain('XRP');
  });

  it('toggles helper panels and resets validation state', () => {
    component.toggleVaultSelectorHelper();
    component.toggleVaultSequenceHelper();
    component.toggleVaultOwnerHelper();
    component.toggleVaultAmountHelper();
    component.toggleVaultWithdrawalPolicyHelper();
    component.toggleVaultFlagsHelper();
    component.toggleVaultShareMPTIDHelper();
    component.toggleVaultDataHelper();
    component.toggleUriHelper();
    component.toggleOptionalFieldsHelper();
    component.toggleAssetsMaximumHelper();
    component.toggleDomainIdHelper();
    component.resetValidationState();
  });

  it('handles search validation and dirty field changes', () => {
    component.handleVaultSearchQueryChange(' vault ');
    component.onVaultSearchValidationChange(false);
    component.handlePermissionedDomainSearchQueryChange(' domain ');
    component.onPermissionedDomainSearchValidationChange(false);
    component.onFieldChange('vaultMetaData');
    vaultStore.setField('selectedVaultId', 'vault-1');
    vaultStore.setField('vaultMetaData', '');
    vaultStore.setField('assetsMaximum', 'not-a-number');
    expect(component.hasValidationErrors()).toBeTrue();
  });

  it('covers active tab and selected vault item accessors', () => {
    expect(component.activeTab).toBe('createVault');
    vaultStore.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', owner: 'rOwner', Asset: { mpt_issuance_id: 'MPT123' }, AssetsMaximum: '344' },
    ]);
    vaultStore.setField('selectedVaultId', 'vault-1');
    expect(component.vaultItems().length).toBeGreaterThanOrEqual(1);
    expect(component.selectedVaultItem()).not.toBeNull();
  });

  it('covers selected vault amount, owner, asset types, and totals', () => {
    vaultStore.setField('selectedVaultId', 'vault-1');
    vaultStore.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', owner: 'rOwner', Account: 'rAccount', AssetsTotal: '2000000', AssetsMaximum: '3000000', Asset: { currency: 'XRP' } },
    ]);
    expect(component.selectedVaultAmount()).toContain('XRP');
    expect(component.selectedVaultOwner()).not.toBe('');
    expect(component.getAssetType()).toBe('XRP');
    expect(component.getCurrentAssetsTotal()).toBe('2');

    vaultStore.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', Asset: { mpt_issuance_id: 'MPT123' }, AssetsTotal: '344' },
    ]);
    expect(component.getAssetType()).toBe('MPT');

    vaultStore.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', Asset: { currency: 'USD', issuer: 'rIssuer' }, AssetsTotal: '344' },
    ]);
    expect(component.getAssetType()).toBe('IOU');
  });

  it('covers modify validation branches', () => {
    vaultStore.setField('selectedVaultId', 'vault-1');
    vaultStore.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', owner: 'rOwner', AssetsTotal: '200000000', Asset: { currency: 'XRP' } },
    ]);
    component.onFieldChange('vaultMetaData');
    vaultStore.setField('vaultMetaData', '');
    vaultStore.setField('assetsMaximum', '');
    vaultStore.setField('domainId', '');
    expect(component.canModifyVault()).toBeFalse();

    vaultStore.setField('assetsMaximum', '50');
    expect(component.canModifyVault()).toBeFalse();
    vaultStore.setField('assetsMaximum', '0');
    vaultStore.setField('assetsMaximum', '');
    vaultStore.setField('vaultMetaData', 'valid');
    expect(component.canModifyVault()).toBeTrue();
  });

  it('covers metadata, assets, domain getters and setters', () => {
    component.vaultMetaData = 'metadata';
    expect(component.vaultMetaData).toBe('metadata');
    component.assetsMaximum = '100';
    expect(component.assetsMaximum).toBe('100');
    component.domainId = '1234';
    expect(component.domainId).toBe('1234');
    expect(component.vaultMetadataByteLength()).toBeGreaterThan(0);
  });
});
