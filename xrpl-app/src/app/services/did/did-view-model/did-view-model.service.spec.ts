import { TestBed } from '@angular/core/testing';
import { computed, signal } from '@angular/core';

import { DidViewModelService } from './did-view-model.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { DidStoreService } from '../did-store/did-store.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { DidUtilService } from '../did-util/did-util.service';
import { JsonEditorComponent } from '../../../components/shared/json-editor/json-editor.component';
import didSchema from '../../../components/did/did-schema.json';

describe('DidViewModelService', () => {
     let service: DidViewModelService;
     let walletManagerMock: any;
     let didStoreMock: any;
     let utilsServiceMock: any;
     let didUtilServiceMock: any;

     const walletSignal = signal<any>({
          address: 'rTestWallet',
          name: 'Test Wallet',
     });

     const existingDidSignal = signal<any[]>([
          { id: 'did1', data: 'test' },
          { id: 'did2', data: 'test2' },
     ]);

     const didDataSignal = signal('');
     const uriDataSignal = signal('');
     const didDocumentDataSignal = signal('');

     const mockWallet = {
          address: 'rTestWallet',
          name: 'Test Wallet',
     };

     const mockExistingDid = [
          { id: 'did1', data: 'test' },
          { id: 'did2', data: 'test2' },
     ];

     const createEditor = (error: string = '') =>
          ({
               jsonError: jasmine.createSpy('jsonError').and.returnValue(error),
          }) as any as JsonEditorComponent;

     beforeEach(() => {
          walletSignal.set(mockWallet);
          existingDidSignal.set(mockExistingDid);
          didDataSignal.set('');
          uriDataSignal.set('');
          didDocumentDataSignal.set('');

          walletManagerMock = {
               walletVm: computed(() => walletSignal()),
          };

          didStoreMock = {
               existingDid: existingDidSignal,
               didData: didDataSignal,
               uriData: uriDataSignal,
               didDocumentData: didDocumentDataSignal,
          };

          utilsServiceMock = {};

          didUtilServiceMock = {
               validateAndConvertDidJson: jasmine.createSpy('validateAndConvertDidJson').and.returnValue({
                    success: true,
                    hexData: '7B7D',
               }),
          };

          TestBed.configureTestingModule({
               providers: [
                    DidViewModelService,
                    {
                         provide: WalletManagerService,
                         useValue: walletManagerMock,
                    },
                    {
                         provide: DidStoreService,
                         useValue: didStoreMock,
                    },
                    {
                         provide: UtilsService,
                         useValue: utilsServiceMock,
                    },
                    {
                         provide: DidUtilService,
                         useValue: didUtilServiceMock,
                    },
               ],
          });

          service = TestBed.inject(DidViewModelService);
     });

     it('should create', () => {
          expect(service).toBeTruthy();
     });

     it('should expose the injected services', () => {
          expect(service.didStore).toBe(didStoreMock);
          expect(service.didStoreService).toBe(didStoreMock);
          expect(service.walletManager).toBe(walletManagerMock);
          expect(service.utilsService).toBe(utilsServiceMock);
          expect(service.didUtilService).toBe(didUtilServiceMock);
     });

     describe('activeTab', () => {
          it('should default to setDid', () => {
               expect(service.activeTab()).toBe('setDid');
          });

          it('should allow switching to deleteDid', () => {
               service.activeTab.set('deleteDid');

               expect(service.activeTab()).toBe('deleteDid');
          });

          it('should allow switching back to setDid', () => {
               service.activeTab.set('deleteDid');
               service.activeTab.set('setDid');

               expect(service.activeTab()).toBe('setDid');
          });
     });

     describe('currentWallet', () => {
          it('should return the current wallet', () => {
               expect(service.currentWallet()).toEqual(mockWallet as any);
          });

          it('should update when the wallet changes', () => {
               const newWallet = {
                    address: 'rNewWallet',
                    name: 'New Wallet',
               };

               walletSignal.set(newWallet);

               expect(service.currentWallet()).toEqual(newWallet as any);
          });

          it('should return null when there is no current wallet', () => {
               walletSignal.set(null);

               expect(service.currentWallet()).toBeNull();
          });
     });

     describe('infoData', () => {
          it('should return null when there is no wallet', () => {
               walletSignal.set(null);

               expect(service.infoData()).toBeNull();
          });

          it('should return null when the wallet has no address', () => {
               walletSignal.set({
                    name: 'Test Wallet',
               });

               expect(service.infoData()).toBeNull();
          });

          it('should return null when the wallet address is null', () => {
               walletSignal.set({
                    address: null,
                    name: 'Test Wallet',
               });

               expect(service.infoData()).toBeNull();
          });

          it('should return information for the current wallet', () => {
               const info = service.infoData();

               expect(info).toEqual({
                    walletName: 'Test Wallet',
                    mode: 'setDid',
                    didCount: 2,
                    existingDid: mockExistingDid,
               });
          });

          it('should use Selected wallet when the wallet name is empty', () => {
               walletSignal.set({
                    address: 'rTestWallet',
                    name: '',
               });

               expect(service.infoData()?.walletName).toBe('Selected wallet');
          });

          it('should use Selected wallet when the wallet name is undefined', () => {
               walletSignal.set({
                    address: 'rTestWallet',
               });

               expect(service.infoData()?.walletName).toBe('Selected wallet');
          });

          it('should update the mode when the active tab changes', () => {
               service.activeTab.set('deleteDid');

               expect(service.infoData()?.mode).toBe('deleteDid');
          });

          it('should return the current DID count', () => {
               existingDidSignal.set([{ id: 'did1' }, { id: 'did2' }, { id: 'did3' }]);

               expect(service.infoData()?.didCount).toBe(3);
          });

          it('should return zero when there are no existing DIDs', () => {
               existingDidSignal.set([]);

               expect(service.infoData()?.didCount).toBe(0);
          });

          it('should return the existing DID array', () => {
               const dids = [{ id: 'did3', data: 'new DID' }];

               existingDidSignal.set(dids);

               expect(service.infoData()?.existingDid).toBe(dids);
          });
     });

     describe('actionButtonLabel', () => {
          it('should return Set DID for setDid', () => {
               service.activeTab.set('setDid');

               expect(service.actionButtonLabel()).toBe('Set DID');
          });

          it('should return Delete DID for deleteDid', () => {
               service.activeTab.set('deleteDid');

               expect(service.actionButtonLabel()).toBe('Delete DID');
          });
     });

     describe('actionButtonClass', () => {
          it('should return btn-primary-blue for setDid', () => {
               service.activeTab.set('setDid');

               expect(service.actionButtonClass()).toBe('btn-primary-blue');
          });

          it('should return btn-primary-red for deleteDid', () => {
               service.activeTab.set('deleteDid');

               expect(service.actionButtonClass()).toBe('btn-primary-red');
          });
     });

     describe('didDataByteLength', () => {
          it('should return zero for an empty string', () => {
               didDataSignal.set('');

               expect(service.didDataByteLength()).toBe(0);
          });

          it('should return zero for whitespace-only data', () => {
               didDataSignal.set('     ');

               expect(service.didDataByteLength()).toBe(0);
          });

          it('should calculate the byte length of ASCII data', () => {
               didDataSignal.set('test');

               expect(service.didDataByteLength()).toBe(4);
          });

          it('should trim whitespace before calculating byte length', () => {
               didDataSignal.set('   test   ');

               expect(service.didDataByteLength()).toBe(4);
          });

          it('should calculate UTF-8 byte length for multibyte characters', () => {
               didDataSignal.set('é');

               expect(service.didDataByteLength()).toBe(2);
          });

          it('should calculate UTF-8 byte length for emoji', () => {
               didDataSignal.set('😀');

               expect(service.didDataByteLength()).toBe(4);
          });

          it('should calculate byte length for JSON data', () => {
               const json = '{"did":"did:example:123"}';

               didDataSignal.set(json);

               expect(service.didDataByteLength()).toBe(new TextEncoder().encode(json).length);
          });

          it('should update when the DID data changes', () => {
               didDataSignal.set('test');
               expect(service.didDataByteLength()).toBe(4);

               didDataSignal.set('testing');
               expect(service.didDataByteLength()).toBe(7);
          });
     });

     describe('uriDataByteLength', () => {
          it('should return zero for an empty string', () => {
               uriDataSignal.set('');

               expect(service.uriDataByteLength()).toBe(0);
          });

          it('should return zero for whitespace-only data', () => {
               uriDataSignal.set('   ');

               expect(service.uriDataByteLength()).toBe(0);
          });

          it('should calculate the byte length of ASCII data', () => {
               uriDataSignal.set('test');

               expect(service.uriDataByteLength()).toBe(4);
          });

          it('should trim whitespace before calculating byte length', () => {
               uriDataSignal.set('   test   ');

               expect(service.uriDataByteLength()).toBe(4);
          });

          it('should calculate UTF-8 byte length for multibyte characters', () => {
               uriDataSignal.set('é');

               expect(service.uriDataByteLength()).toBe(2);
          });

          it('should calculate byte length for a URI', () => {
               const uri = 'https://example.com/did';

               uriDataSignal.set(uri);

               expect(service.uriDataByteLength()).toBe(new TextEncoder().encode(uri).length);
          });

          it('should update when the URI data changes', () => {
               uriDataSignal.set('test');
               expect(service.uriDataByteLength()).toBe(4);

               uriDataSignal.set('testing');
               expect(service.uriDataByteLength()).toBe(7);
          });
     });

     describe('didDocumentDataByteLength', () => {
          it('should return zero for an empty string', () => {
               didDocumentDataSignal.set('');

               expect(service.didDocumentDataByteLength()).toBe(0);
          });

          it('should return zero for whitespace-only data', () => {
               didDocumentDataSignal.set('   ');

               expect(service.didDocumentDataByteLength()).toBe(0);
          });

          it('should calculate the byte length of ASCII data', () => {
               didDocumentDataSignal.set('test');

               expect(service.didDocumentDataByteLength()).toBe(4);
          });

          it('should trim whitespace before calculating byte length', () => {
               didDocumentDataSignal.set('   test   ');

               expect(service.didDocumentDataByteLength()).toBe(4);
          });

          it('should calculate UTF-8 byte length for multibyte characters', () => {
               didDocumentDataSignal.set('é');

               expect(service.didDocumentDataByteLength()).toBe(2);
          });

          it('should calculate byte length for JSON data', () => {
               const json = '{"@context":"https://www.w3.org/ns/did/v1"}';

               didDocumentDataSignal.set(json);

               expect(service.didDocumentDataByteLength()).toBe(new TextEncoder().encode(json).length);
          });

          it('should update when the DID document data changes', () => {
               didDocumentDataSignal.set('test');
               expect(service.didDocumentDataByteLength()).toBe(4);

               didDocumentDataSignal.set('testing');
               expect(service.didDocumentDataByteLength()).toBe(7);
          });
     });

     describe('Byte length validation flags', () => {
          it('should consider DID data valid when its byte length is zero', () => {
               didDataSignal.set('');

               expect(service.didDataIsValid()).toBeTrue();
          });

          it('should consider DID data valid at exactly 256 bytes', () => {
               didDataSignal.set('a'.repeat(256));

               expect(service.didDataIsValid()).toBeTrue();
          });

          it('should consider DID data invalid above 256 bytes', () => {
               didDataSignal.set('a'.repeat(257));

               expect(service.didDataIsValid()).toBeFalse();
          });

          it('should consider URI data valid when its byte length is zero', () => {
               uriDataSignal.set('');

               expect(service.uriDataIsValid()).toBeTrue();
          });

          it('should consider URI data valid at exactly 256 bytes', () => {
               uriDataSignal.set('a'.repeat(256));

               expect(service.uriDataIsValid()).toBeTrue();
          });

          it('should consider URI data invalid above 256 bytes', () => {
               uriDataSignal.set('a'.repeat(257));

               expect(service.uriDataIsValid()).toBeFalse();
          });

          it('should consider DID document data valid when its byte length is zero', () => {
               didDocumentDataSignal.set('');

               expect(service.didDocumentDataIsValid()).toBeTrue();
          });

          it('should consider DID document data valid at exactly 256 bytes', () => {
               didDocumentDataSignal.set('a'.repeat(256));

               expect(service.didDocumentDataIsValid()).toBeTrue();
          });

          it('should consider DID document data invalid above 256 bytes', () => {
               didDocumentDataSignal.set('a'.repeat(257));

               expect(service.didDocumentDataIsValid()).toBeFalse();
          });

          it('should account for multibyte characters in the 256-byte limit', () => {
               didDataSignal.set('é'.repeat(128));

               expect(service.didDataByteLength()).toBe(256);
               expect(service.didDataIsValid()).toBeTrue();

               didDataSignal.set('é'.repeat(129));

               expect(service.didDataByteLength()).toBe(258);
               expect(service.didDataIsValid()).toBeFalse();
          });
     });

     describe('Editor registration', () => {
          it('should initially have no DID data editor', () => {
               expect(service.hasDidDataJsonError()).toBeFalse();
          });

          it('should initially have no DID document editor', () => {
               expect(service.hasDidDocumentJsonError()).toBeFalse();
          });

          it('should initially have no URI data editor', () => {
               expect(service.hasUriDataJsonError()).toBeFalse();
          });

          it('should register the DID data editor', () => {
               const editor = createEditor();

               service.setDidDataEditor(editor);

               expect((service as any).didDataEditor()).toBe(editor);
          });

          it('should register the DID document editor', () => {
               const editor = createEditor();

               service.setDidDocumentEditor(editor);

               expect((service as any).didDocumentEditor()).toBe(editor);
          });

          it('should register the URI data editor', () => {
               const editor = createEditor();

               service.setUriDataEditor(editor);

               expect((service as any).uriDataEditor()).toBe(editor);
          });

          it('should replace an existing DID data editor', () => {
               const firstEditor = createEditor();
               const secondEditor = createEditor();

               service.setDidDataEditor(firstEditor);
               service.setDidDataEditor(secondEditor);

               expect((service as any).didDataEditor()).toBe(secondEditor);
          });
     });

     describe('hasDidDataJsonError', () => {
          it('should return false when no editor is registered', () => {
               expect(service.hasDidDataJsonError()).toBeFalse();
          });

          it('should return false when the editor has no error', () => {
               service.setDidDataEditor(createEditor(''));

               expect(service.hasDidDataJsonError()).toBeFalse();
          });

          it('should return false when the editor error is whitespace only', () => {
               service.setDidDataEditor(createEditor('   '));

               expect(service.hasDidDataJsonError()).toBeFalse();
          });

          it('should return true when the editor has a JSON error', () => {
               service.setDidDataEditor(createEditor('Invalid JSON'));

               expect(service.hasDidDataJsonError()).toBeTrue();
          });

          it('should return true when the editor error contains surrounding whitespace', () => {
               service.setDidDataEditor(createEditor('   Invalid JSON   '));

               expect(service.hasDidDataJsonError()).toBeTrue();
          });
     });

     describe('hasDidDocumentJsonError', () => {
          it('should return false when no editor is registered', () => {
               expect(service.hasDidDocumentJsonError()).toBeFalse();
          });

          it('should return false when the editor has no error', () => {
               service.setDidDocumentEditor(createEditor(''));

               expect(service.hasDidDocumentJsonError()).toBeFalse();
          });

          it('should return false when the editor error is whitespace only', () => {
               service.setDidDocumentEditor(createEditor('   '));

               expect(service.hasDidDocumentJsonError()).toBeFalse();
          });

          it('should return true when the editor has a JSON error', () => {
               service.setDidDocumentEditor(createEditor('Invalid document JSON'));

               expect(service.hasDidDocumentJsonError()).toBeTrue();
          });
     });

     describe('hasUriDataJsonError', () => {
          it('should return false when no editor is registered', () => {
               expect(service.hasUriDataJsonError()).toBeFalse();
          });

          it('should return false when the editor has no error', () => {
               service.setUriDataEditor(createEditor(''));

               expect(service.hasUriDataJsonError()).toBeFalse();
          });

          it('should return false when the editor error is whitespace only', () => {
               service.setUriDataEditor(createEditor('   '));

               expect(service.hasUriDataJsonError()).toBeFalse();
          });

          it('should return true when the editor has a JSON error', () => {
               service.setUriDataEditor(createEditor('Invalid URI JSON'));

               expect(service.hasUriDataJsonError()).toBeTrue();
          });
     });

     describe('hasJsonSyntaxError', () => {
          it('should return false when no editors have errors', () => {
               expect(service.hasJsonSyntaxError()).toBeFalse();
          });

          it('should return true when DID data has an error', () => {
               service.setDidDataEditor(createEditor('Invalid JSON'));

               expect(service.hasJsonSyntaxError()).toBeTrue();
          });

          it('should return true when DID document data has an error', () => {
               service.setDidDocumentEditor(createEditor('Invalid JSON'));

               expect(service.hasJsonSyntaxError()).toBeTrue();
          });

          it('should return true when URI data has an error', () => {
               service.setUriDataEditor(createEditor('Invalid JSON'));

               expect(service.hasJsonSyntaxError()).toBeTrue();
          });

          it('should return false when all editors have empty errors', () => {
               service.setDidDataEditor(createEditor(''));
               service.setDidDocumentEditor(createEditor(''));
               service.setUriDataEditor(createEditor(''));

               expect(service.hasJsonSyntaxError()).toBeFalse();
          });

          it('should return true when multiple editors have errors', () => {
               service.setDidDataEditor(createEditor('Invalid DID'));
               service.setUriDataEditor(createEditor('Invalid URI'));

               expect(service.hasJsonSyntaxError()).toBeTrue();
          });
     });

     describe('validDidSchema', () => {
          it('should return false when DID data is empty', () => {
               didDataSignal.set('');

               expect(service.validDidSchema()).toBeFalse();
               expect(didUtilServiceMock.validateAndConvertDidJson).not.toHaveBeenCalled();
          });

          it('should return false when DID data contains only whitespace', () => {
               didDataSignal.set('   ');

               expect(service.validDidSchema()).toBeFalse();
               expect(didUtilServiceMock.validateAndConvertDidJson).not.toHaveBeenCalled();
          });

          it('should return false when the DID data editor has a syntax error', () => {
               didDataSignal.set('{"did":"did:example:123"}');
               service.setDidDataEditor(createEditor('Invalid JSON'));

               expect(service.validDidSchema()).toBeFalse();
               expect(didUtilServiceMock.validateAndConvertDidJson).not.toHaveBeenCalled();
          });

          it('should return true when DID schema validation succeeds', () => {
               didDataSignal.set('{"did":"did:example:123"}');

               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: true,
                    hexData: '7B7D',
               });

               expect(service.validDidSchema()).toBeTrue();
          });

          it('should return false when DID schema validation fails', () => {
               didDataSignal.set('{"did":"invalid"}');

               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: false,
                    errors: 'Invalid DID schema',
               });

               expect(service.validDidSchema()).toBeFalse();
          });

          it('should pass DID data and the DID schema to the validator', () => {
               const didData = '{"did":"did:example:123"}';

               didDataSignal.set(didData);

               service.validDidSchema();

               expect(didUtilServiceMock.validateAndConvertDidJson).toHaveBeenCalledWith(didData, didSchema);
          });

          it('should pass the original DID data without trimming it', () => {
               const didData = '   {"did":"did:example:123"}   ';

               didDataSignal.set(didData);

               service.validDidSchema();

               expect(didUtilServiceMock.validateAndConvertDidJson).toHaveBeenCalledWith(didData, didSchema);
          });
     });

     describe('fieldValidation', () => {
          it('should return invalid results for all empty fields', () => {
               didDocumentDataSignal.set('');
               uriDataSignal.set('');
               didDataSignal.set('');

               const result = service.fieldValidation();

               expect(result.didDocument).toEqual({
                    valid: false,
                    byteLength: 0,
               });

               expect(result.uri).toEqual({
                    valid: false,
                    byteLength: 0,
               });

               expect(result.didData).toEqual({
                    valid: false,
                    byteLength: 0,
               });

               expect(result.didDataSchemaValid).toBeFalse();
               expect(result.syntaxValid).toBeTrue();
          });

          it('should identify valid JSON objects', () => {
               didDocumentDataSignal.set('{"document":"value"}');
               uriDataSignal.set('{"uri":"value"}');
               didDataSignal.set('{"did":"did:example:123"}');

               const result = service.fieldValidation();

               expect(result.didDocument.valid).toBeTrue();
               expect(result.uri.valid).toBeTrue();
               expect(result.didData.valid).toBeTrue();
          });

          it('should identify JSON arrays as invalid objects', () => {
               didDocumentDataSignal.set('[]');

               const result = service.fieldValidation();

               expect(result.didDocument.valid).toBeFalse();
          });

          it('should identify JSON null as an invalid object', () => {
               didDocumentDataSignal.set('null');

               const result = service.fieldValidation();

               expect(result.didDocument.valid).toBeFalse();
          });

          it('should identify JSON strings as invalid objects', () => {
               didDocumentDataSignal.set('"test"');

               const result = service.fieldValidation();

               expect(result.didDocument.valid).toBeFalse();
          });

          it('should identify JSON numbers as invalid objects', () => {
               didDocumentDataSignal.set('123');

               const result = service.fieldValidation();

               expect(result.didDocument.valid).toBeFalse();
          });

          it('should identify JSON booleans as invalid objects', () => {
               didDocumentDataSignal.set('true');

               const result = service.fieldValidation();

               expect(result.didDocument.valid).toBeFalse();
          });

          it('should identify malformed JSON as invalid', () => {
               didDocumentDataSignal.set('{"did":');

               const result = service.fieldValidation();

               expect(result.didDocument.valid).toBeFalse();
          });

          it('should identify whitespace-only values as invalid', () => {
               didDocumentDataSignal.set('   ');
               uriDataSignal.set('   ');
               didDataSignal.set('   ');

               const result = service.fieldValidation();

               expect(result.didDocument).toEqual({
                    valid: false,
                    byteLength: 0,
               });

               expect(result.uri).toEqual({
                    valid: false,
                    byteLength: 0,
               });

               expect(result.didData).toEqual({
                    valid: false,
                    byteLength: 0,
               });
          });

          it('should calculate byte length using the original non-empty value', () => {
               didDocumentDataSignal.set('   {"document":"value"}   ');

               const result = service.fieldValidation();

               expect(result.didDocument.byteLength).toBe(new TextEncoder().encode('   {"document":"value"}   ').length);
          });

          it('should report schema validity for DID data', () => {
               didDataSignal.set('{"did":"did:example:123"}');

               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: true,
               });

               expect(service.fieldValidation().didDataSchemaValid).toBeTrue();
          });

          it('should report invalid schema for DID data', () => {
               didDataSignal.set('{"did":"invalid"}');

               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: false,
               });

               expect(service.fieldValidation().didDataSchemaValid).toBeFalse();
          });

          it('should report syntax validity when no editor has an error', () => {
               expect(service.fieldValidation().syntaxValid).toBeTrue();
          });

          it('should report syntax invalidity when an editor has an error', () => {
               service.setDidDataEditor(createEditor('Invalid JSON'));

               expect(service.fieldValidation().syntaxValid).toBeFalse();
          });
     });

     describe('isDidDataValid', () => {
          it('should return false when DID data is empty', () => {
               didDataSignal.set('');

               expect(service.isDidDataValid()).toBeFalse();
          });

          it('should return false when DID data exceeds 256 bytes', () => {
               didDataSignal.set('a'.repeat(257));

               expect(service.isDidDataValid()).toBeFalse();
          });

          it('should return false when the DID editor has a syntax error', () => {
               didDataSignal.set('{"did":"did:example:123"}');
               service.setDidDataEditor(createEditor('Invalid JSON'));

               expect(service.isDidDataValid()).toBeFalse();
          });

          it('should return false when DID schema validation fails', () => {
               didDataSignal.set('{"did":"invalid"}');

               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: false,
               });

               expect(service.isDidDataValid()).toBeFalse();
          });

          it('should return true when byte length, syntax, and schema are valid', () => {
               didDataSignal.set('{"did":"did:example:123"}');

               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: true,
               });

               expect(service.isDidDataValid()).toBeTrue();
          });
     });

     describe('isDidDocumentValid', () => {
          it('should return true when the DID document is empty and has no editor error', () => {
               didDocumentDataSignal.set('');

               expect(service.isDidDocumentValid()).toBeTrue();
          });

          it('should return false when the DID document exceeds 256 bytes', () => {
               didDocumentDataSignal.set('a'.repeat(257));

               expect(service.isDidDocumentValid()).toBeFalse();
          });

          it('should return false when the DID document editor has a syntax error', () => {
               didDocumentDataSignal.set('{"document":"value"}');
               service.setDidDocumentEditor(createEditor('Invalid JSON'));

               expect(service.isDidDocumentValid()).toBeFalse();
          });

          it('should return true when the DID document is within the byte limit and has no syntax error', () => {
               didDocumentDataSignal.set('{"document":"value"}');
               service.setDidDocumentEditor(createEditor(''));

               expect(service.isDidDocumentValid()).toBeTrue();
          });
     });

     describe('isUriDataValid', () => {
          it('should return true when URI data is empty and has no editor error', () => {
               uriDataSignal.set('');

               expect(service.isUriDataValid()).toBeTrue();
          });

          it('should return false when URI data exceeds 256 bytes', () => {
               uriDataSignal.set('a'.repeat(257));

               expect(service.isUriDataValid()).toBeFalse();
          });

          it('should return false when the URI editor has a syntax error', () => {
               uriDataSignal.set('{"uri":"value"}');
               service.setUriDataEditor(createEditor('Invalid JSON'));

               expect(service.isUriDataValid()).toBeFalse();
          });

          it('should return true when URI data is within the byte limit and has no syntax error', () => {
               uriDataSignal.set('{"uri":"value"}');
               service.setUriDataEditor(createEditor(''));

               expect(service.isUriDataValid()).toBeTrue();
          });
     });

     describe('allFieldsValid', () => {
          it('should return false when all fields are empty', () => {
               didDocumentDataSignal.set('');
               uriDataSignal.set('');
               didDataSignal.set('');

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should return false when all fields contain only whitespace', () => {
               didDocumentDataSignal.set('   ');
               uriDataSignal.set('   ');
               didDataSignal.set('   ');

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should return true when only DID document data is valid', () => {
               didDocumentDataSignal.set('{"document":"value"}');

               expect(service.allFieldsValid()).toBeTrue();
          });

          it('should return true when only URI data is valid', () => {
               uriDataSignal.set('{"uri":"value"}');

               expect(service.allFieldsValid()).toBeTrue();
          });

          it('should return true when only DID data is valid', () => {
               didDataSignal.set('{"did":"did:example:123"}');

               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: true,
               });

               expect(service.allFieldsValid()).toBeTrue();
          });

          it('should return true when all three fields are valid', () => {
               didDocumentDataSignal.set('{"document":"value"}');
               uriDataSignal.set('{"uri":"value"}');
               didDataSignal.set('{"did":"did:example:123"}');

               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: true,
               });

               expect(service.allFieldsValid()).toBeTrue();
          });

          it('should return false when DID document contains invalid JSON', () => {
               didDocumentDataSignal.set('{"document":');

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should return false when URI contains invalid JSON', () => {
               uriDataSignal.set('{"uri":');

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should return false when DID data contains invalid JSON', () => {
               didDataSignal.set('{"did":');

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should return false when DID document contains a JSON array', () => {
               didDocumentDataSignal.set('[]');

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should return false when URI contains a JSON array', () => {
               uriDataSignal.set('[]');

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should return false when DID data contains a JSON array', () => {
               didDataSignal.set('[]');

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should return false when DID schema validation fails', () => {
               didDataSignal.set('{"did":"invalid"}');

               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: false,
               });

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should return false when DID document exceeds 256 bytes', () => {
               didDocumentDataSignal.set('a'.repeat(257));

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should return false when URI exceeds 256 bytes', () => {
               uriDataSignal.set('a'.repeat(257));

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should return false when DID data exceeds 256 bytes', () => {
               didDataSignal.set('a'.repeat(257));

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should allow exactly 256 bytes in a field', () => {
               didDocumentDataSignal.set(JSON.stringify({ data: 'a'.repeat(244) }));

               expect(new TextEncoder().encode(didDocumentDataSignal()).length).toBe(256);

               expect(service.allFieldsValid()).toBeTrue();
          });

          it('should return false when any editor reports a syntax error', () => {
               didDocumentDataSignal.set('{"document":"value"}');
               service.setUriDataEditor(createEditor('Invalid JSON'));

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should return false when DID data has a schema error even if other fields are valid', () => {
               didDocumentDataSignal.set('{"document":"value"}');
               uriDataSignal.set('{"uri":"value"}');
               didDataSignal.set('{"did":"invalid"}');

               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: false,
               });

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should allow valid DID document and URI when DID data is empty', () => {
               didDocumentDataSignal.set('{"document":"value"}');
               uriDataSignal.set('{"uri":"value"}');
               didDataSignal.set('');

               expect(service.allFieldsValid()).toBeTrue();
          });

          it('should allow valid DID data and URI when DID document is empty', () => {
               uriDataSignal.set('{"uri":"value"}');
               didDataSignal.set('{"did":"did:example:123"}');

               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: true,
               });

               expect(service.allFieldsValid()).toBeTrue();
          });

          it('should allow valid DID data and DID document when URI is empty', () => {
               didDocumentDataSignal.set('{"document":"value"}');
               didDataSignal.set('{"did":"did:example:123"}');

               didUtilServiceMock.validateAndConvertDidJson.and.returnValue({
                    success: true,
               });

               expect(service.allFieldsValid()).toBeTrue();
          });

          it('should return false when one present field is invalid even if another is valid', () => {
               didDocumentDataSignal.set('{"document":"value"}');
               uriDataSignal.set('[]');

               expect(service.allFieldsValid()).toBeFalse();
          });

          it('should update when field values change', () => {
               didDocumentDataSignal.set('{"document":"value"}');

               expect(service.allFieldsValid()).toBeTrue();

               didDocumentDataSignal.set('[]');

               expect(service.allFieldsValid()).toBeFalse();
          });
     });

     describe('getJsonObjectError', () => {
          it('should return an empty string for null', () => {
               expect(service.getJsonObjectError(null)).toBe('');
          });

          it('should return an empty string for undefined', () => {
               expect(service.getJsonObjectError(undefined)).toBe('');
          });

          it('should return an empty string for an empty string', () => {
               expect(service.getJsonObjectError('')).toBe('');
          });

          it('should return an empty string for whitespace-only input', () => {
               expect(service.getJsonObjectError('   ')).toBe('');
          });

          it('should return an empty string for a valid JSON object', () => {
               expect(service.getJsonObjectError('{"did":"did:example:123"}')).toBe('');
          });

          it('should return an empty string for an empty JSON object', () => {
               expect(service.getJsonObjectError('{}')).toBe('');
          });

          it('should return an error for a JSON array', () => {
               expect(service.getJsonObjectError('[]')).toBe('Data must be a valid JSON object (not an array or primitive value).');
          });

          it('should return an error for JSON null', () => {
               expect(service.getJsonObjectError('null')).toBe('Data must be a valid JSON object (not an array or primitive value).');
          });

          it('should return an error for a JSON string', () => {
               expect(service.getJsonObjectError('"test"')).toBe('Data must be a valid JSON object (not an array or primitive value).');
          });

          it('should return an error for a JSON number', () => {
               expect(service.getJsonObjectError('123')).toBe('Data must be a valid JSON object (not an array or primitive value).');
          });

          it('should return an error for a JSON boolean', () => {
               expect(service.getJsonObjectError('true')).toBe('Data must be a valid JSON object (not an array or primitive value).');
          });

          it('should return an error for malformed JSON', () => {
               spyOn(console, 'error');

               expect(service.getJsonObjectError('{"did":')).toBe('Invalid JSON format in Data. Please check your syntax.');

               expect(console.error).toHaveBeenCalledWith('JSON syntax error in Data:', jasmine.any(Error));
          });

          it('should use the supplied field name in the object validation error', () => {
               expect(service.getJsonObjectError('[]', 'DID Document')).toBe('DID Document must be a valid JSON object (not an array or primitive value).');
          });

          it('should use the supplied field name in the syntax error', () => {
               spyOn(console, 'error');

               expect(service.getJsonObjectError('{', 'URI')).toBe('Invalid JSON format in URI. Please check your syntax.');

               expect(console.error).toHaveBeenCalledWith('JSON syntax error in URI:', jasmine.any(Error));
          });

          it('should use Data as the default field name', () => {
               expect(service.getJsonObjectError('[]')).toContain('Data must be');
          });

          it('should accept valid nested JSON objects', () => {
               const nestedJson = JSON.stringify({
                    did: 'did:example:123',
                    metadata: {
                         name: 'Example',
                         tags: ['one', 'two'],
                    },
               });

               expect(service.getJsonObjectError(nestedJson)).toBe('');
          });
     });
});
