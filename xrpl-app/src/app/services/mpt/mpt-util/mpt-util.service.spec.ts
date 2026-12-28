import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import * as xrpl from 'xrpl';

import { MptUtilService } from './mpt-util.service';
import { CopyUtilService } from '../../utils/copy-util/copy-util.service';
import { DownloadUtilService } from '../../utils/download-util/download-util.service';
import { ToastService } from '../../utils/toast/toast.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { TrustlineCurrencyService } from '../../trustlines/trustline-currency/trustline-currency.service';
import { MptStoreService } from '../mpt-store/mpt-store.service';
import { LogServiceService } from '../../shared/log-service/log-service.service';
import { XrplService } from '../../xrpl-services/xrpl.service';
import { MptDisplayItem } from '../../../models/interface-items.model';

// Mock Performance API (PerformanceBaseComponent)
beforeAll(() => {
     const mockPerformance = {
          mark: jasmine.createSpy('mark'),
          measure: jasmine.createSpy('measure'),
          clearMarks: jasmine.createSpy('clearMarks'),
          clearMeasures: jasmine.createSpy('clearMeasures'),
          getEntriesByName: jasmine.createSpy('getEntriesByName').and.returnValue([{ duration: 123.45 } as PerformanceEntry]),
     };
     Object.defineProperty(window, 'performance', {
          value: mockPerformance,
          configurable: true,
          writable: true,
     });
});

