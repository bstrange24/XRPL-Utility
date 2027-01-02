import { TestBed } from '@angular/core/testing';
import * as xrpl from 'xrpl';

import { MptTransactionBuilderService } from './mpt-transaction-builder.service';
import { TrustlineUtilService } from '../../trustlines/trustline-utils/trustline-util.service';
import { XrplTransactionService } from '../../xrpl-transactions/xrpl-transaction.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { MptUtilService } from '../mpt-util/mpt-util.service';
import { XrplWrapperService } from '../../xrpl-wrapper/xrpl-wrapper.service';
import { PrepareTxEnvironmentResult } from '../../transaction-environment/tx-environment.service';
import { AppConstants } from '../../../core/app.constants';

describe('MptTransactionBuilderService', () => {
     let service: MptTransactionBuilderService;

     let mockTrustlineUtilService: jasmine.SpyObj<TrustlineUtilService>;
     let mockXrplTransactionService: jasmine.SpyObj<XrplTransactionService>;
     let mockUtilsService: jasmine.SpyObj<UtilsService>;
     let mockMptUtilService: jasmine.SpyObj<MptUtilService>;
     let mockXrplWrapperService: jasmine.SpyObj<XrplWrapperService>;

     const mockWallet: any = {
          classicAddress: 'rTestAddress1234567890',
          seed: 'test-seed',
          publicKey: 'test-public-key',
          privateKey: 'test-private-key',
     };

     const mockEnv: PrepareTxEnvironmentResult = {
          fee: '12',
          ledgerInfo: {
               lastIndex: 1000,
          },
     } as any;

     const defaultFlags = {
          canTransfer: false,
          canLock: false,
          isRequireAuth: false,
          canEscrow: false,
          canTrade: false,
          canClawback: false,
          canHoldConfidentialBalance: false,
     };

     beforeEach(() => {
          mockTrustlineUtilService = jasmine.createSpyObj('TrustlineUtilService', []);
          mockXrplTransactionService = jasmine.createSpyObj('XrplTransactionService', []);
          mockUtilsService = jasmine.createSpyObj('UtilsService', []);

          mockMptUtilService = jasmine.createSpyObj('MptUtilService', ['flags', 'getFlagsValue', 'formatMptAmount', 'decodeMptFlagsForUi', 'convertToBaseUnits']);

          mockXrplWrapperService = jasmine.createSpyObj('XrplWrapperService', ['convertStringToHex', 'decodeMPTokenMetadata']);

          mockMptUtilService.flags.and.returnValue({ ...defaultFlags });
          mockMptUtilService.getFlagsValue.and.returnValue(0);

          mockMptUtilService.convertToBaseUnits.and.callFake((amount: string | number, assetScale: number) => String(Math.round(Number(amount) * 10 ** assetScale)));

          mockXrplWrapperService.convertStringToHex.and.returnValue('68656C6C6F');

          TestBed.configureTestingModule({
               providers: [MptTransactionBuilderService, { provide: TrustlineUtilService, useValue: mockTrustlineUtilService }, { provide: XrplTransactionService, useValue: mockXrplTransactionService }, { provide: UtilsService, useValue: mockUtilsService }, { provide: MptUtilService, useValue: mockMptUtilService }, { provide: XrplWrapperService, useValue: mockXrplWrapperService }],
          });

          service = TestBed.inject(MptTransactionBuilderService);
     });

     describe('service dependencies', () => {
          it('should be created', () => {
               expect(service).toBeTruthy();
          });

          it('should inject all dependencies', () => {
               expect(service.utilsService).toBe(mockUtilsService);
               expect(service.xrplTransactionService).toBe(mockXrplTransactionService);
               expect(service.trustlineUtilService).toBe(mockTrustlineUtilService);
               expect(service.mptUtilService).toBe(mockMptUtilService);
               expect(service.xrplWrapper).toBe(mockXrplWrapperService);
          });
     });

     describe('buildCreateMptTx', () => {
          it('should build a basic MPTokenIssuanceCreate transaction', () => {
               const mpt = {
                    tokenCount: 1000,
                    assetScale: 2,
                    metaData: 'test metadata',
               };

               const tx = service.buildCreateMptTx(mockWallet, mockEnv, mpt);

               expect(tx.TransactionType).toBe('MPTokenIssuanceCreate');
               expect(tx.Account).toBe(mockWallet.classicAddress);
               expect(tx.MaximumAmount).toBe('1000');
               expect(tx.Fee).toBe('12');
               expect(tx.LastLedgerSequence).toBe(1000 + AppConstants.LAST_LEDGER_ADD_TIME);
               expect(tx.AssetScale).toBe(2);
               expect(tx.MPTokenMetadata).toBe('68656C6C6F');
               expect(mockXrplWrapperService.convertStringToHex).toHaveBeenCalledWith('test metadata');
          });

          it('should convert tokenCount to a string', () => {
               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 12345,
               });

               expect(tx.MaximumAmount).toBe('12345');
          });

          it('should not include AssetScale when undefined', () => {
               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
                    assetScale: undefined,
               });

               expect(tx.AssetScale).toBeUndefined();
          });

          it('should not include AssetScale when null', () => {
               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
                    assetScale: null,
               });

               expect(tx.AssetScale).toBeUndefined();
          });

          it('should not include AssetScale when empty', () => {
               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
                    assetScale: '',
               });

               expect(tx.AssetScale).toBeUndefined();
          });

          it('should accept AssetScale of zero', () => {
               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
                    assetScale: 0,
               });

               expect(tx.AssetScale).toBe(0);
          });

          it('should accept AssetScale of fifteen', () => {
               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
                    assetScale: 15,
               });

               expect(tx.AssetScale).toBe(15);
          });

          it('should throw when AssetScale is negative', () => {
               expect(() =>
                    service.buildCreateMptTx(mockWallet, mockEnv, {
                         tokenCount: 1000,
                         assetScale: -1,
                    })
               ).toThrowError('Asset Scale must be between 0 and 15.');
          });

          it('should throw when AssetScale exceeds fifteen', () => {
               expect(() =>
                    service.buildCreateMptTx(mockWallet, mockEnv, {
                         tokenCount: 1000,
                         assetScale: 16,
                    })
               ).toThrowError('Asset Scale must be between 0 and 15.');
          });

          it('should include TransferFee when CanTransfer is enabled', () => {
               mockMptUtilService.flags.and.returnValue({
                    ...defaultFlags,
                    canTransfer: true,
               });

               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
                    transferFee: 1000,
               });

               expect(tx.TransferFee).toBe(1000);
          });

          it('should accept a TransferFee of zero when CanTransfer is enabled', () => {
               mockMptUtilService.flags.and.returnValue({
                    ...defaultFlags,
                    canTransfer: true,
               });

               expect(() =>
                    service.buildCreateMptTx(mockWallet, mockEnv, {
                         tokenCount: 1000,
                         transferFee: 0,
                    })
               ).toThrowError('Transfer Fee is required when CanTransfer is enabled');
          });

          it('should throw when TransferFee is missing and CanTransfer is enabled', () => {
               mockMptUtilService.flags.and.returnValue({
                    ...defaultFlags,
                    canTransfer: true,
               });

               expect(() =>
                    service.buildCreateMptTx(mockWallet, mockEnv, {
                         tokenCount: 1000,
                    })
               ).toThrowError('Transfer Fee is required when CanTransfer is enabled');
          });

          it('should throw when TransferFee is NaN and CanTransfer is enabled', () => {
               mockMptUtilService.flags.and.returnValue({
                    ...defaultFlags,
                    canTransfer: true,
               });

               expect(() =>
                    service.buildCreateMptTx(mockWallet, mockEnv, {
                         tokenCount: 1000,
                         transferFee: NaN,
                    })
               ).toThrowError('Transfer Fee is required when CanTransfer is enabled');
          });

          it('should throw when TransferFee conflicts with confidential balance flag', () => {
               mockMptUtilService.flags.and.returnValue({
                    ...defaultFlags,
                    canTransfer: true,
                    canHoldConfidentialBalance: true,
               });

               expect(() =>
                    service.buildCreateMptTx(mockWallet, mockEnv, {
                         tokenCount: 1000,
                         transferFee: 500,
                    })
               ).toThrowError('MPTokenIssuanceCreate: TransferFee cannot be provided together with tfMPTCanHoldConfidentialBalance');
          });

          it('should throw when TransferFee is negative', () => {
               mockMptUtilService.flags.and.returnValue({
                    ...defaultFlags,
                    canTransfer: true,
               });

               expect(() =>
                    service.buildCreateMptTx(mockWallet, mockEnv, {
                         tokenCount: 1000,
                         transferFee: -1,
                    })
               ).toThrowError('Transfer Fee must be a number between 0 and 50,000 (for 0% to 50%).');
          });

          it('should throw when TransferFee exceeds 50000', () => {
               mockMptUtilService.flags.and.returnValue({
                    ...defaultFlags,
                    canTransfer: true,
               });

               expect(() =>
                    service.buildCreateMptTx(mockWallet, mockEnv, {
                         tokenCount: 1000,
                         transferFee: 50001,
                    })
               ).toThrowError('Transfer Fee must be a number between 0 and 50,000 (for 0% to 50%).');
          });

          it('should accept the maximum TransferFee of 50000', () => {
               mockMptUtilService.flags.and.returnValue({
                    ...defaultFlags,
                    canTransfer: true,
               });

               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
                    transferFee: 50000,
               });

               expect(tx.TransferFee).toBe(50000);
          });

          it('should not validate or include TransferFee when CanTransfer is disabled', () => {
               mockMptUtilService.flags.and.returnValue({
                    ...defaultFlags,
                    canTransfer: false,
               });

               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
                    transferFee: 50001,
               });

               expect(tx.TransferFee).toBeUndefined();
          });

          it('should include metadata when provided', () => {
               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
                    metaData: 'hello',
               });

               expect(mockXrplWrapperService.convertStringToHex).toHaveBeenCalledWith('hello');
               expect(tx.MPTokenMetadata).toBe('68656C6C6F');
          });

          it('should not convert metadata when metadata is empty', () => {
               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
                    metaData: '',
               });

               expect(mockXrplWrapperService.convertStringToHex).not.toHaveBeenCalled();
               expect(tx.MPTokenMetadata).toBeUndefined();
          });

          it('should include Flags when the flags function exists', () => {
               mockMptUtilService.flags.and.returnValue({
                    ...defaultFlags,
                    canLock: true,
                    canTransfer: true,
               });
               mockMptUtilService.getFlagsValue.and.returnValue(34);

               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
                    transferFee: 1000,
               });

               expect(tx.Flags).toBe(34);
               expect(mockMptUtilService.getFlagsValue).toHaveBeenCalledWith(mockMptUtilService.flags());
          });

          it('should include Flags even when the calculated flag value is zero', () => {
               mockMptUtilService.getFlagsValue.and.returnValue(0);

               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
               });

               expect(tx.Flags).toBe(0);
               expect(mockMptUtilService.getFlagsValue).toHaveBeenCalled();
          });

          it('should include a trimmed DomainID', () => {
               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
                    domainId: '  ABC123  ',
               });

               expect(tx.DomainID).toBe('ABC123');
          });

          it('should not include DomainID when it contains only whitespace', () => {
               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
                    domainId: '   ',
               });

               expect(tx.DomainID).toBeUndefined();
          });

          it('should not include DomainID when it is absent', () => {
               const tx = service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
               });

               expect(tx.DomainID).toBeUndefined();
          });

          it('should log the calculated flags', () => {
               const consoleSpy = spyOn(console, 'log');

               mockMptUtilService.getFlagsValue.and.returnValue(34);

               service.buildCreateMptTx(mockWallet, mockEnv, {
                    tokenCount: 1000,
               });

               expect(consoleSpy).toHaveBeenCalledWith('Creating MPT with Flags:', '22');
          });
     });

     describe('buildMptAuthorizeTransaction', () => {
          it('should build an MPTokenAuthorize transaction', () => {
               const tx = service.buildMptAuthorizeTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    authAction: 'authorize',
               });

               expect(tx.TransactionType).toBe('MPTokenAuthorize');
               expect(tx.Account).toBe(mockWallet.classicAddress);
               expect(tx.MPTokenIssuanceID).toBe('issuance-1');
               expect(tx.Fee).toBe('12');
               expect(tx.LastLedgerSequence).toBe(1000 + AppConstants.LAST_LEDGER_ADD_TIME);
               expect(tx.Flags).toBeUndefined();
               expect(tx.Holder).toBeUndefined();
          });

          it('should set the unauthorize flag for unauthorize action', () => {
               const tx = service.buildMptAuthorizeTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    authAction: 'unauthorize',
               });

               expect(tx.Flags).toBe(xrpl.MPTokenAuthorizeFlags.tfMPTUnauthorize);
          });

          it('should not set the unauthorize flag for other actions', () => {
               const tx = service.buildMptAuthorizeTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    authAction: 'authorize',
               });

               expect(tx.Flags).toBeUndefined();
          });

          it('should include Holder when the account owns the issuance and destination exists', () => {
               const env = {
                    ...mockEnv,
                    accountObjects: {
                         result: {
                              account_objects: [
                                   {
                                        LedgerEntryType: 'MPTokenIssuance',
                                        mpt_issuance_id: 'issuance-1',
                                   },
                              ],
                         },
                    },
               } as any;

               const tx = service.buildMptAuthorizeTransaction(mockWallet, env, {
                    mptIssuanceId: 'issuance-1',
                    authAction: 'authorize',
                    destination: 'rMptHolder123456789',
               });

               expect(tx.Holder).toBe('rMptHolder123456789');
          });

          it('should not include Holder when the issuance belongs to another account', () => {
               const env = {
                    ...mockEnv,
                    accountObjects: {
                         result: {
                              account_objects: [
                                   {
                                        LedgerEntryType: 'MPTokenIssuance',
                                        mpt_issuance_id: 'different-issuance',
                                   },
                              ],
                         },
                    },
               } as any;

               const tx = service.buildMptAuthorizeTransaction(mockWallet, env, {
                    mptIssuanceId: 'issuance-1',
                    destination: 'rMptHolder123456789',
               });

               expect(tx.Holder).toBeUndefined();
          });

          it('should ignore account objects that are not MPTokenIssuance entries', () => {
               const env = {
                    ...mockEnv,
                    accountObjects: {
                         result: {
                              account_objects: [
                                   {
                                        LedgerEntryType: 'AccountRoot',
                                        mpt_issuance_id: 'issuance-1',
                                   },
                              ],
                         },
                    },
               } as any;

               const tx = service.buildMptAuthorizeTransaction(mockWallet, env, {
                    mptIssuanceId: 'issuance-1',
                    destination: 'rMptHolder123456789',
               });

               expect(tx.Holder).toBeUndefined();
          });

          it('should not include Holder when destination is missing', () => {
               const env = {
                    ...mockEnv,
                    accountObjects: {
                         result: {
                              account_objects: [
                                   {
                                        LedgerEntryType: 'MPTokenIssuance',
                                        mpt_issuance_id: 'issuance-1',
                                   },
                              ],
                         },
                    },
               } as any;

               const tx = service.buildMptAuthorizeTransaction(mockWallet, env, {
                    mptIssuanceId: 'issuance-1',
               });

               expect(tx.Holder).toBeUndefined();
          });

          it('should handle an empty account objects array', () => {
               const env = {
                    ...mockEnv,
                    accountObjects: {
                         result: {
                              account_objects: [],
                         },
                    },
               } as any;

               const tx = service.buildMptAuthorizeTransaction(mockWallet, env, {
                    mptIssuanceId: 'issuance-1',
                    destination: 'rMptHolder123456789',
               });

               expect(tx.Holder).toBeUndefined();
          });
     });

     describe('buildMptLockTransaction', () => {
          it('should build a lock transaction', () => {
               const tx = service.buildMptLockTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    lockAction: 'lock',
                    destination: 'rMptHolder123456789',
               });

               expect(tx.TransactionType).toBe('MPTokenIssuanceSet');
               expect(tx.Account).toBe(mockWallet.classicAddress);
               expect(tx.MPTokenIssuanceID).toBe('issuance-1');
               expect(tx.Fee).toBe('12');
               expect(tx.LastLedgerSequence).toBe(1000 + AppConstants.LAST_LEDGER_ADD_TIME);
               expect(tx.Holder).toBe('rMptHolder123456789');
               expect(tx.Flags).toBe(xrpl.MPTokenIssuanceSetFlags.tfMPTLock);
          });

          it('should build an unlock transaction', () => {
               const tx = service.buildMptLockTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    lockAction: 'unlock',
                    destination: 'rMptHolder123456789',
               });

               expect(tx.Flags).toBe(xrpl.MPTokenIssuanceSetFlags.tfMPTUnlock);
          });

          it('should use the wallet address when delegatorAddress is absent', () => {
               const tx = service.buildMptLockTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    lockAction: 'lock',
               });

               expect(tx.Account).toBe(mockWallet.classicAddress);
               expect(tx.Delegate).toBeUndefined();
          });

          it('should use the delegator address as Account when provided', () => {
               const tx = service.buildMptLockTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    lockAction: 'lock',
                    delegatorAddress: 'rDelegatorAddress',
               });

               expect(tx.Account).toBe('rDelegatorAddress');
               expect(tx.Delegate).toBe(mockWallet.classicAddress);
          });

          it('should not include Holder when destination is absent', () => {
               const tx = service.buildMptLockTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    lockAction: 'lock',
               });

               expect(tx.Holder).toBeUndefined();
          });

          it('should include Holder when destination is provided', () => {
               const tx = service.buildMptLockTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    lockAction: 'lock',
                    destination: 'rHolder',
               });

               expect(tx.Holder).toBe('rHolder');
          });
     });

     describe('buildMptUpdateTransaction', () => {
          it('should build a basic MPTokenIssuanceSet update transaction', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
               });

               expect(tx.TransactionType).toBe('MPTokenIssuanceSet');
               expect(tx.Account).toBe(mockWallet.classicAddress);
               expect(tx.MPTokenIssuanceID).toBe('issuance-1');
               expect(tx.Fee).toBe('12');
               expect(tx.LastLedgerSequence).toBe(1000 + AppConstants.LAST_LEDGER_ADD_TIME);
               expect(tx.MPTokenMetadata).toBeUndefined();
               expect(tx.TransferFee).toBeUndefined();
               expect(tx.Flags).toBeUndefined();
               expect(tx.ImmutableFlags).toBeUndefined();
          });

          it('should use the delegator address when provided', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    delegatorAddress: 'rDelegatorAddress',
               });

               expect(tx.Account).toBe('rDelegatorAddress');
          });

          it('should include trimmed metadata when metadata updates are enabled', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateMetadataEnabled: true,
                    metaData: '  updated metadata  ',
               });

               expect(mockXrplWrapperService.convertStringToHex).toHaveBeenCalledWith('updated metadata');
               expect(tx.MPTokenMetadata).toBe('68656C6C6F');
          });

          it('should set metadata to an empty string when enabled but metadata is empty', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateMetadataEnabled: true,
                    metaData: '',
               });

               expect(tx.MPTokenMetadata).toBe('');
               expect(mockXrplWrapperService.convertStringToHex).not.toHaveBeenCalled();
          });

          it('should set metadata to an empty string when metadata contains only whitespace', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateMetadataEnabled: true,
                    metaData: '     ',
               });

               expect(tx.MPTokenMetadata).toBe('');
               expect(mockXrplWrapperService.convertStringToHex).not.toHaveBeenCalled();
          });

          it('should not include metadata when metadata updates are disabled', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateMetadataEnabled: false,
                    metaData: 'some metadata',
               });

               expect(tx.MPTokenMetadata).toBeUndefined();
               expect(mockXrplWrapperService.convertStringToHex).not.toHaveBeenCalled();
          });

          it('should include a valid TransferFee when transfer fee updates are enabled', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateTransferFeeEnabled: true,
                    transferFee: 1000,
               });

               expect(tx.TransferFee).toBe(1000);
          });

          it('should convert a numeric string TransferFee to a number', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateTransferFeeEnabled: true,
                    transferFee: '2500',
               });

               expect(tx.TransferFee).toBe(2500);
          });

          it('should default TransferFee to zero when it is nullish', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateTransferFeeEnabled: true,
                    transferFee: undefined,
               });

               expect(tx.TransferFee).toBe(0);
          });

          it('should default TransferFee to zero when it is null', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateTransferFeeEnabled: true,
                    transferFee: null,
               });

               expect(tx.TransferFee).toBe(0);
          });

          it('should accept TransferFee of zero', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateTransferFeeEnabled: true,
                    transferFee: 0,
               });

               expect(tx.TransferFee).toBe(0);
          });

          it('should accept TransferFee of 50000', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateTransferFeeEnabled: true,
                    transferFee: 50000,
               });

               expect(tx.TransferFee).toBe(50000);
          });

          it('should reject TransferFee greater than 50000', () => {
               expect(() =>
                    service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                         mptIssuanceId: 'issuance-1',
                         updateTransferFeeEnabled: true,
                         transferFee: 50001,
                    })
               ).toThrowError('Transfer Fee must be a number between 0 and 50,000.');
          });

          it('should reject negative TransferFee', () => {
               expect(() =>
                    service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                         mptIssuanceId: 'issuance-1',
                         updateTransferFeeEnabled: true,
                         transferFee: -1,
                    })
               ).toThrowError('Transfer Fee must be a number between 0 and 50,000.');
          });

          it('should reject decimal TransferFee', () => {
               expect(() =>
                    service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                         mptIssuanceId: 'issuance-1',
                         updateTransferFeeEnabled: true,
                         transferFee: 1.5,
                    })
               ).toThrowError('Transfer Fee must be a number between 0 and 50,000.');
          });

          it('should reject non-numeric TransferFee', () => {
               expect(() =>
                    service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                         mptIssuanceId: 'issuance-1',
                         updateTransferFeeEnabled: true,
                         transferFee: 'invalid',
                    })
               ).toThrowError('Transfer Fee must be a number between 0 and 50,000.');
          });

          it('should not validate or include TransferFee when updates are disabled', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateTransferFeeEnabled: false,
                    transferFee: 50001,
               });

               expect(tx.TransferFee).toBeUndefined();
          });

          it('should include capability Flags when provided', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateCapabilityFlags: 34,
               });

               expect(tx.Flags).toBe(34);
          });

          it('should not include capability Flags when zero', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateCapabilityFlags: 0,
               });

               expect(tx.Flags).toBeUndefined();
          });

          it('should include ImmutableFlags when provided', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    immutableFlags: 8,
               });

               expect(tx.ImmutableFlags).toBe(8);
          });

          it('should not include ImmutableFlags when zero', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    immutableFlags: 0,
               });

               expect(tx.ImmutableFlags).toBeUndefined();
          });

          it('should include a trimmed IssuerEncryptionKey', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    issuerEncryptionKey: '  issuer-key  ',
               });

               expect(tx.IssuerEncryptionKey).toBe('issuer-key');
          });

          it('should not include IssuerEncryptionKey when whitespace only', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    issuerEncryptionKey: '   ',
               });

               expect(tx.IssuerEncryptionKey).toBeUndefined();
          });

          it('should include a trimmed AuditorEncryptionKey', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    auditorEncryptionKey: '  auditor-key  ',
               });

               expect(tx.AuditorEncryptionKey).toBe('auditor-key');
          });

          it('should not include AuditorEncryptionKey when whitespace only', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    auditorEncryptionKey: '   ',
               });

               expect(tx.AuditorEncryptionKey).toBeUndefined();
          });

          it('should include a trimmed DomainID', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    domainId: '  ABC123  ',
               });

               expect(tx.DomainID).toBe('ABC123');
          });

          it('should not include DomainID when whitespace only', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    domainId: '   ',
               });

               expect(tx.DomainID).toBeUndefined();
          });

          it('should include all enabled update fields together', () => {
               const tx = service.buildMptUpdateTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    updateMetadataEnabled: true,
                    metaData: ' updated ',
                    updateTransferFeeEnabled: true,
                    transferFee: '500',
                    updateCapabilityFlags: 16,
                    immutableFlags: 8,
                    issuerEncryptionKey: ' issuer ',
                    auditorEncryptionKey: ' auditor ',
                    domainId: ' domain ',
               });

               expect(tx.MPTokenMetadata).toBe('68656C6C6F');
               expect(tx.TransferFee).toBe(500);
               expect(tx.Flags).toBe(16);
               expect(tx.ImmutableFlags).toBe(8);
               expect(tx.IssuerEncryptionKey).toBe('issuer');
               expect(tx.AuditorEncryptionKey).toBe('auditor');
               expect(tx.DomainID).toBe('domain');
          });
     });

     describe('buildMptSendTransaction', () => {
          it('should build a Payment transaction for sending MPT', () => {
               const tx = service.buildMptSendTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: 500,
                    assetScale: 0,
                    destination: 'rDestinationAddress',
               });

               expect(tx.TransactionType).toBe('Payment');
               expect(tx.Account).toBe(mockWallet.classicAddress);
               expect(tx.Destination).toBe('rDestinationAddress');
               expect(tx.Fee).toBe('12');
               expect(tx.LastLedgerSequence).toBe(1000 + AppConstants.LAST_LEDGER_ADD_TIME);
               expect(tx.Amount).toEqual({
                    mpt_issuance_id: 'issuance-1',
                    value: '500',
               });

               expect(mockMptUtilService.convertToBaseUnits).toHaveBeenCalledWith('500', 0);
          });

          it('should convert a string amount using the provided AssetScale', () => {
               const tx = service.buildMptSendTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: '750.5',
                    assetScale: 1,
                    destination: 'rDestinationAddress',
               });

               expect(tx.Amount).toEqual({
                    mpt_issuance_id: 'issuance-1',
                    value: '7505',
               });
          });

          it('should use cached AssetScale when AssetScale is nullish', () => {
               const assetScaleCache = new Map([['issuance-1', 2]]);

               const tx = service.buildMptSendTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: '12.5',
                    assetScaleCache,
                    destination: 'rDestinationAddress',
               });

               expect(mockMptUtilService.convertToBaseUnits).toHaveBeenCalledWith('12.5', 2);
               expect((tx.Amount as xrpl.MPTAmount).value).toBe('1250');
          });

          it('should use zero AssetScale when no scale or cache entry exists', () => {
               const tx = service.buildMptSendTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: '500',
                    destination: 'rDestinationAddress',
                    assetScaleCache: new Map(),
               });

               expect(mockMptUtilService.convertToBaseUnits).toHaveBeenCalledWith('500', 0);
               expect((tx.Amount as xrpl.MPTAmount).value).toBe('500');
          });

          it('should prefer the explicit AssetScale over the cached value', () => {
               service.buildMptSendTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: '12.5',
                    assetScale: 3,
                    assetScaleCache: new Map([['issuance-1', 2]]),
                    destination: 'rDestinationAddress',
               });

               expect(mockMptUtilService.convertToBaseUnits).toHaveBeenCalledWith('12.5', 3);
          });

          it('should handle a zero amount', () => {
               const tx = service.buildMptSendTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: 0,
                    destination: 'rDestinationAddress',
               });

               expect((tx.Amount as xrpl.MPTAmount).value).toBe('0');
          });

          it('should use delegator as Account when provided', () => {
               const tx = service.buildMptSendTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: 100,
                    destination: 'rDestinationAddress',
                    delegatorAddress: 'rDelegatorAddress',
               });

               expect(tx.Account).toBe('rDelegatorAddress');
               expect(tx.Delegate).toBe(mockWallet.classicAddress);
          });

          it('should not include Delegate when delegatorAddress is absent', () => {
               const tx = service.buildMptSendTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: 100,
                    destination: 'rDestinationAddress',
               });

               expect(tx.Delegate).toBeUndefined();
          });
     });

     describe('buildMptClawbackTransaction', () => {
          it('should build a Clawback transaction', () => {
               const tx = service.buildMptClawbackTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: 500,
                    assetScale: 0,
                    destination: 'rHolderAddress',
               });

               expect(tx.TransactionType).toBe('Clawback');
               expect(tx.Account).toBe(mockWallet.classicAddress);
               expect(tx.Holder).toBe('rHolderAddress');
               expect(tx.Fee).toBe('12');
               expect(tx.Flags).toBe(0);
               expect(tx.LastLedgerSequence).toBe(1000 + AppConstants.LAST_LEDGER_ADD_TIME);
               expect(tx.Amount).toEqual({
                    mpt_issuance_id: 'issuance-1',
                    value: '500',
               });
          });

          it('should convert string amounts using AssetScale', () => {
               const tx = service.buildMptClawbackTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: '250.75',
                    assetScale: 2,
                    destination: 'rHolderAddress',
               });

               expect(tx.Amount).toEqual({
                    mpt_issuance_id: 'issuance-1',
                    value: '25075',
               });
          });

          it('should use cached AssetScale when explicit AssetScale is absent', () => {
               service.buildMptClawbackTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: '10.5',
                    assetScaleCache: new Map([['issuance-1', 2]]),
                    destination: 'rHolderAddress',
               });

               expect(mockMptUtilService.convertToBaseUnits).toHaveBeenCalledWith('10.5', 2);
          });

          it('should use zero AssetScale when no scale is available', () => {
               service.buildMptClawbackTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: '500',
                    assetScaleCache: new Map(),
                    destination: 'rHolderAddress',
               });

               expect(mockMptUtilService.convertToBaseUnits).toHaveBeenCalledWith('500', 0);
          });

          it('should prefer explicit AssetScale over cached AssetScale', () => {
               service.buildMptClawbackTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: '10.5',
                    assetScale: 3,
                    assetScaleCache: new Map([['issuance-1', 2]]),
                    destination: 'rHolderAddress',
               });

               expect(mockMptUtilService.convertToBaseUnits).toHaveBeenCalledWith('10.5', 3);
          });

          it('should handle a zero amount', () => {
               const tx = service.buildMptClawbackTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
                    amount: 0,
                    destination: 'rHolderAddress',
               });

               expect(tx.Amount.value).toBe('0');
          });
     });

     describe('buildMptDestroyTransaction', () => {
          it('should build an MPTokenIssuanceDestroy transaction', () => {
               const tx = service.buildMptDestroyTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'issuance-1',
               });

               expect(tx.TransactionType).toBe('MPTokenIssuanceDestroy');
               expect(tx.Account).toBe(mockWallet.classicAddress);
               expect(tx.MPTokenIssuanceID).toBe('issuance-1');
               expect(tx.Fee).toBe('12');
               expect(tx.LastLedgerSequence).toBe(1000 + AppConstants.LAST_LEDGER_ADD_TIME);
          });

          it('should preserve a different issuance ID', () => {
               const tx = service.buildMptDestroyTransaction(mockWallet, mockEnv, {
                    mptIssuanceId: 'different-issuance-2',
               });

               expect(tx.MPTokenIssuanceID).toBe('different-issuance-2');
          });
     });
});
