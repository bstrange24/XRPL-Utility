import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { AccountDeleteViewModelService } from './account-delete-view-model.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { AccountDeleteStoreService } from '../account-delete-store/account-delete-store.service';
import { XrplTxOptionsStore } from '../../../components/shared/stores/xrpl-tx-options.store';
import { BLOCKER_MAP } from '../../../components/account-delete/constants/account-delete.ui';

describe('AccountDeleteViewModelService', () => {
     let service: AccountDeleteViewModelService;

     let walletManagerMock: any;
     let accountDeleteStoreServiceMock: any;
     let txUiServiceMock: any;
     let xrplTxOptionsStoreMock: any;

     const mockWallet = {
          address: 'rTestWallet',
          classicAddress: 'rTestWallet',
          name: 'Test Wallet',
     };

     const mockAccountInfo = {
          result: {
               account_data: {
                    Account: 'rTestWallet',
                    Balance: '100000000000',
                    OwnerCount: 5,
                    Sequence: 100,
                    RegularKey: 'rRegularKey',
                    SignerList: true,
               },
          },
     };

     const mockServerInfo = {
          result: {
               info: {
                    validated_ledger: { seq: 200 },
                    reserve_base_xrp: 10,
                    reserve_inc_xrp: 2,
               },
          },
     };

     const mockBlockingObjects = {
          result: {
               account_objects: [{ LedgerEntryType: 'RippleState' }, { LedgerEntryType: 'RippleState' }, { LedgerEntryType: 'PayChannel' }, { LedgerEntryType: 'Check' }],
          },
     };

     function setEligibleState(): void {
          accountDeleteStoreServiceMock.blockingObjects.set({
               result: { account_objects: [] },
          });

          accountDeleteStoreServiceMock.accountInfo.set({
               result: {
                    account_data: {
                         Balance: '100000000000',
                         OwnerCount: 0,
                         Sequence: 1,
                    },
               },
          });

          accountDeleteStoreServiceMock.serverInfo.set({
               result: {
                    info: {
                         validated_ledger: { seq: 1000 },
                         reserve_base_xrp: 10,
                         reserve_inc_xrp: 2,
                    },
               },
          });

          accountDeleteStoreServiceMock.destination.set('');
     }

     beforeEach(() => {
          walletManagerMock = {
               wallets: signal([mockWallet]),
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue(mockWallet),
          };

          accountDeleteStoreServiceMock = {
               blockingObjects: signal(mockBlockingObjects),
               accountInfo: signal(mockAccountInfo),
               serverInfo: signal(mockServerInfo),
               destination: signal(''),
          };

          txUiServiceMock = {
               currentStep: signal('idle'),
               stepMessage: signal(''),
          };

          xrplTxOptionsStoreMock = {
               isSimulateEnabled: signal(false),
          };

          TestBed.configureTestingModule({
               providers: [
                    AccountDeleteViewModelService,
                    {
                         provide: WalletManagerService,
                         useValue: walletManagerMock,
                    },
                    {
                         provide: AccountDeleteStoreService,
                         useValue: accountDeleteStoreServiceMock,
                    },
                    {
                         provide: TransactionUiService,
                         useValue: txUiServiceMock,
                    },
                    {
                         provide: XrplTxOptionsStore,
                         useValue: xrplTxOptionsStoreMock,
                    },
               ],
          });

          service = TestBed.inject(AccountDeleteViewModelService);
     });

     describe('initialization', () => {
          it('should create the service', () => {
               expect(service).toBeTruthy();
          });

          it('should expose the injected transaction UI service', () => {
               expect(service.txUiService).toBe(txUiServiceMock);
          });

          it('should initialize activeTab to deleteAccount', () => {
               expect(service.activeTab()).toBe('deleteAccount');
          });

          it('should allow activeTab to be changed', () => {
               service.activeTab.set('deleteAccount');

               expect(service.activeTab()).toBe('deleteAccount');
          });
     });

     describe('accountObjectCounts', () => {
          it('should count blocking objects by LedgerEntryType', () => {
               expect(service.accountObjectCounts()).toEqual({
                    RippleState: 2,
                    PayChannel: 1,
                    Check: 1,
               });
          });

          it('should return an empty object when there are no account objects', () => {
               accountDeleteStoreServiceMock.blockingObjects.set({
                    result: { account_objects: [] },
               });

               expect(service.accountObjectCounts()).toEqual({});
          });

          it('should return an empty object when blockingObjects is null', () => {
               accountDeleteStoreServiceMock.blockingObjects.set(null);

               expect(service.accountObjectCounts()).toEqual({});
          });

          it('should return an empty object when account_objects is missing', () => {
               accountDeleteStoreServiceMock.blockingObjects.set({
                    result: {},
               });

               expect(service.accountObjectCounts()).toEqual({});
          });

          it('should return an empty object when result is missing', () => {
               accountDeleteStoreServiceMock.blockingObjects.set({});

               expect(service.accountObjectCounts()).toEqual({});
          });

          it('should count multiple different object types independently', () => {
               accountDeleteStoreServiceMock.blockingObjects.set({
                    result: {
                         account_objects: [{ LedgerEntryType: 'Offer' }, { LedgerEntryType: 'Offer' }, { LedgerEntryType: 'Escrow' }, { LedgerEntryType: 'Check' }, { LedgerEntryType: 'Escrow' }, { LedgerEntryType: 'Escrow' }],
                    },
               });

               expect(service.accountObjectCounts()).toEqual({
                    Offer: 2,
                    Escrow: 3,
                    Check: 1,
               });
          });

          it('should react to changes in blockingObjects', () => {
               expect(service.accountObjectCounts()['RippleState']).toBe(2);

               accountDeleteStoreServiceMock.blockingObjects.set({
                    result: {
                         account_objects: [{ LedgerEntryType: 'Offer' }],
                    },
               });

               expect(service.accountObjectCounts()).toEqual({
                    Offer: 1,
               });
          });
     });

     describe('blockersFromObjects', () => {
          it('should return blocker information for known object types', () => {
               const blockers = service.blockersFromObjects();

               expect(blockers.length).toBe(3);
               expect(blockers.map(blocker => blocker.count)).toEqual([2, 1, 1]);

               for (const blocker of blockers) {
                    expect(blocker.label).toBeTruthy();
                    expect(blocker.route).toBeDefined();
               }
          });

          it('should use BLOCKER_MAP metadata for known object types', () => {
               const blockers = service.blockersFromObjects();

               const rippleState = blockers.find(blocker => blocker.count === 2);

               expect(rippleState?.label).toBe(BLOCKER_MAP['RippleState'].label);
               expect(rippleState?.route).toBe(BLOCKER_MAP['RippleState'].route);
          });

          it('should use the object type as the label for unknown blocker types', () => {
               accountDeleteStoreServiceMock.blockingObjects.set({
                    result: {
                         account_objects: [{ LedgerEntryType: 'UnknownObject' }],
                    },
               });

               const blocker = service.blockersFromObjects()[0];

               expect(blocker.label).toBe('UnknownObject');
               expect(blocker.route).toBe('#');
               expect(blocker.count).toBe(1);
          });

          it('should return an empty array when there are no blocking objects', () => {
               accountDeleteStoreServiceMock.blockingObjects.set({
                    result: { account_objects: [] },
               });

               expect(service.blockersFromObjects()).toEqual([]);
          });

          it('should return an empty array when blockingObjects is null', () => {
               accountDeleteStoreServiceMock.blockingObjects.set(null);

               expect(service.blockersFromObjects()).toEqual([]);
          });

          it('should return an empty array when account_objects is missing', () => {
               accountDeleteStoreServiceMock.blockingObjects.set({
                    result: {},
               });

               expect(service.blockersFromObjects()).toEqual([]);
          });

          describe('PayChannel details', () => {
               it('should identify a payment channel created by the selected account', () => {
                    accountDeleteStoreServiceMock.blockingObjects.set({
                         result: {
                              account_objects: [
                                   {
                                        LedgerEntryType: 'PayChannel',
                                        Account: mockWallet.classicAddress,
                                        Destination: 'rOtherAccount',
                                   },
                              ],
                         },
                    });

                    expect(service.blockersFromObjects()[0].details).toEqual(['created by this account; destination rOtherAccount']);
               });

               it('should identify a payment channel created by another account', () => {
                    accountDeleteStoreServiceMock.blockingObjects.set({
                         result: {
                              account_objects: [
                                   {
                                        LedgerEntryType: 'PayChannel',
                                        Account: 'rChannelCreator',
                                        Destination: mockWallet.classicAddress,
                                   },
                              ],
                         },
                    });

                    expect(service.blockersFromObjects()[0].details).toEqual(['created by rChannelCreator; destination is this account']);
               });

               it('should identify a payment channel created by this account with this account as destination', () => {
                    accountDeleteStoreServiceMock.blockingObjects.set({
                         result: {
                              account_objects: [
                                   {
                                        LedgerEntryType: 'PayChannel',
                                        Account: mockWallet.classicAddress,
                                        Destination: mockWallet.classicAddress,
                                   },
                              ],
                         },
                    });

                    expect(service.blockersFromObjects()[0].details).toEqual(['created by this account; destination is this account']);
               });

               it('should use fallback descriptions when Account and Destination are missing', () => {
                    accountDeleteStoreServiceMock.blockingObjects.set({
                         result: {
                              account_objects: [
                                   {
                                        LedgerEntryType: 'PayChannel',
                                   },
                              ],
                         },
                    });

                    expect(service.blockersFromObjects()[0].details).toEqual(['created by another account; destination unknown']);
               });

               it('should return details for multiple payment channels', () => {
                    accountDeleteStoreServiceMock.blockingObjects.set({
                         result: {
                              account_objects: [
                                   {
                                        LedgerEntryType: 'PayChannel',
                                        Account: mockWallet.classicAddress,
                                        Destination: 'rDestination1',
                                   },
                                   {
                                        LedgerEntryType: 'PayChannel',
                                        Account: 'rCreator2',
                                        Destination: mockWallet.classicAddress,
                                   },
                              ],
                         },
                    });

                    expect(service.blockersFromObjects()[0].details).toEqual(['created by this account; destination rDestination1', 'created by rCreator2; destination is this account']);
               });

               it('should not include payment channel details for other blocker types', () => {
                    const blockers = service.blockersFromObjects();

                    const rippleState = blockers.find(blocker => blocker.label === BLOCKER_MAP['RippleState'].label);

                    expect(rippleState?.details).toBeUndefined();
               });
          });
     });

     describe('eligibilityIssues', () => {
          it('should return no issues when account data is unavailable', () => {
               accountDeleteStoreServiceMock.accountInfo.set(null);

               expect(service.eligibilityIssues()).toEqual([]);
          });

          it('should return no issues when account_data is missing', () => {
               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {},
               });

               expect(service.eligibilityIssues()).toEqual([]);
          });

          it('should calculate the sequence wait requirement', () => {
               const issues = service.eligibilityIssues();

               expect(issues.length).toBe(1);
               expect(issues[0].label).toContain('Wait 155 more ledgers');
               expect(issues[0].label).toContain('~11 min');
               expect(issues[0].count).toBe(1);
               expect(issues[0].route).toBe('#');
          });

          it('should not report a sequence wait when the account sequence is zero', () => {
               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {
                              Sequence: 0,
                         },
                    },
               });

               expect(service.eligibilityIssues()).toEqual([]);
          });

          it('should not report a sequence wait when the validated ledger is zero', () => {
               accountDeleteStoreServiceMock.serverInfo.set({
                    result: {
                         info: {
                              validated_ledger: { seq: 0 },
                         },
                    },
               });

               expect(service.eligibilityIssues()).toEqual([]);
          });

          it('should not report a sequence wait when the account is past the deletion window', () => {
               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {
                              Sequence: 100,
                         },
                    },
               });

               accountDeleteStoreServiceMock.serverInfo.set({
                    result: {
                         info: {
                              validated_ledger: { seq: 400 },
                         },
                    },
               });

               expect(service.eligibilityIssues()).toEqual([]);
          });

          it('should not report a sequence wait when the remaining ledger count is exactly zero', () => {
               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {
                              Sequence: 100,
                         },
                    },
               });

               accountDeleteStoreServiceMock.serverInfo.set({
                    result: {
                         info: {
                              validated_ledger: { seq: 355 },
                         },
                    },
               });

               expect(service.eligibilityIssues()).toEqual([]);
          });

          it('should return account-level issues even when server info is unavailable', () => {
               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {
                              Sponsor: 'rSponsor',
                              OwnerCount: 1001,
                              SponsoringOwnerCount: 1,
                         },
                    },
               });

               accountDeleteStoreServiceMock.serverInfo.set(null);

               const issues = service.eligibilityIssues();
               const labels = issues.map(issue => issue.label);

               expect(labels.some(label => label.includes('rSponsor'))).toBeTrue();
               expect(labels.some(label => label.includes('1,000 or fewer'))).toBeTrue();
               expect(labels.some(label => label.includes('sponsorships'))).toBeTrue();
          });

          describe('sponsor requirement', () => {
               it('should require the account sponsor as the deletion destination', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   Sponsor: 'rSponsor',
                              },
                         },
                    });

                    accountDeleteStoreServiceMock.destination.set('rOtherDestination');

                    expect(service.eligibilityIssues().some(issue => issue.label.includes('rSponsor'))).toBeTrue();
               });

               it('should not report a sponsor issue when the destination matches the sponsor', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   Sponsor: 'rSponsor',
                              },
                         },
                    });

                    accountDeleteStoreServiceMock.destination.set('rSponsor');

                    expect(service.eligibilityIssues().some(issue => issue.label.includes('sponsor'))).toBeFalse();
               });

               it('should not report a sponsor issue when the account has no sponsor', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   Sequence: 1,
                              },
                         },
                    });

                    expect(service.eligibilityIssues().some(issue => issue.label.includes('sponsor'))).toBeFalse();
               });
          });

          describe('owner count requirement', () => {
               it('should report an owner count greater than 1,000', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   OwnerCount: 1001,
                              },
                         },
                    });

                    expect(service.eligibilityIssues().some(issue => issue.label.includes('currently 1001'))).toBeTrue();
               });

               it('should not report an owner count of exactly 1,000', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   OwnerCount: 1000,
                              },
                         },
                    });

                    expect(service.eligibilityIssues().some(issue => issue.label.includes('1,000 or fewer'))).toBeFalse();
               });

               it('should not report an owner count below 1,000', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   OwnerCount: 10,
                              },
                         },
                    });

                    expect(service.eligibilityIssues().some(issue => issue.label.includes('1,000 or fewer'))).toBeFalse();
               });
          });

          describe('reserve sponsorship requirements', () => {
               it('should report active sponsoring owner count', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   SponsoringOwnerCount: 1,
                              },
                         },
                    });

                    expect(service.eligibilityIssues().some(issue => issue.label.includes('sponsorships'))).toBeTrue();
               });

               it('should report active sponsoring account count', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   SponsoringAccountCount: 1,
                              },
                         },
                    });

                    expect(service.eligibilityIssues().some(issue => issue.label.includes('sponsorships'))).toBeTrue();
               });

               it('should report sponsorship requirements when both counts are positive', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   SponsoringOwnerCount: 2,
                                   SponsoringAccountCount: 3,
                              },
                         },
                    });

                    const sponsorshipIssues = service.eligibilityIssues().filter(issue => issue.label.includes('sponsorships'));

                    expect(sponsorshipIssues.length).toBe(1);
               });

               it('should not report sponsorship requirements when both counts are zero', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   SponsoringOwnerCount: 0,
                                   SponsoringAccountCount: 0,
                              },
                         },
                    });

                    expect(service.eligibilityIssues().some(issue => issue.label.includes('sponsorships'))).toBeFalse();
               });
          });

          describe('NFT remint window', () => {
               it('should report the NFT remint wait requirement', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   Sequence: 1,
                                   MintedNFTokens: 5,
                                   FirstNFTokenSequence: 10,
                              },
                         },
                    });

                    const nftIssue = service.eligibilityIssues().find(issue => issue.label.includes('NFT remint window'));

                    expect(nftIssue).toBeDefined();
                    expect(nftIssue?.label).toContain('Wait 70 more ledgers');
                    expect(nftIssue?.label).toContain('~5 min');
               });

               it('should not report an NFT remint wait when no NFTs have been minted', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   MintedNFTokens: 0,
                                   FirstNFTokenSequence: 10,
                              },
                         },
                    });

                    expect(service.eligibilityIssues().some(issue => issue.label.includes('NFT remint window'))).toBeFalse();
               });

               it('should not report an NFT remint wait when FirstNFTokenSequence is zero', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   MintedNFTokens: 5,
                                   FirstNFTokenSequence: 0,
                              },
                         },
                    });

                    expect(service.eligibilityIssues().some(issue => issue.label.includes('NFT remint window'))).toBeFalse();
               });

               it('should not report an NFT remint wait when the validated ledger is zero', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   MintedNFTokens: 5,
                                   FirstNFTokenSequence: 10,
                              },
                         },
                    });

                    accountDeleteStoreServiceMock.serverInfo.set({
                         result: {
                              info: {
                                   validated_ledger: { seq: 0 },
                              },
                         },
                    });

                    expect(service.eligibilityIssues().some(issue => issue.label.includes('NFT remint window'))).toBeFalse();
               });

               it('should not report an NFT remint wait after the remint window has passed', () => {
                    accountDeleteStoreServiceMock.accountInfo.set({
                         result: {
                              account_data: {
                                   MintedNFTokens: 5,
                                   FirstNFTokenSequence: 10,
                              },
                         },
                    });

                    accountDeleteStoreServiceMock.serverInfo.set({
                         result: {
                              info: {
                                   validated_ledger: { seq: 300 },
                              },
                         },
                    });

                    expect(service.eligibilityIssues().some(issue => issue.label.includes('NFT remint window'))).toBeFalse();
               });
          });

          it('should combine multiple eligibility requirements', () => {
               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {
                              Sponsor: 'rSponsor',
                              OwnerCount: 1001,
                              SponsoringOwnerCount: 1,
                              Sequence: 100,
                              MintedNFTokens: 5,
                              FirstNFTokenSequence: 10,
                         },
                    },
               });

               const labels = service.eligibilityIssues().map(issue => issue.label);

               expect(labels.some(label => label.includes('rSponsor'))).toBeTrue();
               expect(labels.some(label => label.includes('1,000 or fewer'))).toBeTrue();
               expect(labels.some(label => label.includes('sponsorships'))).toBeTrue();
               expect(labels.some(label => label.includes('Wait 155 more ledgers'))).toBeTrue();
               expect(labels.some(label => label.includes('NFT remint window'))).toBeTrue();
          });
     });

     describe('blockersList', () => {
          it('should return the same blockers as blockersFromObjects', () => {
               expect(service.blockersList()).toEqual(service.blockersFromObjects());
          });

          it('should not include eligibility issues', () => {
               const blockers = service.blockersList();

               expect(blockers.some(blocker => blocker.label.includes('Wait'))).toBeFalse();
          });

          it('should return an empty array when there are no account object blockers', () => {
               accountDeleteStoreServiceMock.blockingObjects.set({
                    result: { account_objects: [] },
               });

               expect(service.blockersList()).toEqual([]);
          });
     });

     describe('deleteInfo', () => {
          it('should calculate reserve and deletion fee information', () => {
               expect(service.deleteInfo()).toEqual({
                    reserveBase: 10,
                    reserveInc: 2,
                    deleteFee: 2,
                    minimumBalance: 2,
               });
          });

          it('should use default reserve values when reserve information is missing', () => {
               accountDeleteStoreServiceMock.serverInfo.set({
                    result: {
                         info: {
                              validated_ledger: { seq: 200 },
                         },
                    },
               });

               expect(service.deleteInfo()).toEqual({
                    reserveBase: 10,
                    reserveInc: 2,
                    deleteFee: 2,
                    minimumBalance: 2,
               });
          });

          it('should use supplied reserve values', () => {
               accountDeleteStoreServiceMock.serverInfo.set({
                    result: {
                         info: {
                              validated_ledger: { seq: 200 },
                              reserve_base_xrp: 20,
                              reserve_inc_xrp: 5,
                         },
                    },
               });

               expect(service.deleteInfo()).toEqual({
                    reserveBase: 20,
                    reserveInc: 5,
                    deleteFee: 5,
                    minimumBalance: 5,
               });
          });

          it('should return null when account information is unavailable', () => {
               accountDeleteStoreServiceMock.accountInfo.set(null);

               expect(service.deleteInfo()).toBeNull();
          });

          it('should return null when account_data is missing', () => {
               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {},
               });

               expect(service.deleteInfo()).toBeNull();
          });

          it('should return null when server information is unavailable', () => {
               accountDeleteStoreServiceMock.serverInfo.set(null);

               expect(service.deleteInfo()).toBeNull();
          });

          it('should return null when validated ledger information is missing', () => {
               accountDeleteStoreServiceMock.serverInfo.set({
                    result: {
                         info: {},
                    },
               });

               expect(service.deleteInfo()).toBeNull();
          });

          it('should react to changes in reserve information', () => {
               expect(service.deleteInfo()?.deleteFee).toBe(2);

               accountDeleteStoreServiceMock.serverInfo.set({
                    result: {
                         info: {
                              validated_ledger: { seq: 200 },
                              reserve_base_xrp: 15,
                              reserve_inc_xrp: 3,
                         },
                    },
               });

               expect(service.deleteInfo()?.deleteFee).toBe(3);
          });
     });

     describe('balanceWarning', () => {
          it('should return null when the balance is sufficient', () => {
               expect(service.balanceWarning()).toBeNull();
          });

          it('should return a warning when the balance is below the deletion fee', () => {
               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {
                              Balance: '1000000',
                         },
                    },
               });

               expect(service.balanceWarning()).toBe('Balance too low. At least 2.000000 XRP is required to cover the deletion fee.');
          });

          it('should return null when the balance exactly matches the deletion fee', () => {
               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {
                              Balance: '2000000',
                         },
                    },
               });

               expect(service.balanceWarning()).toBeNull();
          });

          it('should return null when the balance exceeds the deletion fee', () => {
               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {
                              Balance: '3000000',
                         },
                    },
               });

               expect(service.balanceWarning()).toBeNull();
          });

          it('should use zero as the fallback balance', () => {
               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {},
                    },
               });

               expect(service.balanceWarning()).toContain('Balance too low');
          });

          it('should return null when deleteInfo is unavailable', () => {
               accountDeleteStoreServiceMock.accountInfo.set(null);

               expect(service.balanceWarning()).toBeNull();
          });

          it('should use the configured reserve increment as the minimum balance', () => {
               accountDeleteStoreServiceMock.serverInfo.set({
                    result: {
                         info: {
                              validated_ledger: { seq: 200 },
                              reserve_base_xrp: 10,
                              reserve_inc_xrp: 5,
                         },
                    },
               });

               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {
                              Balance: '4000000',
                         },
                    },
               });

               expect(service.balanceWarning()).toContain('5.000000 XRP');
          });

          it('should react to balance changes', () => {
               expect(service.balanceWarning()).toBeNull();

               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {
                              Balance: '1000000',
                         },
                    },
               });

               expect(service.balanceWarning()).toContain('Balance too low');
          });
     });

     describe('deleteBlockers', () => {
          it('should combine object blockers and eligibility issues', () => {
               const blockers = service.deleteBlockers();

               expect(blockers.length).toBe(service.blockersList().length + service.eligibilityIssues().length + Number(!!service.balanceWarning()));
          });

          it('should include the balance warning when the balance is too low', () => {
               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {
                              Balance: '1000000',
                              Sequence: 1,
                              OwnerCount: 0,
                         },
                    },
               });

               accountDeleteStoreServiceMock.serverInfo.set({
                    result: {
                         info: {
                              validated_ledger: { seq: 1000 },
                              reserve_inc_xrp: 2,
                         },
                    },
               });

               expect(service.deleteBlockers().some(blocker => blocker.label.includes('Balance too low'))).toBeTrue();
          });

          it('should not include a balance warning when the balance is sufficient', () => {
               expect(service.deleteBlockers().some(blocker => blocker.label.includes('Balance too low'))).toBeFalse();
          });

          it('should return an empty array when no blockers or requirements exist', () => {
               setEligibleState();

               expect(service.deleteBlockers()).toEqual([]);
          });

          it('should react to changes in account object blockers', () => {
               accountDeleteStoreServiceMock.blockingObjects.set({
                    result: { account_objects: [] },
               });

               expect(service.deleteBlockers().length).toBe(1);

               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {
                              Balance: '100000000000',
                              Sequence: 1,
                              OwnerCount: 0,
                         },
                    },
               });

               accountDeleteStoreServiceMock.serverInfo.set({
                    result: {
                         info: {
                              validated_ledger: { seq: 1000 },
                         },
                    },
               });

               expect(service.deleteBlockers()).toEqual([]);
          });
     });

     describe('canDelete', () => {
          it('should return true when there are no blockers', () => {
               setEligibleState();

               expect(service.canDelete()).toBeTrue();
          });

          it('should return false when account objects are blocking deletion', () => {
               expect(service.canDelete()).toBeFalse();
          });

          it('should return false when eligibility requirements are not met', () => {
               accountDeleteStoreServiceMock.blockingObjects.set({
                    result: { account_objects: [] },
               });

               expect(service.canDelete()).toBeFalse();
          });

          it('should return false when the balance is too low', () => {
               accountDeleteStoreServiceMock.blockingObjects.set({
                    result: { account_objects: [] },
               });

               accountDeleteStoreServiceMock.accountInfo.set({
                    result: {
                         account_data: {
                              Balance: '1000000',
                              Sequence: 1,
                              OwnerCount: 0,
                         },
                    },
               });

               accountDeleteStoreServiceMock.serverInfo.set({
                    result: {
                         info: {
                              validated_ledger: { seq: 1000 },
                         },
                    },
               });

               expect(service.canDelete()).toBeFalse();
          });

          it('should update when blockers are cleared', () => {
               expect(service.canDelete()).toBeFalse();

               setEligibleState();

               expect(service.canDelete()).toBeTrue();
          });
     });

     describe('eligibility', () => {
          it('should report blocked status when blockers exist', () => {
               const result = service.eligibility();

               expect(result.status).toBe('Blocked');
               expect(result.hasWallet).toBeTrue();
               expect(result.canDelete).toBeFalse();
               expect(result.blockers.length).toBeGreaterThan(0);
          });

          it('should report no wallet selected when the wallet list is empty', () => {
               walletManagerMock.wallets.set([]);

               const result = service.eligibility();

               expect(result.status).toBe('No wallet selected');
               expect(result.hasWallet).toBeFalse();
               expect(result.canDelete).toBeFalse();
          });

          it('should report no wallet selected when the wallet list is undefined', () => {
               walletManagerMock.wallets.set(undefined);

               const result = service.eligibility();

               expect(result.status).toBe('No wallet selected');
               expect(result.hasWallet).toBeFalse();
               expect(result.canDelete).toBeFalse();
          });

          it('should report ready to delete when all requirements are satisfied', () => {
               setEligibleState();

               const result = service.eligibility();

               expect(result.status).toBe('Ready to delete');
               expect(result.hasWallet).toBeTrue();
               expect(result.canDelete).toBeTrue();
               expect(result.blockers).toEqual([]);
          });

          it('should prioritize no wallet selected over blocked status', () => {
               walletManagerMock.wallets.set([]);

               const result = service.eligibility();

               expect(result.status).toBe('No wallet selected');
               expect(result.blockers.length).toBeGreaterThan(0);
          });

          it('should include the combined delete blockers', () => {
               const result = service.eligibility();

               expect(result.blockers).toEqual(service.deleteBlockers());
          });
     });

     describe('infoData', () => {
          it('should return the complete information object', () => {
               const info = service.infoData();

               expect(info).toEqual({
                    walletName: 'Test Wallet',
                    canDelete: service.canDelete(),
                    blockers: service.blockersList(),
                    eligibilityIssues: service.eligibilityIssues(),
                    balanceWarning: service.balanceWarning(),
                    deleteInfo: service.deleteInfo(),
               });
          });

          it('should use the selected wallet name', () => {
               expect(service.infoData().walletName).toBe('Test Wallet');
          });

          it('should use the fallback wallet name when the selected wallet has no name', () => {
               walletManagerMock.getSelectedWallet.and.returnValue({
                    address: 'rTestWallet',
               });

               expect(service.infoData().walletName).toBe('Selected wallet');
          });

          it('should use the fallback wallet name when no wallet is selected', () => {
               walletManagerMock.getSelectedWallet.and.returnValue(undefined);

               expect(service.infoData().walletName).toBe('Selected wallet');
          });

          it('should reflect changes in the selected wallet name', () => {
               expect(service.infoData().walletName).toBe('Test Wallet');

               walletManagerMock.getSelectedWallet.and.returnValue({
                    name: 'Updated Wallet',
                    classicAddress: 'rUpdated',
               });

               expect(service.infoData().walletName).toBe('Updated Wallet');
          });
     });

     describe('deleteWalletButtonLabel', () => {
          it('should return Delete Account when simulation is disabled', () => {
               xrplTxOptionsStoreMock.isSimulateEnabled.set(false);

               expect(service.deleteWalletButtonLabel()).toBe('Delete Account');
          });

          it('should return Simulate Account Deletion when simulation is enabled', () => {
               xrplTxOptionsStoreMock.isSimulateEnabled.set(true);

               expect(service.deleteWalletButtonLabel()).toBe('Simulate Account Deletion');
          });

          it('should react when simulation mode changes', () => {
               expect(service.deleteWalletButtonLabel()).toBe('Delete Account');

               xrplTxOptionsStoreMock.isSimulateEnabled.set(true);

               expect(service.deleteWalletButtonLabel()).toBe('Simulate Account Deletion');

               xrplTxOptionsStoreMock.isSimulateEnabled.set(false);

               expect(service.deleteWalletButtonLabel()).toBe('Delete Account');
          });
     });

     describe('summaryMessage', () => {
          it('should return the can-delete message when deletion is allowed', () => {
               setEligibleState();

               expect(service.summaryMessage()).toBe('<span> wallet <strong>can be deleted</strong> — no blockers found.</span>');
          });

          it('should return the blockers message when deletion is not allowed', () => {
               expect(service.summaryMessage()).toBe('<span> wallet has deletion blockers or requirements that must be resolved.</span>');
          });

          it('should update when deletion becomes allowed', () => {
               expect(service.summaryMessage()).toContain('deletion blockers or requirements');

               setEligibleState();

               expect(service.summaryMessage()).toContain('can be deleted');
          });

          it('should update when deletion becomes blocked', () => {
               setEligibleState();

               expect(service.summaryMessage()).toContain('can be deleted');

               accountDeleteStoreServiceMock.blockingObjects.set({
                    result: {
                         account_objects: [{ LedgerEntryType: 'Offer' }],
                    },
               });

               expect(service.summaryMessage()).toContain('deletion blockers or requirements');
          });
     });
});
