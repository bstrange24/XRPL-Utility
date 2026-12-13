import { TestBed } from '@angular/core/testing';

import { LoanBrokerTransactionOrchestratorService } from './loan-broker-transaction-orchestrator.service';

describe('LoanBrokerTransactionOrchestratorService', () => {
  let service: LoanBrokerTransactionOrchestratorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(LoanBrokerTransactionOrchestratorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('includes the selected loan ID in loan-management simulation feedback', () => {
    const successSpy = spyOn(service.toastService, 'success');

    service.handleSimulationSuccess('impairLoan', {}, undefined, { selectedLoanId: 'loan-123' });

    expect(successSpy.calls.mostRecent().args[0]).toContain('loan-123');
  });

  it('uses simulate mode when txOptions enable simulation', async () => {
    spyOn(service.sufficentAccountBalanceService, 'checkXrpBalance').and.resolveTo({ success: true, error: '' });
    const executeTxSpy = spyOn(service.xrplTransactionOrchestratorService, 'executeTx').and.resolveTo({
      success: true,
      mode: 'simulate',
      hash: 'SIMHASH',
      tx: { TransactionType: 'LoanBrokerDelete', Account: 'rOwner', LoanBrokerID: 'broker-1' } as any,
      response: {},
    });
    spyOn(service.loanBrokerTransactionBuilderService, 'buildLoanBrokerDeleteTx').and.returnValue({ TransactionType: 'LoanBrokerDelete', Account: 'rOwner', LoanBrokerID: 'broker-1' } as any);

    await service.executeLoanBrokerTx('deleteBroker', {
      broker: { selectedBrokerId: 'broker-1' },
      account: {},
      txOptions: { isSimulateEnabled: true },
      wallet: { address: 'rOwner', classicAddress: 'rOwner' },
      preFetchedEnv: {
        client: {} as any,
        wallet: { address: 'rOwner', classicAddress: 'rOwner' },
        accountInfo: {},
        fee: '10',
        ledgerInfo: { lastIndex: 100 },
        serverInfo: {},
      },
      extra: {},
    });

    expect(executeTxSpy.calls.mostRecent().args[0].mode).toBe('simulate');
  });
});
