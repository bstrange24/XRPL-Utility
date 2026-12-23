import { TestBed } from '@angular/core/testing';
import { AcccountDataService } from './acccount-data.service';
import { XrplTransactionService } from '../xrpl-transactions/xrpl-transaction.service';
import { UtilsService } from '../utils/util-service/utils.service';
import { StorageService } from '../shared/local-storage/storage.service';
import { TransactionUiService } from '../transaction-ui/transaction-ui.service';
import { DownloadUtilService } from '../utils/download-util/download-util.service';
import { CopyUtilService } from '../utils/copy-util/copy-util.service';
import { WalletManagerService } from '../wallets/manager/wallet-manager.service';
import { ToastService } from '../utils/toast/toast.service';
import { TrustlineCurrencyService } from '../trustlines/trustline-currency/trustline-currency.service';
import { AccountConfiguratorStoreService } from '../account-configurator/account-configurator-store/account-configurator-store.service';
import { XrplTxOptionsStore } from '../../components/shared/stores/xrpl-tx-options.store';
import { CreateNftStoreService } from '../nft/nft-store/nft-store.service';
import * as xrpl from 'xrpl';

describe('AcccountDataService', () => {
     let service: AcccountDataService;

     let utilsServiceMock: jasmine.SpyObj<UtilsService>;
     let storageServiceMock: jasmine.SpyObj<StorageService>;
     let accountConfiguratorStoreMock: jasmine.SpyObj<any>;
     let createNftStoreMock: jasmine.SpyObj<any>;
     let xrplTxOptionsStoreMock: jasmine.SpyObj<any>;

     const mockWallet = {
          classicAddress: 'rTestWallet',
          address: 'rTestWallet',
     } as xrpl.Wallet;

     const mockAccountInfo = {
          result: {
               account_data: {
                    RegularKey: 'rRegularKey',
                    Account: 'rTestWallet',
                    TickSize: 10,
                    TransferRate: 1_000_000_000,
                    Domain: '6578616D706C652E636F6D',
                    MessageKey: 'messageKey123',
                    NFTokenMinter: 'rNFTMinter',
               },
               account_flags: {},
          },
     };

     const mockAccountObjects = {
          result: {
               account_objects: [
                    {
                         LedgerEntryType: 'DepositPreauth',
                         Authorize: 'rPreauth1',
                         index: 'idx1',
                         LedgerIndex: '1',
                    },
                    {
                         LedgerEntryType: 'DepositPreauth',
                         Authorize: 'rPreauth2',
                         index: 'idx2',
                         LedgerIndex: '2',
                    },
                    {
                         LedgerEntryType: 'DepositPreauth',
                         index: 'idx3',
                         LedgerIndex: '3',
                    },
                    {
                         LedgerEntryType: 'SignerList',
                         Authorize: 'rNotPreauth',
                         index: 'idx4',
                         LedgerIndex: '4',
                    },
               ],
          },
          id: 1,
          type: 'response',
     } as any;

     beforeEach(() => {
          utilsServiceMock = jasmine.createSpyObj<UtilsService>('UtilsService', ['getAccountTickets', 'checkForSignerAccounts', 'setRegularKeyProperties', 'decodeHex']);

          utilsServiceMock.getAccountTickets.and.returnValue(['1', '2', '3']);
          utilsServiceMock.checkForSignerAccounts.and.returnValue({
               signerAccounts: ['rSigner1~1', 'rSigner2~2'],
               signerQuorum: 2,
          });
          utilsServiceMock.setRegularKeyProperties.and.returnValue({
               regularKeyAddress: 'rRegularKey',
               regularKeySeed: 'seed123',
          });
          utilsServiceMock.decodeHex.and.returnValue('example.com');

          storageServiceMock = jasmine.createSpyObj<StorageService>('StorageService', ['get', 'set', 'removeValue']);
          storageServiceMock.get.and.returnValue([
               {
                    Account: 'rSigner1',
                    seed: 'seed1',
                    SignerWeight: 1,
               },
          ]);

          accountConfiguratorStoreMock = jasmine.createSpyObj<any>('AccountConfiguratorStoreService', ['setField']);

          createNftStoreMock = jasmine.createSpyObj<any>('CreateNftStoreService', ['setField']);

          xrplTxOptionsStoreMock = jasmine.createSpyObj<any>('XrplTxOptionsStore', ['setField']);

          TestBed.configureTestingModule({
               providers: [
                    AcccountDataService,
                    { provide: UtilsService, useValue: utilsServiceMock },
                    { provide: StorageService, useValue: storageServiceMock },
                    { provide: WalletManagerService, useValue: {} },
                    { provide: TransactionUiService, useValue: {} },
                    { provide: DownloadUtilService, useValue: {} },
                    { provide: CopyUtilService, useValue: {} },
                    { provide: ToastService, useValue: {} },
                    { provide: TrustlineCurrencyService, useValue: {} },
                    { provide: XrplTransactionService, useValue: {} },
                    {
                         provide: AccountConfiguratorStoreService,
                         useValue: accountConfiguratorStoreMock,
                    },
                    { provide: CreateNftStoreService, useValue: createNftStoreMock },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStoreMock },
               ],
          });

          service = TestBed.inject(AcccountDataService);
     });

     afterEach(() => {
          TestBed.resetTestingModule();
     });

     it('should create', () => {
          expect(service).toBeTruthy();
     });

     describe('hasSignerList', () => {
          it('should default to false', () => {
               expect(service.hasSignerList()).toBeFalse();
          });

          it('should be settable', () => {
               service.hasSignerList.set(true);
               expect(service.hasSignerList()).toBeTrue();
          });
     });

     describe('refreshUiState', () => {
          it('should populate tickets and signer configuration', () => {
               service.refreshUiState(mockWallet, mockAccountInfo, mockAccountObjects);

               expect(xrplTxOptionsStoreMock.setField).toHaveBeenCalledWith('ticketArray', [1, 2, 3]);
               expect(utilsServiceMock.checkForSignerAccounts).toHaveBeenCalledWith(mockAccountObjects);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('signerQuorum', 2);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('multiSigningEnabled', true);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('regularKeySigningEnabled', true);
          });

          it('should configure signers when signer accounts exist', () => {
               service.refreshUiState(mockWallet, mockAccountInfo, mockAccountObjects);

               expect(storageServiceMock.get).toHaveBeenCalledWith('rTestWalletsignerEntries');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('signers', [
                    {
                         Account: 'rSigner1',
                         seed: 'seed1',
                         SignerWeight: 1,
                    },
                    {
                         Account: 'rSigner2',
                         seed: '',
                         SignerWeight: 2,
                    },
               ]);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('multiSignAddress', 'rSigner1,\nrSigner2');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('multiSignSeeds', 'seed1,\n');
          });

          it('should use empty tickets and default signer values when account objects are missing', () => {
               service.refreshUiState(mockWallet, mockAccountInfo, undefined);

               expect(xrplTxOptionsStoreMock.setField).toHaveBeenCalledWith('ticketArray', []);
               expect(utilsServiceMock.checkForSignerAccounts).not.toHaveBeenCalled();
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('signerQuorum', 1);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('multiSigningEnabled', false);
          });

          it('should clear signer configuration when no signer accounts are found', () => {
               utilsServiceMock.checkForSignerAccounts.and.returnValue({
                    signerAccounts: [],
                    signerQuorum: 3,
               });

               service.refreshUiState(mockWallet, mockAccountInfo, mockAccountObjects);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('multiSigningEnabled', false);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('signerQuorum', 1);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('signers', [{ Account: '', seed: '', SignerWeight: 1 }]);
               expect(storageServiceMock.removeValue).toHaveBeenCalledWith('signerEntries');
          });

          it('should handle an undefined signerAccounts result', () => {
               utilsServiceMock.checkForSignerAccounts.and.returnValue({
                    signerAccounts: undefined as any,
                    signerQuorum: 0,
               });

               service.refreshUiState(mockWallet, mockAccountInfo, mockAccountObjects);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('multiSigningEnabled', false);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('signers', [{ Account: '', seed: '', SignerWeight: 1 }]);
          });
     });

     describe('refreshUiStateAccountConfigure', () => {
          it('should refresh regular key, deposit auth, NFT minter, and metadata', () => {
               service.refreshUiStateAccountConfigure(mockWallet, {
                    accountInfo: mockAccountInfo,
                    accountObjects: mockAccountObjects,
               });

               expect(utilsServiceMock.setRegularKeyProperties).toHaveBeenCalledWith('rRegularKey', 'rTestWallet');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('depositAuthEnabled', true);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('nfTokenMinterAddress', 'rNFTMinter');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isUpdateMetaData', true);
          });

          it('should handle missing account data and missing account objects', () => {
               service.refreshUiStateAccountConfigure(mockWallet, {
                    accountInfo: null,
                    accountObjects: undefined,
               });

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('regularKeySigningEnabled', false);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('depositAuthEnabled', false);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isNFTokenMinterEnabled', false);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isUpdateMetaData', false);
          });

          it('should handle an accountInfo without account_data', () => {
               service.refreshUiStateAccountConfigure(mockWallet, {
                    accountInfo: { result: {} },
                    accountObjects: { result: { account_objects: [] } },
               });

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('regularKeyAddress', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('depositAuthEnabled', false);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isUpdateMetaData', false);
          });
     });

     describe('setRegularKeyProperties', () => {
          it('should populate regular key fields when account data contains a RegularKey', () => {
               service.setRegularKeyProperties(mockAccountInfo);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('regularKeySigningEnabled', true);
               expect(utilsServiceMock.setRegularKeyProperties).toHaveBeenCalledWith('rRegularKey', 'rTestWallet');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('regularKeyAddress', 'rRegularKey');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('regularKeySeed', 'seed123');
          });

          it('should disable regular key signing when RegularKey is absent', () => {
               service.setRegularKeyProperties({
                    result: {
                         account_data: {
                              Account: 'rTestWallet',
                         },
                    },
               });

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('regularKeySigningEnabled', false);
               expect(utilsServiceMock.setRegularKeyProperties).toHaveBeenCalledWith(undefined, 'rTestWallet');
          });

          it('should use empty fallback values when utility returns undefined', () => {
               utilsServiceMock.setRegularKeyProperties.and.returnValue(undefined as any);

               service.setRegularKeyProperties(mockAccountInfo);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('regularKeyAddress', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('regularKeySeed', '');
          });

          it('should clear regular key fields when account data is missing', () => {
               service.setRegularKeyProperties(null);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('regularKeySigningEnabled', false);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('regularKeyAddress', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('regularKeySeed', '');
               expect(utilsServiceMock.setRegularKeyProperties).not.toHaveBeenCalled();
          });

          it('should handle an accountInfo object without a result', () => {
               service.setRegularKeyProperties({});

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('regularKeySigningEnabled', false);
          });
     });

     describe('setupMultiSignersConfiguration', () => {
          it('should use stored entries when no signer accounts are supplied', () => {
               service.setupMultiSignersConfiguration(mockWallet);

               expect(storageServiceMock.get).toHaveBeenCalledWith('rTestWalletsignerEntries');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('signers', [{ Account: 'rSigner1', seed: 'seed1', SignerWeight: 1 }]);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('multiSignAddress', 'rSigner1');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('multiSignSeeds', 'seed1');
          });

          it('should parse signer accounts and retain matching stored seeds', () => {
               service.setupMultiSignersConfiguration(mockWallet, ['rSigner1~3', 'rSigner2~5']);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('signers', [
                    {
                         Account: 'rSigner1',
                         seed: 'seed1',
                         SignerWeight: 3,
                    },
                    {
                         Account: 'rSigner2',
                         seed: '',
                         SignerWeight: 5,
                    },
               ]);
          });

          it('should fall back to stored signer weight when parsed weight is zero', () => {
               storageServiceMock.get.and.returnValue([
                    {
                         Account: 'rSigner1',
                         seed: 'seed1',
                         SignerWeight: 4,
                    },
               ]);

               service.setupMultiSignersConfiguration(mockWallet, ['rSigner1~0']);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('signers', [
                    {
                         Account: 'rSigner1',
                         seed: 'seed1',
                         SignerWeight: 4,
                    },
               ]);
          });

          it('should default signer weight to one when neither parsed nor stored weight exists', () => {
               storageServiceMock.get.and.returnValue([]);

               service.setupMultiSignersConfiguration(mockWallet, ['rSigner1~invalid']);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('signers', [
                    {
                         Account: 'rSigner1',
                         seed: '',
                         SignerWeight: 1,
                    },
               ]);
          });

          it('should handle missing stored entries', () => {
               storageServiceMock.get.and.returnValue(null as any);

               service.setupMultiSignersConfiguration(mockWallet);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('signers', []);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('multiSignAddress', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('multiSignSeeds', '');
          });
     });

     describe('clearMultiSignersConfiguration', () => {
          it('should reset signer state and remove stored entries', () => {
               service.clearMultiSignersConfiguration();

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('signerQuorum', 1);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('signers', [{ Account: '', seed: '', SignerWeight: 1 }]);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('multiSignAddress', 'No Multi-Sign address configured for account');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('multiSignSeeds', '');
               expect(storageServiceMock.removeValue).toHaveBeenCalledWith('signerEntries');
          });
     });

     describe('findDepositPreauthObjects', () => {
          it('should return only DepositPreauth entries with an Authorize account', () => {
               expect(service.findDepositPreauthObjects(mockAccountObjects)).toEqual(['rPreauth1', 'rPreauth2']);
          });

          it('should return an empty array when account_objects is empty', () => {
               expect(
                    service.findDepositPreauthObjects({
                         result: { account_objects: [] },
                    } as any)
               ).toEqual([]);
          });

          it('should return an empty array when account_objects is null', () => {
               expect(
                    service.findDepositPreauthObjects({
                         result: { account_objects: null },
                    } as any)
               ).toEqual([]);
          });

          it('should return an empty array when account_objects is missing', () => {
               expect(
                    service.findDepositPreauthObjects({
                         result: {},
                    } as any)
               ).toEqual([]);
          });

          it('should return an empty array when result is missing', () => {
               expect(service.findDepositPreauthObjects({} as any)).toEqual([]);
          });

          it('should ignore entries with an empty Authorize value', () => {
               expect(
                    service.findDepositPreauthObjects({
                         result: {
                              account_objects: [
                                   {
                                        LedgerEntryType: 'DepositPreauth',
                                        Authorize: '',
                                   },
                                   {
                                        LedgerEntryType: 'DepositPreauth',
                                   },
                              ],
                         },
                    } as any)
               ).toEqual([]);
          });
     });

     describe('findDepositPreauthCredentials', () => {
          it('should attach matching credential subjects to DepositPreauth credentials', () => {
               expect(
                    service.findDepositPreauthCredentials({
                         result: {
                              account_objects: [
                                   {
                                        LedgerEntryType: 'Credential',
                                        Issuer: 'rIssuer1',
                                        CredentialType: '4445504F31',
                                        Subject: 'rSubject1',
                                   },
                                   {
                                        LedgerEntryType: 'Credential',
                                        Issuer: 'rIssuer1',
                                        CredentialType: '4445504F31',
                                        Subject: 'rSubject2',
                                   },
                                   {
                                        LedgerEntryType: 'DepositPreauth',
                                        AuthorizeCredentials: [
                                             { Credential: { Issuer: 'rIssuer1', CredentialType: '4445504F31' } },
                                        ],
                                   },
                              ],
                         },
                    } as any)
               ).toEqual([{
                    Credential: { Issuer: 'rIssuer1', CredentialType: '4445504F31' },
                    Subjects: ['rSubject1', 'rSubject2'],
               }]);
          });
          it('should return unique credential objects from DepositPreauth ledger entries', () => {
               const credentials = [
                    { Credential: { Issuer: 'rIssuer1', CredentialType: '4B594300' } },
                    { Credential: { Issuer: 'rIssuer1', CredentialType: '4B594300' } },
               ];

               expect(
                    service.findDepositPreauthCredentials({
                         result: {
                              account_objects: [
                                   { LedgerEntryType: 'DepositPreauth', AuthorizeCredentials: credentials },
                              ],
                         },
                    } as any)
               ).toEqual([{ Credential: { Issuer: 'rIssuer1', CredentialType: '4B594300' } }]);
          });

          it('should ignore non-credential DepositPreauth entries', () => {
               expect(
                    service.findDepositPreauthCredentials({
                         result: {
                              account_objects: [
                                   { LedgerEntryType: 'DepositPreauth', Authorize: 'rPreauth1' },
                              ],
                         },
                    } as any)
               ).toEqual([]);
          });
     });

     describe('setDepositAuthProperties', () => {
          it('should keep one address row visible for credential-only preauthorization', () => {
               service.setDepositAuthProperties(true, [], true);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('depositAuthAddresses', [{ account: '' }]);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('depositAuthEnabled', true);
          });

          it('should enable deposit authorization when preauthorized accounts exist', () => {
               service.setDepositAuthProperties(true, ['rPreauth1', 'rPreauth2']);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('depositAuthAddresses', [{ account: 'rPreauth1' }, { account: 'rPreauth2' }]);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isdepositAuthAddress', true);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('depositAuthEnabled', true);
               expect(storageServiceMock.removeValue).not.toHaveBeenCalled();
          });

          it('should reset deposit authorization when no preauthorized accounts exist', () => {
               service.setDepositAuthProperties(false, []);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('depositAuthAddresses', [{ account: '' }]);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isdepositAuthAddress', false);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('depositAuthEnabled', false);
               expect(storageServiceMock.removeValue).toHaveBeenCalledWith('depositAuthEntries');
          });

          it('should reset deposit authorization when the account list is empty', () => {
               service.setDepositAuthProperties(false, ['']);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('depositAuthEnabled', false);
          });
     });

     describe('setNfTokenMinterProperties', () => {
          it('should configure the NFT minter in both stores', () => {
               service.setNfTokenMinterProperties('rNFTMinter');

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isAuthorizedNFTokenMinter', false);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isNFTokenMinterEnabled', true);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('nfTokenMinterAddress', 'rNFTMinter');
               expect(createNftStoreMock.setField).toHaveBeenCalledWith('nfTokenMinterAddress', 'rNFTMinter');
          });

          it('should clear the NFT minter when the address is undefined', () => {
               service.setNfTokenMinterProperties(undefined);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isAuthorizedNFTokenMinter', false);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isNFTokenMinterEnabled', false);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('nfTokenMinterAddress', '');
               expect(createNftStoreMock.setField).not.toHaveBeenCalled();
          });

          it('should clear the NFT minter when the address is empty', () => {
               service.setNfTokenMinterProperties('');

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isNFTokenMinterEnabled', false);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('nfTokenMinterAddress', '');
          });
     });

     describe('refreshUiAccountMetaData', () => {
          it('should clear old metadata and populate fields when metadata exists', () => {
               service.refreshUiAccountMetaData(mockAccountInfo.result.account_data);

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('tickSize', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isUpdateMetaData', true);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('tickSize', 10);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('domain', 'example.com');
          });

          it('should mark metadata as not updated when no metadata exists', () => {
               service.refreshUiAccountMetaData({});

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('tickSize', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('transferRate', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('domain', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isMessageKey', false);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isUpdateMetaData', false);
          });

          it('should recognize TickSize as metadata by itself', () => {
               service.refreshUiAccountMetaData({ TickSize: 5 });

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isUpdateMetaData', true);
          });

          it('should recognize TransferRate as metadata by itself', () => {
               service.refreshUiAccountMetaData({ TransferRate: 1_100_000_000 });

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isUpdateMetaData', true);
          });

          it('should recognize Domain as metadata by itself', () => {
               service.refreshUiAccountMetaData({ Domain: '6578616D706C652E636F6D' });

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isUpdateMetaData', true);
          });

          it('should recognize MessageKey as metadata by itself', () => {
               service.refreshUiAccountMetaData({ MessageKey: 'messageKey' });

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isUpdateMetaData', true);
          });
     });

     describe('refreshUiIAccountMetaData', () => {
          it('should convert and populate all metadata fields', async () => {
               await service.refreshUiIAccountMetaData({
                    TickSize: 10,
                    TransferRate: 1_000_000_000,
                    Domain: '6578616D706C652E636F6D',
                    MessageKey: 'messageKey123',
               });

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('tickSize', 10);
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('transferRate', '0.000');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('domain', 'example.com');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isMessageKey', true);
               expect(utilsServiceMock.decodeHex).toHaveBeenCalledWith('6578616D706C652E636F6D');
          });

          it('should convert a nonzero transfer rate into a percentage', async () => {
               await service.refreshUiIAccountMetaData({
                    TransferRate: 1_100_000_000,
               });

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('transferRate', '10.000');
          });

          it('should use empty strings for absent or zero numeric metadata', async () => {
               await service.refreshUiIAccountMetaData({
                    TickSize: 0,
                    TransferRate: 0,
               });

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('tickSize', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('transferRate', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('domain', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isMessageKey', false);
               expect(utilsServiceMock.decodeHex).not.toHaveBeenCalled();
          });

          it('should use empty values when all metadata properties are undefined', async () => {
               await service.refreshUiIAccountMetaData({});

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('tickSize', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('transferRate', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('domain', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isMessageKey', false);
          });

          it('should not decode the domain when it is absent', async () => {
               await service.refreshUiIAccountMetaData({
                    TickSize: 5,
                    MessageKey: '',
               });

               expect(utilsServiceMock.decodeHex).not.toHaveBeenCalled();
          });
     });

     describe('clearUiIAccountMetaData', () => {
          it('should clear all metadata fields', () => {
               service.clearUiIAccountMetaData();

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('tickSize', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('transferRate', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('domain', '');
               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('isMessageKey', false);
          });
     });
});
