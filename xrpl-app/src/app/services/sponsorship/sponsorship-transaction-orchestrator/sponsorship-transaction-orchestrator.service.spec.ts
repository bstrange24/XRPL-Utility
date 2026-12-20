import { TestBed } from '@angular/core/testing';
import * as xrpl from 'xrpl';
import { AccountConfiguratorStoreService } from '../../account-configurator/account-configurator-store/account-configurator-store.service';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { XrplTransactionOrchestratorService } from '../../xrpl-transaction-orchestrator/xrpl-transaction-orchestrator.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { XrplTxOptionsStore } from '../../../components/shared/stores/xrpl-tx-options.store';
import { SponsorshipTransactionBuilderService } from '../sponsorship-transaction-builder/sponsorship-transaction-builder.service';
import { SponsorshipTransactionOrchestratorService } from './sponsorship-transaction-orchestrator.service';

describe('SponsorshipTransactionOrchestratorService', () => {
     let service: SponsorshipTransactionOrchestratorService;
     let walletManager: any;
     let txEnvironment: any;
     let txUi: any;
     let utils: any;
     let accountStore: any;
     let txOptions: any;
     let xrplTxService: any;
     let xrplOrchestrator: any;
     let builder: any;
     const validAddress = 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL';
     const wallet = { seed: 'sEdV1...', classicAddress: validAddress, address: validAddress };

     beforeEach(() => {
          walletManager = {
               getSelectedWallet: jasmine.createSpy().and.returnValue(wallet),
               wallets: jasmine.createSpy().and.returnValue([wallet]),
          };
          txEnvironment = { prepareTxEnvironmentWithWallet: jasmine.createSpy().and.resolveTo({ fee: '12', client: {}, wallet, accountInfo: { result: { account_data: {} } } }) };
          txUi = { resetCurrentStepToIdle: jasmine.createSpy(), setTxResultSignal: jasmine.createSpy() };
          utils = { getRegularKeyWallet: jasmine.createSpy().and.resolveTo({ useRegularKeyWalletSignTx: false, regularKeyWalletSignTx: null }) };
          accountStore = { getAll: jasmine.createSpy().and.returnValue({}) };
          txOptions = { getAll: jasmine.createSpy().and.returnValue({ isSimulateEnabled: true, useMultiSign: false }) };
          xrplTxService = {
               signTransaction: jasmine.createSpy().and.resolveTo({ tx_blob: 'primary', tx: {} }),
               waitForFinalOutcome: jasmine.createSpy().and.resolveTo({ status: 'success' }),
               processTxFinalResult: jasmine.createSpy(),
          };
          xrplOrchestrator = { executeTx: jasmine.createSpy().and.resolveTo({ success: true, mode: 'simulate', hash: 'hash' }) };
          builder = { parseSponsorSignInput: jasmine.createSpy().and.returnValue({ TransactionType: 'Payment', Account: 'rWallet' }) };

          TestBed.configureTestingModule({
               providers: [
                    SponsorshipTransactionOrchestratorService,
                    { provide: WalletManagerService, useValue: walletManager },
                    { provide: TxEnvironmentService, useValue: txEnvironment },
                    { provide: TransactionUiService, useValue: txUi },
                    { provide: UtilsService, useValue: utils },
                    { provide: AccountConfiguratorStoreService, useValue: accountStore },
                    { provide: XrplTxOptionsStore, useValue: txOptions },
                    { provide: XrplTransactionService, useValue: xrplTxService },
                    { provide: XrplTransactionOrchestratorService, useValue: xrplOrchestrator },
                    { provide: SponsorshipTransactionBuilderService, useValue: builder },
               ],
          });
          service = TestBed.inject(SponsorshipTransactionOrchestratorService);
     });

     it('returns an error when no wallet is selected', async () => {
          walletManager.getSelectedWallet.and.returnValue(null);
          expect(await service.executeTransaction({ TransactionType: 'SponsorshipSet', Account: 'rWallet' } as any)).toEqual({
               success: false,
               error: 'Select a wallet before submitting.',
          });
     });

     it('returns an error when the transaction fee is unavailable', async () => {
          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo({ fee: null, client: { autofill: jasmine.createSpy() }, wallet });
          const result = await service.executeTransaction({ TransactionType: 'SponsorshipSet', Account: 'rWallet' } as any);
          expect(result.success).toBeFalse();
          expect(result.error).toContain('Unable to retrieve');
          expect(txUi.resetCurrentStepToIdle).toHaveBeenCalled();
     });

     it('executes a simulated sponsorship set transaction', async () => {
          const client = { autofill: jasmine.createSpy().and.resolveTo({ TransactionType: 'SponsorshipSet', Account: 'rWallet', LastLedgerSequence: 100 }) };
          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo({ fee: '12', client, wallet, accountInfo: { result: { account_data: {} } } });
          const result = await service.executeTransaction({ TransactionType: 'SponsorshipSet', Account: 'rWallet', Sponsee: 'rSponsee' } as any);
          expect(result).toEqual({ success: true, hash: 'hash', simulated: true });
          expect(txUi.resetCurrentStepToIdle).toHaveBeenCalled();
     });

     it('returns execute orchestration failures', async () => {
          xrplOrchestrator.executeTx.and.resolveTo({ success: false, error: 'Rejected' });
          const client = { autofill: jasmine.createSpy().and.resolveTo({ TransactionType: 'SponsorshipSet', Account: 'rWallet' }) };
          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo({ fee: '12', client, wallet });
          expect(await service.executeTransaction({ TransactionType: 'SponsorshipSet', Account: 'rWallet' } as any))
               .toEqual({ success: false, error: 'Rejected' });
     });

     it('submits and waits for final outcome', async () => {
          xrplOrchestrator.executeTx.and.resolveTo({ success: true, mode: 'submit', hash: 'hash' });
          const client = { autofill: jasmine.createSpy().and.resolveTo({ TransactionType: 'SponsorshipSet', Account: 'rWallet', Sponsee: 'rSponsee', LastLedgerSequence: 100 }) };
          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo({ fee: '12', client, wallet });
          const result = await service.executeTransaction({ TransactionType: 'SponsorshipSet', Account: 'rWallet', Sponsee: 'rSponsee' } as any);
          expect(result.success).toBeTrue();
          expect(result.hash).toBe('hash');
          expect(xrplTxService.waitForFinalOutcome).toHaveBeenCalled();
          expect(xrplTxService.processTxFinalResult).toHaveBeenCalled();
     });

     it('rejects submitted transactions without a hash or LastLedgerSequence', async () => {
          xrplOrchestrator.executeTx.and.resolveTo({ success: true, mode: 'submit' });
          const client = { autofill: jasmine.createSpy().and.resolveTo({ TransactionType: 'SponsorshipSet', Account: 'rWallet' }) };
          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo({ fee: '12', client, wallet });
          expect((await service.executeTransaction({ TransactionType: 'SponsorshipSet', Account: 'rWallet' } as any)).error).toContain('without a transaction hash');

          xrplOrchestrator.executeTx.and.resolveTo({ success: true, mode: 'submit', hash: 'hash' });
          expect((await service.executeTransaction({ TransactionType: 'SponsorshipSet', Account: 'rWallet' } as any)).error).toContain('LastLedgerSequence');
     });

     it('validates object-level reserve sponsorship and permitted accounts', async () => {
          const tx: any = { TransactionType: 'SponsorshipTransfer', Account: 'rWallet', Flags: xrpl.SponsorshipTransferFlags.tfSponsorshipEnd, ObjectID: 'A'.repeat(64) };
          const client = {
               autofill: jasmine.createSpy().and.resolveTo(tx),
               request: jasmine.createSpy().and.resolveTo({ result: { node: { Sponsor: 'rSponsor', Owner: 'rWallet' } } }),
          };
          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo({ fee: '12', client, wallet });
          xrplOrchestrator.executeTx.and.resolveTo({ success: true, mode: 'simulate', hash: 'hash' });
          expect((await service.executeTransaction(tx)).success).toBeTrue();

          client.request.and.resolveTo({ result: { node: null } });
          expect((await service.executeTransaction(tx)).error).toBe('No reserve sponsorship exists for this object ID.');

          client.request.and.resolveTo({ result: { node: { Sponsor: 'rSponsor', Owner: 'rOwner' } } });
          expect((await service.executeTransaction(tx)).error).toContain('neither the sponsor nor the owner');

          client.request.and.rejectWith(new Error('network'));
          expect((await service.executeTransaction(tx)).error).toBe('Unable to verify reserve sponsorship for this object ID.');
     });

     it('validates account-level reserve sponsorship', async () => {
          const tx: any = { TransactionType: 'SponsorshipTransfer', Account: 'rWallet', Flags: xrpl.SponsorshipTransferFlags.tfSponsorshipEnd };
          const client = {
               autofill: jasmine.createSpy().and.resolveTo(tx),
               request: jasmine.createSpy().and.resolveTo({ result: { account_data: { Sponsor: 'rWallet' } } }),
          };
          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo({ fee: '12', client, wallet, accountInfo: { result: { account_data: { Sponsor: 'rSponsor' } } } });
          xrplOrchestrator.executeTx.and.resolveTo({ success: true, mode: 'simulate', hash: 'hash' });
          expect((await service.executeTransaction(tx)).success).toBeTrue();

          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo({ fee: '12', client, wallet, accountInfo: { result: { account_data: {} } } });
          expect((await service.executeTransaction(tx)).error).toBe('No reserve sponsorship exists for the selected account.');
     });

     it('validates sponsor-to-sponsee account sponsorship', async () => {
          const tx: any = { TransactionType: 'SponsorshipTransfer', Account: 'rWallet', Flags: xrpl.SponsorshipTransferFlags.tfSponsorshipEnd, Sponsee: 'rSponsee' };
          const client = {
               autofill: jasmine.createSpy().and.resolveTo(tx),
               request: jasmine.createSpy().and.resolveTo({ result: { account_data: { Sponsor: 'rWallet' } } }),
          };
          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo({ fee: '12', client, wallet, accountInfo: { result: { account_data: { SponsoringAccountCount: 1 } } } });
          xrplOrchestrator.executeTx.and.resolveTo({ success: true, mode: 'simulate', hash: 'hash' });
          expect((await service.executeTransaction(tx)).success).toBeTrue();

          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo({ fee: '12', client, wallet, accountInfo: { result: { account_data: { SponsoringAccountCount: 0 } } } });
          expect((await service.executeTransaction(tx)).error).toBe('No reserve sponsorship exists from the selected sponsor to this sponsee.');
     });

     it('validates the submitting signature, sponsor, SponsorFlags, Fee, and duplicate sponsor signature', () => {
          builder.parseSponsorSignInput.and.returnValue({
               TransactionType: 'Payment',
               Account: validAddress,
               Sponsor: validAddress,
               SponsorFlags: 1,
               Fee: '12',
               TxnSignature: 'SIGNED',
          });
          expect(() => service.validateSponsorTransactionInput('json', wallet as any)).not.toThrow();

          builder.parseSponsorSignInput.and.returnValue({
               TransactionType: 'Payment',
               Account: validAddress,
               Sponsor: validAddress,
               SponsorFlags: 1,
               Fee: '12',
          });
          expect(() => service.validateSponsorTransactionInput('json', wallet as any)).toThrowError(/already be signed/i);

          builder.parseSponsorSignInput.and.returnValue({
               TransactionType: 'Payment',
               Account: validAddress,
               Sponsor: validAddress,
               SponsorFlags: 1,
               Fee: '13',
               TxnSignature: 'SIGNED',
          });
          expect(() => service.validateSponsorTransactionInput('json', wallet as any, '12')).toThrowError(/Fee changed/i);

          builder.parseSponsorSignInput.and.returnValue({
               TransactionType: 'Payment',
               Account: validAddress,
               Sponsor: validAddress,
               SponsorFlags: 1,
               Fee: '12',
               TxnSignature: 'SIGNED',
               Signers: [{ Signer: { Account: validAddress, TxnSignature: 'SPONSOR' } }],
          });
          expect(() => service.validateSponsorTransactionInput('json', wallet as any)).toThrowError(/already been signed/i);
     });

     it('returns a submitting-signed partial blob for an external sponsor', async () => {
          txOptions.getAll.and.returnValue({ isSimulateEnabled: false, useMultiSign: false });
          xrplTxService.signTransaction.and.resolveTo({ tx_blob: 'PARTIAL', hash: 'partial-hash' });
          const tx: any = {
               TransactionType: 'SponsorshipTransfer',
               Account: 'rWallet',
               Flags: xrpl.SponsorshipTransferFlags.tfSponsorshipCreate,
               ObjectID: 'A'.repeat(64),
               Sponsor: 'rExternal',
               SponsorFlags: xrpl.SponsorFlags.spfSponsorReserve,
          };
          const client = { autofill: jasmine.createSpy().and.resolveTo(tx) };
          txEnvironment.prepareTxEnvironmentWithWallet.and.resolveTo({ fee: '12', client, wallet });
          xrplOrchestrator.executeTx.and.resolveTo({ success: true, mode: 'submit', hash: 'hash' });

          const result = await service.executeTransaction(tx, 'rExternal');
          expect(result.success).toBeTrue();
          expect(result.needsSponsorSignature).toBeTrue();
          expect(result.partialSignedTxBlob).toBe('PARTIAL');
          expect(result.partialSignedTxHash).toBe('partial-hash');
          expect(xrplOrchestrator.executeTx).not.toHaveBeenCalled();
     });

     it('signs transactions as sponsor', () => {
          expect(() => service.signAsSponsor('tx', wallet as any)).toThrow();
          expect(builder.parseSponsorSignInput).toHaveBeenCalledWith('tx');
     });
});
