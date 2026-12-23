import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { DidUtilService } from './did-util.service';
import { DidStoreService } from '../did-store/did-store.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { CopyUtilService } from '../../utils/copy-util/copy-util.service';
import { DownloadUtilService } from '../../utils/download-util/download-util.service';
import { ToastService } from '../../utils/toast/toast.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { LogServiceService } from '../../shared/log-service/log-service.service';

// Mock Buffer globally
beforeAll(() => {
     (window as any).Buffer = {
          from: (str: string, encoding: string) => ({
               toString: (format: string) => {
                    if (format === 'hex') {
                         let hex = '';
                         for (let i = 0; i < str.length; i++) {
                              const charCode = str.charCodeAt(i);
                              hex += charCode.toString(16).padStart(2, '0');
                         }
                         return hex;
                    }
                    if (format === 'utf8') {
                         // decode hex string back to utf8
                         let out = '';
                         for (let i = 0; i < str.length; i += 2) {
                              out += String.fromCharCode(parseInt(str.substr(i, 2), 16));
                         }
                         return out;
                    }
                    return str;
               },
          }),
     };
});

// Mock Performance API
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

describe('DidUtilService', () => {
     let service: DidUtilService;
     let didStoreServiceMock: any;
     let utilsServiceMock: any;
     let copyUtilServiceMock: any;
     let downloadUtilServiceMock: any;
     let toastServiceMock: any;
     let txUiServiceMock: any;
     let walletManagerServiceMock: any;
     let logServiceMock: any;

     const mockDidSchema = {
          type: 'object',
          properties: {
               '@context': { type: 'string' },
               id: { type: 'string' },
          },
     };

     beforeEach(() => {
          didStoreServiceMock = {
               setField: jasmine.createSpy('setField'),
               existingDid: signal([]),
               didFieldsDirty: signal(false),
          };

          utilsServiceMock = {};
          copyUtilServiceMock = {};
          downloadUtilServiceMock = {};
          toastServiceMock = {};

          txUiServiceMock = {
               currentStep: signal('idle'),
               stepMessage: jasmine.createSpy('stepMessage').and.returnValue(''),
          };

          walletManagerServiceMock = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue({
                    classicAddress: 'rClassicAddress',
               }),
               walletVm: signal({ address: 'rVmAddress' }),
          };

          logServiceMock = { logObjects: jasmine.createSpy('logObjects') };

          TestBed.configureTestingModule({
               providers: [
                    DidUtilService,
                    { provide: DidStoreService, useValue: didStoreServiceMock },
                    { provide: UtilsService, useValue: utilsServiceMock },
                    { provide: CopyUtilService, useValue: copyUtilServiceMock },
                    { provide: DownloadUtilService, useValue: downloadUtilServiceMock },
                    { provide: ToastService, useValue: toastServiceMock },
                    { provide: TransactionUiService, useValue: txUiServiceMock },
                    { provide: WalletManagerService, useValue: walletManagerServiceMock },
                    { provide: LogServiceService, useValue: logServiceMock },
               ],
          });

          service = TestBed.inject(DidUtilService);
     });

     it('should create', () => {
          expect(service).toBeTruthy();
     });

     // -------------------------
     // getExistingDid
     // -------------------------

     describe('getExistingDid', () => {
          const mockAccountObjects: any = {
               result: {
                    account_objects: [
                         {
                              LedgerEntryType: 'DID',
                              index: 'did1',
                              DIDDocument: '7b22646f63223a226578616d706c65227d', // {"doc":"example"}
                              Data: '7b2264617461223a226578616d706c65227d', // {"data":"example"}
                              URI: '7b22757269223a226578616d706c65227d', // {"uri":"example"}
                         },
                         {
                              LedgerEntryType: 'DID',
                              index: 'did2',
                              DIDDocument: undefined,
                              Data: undefined,
                              URI: undefined,
                         },
                         {
                              LedgerEntryType: 'AccountRoot',
                              index: 'account1',
                         },
                    ],
               },
          };

          it('should get existing DID objects and store them', () => {
               service.getExistingDid(mockAccountObjects);
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('existingDid', jasmine.any(Array));
               expect(logServiceMock.logObjects).toHaveBeenCalledWith('existingDid', jasmine.any(Array));
          });

          it('should filter to only DID ledger entry types', () => {
               service.getExistingDid(mockAccountObjects);
               const mapped = didStoreServiceMock.setField.calls.allArgs().find(([field]: any[]) => field === 'existingDid')?.[1];
               expect(mapped.length).toBe(2);
          });

          it('should decode hex fields to utf8 and use N/A for missing', () => {
               service.getExistingDid(mockAccountObjects);
               const mapped = didStoreServiceMock.setField.calls.allArgs().find(([field]: any[]) => field === 'existingDid')?.[1];

               expect(mapped[0].DIDDocument).toBe('{"doc":"example"}');
               expect(mapped[0].Data).toBe('{"data":"example"}');
               expect(mapped[0].URI).toBe('{"uri":"example"}');
               expect(mapped[1].DIDDocument).toBe('N/A');
               expect(mapped[1].Data).toBe('N/A');
               expect(mapped[1].URI).toBe('N/A');
          });

          it('should sort mapped entries by index', () => {
               const unsorted: any = {
                    result: {
                         account_objects: [
                              { LedgerEntryType: 'DID', index: 'z', DIDDocument: undefined, Data: undefined, URI: undefined },
                              { LedgerEntryType: 'DID', index: 'a', DIDDocument: undefined, Data: undefined, URI: undefined },
                         ],
                    },
               };
               service.getExistingDid(unsorted);
               const mapped = didStoreServiceMock.setField.calls.allArgs().find(([field]: any[]) => field === 'existingDid')?.[1];
               expect(mapped.map((m: any) => m.index)).toEqual(['a', 'z']);
          });

          it('should handle empty account objects', () => {
               const emptyObjects: any = { result: { account_objects: [] } };
               service.getExistingDid(emptyObjects);
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('existingDid', []);
          });

          it('should handle undefined account_objects', () => {
               const undefinedObjects: any = { result: {} };
               service.getExistingDid(undefinedObjects);
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('existingDid', []);
          });

          it('should clear DID fields when there are no existing DIDs and fields are not dirty', () => {
               didStoreServiceMock.didFieldsDirty.set(false);
               service.getExistingDid({ result: { account_objects: [] } } as any);

               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didDocumentData', '');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('uriData', '');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didData', '');
          });

          it('should prefill DID fields when exactly one existing DID and fields are not dirty', () => {
               didStoreServiceMock.didFieldsDirty.set(false);
               const existingObjects: any = {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'DID',
                                   index: 'did1',
                                   DIDDocument: '7b22646f63223a226578616d706c65227d',
                                   Data: '7b2264617461223a226578616d706c65227d',
                                   URI: '7b22757269223a226578616d706c65227d',
                              },
                         ],
                    },
               };
               service.getExistingDid(existingObjects);

               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didDocumentData', '{\n  "doc": "example"\n}');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('uriData', '{\n  "uri": "example"\n}');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didData', '{\n  "data": "example"\n}');
          });

          it('should not prefill when didFieldsDirty is true', () => {
               didStoreServiceMock.didFieldsDirty.set(true);
               const existingObjects: any = {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'DID',
                                   index: 'did1',
                                   DIDDocument: '7b22646f63223a226578616d706c65227d',
                                   Data: '7b2264617461223a226578616d706c65227d',
                                   URI: '7b22757269223a226578616d706c65227d',
                              },
                         ],
                    },
               };
               service.getExistingDid(existingObjects);

               expect(didStoreServiceMock.setField).not.toHaveBeenCalledWith('didDocumentData', jasmine.any(String));
               expect(didStoreServiceMock.setField).not.toHaveBeenCalledWith('uriData', jasmine.any(String));
               expect(didStoreServiceMock.setField).not.toHaveBeenCalledWith('didData', jasmine.any(String));
          });

          it('should use empty string for N/A when prefilling single DID', () => {
               didStoreServiceMock.didFieldsDirty.set(false);
               const existingObjects: any = {
                    result: {
                         account_objects: [{ LedgerEntryType: 'DID', index: 'did1', DIDDocument: undefined, Data: undefined, URI: undefined }],
                    },
               };
               service.getExistingDid(existingObjects);

               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didDocumentData', '');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('uriData', '');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didData', '');
          });

          it('should not prefill when there are multiple existing DIDs', () => {
               didStoreServiceMock.didFieldsDirty.set(false);
               const existingObjects: any = {
                    result: {
                         account_objects: [
                              { LedgerEntryType: 'DID', index: 'did1', DIDDocument: '61', Data: '62', URI: '63' },
                              { LedgerEntryType: 'DID', index: 'did2', DIDDocument: '64', Data: '65', URI: '66' },
                         ],
                    },
               };
               service.getExistingDid(existingObjects);

               expect(didStoreServiceMock.setField).not.toHaveBeenCalledWith('didDocumentData', jasmine.any(String));
               expect(didStoreServiceMock.setField).not.toHaveBeenCalledWith('uriData', jasmine.any(String));
               expect(didStoreServiceMock.setField).not.toHaveBeenCalledWith('didData', jasmine.any(String));
          });
     });

     // -------------------------
     // onDidDataChange / onUriDataChange / onDidDocumentDataChange
     // -------------------------

     describe('onDidDataChange', () => {
          it('should update didData in store and mark dirty', () => {
               service.onDidDataChange('{"test":"data"}');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didData', '{"test":"data"}');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didFieldsDirty', true);
          });
     });

     describe('onUriDataChange', () => {
          it('should update uriData in store and mark dirty', () => {
               service.onUriDataChange('{"uri":"test"}');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('uriData', '{"uri":"test"}');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didFieldsDirty', true);
          });
     });

     describe('onDidDocumentDataChange', () => {
          it('should update didDocumentData in store and mark dirty', () => {
               service.onDidDocumentDataChange('{"doc":"test"}');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didDocumentData', '{"doc":"test"}');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didFieldsDirty', true);
          });
     });

     // -------------------------
     // clearJsonField
     // -------------------------

     describe('clearJsonField', () => {
          it('should clear document field and mark dirty', () => {
               service.clearJsonField('document');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didDocumentData', '');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didFieldsDirty', true);
          });

          it('should clear uri field and mark dirty', () => {
               service.clearJsonField('uri');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('uriData', '');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didFieldsDirty', true);
          });

          it('should clear data field and mark dirty', () => {
               service.clearJsonField('data');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didData', '');
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didFieldsDirty', true);
          });
     });

     // -------------------------
     // loadExampleData
     // -------------------------

     describe('loadExampleData', () => {
          it('should populate valid example DID fields and mark them dirty', () => {
               service.loadExampleData();

               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didDocumentData', jasmine.any(String));
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('uriData', jasmine.any(String));
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didData', jasmine.any(String));
               expect(didStoreServiceMock.setField).toHaveBeenCalledWith('didFieldsDirty', true);

               const values = didStoreServiceMock.setField.calls
                    .allArgs()
                    .filter(([field]: any[]) => ['didDocumentData', 'uriData', 'didData'].includes(field))
                    .map(([, value]: any[]) => value as string);
               expect(values.every((value: string | undefined) => new TextEncoder().encode(value).length <= 256)).toBeTrue();
          });

          it('should populate all example JSON fields with two-space formatting', () => {
               service.loadExampleData();
               const calls = didStoreServiceMock.setField.calls.allArgs();
               const didDocument = calls.find(([field]: any[]) => field === 'didDocumentData')?.[1] as string;
               const uriData = calls.find(([field]: any[]) => field === 'uriData')?.[1] as string;
               const didData = calls.find(([field]: any[]) => field === 'didData')?.[1] as string;

               expect(didDocument).toContain('\n  ');
               expect(uriData).toBe('{\n  "ipfs": "//bafybeiexamplehash"\n}');
               expect(didData).toContain('\n  ');
          });

          it('should include the wallet classicAddress in the example DID id', () => {
               service.loadExampleData();
               const didDocCall = didStoreServiceMock.setField.calls.allArgs().find(([field]: any[]) => field === 'didDocumentData');
               expect(didDocCall?.[1]).toContain('did:xrpl:rClassicAddress');
          });

          it('should fall back to walletVm address when classicAddress is missing', () => {
               walletManagerServiceMock.getSelectedWallet.and.returnValue({});
               walletManagerServiceMock.walletVm = signal({ address: 'rVmAddress' });

               service.loadExampleData();
               const didDocCall = didStoreServiceMock.setField.calls.allArgs().find(([field]: any[]) => field === 'didDocumentData');
               expect(didDocCall?.[1]).toContain('did:xrpl:rVmAddress');
          });

          it('should fall back to rExampleAccount when no wallet address is available', () => {
               walletManagerServiceMock.getSelectedWallet.and.returnValue(null);
               walletManagerServiceMock.walletVm = signal(null);

               service.loadExampleData();
               const didDocCall = didStoreServiceMock.setField.calls.allArgs().find(([field]: any[]) => field === 'didDocumentData');
               expect(didDocCall?.[1]).toContain('did:xrpl:rExampleAccount');
          });
     });

     // -------------------------
     // button labels
     // -------------------------

     describe('Button labels', () => {
          it('should return "Set DID" when idle', () => {
               txUiServiceMock.currentStep.set('idle');
               expect(service.setDidButtonLabel()).toBe('Set DID');
          });

          it('should return "Delete DID" when idle', () => {
               txUiServiceMock.currentStep.set('idle');
               expect(service.deleteDidButtonLabel()).toBe('Delete DID');
          });

          it('should return waiting message when step is waiting_validation', () => {
               txUiServiceMock.currentStep.set('waiting_validation');
               txUiServiceMock.stepMessage.and.returnValue('Waiting for ledger validation...');
               expect(service.setDidButtonLabel()).toBe('Waiting for ledger validation...');
          });

          it('should return step message when step is processing', () => {
               txUiServiceMock.currentStep.set('processing');
               txUiServiceMock.stepMessage.and.returnValue('Processing...');
               expect(service.setDidButtonLabel()).toBe('Processing...');
          });

          it('should return step message for deleteDidButtonLabel when not idle', () => {
               txUiServiceMock.currentStep.set('processing');
               txUiServiceMock.stepMessage.and.returnValue('Processing...');
               expect(service.deleteDidButtonLabel()).toBe('Processing...');
          });
     });

     // -------------------------
     // validateDidSetFields
     // -------------------------

     describe('validateDidSetFields', () => {
          it('should reject an empty DIDSet', () => {
               const result = service.validateDidSetFields({}, mockDidSchema);
               expect(result.success).toBeFalse();
               expect(result.errors).toContain('at least one');
          });

          it('should reject when all fields are whitespace', () => {
               const result = service.validateDidSetFields({ didDocumentData: '   ', uriData: '  ', didData: '   ' }, mockDidSchema);
               expect(result.success).toBeFalse();
               expect(result.errors).toContain('at least one');
          });

          it('should reject an over-limit UTF-8 field', () => {
               const result = service.validateDidSetFields({ didDocumentData: JSON.stringify({ data: '😀'.repeat(70) }) }, mockDidSchema);
               expect(result.success).toBeFalse();
               expect(result.errors).toContain('256-byte');
          });

          it('should reject an over-limit uriData field', () => {
               const result = service.validateDidSetFields({ uriData: JSON.stringify({ data: 'a'.repeat(300) }) }, mockDidSchema);
               expect(result.success).toBeFalse();
               expect(result.errors).toContain('URI Data exceeds the 256-byte limit');
          });

          it('should reject an over-limit didData field', () => {
               const result = service.validateDidSetFields({ didData: JSON.stringify({ data: 'a'.repeat(300) }) }, mockDidSchema);
               expect(result.success).toBeFalse();
               expect(result.errors).toContain('DID Data exceeds the 256-byte limit');
          });

          it('should reject invalid JSON in didDocumentData', () => {
               const result = service.validateDidSetFields({ didDocumentData: 'not json' }, mockDidSchema);
               expect(result.success).toBeFalse();
               expect(result.errors).toContain('Invalid JSON in DID Document');
          });

          it('should reject invalid JSON in uriData', () => {
               const result = service.validateDidSetFields({ uriData: '{invalid' }, mockDidSchema);
               expect(result.success).toBeFalse();
               expect(result.errors).toContain('Invalid JSON in URI Data');
          });

          it('should reject non-object JSON in didDocumentData', () => {
               const result = service.validateDidSetFields({ didDocumentData: '"just a string"' }, mockDidSchema);
               expect(result.success).toBeFalse();
               expect(result.errors).toContain('DID Document must be a JSON object');
          });

          it('should reject array JSON in uriData', () => {
               const result = service.validateDidSetFields({ uriData: '[1,2,3]' }, mockDidSchema);
               expect(result.success).toBeFalse();
               expect(result.errors).toContain('URI Data must be a JSON object');
          });

          it('should reject null JSON in didDocumentData', () => {
               const result = service.validateDidSetFields({ didDocumentData: 'null' }, mockDidSchema);
               expect(result.success).toBeFalse();
               expect(result.errors).toContain('DID Document must be a JSON object');
          });

          it('should accept at least one valid DID field', () => {
               const result = service.validateDidSetFields({ uriData: '{"ipfs":"example"}' }, mockDidSchema);
               expect(result.success).toBeTrue();
          });

          it('should accept a valid didDocumentData JSON object', () => {
               const result = service.validateDidSetFields({ didDocumentData: '{"@context":"https://www.w3.org/ns/did/v1","id":"did:xrpl:test"}' }, mockDidSchema);
               expect(result.success).toBeTrue();
          });

          it('should reject invalid didData according to schema', () => {
               const strictSchema = {
                    type: 'object',
                    required: ['@context', 'id'],
                    properties: {},
               };
               const result = service.validateDidSetFields({ didData: '{"invalid":true}' }, strictSchema);
               expect(result.success).toBeFalse();
          });

          it('should accept valid didData according to schema and return hex', () => {
               const strictSchema = {
                    type: 'object',
                    required: ['@context', 'id'],
                    properties: {
                         '@context': { type: 'string' },
                         id: { type: 'string' },
                    },
               };
               const result = service.validateDidSetFields({ didData: JSON.stringify({ '@context': 'https://www.w3.org/ns/did/v1', id: 'did:xrpl:test' }) }, strictSchema);
               expect(result.success).toBeTrue();
               expect(result.hexData).toBeDefined();
          });
     });

     // -------------------------
     // validateAndConvertDidJson
     // -------------------------

     describe('validateAndConvertDidJson', () => {
          const strictDidSchema = {
               type: 'object',
               required: ['@context', 'id'],
               properties: {
                    '@context': { type: 'string', pattern: '^https://www.w3.org/ns/did/v1$' },
                    id: { type: 'string', pattern: '^did:xrpl:test:r' },
               },
               additionalProperties: false,
          };

          const validDidJson = {
               '@context': 'https://www.w3.org/ns/did/v1',
               id: 'did:xrpl:test:rTest',
          };

          it('should accept a valid single DID document and return hex', () => {
               const result = service.validateAndConvertDidJson(JSON.stringify(validDidJson), strictDidSchema);
               expect(result.success).toBeTrue();
               expect(result.hexData).toBeDefined();
          });

          it('should accept an array of valid DID documents and return hex', () => {
               const result = service.validateAndConvertDidJson(JSON.stringify([validDidJson, validDidJson]), strictDidSchema);
               expect(result.success).toBeTrue();
               expect(result.hexData).toBeDefined();
          });

          it('should return error for invalid DID document', () => {
               const invalidDid = { invalid: 'object' };
               const result = service.validateAndConvertDidJson(JSON.stringify(invalidDid), strictDidSchema);
               expect(result.success).toBeFalse();
               expect(result.errors).toContain('DID JSON invalid');
          });

          it('should return error for invalid DID document in array', () => {
               const invalidArray = [{ invalid: 'object' }, validDidJson];
               const result = service.validateAndConvertDidJson(JSON.stringify(invalidArray), strictDidSchema);
               expect(result.success).toBeFalse();
               expect(result.errors).toContain('Document 0 invalid');
          });

          it('should return error for invalid JSON syntax', () => {
               const result = service.validateAndConvertDidJson('{not valid json', strictDidSchema);
               expect(result.success).toBeFalse();
               expect(result.errors).toContain('Invalid JSON');
          });
     });

     // -------------------------
     // jsonToHex / hexTojson
     // -------------------------

     describe('jsonToHex', () => {
          it('should convert object to hex', () => {
               const obj = { test: 'data' };
               const result = service.jsonToHex(obj);
               expect(result).toBeDefined();
               expect(typeof result).toBe('string');
               expect(result).toBe('7b2274657374223a2264617461227d');
          });

          it('should convert string to hex', () => {
               const str = '{"test":"data"}';
               const result = service.jsonToHex(str);
               expect(result).toBe('7b2274657374223a2264617461227d');
          });
     });

     describe('hexTojson', () => {
          it('should convert hex to JSON string', () => {
               const hex = '7b2274657374223a2264617461227d';
               const result = service.hexTojson(hex);
               expect(result).toBe('{"test":"data"}');
          });

          it('should round-trip object through jsonToHex then hexTojson', () => {
               const obj = { test: 'data' };
               const hex = service.jsonToHex(obj);
               const result = service.hexTojson(hex);
               expect(JSON.parse(result)).toEqual(obj);
          });
     });
});
