import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { LoanStoreService } from '../loan-store/loan-store.service';
import { LoanUtilService } from '../loan-util/loan-util.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { TransactionDropdownService } from '../../transaction-dropdown/transaction-dropdown.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { TxEnvironmentService } from '../../transaction-environment/tx-environment.service';
import { LoanViewModelService } from '../loan-view-model/loan-view-model.service';

describe('LoanViewModelService', () => {
     let service: LoanViewModelService;

     let loanStoreServiceMock: any;
     let loanUtilServiceMock: any;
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

     beforeEach(() => {
          loanStoreServiceMock = {
               existingLoans: signal([]),
               setField: jasmine.createSpy('setField'),
          };

          loanUtilServiceMock = {};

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

          TestBed.configureTestingModule({
               providers: [
                    LoanViewModelService,
                    { provide: LoanStoreService, useValue: loanStoreServiceMock },
                    { provide: LoanUtilService, useValue: loanUtilServiceMock },
                    { provide: WalletManagerService, useValue: walletManagerServiceMock },
                    { provide: TransactionUiService, useValue: txUiServiceMock },
                    { provide: TransactionDropdownService, useValue: transactionDropdownServiceMock },
                    { provide: UtilsService, useValue: utilsServiceMock },
                    { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
               ],
          });

          service = TestBed.inject(LoanViewModelService);
     });

     it('should be created', () => {
          expect(service).toBeTruthy();
     });

     // -------------------------
     // activeTab signal
     // -------------------------

     describe('activeTab', () => {
          it('should default to createLoan', () => {
               expect(service.activeTab()).toBe('createLoan');
          });

          it('should allow setting activeTab', () => {
               service.activeTab.set('payLoan');
               expect(service.activeTab()).toBe('payLoan');
          });
     });

     // -------------------------
     // selectedDestinationAddress / destinationSearchQuery
     // -------------------------

     describe('destination signals', () => {
          it('should default selectedDestinationAddress to empty string', () => {
               expect(service.selectedDestinationAddress()).toBe('');
          });

          it('should default destinationSearchQuery to empty string', () => {
               expect(service.destinationSearchQuery()).toBe('');
          });

          it('should allow setting selectedDestinationAddress', () => {
               service.selectedDestinationAddress.set('rDestination');
               expect(service.selectedDestinationAddress()).toBe('rDestination');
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

               // Re-instantiate so the computed picks up the new signal
               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [
                         LoanViewModelService,
                         { provide: LoanStoreService, useValue: loanStoreServiceMock },
                         { provide: LoanUtilService, useValue: loanUtilServiceMock },
                         { provide: WalletManagerService, useValue: walletManagerServiceMock },
                         { provide: TransactionUiService, useValue: txUiServiceMock },
                         { provide: TransactionDropdownService, useValue: transactionDropdownServiceMock },
                         { provide: UtilsService, useValue: utilsServiceMock },
                         { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    ],
               });
               const freshService = TestBed.inject(LoanViewModelService);

               expect(freshService.destinationItems()).toEqual(items);
          });

          it('should delegate selectedDestinationItem to transactionDropdownService', () => {
               const selectedItem = { id: 'rDest', display: 'Dest', secondary: 'Destination', isCurrentAccount: false };
               transactionDropdownServiceMock.selectedDestinationItem.and.returnValue(signal(selectedItem));

               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [
                         LoanViewModelService,
                         { provide: LoanStoreService, useValue: loanStoreServiceMock },
                         { provide: LoanUtilService, useValue: loanUtilServiceMock },
                         { provide: WalletManagerService, useValue: walletManagerServiceMock },
                         { provide: TransactionUiService, useValue: txUiServiceMock },
                         { provide: TransactionDropdownService, useValue: transactionDropdownServiceMock },
                         { provide: UtilsService, useValue: utilsServiceMock },
                         { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    ],
               });
               const freshService = TestBed.inject(LoanViewModelService);

               expect(freshService.selectedDestinationItem()).toEqual(selectedItem);
          });
     });

     // -------------------------
     // currentWalletData
     // -------------------------

     describe('currentWalletData', () => {
          it('should return null when no wallet is selected', () => {
               walletManagerServiceMock.getSelectedWallet.and.returnValue(null);
               expect(service.currentWalletData()).toBeNull();
          });

          it('should return null when selected wallet has no address', () => {
               walletManagerServiceMock.getSelectedWallet.and.returnValue({ name: 'No Address' });
               expect(service.currentWalletData()).toBeNull();
          });

          it('should return null when wallet is not found in wallets list', () => {
               walletManagerServiceMock.getSelectedWallet.and.returnValue({ address: 'rNotInList' });
               walletManagerServiceMock.wallets = signal([mockWallet]);
               expect(service.currentWalletData()).toBeNull();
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

               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [
                         LoanViewModelService,
                         { provide: LoanStoreService, useValue: loanStoreServiceMock },
                         { provide: LoanUtilService, useValue: loanUtilServiceMock },
                         { provide: WalletManagerService, useValue: walletManagerServiceMock },
                         { provide: TransactionUiService, useValue: txUiServiceMock },
                         { provide: TransactionDropdownService, useValue: transactionDropdownServiceMock },
                         { provide: UtilsService, useValue: utilsServiceMock },
                         { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    ],
               });
               const freshService = TestBed.inject(LoanViewModelService);

               const data = freshService.currentWalletData();
               expect(data?.name).toBe('rTestWallet...');
          });
     });

     // -------------------------
     // explorerLinks
     // -------------------------

     describe('explorerLinks', () => {
          it('should return null when activeTab is not createLoan', () => {
               service.activeTab.set('payLoan');
               expect(service.explorerLinks()).toBeNull();
          });

          it('should return null when there is no current wallet', () => {
               walletManagerServiceMock.getSelectedWallet.and.returnValue(null);
               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [
                         LoanViewModelService,
                         { provide: LoanStoreService, useValue: loanStoreServiceMock },
                         { provide: LoanUtilService, useValue: loanUtilServiceMock },
                         { provide: WalletManagerService, useValue: walletManagerServiceMock },
                         { provide: TransactionUiService, useValue: txUiServiceMock },
                         { provide: TransactionDropdownService, useValue: transactionDropdownServiceMock },
                         { provide: UtilsService, useValue: utilsServiceMock },
                         { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    ],
               });
               const freshService = TestBed.inject(LoanViewModelService);

               expect(freshService.explorerLinks()).toBeNull();
          });

          it('should return null when there are no existing loans', () => {
               expect(service.explorerLinks()).toBeNull();
          });

          it('should return a "View Loans" link when there are existing loans and tab is createLoan', () => {
               loanStoreServiceMock.existingLoans.set([{ index: 'loan-1' }]);

               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [
                         LoanViewModelService,
                         { provide: LoanStoreService, useValue: loanStoreServiceMock },
                         { provide: LoanUtilService, useValue: loanUtilServiceMock },
                         { provide: WalletManagerService, useValue: walletManagerServiceMock },
                         { provide: TransactionUiService, useValue: txUiServiceMock },
                         { provide: TransactionDropdownService, useValue: transactionDropdownServiceMock },
                         { provide: UtilsService, useValue: utilsServiceMock },
                         { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    ],
               });
               const freshService = TestBed.inject(LoanViewModelService);

               const links = freshService.explorerLinks();
               expect(links).not.toBeNull();
               expect(links).toContain('View Loans');
               expect(links).toContain(`account/${mockWallet.address}/objects`);
               expect(links).toContain('https://testnet.xrpl.org/');
          });

          it('should include target="_blank" and rel="noopener" on the link', () => {
               loanStoreServiceMock.existingLoans.set([{ index: 'loan-1' }]);

               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [
                         LoanViewModelService,
                         { provide: LoanStoreService, useValue: loanStoreServiceMock },
                         { provide: LoanUtilService, useValue: loanUtilServiceMock },
                         { provide: WalletManagerService, useValue: walletManagerServiceMock },
                         { provide: TransactionUiService, useValue: txUiServiceMock },
                         { provide: TransactionDropdownService, useValue: transactionDropdownServiceMock },
                         { provide: UtilsService, useValue: utilsServiceMock },
                         { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    ],
               });
               const freshService = TestBed.inject(LoanViewModelService);

               const links = freshService.explorerLinks()!;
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

               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [
                         LoanViewModelService,
                         { provide: LoanStoreService, useValue: loanStoreServiceMock },
                         { provide: LoanUtilService, useValue: loanUtilServiceMock },
                         { provide: WalletManagerService, useValue: walletManagerServiceMock },
                         { provide: TransactionUiService, useValue: txUiServiceMock },
                         { provide: TransactionDropdownService, useValue: transactionDropdownServiceMock },
                         { provide: UtilsService, useValue: utilsServiceMock },
                         { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    ],
               });
               const freshService = TestBed.inject(LoanViewModelService);

               expect(freshService.infoData()).toBeNull();
          });

          it('should return infoData with wallet name, loan count, and active tab', () => {
               const info = service.infoData();

               expect(info).not.toBeNull();
               expect(info?.walletName).toBe('Test Wallet');
               expect(info?.loanCount).toBe(0);
               expect(info?.loansToShow).toEqual([]);
               expect(info?.activeTab).toBe('createLoan');
          });

          it('should reflect existingLoans length in loanCount', () => {
               loanStoreServiceMock.existingLoans.set([{ index: 'loan-1' }, { index: 'loan-2' }]);

               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [
                         LoanViewModelService,
                         { provide: LoanStoreService, useValue: loanStoreServiceMock },
                         { provide: LoanUtilService, useValue: loanUtilServiceMock },
                         { provide: WalletManagerService, useValue: walletManagerServiceMock },
                         { provide: TransactionUiService, useValue: txUiServiceMock },
                         { provide: TransactionDropdownService, useValue: transactionDropdownServiceMock },
                         { provide: UtilsService, useValue: utilsServiceMock },
                         { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    ],
               });
               const freshService = TestBed.inject(LoanViewModelService);

               expect(freshService.infoData()?.loanCount).toBe(2);
          });

          it('should return all existing loans in loansToShow (getLoansForTab returns loans unfiltered)', () => {
               const loans = [{ index: 'loan-1' }, { index: 'loan-2' }, { index: 'loan-3' }] as any;
               loanStoreServiceMock.existingLoans.set(loans);

               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [
                         LoanViewModelService,
                         { provide: LoanStoreService, useValue: loanStoreServiceMock },
                         { provide: LoanUtilService, useValue: loanUtilServiceMock },
                         { provide: WalletManagerService, useValue: walletManagerServiceMock },
                         { provide: TransactionUiService, useValue: txUiServiceMock },
                         { provide: TransactionDropdownService, useValue: transactionDropdownServiceMock },
                         { provide: UtilsService, useValue: utilsServiceMock },
                         { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    ],
               });
               const freshService = TestBed.inject(LoanViewModelService);

               expect(freshService.infoData()?.loansToShow).toEqual(loans);
          });

          it('should reflect the activeTab in infoData', () => {
               service.activeTab.set('deleteLoan');
               expect(service.infoData()?.activeTab).toBe('deleteLoan');
          });

          it('should include explorerLinks in infoData', () => {
               loanStoreServiceMock.existingLoans.set([{ index: 'loan-1' }]);

               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [
                         LoanViewModelService,
                         { provide: LoanStoreService, useValue: loanStoreServiceMock },
                         { provide: LoanUtilService, useValue: loanUtilServiceMock },
                         { provide: WalletManagerService, useValue: walletManagerServiceMock },
                         { provide: TransactionUiService, useValue: txUiServiceMock },
                         { provide: TransactionDropdownService, useValue: transactionDropdownServiceMock },
                         { provide: UtilsService, useValue: utilsServiceMock },
                         { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    ],
               });
               const freshService = TestBed.inject(LoanViewModelService);

               const info = freshService.infoData();
               expect(info?.links).toContain('View Loans');
          });
     });

     // -------------------------
     // getLoansForTab (private, accessed via bracket notation)
     // -------------------------

     describe('getLoansForTab', () => {
          it('should return empty array when there is no current wallet', () => {
               walletManagerServiceMock.getSelectedWallet.and.returnValue(null);

               TestBed.resetTestingModule();
               TestBed.configureTestingModule({
                    providers: [
                         LoanViewModelService,
                         { provide: LoanStoreService, useValue: loanStoreServiceMock },
                         { provide: LoanUtilService, useValue: loanUtilServiceMock },
                         { provide: WalletManagerService, useValue: walletManagerServiceMock },
                         { provide: TransactionUiService, useValue: txUiServiceMock },
                         { provide: TransactionDropdownService, useValue: transactionDropdownServiceMock },
                         { provide: UtilsService, useValue: utilsServiceMock },
                         { provide: TxEnvironmentService, useValue: txEnvironmentServiceMock },
                    ],
               });
               const freshService = TestBed.inject(LoanViewModelService);

               const result = (freshService as any).getLoansForTab([{ index: 'loan-1' }], 'createLoan');
               expect(result).toEqual([]);
          });

          it('should return all loans unfiltered for any tab (filter is commented out)', () => {
               const loans = [
                    { index: 'loan-1', owner: 'rOther', Account: 'rOther' },
                    { index: 'loan-2', owner: mockWallet.address, Account: mockWallet.address },
               ] as any;

               const result = (service as any).getLoansForTab(loans, 'createLoan');
               expect(result).toEqual(loans);
          });

          it('should return all loans for payLoan tab as well', () => {
               const loans = [{ index: 'loan-1' }, { index: 'loan-2' }] as any;
               const result = (service as any).getLoansForTab(loans, 'payLoan');
               expect(result).toEqual(loans);
          });
     });
});
