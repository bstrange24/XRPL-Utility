import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import * as xrpl from 'xrpl';

import { LoanBrokerUtilService } from './loan-broker-util.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { ToastService } from '../../utils/toast/toast.service';
import { CopyUtilService } from '../../utils/copy-util/copy-util.service';
import { DownloadUtilService } from '../../utils/download-util/download-util.service';
import { XrplCacheService } from '../../xrpl-cache/xrpl-cache.service';
import { LoanBrokerStoreService } from '../loan-broker-store/loan-broker-store.service';
import { LogServiceService } from '../../shared/log-service/log-service.service';

import { MAX_DATA_LENGTH } from '../../../components/loan/constants/loan.constants';
import { MAX_COVER_RATE_MINIMUM, MAX_MANAGEMENT_FEE_RATE } from '../../../components/loan-broker/constants/loan-broker.constants';

describe('LoanBrokerUtilService', () => {
     let service: LoanBrokerUtilService;

     let walletsSpy: jasmine.Spy;
     let setFieldSpy: jasmine.Spy;
     let getBrokerInfoSpy: jasmine.Spy;
     let logObjectsSpy: jasmine.Spy;

     let currentStep: ReturnType<typeof signal<string>>;
     let stepMessage: ReturnType<typeof signal<string>>;

     const client = {} as xrpl.Client;

     const makeBroker = (overrides: any = {}) =>
          ({
               tab: 'createBroker',
               id: 'broker-1',
               index: 'broker-1',
               VaultID: 'vault-1',
               LoanBrokerID: 'broker-1',
               Owner: 'rOwnerAddress',
               Account: 'rAccountAddress',
               ManagementFeeRate: 1000,
               DebtMaximum: '1000',
               DebtTotal: '500',
               CoverAvailable: '250',
               CoverBalance: '250',
               CoverRateMinimum: 10000,
               CoverRateLiquidation: 15000,
               Data: '',
               ...overrides,
          }) as any;

     const accountObjects = (objects: any[]) =>
          ({
               result: {
                    account_objects: objects,
               },
          }) as any;

     beforeEach(() => {
          walletsSpy = jasmine.createSpy('wallets').and.returnValue([]);
          setFieldSpy = jasmine.createSpy('setField');
          getBrokerInfoSpy = jasmine.createSpy('getBrokerInfo');
          logObjectsSpy = jasmine.createSpy('logObjects');

          currentStep = signal('idle');
          stepMessage = signal('Processing transaction...');

          TestBed.configureTestingModule({
               providers: [
                    LoanBrokerUtilService,
                    {
                         provide: WalletManagerService,
                         useValue: {
                              wallets: walletsSpy,
                         },
                    },
                    { provide: UtilsService, useValue: {} },
                    {
                         provide: TransactionUiService,
                         useValue: {
                              currentStep: () => currentStep(),
                              stepMessage: () => stepMessage(),
                         },
                    },
                    { provide: ToastService, useValue: {} },
                    { provide: CopyUtilService, useValue: {} },
                    { provide: DownloadUtilService, useValue: {} },
                    {
                         provide: XrplCacheService,
                         useValue: {
                              getBrokerInfo: getBrokerInfoSpy,
                         },
                    },
                    {
                         provide: LoanBrokerStoreService,
                         useValue: {
                              setField: setFieldSpy,
                         },
                    },
                    {
                         provide: LogServiceService,
                         useValue: {
                              logObjects: logObjectsSpy,
                         },
                    },
               ],
          });

          service = TestBed.inject(LoanBrokerUtilService);
     });

     afterEach(() => {
          TestBed.resetTestingModule();
     });

     // ---------------------------------------------------------------------
     // Creation and selected broker signal
     // ---------------------------------------------------------------------

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     it('should initialize selectedBrokerId to null', () => {
          expect(service.selectedBrokerId()).toBeNull();
     });

     it('should allow selectedBrokerId to be updated', () => {
          service.selectedBrokerId.set('broker-123');

          expect(service.selectedBrokerId()).toBe('broker-123');
     });

     // ---------------------------------------------------------------------
     // getDisplayAddress
     // ---------------------------------------------------------------------

     describe('getDisplayAddress', () => {
          it('should return an empty string for null', () => {
               expect(service.getDisplayAddress(null)).toBe('');
          });

          it('should return an empty string for undefined', () => {
               expect(service.getDisplayAddress(undefined)).toBe('');
          });

          it('should return an empty string for an empty address', () => {
               expect(service.getDisplayAddress('')).toBe('');
          });

          it('should return the wallet name when the classic address matches', () => {
               walletsSpy.and.returnValue([
                    {
                         classicAddress: 'rWalletAddress',
                         address: 'rDifferentAddress',
                         name: 'Primary Wallet',
                    },
               ]);

               expect(service.getDisplayAddress('rWalletAddress')).toBe('Primary Wallet');
          });

          it('should match addresses without case sensitivity', () => {
               walletsSpy.and.returnValue([
                    {
                         classicAddress: 'rWalletAddress',
                         name: 'Primary Wallet',
                    },
               ]);

               expect(service.getDisplayAddress('RWALLETADDRESS')).toBe('Primary Wallet');
          });

          it('should fall back to the wallet address when classicAddress is missing', () => {
               walletsSpy.and.returnValue([
                    {
                         address: 'rWalletAddress',
                         name: 'Secondary Wallet',
                    },
               ]);

               expect(service.getDisplayAddress('rWalletAddress')).toBe('Secondary Wallet');
          });

          it('should trim whitespace from the wallet name', () => {
               walletsSpy.and.returnValue([
                    {
                         classicAddress: 'rWalletAddress',
                         name: '  Primary Wallet  ',
                    },
               ]);

               expect(service.getDisplayAddress('rWalletAddress')).toBe('Primary Wallet');
          });

          it('should return the original address when the wallet name is empty', () => {
               walletsSpy.and.returnValue([
                    {
                         classicAddress: 'rWalletAddress',
                         name: '',
                    },
               ]);

               expect(service.getDisplayAddress('rWalletAddress')).toBe('rWalletAddress');
          });

          it('should return the original address when the wallet name contains only whitespace', () => {
               walletsSpy.and.returnValue([
                    {
                         classicAddress: 'rWalletAddress',
                         name: '   ',
                    },
               ]);

               expect(service.getDisplayAddress('rWalletAddress')).toBe('rWalletAddress');
          });

          it('should return the original address when no wallet matches', () => {
               walletsSpy.and.returnValue([
                    {
                         classicAddress: 'rAnotherAddress',
                         name: 'Other Wallet',
                    },
               ]);

               expect(service.getDisplayAddress('rWalletAddress')).toBe('rWalletAddress');
          });
     });

     // ---------------------------------------------------------------------
     // onBrokerSelectedInUi
     // ---------------------------------------------------------------------

     describe('onBrokerSelectedInUi', () => {
          it('should set selectedBrokerId using the broker index', () => {
               service.onBrokerSelectedInUi(
                    makeBroker({
                         index: 'broker-index',
                         id: 'broker-id',
                    })
               );

               expect(setFieldSpy).toHaveBeenCalledOnceWith('selectedBrokerId', 'broker-index');
          });

          it('should fall back to the broker id when index is missing', () => {
               service.onBrokerSelectedInUi(
                    makeBroker({
                         index: '',
                         id: 'broker-id',
                    })
               );

               expect(setFieldSpy).toHaveBeenCalledOnceWith('selectedBrokerId', 'broker-id');
          });

          it('should not update the store when both index and id are missing', () => {
               service.onBrokerSelectedInUi(
                    makeBroker({
                         index: '',
                         id: '',
                    })
               );

               expect(setFieldSpy).not.toHaveBeenCalled();
          });

          it('should not update the store when both index and id are undefined', () => {
               service.onBrokerSelectedInUi(
                    makeBroker({
                         index: undefined,
                         id: undefined,
                    })
               );

               expect(setFieldSpy).not.toHaveBeenCalled();
          });
     });

     // ---------------------------------------------------------------------
     // getExistingBrokers
     // ---------------------------------------------------------------------

     describe('getExistingBrokers', () => {
          it('should return an empty array when there are no account objects', async () => {
               const result = await service.getExistingBrokers(accountObjects([]), 'rAccount');

               expect(result).toEqual([]);
               expect(logObjectsSpy).toHaveBeenCalledWith('getExistingBrokers', []);
          });

          it('should return an empty array when account_objects is undefined', async () => {
               const result = await service.getExistingBrokers(
                    {
                         result: {},
                    } as any,
                    'rAccount'
               );

               expect(result).toEqual([]);
          });

          it('should filter out ledger entries that are not LoanBroker entries', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'Vault',
                              index: 'vault-1',
                         },
                         {
                              LedgerEntryType: 'AccountRoot',
                              index: 'account-1',
                         },
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              LoanBrokerID: 'broker-1',
                         },
                    ]),
                    'rAccount'
               );

               expect(result.length).toBe(1);
               expect(result[0].id).toBe('broker-1');
          });

          it('should map all expected LoanBroker fields', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-index',
                              VaultID: 'vault-id',
                              DomainID: 'domain-id',
                              Sequence: 10,
                              LoanBrokerID: 'loan-broker-id',
                              ManagementFeeRate: 1000,
                              CoverAvailable: '250',
                              CoverRateLiquidation: 15000,
                              CoverRateMinimum: 10000,
                              DebtMaximum: '1000',
                              DebtTotal: '500',
                              Owner: 'rOwner',
                              Account: 'rAccount',
                         },
                    ]),
                    'rAccount'
               );

               expect(result[0]).toEqual(
                    jasmine.objectContaining({
                         id: 'broker-index',
                         index: 'broker-index',
                         VaultID: 'vault-id',
                         DomainID: 'domain-id',
                         Sequence: 10,
                         LoanBrokerID: 'loan-broker-id',
                         ManagementFeeRate: 1000,
                         CoverAvailable: '250',
                         CoverRateLiquidation: 15000,
                         CoverRateMinimum: 10000,
                         CoverBalance: '250',
                         DebtMaximum: '1000',
                         DebtTotal: '500',
                         Owner: 'rOwner',
                         Account: 'rAccount',
                         display: 'Broker loan-bro...',
                    })
               );
          });

          it('should use empty strings for missing identifying fields', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'LoanBroker',
                         },
                    ]),
                    'rAccount'
               );

               expect(result[0].id).toBe('');
               expect(result[0].index).toBe('');
               expect(result[0].VaultID).toBe('');
               expect(result[0].DomainID).toBe('');
               expect(result[0].LoanBrokerID).toBe('');
               expect(result[0].Owner).toBe('');
               expect(result[0].Account).toBe('');
               expect(String(result[0].CoverBalance)).toBe('0');
               expect(result[0].DebtMaximum).toBe('0');
               expect(result[0].display).toBe('Broker ...');
          });

          it('should fall back to the index when LoanBrokerID is missing', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'fallback-index',
                         },
                    ]),
                    'rAccount'
               );

               expect(result[0].LoanBrokerID).toBe('fallback-index');
               expect(result[0].display).toBe('Broker fallback...');
          });

          it('should decode the Data field from hexadecimal', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              Data: xrpl.convertStringToHex('Broker metadata'),
                         },
                    ]),
                    'rAccount'
               );

               expect(result[0].Data).toBe('Broker metadata');
          });

          it('should use an empty Data field when Data is missing', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                         },
                    ]),
                    'rAccount'
               );

               expect(result[0].Data).toBe('');
          });

          it('should retain the original Data when hexadecimal decoding fails', async () => {
               const decodeSpy = spyOn(xrpl, 'convertHexToString').and.throwError('Invalid hex');

               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              Data: 'INVALID_HEX',
                         },
                    ]),
                    'rAccount'
               );

               expect(result[0].Data).toBe('INVALID_HEX');

               decodeSpy.and.callThrough();
          });

          it('should convert an integer XRP CoverAvailable value from drops to XRP when an XRP vault exists', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'Vault',
                              index: 'xrp-vault',
                              Asset: {
                                   currency: 'XRP',
                              },
                         },
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: 'xrp-vault',
                              CoverAvailable: '1500000',
                         },
                    ]),
                    'rAccount'
               );

               expect(result[0].CoverBalance).toBe(xrpl.dropsToXrp('1500000'));
          });

          it('should not treat an XRP vault with an issuer as a native XRP vault', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'Vault',
                              index: 'issued-vault',
                              Asset: {
                                   currency: 'XRP',
                                   issuer: 'rIssuer',
                              },
                         },
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: 'issued-vault',
                              CoverAvailable: '1500000',
                         },
                    ]),
                    'rAccount'
               );

               expect(String(result[0].CoverBalance)).toBe('1500000');
          });

          it('should retain a non-integer cover amount for an XRP vault', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'Vault',
                              index: 'xrp-vault',
                              Asset: {
                                   currency: 'XRP',
                              },
                         },
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: 'xrp-vault',
                              CoverAvailable: '1.5',
                         },
                    ]),
                    'rAccount'
               );

               expect(String(result[0].CoverBalance)).toBe('1.5');
          });

          it('should retain the cover amount when the vault is not an XRP vault', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'Vault',
                              index: 'iou-vault',
                              Asset: {
                                   currency: 'USD',
                                   issuer: 'rIssuer',
                              },
                         },
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              VaultID: 'iou-vault',
                              CoverAvailable: '1500000',
                         },
                    ]),
                    'rAccount'
               );

               expect(String(result[0].CoverBalance)).toBe('1500000');
          });

          it('should use zero for a missing CoverAvailable value', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                         },
                    ]),
                    'rAccount'
               );

               expect(String(result[0].CoverBalance)).toBe('0');
          });

          it('should sort brokers by LoanBrokerID', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-c',
                              LoanBrokerID: 'broker-c',
                         },
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-a',
                              LoanBrokerID: 'broker-a',
                         },
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-b',
                              LoanBrokerID: 'broker-b',
                         },
                    ]),
                    'rAccount'
               );

               expect(result.map(broker => broker.LoanBrokerID)).toEqual(['broker-a', 'broker-b', 'broker-c']);
          });

          it('should remove duplicate brokers using their index', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              LoanBrokerID: 'broker-1',
                              DebtMaximum: '100',
                         },
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              LoanBrokerID: 'broker-1',
                              DebtMaximum: '200',
                         },
                    ]),
                    'rAccount'
               );

               expect(result.length).toBe(1);
               expect(result[0].DebtMaximum).toBe('200');
          });

          it('should omit brokers without an index, id, or LoanBrokerID', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'LoanBroker',
                              VaultID: 'vault-1',
                         },
                    ]),
                    'rAccount'
               );

               expect(result).toEqual([]);
          });

          it('should log the deduplicated broker list', async () => {
               const result = await service.getExistingBrokers(
                    accountObjects([
                         {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-1',
                              LoanBrokerID: 'broker-1',
                         },
                    ]),
                    'rAccount'
               );

               expect(logObjectsSpy).toHaveBeenCalledOnceWith('getExistingBrokers', result);
          });
     });

     // ---------------------------------------------------------------------
     // getBrokerCoverBalance
     // ---------------------------------------------------------------------

     describe('getBrokerCoverBalance', () => {
          it('should return CoverAvailable for a LoanBroker ledger entry', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'LoanBroker',
                              CoverAvailable: '500',
                         },
                    },
               } as any);

               const result = await service.getBrokerCoverBalance(client, 'broker-1');

               expect(result).toBe('500');
               expect(getBrokerInfoSpy).toHaveBeenCalledWith(client, 'broker-1');
          });

          it('should return zero when CoverAvailable is empty', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'LoanBroker',
                              CoverAvailable: '',
                         },
                    },
               } as any);

               const result = await service.getBrokerCoverBalance(client, 'broker-1');

               expect(result).toBe('0');
          });

          it('should return zero when CoverAvailable is missing', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'LoanBroker',
                         },
                    },
               } as any);

               const result = await service.getBrokerCoverBalance(client, 'broker-1');

               expect(result).toBe('0');
          });

          it('should return zero when the ledger entry is not a LoanBroker', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'Vault',
                              CoverAvailable: '500',
                         },
                    },
               } as any);

               const result = await service.getBrokerCoverBalance(client, 'broker-1');

               expect(result).toBe('0');
          });

          it('should return zero when the node is missing', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {},
               } as any);

               const result = await service.getBrokerCoverBalance(client, 'broker-1');

               expect(result).toBe('0');
          });

          it('should return zero when the result is missing', async () => {
               getBrokerInfoSpy.and.resolveTo({} as any);

               const result = await service.getBrokerCoverBalance(client, 'broker-1');

               expect(result).toBe('0');
          });

          it('should return zero when the cache request rejects', async () => {
               getBrokerInfoSpy.and.rejectWith(new Error('Network error'));

               const result = await service.getBrokerCoverBalance(client, 'broker-1');

               expect(result).toBe('0');
          });
     });

     // ---------------------------------------------------------------------
     // brokerItems
     // ---------------------------------------------------------------------

     describe('brokerItems', () => {
          it('should return an empty array for an empty broker list', () => {
               expect(service.brokerItems([], 'createBroker', 'rAccount')).toEqual([]);
          });

          it('should return an empty array for null brokers', () => {
               expect(service.brokerItems(null as any, 'createBroker', 'rAccount')).toEqual([]);
          });

          it('should map a broker into a SelectItem', () => {
               const result = service.brokerItems([makeBroker()], 'createBroker', 'rAccount');

               expect(result.length).toBe(1);
               expect(result[0]).toEqual(
                    jasmine.objectContaining({
                         id: 'broker-1',
                         label: 'Broker broker-1',
                         secondaryLabel: 'Vault: vault-1 | Owner: rOwnerAddress',
                         display: 'broker-1 (vault-1)',
                         secondary: 'Broker ID: broker-1 • Vault: vault-1 • Owner: rOwnerAddress',
                         title: 'Loan Broker',
                         icon: 'layers',
                         badge: '250 cover',
                         badgeTone: 'blue',
                         brokerId: 'broker-1',
                         vaultId: 'vault-1',
                    })
               );
          });

          it('should use index as the broker item ID', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              index: 'index-id',
                              id: 'different-id',
                         }),
                    ],
                    'createBroker',
                    null
               );

               expect(result[0].id).toBe('index-id');
          });

          it('should fall back to id when index is missing', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              index: '',
                              id: 'broker-id',
                         }),
                    ],
                    'createBroker',
                    null
               );

               expect(result[0].id).toBe('broker-id');
          });

          it('should fall back to LoanBrokerID when index and id are missing for deduplication', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              index: '',
                              id: '',
                              LoanBrokerID: 'loan-broker-id',
                         }),
                    ],
                    'createBroker',
                    null
               );

               // The item is retained by the deduplication map, but its
               // displayed id is derived from index || id.
               expect(result.length).toBe(1);
               expect(result[0].id).toBe('');
          });

          it('should remove duplicate brokers', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              index: 'broker-1',
                              DebtMaximum: '100',
                         }),
                         makeBroker({
                              index: 'broker-1',
                              DebtMaximum: '200',
                         }),
                    ],
                    'createBroker',
                    null
               );

               expect(result.length).toBe(1);
               expect(result[0].detailFields?.find((field: any) => field.label === 'Debt Maximum')?.value).toBe('200');
          });

          it('should omit brokers without an identifier', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              index: '',
                              id: '',
                              LoanBrokerID: '',
                         }),
                    ],
                    'createBroker',
                    null
               );

               expect(result).toEqual([]);
          });

          it('should shorten long LoanBrokerIDs', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              LoanBrokerID: '12345678ABCDEFGH87654321',
                         }),
                    ],
                    'createBroker',
                    null
               );

               expect(result[0].label).toBe('Broker 12345678...87654321');
          });

          it('should not shorten LoanBrokerIDs of 16 characters or fewer', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              LoanBrokerID: '1234567890123456',
                         }),
                    ],
                    'createBroker',
                    null
               );

               expect(result[0].label).toBe('Broker 1234567890123456');
          });

          it('should shorten long VaultIDs', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              VaultID: '12345678ABCDEFGH87654321',
                         }),
                    ],
                    'createBroker',
                    null
               );

               expect(result[0].secondaryLabel).toContain('Vault: 12345678...87654321');
          });

          it('should not shorten VaultIDs of 16 characters or fewer', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              VaultID: '1234567890123456',
                         }),
                    ],
                    'createBroker',
                    null
               );

               expect(result[0].secondaryLabel).toContain('Vault: 1234567890123456');
          });

          it('should shorten long owner addresses', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              Owner: '12345678901234567890',
                         }),
                    ],
                    'createBroker',
                    null
               );

               expect(result[0].secondaryLabel).toContain('Owner: 123456...567890');
          });

          it('should fall back to Account when Owner is missing', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              Owner: '',
                              Account: 'rAccountFallback',
                         }),
                    ],
                    'createBroker',
                    null
               );

               expect(result[0].secondaryLabel).toContain('Owner: rAccountFallback');
          });

          it('should use empty values when broker identifiers and owner are missing', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              index: 'broker-1',
                              LoanBrokerID: '',
                              VaultID: '',
                              Owner: '',
                              Account: '',
                         }),
                    ],
                    'createBroker',
                    null
               );

               expect(result[0].label).toBe('Broker ');
               expect(result[0].secondaryLabel).toBe('Vault:  | Owner: ');
               expect(result[0].secondary).toBe('Broker ID: broker-1 • Vault:  • Owner: ');
          });

          it('should display N/A for missing management fee and cover minimum rate', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              ManagementFeeRate: null,
                              CoverRateMinimum: undefined,
                         }),
                    ],
                    'modifyBroker',
                    null
               );

               expect(result[0].detailFields?.find((field: any) => field.label === 'Management Fee')?.value).toBe('N/A');

               expect(result[0].detailFields?.find((field: any) => field.label === 'Cover Rate Minimum')?.value).toBe('N/A');
          });

          it('should format management fee and cover rates as percentages', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              ManagementFeeRate: 2500,
                              CoverRateMinimum: 12500,
                              CoverRateLiquidation: 15000,
                         }),
                    ],
                    'modifyBroker',
                    null
               );

               expect(result[0].detailFields?.find((field: any) => field.label === 'Management Fee')?.value).toBe('2.5%');

               expect(result[0].detailFields?.find((field: any) => field.label === 'Cover Rate Minimum')?.value).toBe('12.5%');

               expect(result[0].detailFields?.find((field: any) => field.label === 'Cover Rate Liquidation')?.value).toBe('15%');
          });

          it('should use N/A for a missing liquidation rate in modify details', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              CoverRateLiquidation: null,
                         }),
                    ],
                    'modifyBroker',
                    null
               );

               expect(result[0].detailFields?.find((field: any) => field.label === 'Cover Rate Liquidation')?.value).toBe('N/A');
          });

          it('should use zero defaults for missing debt and cover amounts', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              DebtMaximum: undefined,
                              DebtTotal: undefined,
                              CoverBalance: undefined,
                         }),
                    ],
                    'coverClawback',
                    null
               );

               expect(result[0].badge).toBe('0 cover');

               expect(result[0].detailFields?.find((field: any) => field.label === 'Current Debt Total')?.value).toBe('0');

               expect(result[0].detailFields?.find((field: any) => field.label === 'Current First-Loss Capital Balance')?.value).toBe('0');
          });

          it('should calculate minimum cover required for a valid debt total and cover rate', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              DebtTotal: '1000',
                              CoverRateMinimum: 10000,
                         }),
                    ],
                    'coverClawback',
                    null
               );

               expect(result[0].detailFields?.find((field: any) => field.label === 'Minimum Cover Required')?.value).toBe('100');
          });

          it('should calculate minimum cover required when the debt total is zero', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              DebtTotal: '0',
                              CoverRateMinimum: 10000,
                         }),
                    ],
                    'coverClawback',
                    null
               );

               expect(result[0].detailFields?.find((field: any) => field.label === 'Minimum Cover Required')?.value).toBe('0');
          });

          it('should use zero minimum cover required when the cover rate is null', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              DebtTotal: '1000',
                              CoverRateMinimum: null,
                         }),
                    ],
                    'coverClawback',
                    null
               );

               expect(result[0].detailFields?.find((field: any) => field.label === 'Minimum Cover Required')?.value).toBe('0');
          });

          it('should use zero minimum cover required when the debt total is invalid', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              DebtTotal: 'not-a-number',
                              CoverRateMinimum: 10000,
                         }),
                    ],
                    'coverClawback',
                    null
               );

               expect(result[0].detailFields?.find((field: any) => field.label === 'Minimum Cover Required')?.value).toBe('0');
          });

          it('should show clawback-specific detail fields', () => {
               const result = service.brokerItems([makeBroker()], 'coverClawback', null);

               expect(result[0].detailFields?.map((field: any) => field.label)).toEqual(['Loan Broker ID', 'Vault ID', 'Owner', 'Current First-Loss Capital Balance', 'Current Debt Total', 'Cover Rate Minimum', 'Minimum Cover Required']);
          });

          it('should show deposit-specific detail fields', () => {
               const result = service.brokerItems([makeBroker()], 'coverDeposit', null);

               expect(result[0].detailFields?.map((field: any) => field.label)).toEqual(['Loan Broker ID', 'Vault ID', 'Owner', 'Current First-Loss Capital Balance', 'Cover Rate Minimum', 'Minimum Cover Required']);
          });

          it('should show withdraw-specific detail fields', () => {
               const result = service.brokerItems([makeBroker()], 'coverWithdraw', null);

               expect(result[0].detailFields?.map((field: any) => field.label)).toEqual(['Loan Broker ID', 'Vault ID', 'Owner', 'Current First-Loss Capital Balance', 'Cover Rate Minimum', 'Minimum Cover Required']);
          });

          it('should show modify-specific detail fields', () => {
               const result = service.brokerItems([makeBroker()], 'modifyBroker', null);

               expect(result[0].detailFields?.map((field: any) => field.label)).toEqual(['Loan Broker ID', 'Vault ID', 'Owner', 'Management Fee', 'Debt Maximum', 'Cover Rate Minimum', 'Cover Rate Liquidation']);
          });

          it('should show default detail fields for create actions', () => {
               const result = service.brokerItems([makeBroker()], 'createBroker', null);

               expect(result[0].detailFields?.map((field: any) => field.label)).toEqual(['Loan Broker ID', 'Vault ID', 'Owner', 'Management Fee', 'Debt Maximum', 'Status']);

               expect(result[0].detailFields?.find((field: any) => field.label === 'Status')?.value).toBe('Active');
          });

          it('should show default detail fields for delete actions', () => {
               const result = service.brokerItems([makeBroker()], 'deleteBroker', null);

               expect(result[0].detailFields?.length).toBe(6);
               expect(result[0].detailFields?.[5].value).toBe('Active');
          });

          it('should show default detail fields for an unrecognized action', () => {
               const result = service.brokerItems([makeBroker()], 'unknown-action' as any, null);

               expect(result[0].detailFields?.length).toBe(6);
               expect(result[0].detailFields?.[5].value).toBe('Active');
          });

          it('should not filter brokers based on currentAddress', () => {
               const result = service.brokerItems(
                    [
                         makeBroker({
                              index: 'broker-1',
                              Owner: 'rOwnerOne',
                         }),
                         makeBroker({
                              index: 'broker-2',
                              id: 'broker-2',
                              LoanBrokerID: 'broker-2',
                              Owner: 'rOwnerTwo',
                         }),
                    ],
                    'createBroker',
                    'rOwnerOne'
               );

               expect(result.length).toBe(2);
          });
     });

     // ---------------------------------------------------------------------
     // getBrokerByIdFromLedger
     // ---------------------------------------------------------------------

     describe('getBrokerByIdFromLedger', () => {
          it('should return a mapped LoanBroker ledger entry', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'LoanBroker',
                              index: 'broker-index',
                              VaultID: 'vault-1',
                              DomainID: 'domain-1',
                              LoanBrokerID: 'loan-broker-id',
                              ManagementFeeRate: 1000,
                              DebtMaximum: '1000',
                              DebtTotal: '500',
                              CoverAvailable: '250',
                              CoverRateMinimum: 10000,
                              CoverRateLiquidation: 15000,
                              Owner: 'rBrokerOwner',
                              Account: 'rBrokerPseudoAccount',
                         },
                    },
               } as any);

               const result = await service.getBrokerByIdFromLedger(client, 'requested-broker-id');

               expect(result).toEqual(
                    jasmine.objectContaining({
                         tab: 'coverDeposit',
                         id: 'broker-index',
                         index: 'broker-index',
                         VaultID: 'vault-1',
                         DomainID: 'domain-1',
                         LoanBrokerID: 'loan-broker-id',
                         ManagementFeeRate: 1000,
                         DebtMaximum: '1000',
                         DebtTotal: '500',
                         CoverAvailable: '250',
                         CoverRateMinimum: 10000,
                         CoverRateLiquidation: 15000,
                         Owner: 'rBrokerOwner',
                         Account: 'rBrokerPseudoAccount',
                         display: 'Broker loan-bro...',
                    })
               );
          });

          it('should use the ledger owner rather than the broker pseudo-account', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'LoanBroker',
                              Account: 'rBrokerPseudoAccount',
                              Owner: 'rBrokerOwner',
                              VaultID: 'vault-id',
                         },
                    },
               } as any);

               const result = await service.getBrokerByIdFromLedger(client, 'broker-id');

               expect(result?.Owner).toBe('rBrokerOwner');
               expect(result?.Account).toBe('rBrokerPseudoAccount');
               expect(result?.id).toBe('broker-id');
          });

          it('should use node index as the broker ID when present', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'LoanBroker',
                              index: 'node-index',
                              LoanBrokerID: 'loan-broker-id',
                         },
                    },
               } as any);

               const result = await service.getBrokerByIdFromLedger(client, 'requested-id');

               expect(result?.id).toBe('node-index');
               expect(result?.index).toBe('node-index');
          });

          it('should fall back to node id when index is missing', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'LoanBroker',
                              id: 'node-id',
                         },
                    },
               } as any);

               const result = await service.getBrokerByIdFromLedger(client, 'requested-id');

               expect(result?.id).toBe('node-id');
               expect(result?.index).toBe('node-id');
          });

          it('should fall back to the requested broker ID when node identifiers are missing', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'LoanBroker',
                         },
                    },
               } as any);

               const result = await service.getBrokerByIdFromLedger(client, 'requested-id');

               expect(result?.id).toBe('requested-id');
               expect(result?.index).toBe('requested-id');
               expect(result?.LoanBrokerID).toBe('requested-id');
          });

          it('should fall back to node index for LoanBrokerID', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'LoanBroker',
                              index: 'node-index',
                         },
                    },
               } as any);

               const result = await service.getBrokerByIdFromLedger(client, 'requested-id');

               expect(result?.LoanBrokerID).toBe('node-index');
          });

          it('should decode Data from hexadecimal', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'LoanBroker',
                              Data: xrpl.convertStringToHex('Broker data'),
                         },
                    },
               } as any);

               const result = await service.getBrokerByIdFromLedger(client, 'broker-id');

               expect(result?.Data).toBe('Broker data');
          });

          it('should return an empty Data string when Data is missing', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'LoanBroker',
                         },
                    },
               } as any);

               const result = await service.getBrokerByIdFromLedger(client, 'broker-id');

               expect(result?.Data).toBe('');
          });

          it('should retain the original Data when decoding fails', async () => {
               const decodeSpy = spyOn(xrpl, 'convertHexToString').and.throwError('Invalid hex');

               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'LoanBroker',
                              Data: 'INVALID_HEX',
                         },
                    },
               } as any);

               const result = await service.getBrokerByIdFromLedger(client, 'broker-id');

               expect(result?.Data).toBe('INVALID_HEX');

               decodeSpy.and.callThrough();
          });

          it('should format missing DebtMaximum and DebtTotal as zero', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'LoanBroker',
                         },
                    },
               } as any);

               const result = await service.getBrokerByIdFromLedger(client, 'broker-id');

               expect(result?.DebtMaximum).toBe('0');
               expect(result?.DebtTotal).toBe('0');
          });

          it('should return null when the ledger entry is not a LoanBroker', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {
                         node: {
                              LedgerEntryType: 'Vault',
                         },
                    },
               } as any);

               const result = await service.getBrokerByIdFromLedger(client, 'not-a-broker');

               expect(result).toBeNull();
          });

          it('should return null when the node is missing', async () => {
               getBrokerInfoSpy.and.resolveTo({
                    result: {},
               } as any);

               const result = await service.getBrokerByIdFromLedger(client, 'broker-id');

               expect(result).toBeNull();
          });

          it('should return null when the result is missing', async () => {
               getBrokerInfoSpy.and.resolveTo({} as any);

               const result = await service.getBrokerByIdFromLedger(client, 'broker-id');

               expect(result).toBeNull();
          });

          it('should return null and log an error when the cache request rejects', async () => {
               const consoleSpy = spyOn(console, 'error');

               getBrokerInfoSpy.and.rejectWith(new Error('Ledger request failed'));

               const result = await service.getBrokerByIdFromLedger(client, 'broker-id');

               expect(result).toBeNull();
               expect(consoleSpy).toHaveBeenCalledWith('Failed to fetch broker from ledger:', jasmine.any(Error));
          });
     });

     // ---------------------------------------------------------------------
     // selectedBrokerItem
     // ---------------------------------------------------------------------

     describe('selectedBrokerItem', () => {
          const items = [
               {
                    id: 'broker-1',
                    label: 'Broker One',
               },
               {
                    id: 'broker-2',
                    label: 'Broker Two',
               },
          ] as any[];

          it('should return the matching selected broker item', () => {
               expect(service.selectedBrokerItem(items, 'broker-2')).toBe(items[1]);
          });

          it('should return null when the selected ID is null', () => {
               expect(service.selectedBrokerItem(items, null)).toBeNull();
          });

          it('should return null when the selected ID is empty', () => {
               expect(service.selectedBrokerItem(items, '')).toBeNull();
          });

          it('should return null when no item matches', () => {
               expect(service.selectedBrokerItem(items, 'missing')).toBeNull();
          });

          it('should return null when the items array is empty', () => {
               expect(service.selectedBrokerItem([], 'broker-1')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // getBrokerById
     // ---------------------------------------------------------------------

     describe('getBrokerById', () => {
          const brokers = [
               makeBroker({
                    id: 'broker-1',
                    index: 'broker-1',
               }),
               makeBroker({
                    id: 'broker-2',
                    index: 'broker-2',
               }),
          ];

          it('should return a broker matching its index', () => {
               expect(service.getBrokerById(brokers, 'broker-2')).toBe(brokers[1]);
          });

          it('should fall back to id when index is missing', () => {
               const brokerWithoutIndex = makeBroker({
                    index: '',
                    id: 'broker-id',
               });

               expect(service.getBrokerById([brokerWithoutIndex], 'broker-id')).toBe(brokerWithoutIndex);
          });

          it('should return null when no broker matches', () => {
               expect(service.getBrokerById(brokers, 'missing')).toBeNull();
          });

          it('should return null for an empty broker list', () => {
               expect(service.getBrokerById([], 'broker-1')).toBeNull();
          });
     });

     // ---------------------------------------------------------------------
     // validateVaultId
     // ---------------------------------------------------------------------

     describe('validateVaultId', () => {
          it('should reject an empty value', () => {
               expect(service.validateVaultId('')).toBeFalse();
          });

          it('should accept a 64-character lowercase hexadecimal value', () => {
               expect(service.validateVaultId('a'.repeat(64))).toBeTrue();
          });

          it('should accept a 64-character uppercase hexadecimal value', () => {
               expect(service.validateVaultId('A'.repeat(64))).toBeTrue();
          });

          it('should accept a mixed-case hexadecimal value', () => {
               expect(service.validateVaultId('aB'.repeat(32))).toBeTrue();
          });

          it('should reject a value shorter than 64 characters', () => {
               expect(service.validateVaultId('a'.repeat(63))).toBeFalse();
          });

          it('should reject a value longer than 64 characters', () => {
               expect(service.validateVaultId('a'.repeat(65))).toBeFalse();
          });

          it('should reject non-hexadecimal characters', () => {
               expect(service.validateVaultId('g'.repeat(64))).toBeFalse();
          });

          it('should reject a hexadecimal value containing spaces', () => {
               expect(service.validateVaultId(`${'a'.repeat(63)} `)).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // validateBrokerId
     // ---------------------------------------------------------------------

     describe('validateBrokerId', () => {
          it('should accept an empty value because broker ID is optional', () => {
               expect(service.validateBrokerId('')).toBeTrue();
          });

          it('should accept a 64-character lowercase hexadecimal value', () => {
               expect(service.validateBrokerId('a'.repeat(64))).toBeTrue();
          });

          it('should accept a 64-character uppercase hexadecimal value', () => {
               expect(service.validateBrokerId('A'.repeat(64))).toBeTrue();
          });

          it('should reject a value shorter than 64 characters', () => {
               expect(service.validateBrokerId('a'.repeat(63))).toBeFalse();
          });

          it('should reject a value longer than 64 characters', () => {
               expect(service.validateBrokerId('a'.repeat(65))).toBeFalse();
          });

          it('should reject non-hexadecimal characters', () => {
               expect(service.validateBrokerId('z'.repeat(64))).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // validateData
     // ---------------------------------------------------------------------

     describe('validateData', () => {
          it('should accept an empty value', () => {
               expect(service.validateData('')).toBeTrue();
          });

          it('should accept data within the maximum byte length', () => {
               expect(service.validateData('a'.repeat(MAX_DATA_LENGTH))).toBeTrue();
          });

          it('should reject data exceeding the maximum byte length', () => {
               expect(service.validateData('a'.repeat(MAX_DATA_LENGTH + 1))).toBeFalse();
          });

          it('should validate the hexadecimal byte length of multibyte text', () => {
               const value = 'é'.repeat(Math.floor(MAX_DATA_LENGTH / 2));

               expect(service.validateData(value)).toBeTrue();
          });

          it('should reject data when hexadecimal conversion throws', () => {
               const convertSpy = spyOn(xrpl, 'convertStringToHex').and.throwError('Conversion failed');

               expect(service.validateData('some data')).toBeFalse();

               convertSpy.and.callThrough();
          });
     });

     // ---------------------------------------------------------------------
     // validateManagementFeeRate
     // ---------------------------------------------------------------------

     describe('validateManagementFeeRate', () => {
          it('should accept null', () => {
               expect(service.validateManagementFeeRate(null)).toBeTrue();
          });

          it('should accept undefined at runtime', () => {
               expect(service.validateManagementFeeRate(undefined as any)).toBeTrue();
          });

          it('should accept zero', () => {
               expect(service.validateManagementFeeRate(0)).toBeTrue();
          });

          it('should accept the maximum management fee rate', () => {
               expect(service.validateManagementFeeRate(MAX_MANAGEMENT_FEE_RATE)).toBeTrue();
          });

          it('should accept a value within the allowed range', () => {
               expect(service.validateManagementFeeRate(MAX_MANAGEMENT_FEE_RATE / 2)).toBeTrue();
          });

          it('should reject a negative management fee rate', () => {
               expect(service.validateManagementFeeRate(-1)).toBeFalse();
          });

          it('should reject a value above the maximum', () => {
               expect(service.validateManagementFeeRate(MAX_MANAGEMENT_FEE_RATE + 1)).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // validateDebtMaximum
     // ---------------------------------------------------------------------

     describe('validateDebtMaximum', () => {
          it('should accept an empty value', () => {
               expect(service.validateDebtMaximum('')).toBeTrue();
          });

          it('should accept zero', () => {
               expect(service.validateDebtMaximum('0')).toBeTrue();
          });

          it('should accept a positive integer', () => {
               expect(service.validateDebtMaximum('1000')).toBeTrue();
          });

          it('should accept a positive decimal', () => {
               expect(service.validateDebtMaximum('100.25')).toBeTrue();
          });

          it('should accept a very small positive decimal', () => {
               expect(service.validateDebtMaximum('0.000001')).toBeTrue();
          });

          it('should reject a negative integer', () => {
               expect(service.validateDebtMaximum('-1')).toBeFalse();
          });

          it('should reject a negative decimal', () => {
               expect(service.validateDebtMaximum('-10.5')).toBeFalse();
          });

          it('should reject nonnumeric text', () => {
               expect(service.validateDebtMaximum('abc')).toBeFalse();
          });

          it('should reject a value containing invalid numeric characters', () => {
               expect(service.validateDebtMaximum('10abc')).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // validateCoverRate
     // ---------------------------------------------------------------------

     describe('validateCoverRate', () => {
          it('should accept null', () => {
               expect(service.validateCoverRate(null)).toBeTrue();
          });

          it('should accept undefined at runtime', () => {
               expect(service.validateCoverRate(undefined as any)).toBeTrue();
          });

          it('should accept zero', () => {
               expect(service.validateCoverRate(0)).toBeTrue();
          });

          it('should accept the maximum cover rate', () => {
               expect(service.validateCoverRate(MAX_COVER_RATE_MINIMUM)).toBeTrue();
          });

          it('should accept a value within the allowed range', () => {
               expect(service.validateCoverRate(MAX_COVER_RATE_MINIMUM / 2)).toBeTrue();
          });

          it('should reject a negative cover rate', () => {
               expect(service.validateCoverRate(-1)).toBeFalse();
          });

          it('should reject a value above the maximum', () => {
               expect(service.validateCoverRate(MAX_COVER_RATE_MINIMUM + 1)).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // validateCoverRatePair
     // ---------------------------------------------------------------------

     describe('validateCoverRatePair', () => {
          it('should accept two zero rates', () => {
               expect(service.validateCoverRatePair(0, 0)).toBeTrue();
          });

          it('should accept two null rates', () => {
               expect(service.validateCoverRatePair(null, null)).toBeTrue();
          });

          it('should accept two undefined rates', () => {
               expect(service.validateCoverRatePair(undefined as any, undefined as any)).toBeTrue();
          });

          it('should accept a null minimum and zero liquidation rate', () => {
               expect(service.validateCoverRatePair(null, 0)).toBeTrue();
          });

          it('should accept a zero minimum and null liquidation rate', () => {
               expect(service.validateCoverRatePair(0, null)).toBeTrue();
          });

          it('should accept two nonzero rates', () => {
               expect(service.validateCoverRatePair(10000, 15000)).toBeTrue();
          });

          it('should accept two negative nonzero rates according to the pair-only rule', () => {
               expect(service.validateCoverRatePair(-1, -2)).toBeTrue();
          });

          it('should reject a zero minimum with a nonzero liquidation rate', () => {
               expect(service.validateCoverRatePair(0, 10000)).toBeFalse();
          });

          it('should reject a nonzero minimum with a zero liquidation rate', () => {
               expect(service.validateCoverRatePair(10000, 0)).toBeFalse();
          });

          it('should reject a null minimum with a nonzero liquidation rate', () => {
               expect(service.validateCoverRatePair(null, 10000)).toBeFalse();
          });

          it('should reject a nonzero minimum with a null liquidation rate', () => {
               expect(service.validateCoverRatePair(10000, null)).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Button labels
     // ---------------------------------------------------------------------

     describe('button labels', () => {
          it('should display the default create broker label while idle', () => {
               currentStep.set('idle');

               expect(service.createBrokerButtonLabel()).toBe('Create Loan Broker');
          });

          it('should display the default create broker label while waiting for validation', () => {
               currentStep.set('waiting_validation');

               expect(service.createBrokerButtonLabel()).toBe('Create Loan Broker');
          });

          it('should display the transaction step message for create while processing', () => {
               currentStep.set('signing');

               expect(service.createBrokerButtonLabel()).toBe('Processing transaction...');
          });

          it('should display the default modify broker label while idle', () => {
               currentStep.set('idle');

               expect(service.modifyBrokerButtonLabel()).toBe('Modify Loan Broker');
          });

          it('should display the default modify broker label while waiting for validation', () => {
               currentStep.set('waiting_validation');

               expect(service.modifyBrokerButtonLabel()).toBe('Modify Loan Broker');
          });

          it('should display the transaction step message for modify while processing', () => {
               currentStep.set('submitting');

               expect(service.modifyBrokerButtonLabel()).toBe('Processing transaction...');
          });

          it('should display the default delete broker label while idle', () => {
               currentStep.set('idle');

               expect(service.deleteBrokerButtonLabel()).toBe('Delete Loan Broker');
          });

          it('should display the default delete broker label while waiting for validation', () => {
               currentStep.set('waiting_validation');

               expect(service.deleteBrokerButtonLabel()).toBe('Delete Loan Broker');
          });

          it('should display the transaction step message for delete while processing', () => {
               currentStep.set('waiting_validation');
               stepMessage.set('Waiting for wallet...');

               currentStep.set('waiting_for_wallet_creation');

               expect(service.deleteBrokerButtonLabel()).toBe('Waiting for wallet...');
          });

          it('should display the default withdraw cover label while idle', () => {
               currentStep.set('idle');

               expect(service.coverWithdrawButtonLabel()).toBe('Withdraw Cover');
          });

          it('should display the default withdraw cover label while waiting for validation', () => {
               currentStep.set('waiting_validation');

               expect(service.coverWithdrawButtonLabel()).toBe('Withdraw Cover');
          });

          it('should display the transaction step message for withdraw while processing', () => {
               currentStep.set('submitting');
               stepMessage.set('Submitting withdrawal...');

               expect(service.coverWithdrawButtonLabel()).toBe('Submitting withdrawal...');
          });

          it('should display the default deposit cover label while idle', () => {
               currentStep.set('idle');

               expect(service.coverDepositButtonLabel()).toBe('Deposit Cover');
          });

          it('should display the default deposit cover label while waiting for validation', () => {
               currentStep.set('waiting_validation');

               expect(service.coverDepositButtonLabel()).toBe('Deposit Cover');
          });

          it('should display the transaction step message for deposit while processing', () => {
               currentStep.set('signing');
               stepMessage.set('Signing deposit...');

               expect(service.coverDepositButtonLabel()).toBe('Signing deposit...');
          });

          it('should display the default clawback cover label while idle', () => {
               currentStep.set('idle');

               expect(service.coverClawbackButtonLabel()).toBe('Clawback Cover');
          });

          it('should display the default clawback cover label while waiting for validation', () => {
               currentStep.set('waiting_validation');

               expect(service.coverClawbackButtonLabel()).toBe('Clawback Cover');
          });

          it('should display the transaction step message for clawback while processing', () => {
               currentStep.set('finalizing');
               stepMessage.set('Finalizing clawback...');

               expect(service.coverClawbackButtonLabel()).toBe('Finalizing clawback...');
          });

          it('should update button labels reactively when the transaction step changes', () => {
               currentStep.set('idle');

               expect(service.createBrokerButtonLabel()).toBe('Create Loan Broker');

               currentStep.set('signing');

               expect(service.createBrokerButtonLabel()).toBe('Processing transaction...');

               stepMessage.set('Validating transaction...');

               expect(service.createBrokerButtonLabel()).toBe('Validating transaction...');

               currentStep.set('waiting_validation');

               expect(service.createBrokerButtonLabel()).toBe('Create Loan Broker');
          });

          it('should update all processing labels when the step message changes', () => {
               currentStep.set('submitting');
               stepMessage.set('Submitting...');

               expect(service.createBrokerButtonLabel()).toBe('Submitting...');
               expect(service.modifyBrokerButtonLabel()).toBe('Submitting...');
               expect(service.deleteBrokerButtonLabel()).toBe('Submitting...');
               expect(service.coverWithdrawButtonLabel()).toBe('Submitting...');
               expect(service.coverDepositButtonLabel()).toBe('Submitting...');
               expect(service.coverClawbackButtonLabel()).toBe('Submitting...');

               stepMessage.set('Waiting for ledger validation...');

               expect(service.createBrokerButtonLabel()).toBe('Waiting for ledger validation...');
               expect(service.modifyBrokerButtonLabel()).toBe('Waiting for ledger validation...');
               expect(service.deleteBrokerButtonLabel()).toBe('Waiting for ledger validation...');
               expect(service.coverWithdrawButtonLabel()).toBe('Waiting for ledger validation...');
               expect(service.coverDepositButtonLabel()).toBe('Waiting for ledger validation...');
               expect(service.coverClawbackButtonLabel()).toBe('Waiting for ledger validation...');
          });
     });
});
