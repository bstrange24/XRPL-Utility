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
});
