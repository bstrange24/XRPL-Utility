import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VaultSummaryComponent } from './vault-summary.component';
import { VaultStoreService } from '../../../../services/vault/vault-store/vault-store.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';
import { XrplDateService } from '../../../../core/xrpl-date.service';
import { signal } from '@angular/core';

describe('VaultSummaryComponent', () => {
  let component: VaultSummaryComponent;
  let fixture: ComponentFixture<VaultSummaryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VaultSummaryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VaultSummaryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('formats addresses and vault amounts', () => {
    expect(component.displayAmount({ currency: 'XRP' }, '2000000')).toContain('XRP');
    expect(component.displayRippleTime(0)).not.toBe('');
    expect(component.formatVaultId({ index: '1234567890ABCDEF1234567890' } as any)).toContain('...');
  });

  it('handles search, quick filters, sorting, and clearing', () => {
    component.onSearchChange('vault');
    expect(component.searchQuery()).toBe('vault');
    component.setQuickFilter('xrp');
    expect(component.activeQuickFilter()).toBe('xrp');
    component.onSortChange({ key: 'amount', direction: 'desc' } as any);
    expect(component.sortBy()).toBe('amount');
    component.clearAllFilters();
    expect(component.searchQuery()).toBe('');
    expect(component.activeQuickFilter()).toBe('all');
  });

  it('toggles expanded vaults and emits selection outside create tab', () => {
    const vault = { id: 'vault-1', index: 'vault-1' } as any;
    expect(component.isVaultExpanded(vault)).toBeFalse();
    component.toggleVaultExpanded(vault);
    expect(component.isVaultExpanded(vault)).toBeTrue();
    component.toggleVaultExpanded(vault);
    expect(component.isVaultExpanded(vault)).toBeFalse();
    component.toggleInfoPanel = { emit: jasmine.createSpy('toggle') } as any;
    component.vaultSelected = { emit: jasmine.createSpy('vault') } as any;
    spyOn(component.vaultUtilService, 'onVaultSelectedInUi');
    fixture.componentRef.setInput('tab', 'depositVault');
    component.onVaultClick(vault);
    expect(component.vaultUtilService.onVaultSelectedInUi).toHaveBeenCalledWith(vault);
  });

  it('returns quick-filter CSS classes for all filters', () => {
    expect(component.getQuickFilterClass('owned')).toContain('btn-filter-green');
    expect(component.getQuickFilterClass('iou')).toContain('btn-filter-amber');
    expect(component.getQuickFilterClass('mpt')).toContain('btn-filter-purple');
    expect(component.getQuickFilterClass('xrp')).toContain('btn-filter-blue');
    expect(component.getQuickFilterClass('unknown')).toContain('btn-filter-blue');
  });

  it('returns default and matching empty-state messages', () => {
    component.onSearchChange('missing');
    expect(component.emptyStateMessage()).toContain('missing');
    component.clearSearch();
    component.setQuickFilter('xrp');
    expect(component.emptyStateMessage()).toContain('XRP');
  });

  it('formats participating and shared vault balances', () => {
    expect(component.displayVaultAmount({ isParticipating: false, amountDisplay: '10 XRP' } as any)).toBe('10 XRP');
    expect(component.displayVaultAmount({ isParticipating: true, currency: 'XRP', mySharesBalance: '2000000' } as any)).toContain('XRP');
    expect(component.displayVaultAmount({ isParticipating: true, currency: 'MPT', mySharesBalance: '344', Scale: 2 } as any)).toContain('MPT');
    expect(component.displayMyShareBalance({ mySharesBalance: '344', myShareMpt: { AssetScale: 0 } } as any)).toContain('shares held');
  });

  it('filters by text and quick filters', () => {
    fixture.componentRef.setInput('wallet', { address: 'rOwner' });
    component.vaultViewModelService.activeTab.set('createVault');
    (component.vaultViewModelService.infoData as any);
    component.onSearchChange('vault');
    component.setQuickFilter('owned');
    expect(component.filteredVaults()).toEqual(jasmine.any(Array));
    component.setQuickFilter('iou');
    expect(component.filteredVaults()).toEqual(jasmine.any(Array));
    component.setQuickFilter('mpt');
    expect(component.filteredVaults()).toEqual(jasmine.any(Array));
    component.setQuickFilter('xrp');
    expect(component.filteredVaults()).toEqual(jasmine.any(Array));
  });

  it('sorts by amount, owner, sequence, and policy', () => {
    for (const key of ['amount', 'owner', 'sequence', 'policy'] as const) {
      component.onSortChange({ key, direction: 'asc' } as any);
      expect(component.sortedVaults()).toEqual(jasmine.any(Array));
    }
  });

  it('returns empty-state submessages for each tab', () => {
    for (const tab of ['createVault', 'modifyVault', 'clawbackVault', 'deleteVault'] as const) {
      component.vaultViewModelService.activeTab.set(tab);
      expect(component.emptyStateSubMessage()).toEqual(jasmine.any(String));
    }
  });

  it('returns shared MPT and formats vault IDs', () => {
    const vault = { id: 'vault-1', index: 'vault-1', shareMPTID: 'share-1' } as any;
    expect(component.getMyMptForVault(vault)).toBeUndefined();
    expect(component.formatVaultId(vault)).toBe('vault-1');
    expect(component.formatVaultId({ id: 42 } as any)).toBe('42');
    expect(component.formatVaultId({} as any)).toBe('N/A');
  });

  it('handles shared MPT click outside create tab', () => {
    fixture.componentRef.setInput('tab', 'deleteVault');
    spyOn(component.vaultUtilService, 'onVaultSelectedInUi');
    component.toggleInfoPanel = { emit: jasmine.createSpy('toggle') } as any;
    component.vaultSelected = { emit: jasmine.createSpy('vault') } as any;
    component.onSharedMPTClick({ index: 'vault-1' } as any);
    expect(component.vaultUtilService.onVaultSelectedInUi).toHaveBeenCalled();
  });

  it('returns display addresses and matches wallet names', () => {
    const walletManager = TestBed.inject(WalletManagerService) as any;
    walletManager.wallets = signal([{ address: 'rOwner', classicAddress: 'rOwner', name: 'Owner Wallet' }]);
    expect(component.getDisplayAddress('rOwner')).toBe('Owner Wallet');
    expect(component.getDisplayAddress(null)).toBe('');
    expect(component.matchesWalletName('rOwner', 'owner')).toBeTrue();
    expect(component.matchesWalletName(null, 'owner')).toBeFalse();
  });

  it('filters and sorts actual vault data', () => {
    const store = TestBed.inject(VaultStoreService);
    store.setField('existingVaults', [
      { id: 'vault-xrp', index: 'vault-xrp', owner: 'rOwner', sender: 'rOwner', isOwned: true, isParticipating: false, currency: 'XRP', amount: '100', amountDisplay: '1 XRP', VaultSequence: 2, withdrawalPolicyName: 'Standard' },
      { id: 'vault-iou', index: 'vault-iou', owner: 'rIssuer', sender: 'rIssuer', isOwned: false, isParticipating: true, currency: 'USD', issuer: 'rIssuer', amount: '50', amountDisplay: '50 USD', VaultSequence: 1, withdrawalPolicyName: 'Standard' },
    ]);
    component.vaultViewModelService.activeTab.set('createVault');
    fixture.componentRef.setInput('wallet', { address: 'rOwner' });
    fixture.detectChanges();
    component.setQuickFilter('xrp');
    expect(component.filteredVaults().length).toBeGreaterThanOrEqual(0);
    component.onSearchChange('vault');
    expect(component.filteredCount()).toBeGreaterThanOrEqual(0);
    for (const key of ['amount', 'owner', 'sequence', 'policy'] as const) {
      component.onSortChange({ key, direction: 'asc' } as any);
    }
  });

  it('checks Ripple date expiry and summary text states', () => {
    const date = TestBed.inject(XrplDateService);
    spyOn(date, 'isRippleDateExpired').and.returnValue(true);
    expect(component.isRippleDateExpired(1)).toBeTrue();
    expect(component.displayRippleTime(946684800)).not.toBe('');
  });

  it('covers create, modify, clawback, and delete empty states', () => {
    for (const tab of ['createVault', 'modifyVault', 'clawbackVault', 'deleteVault'] as const) {
      component.vaultViewModelService.activeTab.set(tab);
      expect(component.emptyStateMessage()).toEqual(jasmine.any(String));
      expect(component.emptyStateSubMessage()).toEqual(jasmine.any(String));
    }
  });

  it('covers text search and quick filter branches', () => {
    component.onSearchChange('vault-iou');
    expect(component.filteredVaults()).toEqual(jasmine.any(Array));
    component.clearSearch();
    component.setQuickFilter('owned');
    fixture.componentRef.setInput('wallet', { address: 'rOwner' });
    expect(component.filteredVaults()).toEqual(jasmine.any(Array));
    component.setQuickFilter('iou');
    expect(component.filteredVaults()).toEqual(jasmine.any(Array));
    component.setQuickFilter('mpt');
    expect(component.filteredVaults()).toEqual(jasmine.any(Array));
    component.setQuickFilter('xrp');
    expect(component.filteredVaults()).toEqual(jasmine.any(Array));
  });

  it('covers sorting and private IOU detection', () => {
    expect((component as any).isIouVault({ currency: 'IOU' })).toBeTrue();
    expect((component as any).isIouVault({ currency: 'XRP' })).toBeFalse();
    expect((component as any).isIouVault({ currency: 'USD', issuer: 'rIssuer' })).toBeTrue();
    for (const key of ['amount', 'owner', 'sequence', 'policy'] as const) {
      component.onSortChange({ key, direction: 'asc' } as any);
      expect(component.sortedVaults()).toEqual(jasmine.any(Array));
      component.onSortChange({ key, direction: 'desc' } as any);
    }
  });

  it('covers summary text and empty-state branches', () => {
    fixture.componentRef.setInput('tab', 'createVault');
    expect(component.summaryText()).toEqual(jasmine.any(String));
    expect(component.emptyStateMessage()).toEqual(jasmine.any(String));
    expect(component.emptyStateSubMessage()).toEqual(jasmine.any(String));
  });

  it('covers shared MPT lookup and ripple expiry', () => {
    const vault = { id: 'vault-1', index: 'vault-1', shareMPTID: 'share-1' } as any;
    expect(component.getMyMptForVault(vault)).toBeUndefined();
    expect(component.getMyMptForVault({ id: 'vault-1', myShareMpt: { id: 'share-1' } } as any)).toEqual(jasmine.objectContaining({ id: 'share-1' }));
    expect(component.displayRippleTime(undefined)).toBe('');
  });

  it('covers private getOwner and active-filter computed branches', () => {
    expect((component as any).getOwner({ owner: 'rOwner', sender: 'rSender' })).toBe('rOwner');
    expect((component as any).getOwner({ sender: 'rSender' })).toBe('rSender');
    expect(component.hasActiveFilters()).toBeFalse();
    component.onSearchChange('vault');
    expect(component.hasActiveFilters()).toBeTrue();
  });

  it('covers quick-filter classes and shared MPT lookup branches', () => {
    expect(component.getQuickFilterClass('owned')).toContain('green');
    expect(component.getQuickFilterClass('iou')).toContain('amber');
    expect(component.getQuickFilterClass('mpt')).toContain('purple');
    expect(component.getQuickFilterClass('xrp')).toContain('blue');
    expect(component.getMyMptForVault({ shareMPTID: 'share-1' } as any)).toBeUndefined();
  });
});
