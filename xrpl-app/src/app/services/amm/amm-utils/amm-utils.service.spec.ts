import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AmmUtilsService } from './amm-utils.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { XrplService } from '../../xrpl-services/xrpl.service';
import { AmmStoreService } from '../amm-store/amm-store.service';
import { AmmTransactionViewModelService } from '../amm-transaction-view-model/amm-transaction-view-model.service';
import { LogServiceService } from '../../shared/log-service/log-service.service';

describe('AmmUtilsService', () => {
     let service: AmmUtilsService;
     let ammStoreServiceMock: any;
     let txUiServiceMock: any;
     let xrplServiceMock: any;
     let utilsServiceMock: any;
     let logServiceMock: any;
     let ammTransactionViewModelServiceMock: any;

     const mockAmmResponse = {
          result: {
               amm: {
                    account: 'rAMMAccount',
                    lp_token: {
                         currency: 'LP_TOKEN',
                         value: '1000',
                    },
                    trading_fee: 300,
                    amount: '1000000',
                    amount2: {
                         value: '500',
                         currency: 'USD',
                         issuer: 'rIssuer',
                    },
                    auction_slot: {
                         price: {
                              value: '1',
                         },
                         time_interval: 0,
                    },
               },
          },
     };

     const mockTotalResponse = {
          result: {
               amm: {
                    lp_token: {
                         value: '10000',
                    },
               },
          },
     };

     beforeEach(() => {
          ammStoreServiceMock = {
               setField: jasmine.createSpy('setField'),
               resetAmmFields: jasmine.createSpy('resetAmmFields'),
               ammAction: signal('deposit'),
          };

          txUiServiceMock = {};

          xrplServiceMock = {};

          utilsServiceMock = {
               formatTokenBalance: jasmine.createSpy('formatTokenBalance').and.callFake((value: string, decimals: number) => Number(value).toFixed(decimals)),
          };

          logServiceMock = {
               logObjects: jasmine.createSpy('logObjects'),
          };

          ammTransactionViewModelServiceMock = {
               activeTab: signal('createAMM'),
          };

          TestBed.configureTestingModule({
               providers: [
                    AmmUtilsService,
                    { provide: AmmStoreService, useValue: ammStoreServiceMock },
                    { provide: TransactionUiService, useValue: txUiServiceMock },
                    { provide: XrplService, useValue: xrplServiceMock },
                    { provide: UtilsService, useValue: utilsServiceMock },
                    { provide: LogServiceService, useValue: logServiceMock },
                    {
                         provide: AmmTransactionViewModelService,
                         useValue: ammTransactionViewModelServiceMock,
                    },
               ],
          });

          service = TestBed.inject(AmmUtilsService);
     });

     it('should create', () => {
          expect(service).toBeTruthy();
          expect(service.ammStoreService).toBe(ammStoreServiceMock);
          expect(service.txUiService).toBe(txUiServiceMock);
          expect(service.xrplService).toBe(xrplServiceMock);
          expect(service.utilsService).toBe(utilsServiceMock);
          expect(service.logService).toBe(logServiceMock);
          expect(service.ammTransactionViewModelService).toBe(ammTransactionViewModelServiceMock);
     });

     describe('depositOptions', () => {
          it('should initialize with both pools selected', () => {
               expect(service.depositOptions()).toEqual({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
          });
     });

     describe('withdrawOptions', () => {
          it('should initialize with both pools selected', () => {
               expect(service.withdrawOptions()).toEqual({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
          });
     });

     describe('actionButtonLabel', () => {
          it('should return Create AMM for createAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('createAMM');

               expect(service.actionButtonLabel()).toBe('Create AMM');
          });

          it('should return Deposit Tokens to AMM when depositing', () => {
               ammTransactionViewModelServiceMock.activeTab.set('depositToAMM');
               ammStoreServiceMock.ammAction.set('deposit');

               expect(service.actionButtonLabel()).toBe('Deposit Tokens to AMM');
          });

          it('should return Withdraw Token from AMM when the deposit tab action is not deposit', () => {
               ammTransactionViewModelServiceMock.activeTab.set('depositToAMM');
               ammStoreServiceMock.ammAction.set('withdraw');

               expect(service.actionButtonLabel()).toBe('Withdraw Token from AMM');
          });

          it('should return Withdraw Token from AMM for withdrawalFromAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('withdrawalFromAMM');

               expect(service.actionButtonLabel()).toBe('Withdraw Token from AMM');
          });

          it('should return Clawback Token from AMM for clawbackFromAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('clawbackFromAMM');

               expect(service.actionButtonLabel()).toBe('Clawback Token from AMM');
          });

          it('should return Swap Token via AMM for swapViaAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('swapViaAMM');

               expect(service.actionButtonLabel()).toBe('Swap Token via AMM');
          });

          it('should return Delete AMM for deleteAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('deleteAMM');

               expect(service.actionButtonLabel()).toBe('Delete AMM');
          });

          it('should return Place Bid on AMM for bidAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('bidAMM');

               expect(service.actionButtonLabel()).toBe('Place Bid on AMM');
          });

          it('should return Vote on AMM for voteAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('voteAMM');

               expect(service.actionButtonLabel()).toBe('Vote on AMM');
          });

          it('should return Submit for an unknown tab', () => {
               ammTransactionViewModelServiceMock.activeTab.set('unknown' as any);

               expect(service.actionButtonLabel()).toBe('Submit');
          });
     });

     describe('actionButtonClass', () => {
          it('should return btn-primary for createAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('createAMM');

               expect(service.actionButtonClass()).toBe('btn-primary');
          });

          it('should return btn-primary when depositing through depositToAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('depositToAMM');
               ammStoreServiceMock.ammAction.set('deposit');

               expect(service.actionButtonClass()).toBe('btn-primary');
          });

          it('should return btn-blue when withdrawing through depositToAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('depositToAMM');
               ammStoreServiceMock.ammAction.set('withdraw');

               expect(service.actionButtonClass()).toBe('btn-blue');
          });

          it('should return btn-blue for withdrawalFromAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('withdrawalFromAMM');

               expect(service.actionButtonClass()).toBe('btn-blue');
          });

          it('should return btn-primary for swapViaAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('swapViaAMM');

               expect(service.actionButtonClass()).toBe('btn-primary');
          });

          it('should return btn-blue for clawbackFromAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('clawbackFromAMM');

               expect(service.actionButtonClass()).toBe('btn-blue');
          });

          it('should return btn-red for deleteAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('deleteAMM');

               expect(service.actionButtonClass()).toBe('btn-red');
          });

          it('should return btn-primary for bidAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('bidAMM');

               expect(service.actionButtonClass()).toBe('btn-primary');
          });

          it('should return btn-primary for voteAMM', () => {
               ammTransactionViewModelServiceMock.activeTab.set('voteAMM');

               expect(service.actionButtonClass()).toBe('btn-primary');
          });

          it('should return btn-blue for an unknown tab', () => {
               ammTransactionViewModelServiceMock.activeTab.set('unknown' as any);

               expect(service.actionButtonClass()).toBe('btn-blue');
          });
     });

     describe('selectDepositOption', () => {
          it('should select bothPools exclusively', () => {
               service.selectDepositOption('bothPools');

               expect(service.depositOptions()).toEqual({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
          });

          it('should select firstPoolOnly exclusively', () => {
               service.selectDepositOption('firstPoolOnly');

               expect(service.depositOptions()).toEqual({
                    bothPools: false,
                    firstPoolOnly: true,
                    secondPoolOnly: false,
               });
          });

          it('should select secondPoolOnly exclusively', () => {
               service.selectDepositOption('secondPoolOnly');

               expect(service.depositOptions()).toEqual({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               });
          });

          it('should replace the previous selection when another option is selected', () => {
               service.selectDepositOption('firstPoolOnly');
               service.selectDepositOption('secondPoolOnly');

               expect(service.depositOptions()).toEqual({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               });
          });
     });

     describe('selectWithdrawOption', () => {
          it('should select bothPools exclusively', () => {
               service.selectWithdrawOption('bothPools');

               expect(service.withdrawOptions()).toEqual({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
          });

          it('should select firstPoolOnly exclusively', () => {
               service.selectWithdrawOption('firstPoolOnly');

               expect(service.withdrawOptions()).toEqual({
                    bothPools: false,
                    firstPoolOnly: true,
                    secondPoolOnly: false,
               });
          });

          it('should select secondPoolOnly exclusively', () => {
               service.selectWithdrawOption('secondPoolOnly');

               expect(service.withdrawOptions()).toEqual({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               });
          });

          it('should replace the previous selection when another option is selected', () => {
               service.selectWithdrawOption('firstPoolOnly');
               service.selectWithdrawOption('secondPoolOnly');

               expect(service.withdrawOptions()).toEqual({
                    bothPools: false,
                    firstPoolOnly: false,
                    secondPoolOnly: true,
               });
          });
     });

     describe('setMaximumLowestBid', () => {
          it('should calculate the maximum lowest bid', () => {
               expect(service.setMaximumLowestBid(10000, 300)).toBe(1.2);
          });

          it('should return zero when the LP token total is zero', () => {
               expect(service.setMaximumLowestBid(0, 300)).toBe(0);
          });

          it('should return zero when the fee is zero', () => {
               expect(service.setMaximumLowestBid(10000, 0)).toBe(0);
          });

          it('should accept numeric strings', () => {
               expect(service.setMaximumLowestBid('10000' as any, '300' as any)).toBe(1.2);
          });

          it('should calculate fractional values', () => {
               expect(service.setMaximumLowestBid(1000, 125)).toBe(0.05);
          });

          it('should return NaN when the LP token total is invalid', () => {
               expect(Number.isNaN(service.setMaximumLowestBid(NaN, 300))).toBeTrue();
          });

          it('should return NaN when the fee is invalid', () => {
               expect(Number.isNaN(service.setMaximumLowestBid(10000, NaN))).toBeTrue();
          });
     });

     describe('checkAmmParticipation', () => {
          describe('AMM pool detection', () => {
               it('should detect an existing AMM pool', async () => {
                    const result = await service.checkAmmParticipation(false, mockAmmResponse);

                    expect(result.isAmmPool).toBeTrue();
                    expect(result.ammInfo).toEqual(mockAmmResponse.result.amm);
               });

               it('should log the AMM pool information', async () => {
                    await service.checkAmmParticipation(false, mockAmmResponse);

                    expect(logServiceMock.logObjects).toHaveBeenCalledWith('checkAmmParticipation', mockAmmResponse.result.amm);
               });

               it('should detect a liquidity provider with a positive LP token balance', async () => {
                    const result = await service.checkAmmParticipation(false, mockAmmResponse);

                    expect(result.isLiquidityProvider).toBeTrue();
                    expect(result.lpTokens).toEqual([
                         {
                              issuer: 'rAMMAccount',
                              currency: 'LP_TOKEN',
                              balance: '1000',
                         },
                    ]);
               });

               it('should not detect a liquidity provider when the LP token balance is zero', async () => {
                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   lp_token: {
                                        currency: 'LP_TOKEN',
                                        value: '0',
                                   },
                              },
                         },
                    };

                    const result = await service.checkAmmParticipation(false, response);

                    expect(result.isAmmPool).toBeTrue();
                    expect(result.isLiquidityProvider).toBeFalse();
                    expect(result.lpTokens).toEqual([]);
               });

               it('should default a missing LP token balance to zero', async () => {
                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   lp_token: {
                                        currency: 'LP_TOKEN',
                                   },
                              },
                         },
                    };

                    const result = await service.checkAmmParticipation(false, response);

                    expect(result.isAmmPool).toBeTrue();
                    expect(result.isLiquidityProvider).toBeFalse();
                    expect(result.lpTokens).toEqual([]);
               });

               it('should return an empty result when the AMM response is undefined', async () => {
                    const result = await service.checkAmmParticipation(false, undefined);

                    expect(result).toEqual({
                         isAmmPool: false,
                         isLiquidityProvider: false,
                         ammInfo: undefined,
                         lpTokens: [],
                    });
               });

               it('should return an empty result when the response has no AMM', async () => {
                    const result = await service.checkAmmParticipation(false, {
                         result: {},
                    });

                    expect(result.isAmmPool).toBeFalse();
                    expect(result.isLiquidityProvider).toBeFalse();
                    expect(result.ammInfo).toBeUndefined();
                    expect(result.lpTokens).toEqual([]);
               });

               it('should not update the store when displayChanges is false', async () => {
                    await service.checkAmmParticipation(false, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).not.toHaveBeenCalled();
               });
          });

          describe('displayChanges enabled', () => {
               it('should update the LP token balance', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('lpTokenBalance', '1000');
               });

               it('should update the AMM account', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('ammAccount', 'rAMMAccount');
               });

               it('should use an empty AMM account when the account is missing', async () => {
                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   account: undefined,
                              },
                         },
                    };

                    await service.checkAmmParticipation(true, response);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('ammAccount', '');
               });

               it('should update the total LP token balance from the total response', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse, mockTotalResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('lpTokenTotal', '10000');
               });

               it('should use an empty total LP token balance when the total response is missing', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('lpTokenTotal', '');
               });

               it('should use an empty total LP token balance when the total response has no AMM', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse, {
                         result: {},
                    });

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('lpTokenTotal', '');
               });

               it('should clear the trading fee when the active tab is createAMM', async () => {
                    ammTransactionViewModelServiceMock.activeTab.set('createAMM');

                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('tradingFeeField', '');
               });

               it('should calculate the trading fee percentage when the active tab is voteAMM', async () => {
                    ammTransactionViewModelServiceMock.activeTab.set('voteAMM');

                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('tradingFeeField', '0.3');
               });

               it('should default the trading fee to zero when it is missing on voteAMM', async () => {
                    ammTransactionViewModelServiceMock.activeTab.set('voteAMM');

                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   trading_fee: undefined,
                              },
                         },
                    };

                    await service.checkAmmParticipation(true, response);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('tradingFeeField', '0');
               });

               it('should not update the trading fee for other tabs', async () => {
                    ammTransactionViewModelServiceMock.activeTab.set('swapViaAMM');

                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).not.toHaveBeenCalledWith('tradingFeeField', jasmine.anything());
               });

               it('should associate the AMM with the supplied wallet address', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse, undefined, 'rWallet1');

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('ammInfoWalletAddress', 'rWallet1');
               });

               it('should use an empty wallet address when none is supplied', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('ammInfoWalletAddress', '');
               });

               it('should calculate and update the maximum lowest bid', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse, mockTotalResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('setMaximumLowestBid', 1.2);
               });

               it('should use zero as the LP total when the total response is missing', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('setMaximumLowestBid', 0);
               });

               it('should use zero as the trading fee when the AMM trading fee is missing', async () => {
                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   trading_fee: undefined,
                              },
                         },
                    };

                    await service.checkAmmParticipation(true, response);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('setMaximumLowestBid', 0);
               });

               it('should update the auction slot price', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('auctionSlotPrice', '1');
               });

               it('should use an empty auction slot price when the price is empty', async () => {
                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   auction_slot: {
                                        ...mockAmmResponse.result.amm.auction_slot,
                                        price: {
                                             value: '',
                                        },
                                   },
                              },
                         },
                    };

                    await service.checkAmmParticipation(true, response);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('auctionSlotPrice', '');
               });

               it('should update the current auction time interval', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('currentTimeInterval', 0);
               });

               it('should use an empty time interval when it is missing', async () => {
                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   auction_slot: {
                                        price: {
                                             value: '1',
                                        },
                                   },
                              },
                         },
                    };

                    await service.checkAmmParticipation(true, response);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('currentTimeInterval', '');
               });

               it('should update the liquidity provider status in the store', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('isLiquidityProvider', true);
               });

               it('should set the liquidity provider status to false when the LP balance is zero', async () => {
                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   lp_token: {
                                        currency: 'LP_TOKEN',
                                        value: '0',
                                   },
                              },
                         },
                    };

                    await service.checkAmmParticipation(true, response);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('isLiquidityProvider', false);
               });
          });

          describe('asset balance formatting', () => {
               it('should convert XRP drops to XRP before formatting', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(utilsServiceMock.formatTokenBalance).toHaveBeenCalledWith('1', 18);
               });

               it('should format issued currency amounts using their value', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(utilsServiceMock.formatTokenBalance).toHaveBeenCalledWith('500', 18);
               });

               it('should map issued currency amount as asset one when amount is an issued currency', async () => {
                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   amount: {
                                        value: '25',
                                        currency: 'USD',
                                        issuer: 'rIssuer',
                                   },
                                   amount2: '2000000',
                              },
                         },
                    };

                    await service.checkAmmParticipation(true, response);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('assetPool1Balance', (25).toFixed(18));

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('assetPool2Balance', (2).toFixed(18));
               });

               it('should map amount2 as asset one when amount is XRP drops', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('assetPool1Balance', (500).toFixed(18));

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('assetPool2Balance', (1).toFixed(18));
               });

               it('should update both pool balances', async () => {
                    await service.checkAmmParticipation(true, mockAmmResponse);

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('assetPool1Balance', jasmine.any(String));

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('assetPool2Balance', jasmine.any(String));
               });

               it('should throw into the catch block when an XRP amount cannot be formatted', async () => {
                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   amount: 'invalid',
                              },
                         },
                    };

                    const result = await service.checkAmmParticipation(true, response, undefined, 'rWallet1');

                    expect(result.isAmmPool).toBeTrue();
                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('isLiquidityProvider', false);
                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('ammInfoWalletAddress', '');
               });

               it('should throw into the catch block when an issued amount is invalid', async () => {
                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   amount2: {
                                        value: 'invalid',
                                        currency: 'USD',
                                        issuer: 'rIssuer',
                                   },
                              },
                         },
                    };

                    const result = await service.checkAmmParticipation(true, response, undefined, 'rWallet1');

                    expect(result.isAmmPool).toBeTrue();
                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('isLiquidityProvider', false);
                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('ammInfoWalletAddress', '');
               });
          });

          describe('no AMM pool with displayChanges enabled', () => {
               it('should reset the LP token balance', async () => {
                    await service.checkAmmParticipation(true, { result: {} });

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('lpTokenBalance', '0');
               });

               it('should clear the AMM account', async () => {
                    await service.checkAmmParticipation(true, { result: {} });

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('ammAccount', '');
               });

               it('should clear the wallet address associated with the AMM', async () => {
                    await service.checkAmmParticipation(true, { result: {} });

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('ammInfoWalletAddress', '');
               });

               it('should clear the total LP token balance', async () => {
                    await service.checkAmmParticipation(true, { result: {} });

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('lpTokenTotal', '');
               });

               it('should reset both pool balances', async () => {
                    await service.checkAmmParticipation(true, { result: {} });

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('assetPool1Balance', '0');

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('assetPool2Balance', '0');
               });

               it('should clear the trading fee', async () => {
                    await service.checkAmmParticipation(true, { result: {} });

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('tradingFeeField', '');
               });

               it('should reset the liquidity provider status', async () => {
                    await service.checkAmmParticipation(true, { result: {} });

                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('isLiquidityProvider', false);
               });

               it('should return an empty AMM participation result', async () => {
                    const result = await service.checkAmmParticipation(true, { result: {} });

                    expect(result).toEqual({
                         isAmmPool: false,
                         isLiquidityProvider: false,
                         ammInfo: undefined,
                         lpTokens: [],
                    });
               });
          });

          describe('error handling', () => {
               it('should catch an error when the AMM response has no auction slot', async () => {
                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   auction_slot: undefined,
                              },
                         },
                    };

                    const result = await service.checkAmmParticipation(true, response, undefined, 'rWallet1');

                    expect(result.isAmmPool).toBeTrue();
                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('isLiquidityProvider', false);
                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('ammInfoWalletAddress', '');
               });

               it('should catch an error when the auction slot price is missing', async () => {
                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   auction_slot: {
                                        time_interval: 10,
                                   },
                              },
                         },
                    };

                    const result = await service.checkAmmParticipation(true, response, undefined, 'rWallet1');

                    expect(result.isAmmPool).toBeTrue();
                    expect(ammStoreServiceMock.setField).toHaveBeenCalledWith('ammInfoWalletAddress', '');
               });

               it('should not update the store in the catch block when displayChanges is false', async () => {
                    const response = {
                         result: {
                              amm: {
                                   ...mockAmmResponse.result.amm,
                                   auction_slot: undefined,
                              },
                         },
                    };

                    await service.checkAmmParticipation(false, response);

                    expect(ammStoreServiceMock.setField).not.toHaveBeenCalled();
               });
          });
     });

     describe('clearInputFields', () => {
          it('should reset all AMM store fields', () => {
               service.clearInputFields();

               expect(ammStoreServiceMock.resetAmmFields).toHaveBeenCalledTimes(1);
          });

          it('should reset deposit options to both pools', () => {
               service.selectDepositOption('firstPoolOnly');

               service.clearInputFields();

               expect(service.depositOptions()).toEqual({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
          });

          it('should reset withdrawal options to both pools', () => {
               service.selectWithdrawOption('secondPoolOnly');

               service.clearInputFields();

               expect(service.withdrawOptions()).toEqual({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
          });

          it('should reset both option signals regardless of their previous selections', () => {
               service.selectDepositOption('secondPoolOnly');
               service.selectWithdrawOption('firstPoolOnly');

               service.clearInputFields();

               expect(service.depositOptions()).toEqual({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });

               expect(service.withdrawOptions()).toEqual({
                    bothPools: true,
                    firstPoolOnly: false,
                    secondPoolOnly: false,
               });
          });
     });
});
