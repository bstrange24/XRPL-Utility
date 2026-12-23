import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AccountConfiguratorUtilService } from './account-configurator-util.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { ToastService } from '../../utils/toast/toast.service';
import { AccountConfiguratorStoreService } from '../account-configurator-store/account-configurator-store.service';
import { StorageService } from '../../shared/local-storage/storage.service';
import { AccountConfiguratorOrchestratorService } from '../account-configurator-orchestrator/account-configurator-orchestrator.service';
import { AppConstants } from '../../../core/app.constants';

describe('AccountConfiguratorUtilService', () => {
     let service: AccountConfiguratorUtilService;
     let txUiServiceMock: any;
     let toastServiceMock: any;
     let storeMock: any;
     let storageServiceMock: any;
     let orchestratorMock: any;

     const mockWallet = {
          address: 'rTestWallet',
          classicAddress: 'rTestWallet',
          publicKey: 'pubKey123',
     };

     const mockEnv = {
          accountInfo: {
               result: {
                    account_flags: {},
               },
          },
          wallet: mockWallet,
     };

     const createConfig = (overrides: any = {}) => ({
          account: {
               signerQuorum: 2,
               signerEntries: [],
               ...overrides.account,
          },
          preFetchedEnv: mockEnv,
          ...overrides,
     });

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

     beforeEach(() => {
          txUiServiceMock = {
               currentStep: signal('idle'),
               stepMessage: signal(''),
               setWarning: jasmine.createSpy('setWarning'),
               setError: jasmine.createSpy('setError'),
               setInfoMessage: jasmine.createSpy('setInfoMessage'),
               clearAllOptionsAndMessages: jasmine.createSpy('clearAllOptionsAndMessages'),
               resetCurrentStepToIdle: jasmine.createSpy('resetCurrentStepToIdle'),
          };

          toastServiceMock = {
               success: jasmine.createSpy('success'),
               error: jasmine.createSpy('error'),
               info: jasmine.createSpy('info'),
          };

          storeMock = {
               configurationType: signal(''),
               accountInfo: signal(null),
               signers: signal([{ Account: '', seed: '', SignerWeight: 1 }]),
               depositAuthAddresses: signal([{ account: '' }]),
               tickSize: signal(''),
               transferRate: signal(''),
               domain: signal(''),
               isMessageKey: signal(false),
               signerQuorum: signal(1),
               multiSignAddress: signal(''),
               multiSignSeeds: signal(''),
               multiSigningEnabled: signal(false),
               regularKeyAddress: signal(''),
               regularKeySeed: signal(''),
               setField: jasmine.createSpy('setField'),
               addSigner: jasmine.createSpy('addSigner'),
               removeSigner: jasmine.createSpy('removeSigner'),
               addDepositAuthAddress: jasmine.createSpy('addDepositAuthAddress'),
               removeDepositAuthAddress: jasmine.createSpy('removeDepositAuthAddress'),
               authorizeCredentialDrafts: signal([]),
               unauthorizeCredentials: signal([]),
               authorizeCredentialGroups: signal([]),
          };

          storageServiceMock = {
               set: jasmine.createSpy('set'),
               removeValue: jasmine.createSpy('removeValue'),
          };

          orchestratorMock = {
               executeAccountSetFlagsTx: jasmine.createSpy('executeAccountSetFlagsTx').and.resolveTo({ success: true }),
               executeDepositAuthTx: jasmine.createSpy('executeDepositAuthTx').and.resolveTo({ success: true }),
               executeModifyAccountTx: jasmine.createSpy('executeModifyAccountTx').and.resolveTo({ success: true }),
          };

          TestBed.configureTestingModule({
               providers: [AccountConfiguratorUtilService, { provide: TransactionUiService, useValue: txUiServiceMock }, { provide: UtilsService, useValue: {} }, { provide: ToastService, useValue: toastServiceMock }, { provide: AccountConfiguratorStoreService, useValue: storeMock }, { provide: StorageService, useValue: storageServiceMock }, { provide: AccountConfiguratorOrchestratorService, useValue: orchestratorMock }],
          });

          service = TestBed.inject(AccountConfiguratorUtilService);
     });

     it('should create', () => {
          expect(service).toBeTruthy();
     });

     describe('configuration properties', () => {
          it('should expose the configured account tabs and flags', () => {
               expect(service.accountConfigTabs).toBeTruthy();
               expect(service.accountConfigTabsMeta).toBeTruthy();
               expect(service.accountFlagsConfig).toBeTruthy();
               expect(service.FLAG_VALUES).toBeTruthy();
          });

          it('should expose the specific configuration key lists', () => {
               expect(service.modifyAccountFlagsSpecificKeys).toEqual([]);
               expect(service.modifyNftMinterSpecificKeys).toEqual(['nfTokenMinterAddress']);
               expect(service.updateMetaDataSpecificKeys).toEqual(['tickSize', 'transferRate', 'domain', 'isMessageKey']);
               expect(service.modifyRegularKeySpecificKeys).toEqual(['regularKeyAddress', 'regularKeySeed']);
               expect(service.modifyMultiSignSpecificKeys).toEqual(['signerQuorum']);
               expect(service.modifyDepositAuthSpecificKeys).toEqual([]);
          });
     });

     describe('buildTxLabel', () => {
          it('should return the default label when the transaction is idle', () => {
               const label = (service as any).buildTxLabel('Test Label');

               expect(label()).toBe('Test Label');
          });

          it('should return the default label while waiting for validation', () => {
               txUiServiceMock.currentStep.set('waiting_validation');

               const label = (service as any).buildTxLabel('Test Label');

               expect(label()).toBe('Test Label');
          });

          it('should return the transaction step message for other steps', () => {
               txUiServiceMock.currentStep.set('signing');
               txUiServiceMock.stepMessage.set('Signing transaction...');

               const label = (service as any).buildTxLabel('Test Label');

               expect(label()).toBe('Signing transaction...');
          });

          it('should update the computed label when the transaction step changes', () => {
               const label = service.setMultiSignButtonLabel;

               expect(label()).toBe('Set Multi-Sign');

               txUiServiceMock.currentStep.set('submitting');
               txUiServiceMock.stepMessage.set('Submitting transaction...');

               expect(label()).toBe('Submitting transaction...');
          });

          it('should initialize all button labels with their default text', () => {
               expect(service.setMultiSignButtonLabel()).toBe('Set Multi-Sign');
               expect(service.removeMultiSignButtonLabel()).toBe('Remove Multi-Sign');
               expect(service.setRegularKeyButtonLabel()).toBe('Set Regular Key');
               expect(service.removeRegularKeyButtonLabel()).toBe('Remove Regular Key');
               expect(service.modifyAccountMetaDataButtonLabel()).toBe('Modify Account Meta Data');
               expect(service.setDepositAuthButtonLabel()).toBe('Set Deposit Authorization');
               expect(service.removeDepositAuthButtonLabel()).toBe('Remove Deposit Authorization');
               expect(service.modifyAccountFlagsButtonLabel()).toBe('Modify Account Flags');
               expect(service.setNftMinterButtonLabel()).toBe('Set NFT Minter');
               expect(service.removeNftMinterButtonLabel()).toBe('Remove NFT Minter');
          });
     });

     describe('onConfigurationChange', () => {
          it('should reset flags and apply the holder configuration', () => {
               spyOn(service, 'setHolder');
               spyOn(service, 'updateFlagTotal');
               service.flags.asfRequireDest = true;
               storeMock.configurationType.set('holder');

               service.onConfigurationChange();

               expect(service.flags.asfRequireDest).toBeFalse();
               expect(service.setHolder).toHaveBeenCalled();
               expect(service.updateFlagTotal).toHaveBeenCalled();
          });

          it('should apply the exchanger configuration', () => {
               spyOn(service, 'setExchanger');
               storeMock.configurationType.set('exchanger');

               service.onConfigurationChange();

               expect(service.setExchanger).toHaveBeenCalled();
          });

          it('should apply the issuer configuration', () => {
               spyOn(service, 'setIssuer');
               storeMock.configurationType.set('issuer');

               service.onConfigurationChange();

               expect(service.setIssuer).toHaveBeenCalled();
          });

          it('should not call a configuration handler for an unknown type', () => {
               spyOn(service, 'setHolder');
               spyOn(service, 'setExchanger');
               spyOn(service, 'setIssuer');
               storeMock.configurationType.set('unknown');

               expect(() => service.onConfigurationChange()).not.toThrow();

               expect(service.setHolder).not.toHaveBeenCalled();
               expect(service.setExchanger).not.toHaveBeenCalled();
               expect(service.setIssuer).not.toHaveBeenCalled();
          });

          it('should handle an empty configuration type', () => {
               storeMock.configurationType.set('');

               expect(() => service.onConfigurationChange()).not.toThrow();
          });
     });

     describe('setAccountFlags', () => {
          it('should populate flags from account information when the active tab is modifyAccountFlags', () => {
               const accountFlags: Record<string, boolean> = {};

               AppConstants.FLAGS.forEach(flag => {
                    accountFlags[flag.xrplName] = true;
               });

               const accountInfo = {
                    result: {
                         account_flags: accountFlags,
                    },
               } as any;

               spyOn(service, 'updateFlagTotal');

               service.setAccountFlags('modifyAccountFlags', accountInfo);

               AppConstants.FLAGS.forEach(flag => {
                    const key = AppConstants.FLAGMAP[flag.name as keyof typeof AppConstants.FLAGMAP];

                    if (key) {
                         expect(service.flags[flag.name as keyof typeof service.flags]).toBeTrue();
                    }
               });

               expect(service.updateFlagTotal).toHaveBeenCalled();
          });

          it('should set missing account flags to false', () => {
               const accountInfo = {
                    result: {
                         account_flags: {},
                    },
               } as any;

               service.flags.asfRequireDest = true;

               service.setAccountFlags('modifyAccountFlags', accountInfo);

               expect(service.flags.asfRequireDest).toBeFalse();
          });

          it('should not change flags when another tab is active', () => {
               service.flags.asfRequireDest = true;
               spyOn(service, 'updateFlagTotal');

               service.setAccountFlags('modifyRegularKey', {
                    result: { account_flags: {} },
               } as any);

               expect(service.flags.asfRequireDest).toBeTrue();
               expect(service.updateFlagTotal).not.toHaveBeenCalled();
          });

          it('should safely skip flags without a matching flag map key', () => {
               const accountInfo = {
                    result: {
                         account_flags: {},
                    },
               } as any;

               expect(() => service.setAccountFlags('modifyAccountFlags', accountInfo)).not.toThrow();
          });
     });

     describe('getFlagUpdates', () => {
          it('should return flags that need to be set', () => {
               const flag = AppConstants.FLAGS[0];
               const key = flag.name as keyof typeof service.flags;

               service.flags[key] = true;

               const result = service.getFlagUpdates({
                    [flag.xrplName]: false,
               });

               expect(result.setFlags).toContain(flag.value);
               expect(result.clearFlags).not.toContain(flag.value);
          });

          it('should return flags that need to be cleared', () => {
               const flag = AppConstants.FLAGS[0];
               const key = flag.name as keyof typeof service.flags;

               service.flags[key] = false;

               const result = service.getFlagUpdates({
                    [flag.xrplName]: true,
               });

               expect(result.clearFlags).toContain(flag.value);
               expect(result.setFlags).not.toContain(flag.value);
          });

          it('should not return changes when desired and actual flags match', () => {
               const flag = AppConstants.FLAGS[0];
               const key = flag.name as keyof typeof service.flags;

               service.flags[key] = true;

               const result = service.getFlagUpdates({
                    [flag.xrplName]: true,
               });

               expect(result.setFlags).not.toContain(flag.value);
               expect(result.clearFlags).not.toContain(flag.value);
          });

          it('should treat missing current flags as disabled', () => {
               const flag = AppConstants.FLAGS[0];
               const key = flag.name as keyof typeof service.flags;

               service.flags[key] = true;

               const result = service.getFlagUpdates({});

               expect(result.setFlags).toContain(flag.value);
          });

          it('should return empty arrays when there are no flag changes', () => {
               service.flags = {
                    asfRequireDest: false,
                    asfRequireAuth: false,
                    asfDisallowXRP: false,
                    asfDisableMaster: false,
                    asfNoFreeze: false,
                    asfGlobalFreeze: false,
                    asfDefaultRipple: false,
                    asfDepositAuth: false,
                    asfAuthorizedNFTokenMinter: false,
                    asfDisallowIncomingNFTokenOffer: false,
                    asfDisallowIncomingCheck: false,
                    asfDisallowIncomingPayChan: false,
                    asfDisallowIncomingTrustline: false,
                    asfAllowTrustLineClawback: false,
                    asfAllowTrustLineLocking: false,
               };

               const result = service.getFlagUpdates({});

               expect(result).toEqual({
                    setFlags: [],
                    clearFlags: [],
               });
          });
     });

     describe('getFlagUpdates1', () => {
          it('should return flags to set when a checkbox is checked', () => {
               const flag = AppConstants.FLAGS[0];
               const checkbox = { checked: true };

               spyOn(document, 'getElementById').and.returnValue(checkbox as any);

               const result = service.getFlagUpdates1({
                    [flag.xrplName]: false,
               });

               expect(result.setFlags).toContain(flag.value);
          });

          it('should return flags to clear when a checkbox is unchecked', () => {
               const flag = AppConstants.FLAGS[0];
               const checkbox = { checked: false };

               spyOn(document, 'getElementById').and.returnValue(checkbox as any);

               const result = service.getFlagUpdates1({
                    [flag.xrplName]: true,
               });

               expect(result.clearFlags).toContain(flag.value);
          });

          it('should skip a flag when its checkbox does not exist', () => {
               spyOn(document, 'getElementById').and.returnValue(null);

               const result = service.getFlagUpdates1({});

               expect(result).toEqual({
                    setFlags: [],
                    clearFlags: [],
               });
          });

          it('should skip a flag without an XRPL flag name', () => {
               const originalFlags = AppConstants.FLAGS;

               (AppConstants as any).FLAGS = [
                    {
                         name: 'asfRequireDest',
                         value: 1,
                         label: 'Require Destination Tag',
                         xrplName: '',
                    },
               ];

               spyOn(document, 'getElementById').and.returnValue({ checked: true } as any);

               const result = service.getFlagUpdates1({});

               expect(result).toEqual({
                    setFlags: [],
                    clearFlags: [],
               });

               (AppConstants as any).FLAGS = originalFlags;
          });
     });

     describe('decodeRippleStateFlags', () => {
          it('should decode the AMM node flag', () => {
               expect(service.decodeRippleStateFlags(0x01000000)).toContain('lsfAMMNode');
          });

          it('should decode the low reserve flag', () => {
               expect(service.decodeRippleStateFlags(0x00020000)).toContain('lsfLowReserve');
          });

          it('should decode the low authorization flag', () => {
               expect(service.decodeRippleStateFlags(0x00010000)).toContain('lsfLowAuth');
          });

          it('should decode the high reserve flag', () => {
               expect(service.decodeRippleStateFlags(0x00040000)).toContain('lsfHighReserve');
          });

          it('should decode multiple flags', () => {
               const result = service.decodeRippleStateFlags(0x01010000);

               expect(result).toContain('lsfAMMNode');
               expect(result).toContain('lsfLowAuth');
          });

          it('should return No Flags Set when the value is zero', () => {
               expect(service.decodeRippleStateFlags(0)).toEqual(['No Flags Set']);
          });

          it('should return No Flags Set for an unknown flag value', () => {
               expect(service.decodeRippleStateFlags(0x00000001)).toEqual(['No Flags Set']);
          });
     });

     describe('getFlagName', () => {
          it('should return the configured label for a known application flag', () => {
               const flag = AppConstants.FLAGS[0];

               expect(service.getFlagName(flag.value)).toBe(flag.label);
          });

          it('should return decoded Ripple state flags when no application flag matches', () => {
               expect(service.getFlagName(0x01000000)).toBe('lsfAMMNode');
          });

          it('should return the decoded fallback when no flag matches', () => {
               expect(service.getFlagName(0x00000001)).toBe('No Flags Set');
          });
     });

     describe('getFlagName1', () => {
          it('should return the configured label for a known application flag', () => {
               const flag = AppConstants.FLAGS[0];

               expect(service.getFlagName1(String(flag.value))).toBe(flag.label);
          });

          it('should return decoded Ripple state flags for a known Ripple flag', () => {
               expect(service.getFlagName1(String(0x01000000))).toBe('lsfAMMNode');
          });

          it('should return the decoded fallback for an unknown value', () => {
               expect(service.getFlagName1('987654321')).toBe('No Flags Set');
          });

          it('should convert a numeric string before looking up a flag', () => {
               const flag = AppConstants.FLAGS[0];

               expect(service.getFlagName1(`${flag.value}`)).toBe(flag.label);
          });
     });

     describe('handleModifyAccountFlags', () => {
          it('should show an informational toast when there are no changes', async () => {
               spyOn(service, 'getFlagUpdates').and.returnValue({
                    setFlags: [],
                    clearFlags: [],
               });

               const config = createConfig();

               await service.handleModifyAccountFlags(config as any);

               expect(toastServiceMock.info).toHaveBeenCalledWith('No flag changes detected', AppConstants.TOAST.INFO);
               expect(orchestratorMock.executeAccountSetFlagsTx).not.toHaveBeenCalled();
          });

          it('should build SetFlag operations and execute the transaction', async () => {
               const flag = AppConstants.FLAGS[0];

               spyOn(service, 'getFlagUpdates').and.returnValue({
                    setFlags: [flag.value],
                    clearFlags: [],
               });

               const config = createConfig();

               const result = await service.handleModifyAccountFlags(config as any);

               expect(config.setFlags).toEqual([flag.value]);
               expect(config.clearFlags).toEqual([]);
               expect(config.operations).toEqual([
                    {
                         operation: 'SetFlag',
                         flagValue: flag.value,
                         flagName: service.getFlagName(flag.value),
                    },
               ]);

               expect(orchestratorMock.executeAccountSetFlagsTx).toHaveBeenCalledWith('modifyAccountFlags', config);
               expect(result).toEqual({ success: true });
          });

          it('should build ClearFlag operations and execute the transaction', async () => {
               const flag = AppConstants.FLAGS[0];

               spyOn(service, 'getFlagUpdates').and.returnValue({
                    setFlags: [],
                    clearFlags: [flag.value],
               });

               const config = createConfig();

               await service.handleModifyAccountFlags(config as any);

               expect(config.operations).toEqual([
                    {
                         operation: 'ClearFlag',
                         flagValue: flag.value,
                         flagName: service.getFlagName(flag.value),
                    },
               ]);
          });

          it('should build both SetFlag and ClearFlag operations', async () => {
               const setFlag = AppConstants.FLAGS[0];
               const clearFlag = AppConstants.FLAGS[1];

               spyOn(service, 'getFlagUpdates').and.returnValue({
                    setFlags: [setFlag.value],
                    clearFlags: [clearFlag.value],
               });

               const config = createConfig();

               await service.handleModifyAccountFlags(config as any);

               expect(config.operations.length).toBe(2);
               expect(config.operations[0].operation).toBe('SetFlag');
               expect(config.operations[1].operation).toBe('ClearFlag');
          });

          it('should rethrow an orchestrator error using its message', async () => {
               orchestratorMock.executeAccountSetFlagsTx.and.rejectWith(new Error('Flag transaction failed'));

               spyOn(service, 'getFlagUpdates').and.returnValue({
                    setFlags: [AppConstants.FLAGS[0].value],
                    clearFlags: [],
               });

               await expectAsync(service.handleModifyAccountFlags(createConfig() as any)).toBeRejectedWithError('Flag transaction failed');
          });

          it('should use the fallback message when the orchestrator error has no message', async () => {
               orchestratorMock.executeAccountSetFlagsTx.and.rejectWith({});

               spyOn(service, 'getFlagUpdates').and.returnValue({
                    setFlags: [AppConstants.FLAGS[0].value],
                    clearFlags: [],
               });

               await expectAsync(service.handleModifyAccountFlags(createConfig() as any)).toBeRejectedWithError('Transaction failed');
          });
     });

     describe('handleModifyDepositAuth', () => {
          it('should throw when the deposit authorization address list is empty', async () => {
               storeMock.depositAuthAddresses.set([{ account: '' }, { account: '' }]);

               await expectAsync(service.handleModifyDepositAuth(createConfig(), 'Y')).toBeRejectedWithError('Deposit Auth address list is empty.');

               expect(orchestratorMock.executeDepositAuthTx).not.toHaveBeenCalled();
          });

          it('should format the deposit authorization entries and execute the transaction', async () => {
               storeMock.depositAuthAddresses.set([{ account: 'rDeposit1' }, { account: '' }, { account: 'rDeposit2' }]);

               const config = createConfig();

               const result = await service.handleModifyDepositAuth(config as any, 'Y');

               expect(config.depsositAuthEntries).toEqual([{ Account: 'rDeposit1' }, { Account: 'rDeposit2' }]);

               expect(config.formattedDepsositAuthEntries).toEqual([{ SignerEntry: { Account: 'rDeposit1' } }, { SignerEntry: { Account: 'rDeposit2' } }]);

               expect(config.authorizeFlag).toBe('Y');
               expect(orchestratorMock.executeDepositAuthTx).toHaveBeenCalledWith('modifyDepositAuth', config);
               expect(result).toEqual({ success: true });
          });

          it('should support the unauthorize operation', async () => {
               storeMock.depositAuthAddresses.set([{ account: 'rDeposit1' }]);

               const config = createConfig();

               await service.handleModifyDepositAuth(config as any, 'N');

               expect(config.authorizeFlag).toBe('N');
          });

          it('should deduplicate resolved credentials before submitting DepositPreauth', async () => {
               storeMock.authorizeCredentialDrafts.set([
                    {
                         Credential: { Issuer: 'r343phAjqn6859fZTgrBZu1ggoHinV3ncc', CredentialType: '9CE0AE487C01021509E3E0A8EAA3486CD0D3C2299C686A8C7C308A3A2041F891' },
                         Subject: 'rUyBPYm5fNULvMj5t8miJbaEUU87JYqseg',
                         ResolvedIssuer: 'r343phAjqn6859fZTgrBZu1ggoHinV3ncc',
                         ResolvedCredentialType: '4445504F',
                    },
                    {
                         Credential: { Issuer: 'r343phAjqn6859fZTgrBZu1ggoHinV3ncc', CredentialType: 'C7ED9C27E1F395A149A2C2D8F6CAAECC7613BF9356F3D5EB55F7AD1C9842E174' },
                         Subject: 'rhWP3pSVLECcNF3xjMDBYwwRZvre1GQqXe',
                         ResolvedIssuer: 'r343phAjqn6859fZTgrBZu1ggoHinV3ncc',
                         ResolvedCredentialType: '4445504F',
                    },
               ]);

               const config = createConfig();
               await service.handleModifyDepositAuth(config as any, 'CY');

               expect(config.authorizeCredentials).toEqual([
                    {
                         Credential: {
                              Issuer: 'r343phAjqn6859fZTgrBZu1ggoHinV3ncc',
                              CredentialType: '4445504F',
                         },
                    },
               ]);
          });

          it('should preserve multiple distinct resolved credentials in the DepositPreauth array', async () => {
               storeMock.authorizeCredentialDrafts.set([
                    {
                         Credential: { Issuer: 'rIssuer1', CredentialType: '9CE0AE487C01021509E3E0A8EAA3486CD0D3C2299C686A8C7C308A3A2041F891' },
                         Subject: 'rSubject1',
                         ResolvedIssuer: 'rIssuer1',
                         ResolvedCredentialType: '4445504F',
                    },
                    {
                         Credential: { Issuer: 'rIssuer2', CredentialType: 'C7ED9C27E1F395A149A2C2D8F6CAAECC7613BF9356F3D5EB55F7AD1C9842E174' },
                         Subject: 'rSubject2',
                         ResolvedIssuer: 'rIssuer2',
                         ResolvedCredentialType: 'DEPO2',
                    },
               ]);

               const config = createConfig();
               await service.handleModifyDepositAuth(config as any, 'CY');

               expect(config.authorizeCredentials).toEqual([
                    {
                         Credential: {
                              Issuer: 'rIssuer1',
                              CredentialType: '4445504F',
                         },
                    },
                    {
                         Credential: {
                              Issuer: 'rIssuer2',
                              CredentialType: 'DEPO2',
                         },
                    },
               ]);
          });

          it('should log and rethrow orchestrator errors', async () => {
               const error = new Error('Deposit authorization failed');
               orchestratorMock.executeDepositAuthTx.and.rejectWith(error);
               spyOn(console, 'error');

               storeMock.depositAuthAddresses.set([{ account: 'rDeposit1' }]);

               await expectAsync(service.handleModifyDepositAuth(createConfig() as any, 'Y')).toBeRejectedWithError('Deposit authorization failed');

               expect(console.error).toHaveBeenCalledWith('Error modifying depist auth', error);
          });

          it('should use the fallback error message when the orchestrator error has no message', async () => {
               orchestratorMock.executeDepositAuthTx.and.rejectWith({});
               spyOn(console, 'error');

               storeMock.depositAuthAddresses.set([{ account: 'rDeposit1' }]);

               await expectAsync(service.handleModifyDepositAuth(createConfig() as any, 'Y')).toBeRejectedWithError('Transaction failed');
          });
     });

     describe('handleModifyMetaData', () => {
          it('should execute the metadata transaction when enabled is Y', async () => {
               const config = createConfig();

               await service.actionHandlers['modifyMetaData'](config as any, 'Y');

               expect(config.enableNftMinter).toBe('Y');
               expect(orchestratorMock.executeModifyAccountTx).toHaveBeenCalledWith('modifyMetaData', config);
          });

          it('should execute the metadata transaction when enabled is N', async () => {
               const config = createConfig();

               await service.actionHandlers['modifyMetaData'](config as any, 'N');

               expect(config.enableNftMinter).toBe('N');
               expect(orchestratorMock.executeModifyAccountTx).toHaveBeenCalledWith('modifyMetaData', config);
          });

          it('should execute the update metadata transaction for other enabled values', async () => {
               const config = createConfig();

               await service.actionHandlers['modifyMetaData'](config as any, '');

               expect(config.enableNftMinter).toBeUndefined();
               expect(orchestratorMock.executeModifyAccountTx).toHaveBeenCalledWith('updateMetaData', config);
          });

          it('should reject NFT minter changes when a delegator address is configured', async () => {
               const config = createConfig({
                    account: {
                         delegatorAddress: 'rDelegator',
                    },
               });

               spyOn(console, 'error');

               await expectAsync(service.actionHandlers['modifyMetaData'](config as any, 'Y')).toBeRejectedWithError('NFT minter cannot be changed through a delegation.');

               expect(orchestratorMock.executeModifyAccountTx).not.toHaveBeenCalled();
               expect(console.error).toHaveBeenCalled();
          });

          it('should allow NFT minter changes when the delegator address is whitespace', async () => {
               const config = createConfig({
                    account: {
                         delegatorAddress: '   ',
                    },
               });

               await service.actionHandlers['modifyMetaData'](config as any, 'Y');

               expect(orchestratorMock.executeModifyAccountTx).toHaveBeenCalledWith('modifyMetaData', config);
          });

          it('should log and rethrow orchestrator errors', async () => {
               const error = new Error('Metadata update failed');
               orchestratorMock.executeModifyAccountTx.and.rejectWith(error);
               spyOn(console, 'error');

               await expectAsync(service.actionHandlers['modifyMetaData'](createConfig() as any, 'Y')).toBeRejectedWithError('Metadata update failed');

               expect(console.error).toHaveBeenCalledWith('Error modifying metadata', error);
          });

          it('should use the fallback error message when the orchestrator error has no message', async () => {
               orchestratorMock.executeModifyAccountTx.and.rejectWith({});
               spyOn(console, 'error');

               await expectAsync(service.actionHandlers['modifyMetaData'](createConfig() as any, 'N')).toBeRejectedWithError('Transaction failed');
          });
     });

     describe('handleModifyMultiSigners', () => {
          it('should throw when there are no valid signer entries', async () => {
               storeMock.signers.set([
                    { Account: '', seed: '', SignerWeight: 1 },
                    { Account: 'rSigner', seed: 'seed', SignerWeight: 0 },
               ]);

               await expectAsync(service.handleModifyMultiSigners(createConfig(), 'Y')).toBeRejectedWithError('Multi Signer list is empty.');

               expect(orchestratorMock.executeModifyAccountTx).not.toHaveBeenCalled();
          });

          it('should format signer entries and execute the transaction', async () => {
               storeMock.signers.set([
                    { Account: 'rSigner1', seed: 'seed1', SignerWeight: 2 },
                    { Account: '', seed: '', SignerWeight: 1 },
                    { Account: 'rSigner2', seed: 'seed2', SignerWeight: 3 },
               ]);

               const config = createConfig();

               const result = await service.handleModifyMultiSigners(config as any, 'Y');

               expect(config.account.signerEntries).toEqual([
                    { Account: 'rSigner1', SignerWeight: 2, seed: 'seed1' },
                    { Account: 'rSigner2', SignerWeight: 3, seed: 'seed2' },
               ]);

               expect(config.account.formattedSignerEntries).toEqual([
                    {
                         SignerEntry: {
                              Account: 'rSigner1',
                              SignerWeight: 2,
                         },
                    },
                    {
                         SignerEntry: {
                              Account: 'rSigner2',
                              SignerWeight: 3,
                         },
                    },
               ]);

               expect(config.account.enableMultiSignFlag).toBe('Y');
               expect(orchestratorMock.executeModifyAccountTx).toHaveBeenCalledWith('modifyMultiSigners', config);
               expect(result).toEqual({ success: true });
          });

          it('should support disabling multi-sign', async () => {
               storeMock.signers.set([{ Account: 'rSigner1', seed: 'seed1', SignerWeight: 1 }]);

               const config = createConfig();

               await service.handleModifyMultiSigners(config as any, 'N');

               expect(config.account.enableMultiSignFlag).toBe('N');
          });

          it('should log and rethrow orchestrator errors', async () => {
               const error = new Error('Multi-sign failed');
               orchestratorMock.executeModifyAccountTx.and.rejectWith(error);
               spyOn(console, 'error');
               spyOn(console, 'log');

               storeMock.signers.set([{ Account: 'rSigner1', seed: 'seed1', SignerWeight: 1 }]);

               await expectAsync(service.handleModifyMultiSigners(createConfig() as any, 'Y')).toBeRejectedWithError('Multi-sign failed');

               expect(console.error).toHaveBeenCalledWith('Error modifying multi sign', error);
          });

          it('should use the fallback error message when the orchestrator error has no message', async () => {
               orchestratorMock.executeModifyAccountTx.and.rejectWith({});
               spyOn(console, 'error');
               spyOn(console, 'log');

               storeMock.signers.set([{ Account: 'rSigner1', seed: 'seed1', SignerWeight: 1 }]);

               await expectAsync(service.handleModifyMultiSigners(createConfig() as any, 'Y')).toBeRejectedWithError('Transaction failed');
          });
     });

     describe('handleModifyRegularKey', () => {
          it('should set the regular key flag and execute the transaction', async () => {
               const config = createConfig();

               const result = await service.actionHandlers['modifyRegularKey'](config as any, 'Y');

               expect(config.enableRegularKeyFlag).toBe('Y');
               expect(orchestratorMock.executeModifyAccountTx).toHaveBeenCalledWith('modifyRegularKey', config);
               expect(result).toEqual({ success: true });
          });

          it('should support removing the regular key', async () => {
               const config = createConfig();

               await service.actionHandlers['modifyRegularKey'](config as any, 'N');

               expect(config.enableRegularKeyFlag).toBe('N');
          });

          it('should log and rethrow orchestrator errors', async () => {
               const error = new Error('Regular key update failed');
               orchestratorMock.executeModifyAccountTx.and.rejectWith(error);
               spyOn(console, 'error');

               await expectAsync(service.actionHandlers['modifyRegularKey'](createConfig() as any, 'Y')).toBeRejectedWithError('Regular key update failed');

               expect(console.error).toHaveBeenCalledWith('Error modifying regular key', error);
          });

          it('should use the fallback error message when the orchestrator error has no message', async () => {
               orchestratorMock.executeModifyAccountTx.and.rejectWith({});
               spyOn(console, 'error');

               await expectAsync(service.actionHandlers['modifyRegularKey'](createConfig() as any, 'N')).toBeRejectedWithError('Transaction failed');
          });
     });

     describe('actionHandlers', () => {
          it('should expose all supported action handlers', () => {
               expect(Object.keys(service.actionHandlers)).toEqual(['modifyAccountFlags', 'modifyDepositAuth', 'modifyMetaData', 'modifyMultiSigners', 'modifyRegularKey']);
          });

          it('should route modifyAccountFlags to handleModifyAccountFlags', async () => {
               const handler = spyOn(service, 'handleModifyAccountFlags').and.resolveTo(undefined);

               const config = createConfig();

               await service.actionHandlers['modifyAccountFlags'](config as any, 'Y');

               expect(handler).toHaveBeenCalledWith(config);
          });

          it('should route modifyDepositAuth to handleModifyDepositAuth', async () => {
               const handler = spyOn(service, 'handleModifyDepositAuth').and.resolveTo(undefined);

               const config = createConfig();

               await service.actionHandlers['modifyDepositAuth'](config as any, 'N');

               expect(handler).toHaveBeenCalledWith(config, 'N');
          });

          it('should route modifyMetaData to handleModifyMetaData', async () => {
               const handler = spyOn(service as any, 'handleModifyMetaData').and.resolveTo(null);

               const config = createConfig();

               await service.actionHandlers['modifyMetaData'](config as any, 'Y');

               expect(handler).toHaveBeenCalledWith(config, 'Y');
          });

          it('should route modifyMultiSigners to handleModifyMultiSigners', async () => {
               const handler = spyOn(service, 'handleModifyMultiSigners').and.resolveTo(undefined);

               const config = createConfig();

               await service.actionHandlers['modifyMultiSigners'](config as any, 'Y');

               expect(handler).toHaveBeenCalledWith(config, 'Y');
          });

          it('should route modifyRegularKey to handleModifyRegularKey', async () => {
               const handler = spyOn(service as any, 'handleModifyRegularKey').and.resolveTo(null);

               const config = createConfig();

               await service.actionHandlers['modifyRegularKey'](config as any, 'N');

               expect(handler).toHaveBeenCalledWith(config, 'N');
          });
     });

     describe('handlePostSuccess', () => {
          it('should save signer entries and update the store when multi-sign is enabled', () => {
               const entries = [
                    { Account: 'rSigner1', seed: 'seed1', SignerWeight: 2 },
                    { Account: 'rSigner2', seed: 'seed2', SignerWeight: 3 },
               ];

               const config = createConfig({
                    account: {
                         enableMultiSignFlag: 'Y',
                         signerEntries: entries,
                         signerQuorum: 4,
                    },
               });

               service.handlePostSuccess('modifyMultiSigners', config as any, {
                    wallet: mockWallet,
               });

               expect(storageServiceMock.set).toHaveBeenCalledWith('rTestWalletsignerEntries', entries);

               expect(storeMock.setField).toHaveBeenCalledWith('signers', entries);
               expect(storeMock.setField).toHaveBeenCalledWith('multiSignAddress', 'rSigner1,\nrSigner2');
               expect(storeMock.setField).toHaveBeenCalledWith('multiSignSeeds', 'seed1,\nseed2');
               expect(storeMock.setField).toHaveBeenCalledWith('multiSigningEnabled', true);
               expect(storeMock.setField).toHaveBeenCalledWith('signerQuorum', 4);
          });

          it('should use a default quorum of one when the configured quorum is missing', () => {
               const config = createConfig({
                    account: {
                         enableMultiSignFlag: 'Y',
                         signerEntries: [],
                         signerQuorum: 0,
                    },
               });

               service.handlePostSuccess('modifyMultiSigners', config as any, {
                    wallet: mockWallet,
               });

               expect(storeMock.setField).toHaveBeenCalledWith('signerQuorum', 1);
          });

          it('should clear signer storage and reset store values when multi-sign is disabled', () => {
               const config = createConfig({
                    account: {
                         enableMultiSignFlag: 'N',
                    },
               });

               service.handlePostSuccess('modifyMultiSigners', config as any, {
                    wallet: mockWallet,
               });

               expect(storageServiceMock.removeValue).toHaveBeenCalledWith('rTestWalletsignerEntries');

               expect(storeMock.setField).toHaveBeenCalledWith('signers', [{ Account: '', seed: '', SignerWeight: 1 }]);
               expect(storeMock.setField).toHaveBeenCalledWith('multiSignAddress', '');
               expect(storeMock.setField).toHaveBeenCalledWith('multiSignSeeds', '');
               expect(storeMock.setField).toHaveBeenCalledWith('multiSigningEnabled', false);
               expect(storeMock.setField).toHaveBeenCalledWith('signerQuorum', 1);
          });

          it('should save regular key details when regular key is enabled', () => {
               const config = createConfig({
                    regularKeyAddress: 'rRegularKey',
                    regularKeySeed: 'sRegularSeed',
                    enableRegularKeyFlag: 'Y',
               });

               service.handlePostSuccess('modifyRegularKey', config as any, {
                    wallet: mockWallet,
               });

               expect(storageServiceMock.set).toHaveBeenCalledWith('rTestWalletregularKey', 'rRegularKey');
               expect(storageServiceMock.set).toHaveBeenCalledWith('rTestWalletregularKeySeed', 'sRegularSeed');
          });

          it('should clear regular key details when regular key is disabled', () => {
               const config = createConfig({
                    enableRegularKeyFlag: 'N',
               });

               service.handlePostSuccess('modifyRegularKey', config as any, {
                    wallet: mockWallet,
               });

               expect(storeMock.setField).toHaveBeenCalledWith('regularKeyAddress', '');
               expect(storeMock.setField).toHaveBeenCalledWith('regularKeySeed', '');

               expect(storageServiceMock.removeValue).toHaveBeenCalledWith('rTestWalletregularKey');
               expect(storageServiceMock.removeValue).toHaveBeenCalledWith('rTestWalletregularKeySeed');
          });

          it('should not update storage for an unrelated tab', () => {
               service.handlePostSuccess('modifyAccountFlags', createConfig() as any, {
                    wallet: mockWallet,
               });

               expect(storageServiceMock.set).not.toHaveBeenCalled();
               expect(storageServiceMock.removeValue).not.toHaveBeenCalled();
               expect(storeMock.setField).not.toHaveBeenCalled();
          });
     });

     describe('validateQuorum', () => {
          it('should update the quorum to its floored value when it exceeds total signer weight', () => {
               storeMock.signers.set([
                    { Account: 'rSigner1', SignerWeight: 1 },
                    { Account: 'rSigner2', SignerWeight: 2 },
               ]);
               storeMock.signerQuorum.set(5.7);

               service.validateQuorum();

               expect(storeMock.setField).toHaveBeenCalledWith('signerQuorum', 5);
          });

          it('should not update the quorum when it does not exceed total signer weight', () => {
               storeMock.signers.set([
                    { Account: 'rSigner1', SignerWeight: 2 },
                    { Account: 'rSigner2', SignerWeight: 2 },
               ]);
               storeMock.signerQuorum.set(3);

               service.validateQuorum();

               expect(storeMock.setField).not.toHaveBeenCalled();
          });

          it('should treat missing signer weights as zero', () => {
               storeMock.signers.set([
                    { Account: 'rSigner1', SignerWeight: undefined },
                    { Account: 'rSigner2', SignerWeight: 1 },
               ]);
               storeMock.signerQuorum.set(2.8);

               service.validateQuorum();

               expect(storeMock.setField).toHaveBeenCalledWith('signerQuorum', 2);
          });
     });

     describe('validateQuorum1', () => {
          it('should set the quorum to total signer weight when it is too high', () => {
               storeMock.signers.set([
                    { Account: 'rSigner1', SignerWeight: 2 },
                    { Account: 'rSigner2', SignerWeight: 3 },
               ]);
               storeMock.signerQuorum.set(8);

               service.validateQuorum1();

               expect(storeMock.setField).toHaveBeenCalledWith('signerQuorum', 5);
          });

          it('should not update the quorum when it is within the total signer weight', () => {
               storeMock.signers.set([
                    { Account: 'rSigner1', SignerWeight: 2 },
                    { Account: 'rSigner2', SignerWeight: 3 },
               ]);
               storeMock.signerQuorum.set(4);

               service.validateQuorum1();

               expect(storeMock.setField).not.toHaveBeenCalled();
          });
     });

     describe('signer and deposit authorization list operations', () => {
          it('should add a signer with default values', () => {
               service.addSigner();

               expect(storeMock.addSigner).toHaveBeenCalledWith({
                    Account: '',
                    seed: '',
                    SignerWeight: 1,
               });
          });

          it('should remove a signer at the specified index', () => {
               service.removeSigner(2);

               expect(storeMock.removeSigner).toHaveBeenCalledWith(2);
          });

          it('should add a deposit authorization address with default values', () => {
               service.addDepositAuthAddresses();

               expect(storeMock.addDepositAuthAddress).toHaveBeenCalledWith({
                    Account: '',
                    SignerWeight: 1,
               });
          });

          it('should remove a deposit authorization address at the specified index', () => {
               service.removeDepositAuthAddresses(3);

               expect(storeMock.removeDepositAuthAddress).toHaveBeenCalledWith(3);
          });
     });

     describe('onNoFreezeChange', () => {
          it('should alert when No Freeze is enabled', () => {
               const alertSpy = spyOn(window, 'alert');
               service.flags.asfNoFreeze = true;

               service.onNoFreezeChange();

               expect(alertSpy).toHaveBeenCalledWith('Prevent Freezing Trust Lines (No Freeze) cannot be unset!');
          });

          it('should not alert when No Freeze is disabled', () => {
               const alertSpy = spyOn(window, 'alert');
               service.flags.asfNoFreeze = false;

               service.onNoFreezeChange();

               expect(alertSpy).not.toHaveBeenCalled();
          });
     });

     describe('onClawbackChange', () => {
          it('should alert when Trust Line Clawback is enabled', () => {
               const alertSpy = spyOn(window, 'alert');
               service.flags.asfAllowTrustLineClawback = true;

               service.onClawbackChange();

               expect(alertSpy).toHaveBeenCalledWith('Trust Line Clawback cannot be unset!');
          });

          it('should not alert when Trust Line Clawback is disabled', () => {
               const alertSpy = spyOn(window, 'alert');
               service.flags.asfAllowTrustLineClawback = false;

               service.onClawbackChange();

               expect(alertSpy).not.toHaveBeenCalled();
          });
     });

     describe('hasFieldsToUpdate', () => {
          it('should return true when tick size is configured', () => {
               storeMock.tickSize.set('5');

               expect(service.hasFieldsToUpdate(mockEnv as any)).toBeTrue();
          });

          it('should return true when transfer rate is configured', () => {
               storeMock.transferRate.set('1.1');

               expect(service.hasFieldsToUpdate(mockEnv as any)).toBeTrue();
          });

          it('should return true when message key is enabled and wallet has a public key', () => {
               storeMock.isMessageKey.set(true);

               expect(service.hasFieldsToUpdate(mockEnv as any)).toBeTrue();
          });

          it('should return false when message key is enabled but wallet has no public key', () => {
               storeMock.isMessageKey.set(true);

               expect(
                    service.hasFieldsToUpdate({
                         wallet: {},
                    } as any)
               ).toBeFalse();
          });

          it('should return true when a non-empty domain is configured', () => {
               storeMock.domain.set('example.com');

               expect(service.hasFieldsToUpdate(mockEnv as any)).toBeTrue();
          });

          it('should return false when the domain contains only whitespace', () => {
               storeMock.domain.set('   ');

               expect(service.hasFieldsToUpdate(mockEnv as any)).toBeFalse();
          });

          it('should return false when no metadata fields are configured', () => {
               expect(service.hasFieldsToUpdate(mockEnv as any)).toBeFalse();
          });
     });

     describe('formatSignerEntries', () => {
          it('should format signer entries into XRPL SignerEntry objects', () => {
               const entries = [
                    { Account: 'rSigner1', SignerWeight: 2, seed: 'seed1' },
                    { Account: 'rSigner2', SignerWeight: 3, seed: 'seed2' },
               ];

               expect(service.formatSignerEntries(entries)).toEqual([
                    {
                         SignerEntry: {
                              Account: 'rSigner1',
                              SignerWeight: 2,
                         },
                    },
                    {
                         SignerEntry: {
                              Account: 'rSigner2',
                              SignerWeight: 3,
                         },
                    },
               ]);
          });

          it('should return an empty array for no entries', () => {
               expect(service.formatSignerEntries([])).toEqual([]);
          });
     });

     describe('formatDepositAuthEntries', () => {
          it('should format deposit authorization entries', () => {
               expect(service.formatDepositAuthEntries([{ Account: 'rDeposit1' }, { Account: 'rDeposit2' }])).toEqual([{ SignerEntry: { Account: 'rDeposit1' } }, { SignerEntry: { Account: 'rDeposit2' } }]);
          });

          it('should return an empty array for no entries', () => {
               expect(service.formatDepositAuthEntries([])).toEqual([]);
          });
     });

     describe('createSignerEntries', () => {
          it('should retain signers with an account and positive weight', () => {
               storeMock.signers.set([
                    { Account: 'rSigner1', seed: 'seed1', SignerWeight: 2 },
                    { Account: '', seed: 'seed2', SignerWeight: 1 },
                    { Account: 'rSigner3', seed: 'seed3', SignerWeight: 0 },
                    { Account: 'rSigner4', seed: 'seed4', SignerWeight: 3 },
               ]);

               expect(service.createSignerEntries()).toEqual([
                    { Account: 'rSigner1', SignerWeight: 2, seed: 'seed1' },
                    { Account: 'rSigner4', SignerWeight: 3, seed: 'seed4' },
               ]);
          });

          it('should convert signer weights to numbers', () => {
               storeMock.signers.set([{ Account: 'rSigner1', seed: 'seed1', SignerWeight: '4' }]);

               expect(service.createSignerEntries()[0].SignerWeight).toBe(4);
          });

          it('should return an empty array when no signers are valid', () => {
               storeMock.signers.set([{ Account: '', seed: '', SignerWeight: 0 }]);

               expect(service.createSignerEntries()).toEqual([]);
          });
     });

     describe('createDepsoitAuthEntries', () => {
          it('should retain only deposit authorization entries with an account', () => {
               storeMock.depositAuthAddresses.set([{ account: 'rDeposit1' }, { account: '' }, { account: 'rDeposit2' }]);

               expect(service.createDepsoitAuthEntries()).toEqual([{ Account: 'rDeposit1' }, { Account: 'rDeposit2' }]);
          });

          it('should return an empty array when no deposit authorization addresses are valid', () => {
               storeMock.depositAuthAddresses.set([{ account: '' }, { account: '' }]);

               expect(service.createDepsoitAuthEntries()).toEqual([]);
          });
     });

     describe('clearUiIAccountMetaData', () => {
          it('should clear all metadata fields', () => {
               service.clearUiIAccountMetaData();

               expect(storeMock.setField).toHaveBeenCalledWith('tickSize', '');
               expect(storeMock.setField).toHaveBeenCalledWith('transferRate', '');
               expect(storeMock.setField).toHaveBeenCalledWith('domain', '');
               expect(storeMock.setField).toHaveBeenCalledWith('isMessageKey', false);
          });
     });

     describe('toggleMessageKey', () => {
          it('should enable the message key when currently disabled', () => {
               storeMock.isMessageKey.set(false);

               service.toggleMessageKey();

               expect(storeMock.setField).toHaveBeenCalledWith('isMessageKey', true);
          });

          it('should disable the message key when currently enabled', () => {
               storeMock.isMessageKey.set(true);

               service.toggleMessageKey();

               expect(storeMock.setField).toHaveBeenCalledWith('isMessageKey', false);
          });
     });

     describe('resetFlags', () => {
          it('should reset every flag to false', () => {
               Object.keys(service.flags).forEach(key => {
                    service.flags[key as keyof typeof service.flags] = true;
               });

               service.resetFlags();

               Object.values(service.flags).forEach(value => {
                    expect(value).toBeFalse();
               });
          });

          it('should clear metadata inputs when they exist in the document', () => {
               const domainInput = document.createElement('input');
               const transferRateInput = document.createElement('input');
               const tickSizeInput = document.createElement('input');

               domainInput.id = 'domainField';
               transferRateInput.id = 'transferRateField';
               tickSizeInput.id = 'tickSizeField';

               domainInput.value = 'example.com';
               transferRateInput.value = '1.1';
               tickSizeInput.value = '5';

               document.body.appendChild(domainInput);
               document.body.appendChild(transferRateInput);
               document.body.appendChild(tickSizeInput);

               try {
                    service.resetFlags();

                    expect(domainInput.value).toBe('');
                    expect(transferRateInput.value).toBe('');
                    expect(tickSizeInput.value).toBe('');
               } finally {
                    domainInput.remove();
                    transferRateInput.remove();
                    tickSizeInput.remove();
               }
          });

          it('should not throw when metadata inputs do not exist', () => {
               expect(() => service.resetFlags()).not.toThrow();
          });
     });

     describe('setHolder', () => {
          it('should disable the holder configuration flags', () => {
               service.flags.asfRequireDest = true;
               service.flags.asfRequireAuth = true;
               service.flags.asfDisallowXRP = true;
               service.flags.asfDisableMaster = true;
               service.flags.asfNoFreeze = true;
               service.flags.asfGlobalFreeze = true;
               service.flags.asfDefaultRipple = true;
               service.flags.asfDepositAuth = true;
               service.flags.asfAllowTrustLineClawback = true;
               service.flags.asfDisallowIncomingNFTokenOffer = true;
               service.flags.asfDisallowIncomingCheck = true;
               service.flags.asfDisallowIncomingPayChan = true;
               service.flags.asfDisallowIncomingTrustline = true;

               service.setHolder();

               expect(service.flags.asfRequireDest).toBeFalse();
               expect(service.flags.asfRequireAuth).toBeFalse();
               expect(service.flags.asfDisallowXRP).toBeFalse();
               expect(service.flags.asfDisableMaster).toBeFalse();
               expect(service.flags.asfNoFreeze).toBeFalse();
               expect(service.flags.asfGlobalFreeze).toBeFalse();
               expect(service.flags.asfDefaultRipple).toBeFalse();
               expect(service.flags.asfDepositAuth).toBeFalse();
               expect(service.flags.asfAllowTrustLineClawback).toBeFalse();
               expect(service.flags.asfDisallowIncomingNFTokenOffer).toBeFalse();
               expect(service.flags.asfDisallowIncomingCheck).toBeFalse();
               expect(service.flags.asfDisallowIncomingPayChan).toBeFalse();
               expect(service.flags.asfDisallowIncomingTrustline).toBeFalse();
          });
     });

     describe('setExchanger', () => {
          it('should configure the exchanger flags', () => {
               service.setExchanger();

               expect(service.flags.asfRequireDest).toBeTrue();
               expect(service.flags.asfRequireAuth).toBeFalse();
               expect(service.flags.asfDisallowXRP).toBeFalse();
               expect(service.flags.asfDisableMaster).toBeFalse();
               expect(service.flags.asfNoFreeze).toBeFalse();
               expect(service.flags.asfGlobalFreeze).toBeFalse();
               expect(service.flags.asfDefaultRipple).toBeTrue();
               expect(service.flags.asfDepositAuth).toBeFalse();
               expect(service.flags.asfAuthorizedNFTokenMinter).toBeFalse();
               expect(service.flags.asfDisallowIncomingNFTokenOffer).toBeTrue();
               expect(service.flags.asfDisallowIncomingCheck).toBeFalse();
               expect(service.flags.asfDisallowIncomingPayChan).toBeTrue();
               expect(service.flags.asfDisallowIncomingTrustline).toBeFalse();
               expect(service.flags.asfAllowTrustLineClawback).toBeFalse();
               expect(service.flags.asfAllowTrustLineLocking).toBeFalse();
          });
     });

     describe('setIssuer', () => {
          it('should configure the issuer flags', () => {
               service.setIssuer();

               expect(service.flags.asfRequireDest).toBeFalse();
               expect(service.flags.asfRequireAuth).toBeFalse();
               expect(service.flags.asfDisallowXRP).toBeFalse();
               expect(service.flags.asfDisableMaster).toBeFalse();
               expect(service.flags.asfNoFreeze).toBeFalse();
               expect(service.flags.asfGlobalFreeze).toBeFalse();
               expect(service.flags.asfDefaultRipple).toBeTrue();
               expect(service.flags.asfDepositAuth).toBeFalse();
               expect(service.flags.asfAuthorizedNFTokenMinter).toBeFalse();
               expect(service.flags.asfDisallowIncomingNFTokenOffer).toBeTrue();
               expect(service.flags.asfDisallowIncomingCheck).toBeTrue();
               expect(service.flags.asfDisallowIncomingPayChan).toBeTrue();
               expect(service.flags.asfDisallowIncomingTrustline).toBeFalse();
               expect(service.flags.asfAllowTrustLineClawback).toBeTrue();
               expect(service.flags.asfAllowTrustLineLocking).toBeTrue();
          });
     });

     describe('getFlagNames', () => {
          it('should format a single flag name', () => {
               expect(service.getFlagNames([{ flagName: 'asfRequireDest' }])).toBe('Require Dest');
          });

          it('should format multiple flag names and join them with a separator', () => {
               expect(service.getFlagNames([{ flagName: 'asfRequireDest' }, { flagName: 'asfDefaultRipple' }])).toBe('Require Dest - Default Ripple');
          });

          it('should replace NFT with its abbreviation', () => {
               expect(service.getFlagNames([{ flagName: 'asfAuthorizedNFTokenMinter' }])).toBe('Authorized NFT Token Minter');
          });

          it('should replace XRP with its abbreviation', () => {
               expect(service.getFlagNames([{ flagName: 'asfDisallowXRP' }])).toBe('Disallow XRP');
          });

          it('should return an empty string for an empty list', () => {
               expect(service.getFlagNames([])).toBe('');
          });
     });

     describe('toggleFlag', () => {
          it('should turn a flag on and update the total', () => {
               service.flags.asfRequireDest = false;
               spyOn(service, 'updateFlagTotal');

               service.toggleFlag('asfRequireDest');

               expect(service.flags.asfRequireDest).toBeTrue();
               expect(service.updateFlagTotal).toHaveBeenCalled();
          });

          it('should turn a flag off and update the total', () => {
               service.flags.asfRequireDest = true;
               spyOn(service, 'updateFlagTotal');

               service.toggleFlag('asfRequireDest');

               expect(service.flags.asfRequireDest).toBeFalse();
               expect(service.updateFlagTotal).toHaveBeenCalled();
          });
     });

     describe('updateFlagTotal', () => {
          it('should update the numeric and hexadecimal flag totals', () => {
               service.flags.asfRequireDest = true;
               service.flags.asfDefaultRipple = true;

               service.updateFlagTotal();

               const expected = (1 << service.FLAG_VALUES.asfRequireDest) | (1 << service.FLAG_VALUES.asfDefaultRipple);

               expect(storeMock.setField).toHaveBeenCalledWith('totalFlagsValue', expected);
               expect(storeMock.setField).toHaveBeenCalledWith('totalFlagsHex', '0x' + expected.toString(16).toUpperCase().padStart(8, '0'));
          });

          it('should set both totals to zero when no flags are enabled', () => {
               service.updateFlagTotal();

               expect(storeMock.setField).toHaveBeenCalledWith('totalFlagsValue', 0);
               expect(storeMock.setField).toHaveBeenCalledWith('totalFlagsHex', '0x00000000');
          });

          it('should include all enabled flags in the bitwise total', () => {
               Object.keys(service.flags).forEach(key => {
                    service.flags[key as keyof typeof service.flags] = true;
               });

               service.updateFlagTotal();

               expect(storeMock.setField).toHaveBeenCalledWith('totalFlagsValue', jasmine.any(Number));
               expect(storeMock.setField).toHaveBeenCalledWith('totalFlagsHex', jasmine.any(String));
          });
     });

     describe('preventNegative', () => {
          it('should prevent the minus key', () => {
               const event = {
                    key: '-',
                    preventDefault: jasmine.createSpy('preventDefault'),
               } as any;

               service.preventNegative(event);

               expect(event.preventDefault).toHaveBeenCalled();
          });

          it('should prevent the e key', () => {
               const event = {
                    key: 'e',
                    preventDefault: jasmine.createSpy('preventDefault'),
               } as any;

               service.preventNegative(event);

               expect(event.preventDefault).toHaveBeenCalled();
          });

          it('should allow numeric keys', () => {
               const event = {
                    key: '5',
                    preventDefault: jasmine.createSpy('preventDefault'),
               } as any;

               service.preventNegative(event);

               expect(event.preventDefault).not.toHaveBeenCalled();
          });

          it('should allow other keys', () => {
               const event = {
                    key: 'Backspace',
                    preventDefault: jasmine.createSpy('preventDefault'),
               } as any;

               service.preventNegative(event);

               expect(event.preventDefault).not.toHaveBeenCalled();
          });
     });
});
