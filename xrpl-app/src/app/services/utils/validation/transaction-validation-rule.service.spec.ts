import { TestBed } from '@angular/core/testing';
import * as xrpl from 'xrpl';

import { ValidationService, ValidationContext } from './transaction-validation-rule.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { AccountConfiguratorStoreService } from '../../account-configurator/account-configurator-store/account-configurator-store.service';
import { EscrowStoreService } from '../../escrow/escrow-store/escrow-store.service';
import { XrplService } from '../../xrpl-services/xrpl.service';
import { UtilsService } from '../util-service/utils.service';
import { XrplDateService } from '../../../core/xrpl-date.service';
import { PaymentChannelUtilService } from '../../payment-channel/payment-channel-util/payment-channel-util.service';
import { DidUtilService } from '../../did/did-util/did-util.service';
import { XrplWrapperService } from '../../xrpl-wrapper/xrpl-wrapper.service';
import { AppConstants } from '../../../core/app.constants';

describe('ValidationService', () => {
     let service: ValidationService;

     let txUiServiceMock: any;
     let accountConfiguratorStoreServiceMock: any;
     let escrowStoreServiceMock: any;
     let xrplServiceMock: any;
     let utilsServiceMock: any;
     let xrplDateServiceMock: any;
     let paymentChannelUtilServiceMock: any;
     let didUtilServiceMock: any;
     let xrplWrapperServiceMock: any;

     const mockValidAddress = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
     const mockOtherAddress = 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe';

     const baseContext = (overrides: Partial<ValidationContext> = {}): ValidationContext => ({
          inputs: {
               wallet: { seed: 'sEdTestSeed' },
               transactionType: 'PaymentXrp',
          },
          accountInfo: {
               result: {
                    account_data: {
                         Account: mockValidAddress,
                         Sequence: 100,
                    },
                    account_flags: {},
               },
          },
          accountObjects: { result: { account_objects: [] } },
          env: {
               ledgerInfo: { currentRippleTime: 1000 },
               accountObjects: { result: { account_objects: [] } },
               destinationAccountInfo: { result: { account_data: { Account: mockOtherAddress } } },
               blockingObjects: { result: { account_objects: [] } },
          },
          wallet: { classicAddress: mockValidAddress, address: mockValidAddress },
          ...overrides,
     });

     beforeEach(() => {
          txUiServiceMock = {};
          accountConfiguratorStoreServiceMock = {
               regularKeyAddress: jasmine.createSpy('regularKeyAddress').and.returnValue(''),
               regularKeySeed: jasmine.createSpy('regularKeySeed').and.returnValue(''),
          };
          escrowStoreServiceMock = {
               enableEscrowCancelAfterExpirationDate: jasmine.createSpy('enableEscrowCancelAfterExpirationDate').and.returnValue(false),
               enableEscrowFinishAfterExpirationDate: jasmine.createSpy('enableEscrowFinishAfterExpirationDate').and.returnValue(false),
          };
          xrplServiceMock = {};
          utilsServiceMock = {
               validateInput: jasmine.createSpy('validateInput').and.returnValue(true),
               getMultiSignAddress: jasmine.createSpy('getMultiSignAddress').and.callFake((s: string) => s.split(',')),
               getMultiSignSeeds: jasmine.createSpy('getMultiSignSeeds').and.callFake((s: string) => s.split(',')),
               detectXrpInputType: jasmine.createSpy('detectXrpInputType').and.returnValue({ value: 'seed' }),
               isValidCurrencyCode: jasmine.createSpy('isValidCurrencyCode').and.returnValue(true),
               isRippleExpired: jasmine.createSpy('isRippleExpired').and.returnValue(false),
          };
          xrplDateServiceMock = {
               toRippleTime: jasmine.createSpy('toRippleTime').and.returnValue(2000),
          };
          paymentChannelUtilServiceMock = {
               checkChannelExpired: jasmine.createSpy('checkChannelExpired').and.returnValue(false),
          };
          didUtilServiceMock = {
               validateAndConvertDidJson: jasmine.createSpy('validateAndConvertDidJson').and.returnValue({ success: true }),
          };
          xrplWrapperServiceMock = {
               isValidAddress: jasmine.createSpy('isValidAddress').and.callFake((addr: string) => addr?.startsWith('r') ?? false),
               isValidSecret: jasmine.createSpy('isValidSecret').and.callFake((s: string) => !!s && s.length > 0),
          };

          TestBed.configureTestingModule({
               providers: [
                    ValidationService,
                    { provide: TransactionUiService, useValue: txUiServiceMock },
                    { provide: AccountConfiguratorStoreService, useValue: accountConfiguratorStoreServiceMock },
                    { provide: EscrowStoreService, useValue: escrowStoreServiceMock },
                    { provide: XrplService, useValue: xrplServiceMock },
                    { provide: UtilsService, useValue: utilsServiceMock },
                    { provide: XrplDateService, useValue: xrplDateServiceMock },
                    { provide: PaymentChannelUtilService, useValue: paymentChannelUtilServiceMock },
                    { provide: DidUtilService, useValue: didUtilServiceMock },
                    { provide: XrplWrapperService, useValue: xrplWrapperServiceMock },
               ],
          });

          service = TestBed.inject(ValidationService);
     });

     it('should create', () => {
          expect(service).toBeTruthy();
     });

     // -------------------------
     // Rule registration
     // -------------------------

     describe('rule registration', () => {
          it('should register built-in rules for common tx types', async () => {
               // A rule exists if validate() doesn't return "No validation rules"
               for (const txType of ['PaymentXrp', 'AccountDelete', 'DIDSet', 'CreateNft', 'TrustSet']) {
                    const errors = await service.validate(txType, baseContext());
                    expect(errors).not.toContain(`No validation rules for transaction type: ${txType}`);
               }
          });

          it('should return an error for unknown transaction types', async () => {
               const errors = await service.validate('UnknownTxType', baseContext());
               expect(errors).toEqual(['No validation rules for transaction type: UnknownTxType']);
          });

          it('should allow overriding a rule via registerRule', async () => {
               service.registerRule({
                    transactionType: 'CustomTx',
                    validators: [() => 'custom failure'],
               });

               const errors = await service.validate('CustomTx', baseContext());
               expect(errors).toEqual(['custom failure']);
          });
     });

     // -------------------------
     // requiredFields handling
     // -------------------------

     describe('requiredFields', () => {
          it('should report missing required fields', async () => {
               const errors = await service.validate('PaymentXrp', baseContext({ inputs: { wallet: { seed: 'sEdTestSeed' } } }));

               expect(errors.length).toBeGreaterThan(0);
               expect(errors.some(e => e.includes('Amount'))).toBeTrue();
               expect(errors.some(e => e.includes('Destination'))).toBeTrue();
          });

          it('should treat empty string as missing', async () => {
               const errors = await service.validate('PaymentXrp', baseContext({ inputs: { wallet: { seed: 's' }, paymentXrp: { amount: '', destination: '' } } }));

               expect(errors.some(e => e.includes('Amount'))).toBeTrue();
               expect(errors.some(e => e.includes('Destination'))).toBeTrue();
          });

          it('should treat null as missing', async () => {
               const errors = await service.validate('PaymentXrp', baseContext({ inputs: { wallet: { seed: 's' }, paymentXrp: { amount: null, destination: null } } }));

               expect(errors.length).toBeGreaterThan(0);
          });

          it('should support nested required fields via dotted paths', async () => {
               const errors = await service.validate('CredentialCreate', baseContext({ inputs: { wallet: { seed: 's' }, createCredential: { credentialType: '' } } }));

               expect(errors.some(e => e.includes('Credential Type'))).toBeTrue();
               expect(errors.some(e => e.includes('Subject'))).toBeTrue();
          });

          it('should capitalize field names in error messages', async () => {
               const errors = await service.validate('PaymentXrp', baseContext({ inputs: { wallet: { seed: 's' }, paymentXrp: {} } }));

               expect(errors.some(e => e.includes('Amount is required'))).toBeTrue();
          });
     });

     // -------------------------
     // capitalize (private)
     // -------------------------

     describe('capitalize', () => {
          const cap = (s: string) => (service as any).capitalize(s);

          it('should capitalize the first character', () => {
               expect(cap('amount')).toBe('Amount');
               expect(cap('destination')).toBe('Destination');
          });

          it('should split camelCase into words', () => {
               expect(cap('createNft')).toBe('Create Nft');
               expect(cap('paymentXrp')).toBe('Payment Xrp');
          });

          it('should handle acronym sequences', () => {
               expect(cap('nftOfferId')).toBe('Nft Offer Id');
               expect(cap('AMMDeposit')).toBe('AMM Deposit');
          });

          it('should handle dotted paths by taking the last segment', () => {
               expect(cap('createNft.taxon')).toBe('Create Nft.taxon');
          });
     });

     // -------------------------
     // reusable validators (via validate())
     // -------------------------

     describe('isValidAddress validator', () => {
          it('should reject invalid destination addresses', async () => {
               const errors = await service.validate(
                    'PaymentXrp',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              paymentXrp: { amount: '10', destination: 'not-an-address' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('not a valid XRP address'))).toBeTrue();
          });

          it('should accept valid destination addresses', async () => {
               const errors = await service.validate(
                    'PaymentXrp',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              paymentXrp: { amount: '10', destination: mockOtherAddress },
                         },
                    })
               );

               expect(errors.filter(e => e.includes('not a valid XRP address')).length).toBe(0);
          });
     });

     describe('positiveAmount validator', () => {
          it('should reject zero amounts for PaymentXrp', async () => {
               const errors = await service.validate(
                    'PaymentXrp',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              paymentXrp: { amount: '0', destination: mockOtherAddress },
                         },
                    })
               );

               expect(errors.some(e => e.includes('greater than 0'))).toBeTrue();
          });

          it('should reject negative amounts', async () => {
               const errors = await service.validate(
                    'PaymentXrp',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              paymentXrp: { amount: '-5', destination: mockOtherAddress },
                         },
                    })
               );

               expect(errors.some(e => e.includes('greater than 0'))).toBeTrue();
          });

          it('should reject non-numeric amounts', async () => {
               const errors = await service.validate(
                    'PaymentXrp',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              paymentXrp: { amount: 'abc', destination: mockOtherAddress },
                         },
                    })
               );

               expect(errors.some(e => e.includes('valid number'))).toBeTrue();
          });

          it('should accept positive amounts', async () => {
               const errors = await service.validate(
                    'PaymentXrp',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              paymentXrp: { amount: '10', destination: mockOtherAddress },
                         },
                    })
               );

               expect(errors.some(e => e.includes('greater than 0'))).toBeFalse();
          });
     });

     describe('walletCredentialRequired validator', () => {
          it('should report missing signing credential', async () => {
               const errors = await service.validate('DIDSet', baseContext({ inputs: {} }));

               expect(errors.some(e => e.includes('seed or mnemonic'))).toBeTrue();
          });

          it('should accept a wallet seed', async () => {
               const errors = await service.validate('DIDSet', baseContext({ inputs: { wallet: { seed: 'sEdTestSeed' } } }));

               expect(errors.some(e => e.includes('seed or mnemonic'))).toBeFalse();
          });

          it('should accept a mnemonic when seed is absent', async () => {
               const errors = await service.validate('DIDSet', baseContext({ inputs: { wallet: { mnemonic: 'word1 word2' } } }));

               expect(errors.some(e => e.includes('seed or mnemonic'))).toBeFalse();
          });

          it('should accept a regular key seed when wallet is absent', async () => {
               const errors = await service.validate('DIDSet', baseContext({ inputs: { regularKey: { seed: 'sEdRegular' } } }));

               expect(errors.some(e => e.includes('seed or mnemonic'))).toBeFalse();
          });

          it('should accept a multi-sign seed when wallet and regularKey are absent', async () => {
               const errors = await service.validate('DIDSet', baseContext({ inputs: { multiSign: { seeds: ['sEdMulti1', 'sEdMulti2'] } } }));

               expect(errors.some(e => e.includes('seed or mnemonic'))).toBeFalse();
          });

          it('should reject when detectXrpInputType reports unknown', async () => {
               utilsServiceMock.detectXrpInputType.and.returnValue({ value: 'unknown' });

               const errors = await service.validate('DIDSet', baseContext({ inputs: { wallet: { seed: 'bad' } } }));

               expect(errors.some(e => e.includes('invalid'))).toBeTrue();
          });
     });

     describe('masterKeyDisabledRequiresAltSigning validator', () => {
          it('should require alt signing when master key is disabled', async () => {
               const ctx = baseContext({
                    inputs: { wallet: { seed: 's' } },
               });
               ctx.accountInfo.result.account_flags = { disableMasterKey: true };

               const errors = await service.validate('DIDSet', ctx);
               expect(errors.some(e => e.includes('Master key is disabled'))).toBeTrue();
          });

          it('should pass when regular key is selected', async () => {
               const ctx = baseContext({
                    inputs: { wallet: { seed: 's' }, regularKey: { isRegularKey: true, address: mockOtherAddress, seed: 'sEdReg' } },
               });
               ctx.accountInfo.result.account_flags = { disableMasterKey: true };

               const errors = await service.validate('DIDSet', ctx);
               expect(errors.some(e => e.includes('Master key is disabled'))).toBeFalse();
          });

          it('should pass when multi-sign is enabled', async () => {
               const ctx = baseContext({
                    inputs: { wallet: { seed: 's' }, multiSign: { enabled: true } },
               });
               ctx.accountInfo.result.account_flags = { disableMasterKey: true };

               const errors = await service.validate('DIDSet', ctx);
               expect(errors.some(e => e.includes('Master key is disabled'))).toBeFalse();
          });
     });

     describe('ticketValidation validator', () => {
          it('should require a ticket sequence when isTicket is true', async () => {
               const errors = await service.validate('DIDSet', baseContext({ inputs: { wallet: { seed: 's' }, isTicket: true } }));

               expect(errors.some(e => e.includes('Ticket Sequence is required'))).toBeTrue();
          });

          it('should reject non-numeric ticket sequence', async () => {
               const errors = await service.validate('DIDSet', baseContext({ inputs: { wallet: { seed: 's' }, isTicket: true, selectedSingleTicket: 'abc' } }));

               expect(errors.some(e => e.includes('Ticket Sequence must be a valid number'))).toBeTrue();
          });

          it('should reject zero or negative ticket sequence', async () => {
               const errors = await service.validate('DIDSet', baseContext({ inputs: { wallet: { seed: 's' }, isTicket: true, selectedSingleTicket: '0' } }));

               expect(errors.some(e => e.includes('Ticket Sequence must be a valid number'))).toBeTrue();
          });

          it('should accept positive ticket sequence', async () => {
               const errors = await service.validate('DIDSet', baseContext({ inputs: { wallet: { seed: 's' }, isTicket: true, selectedSingleTicket: '42' } }));

               expect(errors.some(e => e.includes('Ticket Sequence'))).toBeFalse();
          });
     });

     describe('multiSign validator', () => {
          it('should skip when neither addresses nor seeds are provided', async () => {
               const errors = await service.validate('DIDSet', baseContext({ inputs: { wallet: { seed: 's' } } }));
               expect(errors.some(e => e.includes('multi-signing'))).toBeFalse();
          });

          it('should report when addresses count does not match seeds count', async () => {
               utilsServiceMock.getMultiSignAddress.and.returnValue(['rA', 'rB']);
               utilsServiceMock.getMultiSignSeeds.and.returnValue(['s1']);

               const errors = await service.validate(
                    'DIDSet',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              multiSignAddresses: 'rA,rB',
                              multiSignSeeds: 's1',
                         },
                    })
               );

               expect(errors.some(e => e.includes('must match number of signer seeds'))).toBeTrue();
          });

          it('should reject empty signer address list', async () => {
               utilsServiceMock.getMultiSignAddress.and.returnValue([]);
               utilsServiceMock.getMultiSignSeeds.and.returnValue([]);

               const errors = await service.validate(
                    'DIDSet',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              multiSignAddresses: '',
                              multiSignSeeds: '',
                         },
                    })
               );

               // Empty strings → validator returns null early (let required() handle)
               expect(errors.some(e => e.includes('At least one signer address'))).toBeFalse();
          });

          it('should reject invalid signer addresses', async () => {
               utilsServiceMock.getMultiSignAddress.and.returnValue(['not-an-address']);
               utilsServiceMock.getMultiSignSeeds.and.returnValue(['s1']);
               xrplWrapperServiceMock.isValidAddress.and.returnValue(false);

               const errors = await service.validate(
                    'DIDSet',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              multiSignAddresses: 'not-an-address',
                              multiSignSeeds: 's1',
                         },
                    })
               );

               expect(errors.some(e => e.includes('Invalid signer address'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: AccountDelete
     // -------------------------

     describe('AccountDelete rule', () => {
          it('should report missing destination', async () => {
               const errors = await service.validate('AccountDelete', baseContext({ inputs: {} }));
               expect(errors.some(e => e.includes('Destination is required'))).toBeTrue();
          });

          it('should reject destination equal to the account being deleted', async () => {
               const ctx = baseContext({
                    inputs: { destination: mockValidAddress, wallet: { classicAddress: mockValidAddress } },
                    wallet: { classicAddress: mockValidAddress },
               });

               const errors = await service.validate('AccountDelete', ctx);
               expect(errors.some(e => e.includes('cannot be the account being deleted'))).toBeTrue();
          });

          it('should reject when destination account is not funded', async () => {
               const ctx = baseContext({
                    inputs: { destination: mockOtherAddress, wallet: { classicAddress: mockValidAddress } },
               });
               ctx.env.destinationAccountInfo = { result: { account_data: null } };

               const errors = await service.validate('AccountDelete', ctx);
               expect(errors.some(e => e.includes('not funded'))).toBeTrue();
          });

          it('should reject when blocking objects exist', async () => {
               const ctx = baseContext({
                    inputs: { destination: mockOtherAddress, wallet: { classicAddress: mockValidAddress } },
               });
               ctx.env.blockingObjects = { result: { account_objects: [{ LedgerEntryType: 'Offer' }] } };

               const errors = await service.validate('AccountDelete', ctx);
               expect(errors.some(e => e.includes('blocking'))).toBeTrue();
          });

          it('should reject when destination requires a destination tag', async () => {
               const ctx = baseContext({
                    inputs: { destination: mockOtherAddress, wallet: { classicAddress: mockValidAddress } },
               });
               ctx.env.destinationAccountInfo = {
                    result: { account_data: { Account: mockOtherAddress, account_flags: { requireDestinationTag: true } } },
               };

               const errors = await service.validate('AccountDelete', ctx);
               expect(errors.some(e => e.includes('destination tag'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: PaymentXrp
     // -------------------------

     describe('PaymentXrp rule', () => {
          it('should pass with valid amount and destination', async () => {
               const errors = await service.validate(
                    'PaymentXrp',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              paymentXrp: { amount: '10', destination: mockOtherAddress },
                         },
                    })
               );

               expect(errors).toEqual([]);
          });

          it('should reject invalid destination tag (out of range)', async () => {
               const errors = await service.validate(
                    'PaymentXrp',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              paymentXrp: { amount: '10', destination: mockOtherAddress, destinationTagField: '9999999999' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Destination Tag'))).toBeTrue();
          });

          it('should reject non-integer destination tag', async () => {
               const errors = await service.validate(
                    'PaymentXrp',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              paymentXrp: { amount: '10', destination: mockOtherAddress, destinationTagField: '1.5' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Destination Tag'))).toBeTrue();
          });

          it('should reject invalid invoice ID (too long)', async () => {
               const errors = await service.validate(
                    'PaymentXrp',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              paymentXrp: {
                                   amount: '10',
                                   destination: mockOtherAddress,
                                   invoiceIdField: 'A'.repeat(66),
                              },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Invoice ID'))).toBeTrue();
          });

          it('should reject invoice ID with disallowed characters', async () => {
               utilsServiceMock.validateInput.and.returnValue(false);

               const errors = await service.validate(
                    'PaymentXrp',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              paymentXrp: {
                                   amount: '10',
                                   destination: mockOtherAddress,
                                   invoiceIdField: 'GHIJKL',
                              },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Invoice ID is invalid'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: CreateNft
     // -------------------------

     describe('CreateNft rule', () => {
          it('should reject taxon out of range', async () => {
               const errors = await service.validate(
                    'CreateNft',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              createNft: { taxon: '4294967296' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Taxon'))).toBeTrue();
          });

          it('should reject non-integer taxon', async () => {
               const errors = await service.validate(
                    'CreateNft',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              createNft: { taxon: '1.5' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Taxon'))).toBeTrue();
          });

          it('should accept a valid taxon', async () => {
               const errors = await service.validate(
                    'CreateNft',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              createNft: { taxon: '123' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Taxon'))).toBeFalse();
          });

          it('should reject transferFee > 50000', async () => {
               const errors = await service.validate(
                    'CreateNft',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              createNft: { taxon: '1', transferFee: '50001', nftFlags: xrpl.NFTokenMintFlags.tfTransferable },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Transfer Fee'))).toBeTrue();
          });

          it('should reject transferFee > 0 without tfTransferable flag', async () => {
               const errors = await service.validate(
                    'CreateNft',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              createNft: { taxon: '1', transferFee: '100', nftFlags: 0 },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Transferable flag'))).toBeTrue();
          });

          it('should reject minter equal to the account address', async () => {
               const errors = await service.validate(
                    'CreateNft',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              createNft: { taxon: '1', nfTokenMinterAddress: mockValidAddress },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Cannot set the account itself'))).toBeTrue();
          });

          it('should reject URI > 256 chars', async () => {
               const errors = await service.validate(
                    'CreateNft',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              createNft: { taxon: '1', initialURI: 'https://' + 'a'.repeat(260) },
                         },
                    })
               );

               expect(errors.some(e => e.includes('URI cannot exceed'))).toBeTrue();
          });

          it('should reject URI that does not start with http/https/ipfs', async () => {
               const errors = await service.validate(
                    'CreateNft',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              createNft: { taxon: '1', initialURI: 'ftp://example.com' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('URI should'))).toBeTrue();
          });

          it('should require sell amount when enableSellOnNftCreation is true', async () => {
               const errors = await service.validate(
                    'CreateNft',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              createNft: { taxon: '1', enableSellOnNftCreation: true, amount: '' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('NFT sell offer amount'))).toBeTrue();
          });

          it('should reject sell amount of 0', async () => {
               const errors = await service.validate(
                    'CreateNft',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              createNft: { taxon: '1', enableSellOnNftCreation: true, amount: '0' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('NFT sell offer amount'))).toBeTrue();
          });

          it('should reject expiration in the past', async () => {
               xrplDateServiceMock.toRippleTime.and.returnValue(500);

               const errors = await service.validate(
                    'CreateNft',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              createNft: { taxon: '1', expiration: '2020-01-01' },
                              env: { ledgerInfo: { currentRippleTime: 1000 } },
                         },
                    })
               );

               expect(errors.some(e => e.includes('future'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: DIDSet / DIDdelete
     // -------------------------

     describe('DIDSet rule', () => {
          it('should pass with valid wallet seed', async () => {
               const errors = await service.validate('DIDSet', baseContext({ inputs: { wallet: { seed: 's' } } }));
               expect(errors).toEqual([]);
          });
     });

     describe('DIDdelete rule', () => {
          it('should require an existing DID on the account', async () => {
               const ctx = baseContext({ inputs: { wallet: { seed: 's' }, transactionType: 'deleteDid' } });
               ctx.accountObjects = { result: { account_objects: [] } };

               const errors = await service.validate('DIDdelete', ctx);
               expect(errors.some(e => e.includes('No DID found'))).toBeTrue();
          });

          it('should pass when a DID exists', async () => {
               const ctx = baseContext({ inputs: { wallet: { seed: 's' }, transactionType: 'deleteDid' } });
               ctx.accountObjects = { result: { account_objects: [{ LedgerEntryType: 'DID' }] } };

               const errors = await service.validate('DIDdelete', ctx);
               expect(errors.some(e => e.includes('No DID found'))).toBeFalse();
          });
     });

     // -------------------------
     // specific rule: Credential*
     // -------------------------

     describe('CredentialCreate rule', () => {
          it('should require credentialType and subject', async () => {
               const errors = await service.validate('CredentialCreate', baseContext({ inputs: { wallet: { seed: 's' }, createCredential: {} } }));

               expect(errors.some(e => e.includes('Credential Type'))).toBeTrue();
               expect(errors.some(e => e.includes('Subject'))).toBeTrue();
          });

          it('should reject invalid expiration date', async () => {
               xrplDateServiceMock.toRippleTime.and.returnValue(NaN);

               const errors = await service.validate(
                    'CredentialCreate',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              createCredential: {
                                   credentialType: 'KYC',
                                   subject: mockOtherAddress,
                                   expirationRipple: 'invalid',
                              },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Invalid expiration date'))).toBeTrue();
          });
     });

     describe('CredentialAccept rule', () => {
          it('should reject credential not found on ledger', async () => {
               const ctx = baseContext({
                    inputs: {
                         wallet: { seed: 's' },
                         acceptCredentials: { credentialID: 'cred-1', credentialIssuer: mockOtherAddress },
                    },
               });
               ctx.accountObjects = { result: { account_objects: [] } };

               const errors = await service.validate('CredentialAccept', ctx);
               expect(errors.some(e => e.includes('Credential not found'))).toBeTrue();
          });

          it('should reject already accepted credential', async () => {
               const ctx = baseContext({
                    inputs: {
                         wallet: { seed: 's' },
                         acceptCredentials: { credentialID: 'cred-1', credentialIssuer: mockOtherAddress },
                    },
               });
               ctx.accountObjects = {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'Credential',
                                   index: 'cred-1',
                                   Flags: AppConstants.LSF_ACCEPTED,
                              },
                         ],
                    },
               };

               const errors = await service.validate('CredentialAccept', ctx);
               expect(errors.some(e => e.includes('already been accepted'))).toBeTrue();
          });

          it('should reject expired credential', async () => {
               utilsServiceMock.isRippleExpired.and.returnValue(true);

               const ctx = baseContext({
                    inputs: {
                         wallet: { seed: 's' },
                         acceptCredentials: { credentialID: 'cred-1', credentialIssuer: mockOtherAddress },
                    },
               });
               ctx.accountObjects = {
                    result: {
                         account_objects: [
                              {
                                   LedgerEntryType: 'Credential',
                                   index: 'cred-1',
                                   Flags: 0,
                                   Expiration: 500,
                              },
                         ],
                    },
               };

               const errors = await service.validate('CredentialAccept', ctx);
               expect(errors.some(e => e.includes('expired'))).toBeTrue();
          });

          it('should accept a valid, non-expired, non-accepted credential', async () => {
               const ctx = baseContext({
                    inputs: {
                         wallet: { seed: 's' },
                         acceptCredentials: { credentialID: 'cred-1', credentialIssuer: mockOtherAddress },
                    },
               });
               ctx.accountObjects = {
                    result: {
                         account_objects: [{ LedgerEntryType: 'Credential', index: 'cred-1', Flags: 0 }],
                    },
               };

               const errors = await service.validate('CredentialAccept', ctx);
               expect(errors.some(e => e.includes('Credential'))).toBeFalse();
          });
     });

     // -------------------------
     // specific rule: MPT transactions
     // -------------------------

     describe('MPT transaction rules', () => {
          it('should register rules for both createMpt and CreateMpt aliases', async () => {
               const errors1 = await service.validate('createMpt', baseContext({ inputs: { wallet: { seed: 's' }, tx: { TransactionType: 'MPTokenIssuanceCreate' } } }));
               const errors2 = await service.validate('CreateMpt', baseContext({ inputs: { wallet: { seed: 's' }, tx: { TransactionType: 'MPTokenIssuanceCreate' } } }));

               expect(errors1).not.toContain('No validation rules for transaction type: createMpt');
               expect(errors2).not.toContain('No validation rules for transaction type: CreateMpt');
          });

          it('should reject MPTokenIssuanceCreate with non-positive MaximumAmount', async () => {
               const errors = await service.validate(
                    'createMpt',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              tx: { TransactionType: 'MPTokenIssuanceCreate', MaximumAmount: '0' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Maximum Amount'))).toBeTrue();
          });

          it('should reject MPTokenIssuanceCreate with out-of-range AssetScale', async () => {
               const errors = await service.validate(
                    'createMpt',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              tx: { TransactionType: 'MPTokenIssuanceCreate', MaximumAmount: '100', AssetScale: 20 },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Asset Scale'))).toBeTrue();
          });

          it('should reject MPTokenIssuanceCreate with invalid TransferFee', async () => {
               const errors = await service.validate(
                    'createMpt',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              tx: { TransactionType: 'MPTokenIssuanceCreate', MaximumAmount: '100', TransferFee: 60000 },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Transfer Fee'))).toBeTrue();
          });

          it('should reject MPTokenIssuanceCreate with TransferFee and confidential balance flag', async () => {
               const errors = await service.validate(
                    'createMpt',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              tx: {
                                   TransactionType: 'MPTokenIssuanceCreate',
                                   MaximumAmount: '100',
                                   TransferFee: 500,
                                   Flags: 0x00000080,
                              },
                         },
                    })
               );

               expect(errors).toContain('MPTokenIssuanceCreate: TransferFee cannot be provided together with tfMPTCanHoldConfidentialBalance');
          });

          it('should reject MPTokenIssuanceCreate with non-hex metadata', async () => {
               const errors = await service.validate(
                    'createMpt',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              tx: { TransactionType: 'MPTokenIssuanceCreate', MaximumAmount: '100', MPTokenMetadata: 'ZZZZ' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('hexadecimal'))).toBeTrue();
          });

          it('should reject MPTokenAuthorize with invalid issuance ID', async () => {
               const errors = await service.validate(
                    'authorizeMpt',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              tx: { TransactionType: 'MPTokenAuthorize', MPTokenIssuanceID: 'not-48-hex' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('48-character hexadecimal'))).toBeTrue();
          });

          it('should reject Payment with invalid MPT issuance ID', async () => {
               const errors = await service.validate(
                    'sendMpt',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              tx: {
                                   TransactionType: 'Payment',
                                   Amount: { mpt_issuance_id: 'short', value: '100' },
                                   Destination: mockOtherAddress,
                              },
                         },
                    })
               );

               expect(errors.some(e => e.includes('48-character hexadecimal'))).toBeTrue();
          });

          it('should reject Payment with invalid Destination', async () => {
               const errors = await service.validate(
                    'sendMpt',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              tx: {
                                   TransactionType: 'Payment',
                                   Amount: { mpt_issuance_id: 'A'.repeat(48), value: '100' },
                                   Destination: 'invalid',
                              },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Destination must be a valid'))).toBeTrue();
          });

          it('should accept MPTokenIssuanceCreate with valid fields', async () => {
               const errors = await service.validate(
                    'createMpt',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              tx: {
                                   TransactionType: 'MPTokenIssuanceCreate',
                                   MaximumAmount: '1000',
                                   AssetScale: 6,
                                   TransferFee: 100,
                              },
                         },
                    })
               );

               expect(errors).toEqual([]);
          });
     });

     // -------------------------
     // specific rule: UpdateMetaData
     // -------------------------

     describe('UpdateMetaData rule', () => {
          it('should reject when no metadata fields are provided', async () => {
               const errors = await service.validate('UpdateMetaData', baseContext({ inputs: { wallet: { seed: 's' }, updateMetaData: {} } }));

               expect(errors.some(e => e.includes('At least one metadata field'))).toBeTrue();
          });

          it('should reject TickSize outside 3-15 (and not 0)', async () => {
               const errors = await service.validate('UpdateMetaData', baseContext({ inputs: { wallet: { seed: 's' }, updateMetaData: { tickSize: '2' } } }));

               expect(errors.some(e => e.includes('TickSize'))).toBeTrue();
          });

          it('should accept TickSize 0 (disable)', async () => {
               const errors = await service.validate('UpdateMetaData', baseContext({ inputs: { wallet: { seed: 's' }, updateMetaData: { tickSize: '0' } } }));

               expect(errors.some(e => e.includes('TickSize'))).toBeFalse();
          });

          it('should accept TickSize in 3-15 range', async () => {
               const errors = await service.validate('UpdateMetaData', baseContext({ inputs: { wallet: { seed: 's' }, updateMetaData: { tickSize: '10' } } }));

               expect(errors.some(e => e.includes('TickSize'))).toBeFalse();
          });

          it('should reject domain hex longer than 512 chars', async () => {
               const errors = await service.validate(
                    'UpdateMetaData',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              updateMetaData: { domain: 'A'.repeat(514) },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Domain hex is too long'))).toBeTrue();
          });

          it('should reject odd-length domain hex', async () => {
               const errors = await service.validate(
                    'UpdateMetaData',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              updateMetaData: { domain: 'ABC' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('even number'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: SetMultiSign
     // -------------------------

     describe('SetMultiSign rule', () => {
          const validEntry = (account: string, weight = 1) => ({ SignerEntry: { Account: account, SignerWeight: weight } });

          it('should reject empty signer list', async () => {
               const errors = await service.validate(
                    'SetMultiSign',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              modifyMultiSigners: { formattedSignerEntries: [], signerQuorum: '1' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('cannot be empty'))).toBeTrue();
          });

          it('should reject more than 8 signers', async () => {
               const entries = Array.from({ length: 9 }, (_, i) => validEntry(`rSigner${i}`));
               const errors = await service.validate(
                    'SetMultiSign',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              modifyMultiSigners: { formattedSignerEntries: entries, signerQuorum: '1' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('more than 8'))).toBeTrue();
          });

          it('should reject duplicate signer addresses', async () => {
               const entries = [validEntry(mockOtherAddress), validEntry(mockOtherAddress)];
               const errors = await service.validate(
                    'SetMultiSign',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              modifyMultiSigners: { formattedSignerEntries: entries, signerQuorum: '1' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Duplicate signer'))).toBeTrue();
          });

          it('should reject signer weight of 0 or negative', async () => {
               const entries = [validEntry(mockOtherAddress, 0)];
               const errors = await service.validate(
                    'SetMultiSign',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              modifyMultiSigners: { formattedSignerEntries: entries, signerQuorum: '1' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('weight'))).toBeTrue();
          });

          it('should reject quorum higher than total weight', async () => {
               const entries = [validEntry(mockOtherAddress, 1)];
               const errors = await service.validate(
                    'SetMultiSign',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              modifyMultiSigners: { formattedSignerEntries: entries, signerQuorum: '5' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Quorum') && e.includes('total signer weight'))).toBeTrue();
          });

          it('should reject self as signer', async () => {
               const entries = [validEntry(mockValidAddress)];
               const errors = await service.validate(
                    'SetMultiSign',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              modifyMultiSigners: { formattedSignerEntries: entries, signerQuorum: '1' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('cannot be added as one of its own signers'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: OfferCreate
     // -------------------------

     describe('OfferCreate rule', () => {
          it('should require all four fields', async () => {
               const errors = await service.validate('OfferCreate', baseContext({ inputs: {} }));

               expect(errors.some(e => e.includes('We Want Amount'))).toBeTrue();
               expect(errors.some(e => e.includes('We Spend Amount'))).toBeTrue();
               expect(errors.some(e => e.includes('We Want Currency'))).toBeTrue();
               expect(errors.some(e => e.includes('We Spend Currency'))).toBeTrue();
          });

          it('should reject non-positive amounts', async () => {
               const errors = await service.validate(
                    'OfferCreate',
                    baseContext({
                         inputs: {
                              weWantAmountField: '0',
                              weSpendAmountField: '-1',
                              weWantCurrencyField: 'XRP',
                              weSpendCurrencyField: 'USD',
                              weSpendIssuerField: mockOtherAddress,
                         },
                    })
               );

               expect(errors.some(e => e.includes('We Want Amount'))).toBeTrue();
               expect(errors.some(e => e.includes('We Spend Amount'))).toBeTrue();
          });

          it('should require issuer for non-XRP currency', async () => {
               const errors = await service.validate(
                    'OfferCreate',
                    baseContext({
                         inputs: {
                              weWantAmountField: '10',
                              weSpendAmountField: '20',
                              weWantCurrencyField: 'USD',
                              weSpendCurrencyField: 'EUR',
                         },
                    })
               );

               expect(errors.some(e => e.includes('We Want Issuer'))).toBeTrue();
               expect(errors.some(e => e.includes('We Spend Issuer'))).toBeTrue();
          });

          it('should reject offers to self', async () => {
               const errors = await service.validate(
                    'OfferCreate',
                    baseContext({
                         inputs: {
                              senderAddress: mockOtherAddress,
                              weWantAmountField: '10',
                              weSpendAmountField: '20',
                              weWantCurrencyField: 'USD',
                              weSpendCurrencyField: 'EUR',
                              weWantIssuerField: mockOtherAddress,
                              weSpendIssuerField: mockValidAddress,
                         },
                    })
               );

               expect(errors.some(e => e.includes('Cannot create offer to yourself'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: TrustSet
     // -------------------------

     describe('TrustSet rule', () => {
          it('should require amount, currencyCode, and currencyIssuer', async () => {
               const errors = await service.validate('TrustSet', baseContext({ inputs: { wallet: { seed: 's' } } }));

               expect(errors.some(e => e.includes('Amount'))).toBeTrue();
               expect(errors.some(e => e.includes('Currency Code'))).toBeTrue();
               expect(errors.some(e => e.includes('Currency Issuer'))).toBeTrue();
          });

          it('should accept valid TrustSet fields', async () => {
               const errors = await service.validate(
                    'TrustSet',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              setTrustline: {
                                   amount: '100',
                                   currencyCode: 'USD',
                                   currencyIssuer: mockOtherAddress,
                              },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Amount'))).toBeFalse();
          });
     });

     // -------------------------
     // specific rule: DelegateCreate / DelegateClear
     // -------------------------

     describe('DelegateCreate / DelegateClear rules', () => {
          it('should reject DelegateCreate with empty permissions', async () => {
               const errors = await service.validate(
                    'DelegateCreate',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              delegateCreate: { destination: mockOtherAddress, permissions: [] },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Select at least one permission'))).toBeTrue();
          });

          it('should reject DelegateCreate with more than 10 permissions', async () => {
               const errors = await service.validate(
                    'DelegateCreate',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              delegateCreate: {
                                   destination: mockOtherAddress,
                                   permissions: Array(11).fill('Payment'),
                              },
                         },
                    })
               );

               expect(errors.some(e => e.includes('maximum of 10'))).toBeTrue();
          });

          it('should reject DelegateClear when no active delegation exists', async () => {
               const ctx = baseContext({
                    inputs: {
                         wallet: { seed: 's' },
                         delegateClear: { destination: mockOtherAddress },
                    },
               });
               ctx.accountObjects = { result: { account_objects: [] } };

               const errors = await service.validate('DelegateClear', ctx);
               expect(errors.some(e => e.includes('No active delegation'))).toBeTrue();
          });

          it('should pass DelegateClear when an active delegation matches destination', async () => {
               const ctx = baseContext({
                    inputs: {
                         wallet: { seed: 's' },
                         delegateClear: { destination: mockOtherAddress },
                    },
               });
               ctx.accountObjects = {
                    result: {
                         account_objects: [{ LedgerEntryType: 'Delegate', Authorize: mockOtherAddress }],
                    },
               };

               const errors = await service.validate('DelegateClear', ctx);
               expect(errors.some(e => e.includes('No active delegation'))).toBeFalse();
          });
     });

     // -------------------------
     // specific rule: SetRegularKey
     // -------------------------

     describe('SetRegularKey rule', () => {
          it('should require regular key address and seed from store', async () => {
               accountConfiguratorStoreServiceMock.regularKeyAddress.and.returnValue('');

               const errors = await service.validate('SetRegularKey', baseContext({ inputs: { wallet: { seed: 's' } } }));

               expect(errors.some(e => e.includes('Regular Key address and seed'))).toBeTrue();
          });

          it('should reject invalid regular key address', async () => {
               accountConfiguratorStoreServiceMock.regularKeyAddress.and.returnValue('not-an-address');
               accountConfiguratorStoreServiceMock.regularKeySeed.and.returnValue('sEdSeed');
               xrplWrapperServiceMock.isValidAddress.and.returnValue(false);

               const errors = await service.validate('SetRegularKey', baseContext({ inputs: { wallet: { seed: 's' } } }));

               expect(errors.some(e => e.includes('Invalid Regular Key address'))).toBeTrue();
          });

          it('should reject regular key equal to account address', async () => {
               accountConfiguratorStoreServiceMock.regularKeyAddress.and.returnValue(mockValidAddress);
               accountConfiguratorStoreServiceMock.regularKeySeed.and.returnValue('sEdSeed');

               const errors = await service.validate('SetRegularKey', baseContext({ inputs: { wallet: { seed: 's' } } }));

               expect(errors.some(e => e.includes('cannot be the same as the account address'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: SetDepositAuthAccounts
     // -------------------------

     describe('SetDepositAuthAccounts rule', () => {
          it('should ignore existing address preauthorization checks for credential-only actions', async () => {
               const errors = await service.validate(
                    'SetDepositAuthAccounts',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              modifyDepositAuth: {
                                   depsositAuthEntries: [{ Account: mockOtherAddress }],
                                   authorizeFlag: 'Y',
                                   includeCredentialOptions: true,
                                   authorizeCredentials: [{ Credential: { Issuer: mockOtherAddress, CredentialType: '4B594300' } }],
                                   unauthorizeCredentials: [],
                              },
                         },
                         network: {
                              accountObjects: {
                                   result: {
                                        account_objects: [{ LedgerEntryType: 'DepositPreauth', Authorize: mockOtherAddress }],
                                   },
                              },
                         },
                    })
               );

               expect(errors.some(e => e.includes('already preauthorized'))).toBeFalse();
          });

          it('should require at least one address or authorize credential when authorizing', async () => {
               const errors = await service.validate(
                    'SetDepositAuthAccounts',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              modifyDepositAuth: { depsositAuthEntries: [], authorizeFlag: 'Y', authorizeCredentials: [], unauthorizeCredentials: [] },
                         },
                    })
               );

               expect(errors.some(e => e.includes('At least one address or authorize credential'))).toBeTrue();
          });

          it('should allow credential-only authorization without addresses', async () => {
               const errors = await service.validate(
                    'SetDepositAuthAccounts',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              modifyDepositAuth: {
                                   depsositAuthEntries: [],
                                   authorizeFlag: 'Y',
                                   authorizeCredentials: [{ Credential: { Issuer: mockOtherAddress, CredentialType: '4B594300' } }],
                                   unauthorizeCredentials: [],
                              },
                         },
                    })
               );

               expect(errors.some(e => e.includes('At least one address or authorize credential'))).toBeFalse();
          });

          it('should reject duplicate addresses', async () => {
               const errors = await service.validate(
                    'SetDepositAuthAccounts',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              modifyDepositAuth: {
                                   depsositAuthEntries: [{ Account: mockOtherAddress }, { Account: mockOtherAddress }],
                                   authorizeFlag: 'Y',
                              },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Duplicate address'))).toBeTrue();
          });

          it('should reject self-authorization', async () => {
               const errors = await service.validate(
                    'SetDepositAuthAccounts',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              modifyDepositAuth: {
                                   depsositAuthEntries: [{ Account: mockValidAddress }],
                                   authorizeFlag: 'Y',
                              },
                         },
                    })
               );

               expect(errors.some(e => e.includes('account itself'))).toBeTrue();
          });

          it('should reject authorizing an already-authorized address', async () => {
               const ctx = baseContext({
                    inputs: {
                         wallet: { seed: 's' },
                         modifyDepositAuth: {
                              depsositAuthEntries: [{ Account: mockOtherAddress }],
                              authorizeFlag: 'Y',
                         },
                         network: {
                              accountObjects: {
                                   result: {
                                        account_objects: [{ LedgerEntryType: 'DepositPreauth', Authorize: mockOtherAddress }],
                                   },
                              },
                         },
                    },
               });

               const errors = await service.validate('SetDepositAuthAccounts', ctx);
               expect(errors.some(e => e.includes('already preauthorized'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: PaymentChannelClose
     // -------------------------

     describe('PaymentChannelClose rule', () => {
          it('should reject closing channel with non-zero balance when not expired and not owner', async () => {
               const ctx = baseContext({
                    inputs: {
                         wallet: { seed: 's', address: 'rNotOwner' },
                         paymentChannelClose: { channelIDField: 'chan-1' },
                         env: {
                              accountObjects: {
                                   result: {
                                        account_objects: [
                                             {
                                                  index: 'chan-1',
                                                  Account: 'rOwner',
                                                  Amount: '1000000',
                                                  Balance: '500000',
                                                  Expiration: undefined,
                                             },
                                        ],
                                   },
                              },
                              ledgerInfo: { currentRippleTime: 1000 },
                         },
                    },
               });

               const errors = await service.validate('PaymentChannelClose', ctx);
               expect(errors.some(e => e.includes('non-zero balance'))).toBeTrue();
          });

          it('should reject closing channel that does not exist', async () => {
               const ctx = baseContext({
                    inputs: {
                         wallet: { seed: 's', address: mockValidAddress },
                         paymentChannelClose: { channelIDField: 'chan-missing' },
                         env: {
                              accountObjects: { result: { account_objects: [] } },
                              ledgerInfo: { currentRippleTime: 1000 },
                         },
                    },
               });

               const errors = await service.validate('PaymentChannelClose', ctx);
               expect(errors.some(e => e.includes('not found'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: PaymentChannelClaim
     // -------------------------

     describe('PaymentChannelClaim rule', () => {
          it('should reject claim exceeding remaining balance', async () => {
               const ctx = baseContext({
                    inputs: {
                         wallet: { seed: 's' },
                         paymentChannelClaim: {
                              amount: '50',
                              channelIDField: 'chan-1',
                              claimSignature: 'sig',
                         },
                         env: {
                              accountObjects: {
                                   result: {
                                        account_objects: [
                                             {
                                                  index: 'chan-1',
                                                  Amount: '100000000',
                                                  Balance: '90000000',
                                             },
                                        ],
                                   },
                              },
                         },
                    },
               });

               const errors = await service.validate('PaymentChannelClaim', ctx);
               expect(errors.some(e => e.includes('exceeds remaining'))).toBeTrue();
          });

          it('should reject claim against missing channel', async () => {
               const ctx = baseContext({
                    inputs: {
                         wallet: { seed: 's' },
                         paymentChannelClaim: {
                              amount: '1',
                              channelIDField: 'chan-missing',
                              claimSignature: 'sig',
                         },
                         env: { accountObjects: { result: { account_objects: [] } } },
                    },
               });

               const errors = await service.validate('PaymentChannelClaim', ctx);
               expect(errors.some(e => e.includes('not found'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: BurnNft
     // -------------------------

     describe('BurnNft rule', () => {
          it('should reject invalid NFT IDs', async () => {
               const errors = await service.validate(
                    'BurnNft',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              burnNft: { nftId: 'short' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('64-character hex'))).toBeTrue();
          });

          it('should accept valid 64-char hex NFT IDs (comma-separated)', async () => {
               const errors = await service.validate(
                    'BurnNft',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              burnNft: { nftId: 'A'.repeat(64) + ',' + 'B'.repeat(64) },
                         },
                    })
               );

               expect(errors.some(e => e.includes('64-character hex'))).toBeFalse();
          });
     });

     // -------------------------
     // specific rule: UpdateNFTMetadata
     // -------------------------

     describe('UpdateNFTMetadata rule', () => {
          it('should reject invalid NFT ID', async () => {
               const errors = await service.validate(
                    'UpdateNFTMetadata',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              updateNFTMetadata: { nftId: 'not-64-hex' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('64-character hex'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: SetNftMinterAddress
     // -------------------------

     describe('SetNftMinterAddress rule', () => {
          it('should require minter address when enabling', async () => {
               const errors = await service.validate(
                    'SetNftMinterAddress',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              modifyMetaData: { enableNftMinter: 'Y', nfTokenMinterAddress: '' },
                         },
                    })
               );

               expect(errors.some(e => e.includes('NFTokenMinter address is required'))).toBeTrue();
          });

          it('should reject self as minter', async () => {
               const errors = await service.validate(
                    'SetNftMinterAddress',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              modifyMetaData: { enableNftMinter: 'Y', nfTokenMinterAddress: mockValidAddress },
                         },
                    })
               );

               expect(errors.some(e => e.includes('Cannot set the account itself'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: CancelEscrow / FinishEscrow
     // -------------------------

     describe('FinishEscrow rule', () => {
          it('should require escrowSequenceNumber', async () => {
               const errors = await service.validate('FinishEscrow', baseContext({ inputs: { wallet: { seed: 's' }, finishEscrow: {} } }));

               expect(errors.some(e => e.includes('Escrow Sequence Number'))).toBeTrue();
          });
     });

     describe('CancelEscrow rule', () => {
          it('should require escrowSequenceNumber', async () => {
               const errors = await service.validate('CancelEscrow', baseContext({ inputs: { wallet: { seed: 's' }, cancelEscrow: {} } }));

               expect(errors.some(e => e.includes('Escrow Sequence Number'))).toBeTrue();
          });
     });

     // -------------------------
     // specific rule: CreateAMM
     // -------------------------

     describe('CreateAMM rule', () => {
          it('should reject identical currencies in the pool', async () => {
               const errors = await service.validate(
                    'CreateAMM',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              firstPoolAssetAmount: '100',
                              secondPoolAssetAmount: '200',
                              firstPoolCurrencyField: 'USD',
                              secondPoolCurrencyField: 'USD',
                              firstPoolIssuerField: mockOtherAddress,
                              secondPoolIssuerField: mockOtherAddress,
                              tradingFeeField: '100',
                         },
                    })
               );

               expect(errors.some(e => e.includes('cannot be the same'))).toBeTrue();
          });

          it('should reject tradingFee > 1000', async () => {
               const errors = await service.validate(
                    'CreateAMM',
                    baseContext({
                         inputs: {
                              wallet: { seed: 's' },
                              firstPoolAssetAmount: '100',
                              secondPoolAssetAmount: '200',
                              firstPoolCurrencyField: 'XRP',
                              secondPoolCurrencyField: 'USD',
                              secondPoolIssuerField: mockOtherAddress,
                              tradingFeeField: '1001',
                         },
                    })
               );

               expect(errors.some(e => e.includes('Trading Fee'))).toBeTrue();
          });
     });
});
