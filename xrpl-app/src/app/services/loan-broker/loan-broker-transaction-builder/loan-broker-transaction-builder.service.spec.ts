import { TestBed } from '@angular/core/testing';
import * as xrpl from 'xrpl';

import { LoanBrokerTransactionBuilderService } from './loan-broker-transaction-builder.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { XrplCacheService } from '../../xrpl-cache/xrpl-cache.service';
import { LoanBrokerStoreService } from '../loan-broker-store/loan-broker-store.service';
import { MptUtilService } from '../../mpt/mpt-util/mpt-util.service';
import { AppConstants } from '../../../core/app.constants';

describe('LoanBrokerTransactionBuilderService', () => {
     let service: LoanBrokerTransactionBuilderService;

     let getVaultInfoSpy: jasmine.Spy;
     let getMptAssetScaleSpy: jasmine.Spy;
     let convertToBaseUnitsSpy: jasmine.Spy;

     const wallet = {
          address: 'rTestWalletAddress',
     } as xrpl.Wallet;

     const client = {} as xrpl.Client;

     const env = {
          fee: '12',
          ledgerInfo: {
               lastIndex: 100,
          },
     } as any;

     const lastLedgerSequence = env.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME;

     const vaultResult = (asset: any) => ({
          result: {
               vault: {
                    LedgerEntryType: 'Vault',
                    Asset: asset,
               },
          },
     });

     const broker = {
          id: 'broker-1',
          index: 'broker-1',
          VaultID: 'vault-1',
     } as any;

     const brokerState = (overrides: any = {}) => ({
          selectedBrokerId: 'broker-1',
          existingBrokers: [broker],
          debtMaximum: '10',
          vaultId: 'vault-1',
          ...overrides,
     });

     beforeEach(() => {
          getVaultInfoSpy = jasmine.createSpy('getVaultInfo').and.returnValue(Promise.resolve(vaultResult({ currency: 'XRP' })));

          getMptAssetScaleSpy = jasmine.createSpy('getMptAssetScale').and.returnValue(Promise.resolve(2));

          convertToBaseUnitsSpy = jasmine.createSpy('convertToBaseUnits').and.returnValue('1000');

          TestBed.configureTestingModule({
               providers: [
                    LoanBrokerTransactionBuilderService,
                    { provide: UtilsService, useValue: {} },
                    { provide: XrplTransactionService, useValue: {} },
                    {
                         provide: XrplCacheService,
                         useValue: {
                              getVaultInfo: getVaultInfoSpy,
                         },
                    },
                    { provide: LoanBrokerStoreService, useValue: {} },
                    {
                         provide: MptUtilService,
                         useValue: {
                              getMptAssetScale: getMptAssetScaleSpy,
                              convertToBaseUnits: convertToBaseUnitsSpy,
                         },
                    },
               ],
          });

          service = TestBed.inject(LoanBrokerTransactionBuilderService);
     });

     afterEach(() => {
          TestBed.resetTestingModule();
     });

     // ---------------------------------------------------------------------
     // Service creation
     // ---------------------------------------------------------------------

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     // ---------------------------------------------------------------------
     // buildLoanBrokerSetTx
     // ---------------------------------------------------------------------

     describe('buildLoanBrokerSetTx', () => {
          it('should build a basic LoanBrokerSet transaction', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {});

               expect(tx).toEqual({
                    TransactionType: 'LoanBrokerSet',
                    Account: wallet.address,
                    VaultID: '',
                    Fee: env.fee,
                    LastLedgerSequence: lastLedgerSequence,
               });

               expect(getVaultInfoSpy).not.toHaveBeenCalled();
          });

          it('should use the supplied vault ID', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, { vaultId: 'vault-123' });

               expect(tx.VaultID).toBe('vault-123');
          });

          it('should use an empty vault ID when vaultId is null', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, { vaultId: null });

               expect(tx.VaultID).toBe('');
          });

          it('should include the selected broker ID when modifying', async () => {
               const tx = await service.buildLoanBrokerSetTx(
                    client,
                    wallet,
                    env,
                    {
                         selectedBrokerId: 'selected-broker',
                    },
                    true
               );

               expect(tx.LoanBrokerID).toBe('selected-broker');
          });

          it('should not include a selected broker ID when modifying without one', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {}, true);

               expect(tx.LoanBrokerID).toBeUndefined();
          });

          it('should include a supplied loanBrokerId when creating', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    loanBrokerId: 'new-broker-id',
               });

               expect(tx.LoanBrokerID).toBe('new-broker-id');
          });

          it('should not use loanBrokerId when modifying', async () => {
               const tx = await service.buildLoanBrokerSetTx(
                    client,
                    wallet,
                    env,
                    {
                         loanBrokerId: 'creation-id',
                    },
                    true
               );

               expect(tx.LoanBrokerID).toBeUndefined();
          });

          it('should prefer selectedBrokerId over loanBrokerId when modifying', async () => {
               const tx = await service.buildLoanBrokerSetTx(
                    client,
                    wallet,
                    env,
                    {
                         selectedBrokerId: 'selected-id',
                         loanBrokerId: 'creation-id',
                    },
                    true
               );

               expect(tx.LoanBrokerID).toBe('selected-id');
          });

          it('should convert Data to hexadecimal when supplied', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    data: 'Hello XRPL',
               });

               expect(tx.Data).toBe(xrpl.convertStringToHex('Hello XRPL'));
          });

          it('should omit Data when it is an empty string', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    data: '',
               });

               expect(tx.Data).toBeUndefined();
          });

          it('should include ManagementFeeRate when it is zero', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    managementFeeRate: 0,
               });

               expect(tx.ManagementFeeRate).toBe(0);
          });

          it('should include ManagementFeeRate when supplied', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    managementFeeRate: 500,
               });

               expect(tx.ManagementFeeRate).toBe(500);
          });

          it('should omit ManagementFeeRate when null', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    managementFeeRate: null,
               });

               expect(tx.ManagementFeeRate).toBeUndefined();
          });

          it('should omit ManagementFeeRate when undefined', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {});

               expect(tx.ManagementFeeRate).toBeUndefined();
          });

          it('should include CoverRateMinimum when zero', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    coverRateMinimum: 0,
               });

               expect(tx.CoverRateMinimum).toBe(0);
          });

          it('should include CoverRateLiquidation when zero', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    coverRateLiquidation: 0,
               });

               expect(tx.CoverRateLiquidation).toBe(0);
          });

          it('should include both cover rates when supplied', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    coverRateMinimum: 110,
                    coverRateLiquidation: 125,
               });

               expect(tx.CoverRateMinimum).toBe(110);
               expect(tx.CoverRateLiquidation).toBe(125);
          });

          it('should omit cover rates when null or undefined', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    coverRateMinimum: null,
                    coverRateLiquidation: undefined,
               });

               expect(tx.CoverRateMinimum).toBeUndefined();
               expect(tx.CoverRateLiquidation).toBeUndefined();
          });

          it('should convert an XRP debt maximum from XRP to drops', async () => {
               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult({ currency: 'XRP' })));

               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    vaultId: 'vault-1',
                    debtMaximum: '10',
               });

               expect(tx.DebtMaximum).toBe(xrpl.xrpToDrops('10'));
               expect(getVaultInfoSpy).toHaveBeenCalledWith(client, 'vault-1');
          });

          it('should convert an MPT debt maximum to base units', async () => {
               const asset = {
                    mpt_issuance_id: 'A'.repeat(48),
               };

               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult(asset)));

               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    vaultId: 'vault-1',
                    debtMaximum: '12.5',
               });

               expect(getMptAssetScaleSpy).toHaveBeenCalledWith(client, asset.mpt_issuance_id);

               expect(convertToBaseUnitsSpy).toHaveBeenCalledWith('12.5', 2);
               expect(tx.DebtMaximum).toBe('1000');
          });

          it('should use scale zero when the MPT asset scale lookup fails', async () => {
               const asset = {
                    mpt_issuance_id: 'A'.repeat(48),
               };

               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult(asset)));

               getMptAssetScaleSpy.and.returnValue(Promise.reject(new Error('Scale lookup failed')));

               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    vaultId: 'vault-1',
                    debtMaximum: '12.5',
               });

               expect(convertToBaseUnitsSpy).toHaveBeenCalledWith('12.5', 0);
               expect(tx.DebtMaximum).toBe('1000');
          });

          it('should retain the original debt maximum for an IOU asset', async () => {
               getVaultInfoSpy.and.returnValue(
                    Promise.resolve(
                         vaultResult({
                              currency: 'USD',
                              issuer: 'rIssuerAddress',
                         })
                    )
               );

               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    vaultId: 'vault-1',
                    debtMaximum: '25.50',
               });

               expect(tx.DebtMaximum).toBe('25.50');
          });

          it('should use the original debt maximum when vaultId is missing', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    debtMaximum: '100',
               });

               expect(tx.DebtMaximum).toBe('100');
               expect(getVaultInfoSpy).not.toHaveBeenCalled();
          });

          it('should omit DebtMaximum when it is zero', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    vaultId: 'vault-1',
                    debtMaximum: 0,
               });

               expect(tx.DebtMaximum).toBeUndefined();
               expect(getVaultInfoSpy).not.toHaveBeenCalled();
          });

          it('should omit DebtMaximum when it is an empty string', async () => {
               const tx = await service.buildLoanBrokerSetTx(client, wallet, env, {
                    vaultId: 'vault-1',
                    debtMaximum: '',
               });

               expect(tx.DebtMaximum).toBeUndefined();
          });

          it('should propagate vault lookup errors', async () => {
               getVaultInfoSpy.and.returnValue(Promise.reject(new Error('Vault lookup failed')));

               await expectAsync(
                    service.buildLoanBrokerSetTx(client, wallet, env, {
                         vaultId: 'vault-1',
                         debtMaximum: '10',
                    })
               ).toBeRejectedWithError('Vault lookup failed');
          });

          it('should propagate invalid vault response errors', async () => {
               getVaultInfoSpy.and.returnValue(
                    Promise.resolve({
                         result: {
                              vault: {
                                   LedgerEntryType: 'AccountRoot',
                                   Asset: { currency: 'XRP' },
                              },
                         },
                    })
               );

               await expectAsync(
                    service.buildLoanBrokerSetTx(client, wallet, env, {
                         vaultId: 'vault-1',
                         debtMaximum: '10',
                    })
               ).toBeRejectedWithError('Unable to determine the asset for Loan Broker vault vault-1');
          });
     });

     // ---------------------------------------------------------------------
     // buildLoanBrokerDeleteTx
     // ---------------------------------------------------------------------

     describe('buildLoanBrokerDeleteTx', () => {
          it('should build a LoanBrokerDelete transaction', () => {
               const tx = service.buildLoanBrokerDeleteTx(wallet, env, {
                    selectedBrokerId: 'broker-123',
               });

               expect(tx).toEqual({
                    TransactionType: 'LoanBrokerDelete',
                    Account: wallet.address,
                    LoanBrokerID: 'broker-123',
                    Fee: env.fee,
                    LastLedgerSequence: lastLedgerSequence,
               });
          });

          it('should use an empty LoanBrokerID when no broker is selected', () => {
               const tx = service.buildLoanBrokerDeleteTx(wallet, env, {});

               expect(tx.LoanBrokerID).toBe('');
          });

          it('should use an empty LoanBrokerID when selectedBrokerId is null', () => {
               const tx = service.buildLoanBrokerDeleteTx(wallet, env, {
                    selectedBrokerId: null,
               });

               expect(tx.LoanBrokerID).toBe('');
          });
     });

     // ---------------------------------------------------------------------
     // buildLoanBrokerCoverDepositTx
     // ---------------------------------------------------------------------

     describe('buildLoanBrokerCoverDepositTx', () => {
          it('should throw when no broker is selected', async () => {
               await expectAsync(
                    service.buildLoanBrokerCoverDepositTx(wallet, client, env, {
                         debtMaximum: '10',
                    })
               ).toBeRejectedWithError('Selected Loan Broker not found');

               expect(getVaultInfoSpy).not.toHaveBeenCalled();
          });

          it('should find a broker using its id', async () => {
               const tx = await service.buildLoanBrokerCoverDepositTx(wallet, client, env, brokerState());

               expect(tx.LoanBrokerID).toBe('broker-1');
          });

          it('should find a broker using its index when id is absent', async () => {
               const tx = await service.buildLoanBrokerCoverDepositTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         existingBrokers: [
                              {
                                   index: 'broker-1',
                                   VaultID: 'vault-1',
                              },
                         ],
                    })
               );

               expect(tx.TransactionType).toBe('LoanBrokerCoverDeposit');
          });

          it('should use the manually fetched broker when no existing broker matches', async () => {
               const tx = await service.buildLoanBrokerCoverDepositTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         existingBrokers: [],
                         manuallyFetchedBroker: {
                              VaultID: 'vault-manual',
                         },
                    })
               );

               expect(getVaultInfoSpy).toHaveBeenCalledWith(client, 'vault-manual');
               expect(tx.TransactionType).toBe('LoanBrokerCoverDeposit');
          });

          it('should throw when selectedBrokerId is empty', async () => {
               await expectAsync(
                    service.buildLoanBrokerCoverDepositTx(
                         wallet,
                         client,
                         env,
                         brokerState({
                              selectedBrokerId: '',
                         })
                    )
               ).toBeRejectedWithError('Selected Loan Broker not found');
          });

          it('should throw when the amount is empty', async () => {
               await expectAsync(
                    service.buildLoanBrokerCoverDepositTx(
                         wallet,
                         client,
                         env,
                         brokerState({
                              debtMaximum: '',
                         })
                    )
               ).toBeRejectedWithError('Invalid amount');
          });

          it('should throw when the amount is zero', async () => {
               await expectAsync(
                    service.buildLoanBrokerCoverDepositTx(
                         wallet,
                         client,
                         env,
                         brokerState({
                              debtMaximum: '0',
                         })
                    )
               ).toBeRejectedWithError('Invalid amount');
          });

          it('should throw when the amount is negative', async () => {
               await expectAsync(
                    service.buildLoanBrokerCoverDepositTx(
                         wallet,
                         client,
                         env,
                         brokerState({
                              debtMaximum: '-5',
                         })
                    )
               ).toBeRejectedWithError('Invalid amount');
          });

          it('should build an XRP cover deposit using drops', async () => {
               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult({ currency: 'XRP' })));

               const tx = await service.buildLoanBrokerCoverDepositTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: '10.5',
                    })
               );

               expect(tx).toEqual({
                    TransactionType: 'LoanBrokerCoverDeposit',
                    Account: wallet.address,
                    LoanBrokerID: 'broker-1',
                    Amount: xrpl.xrpToDrops('10.5'),
                    Fee: env.fee,
                    LastLedgerSequence: lastLedgerSequence,
               });
          });

          it('should build an MPT cover deposit using base units', async () => {
               const asset = {
                    mpt_issuance_id: 'MPT-ISSUANCE-ID',
               };

               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult(asset)));

               const tx = await service.buildLoanBrokerCoverDepositTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: '12.5',
                    })
               );

               expect(convertToBaseUnitsSpy).toHaveBeenCalledWith('12.5', 2);
               expect(tx.Amount).toEqual({
                    mpt_issuance_id: asset.mpt_issuance_id,
                    value: '1000',
               });
          });

          it('should use scale zero when MPT scale lookup fails', async () => {
               const asset = {
                    mpt_issuance_id: 'MPT-ISSUANCE-ID',
               };

               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult(asset)));
               getMptAssetScaleSpy.and.returnValue(Promise.reject(new Error('Scale lookup failed')));

               const tx = await service.buildLoanBrokerCoverDepositTx(wallet, client, env, brokerState());

               expect(convertToBaseUnitsSpy).toHaveBeenCalledWith('10', 0);
               expect(tx.Amount).toEqual({
                    mpt_issuance_id: asset.mpt_issuance_id,
                    value: '1000',
               });
          });

          it('should build an IOU cover deposit', async () => {
               const asset = {
                    currency: 'USD',
                    issuer: 'rIssuerAddress',
               };

               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult(asset)));

               const tx = await service.buildLoanBrokerCoverDepositTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: '25.50',
                    })
               );

               expect(tx.Amount).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuerAddress',
                    value: '25.50',
               });
          });

          it('should default to XRP conversion for an unknown asset type', async () => {
               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult({})));

               const tx = await service.buildLoanBrokerCoverDepositTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: '10',
                    })
               );

               expect(tx.Amount).toBe(xrpl.xrpToDrops('10'));
          });

          it('should propagate vault lookup errors', async () => {
               getVaultInfoSpy.and.returnValue(Promise.reject(new Error('Vault unavailable')));

               await expectAsync(service.buildLoanBrokerCoverDepositTx(wallet, client, env, brokerState())).toBeRejectedWithError('Vault unavailable');
          });

          it('should reject a vault response without a valid Vault ledger entry', async () => {
               getVaultInfoSpy.and.returnValue(
                    Promise.resolve({
                         result: {
                              vault: {
                                   LedgerEntryType: 'AccountRoot',
                                   Asset: { currency: 'XRP' },
                              },
                         },
                    })
               );

               await expectAsync(service.buildLoanBrokerCoverDepositTx(wallet, client, env, brokerState())).toBeRejectedWithError('Unable to determine the asset for Loan Broker vault vault-1');
          });

          it('should reject a vault response without an Asset', async () => {
               getVaultInfoSpy.and.returnValue(
                    Promise.resolve({
                         result: {
                              vault: {
                                   LedgerEntryType: 'Vault',
                              },
                         },
                    })
               );

               await expectAsync(service.buildLoanBrokerCoverDepositTx(wallet, client, env, brokerState())).toBeRejectedWithError('Unable to determine the asset for Loan Broker vault vault-1');
          });
     });

     // ---------------------------------------------------------------------
     // buildLoanBrokerCoverWithdrawTx
     // ---------------------------------------------------------------------

     describe('buildLoanBrokerCoverWithdrawTx', () => {
          it('should throw when no broker is selected', async () => {
               await expectAsync(
                    service.buildLoanBrokerCoverWithdrawTx(wallet, client, env, {
                         debtMaximum: '10',
                    })
               ).toBeRejectedWithError('Selected Loan Broker not found');
          });

          it('should throw when the amount is empty', async () => {
               await expectAsync(
                    service.buildLoanBrokerCoverWithdrawTx(
                         wallet,
                         client,
                         env,
                         brokerState({
                              debtMaximum: '',
                         })
                    )
               ).toBeRejectedWithError('Invalid amount');
          });

          it('should throw when the amount is zero', async () => {
               await expectAsync(
                    service.buildLoanBrokerCoverWithdrawTx(
                         wallet,
                         client,
                         env,
                         brokerState({
                              debtMaximum: '0',
                         })
                    )
               ).toBeRejectedWithError('Invalid amount');
          });

          it('should throw when the amount is negative', async () => {
               await expectAsync(
                    service.buildLoanBrokerCoverWithdrawTx(
                         wallet,
                         client,
                         env,
                         brokerState({
                              debtMaximum: '-1',
                         })
                    )
               ).toBeRejectedWithError('Invalid amount');
          });

          it('should build an XRP cover withdrawal', async () => {
               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult({ currency: 'XRP' })));

               const tx = await service.buildLoanBrokerCoverWithdrawTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: '5',
                    })
               );

               expect(tx).toEqual({
                    TransactionType: 'LoanBrokerCoverWithdraw',
                    Account: wallet.address,
                    LoanBrokerID: 'broker-1',
                    Amount: xrpl.xrpToDrops('5'),
                    Fee: env.fee,
                    LastLedgerSequence: lastLedgerSequence,
               });
          });

          it('should include the optional destination address', async () => {
               const tx = await service.buildLoanBrokerCoverWithdrawTx(wallet, client, env, brokerState(), 'rDestinationAddress');

               expect(tx.Destination).toBe('rDestinationAddress');
          });

          it('should omit the destination when it is an empty string', async () => {
               const tx = await service.buildLoanBrokerCoverWithdrawTx(wallet, client, env, brokerState(), '');

               expect(tx.Destination).toBeUndefined();
          });

          it('should include a destination tag when it is zero', async () => {
               const tx = await service.buildLoanBrokerCoverWithdrawTx(wallet, client, env, brokerState(), undefined, 0);

               expect(tx.DestinationTag).toBe(0);
          });

          it('should include a destination tag when supplied', async () => {
               const tx = await service.buildLoanBrokerCoverWithdrawTx(wallet, client, env, brokerState(), 'rDestinationAddress', 12345);

               expect(tx.DestinationTag).toBe(12345);
          });

          it('should omit the destination tag when null', async () => {
               const tx = await service.buildLoanBrokerCoverWithdrawTx(wallet, client, env, brokerState(), undefined, null as any);

               expect(tx.DestinationTag).toBeUndefined();
          });

          it('should omit the destination tag when undefined', async () => {
               const tx = await service.buildLoanBrokerCoverWithdrawTx(wallet, client, env, brokerState());

               expect(tx.DestinationTag).toBeUndefined();
          });

          it('should build an MPT cover withdrawal', async () => {
               const asset = {
                    mpt_issuance_id: 'MPT-ISSUANCE-ID',
               };

               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult(asset)));

               const tx = await service.buildLoanBrokerCoverWithdrawTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: '15',
                    })
               );

               expect(tx.Amount).toEqual({
                    mpt_issuance_id: asset.mpt_issuance_id,
                    value: '1000',
               });
          });

          it('should build an IOU cover withdrawal', async () => {
               const asset = {
                    currency: 'USD',
                    issuer: 'rIssuerAddress',
               };

               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult(asset)));

               const tx = await service.buildLoanBrokerCoverWithdrawTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: '15.25',
                    })
               );

               expect(tx.Amount).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuerAddress',
                    value: '15.25',
               });
          });

          it('should default to XRP conversion for an unknown asset type', async () => {
               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult({})));

               const tx = await service.buildLoanBrokerCoverWithdrawTx(wallet, client, env, brokerState());

               expect(tx.Amount).toBe(xrpl.xrpToDrops('10'));
          });

          it('should use a manually fetched broker when no existing broker matches', async () => {
               const tx = await service.buildLoanBrokerCoverWithdrawTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         existingBrokers: [],
                         manuallyFetchedBroker: {
                              VaultID: 'manual-vault',
                         },
                    })
               );

               expect(getVaultInfoSpy).toHaveBeenCalledWith(client, 'manual-vault');
               expect(tx.TransactionType).toBe('LoanBrokerCoverWithdraw');
          });

          it('should propagate vault lookup errors', async () => {
               getVaultInfoSpy.and.returnValue(Promise.reject(new Error('Vault lookup failed')));

               await expectAsync(service.buildLoanBrokerCoverWithdrawTx(wallet, client, env, brokerState())).toBeRejectedWithError('Vault lookup failed');
          });
     });

     // ---------------------------------------------------------------------
     // buildLoanBrokerCoverClawbackTx
     // ---------------------------------------------------------------------

     describe('buildLoanBrokerCoverClawbackTx', () => {
          it('should throw when no broker is selected', async () => {
               await expectAsync(
                    service.buildLoanBrokerCoverClawbackTx(wallet, client, env, {
                         debtMaximum: '10',
                    })
               ).toBeRejectedWithError('Select a Loan Broker so the clawback asset can be determined');

               expect(getVaultInfoSpy).not.toHaveBeenCalled();
          });

          it('should reject XRP cover clawbacks', async () => {
               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult({ currency: 'XRP' })));

               await expectAsync(service.buildLoanBrokerCoverClawbackTx(wallet, client, env, brokerState())).toBeRejectedWithError('XRP cover cannot be clawed back');

               expect(getMptAssetScaleSpy).not.toHaveBeenCalled();
          });

          it('should build an MPT cover clawback with an amount', async () => {
               const asset = {
                    mpt_issuance_id: 'MPT-ISSUANCE-ID',
               };

               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult(asset)));

               const tx = await service.buildLoanBrokerCoverClawbackTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: '10',
                    })
               );

               expect(tx).toEqual({
                    TransactionType: 'LoanBrokerCoverClawback',
                    Account: wallet.address,
                    Fee: env.fee,
                    LastLedgerSequence: lastLedgerSequence,
                    LoanBrokerID: 'broker-1',
                    Amount: {
                         mpt_issuance_id: asset.mpt_issuance_id,
                         value: '1000',
                    },
               });
          });

          it('should build an IOU cover clawback with an amount', async () => {
               const asset = {
                    currency: 'USD',
                    issuer: 'rIssuerAddress',
               };

               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult(asset)));

               const tx = await service.buildLoanBrokerCoverClawbackTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: '25.50',
                    })
               );

               expect(tx.Amount).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuerAddress',
                    value: '25.50',
               });
          });

          it('should omit Amount when debtMaximum is an empty string', async () => {
               getVaultInfoSpy.and.returnValue(
                    Promise.resolve(
                         vaultResult({
                              currency: 'USD',
                              issuer: 'rIssuerAddress',
                         })
                    )
               );

               const tx = await service.buildLoanBrokerCoverClawbackTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: '',
                    })
               );

               expect(tx.Amount).toBeUndefined();
          });

          it('should omit Amount when debtMaximum is whitespace', async () => {
               getVaultInfoSpy.and.returnValue(
                    Promise.resolve(
                         vaultResult({
                              currency: 'USD',
                              issuer: 'rIssuerAddress',
                         })
                    )
               );

               const tx = await service.buildLoanBrokerCoverClawbackTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: '   ',
                    })
               );

               expect(tx.Amount).toBeUndefined();
          });

          it('should omit Amount when debtMaximum is zero', async () => {
               getVaultInfoSpy.and.returnValue(
                    Promise.resolve(
                         vaultResult({
                              currency: 'USD',
                              issuer: 'rIssuerAddress',
                         })
                    )
               );

               const tx = await service.buildLoanBrokerCoverClawbackTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: '0',
                    })
               );

               expect(tx.Amount).toBeUndefined();
          });

          it('should omit Amount when debtMaximum is negative', async () => {
               getVaultInfoSpy.and.returnValue(
                    Promise.resolve(
                         vaultResult({
                              currency: 'USD',
                              issuer: 'rIssuerAddress',
                         })
                    )
               );

               const tx = await service.buildLoanBrokerCoverClawbackTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: '-5',
                    })
               );

               expect(tx.Amount).toBeUndefined();
          });

          it('should omit Amount when debtMaximum is undefined', async () => {
               getVaultInfoSpy.and.returnValue(
                    Promise.resolve(
                         vaultResult({
                              currency: 'USD',
                              issuer: 'rIssuerAddress',
                         })
                    )
               );

               const tx = await service.buildLoanBrokerCoverClawbackTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: undefined,
                    })
               );

               expect(tx.Amount).toBeUndefined();
          });

          it('should omit Amount when debtMaximum is null', async () => {
               getVaultInfoSpy.and.returnValue(
                    Promise.resolve(
                         vaultResult({
                              currency: 'USD',
                              issuer: 'rIssuerAddress',
                         })
                    )
               );

               const tx = await service.buildLoanBrokerCoverClawbackTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         debtMaximum: null,
                    })
               );

               expect(tx.Amount).toBeUndefined();
          });

          it('should use a manually fetched broker when no existing broker matches', async () => {
               getVaultInfoSpy.and.returnValue(
                    Promise.resolve(
                         vaultResult({
                              currency: 'USD',
                              issuer: 'rIssuerAddress',
                         })
                    )
               );

               const tx = await service.buildLoanBrokerCoverClawbackTx(
                    wallet,
                    client,
                    env,
                    brokerState({
                         existingBrokers: [],
                         manuallyFetchedBroker: {
                              VaultID: 'manual-vault',
                         },
                    })
               );

               expect(getVaultInfoSpy).toHaveBeenCalledWith(client, 'manual-vault');
               expect(tx.TransactionType).toBe('LoanBrokerCoverClawback');
          });

          it('should propagate vault lookup errors', async () => {
               getVaultInfoSpy.and.returnValue(Promise.reject(new Error('Vault lookup failed')));

               await expectAsync(service.buildLoanBrokerCoverClawbackTx(wallet, client, env, brokerState())).toBeRejectedWithError('Vault lookup failed');
          });
     });

     // ---------------------------------------------------------------------
     // Asset lookup and amount conversion edge cases
     // ---------------------------------------------------------------------

     describe('asset lookup and conversion edge cases', () => {
          it('should reject a missing vault node', async () => {
               getVaultInfoSpy.and.returnValue(
                    Promise.resolve({
                         result: {
                              vault: null,
                         },
                    })
               );

               await expectAsync(service.buildLoanBrokerCoverDepositTx(wallet, client, env, brokerState())).toBeRejectedWithError('Unable to determine the asset for Loan Broker vault vault-1');
          });

          it('should reject a vault response with an undefined vault node', async () => {
               getVaultInfoSpy.and.returnValue(
                    Promise.resolve({
                         result: {},
                    })
               );

               await expectAsync(service.buildLoanBrokerCoverDepositTx(wallet, client, env, brokerState())).toBeRejectedWithError('Unable to determine the asset for Loan Broker vault vault-1');
          });

          it('should use zero scale when the MPT scale is not an integer', async () => {
               const asset = {
                    mpt_issuance_id: 'MPT-ISSUANCE-ID',
               };

               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult(asset)));
               getMptAssetScaleSpy.and.returnValue(Promise.resolve(2.5));

               const tx = await service.buildLoanBrokerCoverDepositTx(wallet, client, env, brokerState());

               // getMptAssetScale returns the value supplied by the mock.
               // buildAmount itself rejects non-integer scales and uses zero.
               expect(convertToBaseUnitsSpy).toHaveBeenCalledWith('10', 0);
               expect(tx.Amount).toEqual({
                    mpt_issuance_id: asset.mpt_issuance_id,
                    value: '1000',
               });
          });

          it('should use zero scale when the MPT scale is null', async () => {
               const asset = {
                    mpt_issuance_id: 'MPT-ISSUANCE-ID',
               };

               getVaultInfoSpy.and.returnValue(Promise.resolve(vaultResult(asset)));
               getMptAssetScaleSpy.and.returnValue(Promise.resolve(null));

               const tx = await service.buildLoanBrokerCoverDepositTx(wallet, client, env, brokerState());

               expect(convertToBaseUnitsSpy).toHaveBeenCalledWith('10', 0);
               expect(tx.Amount).toBeTruthy();
          });
     });
});
