import { TestBed } from '@angular/core/testing';
import { AccountConfiguratorViewModelService } from './account-configurator-view-model.service';
import { AccountConfiguratorStoreService } from '../account-configurator-store/account-configurator-store.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { StorageService } from '../../shared/local-storage/storage.service';
import { ACCOUNT_CONFIG_ACTIONS } from '../../../components/account-configurator/constants/account-configurator.types';
import { FLAG_LABELS } from '../../../components/account-configurator/constants/account-configurator.flags';

describe('AccountConfiguratorViewModelService', () => {
     let service: AccountConfiguratorViewModelService;
     let accountConfiguratorStoreServiceMock: any;
     let walletManagerMock: any;
     let storageServiceMock: any;

     const mockWallet = {
          address: 'rTestWallet',
          classicAddress: 'rTestWallet',
          name: 'Test Wallet',
     };

     const mockAccountInfo = {
          result: {
               account_data: {
                    Sequence: 100,
                    RegularKey: 'rRegularKey',
                    TickSize: 10,
                    TransferRate: 100000000000,
                    Domain: 'example.com',
                    nfTokenMinterAddress: 'rNFTMinter',
               },
               account_flags: {
                    requireDest: true,
                    requireAuth: false,
                    disallowXRP: true,
                    disableMasterKey: false,
                    noFreeze: true,
                    globalFreeze: false,
                    defaultRipple: true,
                    depositAuth: false,
                    authorizedNFTokenMinter: false,
                    disallowIncomingNFTokenOffer: false,
                    disallowIncomingCheck: false,
                    disallowIncomingPayChan: false,
                    disallowIncomingTrustline: false,
                    allowTrustLineClawback: true,
                    allowTrustLineLocking: false,
               },
          },
     };

     const emptyAccountInfo = {
          result: {
               account_data: {},
               account_flags: {},
          },
     };

     beforeEach(() => {
          accountConfiguratorStoreServiceMock = {
               depositAuthEnabled: jasmine.createSpy('depositAuthEnabled').and.returnValue(false),
               depositAuthAddresses: jasmine.createSpy('depositAuthAddresses').and.returnValue([]),
               isMessageKey: jasmine.createSpy('isMessageKey').and.returnValue(false),
          };

          walletManagerMock = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue(mockWallet),
          };

          storageServiceMock = {
               get: jasmine.createSpy('get').and.returnValue([]),
          };

          TestBed.configureTestingModule({
               providers: [AccountConfiguratorViewModelService, { provide: AccountConfiguratorStoreService, useValue: accountConfiguratorStoreServiceMock }, { provide: WalletManagerService, useValue: walletManagerMock }, { provide: StorageService, useValue: storageServiceMock }],
          });

          service = TestBed.inject(AccountConfiguratorViewModelService);
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     describe('activeTab', () => {
          it('should default to MODIFY_ACCOUNT_FLAGS', () => {
               expect(service.activeTab()).toBe(ACCOUNT_CONFIG_ACTIONS.MODIFY_ACCOUNT_FLAGS);
          });

          it('should allow changing the active tab', () => {
               service.activeTab.set(ACCOUNT_CONFIG_ACTIONS.MODIFY_DEPOSIT_AUTH);

               expect(service.activeTab()).toBe(ACCOUNT_CONFIG_ACTIONS.MODIFY_DEPOSIT_AUTH);
          });
     });

     describe('accountInfo', () => {
          it('should initially be null', () => {
               expect(service.accountInfo()).toBeNull();
          });

          it('should allow setting account information', () => {
               service.accountInfo.set(mockAccountInfo);

               expect(service.accountInfo()).toEqual(mockAccountInfo);
          });
     });

     describe('enabledFlagLabels', () => {
          it('should return an empty array when accountInfo is null', () => {
               service.accountInfo.set(null);

               expect(service.enabledFlagLabels()).toEqual([]);
          });

          it('should return an empty array when account_flags is missing', () => {
               service.accountInfo.set({ result: { account_data: {} } });

               expect(service.enabledFlagLabels()).toEqual([]);
          });

          it('should return labels only for flags whose values are exactly true', () => {
               service.accountInfo.set({
                    result: {
                         account_flags: {
                              requireDest: true,
                              requireAuth: false,
                              customFlag: true,
                              anotherFlag: 1,
                         },
                    },
               });

               const labels = service.enabledFlagLabels();

               expect(labels).toEqual([FLAG_LABELS['requireDest'] || 'requireDest', 'customFlag']);
          });

          it('should use FLAG_LABELS for known flags', () => {
               const knownKey = Object.keys(FLAG_LABELS)[0];

               service.accountInfo.set({
                    result: {
                         account_flags: {
                              [knownKey]: true,
                         },
                    },
               });

               expect(service.enabledFlagLabels()).toContain(FLAG_LABELS[knownKey]);
          });

          it('should use the original flag key when no label exists', () => {
               service.accountInfo.set({
                    result: {
                         account_flags: {
                              unknownFlag: true,
                         },
                    },
               });

               expect(service.enabledFlagLabels()).toEqual(['unknownFlag']);
          });

          it('should recompute when accountInfo changes', () => {
               service.accountInfo.set({
                    result: {
                         account_flags: {
                              firstFlag: true,
                         },
                    },
               });

               expect(service.enabledFlagLabels()).toEqual(['firstFlag']);

               service.accountInfo.set({
                    result: {
                         account_flags: {
                              secondFlag: true,
                         },
                    },
               });

               expect(service.enabledFlagLabels()).toEqual(['secondFlag']);
          });
     });

     describe('infoData', () => {
          beforeEach(() => {
               service.accountInfo.set(mockAccountInfo);
          });

          it('should return null when no wallet is selected', () => {
               walletManagerMock.getSelectedWallet.and.returnValue(null);

               expect(service.infoData()).toBeNull();
          });

          it('should return null when the selected wallet has no address', () => {
               walletManagerMock.getSelectedWallet.and.returnValue({
                    classicAddress: 'rTestWallet',
               });

               expect(service.infoData()).toBeNull();
          });

          it('should return null when accountInfo is null', () => {
               service.accountInfo.set(null);

               expect(service.infoData()).toBeNull();
          });

          it('should return null when accountInfo is undefined', () => {
               service.accountInfo.set(undefined);

               expect(service.infoData()).toBeNull();
          });

          it('should return the wallet name and special configuration summary', () => {
               const result = service.infoData();

               expect(result).toBeTruthy();
               expect(result?.walletName).toBe('Test Wallet');
               expect(result?.hasSpecialConfig).toBeTrue();
               expect(result?.totalItems).toBeGreaterThan(0);
          });

          it('should use selected when the wallet has no name', () => {
               walletManagerMock.getSelectedWallet.and.returnValue({
                    address: 'rTestWallet',
                    classicAddress: 'rTestWallet',
               });

               expect(service.infoData()?.walletName).toBe('selected');
          });

          it('should include multi-signing configured when master key is enabled', () => {
               storageServiceMock.get.and.returnValue([{ Account: 'rSigner1' }]);

               const result = service.infoData();

               expect(result?.configItems).toContain(
                    jasmine.objectContaining({
                         id: 'rTestWallet-multi-signing',
                         text: 'Multi-signing configured',
                         isIrreversible: false,
                    })
               );
          });

          it('should not include multi-signing when there are no stored signer entries', () => {
               storageServiceMock.get.and.returnValue([]);

               const result = service.infoData();

               expect(result?.configItems.some(item => item.text.includes('Multi-signing'))).toBeFalse();
          });

          it('should include multi-signing enabled when master key is disabled and signer entries exist', () => {
               service.accountInfo.set({
                    ...mockAccountInfo,
                    result: {
                         ...mockAccountInfo.result,
                         account_flags: {
                              ...mockAccountInfo.result.account_flags,
                              disableMasterKey: true,
                         },
                    },
               });

               storageServiceMock.get.and.returnValue([{ Account: 'rSigner1' }]);

               const result = service.infoData();

               expect(result?.configItems).toContain(
                    jasmine.objectContaining({
                         text: 'Multi-signing enabled',
                         isIrreversible: true,
                    })
               );
          });

          it('should include master key disabled as irreversible', () => {
               service.accountInfo.set({
                    ...mockAccountInfo,
                    result: {
                         ...mockAccountInfo.result,
                         account_flags: {
                              ...mockAccountInfo.result.account_flags,
                              disableMasterKey: true,
                         },
                    },
               });

               const result = service.infoData();

               expect(result?.configItems).toContain(
                    jasmine.objectContaining({
                         id: 'rTestWallet-master-key-disabled',
                         text: 'Master key permanently disabled',
                         isIrreversible: true,
                    })
               );
          });

          it('should include regular key when master key is enabled', () => {
               const result = service.infoData();

               expect(result?.configItems).toContain(
                    jasmine.objectContaining({
                         id: 'rTestWallet-regular-key',
                         text: 'Regular Key configured',
                         isIrreversible: false,
                    })
               );
          });

          it('should include regular key when master key is disabled', () => {
               service.accountInfo.set({
                    ...mockAccountInfo,
                    result: {
                         ...mockAccountInfo.result,
                         account_flags: {
                              ...mockAccountInfo.result.account_flags,
                              disableMasterKey: true,
                         },
                    },
               });

               const result = service.infoData();

               expect(result?.configItems).toContain(
                    jasmine.objectContaining({
                         text: 'Regular Key configured',
                         isIrreversible: false,
                    })
               );
          });

          it('should not include regular key when RegularKey is absent', () => {
               service.accountInfo.set({
                    result: {
                         account_data: {},
                         account_flags: {},
                    },
               });

               const result = service.infoData();

               expect(result?.configItems.some(item => item.text === 'Regular Key configured')).toBeFalse();
          });

          it('should include deposit authorization without a preauthorized account count', () => {
               accountConfiguratorStoreServiceMock.depositAuthEnabled.and.returnValue(true);
               accountConfiguratorStoreServiceMock.depositAuthAddresses.and.returnValue([]);

               const result = service.infoData();

               expect(result?.configItems).toContain(
                    jasmine.objectContaining({
                         id: 'rTestWallet-deposit-auth',
                         text: 'Deposit Authorization enabled',
                         isIrreversible: false,
                    })
               );
          });

          it('should include singular preauthorized account count', () => {
               accountConfiguratorStoreServiceMock.depositAuthEnabled.and.returnValue(true);
               accountConfiguratorStoreServiceMock.depositAuthAddresses.and.returnValue([{ account: 'rAddress1' }, { account: '' }]);

               const result = service.infoData();

               expect(result?.configItems).toContain(
                    jasmine.objectContaining({
                         text: 'Deposit Authorization enabled (1 preauthorized account)',
                    })
               );
          });

          it('should include plural preauthorized account count', () => {
               accountConfiguratorStoreServiceMock.depositAuthEnabled.and.returnValue(true);
               accountConfiguratorStoreServiceMock.depositAuthAddresses.and.returnValue([{ account: 'rAddress1' }, { account: 'rAddress2' }, { account: '' }]);

               const result = service.infoData();

               expect(result?.configItems).toContain(
                    jasmine.objectContaining({
                         text: 'Deposit Authorization enabled (2 preauthorized accounts)',
                    })
               );
          });

          it('should not include deposit authorization when disabled', () => {
               accountConfiguratorStoreServiceMock.depositAuthEnabled.and.returnValue(false);

               const result = service.infoData();

               expect(result?.configItems.some(item => item.text.includes('Deposit Authorization'))).toBeFalse();
          });

          it('should include Tick Size when configured', () => {
               expect(service.infoData()?.configItems).toContain(
                    jasmine.objectContaining({
                         id: 'rTestWallet-tick-size',
                         text: 'Tick Size configured',
                    })
               );
          });

          it('should include Transfer Rate when configured', () => {
               expect(service.infoData()?.configItems).toContain(
                    jasmine.objectContaining({
                         id: 'rTestWallet-transfer-rate',
                         text: 'Transfer Rate configured',
                    })
               );
          });

          it('should include Domain when configured', () => {
               expect(service.infoData()?.configItems).toContain(
                    jasmine.objectContaining({
                         id: 'rTestWallet-domain',
                         text: 'Domain configured',
                    })
               );
          });

          it('should include NFT Minter when configured', () => {
               expect(service.infoData()?.configItems).toContain(
                    jasmine.objectContaining({
                         id: 'rTestWallet-nft-minter',
                         text: 'NFT Minter configured',
                    })
               );
          });

          it('should include Message Key when enabled in the store', () => {
               accountConfiguratorStoreServiceMock.isMessageKey.and.returnValue(true);

               expect(service.infoData()?.configItems).toContain(
                    jasmine.objectContaining({
                         id: 'rTestWallet-message-key',
                         text: 'Message Key configured',
                    })
               );
          });

          it('should not include Message Key when disabled', () => {
               accountConfiguratorStoreServiceMock.isMessageKey.and.returnValue(false);

               expect(service.infoData()?.configItems.some(item => item.text === 'Message Key configured')).toBeFalse();
          });

          it('should not include account features when their values are falsy', () => {
               service.accountInfo.set({
                    result: {
                         account_data: {
                              TickSize: 0,
                              TransferRate: 0,
                              Domain: '',
                              nfTokenMinterAddress: '',
                         },
                         account_flags: {},
                    },
               });

               const result = service.infoData();

               expect(result?.configItems.some(item => ['Tick Size configured', 'Transfer Rate configured', 'Domain configured', 'NFT Minter configured'].includes(item.text))).toBeFalse();
          });

          it('should mark No Freeze as irreversible', () => {
               service.accountInfo.set({
                    result: {
                         account_data: {},
                         account_flags: { noFreeze: true },
                    },
               });

               const result = service.infoData();
               const item = result?.configItems.find(configItem => configItem.text === 'No Freeze');

               expect(item?.isIrreversible).toBeTrue();
          });

          it('should mark Clawback as irreversible when its label is present', () => {
               service.accountInfo.set({
                    result: {
                         account_data: {},
                         account_flags: { clawback: true },
                    },
               });

               const result = service.infoData();
               const item = result?.configItems.find(configItem => configItem.text === 'Clawback');

               if (FLAG_LABELS['clawback'] === 'Clawback') {
                    expect(item?.isIrreversible).toBeTrue();
               }
          });

          it('should mark Allow Trust Line Clawback as irreversible', () => {
               service.accountInfo.set({
                    result: {
                         account_data: {},
                         account_flags: { allowTrustLineClawback: true },
                    },
               });

               const result = service.infoData();
               const item = result?.configItems.find(configItem => configItem.text === (FLAG_LABELS['allowTrustLineClawback'] || 'Allow Trust Line Clawback'));

               if (FLAG_LABELS['allowTrustLineClawback'] === 'Allow Trust Line Clawback') {
                    expect(item?.isIrreversible).toBeTrue();
               }
          });

          it('should mark ordinary enabled flags as reversible', () => {
               service.accountInfo.set({
                    result: {
                         account_data: {},
                         account_flags: { requireDest: true },
                    },
               });

               const result = service.infoData();
               const item = result?.configItems.find(configItem => configItem.text === (FLAG_LABELS['requireDest'] || 'requireDest'));

               expect(item?.isIrreversible).toBeFalse();
          });

          it('should generate an irreversible message for one irreversible item', () => {
               service.accountInfo.set({
                    result: {
                         account_data: {},
                         account_flags: { noFreeze: true },
                    },
               });

               expect(service.infoData()?.irreversibleMessage).toContain('Irreversible setting enabled:');
          });

          it('should generate an irreversible message for multiple irreversible items', () => {
               service.accountInfo.set({
                    result: {
                         account_data: {},
                         account_flags: {
                              noFreeze: true,
                              allowTrustLineClawback: true,
                         },
                    },
               });

               const result = service.infoData();

               expect(result?.irreversibleMessage).toContain('Irreversible settings enabled:');
               expect(result?.irreversibleMessage).toContain('No Freeze');
          });

          it('should return null irreversibleMessage when there are no irreversible items', () => {
               service.accountInfo.set({
                    result: {
                         account_data: {},
                         account_flags: {
                              requireDest: true,
                         },
                    },
               });

               expect(service.infoData()?.irreversibleMessage).toBeNull();
          });

          it('should return the default summary when there is no special configuration', () => {
               service.accountInfo.set(emptyAccountInfo);

               const result = service.infoData();

               expect(result?.summaryMessage).toContain('no special account configuration');
               expect(result?.hasSpecialConfig).toBeFalse();
               expect(result?.totalItems).toBe(0);
               expect(result?.hasIrreversible).toBeFalse();
               expect(result?.configItems).toEqual([]);
          });

          it('should use singular item wording for one configuration item', () => {
               service.accountInfo.set({
                    result: {
                         account_data: {
                              TickSize: 10,
                         },
                         account_flags: {},
                    },
               });

               expect(service.infoData()?.summaryMessage).toContain('(1 item).');
          });

          it('should use plural item wording for multiple configuration items', () => {
               const result = service.infoData();

               expect(result?.summaryMessage).toContain('items).');
          });

          it('should set hasIrreversible when an irreversible item exists', () => {
               service.accountInfo.set({
                    result: {
                         account_data: {},
                         account_flags: {
                              noFreeze: true,
                         },
                    },
               });

               expect(service.infoData()?.hasIrreversible).toBeTrue();
          });

          it('should set hasIrreversible to false when no irreversible item exists', () => {
               service.accountInfo.set({
                    result: {
                         account_data: {},
                         account_flags: {
                              requireDest: true,
                         },
                    },
               });

               expect(service.infoData()?.hasIrreversible).toBeFalse();
          });

          it('should retrieve signer entries using the selected wallet classic address', () => {
               service.infoData();

               expect(storageServiceMock.get).toHaveBeenCalledWith('rTestWalletsignerEntries');
          });

          it('should recompute infoData when account information changes', () => {
               expect(service.infoData()?.totalItems).toBeGreaterThan(0);

               service.accountInfo.set(emptyAccountInfo);

               expect(service.infoData()?.totalItems).toBe(0);
          });

          it('should recompute infoData when store values change', () => {
               service.accountInfo.set(emptyAccountInfo);

               expect(service.infoData()?.totalItems).toBe(0);

               accountConfiguratorStoreServiceMock.isMessageKey.and.returnValue(true);

               expect(service.infoData()?.configItems).toContain(
                    jasmine.objectContaining({
                         text: 'Message Key configured',
                    })
               );
          });
     });

     describe('getEnabledFlagsCount', () => {
          it('should return zero when accountInfo is null', () => {
               service.accountInfo.set(null);

               expect(service.getEnabledFlagsCount()).toBe(0);
          });

          it('should return zero when account_flags is missing', () => {
               service.accountInfo.set({ result: {} });

               expect(service.getEnabledFlagsCount()).toBe(0);
          });

          it('should count only flags whose values are exactly true', () => {
               service.accountInfo.set({
                    result: {
                         account_flags: {
                              first: true,
                              second: false,
                              third: true,
                              fourth: 1,
                         },
                    },
               });

               expect(service.getEnabledFlagsCount()).toBe(2);
          });

          it('should return the number of enabled flags from mock account information', () => {
               service.accountInfo.set(mockAccountInfo);

               expect(service.getEnabledFlagsCount()).toBe(4);
          });
     });

     describe('getEnabledFlags', () => {
          it('should return an empty array when accountInfo is null', () => {
               service.accountInfo.set(null);

               expect(service.getEnabledFlags()).toEqual([]);
          });

          it('should return an empty array when account_flags is missing', () => {
               service.accountInfo.set({ result: {} });

               expect(service.getEnabledFlags()).toEqual([]);
          });

          it('should return labels for enabled flags only', () => {
               service.accountInfo.set({
                    result: {
                         account_flags: {
                              requireDest: true,
                              requireAuth: false,
                              disallowXRP: true,
                         },
                    },
               });

               expect(service.getEnabledFlags()).toEqual([{ label: FLAG_LABELS['requireDest'] || 'requireDest' }, { label: FLAG_LABELS['disallowXRP'] || 'disallowXRP' }]);
          });

          it('should use the original key when a flag has no label', () => {
               service.accountInfo.set({
                    result: {
                         account_flags: {
                              unknownFlag: true,
                         },
                    },
               });

               expect(service.getEnabledFlags()).toEqual([{ label: 'unknownFlag' }]);
          });

          it('should return an empty array when no flags are enabled', () => {
               service.accountInfo.set({
                    result: {
                         account_flags: {
                              requireDest: false,
                              requireAuth: false,
                         },
                    },
               });

               expect(service.getEnabledFlags()).toEqual([]);
          });
     });
});
