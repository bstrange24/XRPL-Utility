import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import * as xrpl from 'xrpl';

import { MptTransactionViewModelService } from './mpt-transaction-view-model.service';
import { ChecksStoreService } from '../../checks/checks-store/checks-store.service';
import { CheckUtilService } from '../../checks/checks-util/check-util.service';
import { CurrencyStoreService } from '../../currency/currency-store/currency-store.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../trustlines/trustline-currency/trustline-currency.service';
import { TrustlineStoreService } from '../../trustlines/trustline-store/trustline-store.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { MptUtilService } from '../mpt-util/mpt-util.service';
import { MptStoreService } from '../mpt-store/mpt-store.service';

describe('MptTransactionViewModelService', () => {
     let service: MptTransactionViewModelService;
     let mockWalletManagerService: any;
     let mockTxUiService: any;
     let mockMptUtilService: any;
     let mockMptStoreService: any;
     let mockChecksStoreService: any;
     let mockCheckUtilService: any;
     let mockCurrencyStoreService: any;
     let mockTrustlineCurrencyService: any;
     let mockTrustlineStoreService: any;
     let mockUtilsService: any;

     // Writable signals for the store mock
     let mptIssuanceIdSignal: any;
     let existingMptsSignal: any;
     let metaDataSignal: any;
     let xls89TemplateSignal: any;

     const mockWallet = {
          address: 'rTestAddress1234567890',
          name: 'Test Wallet',
          classicAddress: 'rTestAddress1234567890',
          seed: 'test-seed',
     };

     const buildService = () => {
          TestBed.resetTestingModule();
          TestBed.configureTestingModule({
               providers: [
                    MptTransactionViewModelService,
                    { provide: ChecksStoreService, useValue: mockChecksStoreService },
                    { provide: CheckUtilService, useValue: mockCheckUtilService },
                    { provide: CurrencyStoreService, useValue: mockCurrencyStoreService },
                    { provide: TransactionUiService, useValue: mockTxUiService },
                    { provide: TrustlineCurrencyService, useValue: mockTrustlineCurrencyService },
                    { provide: TrustlineStoreService, useValue: mockTrustlineStoreService },
                    { provide: UtilsService, useValue: mockUtilsService },
                    { provide: WalletManagerService, useValue: mockWalletManagerService },
                    { provide: MptUtilService, useValue: mockMptUtilService },
                    { provide: MptStoreService, useValue: mockMptStoreService },
               ],
          });
          return TestBed.inject(MptTransactionViewModelService);
     };

     beforeEach(() => {
          mptIssuanceIdSignal = signal<string | null>(null);
          existingMptsSignal = signal<any[]>([]);
          metaDataSignal = signal<string>('');
          xls89TemplateSignal = signal<any>({});

          mockChecksStoreService = {};
          mockCheckUtilService = {};
          mockCurrencyStoreService = {};

          mockTxUiService = {
               explorerUrl: signal('https://explorer.xrpl.org/'),
          };

          mockTrustlineCurrencyService = {};
          mockTrustlineStoreService = {};
          mockUtilsService = {};

          mockWalletManagerService = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue(mockWallet),
          };

          mockMptUtilService = {
               formatMptAmount: jasmine.createSpy('formatMptAmount').and.callFake((amount: string, scale: number) => {
                    if (amount === '0') return '0';
                    if (amount === '500' && scale === 2) return '5.00';
                    if (amount === '1000' && scale === 2) return '10.00';
                    if (amount === '1000' && scale === 3) return '1.000';
                    return amount;
               }),
               decodeMptFlagsForUi: jasmine.createSpy('decodeMptFlagsForUi').and.returnValue('canLock, canTrade'),
          };

          mockMptStoreService = {
               mptIssuanceId: mptIssuanceIdSignal,
               existingMpts: existingMptsSignal,
               metaData: metaDataSignal,
               XLS89_TEMPLATE: xls89TemplateSignal,
               setField: jasmine.createSpy('setField'),
          };

          service = buildService();
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     // -------------------------
     // Initialization
     // -------------------------

     describe('Initialization', () => {
          it('should initialize activeTab to createMpt', () => {
               expect(service.activeTab()).toBe('createMpt');
          });

          it('should allow setting activeTab', () => {
               service.activeTab.set('destroyMpt');
               expect(service.activeTab()).toBe('destroyMpt');
          });

          it('should initialize nonIssuerMptSelection to null', () => {
               expect(service.nonIssuerMptSelection()).toBeNull();
          });
     });

     // -------------------------
     // loadXls89Template
     // -------------------------

     describe('loadXls89Template', () => {
          it('should set metaData with formatted XLS89_TEMPLATE', () => {
               const template = { test: 'template' };
               xls89TemplateSignal.set(template);

               service.loadXls89Template();

               expect(mockMptStoreService.setField).toHaveBeenCalledWith('metaData', JSON.stringify(template, null, 2));
          });
     });

     // -------------------------
     // infoData
     // -------------------------

     describe('infoData', () => {
          it('should return null when no wallet is selected', () => {
               mockWalletManagerService.getSelectedWallet.and.returnValue(null);
               expect(service.infoData()).toBeNull();
          });

          it('should return null when wallet has no address', () => {
               mockWalletManagerService.getSelectedWallet.and.returnValue({ name: 'No Address' });
               expect(service.infoData()).toBeNull();
          });

          it('should return wallet info with no MPTs', () => {
               existingMptsSignal.set([]);

               const result = service.infoData();

               expect(result).toBeTruthy();
               expect(result?.walletName).toBe('Test Wallet');
               expect(result?.mptCount).toBe(0);
               expect(result?.mptsToShow).toEqual([]);
               expect(result?.links).toBe('');
          });

          it('should handle wallet without name (truncated address fallback)', () => {
               mockWalletManagerService.getSelectedWallet.and.returnValue({
                    address: 'rTestAddress1234567890',
                    name: null,
               });

               const result = service.infoData();
               expect(result?.walletName).toBe('rTestAddre...');
          });

          it('should generate explorer link when MPTs exist', () => {
               existingMptsSignal.set([{ mpt_issuance_id: 'iss-1', Amount: '0' }]);

               const result = service.infoData();

               expect(result?.links).toContain('View MPTs');
               expect(result?.links).toContain('account/rTestAddress1234567890/mpts/owned');
               expect(result?.links).toContain('https://explorer.xrpl.org/');
          });

          it('should process MPToken (holder) data correctly', () => {
               existingMptsSignal.set([
                    {
                         LedgerEntryType: 'MPToken',
                         mpt_issuance_id: 'issuance-1',
                         id: 'id-1',
                         amount: '500',
                         MPTAmount: '500',
                         OutstandingAmount: '0',
                         MaximumAmount: '1000',
                         AssetScale: 2,
                         isHolder: true,
                         Flags: 2,
                         holderFlags: 1,
                         TransferFee: '0.5',
                         MPTokenMetadata: 'metadata',
                    },
               ]);

               const result = service.infoData();

               expect(result?.mptCount).toBe(1);
               expect(result?.mptsToShow[0].mpt_issuance_id).toBe('issuance-1');
               expect(result?.mptsToShow[0].holderFlags).toBe(1);
               expect(result?.mptsToShow[0].formattedAmount).toBe('5.00');
               expect(result?.mptsToShow[0].flags).toBe('canLock, canTrade');
          });

          it('should handle MPT without metadata gracefully', () => {
               existingMptsSignal.set([
                    {
                         LedgerEntryType: 'MPTokenIssuance',
                         mpt_issuance_id: 'issuance-1',
                         id: 'id-1',
                         OutstandingAmount: '1000',
                         MaximumAmount: '10000',
                         AssetScale: 0,
                         isHolder: false,
                         Flags: 0,
                         MPTokenMetadata: undefined,
                    },
               ]);

               const result = service.infoData();

               expect(result?.mptsToShow[0].ticker).toBe('N/A');
               expect(result?.mptsToShow[0].usefulLinks).toEqual([]);
               expect(result?.mptsToShow[0].linkHtml).toBe('No links provided');
          });

          it('should set "No max set" for MaximumAmount when missing', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'iss-1', OutstandingAmount: '100' }]);

               const result = service.infoData();
               expect(result?.mptsToShow[0].maxAmountDisplay).toBe('No max set');
               expect(result?.mptsToShow[0].maxAmount).toBe('Not set');
          });

          it('should normalize MaximumAmount variants to "Not set"', () => {
               for (const variant of ['not set', 'notset', 'N/A', 'null', '', null, undefined, '   ']) {
                    existingMptsSignal.set([
                         {
                              LedgerEntryType: 'MPTokenIssuance',
                              mpt_issuance_id: 'iss-1',
                              OutstandingAmount: '100',
                              MaximumAmount: variant as any,
                         },
                    ]);
                    const result = service.infoData();
                    expect(result?.mptsToShow[0].maxAmount).toBe('Not set');
               }
          });

          it('should default missing mpt_issuance_id and id', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', OutstandingAmount: '0' }]);

               const result = service.infoData();
               expect(result?.mptsToShow[0].mpt_issuance_id).toBe('Unknown issuance ID');
               expect(result?.mptsToShow[0].id).toBe('Unknown record ID');
          });

          it('should pass isVaultMpt through', () => {
               existingMptsSignal.set([{ mpt_issuance_id: 'iss-1', isVaultMpt: true, OutstandingAmount: '0' }]);

               const result = service.infoData();
               expect(result?.mptsToShow[0].isVaultMpt).toBeTrue();
          });

          it('should build usefulLinks from decoded metadata uris', () => {
               existingMptsSignal.set([{ mpt_issuance_id: 'iss-1', MPTokenMetadata: 'raw', OutstandingAmount: '0' }]);

               // Provide metadata that decodes to uris
               mockMptUtilService.formatMptAmount.and.returnValue('0');
               spyOn<any>(service, '_decodeMetadata').and.returnValue({
                    ticker: 'TEST',
                    uris: [
                         { uri: 'https://a.com', title: 'A', category: 'docs' },
                         { u: 'https://b.com', t: 'B' },
                    ],
               });

               const result = service.infoData();

               expect(result?.mptsToShow[0].ticker).toBe('TEST');
               expect(result?.mptsToShow[0].usefulLinks.length).toBe(2);
               expect(result?.mptsToShow[0].usefulLinks[0]).toEqual({
                    uri: 'https://a.com',
                    title: 'A',
                    category: 'docs',
               });
               expect(result?.mptsToShow[0].usefulLinks[1].uri).toBe('https://b.com');
               expect(result?.mptsToShow[0].usefulLinks[1].title).toBe('B');
          });

          it('should build linkHtml from decoded metadata uris', () => {
               existingMptsSignal.set([{ mpt_issuance_id: 'iss-1', MPTokenMetadata: 'raw', OutstandingAmount: '0' }]);

               spyOn<any>(service, '_decodeMetadata').and.returnValue({
                    ticker: 'TEST',
                    uris: [
                         { u: 'https://a.com', t: 'Link A' },
                         { u: 'https://b.com', c: 'Link B' },
                    ],
               });

               const result = service.infoData();

               expect(result?.mptsToShow[0].linkHtml).toContain('https://a.com');
               expect(result?.mptsToShow[0].linkHtml).toContain('Link A');
               expect(result?.mptsToShow[0].linkHtml).toContain('https://b.com');
               expect(result?.mptsToShow[0].linkHtml).toContain('Link B');
               expect(result?.mptsToShow[0].linkHtml).toContain(' • ');
          });

          it('should use default title "Link" when neither t nor c is present', () => {
               existingMptsSignal.set([{ mpt_issuance_id: 'iss-1', MPTokenMetadata: 'raw', OutstandingAmount: '0' }]);

               spyOn<any>(service, '_decodeMetadata').and.returnValue({
                    ticker: 'TEST',
                    uris: [{ u: 'https://a.com' }],
               });

               const result = service.infoData();
               expect(result?.mptsToShow[0].linkHtml).toContain('>Link</a>');
          });

          it('should serialize decoded metadata into MPTokenMetadataFull', () => {
               existingMptsSignal.set([{ mpt_issuance_id: 'iss-1', MPTokenMetadata: 'raw', OutstandingAmount: '0' }]);

               const decoded = { ticker: 'TEST', uris: [] };
               spyOn<any>(service, '_decodeMetadata').and.returnValue(decoded);

               const result = service.infoData();
               expect(result?.mptsToShow[0].MPTokenMetadataFull).toBe(JSON.stringify(decoded, null, '\t'));
          });

          it('should use OutstandingAmount for issuer MPTs', () => {
               existingMptsSignal.set([
                    {
                         LedgerEntryType: 'MPTokenIssuance',
                         mpt_issuance_id: 'iss-1',
                         OutstandingAmount: '1000',
                         AssetScale: 2,
                    },
               ]);

               const result = service.infoData();
               expect(result?.mptsToShow[0].formattedOutstanding).toBe('10.00');
          });
     });

     // -------------------------
     // mptItems
     // -------------------------

     describe('mptItems', () => {
          it('should return empty array when no MPTs exist', () => {
               existingMptsSignal.set([]);
               expect(service.mptItems()).toEqual([]);
          });

          it('should format MPToken (holder) items as "held"', () => {
               existingMptsSignal.set([
                    {
                         LedgerEntryType: 'MPToken',
                         mpt_issuance_id: 'issuance-1',
                         id: 'id-1',
                         MPTAmount: '500',
                         AssetScale: 2,
                    },
               ]);

               const result = service.mptItems();

               expect(result.length).toBe(1);
               expect(result[0].id).toBe('issuance-1');
               expect(result[0].display).toBe('MPT • 5.00 held');
               expect(result[0].badge).toBe('5.00 held');
               expect(result[0].badgeTone).toBe('green');
               expect(result[0].title).toBe('MPT');
               expect(result[0].icon).toBe('coins');
          });

          it('should format MPTokenIssuance (issuer) items as "issued"', () => {
               existingMptsSignal.set([
                    {
                         LedgerEntryType: 'MPTokenIssuance',
                         mpt_issuance_id: 'issuance-1',
                         OutstandingAmount: '1000',
                         AssetScale: 3,
                    },
               ]);

               const result = service.mptItems();

               expect(result[0].display).toBe('MPT • 1.000 issued');
               expect(result[0].badgeTone).toBe('blue');
          });

          it('should fall back to MPTAmount for issuer if OutstandingAmount is missing', () => {
               existingMptsSignal.set([
                    {
                         LedgerEntryType: 'MPTokenIssuance',
                         mpt_issuance_id: 'iss-1',
                         MPTAmount: '500',
                         AssetScale: 2,
                    },
               ]);

               const result = service.mptItems();
               expect(result[0].display).toBe('MPT • 5.00 issued');
          });

          it('should handle missing mpt_issuance_id by falling back to id', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPToken', id: 'id-1', MPTAmount: '500', AssetScale: 0 }]);

               const result = service.mptItems();
               expect(result[0].id).toBe('id-1');
          });

          it('should handle zero amounts', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'iss-1', OutstandingAmount: '0', AssetScale: 2 }]);

               const result = service.mptItems();
               expect(result[0].display).toBe('MPT • 0 issued');
          });

          it('should build secondary from first 15 + last 10 chars of the id', () => {
               const id = 'issuance-1234567890abcdef1234567890';
               existingMptsSignal.set([{ LedgerEntryType: 'MPToken', mpt_issuance_id: id, MPTAmount: '0', AssetScale: 0 }]);

               const result = service.mptItems();
               expect(result[0].secondary).toBe(id.slice(0, 15) + '...' + id.slice(-10));
          });

          it('should include MPT Issuance ID in detailFields', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPToken', mpt_issuance_id: 'iss-1', MPTAmount: '0', AssetScale: 0 }]);

               const result = service.mptItems();
               expect(result[0].detailFields).toEqual([{ label: 'MPT Issuance ID', value: 'iss-1' }]);
          });
     });

     // -------------------------
     // issuerMptItems
     // -------------------------

     describe('issuerMptItems', () => {
          it('should return empty array when no wallet is selected', () => {
               mockWalletManagerService.getSelectedWallet.and.returnValue(null);
               existingMptsSignal.set([{ Issuer: 'rTestAddress1234567890', mpt_issuance_id: 'iss-1' }]);

               expect(service.issuerMptItems()).toEqual([]);
          });

          it('should return only MPTs issued by the selected wallet', () => {
               existingMptsSignal.set([
                    {
                         LedgerEntryType: 'MPTokenIssuance',
                         mpt_issuance_id: 'owned-issuance',
                         Issuer: mockWallet.classicAddress,
                         OutstandingAmount: '1000',
                         AssetScale: 2,
                    },
                    {
                         LedgerEntryType: 'MPTokenIssuance',
                         mpt_issuance_id: 'other-issuance',
                         Issuer: 'rAnotherIssuer',
                         OutstandingAmount: '500',
                         AssetScale: 2,
                    },
               ]);

               const result = service.issuerMptItems();
               expect(result.map(i => i.id)).toEqual(['owned-issuance']);
          });

          it('should fall back to wallet.address when classicAddress is missing', () => {
               mockWalletManagerService.getSelectedWallet.and.returnValue({ address: 'rOnlyAddress' });
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'iss-1', Issuer: 'rOnlyAddress' }]);

               const result = service.issuerMptItems();
               expect(result.map(i => i.id)).toEqual(['iss-1']);
          });

          it('should ignore entries without a mpt_issuance_id or id', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', Issuer: mockWallet.classicAddress }]);

               expect(service.issuerMptItems()).toEqual([]);
          });
     });

     // -------------------------
     // destroyMptItems / updateMptItems
     // -------------------------

     describe('destroyMptItems / updateMptItems', () => {
          it('destroyMptItems equals issuerMptItems', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'iss-1', Issuer: mockWallet.classicAddress }]);

               expect(service.destroyMptItems()).toEqual(service.issuerMptItems());
          });

          it('updateMptItems equals issuerMptItems', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'iss-1', Issuer: mockWallet.classicAddress }]);

               expect(service.updateMptItems()).toEqual(service.issuerMptItems());
          });
     });

     // -------------------------
     // selected*Item computed signals
     // -------------------------

     describe('selectedIssuerMptItem', () => {
          it('should return null when no issuance ID is selected', () => {
               mptIssuanceIdSignal.set(null);
               expect(service.selectedIssuerMptItem()).toBeNull();
          });

          it('should return matching item', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'iss-1', Issuer: mockWallet.classicAddress }]);
               mptIssuanceIdSignal.set('iss-1');

               expect(service.selectedIssuerMptItem()?.id).toBe('iss-1');
          });

          it('should return null when id does not match', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'iss-1', Issuer: mockWallet.classicAddress }]);
               mptIssuanceIdSignal.set('other-id');

               expect(service.selectedIssuerMptItem()).toBeNull();
          });
     });

     describe('selectedDestroyMptItem', () => {
          it('should return null when no issuance ID is selected', () => {
               mptIssuanceIdSignal.set(null);
               expect(service.selectedDestroyMptItem()).toBeNull();
          });

          it('should return matching item', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'iss-1', Issuer: mockWallet.classicAddress }]);
               mptIssuanceIdSignal.set('iss-1');

               expect(service.selectedDestroyMptItem()?.id).toBe('iss-1');
          });
     });

     describe('selectedMptItem', () => {
          it('should return null when no issuance ID is selected', () => {
               mptIssuanceIdSignal.set(null);
               expect(service.selectedMptItem()).toBeNull();
          });

          it('should return matching MPT item when found', () => {
               existingMptsSignal.set([
                    { LedgerEntryType: 'MPToken', mpt_issuance_id: 'issuance-1', MPTAmount: '500', AssetScale: 2 },
                    { LedgerEntryType: 'MPToken', mpt_issuance_id: 'issuance-2', MPTAmount: '1000', AssetScale: 2 },
               ]);
               mptIssuanceIdSignal.set('issuance-2');

               const result = service.selectedMptItem();
               expect(result?.id).toBe('issuance-2');
          });

          it('should return null when matching item not found', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPToken', mpt_issuance_id: 'issuance-1', MPTAmount: '500', AssetScale: 2 }]);
               mptIssuanceIdSignal.set('non-existent-id');

               expect(service.selectedMptItem()).toBeNull();
          });
     });

     // -------------------------
     // isMptIssuedBySelectedWallet
     // -------------------------

     describe('isMptIssuedBySelectedWallet', () => {
          it('should return true when Issuer matches selected wallet classicAddress', () => {
               expect(service.isMptIssuedBySelectedWallet({ Issuer: mockWallet.classicAddress })).toBeTrue();
          });

          it('should return true when Issuer matches selected wallet address', () => {
               mockWalletManagerService.getSelectedWallet.and.returnValue({ address: 'rOnlyAddress' });
               expect(service.isMptIssuedBySelectedWallet({ Issuer: 'rOnlyAddress' })).toBeTrue();
          });

          it('should return false when Issuer does not match', () => {
               expect(service.isMptIssuedBySelectedWallet({ Issuer: 'rOtherIssuer' })).toBeFalse();
          });

          it('should return false when no wallet is selected', () => {
               mockWalletManagerService.getSelectedWallet.and.returnValue(null);
               expect(service.isMptIssuedBySelectedWallet({ Issuer: 'rTestAddress1234567890' })).toBeFalse();
          });

          it('should return false when mpt is null or undefined', () => {
               expect(service.isMptIssuedBySelectedWallet(null)).toBeFalse();
               expect(service.isMptIssuedBySelectedWallet(undefined)).toBeFalse();
          });

          it('should return false when Issuer is null', () => {
               expect(service.isMptIssuedBySelectedWallet({ Issuer: null })).toBeFalse();
          });
     });

     // -------------------------
     // metadataByteLength / metadataIsValid
     // -------------------------

     describe('metadataByteLength', () => {
          it('should return 0 for empty metadata', () => {
               metaDataSignal.set('');
               expect(service.metadataByteLength()).toBe(0);
          });

          it('should return 0 for whitespace-only metadata', () => {
               metaDataSignal.set('   ');
               expect(service.metadataByteLength()).toBe(0);
          });

          it('should compute byte length via xrpl.convertStringToHex for ASCII', () => {
               metaDataSignal.set('test');
               // 'test' → 74657374 → 4 bytes
               expect(service.metadataByteLength()).toBe(4);
          });

          it('should count multi-byte UTF-8 characters correctly', () => {
               metaDataSignal.set('😀'); // 4 bytes in UTF-8
               expect(service.metadataByteLength()).toBe(4);
          });

          it('should count a JSON metadata blob correctly', () => {
               const meta = JSON.stringify({ t: 'TBILL' });
               metaDataSignal.set(meta);
               expect(service.metadataByteLength()).toBe(new TextEncoder().encode(meta).length);
          });
     });

     describe('metadataIsValid', () => {
          it('should return true when byte length is <= 1024', () => {
               metaDataSignal.set('test');
               expect(service.metadataIsValid()).toBeTrue();
          });

          it('should return true at the exact 1024-byte boundary', () => {
               // 1024 ASCII chars = 1024 bytes
               metaDataSignal.set('a'.repeat(1024));
               expect(service.metadataByteLength()).toBe(1024);
               expect(service.metadataIsValid()).toBeTrue();
          });

          it('should return false when byte length > 1024', () => {
               metaDataSignal.set('a'.repeat(1025));
               expect(service.metadataByteLength()).toBe(1025);
               expect(service.metadataIsValid()).toBeFalse();
          });

          it('should return true for empty metadata (0 <= 1024)', () => {
               metaDataSignal.set('');
               expect(service.metadataIsValid()).toBeTrue();
          });
     });

     // -------------------------
     // _decodeMetadata cache behavior
     // -------------------------

     describe('_decodeMetadata cache', () => {
          it('should cache decoded metadata by issuance id', () => {
               const mpt = { mpt_issuance_id: 'iss-1', MPTokenMetadata: 'raw' };
               const spy = spyOn(xrpl, 'decodeMPTokenMetadata').and.returnValue({ ticker: 'T' } as any);

               (service as any)._decodeMetadata(mpt);
               (service as any)._decodeMetadata(mpt);

               expect(spy).toHaveBeenCalledTimes(1);
          });

          it('should return undefined for MPTs without metadata', () => {
               const mpt = { mpt_issuance_id: 'iss-no-meta' };
               expect((service as any)._decodeMetadata(mpt)).toBeUndefined();
          });

          it('should swallow decode errors and return undefined', () => {
               spyOn(xrpl, 'decodeMPTokenMetadata').and.throwError('bad metadata');
               const mpt = { mpt_issuance_id: 'iss-bad', MPTokenMetadata: 'garbage' };

               expect((service as any)._decodeMetadata(mpt)).toBeUndefined();
          });

          it('should evict the oldest entry when the cache exceeds MAX_CACHE_SIZE', () => {
               const spy = spyOn(xrpl, 'decodeMPTokenMetadata').and.returnValue({ ticker: 'T' } as any);

               // Fill cache to max (50)
               for (let i = 0; i < 50; i++) {
                    (service as any)._decodeMetadata({ mpt_issuance_id: `iss-${i}`, MPTokenMetadata: 'raw' });
               }
               expect(spy).toHaveBeenCalledTimes(50);

               // Add one more → oldest ('iss-0') evicted
               (service as any)._decodeMetadata({ mpt_issuance_id: 'iss-50', MPTokenMetadata: 'raw' });
               expect(spy).toHaveBeenCalledTimes(51);

               // Re-request 'iss-0' → should decode again (was evicted)
               (service as any)._decodeMetadata({ mpt_issuance_id: 'iss-0', MPTokenMetadata: 'raw' });
               expect(spy).toHaveBeenCalledTimes(52);

               // Re-request 'iss-49' → should be cached
               (service as any)._decodeMetadata({ mpt_issuance_id: 'iss-49', MPTokenMetadata: 'raw' });
               expect(spy).toHaveBeenCalledTimes(52);
          });

          it('clearMetadataCache should empty the cache', () => {
               const spy = spyOn(xrpl, 'decodeMPTokenMetadata').and.returnValue({ ticker: 'T' } as any);
               const mpt = { mpt_issuance_id: 'iss-1', MPTokenMetadata: 'raw' };

               (service as any)._decodeMetadata(mpt);
               service.clearMetadataCache();
               (service as any)._decodeMetadata(mpt);

               expect(spy).toHaveBeenCalledTimes(2);
          });
     });

     // -------------------------
     // normalizeMaxAmount (private, accessed via bracket notation)
     // -------------------------

     describe('normalizeMaxAmount', () => {
          const normalize = (v: unknown) => (service as any).normalizeMaxAmount(v);

          it('should return "Not set" for undefined, null, and empty string', () => {
               expect(normalize(undefined)).toBe('Not set');
               expect(normalize(null)).toBe('Not set');
               expect(normalize('')).toBe('Not set');
          });

          it('should return "Not set" for whitespace-only strings', () => {
               expect(normalize('   ')).toBe('Not set');
          });

          it('should normalize case-insensitive sentinel values to "Not set"', () => {
               expect(normalize('not set')).toBe('Not set');
               expect(normalize('NOT SET')).toBe('Not set');
               expect(normalize('NotSet')).toBe('Not set');
               expect(normalize('notset')).toBe('Not set');
               expect(normalize('N/A')).toBe('Not set');
               expect(normalize('n/a')).toBe('Not set');
               expect(normalize('null')).toBe('Not set');
               expect(normalize('NULL')).toBe('Not set');
          });

          it('should return the trimmed value for real amounts', () => {
               expect(normalize('1000')).toBe('1000');
               expect(normalize('  1000  ')).toBe('1000');
               expect(normalize(1000)).toBe('1000');
          });

          it('should preserve non-sentinel strings like "10000" and "0"', () => {
               expect(normalize('10000')).toBe('10000');
               expect(normalize('0')).toBe('0');
          });
     });
});
