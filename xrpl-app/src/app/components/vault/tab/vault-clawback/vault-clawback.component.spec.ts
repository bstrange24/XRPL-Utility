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
});
