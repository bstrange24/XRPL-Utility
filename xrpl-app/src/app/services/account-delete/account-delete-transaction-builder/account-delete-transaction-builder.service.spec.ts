import { TestBed } from '@angular/core/testing';
import * as xrpl from 'xrpl';

import { AccountDeleteTransactionBuilderService } from './account-delete-transaction-builder.service';
import { PrepareTxEnvironmentResult } from '../../transaction-environment/tx-environment.service';
import { AppConstants } from '../../../core/app.constants';
import { UtilsService } from '../../utils/util-service/utils.service';

describe('AccountDeleteTransactionBuilderService', () => {
     let service: AccountDeleteTransactionBuilderService;
     let utilsServiceMock: jasmine.SpyObj<UtilsService>;

     let wallet: xrpl.Wallet;
     let env: PrepareTxEnvironmentResult;
     let accountDelete: any;
     let accountInfo: any;

     beforeEach(() => {
          utilsServiceMock = {} as jasmine.SpyObj<UtilsService>;

          TestBed.configureTestingModule({
               providers: [
                    AccountDeleteTransactionBuilderService,
                    {
                         provide: UtilsService,
                         useValue: utilsServiceMock,
                    },
               ],
          });

          service = TestBed.inject(AccountDeleteTransactionBuilderService);

          wallet = {
               classicAddress: 'rTEST123',
          } as xrpl.Wallet;

          env = {
               fee: '10',
               ledgerInfo: {
                    lastIndex: 100,
               },
          } as PrepareTxEnvironmentResult;

          accountDelete = {
               destination: 'rDEST123',
          };

          accountInfo = {
               result: {
                    account_data: {
                         Sequence: 42,
                    },
               },
          };
     });

     describe('initialization', () => {
          it('should create the service', () => {
               expect(service).toBeTruthy();
          });

          it('should inject UtilsService', () => {
               expect(service.utilsService).toBe(utilsServiceMock);
          });
     });

     describe('buildAccountDeleteTx', () => {
          it('should build an AccountDelete transaction with the correct fields', () => {
               const tx = service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(tx).toEqual({
                    TransactionType: 'AccountDelete',
                    Account: 'rTEST123',
                    Destination: 'rDEST123',
                    Sequence: 42,
                    LastLedgerSequence: 100 + AppConstants.LAST_LEDGER_ADD_TIME,
               });
          });

          it('should set TransactionType to AccountDelete', () => {
               const tx = service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(tx.TransactionType).toBe('AccountDelete');
          });

          it('should use the wallet classicAddress as the Account', () => {
               wallet = {
                    classicAddress: 'rDifferentWallet',
               } as xrpl.Wallet;

               const tx = service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(tx.Account).toBe('rDifferentWallet');
          });

          it('should use the supplied destination address', () => {
               accountDelete.destination = 'rAnotherDestination';

               const tx = service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(tx.Destination).toBe('rAnotherDestination');
          });

          it('should use the account Sequence from accountInfo', () => {
               accountInfo.result.account_data.Sequence = 987;

               const tx = service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(tx.Sequence).toBe(987);
          });

          it('should calculate LastLedgerSequence using the latest ledger index and configured offset', () => {
               env.ledgerInfo.lastIndex = 250;

               const tx = service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(tx.LastLedgerSequence).toBe(250 + AppConstants.LAST_LEDGER_ADD_TIME);
          });

          it('should calculate LastLedgerSequence when the ledger index is zero', () => {
               env.ledgerInfo.lastIndex = 0;

               const tx = service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(tx.LastLedgerSequence).toBe(AppConstants.LAST_LEDGER_ADD_TIME);
          });

          it('should calculate LastLedgerSequence with a large ledger index', () => {
               env.ledgerInfo.lastIndex = 999999;

               const tx = service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(tx.LastLedgerSequence).toBe(999999 + AppConstants.LAST_LEDGER_ADD_TIME);
          });

          it('should preserve a zero account Sequence', () => {
               accountInfo.result.account_data.Sequence = 0;

               const tx = service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(tx.Sequence).toBe(0);
          });

          it('should not include fields that are not part of the transaction builder', () => {
               const tx = service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(Object.keys(tx).sort()).toEqual(['Account', 'Destination', 'LastLedgerSequence', 'Sequence', 'TransactionType']);
          });

          it('should not include the environment fee in the transaction', () => {
               env = {
                    ...env,
                    fee: '999',
               } as PrepareTxEnvironmentResult;

               const tx = service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect((tx as any).Fee).toBeUndefined();
          });

          it('should return a new transaction object on each invocation', () => {
               const firstTx = service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               const secondTx = service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(firstTx).not.toBe(secondTx);
               expect(firstTx).toEqual(secondTx);
          });
     });

     describe('input immutability', () => {
          it('should not mutate the wallet', () => {
               const original = { ...wallet };

               service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(wallet).toEqual(original as any);
          });

          it('should not mutate the environment', () => {
               const original = structuredClone(env);

               service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(env).toEqual(original);
          });

          it('should not mutate accountDelete', () => {
               const original = structuredClone(accountDelete);

               service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(accountDelete).toEqual(original);
          });

          it('should not mutate accountInfo', () => {
               const original = structuredClone(accountInfo);

               service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(accountInfo).toEqual(original);
          });
     });

     describe('dependencies', () => {
          it('should not call UtilsService when building the transaction', () => {
               service.buildAccountDeleteTx(wallet, env, accountDelete, accountInfo);

               expect(Object.values(utilsServiceMock).some(value => typeof value === 'function' && (value as jasmine.Spy).calls?.count() > 0)).toBeFalse();
          });
     });
});
