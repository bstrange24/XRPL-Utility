import { TestBed } from '@angular/core/testing';
import { SignTransactionUtilService } from './sign-transaction-util.service';
import { SignTransationStoreService } from '../sign-transaction-store/sign-transation-store.service';
import { XrplService } from '../../xrpl-services/xrpl.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { signal, WritableSignal } from '@angular/core';
import * as xrpl from 'xrpl';

// Mock Buffer for tests
(window as any).Buffer = {
     from: (str: string) => ({
          toString: () => {
               let hex = '';
               for (let i = 0; i < str.length; i++) {
                    const charCode = str.charCodeAt(i);
                    hex += charCode.toString(16).padStart(2, '0');
               }
               return hex;
          },
     }),
};

describe('SignTransactionUtilService', () => {
     let service: SignTransactionUtilService;
     let mockSignTransationStoreService: any;
     let mockXrplService: jasmine.SpyObj<XrplService>;
     let mockTxUiService: jasmine.SpyObj<TransactionUiService>;
     let mockUtilsService: jasmine.SpyObj<UtilsService>;

     let selectedTransactionSignal: WritableSignal<string>;
     let buttonLoadingSignal: WritableSignal<any>;
     let currentStepSignal: WritableSignal<string>;
     let stepMessageSignal: WritableSignal<string>;
     let txJsonSignal: WritableSignal<string>;

     beforeEach(() => {
          selectedTransactionSignal = signal<string>('sendXrp');
          buttonLoadingSignal = signal({
               getJson: false,
               signed: false,
               submit: false,
               multiSign: false,
               regularKeySign: false,
          });
          currentStepSignal = signal<string>('idle');
          stepMessageSignal = signal<string>('');
          txJsonSignal = signal<string>('');

          mockSignTransationStoreService = {
               selectedTransaction: selectedTransactionSignal,
               buttonLoading: buttonLoadingSignal,
               txJson: txJsonSignal,
               setField: jasmine.createSpy(),
               setTxJson: jasmine.createSpy(),
               setSignedOutput: jasmine.createSpy(),
               getAll: jasmine.createSpy(),
          };
          mockXrplService = jasmine.createSpyObj('XrplService', ['checkTicketExists']);
          mockTxUiService = jasmine.createSpyObj('TransactionUiService', ['currentStep', 'stepMessage']);
          mockUtilsService = jasmine.createSpyObj('UtilsService', ['setTicketSequence']);

          // Create mock signals with proper types
          Object.defineProperty(mockTxUiService, 'currentStep', {
               get: () => currentStepSignal,
               set: (value: any) => {},
          });
          Object.defineProperty(mockTxUiService, 'stepMessage', {
               get: () => stepMessageSignal,
               set: (value: any) => {},
          });

          TestBed.configureTestingModule({
               providers: [SignTransactionUtilService, { provide: SignTransationStoreService, useValue: mockSignTransationStoreService }, { provide: XrplService, useValue: mockXrplService }, { provide: TransactionUiService, useValue: mockTxUiService }, { provide: UtilsService, useValue: mockUtilsService }],
          });

          service = TestBed.inject(SignTransactionUtilService);
     });

     describe('initialization', () => {
          it('should be created', () => {
               expect(service).toBeTruthy();
          });
     });

     describe('isAnyButtonLoading', () => {
          it('should return true when any button is loading', () => {
               buttonLoadingSignal.set({ getJson: true, signed: false, submit: false, multiSign: false, regularKeySign: false });
               expect(service.isAnyButtonLoading).toBe(true);
          });

          it('should return false when no button is loading', () => {
               buttonLoadingSignal.set({ getJson: false, signed: false, submit: false, multiSign: false, regularKeySign: false });
               expect(service.isAnyButtonLoading).toBe(false);
          });
     });

     describe('transactionTypeItems', () => {
          it('should return array of transaction type items', () => {
               const items = service.transactionTypeItems();
               expect(items.length).toBeGreaterThan(0);
               expect(items[0].id).toBe('sendXrp');
               expect(items.some(item => item.id === 'batch')).toBe(true);
          });

          it('should mark current selected transaction as current token', () => {
               selectedTransactionSignal.set('setTrustline');
               const items = service.transactionTypeItems();
               const trustlineItem = items.find(i => i.id === 'setTrustline');
               expect(trustlineItem?.isCurrentToken).toBe(true);
          });

          it('should have a transaction template for every selectable non-Batch transaction', () => {
               const transactionIds = service.transactionTypeItems().filter(item => item.id !== 'batch').map(item => item.id);

               expect(transactionIds.every(id => service.supportsTransactionTemplate(id))).toBe(true);
          });

          it('should include NFT, credential, delegate, DID, domain, and ticket transactions', () => {
               const expectedIds = [
                    'createNft', 'burnNft', 'updateNFTMetadata', 'buyNft', 'sellNft', 'cancelNftOffer',
                    'createCredential', 'acceptCredential', 'deleteCredential',
                    'delegateCreate', 'delegateClear',
                    'setDid', 'deleteDid',
                    'setPermissionedDomain', 'deletePermissionedDomain',
                    'createTicket', 'deleteTicket',
                    'sponsorshipSet', 'sponsorshipTransfer', 'sponsorshipDelete',
               ];
               const items = service.transactionTypeItems();

               expect(expectedIds.every(id => items.some(item => item.id === id))).toBe(true);
               expect(expectedIds.every(id => service.supportsTransactionTemplate(id))).toBe(true);
               expect(service.supportsBatchTransactionTemplate('deleteTicket')).toBe(false);
          });

          it('groups sponsorship transaction templates under Sponsorship', () => {
               const items = service.transactionTypeItems().filter(item => item.group === 'Sponsorship');
               expect(items.map(item => item.id)).toEqual(['sponsorshipSet', 'sponsorshipTransfer', 'sponsorshipDelete']);
          });
     });

     describe('all transaction templates', () => {
          it('should build JSON for every supported transaction template', async () => {
               const wallet = { classicAddress: 'rTestAccount', publicKey: 'ED'.padEnd(66, '0') } as xrpl.Wallet;
               const accountInfo = { result: { account_data: { Sequence: 1 } } } as xrpl.AccountInfoResponse;
               const ids = service.transactionTypeItems().filter(item => item.id !== 'batch').map(item => item.id);

               for (const id of ids) {
                    if (!service.supportsTransactionTemplate(id)) continue;
                    const json = await service.buildTransactionText({
                         client: {} as xrpl.Client,
                         wallet,
                         accountInfo,
                         fee: '12',
                         currentLedger: 100,
                         selectedTransaction: id,
                    });
                    expect(() => JSON.parse(json)).not.toThrow();
               }
          });
     });

     describe('sponsorship templates', () => {
          it('builds starter JSON for SponsorshipSet and SponsorshipTransfer', async () => {
               const wallet = { classicAddress: 'rTestAccount', publicKey: 'ED'.padEnd(66, '0') } as xrpl.Wallet;
               const accountInfo = { result: { account_data: { Sequence: 1 } } } as xrpl.AccountInfoResponse;
               const transactionTypes: Record<string, string> = {
                    sponsorshipSet: 'SponsorshipSet',
                    sponsorshipTransfer: 'SponsorshipTransfer',
                    sponsorshipDelete: 'SponsorshipSet',
               };

               for (const [id, transactionType] of Object.entries(transactionTypes)) {
                    const json = await service.buildTransactionText({
                         client: {} as xrpl.Client,
                         wallet,
                         accountInfo,
                         fee: '12',
                         currentLedger: 100,
                         selectedTransaction: id,
                    });
                    const transaction = JSON.parse(json);

                    expect(transaction.TransactionType).toBe(transactionType);
                    expect(transaction.Account).toBe(wallet.classicAddress);
                    expect(transaction.Sequence).toBe(1);
                    expect(transaction.Fee).toBe('12');
                    if (id === 'sponsorshipDelete') {
                         expect(transaction.Flags).toBe(xrpl.SponsorshipSetFlags.tfDeleteObject);
                    }
               }
          });
     });

     describe('payment channel templates', () => {
          it('builds starter JSON for every payment channel transaction option', async () => {
               const wallet = { classicAddress: 'rTestAccount', publicKey: 'ED'.padEnd(66, '0') } as xrpl.Wallet;
               const accountInfo = { result: { account_data: { Sequence: 1 } } } as xrpl.AccountInfoResponse;
               const transactionTypes: Record<string, string> = {
                    createPaymentChannel: 'PaymentChannelCreate',
                    fundPaymentChannel: 'PaymentChannelFund',
                    claimPaymentChannel: 'PaymentChannelClaim',
                    closePaymentChannel: 'PaymentChannelClaim',
               };

               for (const [id, transactionType] of Object.entries(transactionTypes)) {
                    expect(service.supportsTransactionTemplate(id)).toBe(true);
                    const json = await service.buildTransactionText({
                         client: {} as xrpl.Client,
                         wallet,
                         accountInfo,
                         fee: '12',
                         currentLedger: 100,
                         selectedTransaction: id,
                    });
                    const transaction = JSON.parse(json);

                    expect(transaction.TransactionType).toBe(transactionType);
                    expect(transaction.Account).toBe(wallet.classicAddress);
                    expect(transaction.Sequence).toBe(1);
                    expect(transaction.Fee).toBe('12');
                    if (id === 'closePaymentChannel') {
                         expect(transaction.Flags).toBe(xrpl.PaymentChannelClaimFlags.tfClose);
                    }
               }
          });
     });

     describe('getTransactionJsonButtonLabel', () => {
          it('should return default label when idle and not loading', () => {
               currentStepSignal.set('idle');
               buttonLoadingSignal.set({ ...buttonLoadingSignal(), getJson: false });
               txJsonSignal.set('');
               expect(service.getTransactionJsonButtonLabel()).toBe('Generate Transaction JSON');
          });

          it('should return reset label when transaction JSON already exists', () => {
               currentStepSignal.set('idle');
               txJsonSignal.set('{"TransactionType":"Payment"}');
               expect(service.getTransactionJsonButtonLabel()).toBe('Reset Transaction JSON');
          });

          it('should return step message when processing', () => {
               currentStepSignal.set('preparing');
               stepMessageSignal.set('Preparing...');
               buttonLoadingSignal.set({ ...buttonLoadingSignal(), getJson: true });
               expect(service.getTransactionJsonButtonLabel()).toBe('Preparing...');
          });
     });

     describe('signTransactionButtonLabel', () => {
          it('should return default label when idle and not loading', () => {
               currentStepSignal.set('idle');
               buttonLoadingSignal.set({ ...buttonLoadingSignal(), signed: false });
               expect(service.signTransactionButtonLabel()).toBe('Signed Transaction');
          });

          it('should return step message when processing', () => {
               currentStepSignal.set('signing');
               stepMessageSignal.set('Signing...');
               buttonLoadingSignal.set({ ...buttonLoadingSignal(), signed: true });
               expect(service.signTransactionButtonLabel()).toBe('Signing...');
          });
     });

     describe('submitTransactionButtonLabel', () => {
          it('should return default label when idle and not loading', () => {
               currentStepSignal.set('idle');
               buttonLoadingSignal.set({ ...buttonLoadingSignal(), submit: false });
               expect(service.submitTransactionButtonLabel()).toBe('Submit Transaction');
          });
     });

     describe('signMultiSignButtonLabel', () => {
          it('should return default label when idle and not loading', () => {
               currentStepSignal.set('idle');
               buttonLoadingSignal.set({ ...buttonLoadingSignal(), multiSign: false });
               expect(service.signMultiSignButtonLabel()).toBe('Sign for Multi-Sign');
          });
     });

     describe('signWithRegularKeyButtonLabel', () => {
          it('should return default label when idle and not loading', () => {
               currentStepSignal.set('idle');
               buttonLoadingSignal.set({ ...buttonLoadingSignal(), regularKeySign: false });
               expect(service.signWithRegularKeyButtonLabel()).toBe('Sign with Regular Key');
          });
     });

     describe('onTxJsonChange', () => {
          it('should set txJson and clear error for valid JSON', () => {
               const validJson = '{"test": "value"}';
               service.onTxJsonChange(validJson);
               expect(mockSignTransationStoreService.setTxJson).toHaveBeenCalledWith(validJson);
               expect(mockSignTransationStoreService.setField).toHaveBeenCalledWith('jsonEditorError', '');
          });

          it('should set error for invalid JSON', () => {
               const invalidJson = '{invalid json}';
               service.onTxJsonChange(invalidJson);
               expect(mockSignTransationStoreService.setTxJson).toHaveBeenCalledWith(invalidJson);
               expect(mockSignTransationStoreService.setField).toHaveBeenCalledWith('jsonEditorError', jasmine.any(String));
          });
     });

     describe('setTxJson', () => {
          it('should set txJson field', () => {
               const json = '{"test": "value"}';
               service.setTxJson(json);
               expect(mockSignTransationStoreService.setTxJson).toHaveBeenCalledWith(json);
          });
     });

     describe('setSigned', () => {
          it('should set outputField', () => {
               const blob = 'signed_blob';
               service.setSigned(blob);
               expect(mockSignTransationStoreService.setSignedOutput).toHaveBeenCalledWith(blob);
          });
     });

     describe('buildTransactionText', () => {
          const mockOptions = {
               client: {} as any,
               wallet: { classicAddress: 'rAddress' } as any,
               accountInfo: { result: { account_data: { Sequence: 1 } } } as any,
               currentLedger: 1000,
               fee: '12',
               selectedTransaction: 'sendXrp' as const,
          };

          it('should build transaction text for sendXrp', async () => {
               const result = await service.buildTransactionText(mockOptions);
               expect(result).toContain('Payment');
               expect(result).toContain('rAddress');
          });

          it('should throw error for unsupported transaction type', async () => {
               const invalidOptions = { ...mockOptions, selectedTransaction: 'invalid' as any };
               try {
                    await service.buildTransactionText(invalidOptions);
                    fail('Expected error to be thrown');
               } catch (error: any) {
                    expect(error.message).toBe('Unsupported transaction type: invalid');
               }
          });

          it('should apply ticket when enabled', async () => {
               mockXrplService.checkTicketExists.and.resolveTo(true);
               const ticketOptions = {
                    ...mockOptions,
                    isTicketEnabled: true,
                    ticketSequence: '12345',
               };
               await service.buildTransactionText(ticketOptions);
               expect(mockUtilsService.setTicketSequence).toHaveBeenCalled();
          });

          it('should throw error when ticket not found', async () => {
               mockXrplService.checkTicketExists.and.resolveTo(false);
               const ticketOptions = {
                    ...mockOptions,
                    isTicketEnabled: true,
                    ticketSequence: '12345',
               };
               try {
                    await service.buildTransactionText(ticketOptions);
                    fail('Expected error to be thrown');
               } catch (error: any) {
                    expect(error.message).toBe('Ticket 12345 not found');
               }
          });
     });
});
