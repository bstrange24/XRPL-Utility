import { TestBed } from '@angular/core/testing';
import { DidTransactionBuilderService } from './did-transaction-builder.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { DidUtilService } from '../did-util/did-util.service';
import { AppConstants } from '../../../core/app.constants';
import * as xrpl from 'xrpl';
import didSchema from '../../../components/did/did-schema.json';

describe('DidTransactionBuilderService', () => {
     let service: DidTransactionBuilderService;
     let utilsServiceMock: jasmine.SpyObj<UtilsService>;
     let didUtilServiceMock: jasmine.SpyObj<DidUtilService>;

     const mockWallet = {
          classicAddress: 'rTestWallet',
          address: 'rTestWallet',
     } as xrpl.Wallet;

     const mockEnv = {
          fee: '12',
          ledgerInfo: { lastIndex: 5000 },
     } as any;

     const mockHexData = '7b22646964223a226469643a6578616d706c65227d';

     const mockDid = {
          didDocumentData: '{"did":"did:example:123"}',
          uriData: 'https://example.com/did',
          didData: '{"did":"did:example:456"}',
     };

     beforeEach(() => {
          utilsServiceMock = jasmine.createSpyObj<UtilsService>('UtilsService', []);

          didUtilServiceMock = jasmine.createSpyObj<DidUtilService>('DidUtilService', ['jsonToHex', 'validateAndConvertDidJson']);

          didUtilServiceMock.jsonToHex.and.returnValue(mockHexData);
          didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
               success: true,
               hexData: mockHexData,
          } as any);

          TestBed.configureTestingModule({
               providers: [DidTransactionBuilderService, { provide: UtilsService, useValue: utilsServiceMock }, { provide: DidUtilService, useValue: didUtilServiceMock }],
          });

          service = TestBed.inject(DidTransactionBuilderService);
     });

     it('should create', () => {
          expect(service).toBeTruthy();
     });

     it('should expose the injected utility services', () => {
          expect(service.utilsService).toBe(utilsServiceMock);
          expect(service.didUtilService).toBe(didUtilServiceMock);
     });

     describe('buildDidSetTransaction', () => {
          it('should build a basic DIDSet transaction', () => {
               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, {});

               expect(tx).toEqual({
                    TransactionType: 'DIDSet',
                    Account: mockWallet.classicAddress,
                    Fee: mockEnv.fee,
                    LastLedgerSequence: mockEnv.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
               });
          });

          it('should use the wallet classic address as the transaction account', () => {
               const wallet = {
                    classicAddress: 'rAnotherWallet',
               } as xrpl.Wallet;

               const tx = service.buildDidSetTransaction(wallet, mockEnv, {});

               expect(tx.Account).toBe('rAnotherWallet');
          });

          it('should use the environment fee', () => {
               const env = {
                    ...mockEnv,
                    fee: '25',
               };

               const tx = service.buildDidSetTransaction(mockWallet, env, {});

               expect(tx.Fee).toBe('25');
          });

          it('should calculate LastLedgerSequence using LAST_LEDGER_ADD_TIME', () => {
               const env = {
                    ...mockEnv,
                    ledgerInfo: { lastIndex: 12345 },
               };

               const tx = service.buildDidSetTransaction(mockWallet, env, {});

               expect(tx.LastLedgerSequence).toBe(12345 + AppConstants.LAST_LEDGER_ADD_TIME);
          });

          it('should set DIDDocument when provided', () => {
               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, mockDid);

               expect(tx.DIDDocument).toBe(mockHexData);
               expect(didUtilServiceMock.jsonToHex).toHaveBeenCalledWith(mockDid.didDocumentData);
          });

          it('should set URI when provided', () => {
               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, mockDid);

               expect(tx.URI).toBe(mockHexData);
               expect(didUtilServiceMock.jsonToHex).toHaveBeenCalledWith(mockDid.uriData);
          });

          it('should set Data when didData is provided and valid', () => {
               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, mockDid);

               expect(tx.Data).toBe(mockHexData);
               expect(didUtilServiceMock.validateAndConvertDidJson).toHaveBeenCalledWith(mockDid.didData, didSchema);
          });

          it('should trim DIDDocument data before converting it', () => {
               const didDocumentData = '   {"did":"did:example:123"}   ';

               service.buildDidSetTransaction(mockWallet, mockEnv, {
                    didDocumentData,
               });

               expect(didUtilServiceMock.jsonToHex).toHaveBeenCalledWith('{"did":"did:example:123"}');
          });

          it('should trim URI data before converting it', () => {
               const uriData = '   https://example.com/did   ';

               service.buildDidSetTransaction(mockWallet, mockEnv, {
                    uriData,
               });

               expect(didUtilServiceMock.jsonToHex).toHaveBeenCalledWith('https://example.com/did');
          });

          it('should trim DID data before validation', () => {
               const didData = '   {"did":"did:example:456"}   ';

               service.buildDidSetTransaction(mockWallet, mockEnv, {
                    didData,
               });

               expect(didUtilServiceMock.validateAndConvertDidJson).toHaveBeenCalledWith('{"did":"did:example:456"}', didSchema);
          });

          it('should not set optional fields when they are omitted', () => {
               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, {});

               expect(tx.DIDDocument).toBeUndefined();
               expect(tx.URI).toBeUndefined();
               expect(tx.Data).toBeUndefined();

               expect(didUtilServiceMock.jsonToHex).not.toHaveBeenCalled();
               expect(didUtilServiceMock.validateAndConvertDidJson).not.toHaveBeenCalled();
          });

          it('should not set optional fields when they are empty strings', () => {
               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, {
                    didDocumentData: '',
                    uriData: '',
                    didData: '',
               });

               expect(tx.DIDDocument).toBeUndefined();
               expect(tx.URI).toBeUndefined();
               expect(tx.Data).toBeUndefined();

               expect(didUtilServiceMock.jsonToHex).not.toHaveBeenCalled();
               expect(didUtilServiceMock.validateAndConvertDidJson).not.toHaveBeenCalled();
          });

          it('should not set optional fields when they contain only whitespace', () => {
               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, {
                    didDocumentData: '   ',
                    uriData: '   ',
                    didData: '   ',
               });

               expect(tx.DIDDocument).toBeUndefined();
               expect(tx.URI).toBeUndefined();
               expect(tx.Data).toBeUndefined();

               expect(didUtilServiceMock.jsonToHex).not.toHaveBeenCalled();
               expect(didUtilServiceMock.validateAndConvertDidJson).not.toHaveBeenCalled();
          });

          it('should build a transaction with all optional fields', () => {
               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, mockDid);

               expect(tx.DIDDocument).toBe(mockHexData);
               expect(tx.URI).toBe(mockHexData);
               expect(tx.Data).toBe(mockHexData);

               expect(didUtilServiceMock.jsonToHex).toHaveBeenCalledTimes(2);
               expect(didUtilServiceMock.validateAndConvertDidJson).toHaveBeenCalledTimes(1);
          });

          it('should build a transaction with only DIDDocument', () => {
               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, {
                    didDocumentData: '{"did":"did:example:123"}',
               });

               expect(tx.DIDDocument).toBe(mockHexData);
               expect(tx.URI).toBeUndefined();
               expect(tx.Data).toBeUndefined();

               expect(didUtilServiceMock.jsonToHex).toHaveBeenCalledTimes(1);
               expect(didUtilServiceMock.validateAndConvertDidJson).not.toHaveBeenCalled();
          });

          it('should build a transaction with only URI', () => {
               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, {
                    uriData: 'https://example.com/did',
               });

               expect(tx.URI).toBe(mockHexData);
               expect(tx.DIDDocument).toBeUndefined();
               expect(tx.Data).toBeUndefined();

               expect(didUtilServiceMock.jsonToHex).toHaveBeenCalledTimes(1);
               expect(didUtilServiceMock.validateAndConvertDidJson).not.toHaveBeenCalled();
          });

          it('should build a transaction with only DID data', () => {
               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, {
                    didData: '{"did":"did:example:456"}',
               });

               expect(tx.Data).toBe(mockHexData);
               expect(tx.DIDDocument).toBeUndefined();
               expect(tx.URI).toBeUndefined();

               expect(didUtilServiceMock.jsonToHex).not.toHaveBeenCalled();
               expect(didUtilServiceMock.validateAndConvertDidJson).toHaveBeenCalledTimes(1);
          });

          it('should build a transaction with DIDDocument and URI but no DID data', () => {
               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, {
                    didDocumentData: '{"did":"did:example:123"}',
                    uriData: 'https://example.com/did',
               });

               expect(tx.DIDDocument).toBe(mockHexData);
               expect(tx.URI).toBe(mockHexData);
               expect(tx.Data).toBeUndefined();

               expect(didUtilServiceMock.jsonToHex).toHaveBeenCalledTimes(2);
               expect(didUtilServiceMock.validateAndConvertDidJson).not.toHaveBeenCalled();
          });

          it('should throw an error when DID data validation fails', () => {
               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: false,
                    errors: 'Invalid DID format',
               } as any);

               expect(() => service.buildDidSetTransaction(mockWallet, mockEnv, mockDid)).toThrowError('Invalid DID format');
          });

          it('should use the default validation error when errors is undefined', () => {
               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: false,
                    errors: undefined,
               } as any);

               expect(() =>
                    service.buildDidSetTransaction(mockWallet, mockEnv, {
                         didData: '{"did":"invalid"}',
                    })
               ).toThrowError('Invalid DID data');
          });

          it('should use the default validation error when errors is null', () => {
               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: false,
                    errors: null,
               } as any);

               expect(() =>
                    service.buildDidSetTransaction(mockWallet, mockEnv, {
                         didData: '{"did":"invalid"}',
                    })
               ).toThrowError('Invalid DID data');
          });

          it('should preserve a validation error when it is an empty string', () => {
               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: false,
                    errors: '',
               } as any);

               expect(() =>
                    service.buildDidSetTransaction(mockWallet, mockEnv, {
                         didData: '{"did":"invalid"}',
                    })
               ).toThrowError('Invalid DID data');
          });

          it('should propagate errors thrown by jsonToHex for DIDDocument', () => {
               didUtilServiceMock.jsonToHex.and.throwError('DIDDocument conversion failed');

               expect(() =>
                    service.buildDidSetTransaction(mockWallet, mockEnv, {
                         didDocumentData: '{"did":"did:example:123"}',
                    })
               ).toThrowError('DIDDocument conversion failed');
          });

          it('should propagate errors thrown by jsonToHex for URI', () => {
               didUtilServiceMock.jsonToHex.and.throwError('URI conversion failed');

               expect(() =>
                    service.buildDidSetTransaction(mockWallet, mockEnv, {
                         uriData: 'https://example.com/did',
                    })
               ).toThrowError('URI conversion failed');
          });

          it('should propagate errors thrown by DID validation', () => {
               didUtilServiceMock.validateAndConvertDidJson.and.throwError('DID validation failed');

               expect(() =>
                    service.buildDidSetTransaction(mockWallet, mockEnv, {
                         didData: '{"did":"did:example:456"}',
                    })
               ).toThrowError('DID validation failed');
          });

          it('should handle very long DIDDocument data', () => {
               const longData = 'a'.repeat(1024);
               didUtilServiceMock.jsonToHex.and.returnValue(longData);

               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, {
                    didDocumentData: longData,
               });

               expect(tx.DIDDocument).toBe(longData);
          });

          it('should handle special characters in DIDDocument data', () => {
               const specialChars = '!@#$%^&*()';
               didUtilServiceMock.jsonToHex.and.returnValue('7370656369616c');

               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, {
                    didDocumentData: specialChars,
               });

               expect(tx.DIDDocument).toBe('7370656369616c');
          });

          it('should use the converted hexData returned by DID validation', () => {
               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: true,
                    hexData: 'AABBCCDD',
               } as any);

               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, {
                    didData: '{"did":"did:example:456"}',
               });

               expect(tx.Data).toBe('AABBCCDD');
          });

          it('should not set Data when validation succeeds but hexData is undefined', () => {
               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: true,
                    hexData: undefined,
               } as any);

               const tx = service.buildDidSetTransaction(mockWallet, mockEnv, {
                    didData: '{"did":"did:example:456"}',
               });

               expect(tx.Data).toBeUndefined();
          });
     });

     describe('buildDidDeleteTransaction', () => {
          it('should build a basic DIDDelete transaction', () => {
               const tx = service.buildDidDeleteTransaction(mockWallet, mockEnv);

               expect(tx).toEqual({
                    TransactionType: 'DIDDelete',
                    Account: mockWallet.classicAddress,
                    Fee: mockEnv.fee,
                    LastLedgerSequence: mockEnv.ledgerInfo.lastIndex + AppConstants.LAST_LEDGER_ADD_TIME,
               });
          });

          it('should use the wallet classic address as the transaction account', () => {
               const wallet = {
                    classicAddress: 'rDeleteWallet',
               } as xrpl.Wallet;

               const tx = service.buildDidDeleteTransaction(wallet, mockEnv);

               expect(tx.Account).toBe('rDeleteWallet');
          });

          it('should use the environment fee', () => {
               const env = {
                    ...mockEnv,
                    fee: '30',
               };

               const tx = service.buildDidDeleteTransaction(mockWallet, env);

               expect(tx.Fee).toBe('30');
          });

          it('should calculate LastLedgerSequence from the current ledger index', () => {
               const env = {
                    ...mockEnv,
                    ledgerInfo: { lastIndex: 98765 },
               };

               const tx = service.buildDidDeleteTransaction(mockWallet, env);

               expect(tx.LastLedgerSequence).toBe(98765 + AppConstants.LAST_LEDGER_ADD_TIME);
          });

          it('should contain exactly the required DIDDelete transaction fields', () => {
               const tx = service.buildDidDeleteTransaction(mockWallet, mockEnv);

               expect(Object.keys(tx).sort()).toEqual(['TransactionType', 'Account', 'Fee', 'LastLedgerSequence'].sort());
          });

          it('should not call DID utility methods', () => {
               service.buildDidDeleteTransaction(mockWallet, mockEnv);

               expect(didUtilServiceMock.jsonToHex).not.toHaveBeenCalled();
               expect(didUtilServiceMock.validateAndConvertDidJson).not.toHaveBeenCalled();
          });
     });
});
