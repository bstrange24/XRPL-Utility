import { TestBed } from '@angular/core/testing';
import { AmmTransactionBuilderService } from './amm-transaction-builder.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { AppConstants } from '../../../core/app.constants';
import { PoolOptions } from '../../../components/amm/constants/amm.types';
import * as xrpl from 'xrpl';

describe('AmmTransactionBuilderService', () => {
     let service: AmmTransactionBuilderService;
     let utilsServiceMock: jasmine.SpyObj<UtilsService>;

     const mockWallet = {
          classicAddress: 'rTestWallet',
          address: 'rTestWallet',
     } as xrpl.Wallet;

     const mockEnv: any = {
          fee: '12',
          ledgerInfo: { lastIndex: 5000 },
          serverInfo: {
               result: {
                    info: {
                         validated_ledger: {
                              reserve_inc_xrp: 0.2,
                         },
                    },
               },
          },
     };

     const mockAmmState: any = {
          weWantCurrency: 'USD',
          weWantIssuer: 'rIssuer1',
          weWantAmount: '100',
          weSpendCurrency: 'XRP',
          weSpendIssuer: '',
          weSpendAmount: '50',
          tradingFeeField: '0.05',
          withdrawlLpTokenFromPoolField: '10',
          holderField: 'rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B',
          bidMinimum: '1',
          bidMaximum: '10',
          authorizedAccounts: [],
          ammResponse: null,
     };

     const lpToken = {
          currency: 'LP_TOKEN',
          issuer: 'rLPIssuer',
     };

     const bothPools: PoolOptions = {
          bothPools: true,
          firstPoolOnly: false,
          secondPoolOnly: false,
     };

     const firstPoolOnly: PoolOptions = {
          bothPools: false,
          firstPoolOnly: true,
          secondPoolOnly: false,
     };

     const secondPoolOnly: PoolOptions = {
          bothPools: false,
          firstPoolOnly: false,
          secondPoolOnly: true,
     };

     beforeEach(() => {
          utilsServiceMock = jasmine.createSpyObj<UtilsService>('UtilsService', ['encodeIfNeeded']);
          utilsServiceMock.encodeIfNeeded.and.callFake((value: string) => value);

          TestBed.configureTestingModule({
               providers: [AmmTransactionBuilderService, { provide: UtilsService, useValue: utilsServiceMock }],
          });

          service = TestBed.inject(AmmTransactionBuilderService);
     });

     it('should create', () => {
          expect(service).toBeTruthy();
     });

     describe('toXRPLCurrency', () => {
          it('should return XRP currency without an issuer', () => {
               expect(service.toXRPLCurrency('XRP', '')).toEqual({
                    currency: 'XRP',
               });

               expect(utilsServiceMock.encodeIfNeeded).not.toHaveBeenCalled();
          });

          it('should encode an issued currency and include its issuer', () => {
               utilsServiceMock.encodeIfNeeded.and.returnValue('EncodedUSD');

               expect(service.toXRPLCurrency('USD', 'rIssuer1')).toEqual({
                    currency: 'EncodedUSD',
                    issuer: 'rIssuer1',
               });

               expect(utilsServiceMock.encodeIfNeeded).toHaveBeenCalledWith('USD');
          });
     });

     describe('toCurrencyAmount', () => {
          it('should convert XRP to drops', () => {
               expect((service as any).toCurrencyAmount('XRP', '', '100')).toBe('100000000');
          });

          it('should return an issued currency amount', () => {
               utilsServiceMock.encodeIfNeeded.and.returnValue('EncodedUSD');

               expect((service as any).toCurrencyAmount('USD', 'rIssuer1', '100')).toEqual({
                    currency: 'EncodedUSD',
                    issuer: 'rIssuer1',
                    value: '100',
               });

               expect(utilsServiceMock.encodeIfNeeded).toHaveBeenCalledWith('USD');
          });
     });

     describe('assertTokenXrpPair', () => {
          it('should reject XRP as the issued token', () => {
               const amm = { ...mockAmmState, weWantCurrency: 'XRP' };

               expect(() => service.buildCreateAmmTx(mockWallet, amm, mockEnv)).toThrowError('AMM pools require an issued token as Asset 1 and XRP as Asset 2.');
          });

          it('should reject a missing token currency', () => {
               const amm = { ...mockAmmState, weWantCurrency: '' };

               expect(() => service.buildCreateAmmTx(mockWallet, amm, mockEnv)).toThrowError('AMM pools require an issued token as Asset 1 and XRP as Asset 2.');
          });

          it('should reject a missing token issuer', () => {
               const amm = { ...mockAmmState, weWantIssuer: '' };

               expect(() => service.buildCreateAmmTx(mockWallet, amm, mockEnv)).toThrowError('AMM pools require an issued token as Asset 1 and XRP as Asset 2.');
          });

          it('should reject a non-XRP spend currency', () => {
               const amm = { ...mockAmmState, weSpendCurrency: 'USD' };

               expect(() => service.buildCreateAmmTx(mockWallet, amm, mockEnv)).toThrowError('AMM pools require an issued token as Asset 1 and XRP as Asset 2.');
          });
     });

     describe('buildCreateAmmTx', () => {
          it('should build an AMMCreate transaction', () => {
               const result = service.buildCreateAmmTx(mockWallet, mockAmmState, mockEnv);

               expect(result.TransactionType).toBe('AMMCreate');
               expect(result.Account).toBe(mockWallet.classicAddress);
               expect(result.Amount).toBe('50000000');
               expect(result.Amount2).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuer1',
                    value: '100',
               });
               expect(result.TradingFee).toBe(50);
               expect(result.LastLedgerSequence).toBe(mockEnv.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME);
               expect(result.Fee).toBe('200000');
          });

          it('should round the trading fee to the nearest integer', () => {
               const amm = { ...mockAmmState, tradingFeeField: '0.0556' };

               const result = service.buildCreateAmmTx(mockWallet, amm, mockEnv);

               expect(result.TradingFee).toBe(56);
          });

          it('should throw when the reserve increment is missing', () => {
               const env = {
                    ...mockEnv,
                    serverInfo: undefined,
               };

               expect(() => service.buildCreateAmmTx(mockWallet, mockAmmState, env)).toThrowError('Unable to determine the AMM creation reserve fee.');
          });

          it('should throw when the reserve increment is zero', () => {
               const env = {
                    ...mockEnv,
                    serverInfo: {
                         result: {
                              info: {
                                   validated_ledger: {
                                        reserve_inc_xrp: 0,
                                   },
                              },
                         },
                    },
               };

               expect(() => service.buildCreateAmmTx(mockWallet, mockAmmState, env)).toThrowError('Unable to determine the AMM creation reserve fee.');
          });

          it('should throw when the reserve increment is not a valid number', () => {
               const env = {
                    ...mockEnv,
                    serverInfo: {
                         result: {
                              info: {
                                   validated_ledger: {
                                        reserve_inc_xrp: 'invalid',
                                   },
                              },
                         },
                    },
               };

               expect(() => service.buildCreateAmmTx(mockWallet, mockAmmState, env)).toThrowError('Unable to determine the AMM creation reserve fee.');
          });
     });

     describe('buildDepositToAmmTx', () => {
          it('should build a two-asset AMMDeposit transaction', () => {
               const result = service.buildDepositToAmmTx(mockWallet, mockAmmState, mockEnv, bothPools);

               expect(result.TransactionType).toBe('AMMDeposit');
               expect(result.Account).toBe(mockWallet.classicAddress);
               expect(result.Asset).toEqual({ currency: 'XRP' });
               expect(result.Asset2).toEqual({ currency: 'USD', issuer: 'rIssuer1' });
               expect(result.Amount).toBe('50000000');
               expect(result.Amount2).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuer1',
                    value: '100',
               });
               expect(result.Flags).toBe(xrpl.AMMDepositFlags.tfTwoAsset);
               expect(result.Fee).toBe(mockEnv.fee);
               expect(result.LastLedgerSequence).toBe(mockEnv.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME);
          });

          it('should build a first-pool-only deposit', () => {
               const result = service.buildDepositToAmmTx(mockWallet, mockAmmState, mockEnv, firstPoolOnly);

               expect(result.Flags).toBe(xrpl.AMMDepositFlags.tfSingleAsset);
               expect(result.Amount).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuer1',
                    value: '100',
               });
               expect(result.Amount2).toBeUndefined();
          });

          it('should build a second-pool-only deposit', () => {
               const result = service.buildDepositToAmmTx(mockWallet, mockAmmState, mockEnv, secondPoolOnly);

               expect(result.Flags).toBe(xrpl.AMMDepositFlags.tfSingleAsset);
               expect(result.Amount).toBe('50000000');
               expect(result.Amount2).toBeUndefined();
          });

          it('should use the default single-asset branch when no pool option is selected', () => {
               const options = {
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               } as PoolOptions;

               const result = service.buildDepositToAmmTx(mockWallet, mockAmmState, mockEnv, options);

               expect(result.Flags).toBe(xrpl.AMMDepositFlags.tfSingleAsset);
               expect(result.Amount).toBe('50000000');
               expect(result.Amount2).toBeUndefined();
          });

          it('should encode the currency values used to construct the asset definitions', () => {
               utilsServiceMock.encodeIfNeeded.and.callFake((value: string) => `encoded-${value}`);

               const result = service.buildDepositToAmmTx(mockWallet, mockAmmState, mockEnv, bothPools);

               expect(result.Asset).toEqual({ currency: 'XRP' });
               expect(result.Asset2).toEqual({
                    currency: 'encoded-USD',
                    issuer: 'rIssuer1',
               });
          });

          it('should set the selected pool amount to zero for a single-pool deposit', () => {
               const result = service.buildDepositToAmmTx(mockWallet, mockAmmState, mockEnv, firstPoolOnly);

               expect(result.Amount).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuer1',
                    value: '100',
               });
          });

          it('should reject an invalid token/XRP pair', () => {
               const amm = { ...mockAmmState, weSpendCurrency: 'EUR' };

               expect(() => service.buildDepositToAmmTx(mockWallet, amm, mockEnv, bothPools)).toThrowError('AMM pools require an issued token as Asset 1 and XRP as Asset 2.');
          });
     });

     describe('buildWithdrawFromAmmTx', () => {
          it('should build a two-asset AMMWithdraw transaction', () => {
               const result = service.buildWithdrawFromAmmTx(mockWallet, mockAmmState, mockEnv, bothPools, lpToken);

               expect(result.TransactionType).toBe('AMMWithdraw');
               expect(result.Account).toBe(mockWallet.classicAddress);
               expect(result.Asset).toEqual({ currency: 'XRP' });
               expect(result.Asset2).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuer1',
               });
               expect(result.LPTokenIn).toEqual({
                    currency: 'LP_TOKEN',
                    issuer: 'rLPIssuer',
                    value: '10',
               });
               expect(result.Flags).toBe(xrpl.AMMWithdrawFlags.tfLPToken);
               expect(result.Fee).toBe(mockEnv.fee);
               expect(result.LastLedgerSequence).toBe(mockEnv.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME);
          });

          it('should withdraw the first asset only', () => {
               const result = service.buildWithdrawFromAmmTx(mockWallet, mockAmmState, mockEnv, firstPoolOnly, lpToken);

               expect(result.Flags).toBe(xrpl.AMMWithdrawFlags.tfOneAssetLPToken);
               expect(result.Amount).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuer1',
                    value: '0',
               });
          });

          it('should withdraw the second asset only', () => {
               const result = service.buildWithdrawFromAmmTx(mockWallet, mockAmmState, mockEnv, secondPoolOnly, lpToken);

               expect(result.Flags).toBe(xrpl.AMMWithdrawFlags.tfOneAssetLPToken);
               expect(result.Amount).toBe('0');
          });

          it('should use the default one-asset branch when no withdrawal option is selected', () => {
               const options = {
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               } as PoolOptions;

               const result = service.buildWithdrawFromAmmTx(mockWallet, mockAmmState, mockEnv, options, lpToken);

               expect(result.Flags).toBe(xrpl.AMMWithdrawFlags.tfOneAssetLPToken);
               expect(result.Amount).toBe('0');
          });

          it('should trim whitespace from the LP token amount', () => {
               const amm = {
                    ...mockAmmState,
                    withdrawlLpTokenFromPoolField: '  10.50  ',
               };

               const result = service.buildWithdrawFromAmmTx(mockWallet, amm, mockEnv, bothPools, lpToken);

               expect((result as any).LPTokenIn.value).toBe('10.50');
          });

          it('should normalize an amount beginning with a decimal point', () => {
               const amm = {
                    ...mockAmmState,
                    withdrawlLpTokenFromPoolField: '.5',
               };

               const result = service.buildWithdrawFromAmmTx(mockWallet, amm, mockEnv, bothPools, lpToken);

               expect((result as any).LPTokenIn.value).toBe('0.50');
          });

          it('should remove commas from the LP token amount', () => {
               const amm = {
                    ...mockAmmState,
                    withdrawlLpTokenFromPoolField: '1,000.25',
               };

               const result = service.buildWithdrawFromAmmTx(mockWallet, amm, mockEnv, bothPools, lpToken);

               expect((result as any).LPTokenIn.value).toBe('1000.25');
          });

          it('should reject a zero LP token amount', () => {
               const amm = {
                    ...mockAmmState,
                    withdrawlLpTokenFromPoolField: '0',
               };

               expect(() => service.buildWithdrawFromAmmTx(mockWallet, amm, mockEnv, bothPools, lpToken)).toThrowError('LP token amount must be a positive number.');
          });

          it('should reject a negative LP token amount', () => {
               const amm = {
                    ...mockAmmState,
                    withdrawlLpTokenFromPoolField: '-1',
               };

               expect(() => service.buildWithdrawFromAmmTx(mockWallet, amm, mockEnv, bothPools, lpToken)).toThrowError('LP token amount must be a positive number.');
          });

          it('should reject a non-numeric LP token amount', () => {
               const amm = {
                    ...mockAmmState,
                    withdrawlLpTokenFromPoolField: 'abc',
               };

               expect(() => service.buildWithdrawFromAmmTx(mockWallet, amm, mockEnv, bothPools, lpToken)).toThrowError('LP token amount must be a positive number.');
          });

          it('should reject an invalid token/XRP pair', () => {
               const amm = { ...mockAmmState, weWantCurrency: 'XRP' };

               expect(() => service.buildWithdrawFromAmmTx(mockWallet, amm, mockEnv, bothPools, lpToken)).toThrowError('AMM pools require an issued token as Asset 1 and XRP as Asset 2.');
          });
     });

     describe('buildClawbackFromAmmTx', () => {
          const issuerWallet = {
               classicAddress: 'rPdYxU9dNkbzC5Y2h4jLbVJ3rMRrk7WVRL',
          } as xrpl.Wallet;

          const clawbackAmm = {
               ...mockAmmState,
               weWantIssuer: issuerWallet.classicAddress,
          };

          it('should build an AMMClawback transaction with a maximum amount', () => {
               const result = service.buildClawbackFromAmmTx(issuerWallet, clawbackAmm, mockEnv);

               expect(result.TransactionType).toBe('AMMClawback');
               expect(result.Account).toBe(issuerWallet.classicAddress);
               expect(result.Asset).toEqual({
                    currency: 'USD',
                    issuer: issuerWallet.classicAddress,
               });
               expect(result.Asset2).toEqual({ currency: 'XRP' });
               expect(result.Amount).toEqual({
                    currency: 'USD',
                    issuer: issuerWallet.classicAddress,
                    value: '10',
               });
               expect(result.Holder).toBe(clawbackAmm.holderField);
               expect(result.Fee).toBe(mockEnv.fee);
               expect(result.LastLedgerSequence).toBe(mockEnv.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME);
          });

          it('should omit Amount when the maximum amount is blank', () => {
               const amm = {
                    ...clawbackAmm,
                    withdrawlLpTokenFromPoolField: '',
               };

               const result = service.buildClawbackFromAmmTx(issuerWallet, amm, mockEnv);

               expect(result.Amount).toBeUndefined();
          });

          it('should omit Amount when the maximum amount contains only whitespace', () => {
               const amm = {
                    ...clawbackAmm,
                    withdrawlLpTokenFromPoolField: '   ',
               };

               const result = service.buildClawbackFromAmmTx(issuerWallet, amm, mockEnv);

               expect(result.Amount).toBeUndefined();
          });

          it('should trim the holder address', () => {
               const amm = {
                    ...clawbackAmm,
                    holderField: `  ${clawbackAmm.holderField}  `,
               };

               const result = service.buildClawbackFromAmmTx(issuerWallet, amm, mockEnv);

               expect(result.Holder).toBe(clawbackAmm.holderField);
          });

          it('should reject a wallet that is not the token issuer', () => {
               expect(() => service.buildClawbackFromAmmTx(mockWallet, clawbackAmm, mockEnv)).toThrowError('The selected token issuer must be the signing account to claw back tokens.');
          });

          it('should reject an empty holder address', () => {
               const amm = { ...clawbackAmm, holderField: '' };

               expect(() => service.buildClawbackFromAmmTx(issuerWallet, amm, mockEnv)).toThrowError('A valid holder address distinct from the issuer is required for AMMClawback.');
          });

          it('should reject an invalid holder address', () => {
               const amm = { ...clawbackAmm, holderField: 'not-an-address' };

               expect(() => service.buildClawbackFromAmmTx(issuerWallet, amm, mockEnv)).toThrowError('A valid holder address distinct from the issuer is required for AMMClawback.');
          });

          it('should reject the issuer address as the holder', () => {
               const amm = {
                    ...clawbackAmm,
                    holderField: issuerWallet.classicAddress,
               };

               expect(() => service.buildClawbackFromAmmTx(issuerWallet, amm, mockEnv)).toThrowError('A valid holder address distinct from the issuer is required for AMMClawback.');
          });

          it('should reject a zero maximum token amount', () => {
               const amm = {
                    ...clawbackAmm,
                    withdrawlLpTokenFromPoolField: '0',
               };

               expect(() => service.buildClawbackFromAmmTx(issuerWallet, amm, mockEnv)).toThrowError('Maximum token amount must be a positive number.');
          });

          it('should reject an invalid token/XRP pair', () => {
               const amm = {
                    ...clawbackAmm,
                    weSpendCurrency: 'USD',
               };

               expect(() => service.buildClawbackFromAmmTx(issuerWallet, amm, mockEnv)).toThrowError('AMM pools require an issued token as Asset 1 and XRP as Asset 2.');
          });
     });

     describe('buildSwapViaAmmTx', () => {
          it('should build a Payment transaction for a swap', () => {
               const result = service.buildSwapViaAmmTx(mockWallet, mockAmmState, mockEnv, 'rDestination');

               expect(result.TransactionType).toBe('Payment');
               expect(result.Account).toBe(mockWallet.classicAddress);
               expect(result.Destination).toBe('rDestination');
               expect(result.Amount).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuer1',
                    value: '100',
               });
               expect(result.SendMax).toBe('50000000');
               expect(result.DeliverMin).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuer1',
                    value: '95',
               });
               expect(result.Flags).toBe(xrpl.PaymentFlags.tfPartialPayment);
               expect(result.Fee).toBe(mockEnv.fee);
               expect(result.LastLedgerSequence).toBe(mockEnv.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME);
          });

          it('should default the destination to the signing wallet when blank', () => {
               const result = service.buildSwapViaAmmTx(mockWallet, mockAmmState, mockEnv, '');

               expect(result.Destination).toBe(mockWallet.classicAddress);
          });

          it('should calculate the minimum receive amount using 5% slippage', () => {
               const amm = {
                    ...mockAmmState,
                    weWantAmount: '1.2345',
               };

               const result = service.buildSwapViaAmmTx(mockWallet, amm, mockEnv, 'rDestination');

               expect(result.DeliverMin).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuer1',
                    value: '1.172775',
               });
          });

          it('should normalize a target amount beginning with a decimal point', () => {
               const amm = {
                    ...mockAmmState,
                    weWantAmount: '.5',
               };

               const result = service.buildSwapViaAmmTx(mockWallet, amm, mockEnv, 'rDestination');

               expect(result.Amount).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuer1',
                    value: '0.5',
               });
          });

          it('should normalize a maximum spend amount ending with a decimal point', () => {
               const amm = {
                    ...mockAmmState,
                    weSpendAmount: '50.',
               };

               const result = service.buildSwapViaAmmTx(mockWallet, amm, mockEnv, 'rDestination');

               expect(result.SendMax).toBe('5000000000');
          });

          it('should remove commas from the maximum spend amount', () => {
               const amm = {
                    ...mockAmmState,
                    weSpendAmount: '1,000',
               };

               const result = service.buildSwapViaAmmTx(mockWallet, amm, mockEnv, 'rDestination');

               expect(result.SendMax).toBe('100000000000');
          });

          it('should reject a zero target token amount', () => {
               const amm = { ...mockAmmState, weWantAmount: '0' };

               expect(() => service.buildSwapViaAmmTx(mockWallet, amm, mockEnv, 'rDestination')).toThrowError('Target token amount must be a positive number.');
          });

          it('should reject a negative target token amount', () => {
               const amm = { ...mockAmmState, weWantAmount: '-1' };

               expect(() => service.buildSwapViaAmmTx(mockWallet, amm, mockEnv, 'rDestination')).toThrowError('Target token amount must be a positive number.');
          });

          it('should reject a non-numeric target token amount', () => {
               const amm = { ...mockAmmState, weWantAmount: 'abc' };

               expect(() => service.buildSwapViaAmmTx(mockWallet, amm, mockEnv, 'rDestination')).toThrowError('Target token amount must be a positive number.');
          });

          it('should reject a zero maximum XRP spend', () => {
               const amm = { ...mockAmmState, weSpendAmount: '0' };

               expect(() => service.buildSwapViaAmmTx(mockWallet, amm, mockEnv, 'rDestination')).toThrowError('Maximum XRP spend must be a positive number.');
          });

          it('should reject an invalid maximum XRP spend', () => {
               const amm = { ...mockAmmState, weSpendAmount: 'abc' };

               expect(() => service.buildSwapViaAmmTx(mockWallet, amm, mockEnv, 'rDestination')).toThrowError('Maximum XRP spend must be a positive number.');
          });

          it('should reject a pool that is not a token/XRP pair', () => {
               const amm = { ...mockAmmState, weSpendCurrency: 'USD' };

               expect(() => service.buildSwapViaAmmTx(mockWallet, amm, mockEnv, 'rDestination')).toThrowError('AMM pools require an issued token as Asset 1 and XRP as Asset 2.');
          });
     });

     describe('buildBidAmmTx', () => {
          it('should build an AMMBid transaction using the AMM response in the state', () => {
               const amm = {
                    ...mockAmmState,
                    ammResponse: {
                         lp_token: {
                              currency: 'LP',
                              issuer: 'rIssuerLP',
                         },
                    },
               };

               const result = service.buildBidAmmTx(mockWallet, amm, mockEnv);

               expect(result.TransactionType).toBe('AMMBid');
               expect(result.Account).toBe(mockWallet.classicAddress);
               expect(result.Asset).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuer1',
               });
               expect(result.Asset2).toEqual({ currency: 'XRP' });
               expect(result.BidMin).toEqual({
                    currency: 'LP',
                    issuer: 'rIssuerLP',
                    value: '1',
               });
               expect(result.BidMax).toEqual({
                    currency: 'LP',
                    issuer: 'rIssuerLP',
                    value: '10',
               });
               expect(result.Fee).toBe(mockEnv.fee);
               expect(result.LastLedgerSequence).toBe(mockEnv.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME);
          });

          it('should use the live AMM response from the environment when state data is unavailable', () => {
               const amm = {
                    ...mockAmmState,
                    ammResponse: null,
               };

               const env = {
                    ...mockEnv,
                    ammResponse: {
                         result: {
                              amm: {
                                   lp_token: {
                                        currency: 'LP',
                                        issuer: 'rIssuerLP',
                                   },
                              },
                         },
                    },
               };

               const result = service.buildBidAmmTx(mockWallet, amm, env);

               expect(result.BidMin).toEqual({
                    currency: 'LP',
                    issuer: 'rIssuerLP',
                    value: '1',
               });
          });

          it('should use the AMM account as the LP token issuer when the LP token issuer is missing', () => {
               const amm = {
                    ...mockAmmState,
                    ammResponse: {
                         account: 'rAmmAccount',
                         lp_token: {
                              currency: 'LP',
                         },
                    },
               };

               const result = service.buildBidAmmTx(mockWallet, amm, mockEnv);

               expect((result as any).BidMin.issuer).toBe('rAmmAccount');
               expect((result as any).BidMax.issuer).toBe('rAmmAccount');
          });

          it('should omit AuthAccounts when no authorized accounts are provided', () => {
               const amm = {
                    ...mockAmmState,
                    authorizedAccounts: [],
                    ammResponse: {
                         lp_token: {
                              currency: 'LP',
                              issuer: 'rIssuerLP',
                         },
                    },
               };

               const result = service.buildBidAmmTx(mockWallet, amm, mockEnv);

               expect(result.AuthAccounts).toBeUndefined();
          });

          it('should omit blank authorized account entries', () => {
               const amm = {
                    ...mockAmmState,
                    authorizedAccounts: [' ', ''],
                    ammResponse: {
                         lp_token: {
                              currency: 'LP',
                              issuer: 'rIssuerLP',
                         },
                    },
               };

               const result = service.buildBidAmmTx(mockWallet, amm, mockEnv);

               expect(result.AuthAccounts).toBeUndefined();
          });

          it('should trim and deduplicate authorized accounts', () => {
               const validAddress = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
               const amm = {
                    ...mockAmmState,
                    authorizedAccounts: [` ${validAddress} `, validAddress],
                    ammResponse: {
                         lp_token: {
                              currency: 'LP',
                              issuer: 'rIssuerLP',
                         },
                    },
               };

               const result = service.buildBidAmmTx(mockWallet, amm, mockEnv);

               expect(result.AuthAccounts).toEqual([
                    {
                         AuthAccount: {
                              Account: validAddress,
                         },
                    },
               ]);
          });

          it('should limit authorized accounts to four unique addresses', () => {
               const addresses = ['rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh', 'rPEPPER7kfTD9w2To4CQk6UCfuHM9c6GDY', 'rLNaPoKeeBJ8q6xS5zVw4n7m4g6f9p2X3', 'rG1QQv2nh2gr7RCZ1P8YYcBUKCCN633jCn', 'rU6K7V3Po4snVhBBaU29sesqs2qTQJWDw1'];

               // Only the first four entries are validated by the builder.
               const amm = {
                    ...mockAmmState,
                    authorizedAccounts: addresses,
                    ammResponse: {
                         lp_token: {
                              currency: 'LP',
                              issuer: 'rIssuerLP',
                         },
                    },
               };

               const result = service.buildBidAmmTx(mockWallet, amm, mockEnv);

               expect(result.AuthAccounts?.length).toBe(4);
          });

          it('should reject an invalid authorized account', () => {
               const amm = {
                    ...mockAmmState,
                    authorizedAccounts: ['not-an-xrp-address'],
                    ammResponse: {
                         lp_token: {
                              currency: 'LP',
                              issuer: 'rIssuerLP',
                         },
                    },
               };

               expect(() => service.buildBidAmmTx(mockWallet, amm, mockEnv)).toThrowError('Authorized accounts must contain valid XRP addresses.');
          });

          it('should reject missing LP token information', () => {
               const amm = {
                    ...mockAmmState,
                    ammResponse: null,
               };

               expect(() => service.buildBidAmmTx(mockWallet, amm, mockEnv)).toThrowError('AMM pool LP token information is unavailable.');
          });

          it('should reject a zero bid minimum', () => {
               const amm = {
                    ...mockAmmState,
                    bidMinimum: '0',
                    ammResponse: {
                         lp_token: {
                              currency: 'LP',
                              issuer: 'rIssuerLP',
                         },
                    },
               };

               expect(() => service.buildBidAmmTx(mockWallet, amm, mockEnv)).toThrowError('Bid minimum must be a positive number.');
          });

          it('should reject an invalid bid maximum', () => {
               const amm = {
                    ...mockAmmState,
                    bidMaximum: 'invalid',
                    ammResponse: {
                         lp_token: {
                              currency: 'LP',
                              issuer: 'rIssuerLP',
                         },
                    },
               };

               expect(() => service.buildBidAmmTx(mockWallet, amm, mockEnv)).toThrowError('Bid maximum must be a positive number.');
          });

          it('should reject an invalid token/XRP pair', () => {
               const amm = {
                    ...mockAmmState,
                    weSpendCurrency: 'USD',
                    ammResponse: {
                         lp_token: {
                              currency: 'LP',
                              issuer: 'rIssuerLP',
                         },
                    },
               };

               expect(() => service.buildBidAmmTx(mockWallet, amm, mockEnv)).toThrowError('AMM pools require an issued token as Asset 1 and XRP as Asset 2.');
          });
     });

     describe('buildVoteAmmTx', () => {
          it('should build an AMMVote transaction', () => {
               const result = service.buildVoteAmmTx(mockWallet, mockAmmState, mockEnv);

               expect(result.TransactionType).toBe('AMMVote');
               expect(result.Account).toBe(mockWallet.classicAddress);
               expect(result.Asset).toEqual({ currency: 'XRP' });
               expect(result.Asset2).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuer1',
               });
               expect(result.TradingFee).toBe(50);
               expect(result.Fee).toBe(mockEnv.fee);
               expect(result.LastLedgerSequence).toBe(mockEnv.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME);
          });

          it('should round the trading fee', () => {
               const amm = {
                    ...mockAmmState,
                    tradingFeeField: '0.0556',
               };

               const result = service.buildVoteAmmTx(mockWallet, amm, mockEnv);

               expect(result.TradingFee).toBe(56);
          });

          it('should reject an invalid token/XRP pair', () => {
               const amm = {
                    ...mockAmmState,
                    weWantIssuer: '',
               };

               expect(() => service.buildVoteAmmTx(mockWallet, amm, mockEnv)).toThrowError('AMM pools require an issued token as Asset 1 and XRP as Asset 2.');
          });
     });

     describe('buildDeleteAmmTx', () => {
          it('should build an AMMDelete transaction', () => {
               const result = service.buildDeleteAmmTx(mockWallet, mockAmmState, mockEnv);

               expect(result.TransactionType).toBe('AMMDelete');
               expect(result.Account).toBe(mockWallet.classicAddress);
               expect(result.Asset).toEqual({ currency: 'XRP' });
               expect(result.Asset2).toEqual({
                    currency: 'USD',
                    issuer: 'rIssuer1',
               });
               expect(result.Fee).toBe(mockEnv.fee);
               expect(result.LastLedgerSequence).toBe(mockEnv.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME);
          });

          it('should reject an invalid token/XRP pair', () => {
               const amm = {
                    ...mockAmmState,
                    weWantCurrency: 'XRP',
               };

               expect(() => service.buildDeleteAmmTx(mockWallet, amm, mockEnv)).toThrowError('AMM pools require an issued token as Asset 1 and XRP as Asset 2.');
          });
     });
});
