import { TestBed } from '@angular/core/testing';
import { SendXrpTransactionBuilderService } from './send-xrp-transaction-builder.service';
import { AppConstants } from '../../../core/app.constants';
import { UtilsService } from '../../utils/util-service/utils.service';

describe('SendXrpTransactionBuilderService', () => {
  let service: SendXrpTransactionBuilderService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: UtilsService, useValue: {} }],
    });
    service = TestBed.inject(SendXrpTransactionBuilderService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('builds an XRP Payment transaction', () => {
    const wallet: any = { classicAddress: 'rSource' };
    const env: any = { fee: '12', ledgerInfo: { lastIndex: 100 } };
    const tx = service.buildSendXrpTransaction(wallet, env, { destination: 'rDestination', amount: '1.25' });

    expect(tx).toEqual(jasmine.objectContaining({
      TransactionType: 'Payment',
      Account: 'rSource',
      Destination: 'rDestination',
      Amount: '1250000',
      Fee: '12',
      LastLedgerSequence: 100 + AppConstants.LAST_LEDGER_ADD_TIME,
    }));
  });
});
