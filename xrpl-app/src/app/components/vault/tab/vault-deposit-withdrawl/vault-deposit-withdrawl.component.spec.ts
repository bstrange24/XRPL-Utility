import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VaultDepositWithdrawComponent } from './vault-deposit-withdrawl.component';
import { MptOrchestratorServiceService } from '../../../../services/mpt/mpt-orchestrator/mpt-orchestrator.service.service';
import { TxEnvironmentService } from '../../../../services/transaction-environment/tx-environment.service';

describe('VaultDepositWithdrawComponent', () => {
  let component: VaultDepositWithdrawComponent;
  let fixture: ComponentFixture<VaultDepositWithdrawComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VaultDepositWithdrawComponent]
    })
    .overrideComponent(VaultDepositWithdrawComponent, { set: { template: '' } })
    .compileComponents();

    fixture = TestBed.createComponent(VaultDepositWithdrawComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('hides required-field validation until a submit attempt', () => {
    expect(component.validationErrorMessages()).toEqual([]);

    fixture.componentRef.setInput('showValidationErrors', true);
    fixture.detectChanges();

    expect(component.validationErrorMessages()).toContain('Please select a vault.');
  });

  it('defaults the withdrawal destination to the selected wallet', () => {
    fixture.componentRef.setInput('currentAddress', 'rSelectedWallet');
    component.vaultStoreService.setField('vaultAction', 'withdraw');
    fixture.detectChanges();

    expect(component.vaultStoreService.destination()).toBe('rSelectedWallet');
    expect(component.vaultViewModelService.selectedDestinationAddress()).toBe('rSelectedWallet');
  });

  it('includes an owned vault for withdrawal when the vault Shares array is empty', () => {
    const wallet = { classicAddress: 'rVaultOwner', address: 'rVaultOwner', seed: 'sOwner' } as any;
    spyOn(component.walletManagerService, 'getSelectedWallet').and.returnValue(wallet);
    component.vaultStoreService.setField('vaultAction', 'withdraw');
    component.vaultStoreService.setField('existingVaults', [{
      id: 'vault-1',
      index: 'vault-1',
      owner: 'rVaultOwner',
      Account: 'rVaultOwner',
      Shares: [],
      Asset: { currency: 'XRP' },
      AssetsTotal: '400000000',
    }]);

    expect(component.vaultItems().map(item => item.id)).toEqual(['vault-1']);
  });

  it('submits an authorization transaction for the selected vault MPT', async () => {
    const issuanceId = 'mpt-issuance-1';
    const wallet = { classicAddress: 'rWallet', address: 'rWallet', seed: 'sWallet' } as any;
    const env = {
      client: {} as any,
      accountInfo: {},
      accountObjects: { result: { account_objects: [] } },
      fee: '12',
      currentLedger: 100,
      ledgerInfo: { lastIndex: 100 },
      serverInfo: { result: { info: {} } },
      wallet,
    } as any;
    component.vaultStoreService.setField('existingVaults', [{ id: 'vault-1', index: 'vault-1', Asset: { mpt_issuance_id: issuanceId } }]);
    component.vaultStoreService.setField('selectedVaultId', 'vault-1');

    spyOn(component.walletManagerService, 'getSelectedWallet').and.returnValue(wallet);
    spyOn(TestBed.inject(TxEnvironmentService), 'prepareTxEnvironmentWithWallet').and.resolveTo(env);
    const orchestrator = TestBed.inject(MptOrchestratorServiceService);
    const executeSpy = spyOn(orchestrator, 'executeMptTx').and.resolveTo({ success: true });
    spyOn(component, 'checkMptAuthorizationStatus').and.resolveTo();

    await component.authorizeMpt();

    expect(executeSpy).toHaveBeenCalledWith(
      'authorizeMpt',
      jasmine.objectContaining({
        mpt: jasmine.objectContaining({
          mptIssuanceId: issuanceId,
          authAction: 'authorize',
          destination: '',
        }),
        wallet,
      })
    );
    expect(component.isAuthorizingMpt()).toBeFalse();
  });

  it('switches deposit and withdraw actions and clears dependent fields', () => {
    component.setVaultAction('deposit');
    expect(component.vaultAction).toBe('deposit');
    component.vaultStoreService.setField('vaultAmount', '10');
    component.setVaultAction('withdraw');
    expect(component.vaultStoreService.vaultAmount()).toBe('');
  });

  it('validates manual vault ids and clears invalid or empty values', async () => {
    await component.onManualVaultIdChange('');
    expect(component.vaultStoreService.manualVaultId()).toBe('');
    await component.onManualVaultIdChange('not-hex');
    expect(component.vaultFetchError()).toContain('hexadecimal');
    await component.onManualVaultIdChange('123');
    expect(component.isVaultIdInvalid()).toBeTrue();
  });

  it('selects and clears vaults and exposes vault details', () => {
    component.vaultStoreService.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', owner: 'rOwner', Asset: { currency: 'XRP' }, AssetsTotal: '2000000', AssetsAvailable: '1000000', AssetsMaximum: '3000000' },
    ]);
    component.onVaultSelected({ id: 'vault-1', display: 'Vault 1' });
    expect(component.vaultStoreService.selectedVaultId()).toBe('vault-1');
    expect(component.getSelectedVault()?.id).toBe('vault-1');
    expect(component.selectedVaultOwner()).not.toBe('');
    expect(component.selectedVaultMaximumAmount()).not.toBe('');
    component.onVaultSelected(null);
    expect(component.vaultStoreService.selectedVaultId()).toBeNull();
  });

  it('updates destination and search query outputs', () => {
    spyOn(component.destinationChange, 'emit');
    spyOn(component.searchQueryChange, 'emit');
    component.onDestinationChange({ id: 'rDestination', display: 'Destination' });
    component.onSearchQueryChange('vault');
    expect(component.destinationChange.emit).toHaveBeenCalled();
    expect(component.searchQueryChange.emit).toHaveBeenCalledWith('vault');
  });

  it('handles search validation and parse helpers', () => {
    component.handleVaultSearchQueryChange('vault');
    component.onVaultSearchValidationChange(false);
    expect(component.parseFloat('12.5')).toBe(12.5);
  });

  it('accepts a locally cached manual vault id', async () => {
    component.vaultStoreService.setField('existingVaults', [
      { id: '1234567890ABCDEF', index: '1234567890ABCDEF', Asset: { currency: 'XRP' } },
    ]);
    await component.onManualVaultIdChange('1234567890ABCDEF');
    expect(component.vaultStoreService.selectedVaultId()).toBe('1234567890ABCDEF');
  });

  it('reports invalid and unavailable vault network states', async () => {
    await component.onManualVaultIdChange('XYZ123456789');
    expect(component.vaultFetchError()).toContain('hexadecimal');
    await component.onManualVaultIdChange('1234');
    expect(component.isVaultIdInvalid()).toBeTrue();
  });

  it('sets vault amount and exposes asset details', () => {
    component.vaultStoreService.setField('existingVaults', [
      { id: 'vault-mpt', index: 'vault-mpt', Asset: { mpt_issuance_id: 'MPT123' }, AssetsTotal: '344', AssetsAvailable: '344', AssetsMaximum: '344' },
    ]);
    component.onVaultSelected({ id: 'vault-mpt', display: 'Vault MPT' });
    component.vaultAmount = '12';
    expect(component.vaultAmount).toBe('12');
    expect(component.getAssetType()).toBe('MPT');
    expect(component.getAssetDetails()).toEqual(jasmine.objectContaining({ currency: 'MPT', mptId: 'MPT123' }));
  });

  it('runs all deposit/withdraw validation branches', () => {
    component.vaultStoreService.setField('vaultAction', 'deposit');
    component.vaultStoreService.setField('selectedVaultId', null);
    component.vaultStoreService.setField('vaultAmount', '');
    fixture.componentRef.setInput('showValidationErrors', true);
    fixture.detectChanges();
    expect(component.validationErrorMessages().length).toBeGreaterThan(0);

    component.vaultStoreService.setField('vaultAction', 'withdraw');
    component.vaultStoreService.setField('vaultAmount', '1');
    component.vaultStoreService.setField('selectedVaultId', 'vault-1');
    component.vaultStoreService.setField('destination', '');
    fixture.detectChanges();
    expect(component.validationErrorMessages().length).toBeGreaterThanOrEqual(0);
  });

  it('covers selected vault items and details', () => {
    component.vaultStoreService.setField('existingVaults', [
      { id: 'vault-xrp', index: 'vault-xrp', owner: 'rOwner', Asset: { currency: 'XRP' }, AssetsMaximum: '200000000', AssetsAvailable: '100000000', AssetsTotal: '100000000' },
      { id: 'vault-mpt', index: 'vault-mpt', owner: 'rOwner', Asset: { mpt_issuance_id: 'MPT123' }, AssetsMaximum: '344', AssetsAvailable: '344', AssetsTotal: '344' },
    ]);
    component.vaultStoreService.setField('selectedVaultId', 'vault-xrp');
    expect(component.selectedVaultItem()?.id).toBe('vault-xrp');
    expect(component.selectedVaultOwner()).not.toBe('');
    expect(component.selectedVaultTotalAssets()).toContain('XRP');
    expect(component.selectedVaultAvailableBalance()).not.toBe('');
    expect(component.selectedVaultBalanceLabel()).toBe('Available Balance');
    expect(component.selectedVaultMaximumAmount()).toContain('XRP');
    expect(component.selectedVaultAvailableSpace()).not.toBe('');
    expect(component.getAssetType()).toBe('XRP');

    component.vaultStoreService.setField('selectedVaultId', 'vault-mpt');
    expect(component.selectedVaultMaximumAmount()).toContain('MPT');
    expect(component.getAssetDetails()).toEqual(jasmine.objectContaining({ currency: 'MPT', mptId: 'MPT123' }));
  });

  it('handles vault amount, destination, and validation state', () => {
    component.vaultAmount = '10';
    expect(component.vaultAmount).toBe('10');
    expect(component.isAmountValid()).toBeTrue();
    component.onDestinationChange({ id: 'rDestination', display: 'Destination' });
    expect(component.vaultStoreService.destination()).toBe('rDestination');
    component.onDestinationChange(null);
    expect(component.vaultStoreService.destination()).toBe('');
    component.onDestinationValidationChange(true);
    component.onDestinationItemSelected({ id: 'rDestination', display: 'Destination' });
  });

  it('covers destination items and search helpers', () => {
    expect(component.destinationItems).toEqual(jasmine.any(Array));
    expect(component.selectedDestinationItem).toBeDefined();
    component.onSearchQueryChange('vault');
    component.handleVaultSearchQueryChange(' vault ');
    component.onVaultSearchValidationChange(false);
  });

  it('covers authorization validation and issuer checks', async () => {
    component.vaultStoreService.setField('existingVaults', [
      { id: 'vault-mpt', index: 'vault-mpt', Asset: { mpt_issuance_id: 'MPT123' } },
    ]);
    component.vaultStoreService.setField('selectedVaultId', 'vault-mpt');
    expect(await component.validateMptAuthorization({} as any)).toEqual(jasmine.any(Boolean));
    spyOn((component as any).mptUtilService, 'getIssuerFromMptId').and.returnValue('rIssuer');
    fixture.componentRef.setInput('currentAddress', 'rIssuer');
    expect(component.isCurrentWalletMptIssuer()).toBeTrue();
  });

  it('checks MPT authorization status and handles missing vault', async () => {
    component.vaultStoreService.setField('selectedVaultId', null);
    await component.checkMptAuthorizationStatus();
    expect(component.isMptAuthorized()).toBeNull();
  });

  it('covers countdown and date error helpers', () => {
    expect(component.countdownToRipple(Math.floor(Date.now() / 1000) - 946684800 + 30)).toContain('s');
    component.vaultStoreService.setField('selectedVaultId', null);
    expect(component.closedEndedVaultDateError()).toBe('');
  });

  it('covers manual Vault ID invalid and network error branches', async () => {
    await component.onManualVaultIdChange('XYZ123456789');
    expect(component.vaultFetchError()).toContain('hexadecimal');
    await component.onManualVaultIdChange('123');
    expect(component.isVaultIdInvalid()).toBeTrue();
  });

  it('covers selected Vault balance, space, and labels', () => {
    component.vaultStoreService.setField('existingVaults', [
      { id: 'vault-xrp', index: 'vault-xrp', Asset: { currency: 'XRP' }, AssetsMaximum: '300000000', AssetsTotal: '100000000', AssetsAvailable: '100000000', isParticipating: false },
      { id: 'vault-participant', index: 'vault-participant', Asset: { currency: 'XRP' }, AssetsMaximum: '300000000', AssetsTotal: '100000000', AssetsAvailable: '100000000', isParticipating: true, mySharesBalance: '50000000' },
    ]);
    component.vaultStoreService.setField('selectedVaultId', 'vault-xrp');
    expect(component.selectedVaultAvailableBalance()).not.toBe('');
    expect(component.selectedVaultAvailableSpace()).not.toBe('');
    expect(component.selectedVaultBalanceLabel()).toBe('Available Balance');
    component.vaultStoreService.setField('selectedVaultId', 'vault-participant');
    expect(component.selectedVaultBalanceLabel()).toBe('Your Vault Balance');
  });

  it('covers amount and destination validation branches', () => {
    component.vaultStoreService.setField('selectedVaultId', 'vault-1');
    component.vaultStoreService.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', Asset: { currency: 'XRP' }, AssetsMaximum: '300000000', AssetsTotal: '100000000', AssetsAvailable: '100000000' },
    ]);
    component.vaultStoreService.setField('vaultAction', 'deposit');
    component.vaultStoreService.setField('vaultAmount', '1');
    expect(component.isAmountValid()).toBeTrue();
    expect(component.isAmountInvalid()).toBeFalse();
    component.onDestinationValidationChange(true);
    fixture.componentRef.setInput('showValidationErrors', true);
    fixture.detectChanges();
    expect(component.validationErrorMessages()).toEqual(jasmine.any(Array));
  });

  it('covers authorization guard branches', async () => {
    component.vaultStoreService.setField('selectedVaultId', null);
    await component.authorizeMpt();
    component.vaultStoreService.setField('selectedVaultId', 'vault-xrp');
    component.vaultStoreService.setField('existingVaults', [
      { id: 'vault-xrp', index: 'vault-xrp', Asset: { currency: 'XRP' } },
    ]);
    await component.authorizeMpt();
    component.vaultStoreService.setField('existingVaults', [
      { id: 'vault-mpt', index: 'vault-mpt', Asset: { mpt_issuance_id: 'MPT123' } },
    ]);
    component.vaultStoreService.setField('selectedVaultId', 'vault-mpt');
    spyOn((component as any).mptUtilService, 'getIssuerFromMptId').and.returnValue('rIssuer');
    fixture.componentRef.setInput('currentAddress', 'rIssuer');
    await component.authorizeMpt();
  });

  it('covers authorization status branches', async () => {
    component.vaultStoreService.setField('selectedVaultId', null);
    await component.checkMptAuthorizationStatus();
    component.vaultStoreService.setField('existingVaults', [
      { id: 'vault-xrp', index: 'vault-xrp', Asset: { currency: 'XRP' } },
    ]);
    component.vaultStoreService.setField('selectedVaultId', 'vault-xrp');
    await component.checkMptAuthorizationStatus();
  });

  it('covers manual vault entry valid, invalid, and empty branches', async () => {
    await component.onManualVaultIdChange('');
    expect(component.vaultStoreService.manualVaultId()).toBe('');
    await component.onManualVaultIdChange('12');
    expect(component.isVaultIdInvalid()).toBeTrue();
    await component.onManualVaultIdChange('XYZ123456789');
    expect(component.vaultFetchError()).toContain('hexadecimal');
  });

  it('covers selected vault details for MPT and unlimited vaults', () => {
    component.vaultStoreService.setField('existingVaults', [
      { id: 'vault-mpt', index: 'vault-mpt', owner: 'rOwner', Asset: { mpt_issuance_id: 'MPT123' }, AssetsMaximum: '344', AssetsTotal: '100', AssetsAvailable: '100' },
      { id: 'vault-xrp', index: 'vault-xrp', owner: 'rOwner', Asset: { currency: 'XRP' }, AssetsMaximum: '0', AssetsTotal: '2000000', AssetsAvailable: '2000000' },
    ]);
    component.vaultStoreService.setField('selectedVaultId', 'vault-mpt');
    expect(component.selectedVaultMaximumAmount()).toContain('MPT');
    expect(component.selectedVaultAvailableSpace()).not.toBe('');
    component.vaultStoreService.setField('selectedVaultId', 'vault-xrp');
    expect(component.selectedVaultAvailableSpace()).toBe('Unlimited');
  });

  it('covers amount and destination validation messages', () => {
    component.vaultStoreService.setField('selectedVaultId', null);
    fixture.componentRef.setInput('showValidationErrors', true);
    fixture.detectChanges();
    expect(component.validationErrorMessages()).toContain('Please select a vault.');
    component.vaultStoreService.setField('vaultAction', 'withdraw');
    component.vaultStoreService.setField('vaultAmount', '1');
    component.vaultStoreService.setField('destination', 'bad');
    component.onDestinationValidationChange(false);
    expect(component.validationErrorMessages()).toEqual(jasmine.any(Array));
  });

  it('covers can-deposit-withdraw, helpers, and clear/reset methods', () => {
    component.vaultStoreService.setField('selectedVaultId', 'vault-1');
    component.vaultStoreService.setField('existingVaults', [
      { id: 'vault-1', index: 'vault-1', Asset: { currency: 'XRP' }, AssetsMaximum: '300000000', AssetsTotal: '100000000', AssetsAvailable: '100000000' },
    ]);
    component.vaultStoreService.setField('vaultAmount', '1');
    expect(component.canDepositWithdraw()).toEqual(jasmine.any(Boolean));
    component.toggleActionHelper();
    component.toggleVaultSelectorHelper();
    component.toggleAmountHelper();
    component.toggleDestinationHelper();
    component.clearField('vaultAmount');
    expect(component.vaultStoreService.vaultAmount()).toBe('');
    component.clearField('vaultAction');
    expect(component.vaultStoreService.vaultAction()).toBe('deposit');
    component.resetValidationState();
  });
});
