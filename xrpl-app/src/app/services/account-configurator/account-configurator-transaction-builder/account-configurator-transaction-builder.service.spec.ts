import { TestBed } from '@angular/core/testing';
import { AccountConfiguratorTransactionBuilderService } from './account-configurator-transaction-builder.service';
import * as xrpl from 'xrpl';
import { percentToTransferRate } from 'xrpl';
import { AppConstants } from '../../../core/app.constants';
import { UtilsService } from '../../utils/util-service/utils.service';

describe('AccountConfiguratorTransactionBuilderService', () => {
     let service: AccountConfiguratorTransactionBuilderService;

     let wallet: xrpl.Wallet;
     let env: any;

     beforeEach(() => {
          TestBed.configureTestingModule({
               providers: [
                    AccountConfiguratorTransactionBuilderService,
                    {
                         provide: UtilsService,
                         useValue: {},
                    },
               ],
          });

          service = TestBed.inject(AccountConfiguratorTransactionBuilderService);

          wallet = {
               classicAddress: 'rTEST',
          } as xrpl.Wallet;

          env = {
               fee: '10',
               ledgerInfo: {
                    lastIndex: 100,
               },
          };
     });

     // --------------------------------------------------
     // Shared transaction properties
     // --------------------------------------------------

     function expectCommonTransactionFields(tx: any, transactionType: string): void {
          expect(tx.TransactionType).toBe(transactionType);
          expect(tx.Fee).toBe('10');
          expect(tx.LastLedgerSequence).toBe(100 + AppConstants.LAST_LEDGER_ADD_TIME);
     }

     // --------------------------------------------------
     // AccountSet
     // --------------------------------------------------

     describe('buildModifyAccountSetTransaction', () => {
          it('should build a basic AccountSet transaction', () => {
               const tx = service.buildModifyAccountSetTransaction(wallet, env, {});

               expectCommonTransactionFields(tx, 'AccountSet');
               expect(tx.Account).toBe('rTEST');
               expect(tx.NFTokenMinter).toBeUndefined();
               expect(tx.SetFlag).toBeUndefined();
               expect(tx.ClearFlag).toBeUndefined();
          });

          it('should set the NFT minter address and authorization flag when enabled', () => {
               const config = {
                    enableNftMinter: 'Y',
                    account: {
                         nfTokenMinterAddress: 'rNFT',
                    },
               };

               const tx = service.buildModifyAccountSetTransaction(wallet, env, config);

               expect(tx.NFTokenMinter).toBe('rNFT');
               expect(tx.SetFlag).toBe(xrpl.AccountSetAsfFlags.asfAuthorizedNFTokenMinter);
               expect(tx.ClearFlag).toBeUndefined();
          });

          it('should clear the NFT minter authorization flag when disabled', () => {
               const config = {
                    enableNftMinter: 'N',
                    account: {},
               };

               const tx = service.buildModifyAccountSetTransaction(wallet, env, config);

               expect(tx.ClearFlag).toBe(xrpl.AccountSetAsfFlags.asfAuthorizedNFTokenMinter);
               expect(tx.NFTokenMinter).toBeUndefined();
          });

          it('should not modify NFT minter fields when enableNftMinter is undefined', () => {
               const tx = service.buildModifyAccountSetTransaction(wallet, env, {
                    account: {},
               });

               expect(tx.NFTokenMinter).toBeUndefined();
               expect(tx.SetFlag).toBeUndefined();
               expect(tx.ClearFlag).toBeUndefined();
          });

          it('should not modify NFT minter fields when enableNftMinter is empty', () => {
               const tx = service.buildModifyAccountSetTransaction(wallet, env, {
                    enableNftMinter: '',
                    account: {},
               });

               expect(tx.NFTokenMinter).toBeUndefined();
               expect(tx.SetFlag).toBeUndefined();
               expect(tx.ClearFlag).toBeUndefined();
          });

          it('should set a numeric flag when operation is SetFlag', () => {
               const tx = service.buildModifyAccountSetTransaction(wallet, env, {
                    operation: 'SetFlag',
                    flagValue: '5',
               });

               expect(tx.SetFlag).toBe(5);
               expect(tx.ClearFlag).toBeUndefined();
          });

          it('should clear a numeric flag when operation is not SetFlag', () => {
               const tx = service.buildModifyAccountSetTransaction(wallet, env, {
                    operation: 'ClearFlag',
                    flagValue: '7',
               });

               expect(tx.ClearFlag).toBe(7);
               expect(tx.SetFlag).toBeUndefined();
          });

          it('should overwrite the NFT minter SetFlag when a SetFlag operation is also supplied', () => {
               const tx = service.buildModifyAccountSetTransaction(wallet, env, {
                    enableNftMinter: 'Y',
                    account: {
                         nfTokenMinterAddress: 'rNFT',
                    },
                    operation: 'SetFlag',
                    flagValue: '5',
               });

               expect(tx.NFTokenMinter).toBe('rNFT');
               expect(tx.SetFlag).toBe(5);
          });

          it('should overwrite the NFT minter flag with ClearFlag when a ClearFlag operation is supplied', () => {
               const tx = service.buildModifyAccountSetTransaction(wallet, env, {
                    enableNftMinter: 'Y',
                    account: {
                         nfTokenMinterAddress: 'rNFT',
                    },
                    operation: 'ClearFlag',
                    flagValue: '7',
               });

               expect(tx.NFTokenMinter).toBe('rNFT');
               expect(tx.ClearFlag).toBe(7);
               expect(tx.SetFlag).toBeUndefined();
          });

          it('should not add operation flags when operation is undefined', () => {
               const tx = service.buildModifyAccountSetTransaction(wallet, env, {
                    flagValue: '5',
               });

               expect(tx.SetFlag).toBeUndefined();
               expect(tx.ClearFlag).toBeUndefined();
          });
     });

     // --------------------------------------------------
     // AccountSet metadata
     // --------------------------------------------------

     describe('buildModifyMetaDataTransaction', () => {
          it('should build a basic AccountSet transaction using the wallet address', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {},
               });

               expectCommonTransactionFields(tx, 'AccountSet');
               expect(tx.Account).toBe('rTEST');
               expect(tx.Delegate).toBeUndefined();
               expect(tx.TickSize).toBeUndefined();
               expect(tx.TransferRate).toBeUndefined();
          });

          it('should use the delegator address as the transaction Account', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {
                         delegatorAddress: 'rDELEGATOR',
                    },
               });

               expect(tx.Account).toBe('rDELEGATOR');
               expect(tx.Delegate).toBe('rTEST');
          });

          it('should trim whitespace from the delegator address', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {
                         delegatorAddress: '  rDELEGATOR  ',
                    },
               });

               expect(tx.Account).toBe('rDELEGATOR');
               expect(tx.Delegate).toBe('rTEST');
          });

          it('should use the wallet address when the delegator address is empty', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {
                         delegatorAddress: '',
                    },
               });

               expect(tx.Account).toBe('rTEST');
               expect(tx.Delegate).toBeUndefined();
          });

          it('should use the wallet address when the delegator address contains only whitespace', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {
                         delegatorAddress: '   ',
                    },
               });

               expect(tx.Account).toBe('rTEST');
               expect(tx.Delegate).toBeUndefined();
          });

          it('should set TickSize using percentToTransferRate when tickSize is provided', () => {
               const tickSize = 5;

               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {
                         tickSize,
                    },
               });

               expect(tx.TickSize).toBe(percentToTransferRate(`${tickSize}%`));
          });

          it('should not set TickSize when tickSize is undefined', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {},
               });

               expect(tx.TickSize).toBeUndefined();
          });

          it('should not set TickSize when tickSize is zero', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {
                         tickSize: 0,
                    },
               });

               expect(tx.TickSize).toBeUndefined();
          });

          it('should set TransferRate to zero when transferRate is zero', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {
                         transferRate: 0,
                    },
               });

               expect(tx.TransferRate).toBe(0);
          });

          it('should set TransferRate to zero when transferRate is the string zero', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {
                         transferRate: '0',
                    },
               });

               expect(tx.TransferRate).toBe(0);
          });

          it('should not set TransferRate when transferRate is undefined', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {},
               });

               expect(tx.TransferRate).toBeUndefined();
          });

          it('should not set TransferRate when transferRate is null', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {
                         transferRate: null,
                    },
               });

               expect(tx.TransferRate).toBeUndefined();
          });

          it('should not set TransferRate when transferRate is an empty string', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {
                         transferRate: '',
                    },
               });

               expect(tx.TransferRate).toBeUndefined();
          });

          it('should not set TransferRate when transferRate contains only whitespace', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {
                         transferRate: '   ',
                    },
               });

               expect(tx.TransferRate).toBeUndefined();
          });

          it('should use tickSize as the TransferRate value when transferRate is nonzero', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {
                         tickSize: 5,
                         transferRate: 1.1,
                    },
               });

               // This reflects the current implementation.
               expect(tx.TransferRate).toBe(5);
          });

          it('should preserve common transaction fields when a delegator is used', () => {
               const tx = service.buildModifyMetaDataTransaction(wallet, env, {
                    account: {
                         delegatorAddress: 'rDELEGATOR',
                    },
               });

               expectCommonTransactionFields(tx, 'AccountSet');
          });
     });

     // --------------------------------------------------
     // SignerListSet (multi-sign)
     // --------------------------------------------------

     describe('buildModifyMultiSignTransaction', () => {
          it('should build a default SignerListSet transaction', () => {
               const tx = service.buildModifyMultiSignTransaction(wallet, env, {
                    account: {},
               });

               expectCommonTransactionFields(tx, 'SignerListSet');
               expect(tx.Account).toBe('rTEST');
               expect(tx.SignerQuorum).toBe(0);
               expect(tx.SignerEntries).toBeUndefined();
          });

          it('should set signer entries and quorum when multi-sign is enabled', () => {
               const signerEntries: xrpl.SignerEntry[] = [
                    { SignerEntry: { Account: 'rSIGNER1', SignerWeight: 1 } },
                    { SignerEntry: { Account: 'rSIGNER2', SignerWeight: 1 } },
               ];

               const tx = service.buildModifyMultiSignTransaction(wallet, env, {
                    account: {
                         enableMultiSignFlag: 'Y',
                         formattedSignerEntries: signerEntries,
                         signerQuorum: '2',
                    },
               });

               expect(tx.SignerEntries).toBe(signerEntries);
               expect(tx.SignerQuorum).toBe(2);
          });

          it('should not set signer entries when multi-sign is disabled', () => {
               const tx = service.buildModifyMultiSignTransaction(wallet, env, {
                    account: {
                         enableMultiSignFlag: 'N',
                         formattedSignerEntries: [{ Account: 'rSIGNER' }],
                         signerQuorum: '1',
                    },
               });

               expect(tx.SignerEntries).toBeUndefined();
               expect(tx.SignerQuorum).toBe(0);
          });

          it('should not set signer entries when enableMultiSignFlag is undefined', () => {
               const tx = service.buildModifyMultiSignTransaction(wallet, env, {
                    account: {
                         formattedSignerEntries: [{ Account: 'rSIGNER' }],
                         signerQuorum: '1',
                    },
               });

               expect(tx.SignerEntries).toBeUndefined();
               expect(tx.SignerQuorum).toBe(0);
          });

          it('should convert signer quorum to a number', () => {
               const tx = service.buildModifyMultiSignTransaction(wallet, env, {
                    account: {
                         enableMultiSignFlag: 'Y',
                         formattedSignerEntries: [],
                         signerQuorum: '3',
                    },
               });

               expect(tx.SignerQuorum).toBe(3);
               expect(typeof tx.SignerQuorum).toBe('number');
          });
     });

     // --------------------------------------------------
     // SetRegularKey
     // --------------------------------------------------

     describe('buildModifySetRegularKeyTransaction', () => {
          it('should build a SetRegularKey transaction with a regular key when enabled', () => {
               spyOn(console, 'error');

               const tx = service.buildModifySetRegularKeyTransaction(wallet, env, {
                    enableRegularKeyFlag: 'Y',
                    account: {
                         regularKeyAddress: 'rREG',
                    },
               });

               expectCommonTransactionFields(tx, 'SetRegularKey');
               expect(tx.Account).toBe('rTEST');
               expect(tx.RegularKey).toBe('rREG');
               expect(console.error).toHaveBeenCalledWith('config.enableRegularKeyFlag: ', 'Y');
          });

          it('should not set RegularKey when disabled', () => {
               spyOn(console, 'error');

               const tx = service.buildModifySetRegularKeyTransaction(wallet, env, {
                    enableRegularKeyFlag: 'N',
                    account: {},
               });

               expect(tx.RegularKey).toBeUndefined();
               expect(console.error).toHaveBeenCalledWith('config.enableRegularKeyFlag: ', 'N');
          });

          it('should not set RegularKey when enableRegularKeyFlag is undefined', () => {
               spyOn(console, 'error');

               const tx = service.buildModifySetRegularKeyTransaction(wallet, env, {
                    account: {},
               });

               expect(tx.RegularKey).toBeUndefined();
               expect(console.error).toHaveBeenCalledWith('config.enableRegularKeyFlag: ', undefined);
          });

          it('should include the wallet address and common transaction fields', () => {
               spyOn(console, 'error');

               const tx = service.buildModifySetRegularKeyTransaction(wallet, env, {
                    enableRegularKeyFlag: 'Y',
                    account: {
                         regularKeyAddress: 'rREG',
                    },
               });

               expect(tx.Account).toBe('rTEST');
               expectCommonTransactionFields(tx, 'SetRegularKey');
          });
     });

     // --------------------------------------------------
     // DepositPreauth
     // --------------------------------------------------

     describe('buildModifyDepositAuthTransaction', () => {
          it('should build a DepositPreauth authorize transaction', () => {
               const tx = service.buildModifyDepositAuthTransaction(wallet, env, {
                    authorizeFlag: 'Y',
                    destinationAddress: 'rDEST',
               });

               expectCommonTransactionFields(tx, 'DepositPreauth');
               expect(tx.Account).toBe('rTEST');
               expect(tx.Authorize).toBe('rDEST');
               expect(tx.Unauthorize).toBeUndefined();
          });

          it('should build a DepositPreauth unauthorize transaction', () => {
               const tx = service.buildModifyDepositAuthTransaction(wallet, env, {
                    authorizeFlag: 'N',
                    destinationAddress: 'rDEST',
               });

               expectCommonTransactionFields(tx, 'DepositPreauth');
               expect(tx.Account).toBe('rTEST');
               expect(tx.Unauthorize).toBe('rDEST');
               expect(tx.Authorize).toBeUndefined();
          });

          it('should use Unauthorize when authorizeFlag is undefined', () => {
               const tx = service.buildModifyDepositAuthTransaction(wallet, env, {
                    destinationAddress: 'rDEST',
               });

               expect(tx.Unauthorize).toBe('rDEST');
               expect(tx.Authorize).toBeUndefined();
          });

          it('should use Unauthorize when authorizeFlag is not Y', () => {
               const tx = service.buildModifyDepositAuthTransaction(wallet, env, {
                    authorizeFlag: 'N',
                    destinationAddress: 'rDEST',
               });

               expect(tx.Unauthorize).toBe('rDEST');
          });

          it('should preserve the supplied destination address', () => {
               const tx = service.buildModifyDepositAuthTransaction(wallet, env, {
                    authorizeFlag: 'Y',
                    destinationAddress: 'rANOTHERDEST',
               });

               expect(tx.Authorize).toBe('rANOTHERDEST');
          });

          it('should build AuthorizeCredentials and UnauthorizeCredentials arrays', () => {
               const authorizeCredentials = [{ Credential: { Issuer: 'rISSUER', CredentialType: '4B594300' } }];
               const unauthorizeCredentials = [{ Credential: { Issuer: 'rISSUER2', CredentialType: '554B4743' } }];

               const authorizeTx = service.buildModifyDepositAuthTransaction(wallet, env, {
                    authorizeFlag: 'Y',
                    includeCredentialOptions: true,
                    authorizeCredentials,
                    unauthorizeCredentials,
               });
               expect(authorizeTx.AuthorizeCredentials).toEqual(authorizeCredentials);
               expect(authorizeTx.Authorize).toBeUndefined();
               expect(authorizeTx.Unauthorize).toBeUndefined();

               const unauthorizeTx = service.buildModifyDepositAuthTransaction(wallet, env, {
                    authorizeFlag: 'N',
                    includeCredentialOptions: true,
                    authorizeCredentials,
                    unauthorizeCredentials,
               });
               expect(unauthorizeTx.UnauthorizeCredentials).toEqual(unauthorizeCredentials);
               expect(unauthorizeTx.Authorize).toBeUndefined();
               expect(unauthorizeTx.Unauthorize).toBeUndefined();
          });

          it('should build an address-only transaction when credential options are collapsed', () => {
               const tx = service.buildModifyDepositAuthTransaction(wallet, env, {
                    authorizeFlag: 'Y',
                    destinationAddress: 'rn9NZNK3uGYRVWTrEFHKFEvfcvqjfhrxGM',
                    includeCredentialOptions: false,
                    authorizeCredentials: [{ Credential: { Issuer: 'rISSUER', CredentialType: '4B594300' } }],
               });

               expect(tx.Authorize).toBe('rn9NZNK3uGYRVWTrEFHKFEvfcvqjfhrxGM');
               expect(tx.AuthorizeCredentials).toBeUndefined();
          });
     });
});