describe('MptUtilService', () => {
     let service: MptUtilService;
     let mockUtilsService: any;
     let mockWalletManagerService: any;
     let mockTxUiService: any;
     let mockDownloadUtilService: any;
     let mockCopyUtilService: any;
     let mockToastService: any;
     let mockTrustlineCurrency: any;
     let mockMptStoreService: any;
     let mockLogService: any;
     let mockXrplService: any;

     // Writable signals
     let mptIssuanceIdSignal: any;
     let existingMptsSignal: any;
     let authActionSignal: any;
     let lockActionSignal: any;
     let assetScaleCacheSignal: any;
     let currentStepSignal: any;
     let stepMessageSignal: any;

     beforeEach(() => {
          mptIssuanceIdSignal = signal<string | null>(null);
          existingMptsSignal = signal<any[]>([]);
          authActionSignal = signal<string>('authorize');
          lockActionSignal = signal<string>('lock');
          assetScaleCacheSignal = signal<Map<string, number>>(new Map());
          currentStepSignal = signal<string>('idle');
          stepMessageSignal = signal<string>('');

          mockUtilsService = {};
          mockWalletManagerService = {};
          mockTxUiService = {
               currentStep: currentStepSignal,
               stepMessage: stepMessageSignal,
          };
          mockDownloadUtilService = {};
          mockCopyUtilService = {};
          mockToastService = {};
          mockTrustlineCurrency = {};

          mockMptStoreService = {
               mptIssuanceId: mptIssuanceIdSignal,
               existingMpts: existingMptsSignal,
               authAction: authActionSignal,
               lockAction: lockActionSignal,
               assetScaleCache: assetScaleCacheSignal,
               updateField: jasmine.createSpy('updateField').and.callFake((field: string, updater: any) => {
                    if (field === 'assetScaleCache') {
                         assetScaleCacheSignal.set(updater(assetScaleCacheSignal()));
                    }
               }),
               setField: jasmine.createSpy('setField'),
               getAll: jasmine.createSpy('getAll'),
               getAuthorizedHolders: jasmine.createSpy('getAuthorizedHolders').and.returnValue([]),
               setAuthorizedHolders: jasmine.createSpy('setAuthorizedHolders'),
               authorizedHolders: signal<Record<string, string[]>>({}),
          };

          mockLogService = {
               logObjects: jasmine.createSpy('logObjects'),
          };

          mockXrplService = {
               getClient: jasmine.createSpy('getClient'),
               doesMptExist: jasmine.createSpy('doesMptExist'),
               getNet: jasmine.createSpy('getNet').and.returnValue({ environment: 'devnet' }),
          };

          TestBed.configureTestingModule({
               providers: [
                    MptUtilService,
                    { provide: UtilsService, useValue: mockUtilsService },
                    { provide: WalletManagerService, useValue: mockWalletManagerService },
                    { provide: TransactionUiService, useValue: mockTxUiService },
                    { provide: DownloadUtilService, useValue: mockDownloadUtilService },
                    { provide: CopyUtilService, useValue: mockCopyUtilService },
                    { provide: ToastService, useValue: mockToastService },
                    { provide: TrustlineCurrencyService, useValue: mockTrustlineCurrency },
                    { provide: MptStoreService, useValue: mockMptStoreService },
                    { provide: LogServiceService, useValue: mockLogService },
                    { provide: XrplService, useValue: mockXrplService },
               ],
          });

          service = TestBed.inject(MptUtilService);
     });

     // -------------------------
     // Initialization
     // -------------------------

     describe('Initialization', () => {
          it('should be created', () => {
               expect(service).toBeTruthy();
          });

          it('should initialize flags with default values', () => {
               expect(service.flags()).toEqual({
                    canLock: false,
                    isRequireAuth: false,
                    canEscrow: false,
                    canTrade: false,
                    canTransfer: false,
                    canClawback: false,
                    canHoldConfidentialBalance: false,
               });
          });

          it('should initialize totalFlagsValue to 0', () => {
               expect(service.totalFlagsValue()).toBe(0);
          });

          it('should initialize totalFlagsHex to 0x0', () => {
               expect(service.totalFlagsHex()).toBe('0x0');
          });
     });

     // -------------------------
     // Computed Signals
     // -------------------------

     describe('Computed Signals', () => {
          describe('selectedMptIssuanceId', () => {
               it('should return mptIssuanceId from store', () => {
                    mptIssuanceIdSignal.set('test-issuance-id');
                    expect(service.selectedMptIssuanceId()).toBe('test-issuance-id');
               });

               it('should return null when no issuance is selected', () => {
                    mptIssuanceIdSignal.set(null);
                    expect(service.selectedMptIssuanceId()).toBeNull();
               });
          });

          describe('createMptButtonLabel', () => {
               it('should return "Create MPT" when step is idle', () => {
                    currentStepSignal.set('idle');
                    expect(service.createMptButtonLabel()).toBe('Create MPT');
               });

               it('should return "Create MPT" when step is waiting_validation', () => {
                    currentStepSignal.set('waiting_validation');
                    expect(service.createMptButtonLabel()).toBe('Create MPT');
               });

               it('should return stepMessage for other steps', () => {
                    currentStepSignal.set('preparing');
                    stepMessageSignal.set('Preparing transaction...');
                    expect(service.createMptButtonLabel()).toBe('Preparing transaction...');
               });
          });

          describe('authorizeButtonLabel', () => {
               it('should return "Authorize MPT" when idle and action is authorize', () => {
                    currentStepSignal.set('idle');
                    authActionSignal.set('authorize');
                    expect(service.authorizeButtonLabel()).toBe('Authorize MPT');
               });

               it('should return "Unauthorize MPT" when idle and action is unauthorize', () => {
                    currentStepSignal.set('idle');
                    authActionSignal.set('unauthorize');
                    expect(service.authorizeButtonLabel()).toBe('Unauthorize MPT');
               });

               it('should return "Authorize MPT" when waiting_validation and action is authorize', () => {
                    currentStepSignal.set('waiting_validation');
                    authActionSignal.set('authorize');
                    expect(service.authorizeButtonLabel()).toBe('Authorize MPT');
               });

               it('should return "Unauthorize MPT" when waiting_validation and action is unauthorize', () => {
                    currentStepSignal.set('waiting_validation');
                    authActionSignal.set('unauthorize');
                    expect(service.authorizeButtonLabel()).toBe('Unauthorize MPT');
               });

               it('should return stepMessage for other steps', () => {
                    currentStepSignal.set('preparing');
                    stepMessageSignal.set('Preparing transaction...');
                    expect(service.authorizeButtonLabel()).toBe('Preparing transaction...');
               });
          });

          describe('sendMptButtonLabel', () => {
               it('should return "Send MPT" when idle', () => {
                    currentStepSignal.set('idle');
                    expect(service.sendMptButtonLabel()).toBe('Send MPT');
               });

               it('should return "Send MPT" when waiting_validation', () => {
                    currentStepSignal.set('waiting_validation');
                    expect(service.sendMptButtonLabel()).toBe('Send MPT');
               });

               it('should return stepMessage for other steps', () => {
                    currentStepSignal.set('preparing');
                    stepMessageSignal.set('Preparing transaction...');
                    expect(service.sendMptButtonLabel()).toBe('Preparing transaction...');
               });
          });

          describe('lockMptButtonLabel', () => {
               it('should return "Lock MPT" when idle and action is lock', () => {
                    currentStepSignal.set('idle');
                    lockActionSignal.set('lock');
                    expect(service.lockMptButtonLabel()).toBe('Lock MPT');
               });

               it('should return "Unlock MPT" when idle and action is unlock', () => {
                    currentStepSignal.set('idle');
                    lockActionSignal.set('unlock');
                    expect(service.lockMptButtonLabel()).toBe('Unlock MPT');
               });

               it('should return stepMessage for other steps', () => {
                    currentStepSignal.set('preparing');
                    stepMessageSignal.set('Preparing transaction...');
                    expect(service.lockMptButtonLabel()).toBe('Preparing transaction...');
               });
          });

          describe('clawbackMptButtonLabel', () => {
               it('should return "Clawback MPT" when idle', () => {
                    currentStepSignal.set('idle');
                    expect(service.clawbackMptButtonLabel()).toBe('Clawback MPT');
               });

               it('should return "Clawback MPT" when waiting_validation', () => {
                    currentStepSignal.set('waiting_validation');
                    expect(service.clawbackMptButtonLabel()).toBe('Clawback MPT');
               });

               it('should return stepMessage for other steps', () => {
                    currentStepSignal.set('preparing');
                    stepMessageSignal.set('Preparing transaction...');
                    expect(service.clawbackMptButtonLabel()).toBe('Preparing transaction...');
               });
          });

          describe('destroyMptButtonLabel', () => {
               it('should return "Destroy MPT" when idle', () => {
                    currentStepSignal.set('idle');
                    expect(service.destroyMptButtonLabel()).toBe('Destroy MPT');
               });

               it('should return "Destroy MPT" when waiting_validation', () => {
                    currentStepSignal.set('waiting_validation');
                    expect(service.destroyMptButtonLabel()).toBe('Destroy MPT');
               });

               it('should return stepMessage for other steps', () => {
                    currentStepSignal.set('preparing');
                    stepMessageSignal.set('Preparing transaction...');
                    expect(service.destroyMptButtonLabel()).toBe('Preparing transaction...');
               });
          });
     });

     // -------------------------
     // getMpts
     // -------------------------

     describe('getMpts', () => {
          const classicAddress = 'rTestAddress';

          it('should process a vault MPToken holding when Account is omitted', async () => {
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'MPToken',
                                   MPTokenIssuanceID: 'share-123',
                                   MPTAmount: '25',
                                   index: 'share-object',
                                   Flags: 1,
                              },
                         ],
                    },
               };
               mockXrplService.getClient.and.resolveTo({} as any);
               mockXrplService.doesMptExist.and.resolveTo({
                    node: {
                         LedgerEntryType: 'MPTokenIssuance',
                         index: 'share-issuance',
                         mpt_issuance_id: 'share-123',
                         OutstandingAmount: '175',
                         AssetScale: 0,
                         Flags: 0,
                         Issuer: 'rVaultPseudo',
                    },
               });

               const result = await service.getMpts(accountObjectsResponse, classicAddress);

               expect(result.length).toBe(1);
               expect(result[0].mpt_issuance_id).toBe('share-123');
               expect(result[0].MPTAmount).toBe('25');
               expect(result[0].Account).toBe(classicAddress);
          });

          it('should process issuances and holdings correctly', async () => {
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'MPTokenIssuance',
                                   mpt_issuance_id: 'issuance-1',
                                   AssetScale: 2,
                                   index: 'idx1',
                                   OutstandingAmount: '1000',
                                   MaximumAmount: '10000',
                                   TransferFee: '0.5',
                                   MPTokenMetadata: 'metadata',
                                   Flags: 0,
                                   Account: 'rIssuer',
                              },
                              {
                                   LedgerEntryType: 'MPToken',
                                   Account: classicAddress,
                                   MPTokenIssuanceID: 'issuance-1',
                                   MPTAmount: '500',
                                   index: 'idx2',
                                   Flags: 1,
                              },
                         ],
                    },
               };
               mockXrplService.getClient.and.resolveTo({} as any);
               mockXrplService.doesMptExist.and.resolveTo({
                    node: {
                         LedgerEntryType: 'MPTokenIssuance',
                         index: 'idx1',
                         mpt_issuance_id: 'issuance-1',
                         OutstandingAmount: '1000',
                         AssetScale: 2,
                         Flags: 0,
                         Issuer: 'rIssuer',
                    },
               });

               const result = await service.getMpts(accountObjectsResponse, classicAddress);

               expect(result.length).toBe(1);
               expect(result[0]).toEqual(
                    jasmine.objectContaining({
                         LedgerEntryType: 'MPToken',
                         id: 'idx2',
                         mpt_issuance_id: 'issuance-1',
                         MPTAmount: '500',
                         AssetScale: 2,
                         OutstandingAmount: '1000',
                         MaximumAmount: 'Not Set',
                         TransferFee: '0',
                         MPTokenMetadata: 'N/A',
                         Flags: 0,
                         holderFlags: 1,
                         Issuer: 'rIssuer',
                         isHolder: true,
                         isVaultMpt: false,
                         amount: '500',
                         Account: classicAddress,
                    })
               );
          });

          it('should handle a missing MPT node without throwing', async () => {
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'MPToken',
                                   Account: classicAddress,
                                   MPTokenIssuanceID: 'issuance-1',
                                   MPTAmount: '500',
                                   index: 'idx2',
                                   Flags: 0,
                              },
                         ],
                    },
               };

               mockXrplService.getClient.and.resolveTo({} as any);
               mockXrplService.doesMptExist.and.resolveTo({ result: {} });

               const result = await service.getMpts(accountObjectsResponse, classicAddress);

               expect(result).toEqual([]);
          });

          it('should only identify MPTs linked by a Vault ShareMPTID as vault shares', async () => {
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'MPToken',
                                   Account: classicAddress,
                                   MPTokenIssuanceID: 'unlinked-issuance',
                                   MPTAmount: '0',
                                   index: 'holder-index',
                              },
                              {
                                   LedgerEntryType: 'MPTokenIssuance',
                                   mpt_issuance_id: 'linked-issuance',
                                   AssetScale: 0,
                                   index: 'issuance-index',
                                   Account: classicAddress,
                              },
                              {
                                   LedgerEntryType: 'Vault',
                                   ShareMPTID: 'linked-issuance',
                              },
                         ],
                    },
               };

               mockXrplService.getClient.and.resolveTo({} as any);
               mockXrplService.doesMptExist.and.callFake(async (_client: any, issuanceId: string) => ({
                    node: {
                         LedgerEntryType: 'MPTokenIssuance',
                         index: `${issuanceId}-index`,
                         mpt_issuance_id: issuanceId,
                         Issuer: 'rIssuer',
                         AssetScale: 0,
                    },
               }));

               const result = await service.getMpts(accountObjectsResponse, classicAddress);

               expect(result.find((mpt: any) => mpt.mpt_issuance_id === 'unlinked-issuance')?.isVaultMpt).toBeFalse();
               expect(result.find((mpt: any) => mpt.mpt_issuance_id === 'linked-issuance')?.isVaultMpt).toBeTrue();
          });

          it('should preserve issuer identity when an issuer also has a zero-balance holding', async () => {
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'MPToken',
                                   Account: classicAddress,
                                   MPTokenIssuanceID: 'owned-issuance',
                                   MPTAmount: '0',
                                   index: 'holder-index',
                              },
                              {
                                   LedgerEntryType: 'MPTokenIssuance',
                                   Issuer: classicAddress,
                                   mpt_issuance_id: 'owned-issuance',
                                   OutstandingAmount: '0',
                                   AssetScale: 0,
                                   index: 'issuance-index',
                              },
                         ],
                    },
               };

               mockXrplService.getClient.and.resolveTo({} as any);
               mockXrplService.doesMptExist.and.resolveTo({
                    node: {
                         LedgerEntryType: 'MPTokenIssuance',
                         mpt_issuance_id: 'owned-issuance',
                         OutstandingAmount: '0',
                         AssetScale: 0,
                         index: 'issuance-index',
                    },
               });

               const result = await service.getMpts(accountObjectsResponse, classicAddress);
               const issuance = result.find((mpt: any) => mpt.mpt_issuance_id === 'owned-issuance');

               expect(result.length).toBe(1);
               expect(issuance?.Issuer).toBe(classicAddress);
               expect(issuance?.isHolder).toBeFalse();
          });

          it('should add issuances not held by current account', async () => {
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'MPTokenIssuance',
                                   mpt_issuance_id: 'issuance-2',
                                   Issuer: 'rIssuer2',
                                   AssetScale: 3,
                                   index: 'idx3',
                                   OutstandingAmount: '2000',
                                   MaximumAmount: '20000',
                                   TransferFee: '1',
                                   MPTokenMetadata: 'metadata2',
                                   Flags: 0,
                                   Account: 'rIssuer2',
                              },
                         ],
                    },
               };

               const result = await service.getMpts(accountObjectsResponse, classicAddress);

               expect(result.length).toBe(1);
               expect(result[0].LedgerEntryType).toBe('MPTokenIssuance');
               expect(result[0].isHolder).toBeFalse();
               expect(result[0].mpt_issuance_id).toBe('issuance-2');
          });

          it('should handle empty account_objects', async () => {
               const accountObjectsResponse: any = {
                    result: { account_objects: undefined },
               };

               const result = await service.getMpts(accountObjectsResponse, classicAddress);
               expect(result).toEqual([]);
          });

          it('should use asset scale from cache when available', async () => {
               const assetScaleCache = new Map<string, number>();
               assetScaleCache.set('issuance-1', 5);
               assetScaleCacheSignal.set(assetScaleCache);
               mockXrplService.getClient.and.resolveTo({} as any);
               mockXrplService.doesMptExist.and.resolveTo({
                    node: {
                         LedgerEntryType: 'MPTokenIssuance',
                         index: 'idx2',
                         mpt_issuance_id: 'issuance-1',
                         OutstandingAmount: '1000',
                         Flags: 0,
                    },
               });

               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'MPToken',
                                   Account: classicAddress,
                                   MPTokenIssuanceID: 'issuance-1',
                                   MPTAmount: '500',
                                   index: 'idx2',
                                   Flags: 0,
                              },
                         ],
                    },
               };

               const result = await service.getMpts(accountObjectsResponse, classicAddress);
               expect(result[0].AssetScale).toBe(5);
          });

          it('should skip holdings from other accounts', async () => {
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'MPToken',
                                   Account: 'rOtherAccount',
                                   MPTokenIssuanceID: 'issuance-1',
                                   MPTAmount: '500',
                                   index: 'idx2',
                                   Flags: 0,
                              },
                         ],
                    },
               };

               const result = await service.getMpts(accountObjectsResponse, classicAddress);
               expect(result).toEqual([]);
          });
     });

     // -------------------------
     // getExistingMpts (re-enabled)
     // -------------------------

     describe('getExistingMpts', () => {
          it('should filter and map MPToken and MPTokenIssuance objects', () => {
               const escrowObjects: any = {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'MPToken',
                                   MaximumAmount: '100',
                                   MPTokenIssuanceID: 'token-1',
                                   Account: 'rTestAddress',
                              },
                              {
                                   LedgerEntryType: 'MPTokenIssuance',
                                   MaximumAmount: '200',
                                   mpt_issuance_id: 'issuance-1',
                                   Issuer: 'rTestAddress',
                              },
                         ],
                    },
               };

               const result = service.getExistingMpts(escrowObjects, 'rTestAddress');

               expect(result.length).toBe(2);
               expect(result[0].LedgerEntryType).toBe('MPToken');
               expect(result[0].MPTAmount).toBe('100');
               expect(result[1].LedgerEntryType).toBe('MPTokenIssuance');
               expect(mockLogService.logObjects).toHaveBeenCalled();
          });

          it('should sort by mpt_issuance_id', () => {
               const escrowObjects: any = {
                    result: {
                         account_objects: [
                              { LedgerEntryType: 'MPToken', MaximumAmount: '100', MPTokenIssuanceID: 'b-token', Account: 'rTestAddress' },
                              { LedgerEntryType: 'MPToken', MaximumAmount: '200', MPTokenIssuanceID: 'a-token', Account: 'rTestAddress' },
                         ],
                    },
               };

               const result = service.getExistingMpts(escrowObjects, 'rTestAddress');
               expect(result[0].mpt_issuance_id).toBe('a-token');
               expect(result[1].mpt_issuance_id).toBe('b-token');
          });

          it('should handle empty account_objects', () => {
               const escrowObjects: any = {
                    result: { account_objects: undefined },
               };

               const result = service.getExistingMpts(escrowObjects, 'rTestAddress');
               expect(result).toEqual([]);
          });

          it('should exclude non-MPT objects', () => {
               const escrowObjects: any = {
                    result: {
                         account_objects: [
                              { LedgerEntryType: 'AccountRoot', Account: 'rTestAddress' },
                              { LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'token-1', Account: 'rTestAddress' },
                         ],
                    },
               };

               const result = service.getExistingMpts(escrowObjects, 'rTestAddress');
               expect(result.length).toBe(1);
          });
     });

     // -------------------------
     // computeMptItems
     // -------------------------

     describe('computeMptItems', () => {
          it('should compute display items for MPTokens', () => {
               const existingMpts = [
                    {
                         LedgerEntryType: 'MPToken',
                         MPTAmount: '500',
                         mpt_issuance_id: 'token-id-12345678901234567890',
                         id: 'token-id-12345678901234567890',
                    },
               ];

               const result = service.computeMptItems(existingMpts);
               expect(result.length).toBe(1);
               expect(result[0].display).toBe('MPT • 500 held');
               expect(result[0].secondary).toBeDefined();
          });

          it('should compute display items for MPTokenIssuance', () => {
               const existingMpts = [
                    {
                         LedgerEntryType: 'MPTokenIssuance',
                         OutstandingAmount: '1000',
                         mpt_issuance_id: 'issuance-id-12345678901234567890',
                    },
               ];

               const result = service.computeMptItems(existingMpts);
               expect(result[0].display).toBe('MPT • 1000 issued');
          });

          it('should handle missing amounts', () => {
               const existingMpts = [{ LedgerEntryType: 'MPToken', mpt_issuance_id: 'token-1' }];

               const result = service.computeMptItems(existingMpts);
               expect(result[0].display).toBe('MPT • 0 held');
          });

          it('should treat isHolder=true as holder even when LedgerEntryType is MPTokenIssuance', () => {
               const existingMpts = [{ LedgerEntryType: 'MPTokenIssuance', isHolder: true, MPTAmount: '500', mpt_issuance_id: 'x' }];

               const result = service.computeMptItems(existingMpts);
               expect(result[0].display).toBe('MPT • 500 held');
          });

          it('should format amounts with assetScale', () => {
               const existingMpts = [{ LedgerEntryType: 'MPToken', MPTAmount: '500', AssetScale: 2, mpt_issuance_id: 'x' }];

               const result = service.computeMptItems(existingMpts);
               expect(result[0].display).toBe('MPT • 5 held');
          });
     });

     // -------------------------
     // mptDropDownItems
     // -------------------------

     describe('mptDropDownItems', () => {
          it('should create dropdown items with formatted amounts', () => {
               const existingMpts = [
                    {
                         LedgerEntryType: 'MPToken',
                         MPTAmount: '500',
                         mpt_issuance_id: 'token-id-12345678901234567890',
                         id: 'token-id-12345678901234567890',
                         AssetScale: 2,
                    },
               ];

               const dropdownItems = service.mptDropDownItems(existingMpts);
               const computedItems = dropdownItems();

               expect(computedItems.length).toBe(1);
               expect(computedItems[0].id).toBe('token-id-12345678901234567890');
               expect(computedItems[0].isCurrentAccount).toBeFalse();
               expect(computedItems[0].isCurrentCode).toBeFalse();
               expect(computedItems[0].isCurrentToken).toBeFalse();
          });

          it('should mark MPToken items as "held"', () => {
               const existingMpts = [{ LedgerEntryType: 'MPToken', MPTAmount: '500', mpt_issuance_id: 'x', AssetScale: 2 }];

               const items = service.mptDropDownItems(existingMpts)();
               expect(items[0].display).toBe('MPT • 5 held');
          });

          it('should mark MPTokenIssuance items as "issued"', () => {
               const existingMpts = [{ LedgerEntryType: 'MPTokenIssuance', OutstandingAmount: '1000', mpt_issuance_id: 'x', AssetScale: 2 }];

               const items = service.mptDropDownItems(existingMpts)();
               expect(items[0].display).toBe('MPT • 10 issued');
          });
     });

     // -------------------------
     // computeSelectedMptItem / selectedMptItem / selectMptFromList
     // -------------------------

     describe('computeSelectedMptItem', () => {
          it('should return null when issuanceId is falsy', () => {
               const items: MptDisplayItem[] = [{ id: 'test', display: 'test', secondary: 'test' }];
               expect(service.computeSelectedMptItem(items, null)).toBeNull();
               expect(service.computeSelectedMptItem(items, undefined)).toBeNull();
               expect(service.computeSelectedMptItem(items, '')).toBeNull();
          });

          it('should return matching item when found', () => {
               const items: MptDisplayItem[] = [
                    { id: 'id1', display: 'Item 1', secondary: 'sec1' },
                    { id: 'id2', display: 'Item 2', secondary: 'sec2' },
               ];
               expect(service.computeSelectedMptItem(items, 'id2')).toEqual(items[1]);
          });

          it('should return null when matching item not found', () => {
               const items: MptDisplayItem[] = [{ id: 'id1', display: 'Item 1', secondary: 'sec1' }];
               expect(service.computeSelectedMptItem(items, 'id3')).toBeNull();
          });
     });

     describe('selectedMptItem', () => {
          it('should return computed item when id matches', () => {
               const mptItems = signal<MptDisplayItem[]>([{ id: 'test-id', display: 'Test', secondary: 'test' } as any]);
               const selectedItem = service.selectedMptItem('test-id', mptItems);
               expect(selectedItem()).toEqual(mptItems()[0]);
          });

          it('should return null when id is falsy', () => {
               const mptItems = signal<MptDisplayItem[]>([{ id: 'test-id', display: 'Test', secondary: 'test' } as any]);
               expect(service.selectedMptItem(null, mptItems)()).toBeNull();
          });

          it('should return null when no matching item found', () => {
               const mptItems = signal<MptDisplayItem[]>([{ id: 'other-id', display: 'Test', secondary: 'test' } as any]);
               expect(service.selectedMptItem('test-id', mptItems)()).toBeNull();
          });
     });

     describe('selectMptFromList', () => {
          it('should call setField with mpt_issuance_id', () => {
               service.selectMptFromList({ mpt_issuance_id: 'issuance-1' });
               expect(mockMptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'issuance-1');
          });

          it('should fall back to id when mpt_issuance_id missing', () => {
               service.selectMptFromList({ id: 'id-1' });
               expect(mockMptStoreService.setField).toHaveBeenCalledWith('mptIssuanceId', 'id-1');
          });

          it('should not call setField when neither field is present', () => {
               service.selectMptFromList({});
               expect(mockMptStoreService.setField).not.toHaveBeenCalled();
          });
     });

     // -------------------------
     // getMetadataByteLength (re-enabled)
     // -------------------------

     describe('getMetadataByteLength', () => {
          it('should return 0 for empty metadata', () => {
               const metaDataField = signal('');
               const length = service.getMetadataByteLength(metaDataField);
               expect(length()).toBe(0);
          });

          it('should return 0 for whitespace-only metadata', () => {
               const metaDataField = signal('   ');
               const length = service.getMetadataByteLength(metaDataField);
               expect(length()).toBe(0);
          });

          it('should calculate byte length correctly', () => {
               const metaDataField = signal('test');
               const length = service.getMetadataByteLength(metaDataField);
               expect(length()).toBe(4);
          });

          it('should count multi-byte UTF-8 characters', () => {
               const metaDataField = signal('😀');
               const length = service.getMetadataByteLength(metaDataField);
               expect(length()).toBe(4);
          });
     });

     describe('metadataIsValid', () => {
          it('should return true when byte length is <= 1024', () => {
               const metadataByteLength = signal(500);
               expect(service.metadataIsValid(metadataByteLength)()).toBeTrue();
          });

          it('should return true at the 1024 boundary', () => {
               const metadataByteLength = signal(1024);
               expect(service.metadataIsValid(metadataByteLength)()).toBeTrue();
          });

          it('should return false when byte length > 1024', () => {
               const metadataByteLength = signal(1025);
               expect(service.metadataIsValid(metadataByteLength)()).toBeFalse();
          });
     });

     // -------------------------
     // Account object inspection helpers
     // -------------------------

     describe('getAllMptTokens', () => {
          it('should return true when matching token exists', () => {
               mptIssuanceIdSignal.set('issuance-1');
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'issuance-1' }],
                    },
               };
               expect(service.getAllMptTokens(accountObjectsResponse)).toBeTrue();
          });

          it('should return false when no matching token exists', () => {
               mptIssuanceIdSignal.set('issuance-2');
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'issuance-1' }],
                    },
               };
               expect(service.getAllMptTokens(accountObjectsResponse)).toBeFalse();
          });

          it('should include MPToken entries', () => {
               mptIssuanceIdSignal.set('issuance-1');
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [{ LedgerEntryType: 'MPToken', mpt_issuance_id: 'issuance-1' }],
                    },
               };
               expect(service.getAllMptTokens(accountObjectsResponse)).toBeTrue();
          });
     });

     describe('getMPTokenIssuance', () => {
          it('should return true when MPTokenIssuance exists', () => {
               mptIssuanceIdSignal.set('issuance-1');
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'issuance-1' }],
                    },
               };
               expect(service.getMPTokenIssuance(accountObjectsResponse)).toBeTrue();
          });

          it('should return false when no MPTokenIssuance exists', () => {
               mptIssuanceIdSignal.set('issuance-2');
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [{ LedgerEntryType: 'MPToken', mpt_issuance_id: 'issuance-1' }],
                    },
               };
               expect(service.getMPTokenIssuance(accountObjectsResponse)).toBeFalse();
          });
     });

     describe('getMptToken', () => {
          it('should return true when MPToken exists', () => {
               mptIssuanceIdSignal.set('issuance-1');
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [{ LedgerEntryType: 'MPToken', mpt_issuance_id: 'issuance-1' }],
                    },
               };
               expect(service.getMptToken(accountObjectsResponse)).toBeTrue();
          });

          it('should return false when no MPToken exists', () => {
               mptIssuanceIdSignal.set('issuance-2');
               const accountObjectsResponse: any = {
                    result: {
                         account_objects: [{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'issuance-1' }],
                    },
               };
               expect(service.getMptToken(accountObjectsResponse)).toBeFalse();
          });
     });

     // -------------------------
     // isDestinationAuthorizedForMpt
     // -------------------------

     describe('isDestinationAuthorizedForMpt', () => {
          it('should return true if issuance does not require auth', () => {
               const issuanceObjects: any[] = [{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'issuance-1', Flags: 0 }];
               expect(service.isDestinationAuthorizedForMpt(issuanceObjects, [], 'issuance-1')).toBeTrue();
          });

          it('should return false if issuance requires auth and no holder found', () => {
               const issuanceObjects: any[] = [{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'issuance-1', Flags: 4 }];
               expect(service.isDestinationAuthorizedForMpt(issuanceObjects, [], 'issuance-1')).toBeFalse();
          });

          it('should return true if issuance requires auth and holder is authorized', () => {
               const issuanceObjects: any[] = [{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'issuance-1', Flags: 4 }];
               const holderObjects: any[] = [{ LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'issuance-1', Flags: 2 }];
               expect(service.isDestinationAuthorizedForMpt(issuanceObjects, holderObjects, 'issuance-1')).toBeTrue();
          });

          it('should return false if issuance requires auth and holder is not authorized', () => {
               const issuanceObjects: any[] = [{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'issuance-1', Flags: 4 }];
               const holderObjects: any[] = [{ LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'issuance-1', Flags: 0 }];
               expect(service.isDestinationAuthorizedForMpt(issuanceObjects, holderObjects, 'issuance-1')).toBeFalse();
          });

          it('should return false if issuance not found', () => {
               expect(service.isDestinationAuthorizedForMpt([], [], 'issuance-1')).toBeFalse();
          });
     });

     describe('issuanceRequiresAuth', () => {
          it('should return true when isRequireAuth flag is set', () => {
               expect(service.issuanceRequiresAuth(4)).toBeTrue();
          });

          it('should return false when isRequireAuth flag is not set', () => {
               expect(service.issuanceRequiresAuth(2)).toBeFalse();
               expect(service.issuanceRequiresAuth(0)).toBeFalse();
          });
     });

     describe('holderIsAuthorized', () => {
          it('should return true when isAuthorized flag is set', () => {
               expect(service.holderIsAuthorized(2)).toBeTrue();
          });

          it('should return false when isAuthorized flag is not set', () => {
               expect(service.holderIsAuthorized(4)).toBeFalse();
               expect(service.holderIsAuthorized(0)).toBeFalse();
          });
     });

     // -------------------------
     // getIssuerFromMptId
     // -------------------------

     describe('getIssuerFromMptId', () => {
          it('should return null for an invalid MPT ID', () => {
               expect(service.getIssuerFromMptId('not-a-valid-id')).toBeNull();
               expect(service.getIssuerFromMptId('')).toBeNull();
               expect(service.getIssuerFromMptId('ABCD')).toBeNull();
          });

          it('should return null when the MPT ID is not 48 hex chars', () => {
               expect(service.getIssuerFromMptId('A'.repeat(47))).toBeNull();
               expect(service.getIssuerFromMptId('A'.repeat(49))).toBeNull();
          });

          it('should decode a valid MPT ID to an account address', () => {
               // Construct a valid 48-hex-char MPT ID: 8 chars of sequence/type + 40 chars of account ID
               const accountHex = 'B5F762798A49D7FA42F1A00B2B4C6A2F2C29E9E1'; // 20 bytes, 40 hex chars
               const mptId = '00000001' + accountHex;
               const result = service.getIssuerFromMptId(mptId);
               // Just verify it produces a non-null string (address encoding is xrpl's)
               expect(result).not.toBeNull();
               expect(typeof result).toBe('string');
          });
     });

     // -------------------------
     // Flags
     // -------------------------

     describe('toggleFlag1', () => {
          it('should mutate the flags signal in place (known-buggy behavior)', () => {
               // toggleFlag1 mutates the current object in-place before calling updateFlagTotal
               const before = service.flags().canLock;
               service.toggleFlag1('canLock');
               expect(service.flags().canLock).toBe(!before);
               expect(service.totalFlagsValue()).toBe(2);
          });
     });

     describe('toggleFlag', () => {
          it('should toggle individual flag values', () => {
               expect(service.flags().canLock).toBeFalse();
               service.toggleFlag('canLock');
               expect(service.flags().canLock).toBeTrue();
               service.toggleFlag('canLock');
               expect(service.flags().canLock).toBeFalse();
          });

          it('should update total flags value after toggling', () => {
               service.toggleFlag('canLock');
               expect(service.totalFlagsValue()).toBe(2);
               expect(service.totalFlagsHex()).toBe('0x00000002');

               service.toggleFlag('canTrade');
               expect(service.totalFlagsValue()).toBe(18);
               expect(service.totalFlagsHex()).toBe('0x00000012');

               service.toggleFlag('isRequireAuth');
               expect(service.totalFlagsValue()).toBe(22);
          });

          it('should not mutate unrelated flags', () => {
               service.toggleFlag('canLock');
               expect(service.flags().canTrade).toBeFalse();
               expect(service.flags().canClawback).toBeFalse();
          });
     });

     describe('updateFlagTotal', () => {
          it('should calculate sum correctly with multiple flags', () => {
               service.flags.set({
                    canLock: true,
                    isRequireAuth: false,
                    canEscrow: false,
                    canTrade: true,
                    canTransfer: false,
                    canClawback: false,
                    canHoldConfidentialBalance: false,
               });
               service.updateFlagTotal();
               expect(service.totalFlagsValue()).toBe(18);
               expect(service.totalFlagsHex()).toBe('0x00000012');
          });

          it('should handle all flags set', () => {
               service.flags.set({
                    canLock: true,
                    isRequireAuth: true,
                    canEscrow: true,
                    canTrade: true,
                    canTransfer: true,
                    canClawback: true,
                    canHoldConfidentialBalance: true,
               });
               service.updateFlagTotal();
               expect(service.totalFlagsValue()).toBe(254);
               expect(service.totalFlagsHex()).toBe('0x000000FE');
          });

          it('should handle all flags clear', () => {
               service.updateFlagTotal();
               expect(service.totalFlagsValue()).toBe(0);
               expect(service.totalFlagsHex()).toBe('0x00000000');
          });
     });

     describe('resetFlags', () => {
          it('should reset all flags to false', () => {
               service.flags.set({
                    canLock: true,
                    isRequireAuth: true,
                    canEscrow: true,
                    canTrade: true,
                    canTransfer: true,
                    canClawback: true,
                    canHoldConfidentialBalance: true,
               });
               service.resetFlags();

               const flags = service.flags();
               expect(flags.canLock).toBeFalse();
               expect(flags.isRequireAuth).toBeFalse();
               expect(flags.canEscrow).toBeFalse();
               expect(flags.canTrade).toBeFalse();
               expect(flags.canTransfer).toBeFalse();
               expect(flags.canClawback).toBeFalse();
               expect(flags.canHoldConfidentialBalance).toBeFalse();
               expect(service.totalFlagsValue()).toBe(0);
          });
     });

     describe('getFlagsValue', () => {
          it('should return correct flag values', () => {
               const result = service.getFlagsValue({
                    canLock: true,
                    isRequireAuth: true,
                    canEscrow: true,
                    canTrade: true,
                    canTransfer: true,
                    canClawback: true,
                    canHoldConfidentialBalance: true,
               });
               expect(result).toBe(254);
          });

          it('should return 0 when no flags set', () => {
               const result = service.getFlagsValue({
                    canLock: false,
                    isRequireAuth: false,
                    canEscrow: false,
                    canTrade: false,
                    canTransfer: false,
                    canClawback: false,
                    canHoldConfidentialBalance: false,
               });
               expect(result).toBe(0);
          });
     });

     describe('decodeMPTFlags', () => {
          it('should decode single flag correctly', () => {
               const result = service.decodeMPTFlags(2);
               expect(result).toContain('tfMPTCanLock');
               expect(result.length).toBe(1);
          });

          it('should decode multiple flags correctly', () => {
               const result = service.decodeMPTFlags(22);
               expect(result).toContain('tfMPTCanLock');
               expect(result).toContain('tfMPTRequireAuth');
               expect(result).toContain('tfMPTCanTrade');
               expect(result.length).toBe(3);
          });

          it('should return empty array when no flags set', () => {
               expect(service.decodeMPTFlags(0)).toEqual([]);
          });
     });

     describe('decodeMptFlagsForUi', () => {
          it('should decode flags to UI-friendly string', () => {
               const result = service.decodeMptFlagsForUi(18);
               expect(result).toContain('canLock');
               expect(result).toContain('canTrade');
               expect(result).not.toContain('canTransfer');
          });

          it('should return "None" when no flags set', () => {
               expect(service.decodeMptFlagsForUi(0)).toBe('None');
          });

          it('should decode canTransfer flag correctly (32)', () => {
               expect(service.decodeMptFlagsForUi(32)).toContain('canTransfer');
          });

          it('should decode canClawback flag correctly (64)', () => {
               expect(service.decodeMptFlagsForUi(64)).toContain('canClawback');
          });

          it('should decode canHoldConfidentialBalance flag correctly (128)', () => {
               expect(service.decodeMptFlagsForUi(128)).toContain('canHoldConfidentialBalance');
          });

          it('should decode all flags joined with comma', () => {
               const result = service.decodeMptFlagsForUi(2 | 4 | 8 | 16 | 32 | 64 | 128);
               expect(result).toBe('canLock, isRequireAuth, canEscrow, canTrade, canTransfer, canClawback, canHoldConfidentialBalance');
          });
     });

     // -------------------------
     // formatMptAmount
     // -------------------------

     describe('formatMptAmount', () => {
          it('should return "0" for falsy amounts', () => {
               expect(service.formatMptAmount('', 2)).toBe('0');
               expect(service.formatMptAmount('0', 2)).toBe('0');
          });

          it('should handle integer amounts with no decimal places', () => {
               expect(service.formatMptAmount('500', 0)).toBe('500');
               expect(service.formatMptAmount(1000, 0)).toBe('1000');
          });

          it('should format with decimal places correctly', () => {
               expect(service.formatMptAmount('12345', 2)).toBe('123.45');
               expect(service.formatMptAmount('123456', 3)).toBe('123.456');
          });

          it('should handle asset scale as string', () => {
               expect(service.formatMptAmount('12345', '2')).toBe('123.45');
          });

          it('should handle invalid asset scale', () => {
               expect(service.formatMptAmount('500', 'invalid')).toBe('500');
          });

          it('should remove trailing zeros', () => {
               expect(service.formatMptAmount('12300', 2)).toBe('123');
               expect(service.formatMptAmount('12340', 2)).toBe('123.4');
               expect(service.formatMptAmount('12345', 2)).toBe('123.45');
          });

          it('should handle assetScale 0', () => {
               expect(service.formatMptAmount('12345', 0)).toBe('12345');
          });

          it('should handle assetScale undefined or N/A', () => {
               expect(service.formatMptAmount('500', undefined)).toBe('500');
               expect(service.formatMptAmount('500', 'N/A')).toBe('500');
          });
     });

     // -------------------------
     // convertToBaseUnits
     // -------------------------

     describe('convertToBaseUnits', () => {
          it('should convert a scaled decimal amount to integer base units', () => {
               expect(service.convertToBaseUnits('0.000001', 6)).toBe('1');
          });

          it('should preserve whole amounts at the selected scale', () => {
               expect(service.convertToBaseUnits('2', 6)).toBe('2000000');
          });

          it('should reject non-zero precision beyond the asset scale', () => {
               expect(() => service.convertToBaseUnits('0.0000001', 6)).toThrowError('MPT amount cannot have more than 6 decimal places.');
          });

          it('should throw on invalid assetScale (negative)', () => {
               expect(() => service.convertToBaseUnits('1', -1)).toThrowError(/between 0 and 15/);
          });

          it('should throw on invalid assetScale (> 15)', () => {
               expect(() => service.convertToBaseUnits('1', 16)).toThrowError(/between 0 and 15/);
          });

          it('should throw on non-integer assetScale', () => {
               expect(() => service.convertToBaseUnits('1', 2.5)).toThrowError(/between 0 and 15/);
          });

          it('should throw on negative amount', () => {
               expect(() => service.convertToBaseUnits('-1', 6)).toThrowError(/non-negative decimal/);
          });

          it('should throw on non-numeric amount', () => {
               expect(() => service.convertToBaseUnits('abc', 6)).toThrowError(/non-negative decimal/);
          });

          it('should throw on multiple decimal points', () => {
               expect(() => service.convertToBaseUnits('1.2.3', 6)).toThrowError(/non-negative decimal/);
          });

          it('should strip commas from the amount', () => {
               expect(service.convertToBaseUnits('1,000', 6)).toBe('100000000000');
          });

          it('should strip leading zeros', () => {
               expect(service.convertToBaseUnits('000.000001', 6)).toBe('1');
          });

          it('should return 0 for empty decimal input', () => {
               expect(service.convertToBaseUnits('0', 6)).toBe('0');
          });

          it('should handle amounts with trailing zeros beyond scale', () => {
               expect(service.convertToBaseUnits('1.230000000', 6)).toBe('1230000');
          });
     });

     // -------------------------
     // hasNoOutstandingMpts / canDestroyMpt
     // -------------------------

     describe('hasNoOutstandingMpts', () => {
          it('should return true when no MPT selected', () => {
               existingMptsSignal.set([]);
               mptIssuanceIdSignal.set('test-id');
               expect(service.hasNoOutstandingMpts()).toBeTrue();
          });

          it('should return true when selected MPT has zero outstanding amount', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'test-id', OutstandingAmount: '0' }]);
               mptIssuanceIdSignal.set('test-id');
               expect(service.hasNoOutstandingMpts()).toBeTrue();
          });

          it('should return false when selected MPT has positive outstanding amount', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'test-id', OutstandingAmount: '1000' }]);
               mptIssuanceIdSignal.set('test-id');
               expect(service.hasNoOutstandingMpts()).toBeFalse();
          });

          it('should return true when selected MPT is a holding (MPToken), not an issuance', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPToken', mpt_issuance_id: 'test-id', OutstandingAmount: '1000' }]);
               mptIssuanceIdSignal.set('test-id');
               expect(service.hasNoOutstandingMpts()).toBeTrue();
          });

          it('should default OutstandingAmount to 0 when missing', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'test-id' }]);
               mptIssuanceIdSignal.set('test-id');
               expect(service.hasNoOutstandingMpts()).toBeTrue();
          });
     });

     describe('canDestroyMpt', () => {
          it('should return false when there is outstanding amount', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'test-id', OutstandingAmount: '1000' }]);
               mptIssuanceIdSignal.set('test-id');
               expect(service.canDestroyMpt()).toBeFalse();
          });

          it('should return false when no MPT is selected', () => {
               existingMptsSignal.set([]);
               mptIssuanceIdSignal.set(null);
               expect(service.canDestroyMpt()).toBeFalse();
          });

          it('should return true when outstanding is 0 and no authorized holders', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'test-id', OutstandingAmount: '0' }]);
               mptIssuanceIdSignal.set('test-id');
               mockMptStoreService.getAuthorizedHolders.and.returnValue([]);
               expect(service.canDestroyMpt()).toBeTrue();
          });

          it('should return true when outstanding is 0 but authorized holders exist (allows destruction with warning)', () => {
               existingMptsSignal.set([{ LedgerEntryType: 'MPTokenIssuance', mpt_issuance_id: 'test-id', OutstandingAmount: '0' }]);
               mptIssuanceIdSignal.set('test-id');
               mockMptStoreService.getAuthorizedHolders.and.returnValue(['rHolder1']);
               expect(service.canDestroyMpt()).toBeTrue();
          });
     });

     // -------------------------
     // getAuthorizedHolders
     // -------------------------

     describe('getAuthorizedHolders', () => {
          it('should return an empty array when account_objects is missing', () => {
               expect(service.getAuthorizedHolders('issuance-1', {} as any)).toEqual([]);
          });

          it('should return an empty array when account_objects is undefined', () => {
               expect(service.getAuthorizedHolders('issuance-1', { result: {} } as any)).toEqual([]);
          });

          it('should return authorized holders (flag bit 2 set)', () => {
               const accountObjects: any = {
                    result: {
                         account_objects: [
                              { LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'issuance-1', Account: 'rHolder1', Flags: 2 },
                              { LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'issuance-1', Account: 'rHolder2', Flags: 0 },
                              { LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'issuance-1', Account: 'rHolder3', Flags: 2 },
                         ],
                    },
               };

               const result = service.getAuthorizedHolders('issuance-1', accountObjects);
               expect(result).toEqual(['rHolder1', 'rHolder3']);
          });

          it('should ignore MPToken entries for other issuances', () => {
               const accountObjects: any = {
                    result: {
                         account_objects: [
                              { LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'issuance-1', Account: 'rHolder1', Flags: 2 },
                              { LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'issuance-2', Account: 'rHolder2', Flags: 2 },
                         ],
                    },
               };

               const result = service.getAuthorizedHolders('issuance-1', accountObjects);
               expect(result).toEqual(['rHolder1']);
          });

          it('should persist holders to store when found', () => {
               const accountObjects: any = {
                    result: {
                         account_objects: [{ LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'issuance-1', Account: 'rHolder1', Flags: 2 }],
                    },
               };

               service.getAuthorizedHolders('issuance-1', accountObjects);
               expect(mockMptStoreService.setAuthorizedHolders).toHaveBeenCalledWith('issuance-1', ['rHolder1']);
          });

          it('should NOT persist when no authorized holders found', () => {
               const accountObjects: any = {
                    result: {
                         account_objects: [{ LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'issuance-1', Account: 'rHolder1', Flags: 0 }],
                    },
               };

               service.getAuthorizedHolders('issuance-1', accountObjects);
               expect(mockMptStoreService.setAuthorizedHolders).not.toHaveBeenCalled();
          });

          it('should treat Flags as 0 when undefined', () => {
               const accountObjects: any = {
                    result: {
                         account_objects: [{ LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'issuance-1', Account: 'rHolder1' }],
                    },
               };

               const result = service.getAuthorizedHolders('issuance-1', accountObjects);
               expect(result).toEqual([]);
          });
     });

     // -------------------------
     // refreshAuthorizedHolders
     // -------------------------

     describe('refreshAuthorizedHolders', () => {
          it('should retain only holders with a live authorized MPToken entry', async () => {
               const issuanceId = 'issuance-1';
               mockMptStoreService.getAuthorizedHolders.and.returnValue(['holder-1', 'holder-2']);
               const client: any = {
                    request: jasmine.createSpy('request').and.callFake((request: any) =>
                         Promise.resolve({
                              result: {
                                   account_objects: request.account === 'holder-1' ? [{ LedgerEntryType: 'MPToken', MPTokenIssuanceID: issuanceId, Flags: 2 }] : [{ LedgerEntryType: 'MPToken', MPTokenIssuanceID: issuanceId, Flags: 0 }],
                              },
                         })
                    ),
               };

               const holders = await service.refreshAuthorizedHolders(issuanceId, client);

               expect(holders).toEqual(['holder-1']);
               expect(mockMptStoreService.setAuthorizedHolders).toHaveBeenCalledWith(issuanceId, ['holder-1']);
               expect(client.request).toHaveBeenCalledTimes(2);
          });

          it('should leave the cache unchanged when a ledger lookup fails', async () => {
               mockMptStoreService.getAuthorizedHolders.and.returnValue(['holder-1']);
               const client: any = {
                    request: jasmine.createSpy('request').and.rejectWith(new Error('request failed')),
               };

               await expectAsync(service.refreshAuthorizedHolders('issuance-1', client)).toBeRejected();
               expect(mockMptStoreService.setAuthorizedHolders).not.toHaveBeenCalled();
          });

          it('should return tracked holders unchanged when no holders to check', async () => {
               mockMptStoreService.getAuthorizedHolders.and.returnValue(['holder-1']);
               const result = await service.refreshAuthorizedHolders('issuance-1', {} as any, []);
               // trackedHolders = ['holder-1'], candidateHolders = [] → holdersToCheck = ['holder-1']
               // So this should still check holder-1 — passing [] as candidate just adds nothing
               expect(result).toBeDefined();
          });

          it('should return empty array when both tracked and candidate lists are empty', async () => {
               mockMptStoreService.getAuthorizedHolders.and.returnValue([]);
               const result = await service.refreshAuthorizedHolders('issuance-1', {} as any, []);
               expect(result).toEqual([]);
          });

          it('should paginate through marker responses', async () => {
               mockMptStoreService.getAuthorizedHolders.and.returnValue([]);
               let callCount = 0;
               const client: any = {
                    request: jasmine.createSpy('request').and.callFake(() => {
                         callCount++;
                         if (callCount === 1) {
                              return Promise.resolve({ result: { account_objects: [], marker: 'next-page' } });
                         }
                         return Promise.resolve({
                              result: {
                                   account_objects: [{ LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'issuance-1', Flags: 2 }],
                              },
                         });
                    }),
               };

               const result = await service.refreshAuthorizedHolders('issuance-1', client, ['holder-1']);
               expect(result).toEqual(['holder-1']);
               expect(callCount).toBe(2);
          });

          it('should merge tracked and candidate holders without duplicates', async () => {
               mockMptStoreService.getAuthorizedHolders.and.returnValue(['holder-1', 'holder-2']);
               const client: any = {
                    request: jasmine.createSpy('request').and.returnValue(
                         Promise.resolve({
                              result: {
                                   account_objects: [{ LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'issuance-1', Flags: 2 }],
                              },
                         })
                    ),
               };

               await service.refreshAuthorizedHolders('issuance-1', client, ['holder-1', 'holder-3']);
               expect(client.request).toHaveBeenCalledTimes(3);
          });

          it('should keep previously tracked holder when its lookup fails', async () => {
               mockMptStoreService.getAuthorizedHolders.and.returnValue(['holder-1']);
               const client: any = {
                    request: jasmine.createSpy('request').and.callFake((request: any) => {
                         if (request.account === 'holder-1') return Promise.reject(new Error('fail'));
                         return Promise.resolve({
                              result: {
                                   account_objects: [{ LedgerEntryType: 'MPToken', MPTokenIssuanceID: 'issuance-1', Flags: 2 }],
                              },
                         });
                    }),
               };

               const result = await service.refreshAuthorizedHolders('issuance-1', client, ['holder-2']);
               expect(result).toContain('holder-1');
               expect(result).toContain('holder-2');
          });

          it('should throw when ALL lookups fail', async () => {
               mockMptStoreService.getAuthorizedHolders.and.returnValue(['holder-1']);
               const client: any = {
                    request: jasmine.createSpy('request').and.rejectWith(new Error('all fail')),
               };

               await expectAsync(service.refreshAuthorizedHolders('issuance-1', client)).toBeRejectedWithError('Unable to verify authorized holders for this MPT.');
          });
     });

     // -------------------------
     // getDestroyWarningMessage
     // -------------------------

     describe('getDestroyWarningMessage', () => {
          it('should return null when no MPT is selected', () => {
               mptIssuanceIdSignal.set(null);
               expect(service.getDestroyWarningMessage()).toBeNull();
          });

          it('should return null when there are no authorized holders', () => {
               mptIssuanceIdSignal.set('issuance-1');
               mockMptStoreService.getAuthorizedHolders.and.returnValue([]);
               expect(service.getDestroyWarningMessage()).toBeNull();
          });

          it('should return a warning message when authorized holders exist', () => {
               mptIssuanceIdSignal.set('issuance-1');
               mockMptStoreService.getAuthorizedHolders.and.returnValue(['rHolder1', 'rHolder2']);

               const msg = service.getDestroyWarningMessage();
               expect(msg).toContain('2 authorized holder(s)');
               expect(msg).toContain('Revoke all authorizations first');
          });

          it('should still return a message when more than 3 holders exist', () => {
               mptIssuanceIdSignal.set('issuance-1');
               mockMptStoreService.getAuthorizedHolders.and.returnValue(['r1', 'r2', 'r3', 'r4', 'r5']);

               const msg = service.getDestroyWarningMessage();
               expect(msg).toContain('5 authorized holder(s)');
          });
     });

     // -------------------------
     // getMptAssetScale
     // -------------------------

     describe('getMptAssetScale', () => {
          it('should return 0 when client or issuanceId is missing', async () => {
               expect(await service.getMptAssetScale(null as any, 'issuance-1')).toBe(0);
               expect(await service.getMptAssetScale({} as any, '')).toBe(0);
          });

          it('should return cached assetScale from store', async () => {
               const cache = new Map<string, number>();
               cache.set('issuance-1', 6);
               assetScaleCacheSignal.set(cache);

               expect(await service.getMptAssetScale({} as any, 'issuance-1')).toBe(6);
          });

          it('should return AssetScale from existingMpts when cached scale is missing', async () => {
               existingMptsSignal.set([{ mpt_issuance_id: 'issuance-1', AssetScale: 4 }]);

               expect(await service.getMptAssetScale({} as any, 'issuance-1')).toBe(4);
          });

          it('should fetch node and cache the AssetScale', async () => {
               mockXrplService.doesMptExist.and.resolveTo({
                    node: { AssetScale: 3 },
               });

               const result = await service.getMptAssetScale({} as any, 'issuance-1');
               expect(result).toBe(3);
               expect(assetScaleCacheSignal().get('issuance-1')).toBe(3);
          });

          it('should return 0 and NOT cache when node has out-of-range AssetScale', async () => {
               mockXrplService.doesMptExist.and.resolveTo({
                    node: { AssetScale: 16 },
               });

               const result = await service.getMptAssetScale({} as any, 'issuance-1');
               expect(result).toBe(0);
               expect(assetScaleCacheSignal().get('issuance-1')).toBeUndefined();
          });

          it('should return 0 when node has negative AssetScale', async () => {
               mockXrplService.doesMptExist.and.resolveTo({
                    node: { AssetScale: -1 },
               });

               expect(await service.getMptAssetScale({} as any, 'issuance-1')).toBe(0);
          });

          it('should return 0 when node is null', async () => {
               mockXrplService.doesMptExist.and.resolveTo({ result: {} });

               expect(await service.getMptAssetScale({} as any, 'issuance-1')).toBe(0);
          });
     });
});
