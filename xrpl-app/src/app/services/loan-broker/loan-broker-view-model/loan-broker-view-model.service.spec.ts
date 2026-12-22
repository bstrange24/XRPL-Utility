import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { LoanBrokerViewModelService } from './loan-broker-view-model.service';
import { LoanBrokerStoreService } from '../loan-broker-store/loan-broker-store.service';
import { LoanBrokerUtilService } from '../loan-broker-util/loan-broker-util.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { TransactionDropdownService } from '../../transaction-dropdown/transaction-dropdown.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';

describe('LoanBrokerViewModelService', () => {
     let service: LoanBrokerViewModelService;

     let loanBrokerStoreServiceMock: any;
     let loanBrokerUtilServiceMock: any;
     let walletManagerServiceMock: any;
     let txUiServiceMock: any;
     let transactionDropdownServiceMock: any;
     let utilsServiceMock: any;
     let txEnvironmentServiceMock: any;

     const mockWallet = {
          address: 'rTestWalletAddress1234567890',
          name: 'Test Wallet',
          classicAddress: 'rTestWalletAddress1234567890',
     };

     const buildService = () => {
          TestBed.resetTestingModule();
          TestBed.configureTestingModule({
               providers: [
                    LoanBrokerViewModelService,
                    { provide: LoanBrokerStoreService, useValue: loanBrokerStoreServiceMock },
                    { provide: LoanBrokerUtilService, useValue: loanBrokerUtilServiceMock },
                    { provide: WalletManagerService, useValue: walletManagerServiceMock },
                    { provide: TransactionUiService, useValue: txUiServiceMock },
                    { provide: TransactionDropdownService, useValue: transactionDropdownServiceMock },
                    { provide: UtilsService, useValue: utilsServiceMock },
                    { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
               ],
          });
          return TestBed.inject(LoanBrokerViewModelService);
     };

     beforeEach(() => {
          loanBrokerStoreServiceMock = {
               existingBrokers: signal([]),
               setField: jasmine.createSpy('setField'),
          };

          loanBrokerUtilServiceMock = {};

          walletManagerServiceMock = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue(mockWallet),
               wallets: signal([mockWallet]),
          };

          txUiServiceMock = {
               explorerUrl: signal('https://testnet.xrpl.org/'),
          };

          transactionDropdownServiceMock = {
               customDestinations: signal([]),
               allDestinations: jasmine.createSpy('allDestinations').and.returnValue(signal([])),
               destinationMap: jasmine.createSpy('destinationMap').and.returnValue(signal(new Map())),
               destinationItems: jasmine.createSpy('destinationItems').and.returnValue(signal([])),
               selectedDestinationItem: jasmine.createSpy('selectedDestinationItem').and.returnValue(signal(null)),
          };

          utilsServiceMock = {};
          txEnvironmentServiceMock = {};

          service = buildService();
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     // -------------------------
     // activeTab signal
     // -------------------------

     describe('activeTab', () => {
          it('should default to createBroker', () => {
               expect(service.activeTab()).toBe('createBroker');
          });

          it('should allow setting activeTab', () => {
               service.activeTab.set('modifyBroker');
               expect(service.activeTab()).toBe('modifyBroker');
          });
     });

     // -------------------------
     // destination signals
     // -------------------------

     describe('destination signals', () => {
          it('should default selectedDestinationAddress to empty string', () => {
               expect(service.selectedDestinationAddress()).toBe('');
          });

          it('should default selectedDestinationTag to null', () => {
               expect(service.selectedDestinationTag()).toBeNull();
          });

          it('should default destinationSearchQuery to empty string', () => {
               expect(service.destinationSearchQuery()).toBe('');
          });

          it('should allow setting selectedDestinationAddress', () => {
               service.selectedDestinationAddress.set('rDestination');
               expect(service.selectedDestinationAddress()).toBe('rDestination');
          });

          it('should allow setting selectedDestinationTag', () => {
               service.selectedDestinationTag.set(42);
               expect(service.selectedDestinationTag()).toBe(42);
          });

          it('should allow setting destinationSearchQuery', () => {
               service.destinationSearchQuery.set('search');
               expect(service.destinationSearchQuery()).toBe('search');
          });
     });

     // -------------------------
     // destination dropdown delegation
     // -------------------------

     describe('destination dropdown delegation', () => {
          it('should delegate destinationItems to transactionDropdownService', () => {
               const items = [{ id: 'rDest', display: 'Dest', secondary: 'Destination', isCurrentAccount: false }];
               transactionDropdownServiceMock.destinationItems.and.returnValue(signal(items));

               const fresh = buildService();
               expect(fresh.destinationItems()).toEqual(items);
          });

          it('should delegate selectedDestinationItem to transactionDropdownService', () => {
               const selectedItem = { id: 'rDest', display: 'Dest', secondary: 'Destination', isCurrentAccount: false };
               transactionDropdownServiceMock.selectedDestinationItem.and.returnValue(signal(selectedItem));

               const fresh = buildService();
               expect(fresh.selectedDestinationItem()).toEqual(selectedItem);
          });
     });

     // -------------------------
     // currentWalletData
     // -------------------------

     describe('currentWalletData', () => {
          it('should return null when no wallet is selected', () => {
               walletManagerServiceMock.getSelectedWallet.and.returnValue(null);

               const fresh = buildService();
               expect(fresh.currentWalletData()).toBeNull();
          });

          it('should return null when selected wallet has no address', () => {
               walletManagerServiceMock.getSelectedWallet.and.returnValue({ name: 'No Address' });

               const fresh = buildService();
               expect(fresh.currentWalletData()).toBeNull();
          });

          it('should return null when wallet is not found in wallets list', () => {
               walletManagerServiceMock.getSelectedWallet.and.returnValue({ address: 'rNotInList' });

               const fresh = buildService();
               expect(fresh.currentWalletData()).toBeNull();
          });

          it('should return address and name when wallet is found', () => {
               const data = service.currentWalletData();

               expect(data).not.toBeNull();
               expect(data?.address).toBe(mockWallet.address);
               expect(data?.name).toBe('Test Wallet');
          });

          it('should fall back to truncated address when wallet has no name', () => {
               const walletWithoutName = { address: 'rTestWalletAddress1234567890' };
               walletManagerServiceMock.getSelectedWallet.and.returnValue(walletWithoutName);
               walletManagerServiceMock.wallets = signal([walletWithoutName]);

               const fresh = buildService();
               const data = fresh.currentWalletData();

               expect(data?.name).toBe('rTestWallet...');
          });
     });

     // -------------------------
     // explorerLinks
     // -------------------------

     describe('explorerLinks', () => {
          it('should return null when activeTab is not createBroker', () => {
               service.activeTab.set('modifyBroker');
               expect(service.explorerLinks()).toBeNull();
          });

          it('should return null when there is no current wallet', () => {
               walletManagerServiceMock.getSelectedWallet.and.returnValue(null);

               const fresh = buildService();
               expect(fresh.explorerLinks()).toBeNull();
          });

          it('should return null when there are no existing brokers', () => {
               expect(service.explorerLinks()).toBeNull();
          });

          it('should return a "View Loan Brokers" link when wallet owns a broker', () => {
               loanBrokerStoreServiceMock.existingBrokers.set([{ isOwned: true }]);

               const fresh = buildService();
               const links = fresh.explorerLinks();

               expect(links).not.toBeNull();
               expect(links).toContain('View Loan Brokers');
               expect(links).toContain(`account/${mockWallet.address}/loanbrokers`);
               expect(links).toContain('https://testnet.xrpl.org/');
          });

          it('should return null when the only broker is participating (not owned)', () => {
               loanBrokerStoreServiceMock.existingBrokers.set([{ isOwned: false, isParticipating: true }]);

               const fresh = buildService();
               expect(fresh.explorerLinks()).toBeNull();
          });

          it('should return null when the only broker has isParticipating === true', () => {
               loanBrokerStoreServiceMock.existingBrokers.set([{ isOwned: true, isParticipating: true }]);

               const fresh = buildService();
               expect(fresh.explorerLinks()).toBeNull();
          });

          it('should treat isOwned === undefined as owned', () => {
               loanBrokerStoreServiceMock.existingBrokers.set([{}]);

               const fresh = buildService();
               expect(fresh.explorerLinks()).toContain('View Loan Brokers');
          });

          it('should include target="_blank" and rel="noopener" on the link', () => {
               loanBrokerStoreServiceMock.existingBrokers.set([{ isOwned: true }]);

               const fresh = buildService();
               const links = fresh.explorerLinks()!;

               expect(links).toContain('target="_blank"');
               expect(links).toContain('rel="noopener"');
          });
     });

     // -------------------------
     // infoData
     // -------------------------

     describe('infoData', () => {
          it('should return null when there is no current wallet', () => {
               walletManagerServiceMock.getSelectedWallet.and.returnValue(null);

               const fresh = buildService();
               expect(fresh.infoData()).toBeNull();
          });

          it('should return infoData with wallet name, broker counts, and active tab', () => {
               const info = service.infoData();

               expect(info).not.toBeNull();
               expect(info?.walletName).toBe('Test Wallet');
               expect(info?.brokerCount).toBe(0);
               expect(info?.ownedCount).toBe(0);
               expect(info?.participatingCount).toBe(0);
               expect(info?.brokersToShow).toEqual([]);
               expect(info?.activeTab).toBe('createBroker');
          });

          it('should count owned and participating brokers correctly', () => {
               loanBrokerStoreServiceMock.existingBrokers.set([
                    { isOwned: true, isParticipating: false },
                    { isOwned: false, isParticipating: true },
                    { isOwned: false, isParticipating: true },
                    { isOwned: true, isParticipating: false },
               ]);

               const fresh = buildService();
               const info = fresh.infoData();

               expect(info?.brokerCount).toBe(4);
               expect(info?.ownedCount).toBe(2);
               expect(info?.participatingCount).toBe(2);
          });

          it('should treat brokers with isParticipating === true as participating even if isOwned is true', () => {
               loanBrokerStoreServiceMock.existingBrokers.set([{ isOwned: true, isParticipating: true }]);

               const fresh = buildService();
               const info = fresh.infoData();

               expect(info?.ownedCount).toBe(0);
               expect(info?.participatingCount).toBe(1);
          });

          it('should treat isOwned === undefined as owned when isParticipating is not true', () => {
               loanBrokerStoreServiceMock.existingBrokers.set([{}]);

               const fresh = buildService();
               const info = fresh.infoData();

               expect(info?.ownedCount).toBe(1);
               expect(info?.participatingCount).toBe(0);
          });

          it('should reflect activeTab in infoData', () => {
               service.activeTab.set('modifyBroker');
               expect(service.infoData()?.activeTab).toBe('modifyBroker');
          });

          it('should include explorerLinks in infoData', () => {
               loanBrokerStoreServiceMock.existingBrokers.set([{ isOwned: true }]);

               const fresh = buildService();
               const info = fresh.infoData();

               expect(info?.links).toContain('View Loan Brokers');
          });

          it('should return all brokers in brokersToShow (getBrokersForTab returns brokers unfiltered)', () => {
               const brokers = [
                    { index: 'broker-1', isOwned: true },
                    { index: 'broker-2', isOwned: false, isParticipating: true },
               ] as any;
               loanBrokerStoreServiceMock.existingBrokers.set(brokers);

               const fresh = buildService();
               expect(fresh.infoData()?.brokersToShow).toEqual(brokers);
          });
     });

     // -------------------------
     // getBrokersForTab (private, accessed via bracket notation)
     // -------------------------

     describe('getBrokersForTab', () => {
          it('should return empty array when there is no current wallet', () => {
               walletManagerServiceMock.getSelectedWallet.and.returnValue(null);

               const fresh = buildService();
               const result = (fresh as any).getBrokersForTab([{ index: 'broker-1' }], 'createBroker');

               expect(result).toEqual([]);
          });

          it('should return all brokers unfiltered for createBroker (filter is commented out)', () => {
               const brokers = [
                    { index: 'broker-1', owner: 'rOther' },
                    { index: 'broker-2', owner: mockWallet.address },
               ] as any;

               const result = (service as any).getBrokersForTab(brokers, 'createBroker');
               expect(result).toEqual(brokers);
          });

          it('should return all brokers unfiltered for modifyBroker', () => {
               const brokers = [{ index: 'broker-1' }, { index: 'broker-2' }] as any;

               const result = (service as any).getBrokersForTab(brokers, 'modifyBroker');
               expect(result).toEqual(brokers);
          });

          it('should return all brokers for any other tab (default branch)', () => {
               const brokers = [{ index: 'broker-1' }] as any;

               const result = (service as any).getBrokersForTab(brokers, 'deleteBroker');
               expect(result).toEqual(brokers);
          });
     });
});
