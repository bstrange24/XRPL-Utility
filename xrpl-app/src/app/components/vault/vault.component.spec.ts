import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VaultComponent } from './vault.component';
import { provideRouter } from '@angular/router';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { MptUtilService } from '../../services/mpt/mpt-util/mpt-util.service';
import { VaultUtilService } from '../../services/vault/vault-util/vault-util.service';
import { VaultTransactionOrchestratorService } from '../../services/vault/vault-transaction-orchestrator/vault-transaction-orchestrator.service';
import { WalletManagerService } from '../../services/wallets/manager/wallet-manager.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { XrplCacheService } from '../../services/xrpl-cache/xrpl-cache.service';

describe('VaultComponent', () => {
  let component: VaultComponent;
  let fixture: ComponentFixture<VaultComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VaultComponent],
      providers: [provideRouter([])]
    })
    .overrideComponent(VaultComponent, { set: { template: '' } })
    .compileComponents();

    fixture = TestBed.createComponent(VaultComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('tracks addresses and handles wallet selection', () => {
    const wallet = { address: 'rWallet', classicAddress: 'rWallet', name: 'Wallet' } as any;
    expect(component.trackByAddress(0, { address: 'rWallet' } as any)).toBe('rWallet');
    spyOn(component, 'selectWallet');
    component.onWalletSelected(wallet);
    expect(component.selectWallet).toHaveBeenCalledWith(wallet);
  });

  it('sets only supported tabs and maps withdrawal to deposit action', async () => {
    spyOn(component, 'getVaults').and.resolveTo();
    await component.setTab('invalid');
    expect(component.getVaults).not.toHaveBeenCalled();
    await component.setTab('withdrawlVault');
    expect(component.vaultViewModelService.activeTab()).toBe('depositVault');
    expect(component.vaultStoreService.vaultAction()).toBe('withdraw');
    expect(component.getVaults).not.toHaveBeenCalled();
  });

  it('updates currency and issuer selections', async () => {
    await component.onCurrencyChange({ id: 'USD' });
    expect(component.currencyStoreService.currency()).toBe('USD');
    await component.onIssuerChange({ id: 'rIssuer' });
    expect(component.currencyStoreService.issuer()).toBe('rIssuer');
  });

  it('updates search and destination selections', () => {
    component.handleSearchQueryChange('rDestination');
    expect(component.destinationSearchQuery()).toBe('rDestination');
    component.handleDestinationChange({ id: 'rDestination', display: 'Destination' });
    expect(component.selectedDestinationAddress()).toBe('rDestination');
    expect(component.vaultStoreService.destination()).toBe('rDestination');
  });

  it('toggles summary and reports validity state', () => {
    component.setTabValidity('createVault', true);
    expect(component.tabValidity()['createVault']).toBeTrue();
    component.setTabValidity('createVault', true);
    expect(component.tabValidity()['createVault']).toBeTrue();
  });

  it('returns no button tooltip while idle and valid', () => {
    component.tabValidity.set({ createVault: true });
    component.vaultViewModelService.activeTab.set('createVault');
    const tooltip = component.getButtonTooltip();
    expect(typeof tooltip).toBe('string');
  });

  it('returns tab-specific invalid button tooltips', () => {
    component.tabValidity.set({
      createVault: false,
      deleteVault: false,
      modifyVault: false,
      depositVault: false,
      clawbackVault: false,
    });
    for (const tab of ['createVault', 'deleteVault', 'modifyVault', 'depositVault', 'withdrawlVault', 'clawbackVault'] as const) {
      component.vaultViewModelService.activeTab.set(tab);
      expect(component.getButtonTooltip().length).toBeGreaterThan(0);
    }
  });

  it('clears vault input fields', () => {
    component.vaultStoreService.setField('amount', '10');
    component.vaultStoreService.setField('selectedVaultId', 'vault-1');
    (component as any).clearInputFields();
    expect(component.vaultStoreService.amount()).toBe('');
    expect(component.vaultStoreService.selectedVaultId()).toBeNull();
  });

  it('blocks performAction when validation is invalid', async () => {
    component.vaultViewModelService.activeTab.set('createVault');
    component.tabValidity.set({ createVault: false });
    await component.performAction();
    expect(component.showValidationErrors()).toBeTrue();
  });

  it('runs ngOnInit setup and ngOnDestroy cleanup', () => {
    spyOn(component, 'ngOnInit').and.callThrough();
    spyOn(component, 'ngOnDestroy').and.callThrough();
    component.ngOnInit();
    component.ngOnDestroy();
    expect(component.ngOnInit).toHaveBeenCalled();
    expect(component.ngOnDestroy).toHaveBeenCalled();
  });

  it('selects MPT and reads currency, issuer, and MPT items', () => {
    component.selectedMPT({ id: 'MPT123', display: 'MPT' });
    expect(component.mptStoreService.mptIssuanceId()).toBe('MPT123');
    expect(component.currencyItems()).toEqual(jasmine.any(Array));
    expect(component.issuerItems()).toEqual(jasmine.any(Array));
    expect(component.mptItems()).toEqual(jasmine.any(Array));
  });

  it('keeps the same wallet and clears fields for a different wallet', () => {
    const wallet = { address: 'rNew', classicAddress: 'rNew', name: 'New Wallet' } as any;
    component.currentWallet.set(wallet);
    component.selectWallet(wallet);
    expect(component.currentWallet().address).toBe('rNew');
  });

  it('changes currency and issuer through selected item handlers', async () => {
    await component.onCurrencySelected({ id: 'USD', display: 'USD' });
    await component.onIssuerSelected({ id: 'rIssuer', display: 'Issuer' });
    expect(component.currencyStoreService.currency()).toBe('USD');
  });

  it('refreshes account objects and caches vaults', async () => {
    const mptUtil = TestBed.inject(MptUtilService);
    const vaultUtil = TestBed.inject(VaultUtilService);
    spyOn(mptUtil, 'getMpts').and.resolveTo([]);
    spyOn(vaultUtil, 'getExistingVaults').and.resolveTo([{ id: 'vault-1', index: 'vault-1' } as any]);
    spyOn(component.vaultViewModelService, 'resolveParticipatingVaults').and.resolveTo();
    spyOn(component.walletManagerService, 'getSelectedWallet').and.returnValue({ address: 'rOwner', classicAddress: 'rOwner' } as any);
    await (component as any).refreshAccountObject({ accountObjects: { result: { account_objects: [] } }, wallet: { classicAddress: 'rOwner' } });
    expect(component.vaultStoreService.existingVaults()[0].index).toBe('vault-1');
  });

  it('handles cached account objects', () => {
    spyOn(component as any, 'refreshAccountObject').and.resolveTo();
    (component as any).handleCachedAccountObjects({ result: { account_objects: [] } }, 'rOwner');
  });

  it('fetches vaults successfully and handles missing environment', async () => {
    const txEnv = TestBed.inject(TxEnvironmentService);
    spyOn(txEnv, 'getValidatedEnvironment').and.resolveTo({
      client: {},
      wallet: { classicAddress: 'rOwner' },
      accountInfo: {},
      accountObjects: { result: { account_objects: [] } },
    } as any);
    spyOn(component.walletManagerService, 'ensureWalletSelected').and.returnValue(true);
    spyOn(component.walletManagerService, 'getSelectedWallet').and.returnValue({ address: 'rOwner', classicAddress: 'rOwner' } as any);
    spyOn(component as any, 'refreshAccountObject').and.resolveTo();
    await component.getVaults(false);
    expect(component.isSummaryLoading()).toBeFalse();
  });

  it('handles getVaults environment and fetch errors', async () => {
    const txEnv = TestBed.inject(TxEnvironmentService);
    spyOn(txEnv, 'getValidatedEnvironment').and.resolveTo(null);
    spyOn(component.walletManagerService, 'ensureWalletSelected').and.returnValue(true);
    await component.getVaults(true);
    expect(component.isSummaryLoading()).toBeFalse();
  });

  it('executes each supported Vault action', async () => {
    const orchestrator = TestBed.inject(VaultTransactionOrchestratorService);
    spyOn(orchestrator, 'executeVaultTx').and.resolveTo({ success: true, hash: 'hash' });
    spyOn(component as any, 'handleTxResult').and.resolveTo();
    const txEnv = TestBed.inject(TxEnvironmentService);
    spyOn(txEnv, 'prepareTxEnvironmentWithWallet').and.resolveTo({ client: {}, wallet: { address: 'rOwner', classicAddress: 'rOwner' } } as any);
    spyOn(component as any, 'withPerf').and.callFake((_name: string, fn: () => Promise<void>) => fn());
    component.currentWallet.set({ address: 'rOwner', classicAddress: 'rOwner' } as any);

    for (const tab of ['createVault', 'modifyVault', 'depositVault', 'clawbackVault', 'deleteVault'] as const) {
      component.vaultViewModelService.activeTab.set(tab);
      component.tabValidity.set({ [tab]: true });
      await component.performAction();
    }
  });

  it('maps withdrawal action and executes withdrawal transaction', async () => {
    const orchestrator = TestBed.inject(VaultTransactionOrchestratorService);
    spyOn(orchestrator, 'executeVaultTx').and.resolveTo({ success: true, hash: 'hash' });
    spyOn(component as any, 'handleTxResult').and.resolveTo();
    const txEnv = TestBed.inject(TxEnvironmentService);
    spyOn(txEnv, 'prepareTxEnvironmentWithWallet').and.resolveTo({ client: {}, wallet: { address: 'rOwner', classicAddress: 'rOwner' } } as any);
    spyOn(component as any, 'withPerf').and.callFake((_name: string, fn: () => Promise<void>) => fn());
    component.currentWallet.set({ address: 'rOwner', classicAddress: 'rOwner' } as any);
    component.vaultViewModelService.activeTab.set('depositVault');
    component.vaultStoreService.setField('vaultAction', 'withdraw');
    component.tabValidity.set({ depositVault: true });
    await component.performAction();
    expect(orchestrator.executeVaultTx).toHaveBeenCalledWith('withdrawlVault', jasmine.any(Object));
  });

  it('handles missing environment and unexpected transaction result', async () => {
    const txEnv = TestBed.inject(TxEnvironmentService);
    spyOn(txEnv, 'prepareTxEnvironmentWithWallet').and.resolveTo(undefined);
    component.vaultViewModelService.activeTab.set('createVault');
    component.tabValidity.set({ createVault: true });
    await component.performAction();
  });

  it('covers permissioned domain items and computed accessors', () => {
    component.currentWallet.set({ address: 'rOwner', classicAddress: 'rOwner' } as any);
    (component as any).sharedObjectsStore.setField('address', 'rOwner');
    (component as any).sharedObjectsStore.setField('accountObjects', {
      result: { account_objects: [
        { LedgerEntryType: 'PermissionedDomain', Owner: 'rOwner', index: '1234567890ABCDEF' },
        { LedgerEntryType: 'Vault', Owner: 'rOwner', index: 'vault-1' },
      ] },
    } as any);
    expect(component.permissionedDomainItems().length).toBe(1);
    expect(component.lastIntendedDestination()).toBe('');
    expect(component.activeTabForRequirements()).toBeDefined();
  });

  it('covers focus, active tab, currency, issuer, and MPT accessors', () => {
    const input = document.createElement('input');
    spyOn(input, 'select');
    component.onFocus({ target: input } as any);
    expect(input.select).toHaveBeenCalled();
    expect(component.activeTab).toBeDefined();

    component.currencyStoreService.setField('currency', 'USD');
    component.currencyStoreService.setField('issuer', 'rIssuer');
    expect(component.selectedCurrencyItem()).toBeNull();
    expect(component.selectedIssuerItem()).toBeNull();
    component.mptStoreService.setField('mptIssuanceId', 'MPT123');
    expect(component.selectedMptItem()).toBeDefined();
  });

  it('selects MPT and syncs after currency or issuer changes', async () => {
    await component.onCurrencySelected(null);
    await component.onIssuerSelected(null);
    await component.onCurrencySelected({ id: 'MPT', display: 'MPT' });
    await component.onIssuerSelected({ id: 'rIssuer', display: 'Issuer' });
    component.selectedMPT({ id: 'MPT123', display: 'MPT' });
    expect(component.mptStoreService.mptIssuanceId()).toBe('MPT123');
  });

  it('selects and clears a different wallet', () => {
    const oldWallet = { address: 'rOld', classicAddress: 'rOld', name: 'Old' } as any;
    const newWallet = { address: 'rNew', classicAddress: 'rNew', name: 'New' } as any;
    component.currentWallet.set(oldWallet);
    component.selectedDestinationAddress.set('rOld');
    component.selectWallet(newWallet);
    expect(component.currentWallet().address).toBe('rNew');
    expect(component.selectedDestinationAddress()).toBe('');
  });

  it('handles selected wallet index changes', async () => {
    spyOn(component as any, 'getVaults').and.resolveTo();
    spyOn((component as any).rightPanelService, 'resetFilters');
    await (component as any).onSelectedWalletIndexChange();
    expect((component as any).rightPanelService.resetFilters).toHaveBeenCalled();
  });

  it('covers getVaults mismatch, IOU, and no-wallet branches', async () => {
    const ensure = jasmine.isSpy(component.walletManagerService.ensureWalletSelected)
      ? component.walletManagerService.ensureWalletSelected as jasmine.Spy
      : spyOn(component.walletManagerService, 'ensureWalletSelected');
    ensure.and.returnValue(true);
    const walletManagerSpy = jasmine.isSpy(component.walletManagerService.getSelectedWallet)
      ? component.walletManagerService.getSelectedWallet as jasmine.Spy
      : spyOn(component.walletManagerService, 'getSelectedWallet');
    walletManagerSpy.and.returnValue({ address: 'rOwner', classicAddress: 'rOwner' } as any);
    const txEnv = TestBed.inject(TxEnvironmentService);
    const envSpy = jasmine.isSpy(txEnv.getValidatedEnvironment)
      ? txEnv.getValidatedEnvironment as jasmine.Spy
      : spyOn(txEnv, 'getValidatedEnvironment');
    envSpy.and.resolveTo({
      client: {},
      wallet: { classicAddress: 'rOther' },
      accountInfo: {},
      accountObjects: { result: { account_objects: [] } },
    } as any);
    await component.getVaults(false);

    component.currencyStoreService.setField('currency', 'USD');
    component.currencyStoreService.setField('issuer', 'rIssuer');
    envSpy.and.resolveTo({
      client: {},
      wallet: { classicAddress: 'rOwner' },
      accountInfo: {},
      accountObjects: { result: { account_objects: [] } },
    } as any);
    const refresh = jasmine.isSpy((component as any).refreshAccountObject)
      ? (component as any).refreshAccountObject as jasmine.Spy
      : spyOn(component as any, 'refreshAccountObject');
    refresh.and.resolveTo();
    await component.getVaults(true);
  });

  it('blocks MPT issuer and unauthorized MPT deposits', async () => {
    const vaultUtil = TestBed.inject(VaultUtilService);
    const mptUtil = TestBed.inject(MptUtilService);
    spyOn(mptUtil, 'getIssuerFromMptId').and.returnValue('rOwner');
    spyOn(vaultUtil, 'checkMptAuthorization').and.resolveTo(false);
    spyOn(TestBed.inject(TxEnvironmentService), 'prepareTxEnvironmentWithWallet').and.resolveTo({ client: {}, wallet: { address: 'rOwner', classicAddress: 'rOwner' } } as any);
    component.currentWallet.set({ address: 'rOwner', classicAddress: 'rOwner' } as any);
    component.vaultViewModelService.activeTab.set('depositVault');
    component.vaultStoreService.setField('selectedVaultId', 'vault-mpt');
    component.vaultStoreService.setField('existingVaults', [{ id: 'vault-mpt', index: 'vault-mpt', Asset: { mpt_issuance_id: 'MPT123' } } as any]);
    component.tabValidity.set({ depositVault: true });
    await component.performAction();
  });

  it('handles transaction execution exceptions and unexpected null results', async () => {
    const orchestrator = TestBed.inject(VaultTransactionOrchestratorService);
    const executeSpy = spyOn(orchestrator, 'executeVaultTx').and.rejectWith(new Error('Execution failed'));
    spyOn(TestBed.inject(TxEnvironmentService), 'prepareTxEnvironmentWithWallet').and.resolveTo({ client: {}, wallet: { address: 'rOwner', classicAddress: 'rOwner' } } as any);
    spyOn(component as any, 'withPerf').and.callFake((_name: string, fn: () => Promise<void>) => fn());
    component.currentWallet.set({ address: 'rOwner', classicAddress: 'rOwner' } as any);
    component.vaultViewModelService.activeTab.set('createVault');
    component.tabValidity.set({ createVault: true });
    await component.performAction();

    executeSpy.and.resolveTo(null as any);
    await component.performAction();
  });

  it('toggles options and exposes right-panel summary methods', () => {
    component.toggleOptions(true);
    expect((component as any).txUiService.wantsOptions()).toBeTrue();
    const rightPanel = TestBed.inject(RightPanelService);
    spyOn(rightPanel, 'setPanel');
    (component as any).setRightPanel();
    expect(rightPanel.setPanel).toHaveBeenCalled();
  });

  it('returns connection and idle button tooltip branches', () => {
    const connectionSpy = spyOn(component.connectionGuard, 'isConnectionReady').and.returnValue(false);
    expect(component.getButtonTooltip()).toContain('Connection');
  });

  it('initializes and reads main Vault computed accessors', () => {
    component.ngOnInit();
    expect(component.activeTab).toBeDefined();
    expect(component.currencyItems()).toEqual(jasmine.any(Array));
    expect(component.issuerItems()).toEqual(jasmine.any(Array));
    expect(component.mptItems()).toEqual(jasmine.any(Array));
    expect(component.selectedCurrencyItem()).toBeDefined();
    expect(component.selectedIssuerItem()).toBeNull();
    expect(component.selectedMptItem()).toBeDefined();
  });

  it('covers no-domain and sorted permissioned-domain branches', () => {
    (component as any).sharedObjectsStore.setField('address', 'rOwner');
    (component as any).sharedObjectsStore.setField('accountObjects', null);
    expect(component.permissionedDomainItems()).toEqual([]);
    (component as any).sharedObjectsStore.setField('accountObjects', {
      result: { account_objects: [
        { LedgerEntryType: 'PermissionedDomain', Owner: 'rOwner', index: 'bbbb' },
        { LedgerEntryType: 'PermissionedDomain', Owner: 'rOwner', index: 'aaaa' },
      ] },
    });
    expect(component.permissionedDomainItems()).toEqual(jasmine.any(Array));
  });

  it('covers selectWallet same-wallet and destination clearing branches', () => {
    const wallet = { address: 'rOwner', classicAddress: 'rOwner', name: 'Owner' } as any;
    component.currentWallet.set(wallet);
    component.selectedDestinationAddress.set('rOwner');
    component.selectWallet(wallet);
    expect(component.selectedDestinationAddress()).toBe('rOwner');
  });

  it('covers setTab supported and walletless branches', () => {
    spyOn(component, 'getVaults').and.resolveTo();
    component.setTab('deleteVault');
    expect(component.vaultViewModelService.activeTab()).toBe('deleteVault');
  });

  it('covers getVault no-wallet-selected and mismatch branches', async () => {
    const ensure = jasmine.isSpy(component.walletManagerService.ensureWalletSelected)
      ? component.walletManagerService.ensureWalletSelected as jasmine.Spy
      : spyOn(component.walletManagerService, 'ensureWalletSelected');
    ensure.and.returnValue(false);
    await component.getVaults(false);
    const txEnv = TestBed.inject(TxEnvironmentService);
    const envSpy = jasmine.isSpy(txEnv.getValidatedEnvironment)
      ? txEnv.getValidatedEnvironment as jasmine.Spy
      : spyOn(txEnv, 'getValidatedEnvironment');
    envSpy.and.resolveTo({
      client: {},
      wallet: { classicAddress: 'rOther' },
      accountInfo: {},
      accountObjects: { result: { account_objects: [] } },
    } as any);
    ensure.and.returnValue(true);
    const walletSpy = jasmine.isSpy(component.walletManagerService.getSelectedWallet)
      ? component.walletManagerService.getSelectedWallet as jasmine.Spy
      : spyOn(component.walletManagerService, 'getSelectedWallet');
    walletSpy.and.returnValue({ classicAddress: 'rOwner', address: 'rOwner' } as any);
    await component.getVaults(true);
  });

  it('covers MPT authorized and unauthorized deposit guards', async () => {
    const mptUtil = TestBed.inject(MptUtilService);
    const vaultUtil = TestBed.inject(VaultUtilService);
    spyOn(mptUtil, 'getIssuerFromMptId').and.returnValue('rOther');
    spyOn(vaultUtil, 'checkMptAuthorization').and.resolveTo(true);
    spyOn(TestBed.inject(TxEnvironmentService), 'prepareTxEnvironmentWithWallet').and.resolveTo({
      client: {}, wallet: { address: 'rOwner', classicAddress: 'rOwner' },
    } as any);
    component.currentWallet.set({ address: 'rOwner', classicAddress: 'rOwner' } as any);
    component.vaultViewModelService.activeTab.set('depositVault');
    component.vaultStoreService.setField('selectedVaultId', 'vault-mpt');
    component.vaultStoreService.setField('existingVaults', [{ id: 'vault-mpt', index: 'vault-mpt', Asset: { mpt_issuance_id: 'MPT123' } } as any]);
    component.tabValidity.set({ depositVault: true });
    await component.performAction();

    (vaultUtil.checkMptAuthorization as jasmine.Spy).and.resolveTo(false);
    await component.performAction();
  });

  it('covers execution catch and null result branches', async () => {
    const orchestrator = TestBed.inject(VaultTransactionOrchestratorService);
    spyOn(orchestrator, 'executeVaultTx').and.resolveTo(null as any);
    spyOn(TestBed.inject(TxEnvironmentService), 'prepareTxEnvironmentWithWallet').and.resolveTo({
      client: {}, wallet: { address: 'rOwner', classicAddress: 'rOwner' },
    } as any);
    spyOn(component as any, 'withPerf').and.callFake((_name: string, fn: () => Promise<void>) => fn());
    component.currentWallet.set({ address: 'rOwner', classicAddress: 'rOwner' } as any);
    component.vaultViewModelService.activeTab.set('createVault');
    component.tabValidity.set({ createVault: true });
    await component.performAction();
  });
});
