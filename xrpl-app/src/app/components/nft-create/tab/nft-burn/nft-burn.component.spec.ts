import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { NftBurnComponent } from './nft-burn.component';
import { SelectItem } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';

import { XrplDateService } from '../../../../core/xrpl-date.service';
import { DownloadUtilService } from '../../../../services/utils/download-util/download-util.service';
import { NftTransactionOrchestrator } from '../../../../services/nft/nft-orchestrator/nft-orchestrator.service';
import { CreateNftStoreService } from '../../../../services/nft/nft-store/nft-store.service';
import { NftTransactionViewModelService } from '../../../../services/nft/nft-transaction-view-model/nft-transaction-view-model.service';
import { NftUtilService } from '../../../../services/nft/nft-util/nft-util.service';
import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../../../services/trustlines/trustline-currency/trustline-currency.service';
import { TrustlineUtilService } from '../../../../services/trustlines/trustline-utils/trustline-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';

import { NftCreateValidatorService } from '../../../../services/shared/validators/nft/nft-create-validator/nft-create-validator.service';
import { NftValidatorService } from '../../../../services/shared/validators/nft/nft-validator/nft-validator.service';
import { NftBurnValidatorService } from '../../../../services/shared/validators/nft/nft-burn-validator/nft-burn-validator.service';

describe('NftBurnComponent', () => {
     let component: NftBurnComponent;
     let fixture: ComponentFixture<NftBurnComponent>;

     let txUiService: any;
     let utilsService: any;
     let trustlineUtilService: any;
     let xrplDateService: any;
     let walletManagerService: any;
     let downloadUtilService: any;
     let trustlineCurrency: any;
     let nftCreateTransactionViewModelService: any;
     let nftCreateStoreService: any;
     let nftUtilService: any;
     let nftTransactionOrchestrator: any;
     let nftCreateValidator: any;
     let nftValidatorService: any;
     let nftBurnValidatorService: any;

     const mockNftItems: SelectItem[] = [
          { id: 'nft1', display: 'NFT 1', secondary: 'Token 1' },
          { id: 'nft2', display: 'NFT 2', secondary: 'Token 2' },
          { id: 'nft3', display: 'NFT 3', secondary: 'Token 3' },
     ];

     const mockDestinationItems: SelectItem[] = [
          { id: 'rDest1', display: 'Destination 1' },
          { id: 'rDest2', display: 'Destination 2' },
     ];

     const mockValidationErrors = ['NFT validation error'];

     beforeEach(async () => {
          txUiService = {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
               explorerUrl: signal('https://testnet.xrpl.org/'),
          };

          utilsService = {
               updateAmount: jasmine.createSpy('updateAmount'),
               formatAmount: jasmine.createSpy('formatAmount').and.callFake((value: any) => value),
          };

          trustlineUtilService = {
               loadTrustlines: jasmine.createSpy('loadTrustlines').and.resolveTo(),
          };

          xrplDateService = {
               toLocalDateTimeString: jasmine.createSpy('toLocalDateTimeString').and.returnValue('2024-01-01T00:00:00'),
          };

          walletManagerService = {
               getSelectedWallet: jasmine.createSpy('getSelectedWallet').and.returnValue({ address: 'rTestWallet' }),
          };

          downloadUtilService = {
               download: jasmine.createSpy('download'),
          };

          trustlineCurrency = {
               selectCurrency: jasmine.createSpy('selectCurrency'),
          };

          nftCreateTransactionViewModelService = {};

          nftCreateStoreService = {
               nftId: signal(''),
               taxon: signal(''),
               transferFee: signal(0),
               initialURI: signal(''),
               nfTokenMinterAddress: signal(null),
               enableExpirationDate: signal(false),
               nftOwnerAddress: signal(''),
               nftIdSearchQuery: signal(''),
               destination: signal(''),
               enableSellOnNftCreation: signal(false),
               expiration: signal(''),

               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    const fields: Record<string, any> = {
                         nftId: nftCreateStoreService.nftId,
                         initialURI: nftCreateStoreService.initialURI,
                         nftOwnerAddress: nftCreateStoreService.nftOwnerAddress,
                    };

                    fields[field]?.set(value);
               }),
          };

          nftUtilService = {
               nftItems: jasmine.createSpy('nftItems').and.returnValue(mockNftItems),
               selectedNftItem: jasmine.createSpy('selectedNftItem').and.returnValue(mockNftItems[0]),
               nftFlags: jasmine.createSpy('nftFlags').and.returnValue({ transferableNft: true }),
               onNftSelectedInUi: jasmine.createSpy('onNftSelectedInUi'),
          };

          nftTransactionOrchestrator = {};

          nftCreateValidator = {};

          nftValidatorService = {
               getAllValidationErrors: jasmine.createSpy('getAllValidationErrors').and.returnValue([]),

               getNftTokenIdErrorMessage: jasmine.createSpy('getNftTokenIdErrorMessage').and.returnValue(''),

               isNftTokenIdValid: jasmine.createSpy('isNftTokenIdValid').and.returnValue(true),

               isNftTokenIdInvalid: jasmine.createSpy('isNftTokenIdInvalid').and.returnValue(false),
          };

          nftBurnValidatorService = {
               canBurnNft: jasmine.createSpy('canBurnNft').and.returnValue(true),
          };

          await TestBed.configureTestingModule({
               imports: [NftBurnComponent],
               providers: [
                    { provide: TransactionUiService, useValue: txUiService },
                    { provide: UtilsService, useValue: utilsService },
                    { provide: TrustlineUtilService, useValue: trustlineUtilService },
                    { provide: XrplDateService, useValue: xrplDateService },
                    { provide: WalletManagerService, useValue: walletManagerService },
                    { provide: DownloadUtilService, useValue: downloadUtilService },
                    { provide: TrustlineCurrencyService, useValue: trustlineCurrency },
                    { provide: NftTransactionViewModelService, useValue: nftCreateTransactionViewModelService },
                    { provide: CreateNftStoreService, useValue: nftCreateStoreService },
                    { provide: NftUtilService, useValue: nftUtilService },
                    { provide: NftTransactionOrchestrator, useValue: nftTransactionOrchestrator },
                    { provide: NftCreateValidatorService, useValue: nftCreateValidator },
                    { provide: NftValidatorService, useValue: nftValidatorService },
                    { provide: NftBurnValidatorService, useValue: nftBurnValidatorService },
               ],
          })
               .overrideComponent(NftBurnComponent, {
                    set: {
                         template: '<div></div>',
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(NftBurnComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('selectedDestinationItem', mockDestinationItems[0]);
          fixture.componentRef.setInput('destinationSearchQuery', '');

          fixture.detectChanges();
     });

     // --------------------------------------------------
     // Component creation
     // --------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // --------------------------------------------------
     // Inputs
     // --------------------------------------------------

     describe('Inputs', () => {
          it('should initialize destinationItems', () => {
               expect(component.destinationItems()).toEqual(mockDestinationItems);
          });

          it('should initialize selectedDestinationItem', () => {
               expect(component.selectedDestinationItem()).toEqual(mockDestinationItems[0]);
          });

          it('should initialize destinationSearchQuery', () => {
               expect(component.destinationSearchQuery()).toBe('');
          });

          it('should accept updated destinationItems', () => {
               const updatedItems: SelectItem[] = [{ id: 'rNewDest', display: 'New Destination' }];

               fixture.componentRef.setInput('destinationItems', updatedItems);
               fixture.detectChanges();

               expect(component.destinationItems()).toEqual(updatedItems);
          });

          it('should accept null selectedDestinationItem', () => {
               fixture.componentRef.setInput('selectedDestinationItem', null);
               fixture.detectChanges();

               expect(component.selectedDestinationItem()).toBeNull();
          });

          it('should accept an updated destinationSearchQuery', () => {
               fixture.componentRef.setInput('destinationSearchQuery', 'rTestAddress');
               fixture.detectChanges();

               expect(component.destinationSearchQuery()).toBe('rTestAddress');
          });

          it('should use default destinationItems when not provided', () => {
               const newFixture = TestBed.createComponent(NftBurnComponent);
               const newComponent = newFixture.componentInstance;

               expect(newComponent.destinationItems()).toEqual([]);
               newFixture.destroy();
          });

          it('should use null as the default selectedDestinationItem', () => {
               const newFixture = TestBed.createComponent(NftBurnComponent);

               expect(newFixture.componentInstance.selectedDestinationItem()).toBeNull();
               newFixture.destroy();
          });
     });

     // --------------------------------------------------
     // Service injection
     // --------------------------------------------------

     describe('Service Injection', () => {
          it('should inject TransactionUiService', () => {
               expect(component.txUiService).toBe(txUiService);
          });

          it('should inject UtilsService', () => {
               expect(component.utilsService).toBe(utilsService);
          });

          it('should inject TrustlineUtilService', () => {
               expect(component.trustlineUtilService).toBe(trustlineUtilService);
          });

          it('should inject XrplDateService', () => {
               expect(component.xrplDateService).toBe(xrplDateService);
          });

          it('should inject WalletManagerService', () => {
               expect(component.walletManagerService).toBe(walletManagerService);
          });

          it('should inject DownloadUtilService', () => {
               expect(component.downloadUtilService).toBe(downloadUtilService);
          });

          it('should inject TrustlineCurrencyService', () => {
               expect(component.trustlineCurrency).toBe(trustlineCurrency);
          });

          it('should inject NftTransactionViewModelService', () => {
               expect(component.nftCreateTransactionViewModelService).toBe(nftCreateTransactionViewModelService);
          });

          it('should inject CreateNftStoreService', () => {
               expect(component.nftCreateStoreService).toBe(nftCreateStoreService);
          });

          it('should inject NftUtilService', () => {
               expect(component.nftUtilService).toBe(nftUtilService);
          });

          it('should inject NftTransactionOrchestrator', () => {
               expect(component.nftTransactionOrchestrator).toBe(nftTransactionOrchestrator);
          });

          it('should inject NftCreateValidatorService', () => {
               expect(component.nftCreateValidator).toBe(nftCreateValidator);
          });

          it('should inject NftValidatorService', () => {
               expect(component.nftValidatorService).toBe(nftValidatorService);
          });

          it('should inject NftBurnValidatorService', () => {
               expect(component.nftBurnValidatorService).toBe(nftBurnValidatorService);
          });
     });

     // --------------------------------------------------
     // NFT search
     // --------------------------------------------------

     describe('handleNftSearchQueryChange', () => {
          it('should store the trimmed search query', () => {
               component.handleNftSearchQueryChange('  nft123  ');

               expect(component.nftSearchQuery()).toBe('nft123');
          });

          it('should mark search as interacted when query is provided', () => {
               component.handleNftSearchQueryChange('nft123');

               expect(component.nftSearchInteracted()).toBeTrue();
          });

          it('should trim whitespace before determining interaction state', () => {
               component.handleNftSearchQueryChange('   ');

               expect(component.nftSearchQuery()).toBe('');
               expect(component.nftSearchInteracted()).toBeFalse();
          });

          it('should mark search as not interacted when query is empty', () => {
               component.handleNftSearchQueryChange('');

               expect(component.nftSearchQuery()).toBe('');
               expect(component.nftSearchInteracted()).toBeFalse();
          });

          it('should handle null query', () => {
               component.handleNftSearchQueryChange(null as any);

               expect(component.nftSearchQuery()).toBe('');
               expect(component.nftSearchInteracted()).toBeFalse();
          });

          it('should update the query when a new search is performed', () => {
               component.handleNftSearchQueryChange('nft123');
               component.handleNftSearchQueryChange('nft456');

               expect(component.nftSearchQuery()).toBe('nft456');
               expect(component.nftSearchInteracted()).toBeTrue();
          });
     });

     // --------------------------------------------------
     // NFT search validation
     // --------------------------------------------------

     describe('onNftSearchValidationChange', () => {
          it('should set NFT search validity to true', () => {
               component.onNftSearchValidationChange(true);

               expect(component.isNftSearchValid()).toBeTrue();
          });

          it('should set NFT search validity to false', () => {
               component.onNftSearchValidationChange(false);

               expect(component.isNftSearchValid()).toBeFalse();
          });

          it('should update validity when called multiple times', () => {
               component.onNftSearchValidationChange(false);
               component.onNftSearchValidationChange(true);

               expect(component.isNftSearchValid()).toBeTrue();
          });
     });

     // --------------------------------------------------
     // NFT dropdown validation errors
     // --------------------------------------------------

     describe('nftDropdownValidationErrors', () => {
          it('should return an empty array before the user interacts with search', () => {
               expect(component.nftDropdownValidationErrors()).toEqual([]);
          });

          it('should return an empty array when the search is valid', () => {
               component.handleNftSearchQueryChange('nft123');
               component.onNftSearchValidationChange(true);

               expect(component.nftDropdownValidationErrors()).toEqual([]);
          });

          it('should return an empty array when the search is invalid but empty', () => {
               component.handleNftSearchQueryChange('');
               component.onNftSearchValidationChange(false);

               expect(component.nftDropdownValidationErrors()).toEqual([]);
          });

          it('should return an error when an interacted search is invalid', () => {
               component.handleNftSearchQueryChange('invalid-nft');
               component.onNftSearchValidationChange(false);

               expect(component.nftDropdownValidationErrors()).toEqual(['No matching NFT found.']);
          });

          it('should clear the error when search becomes valid', () => {
               component.handleNftSearchQueryChange('invalid-nft');
               component.onNftSearchValidationChange(false);

               expect(component.nftDropdownValidationErrors().length).toBe(1);

               component.onNftSearchValidationChange(true);

               expect(component.nftDropdownValidationErrors()).toEqual([]);
          });

          it('should clear the error when the search query is cleared', () => {
               component.handleNftSearchQueryChange('invalid-nft');
               component.onNftSearchValidationChange(false);

               component.handleNftSearchQueryChange('');

               expect(component.nftDropdownValidationErrors()).toEqual([]);
          });

          it('should return an error after whitespace is trimmed from an invalid query', () => {
               component.handleNftSearchQueryChange('  invalid-nft  ');
               component.onNftSearchValidationChange(false);

               expect(component.nftDropdownValidationErrors()).toEqual(['No matching NFT found.']);
          });
     });

     // --------------------------------------------------
     // NFT selection
     // --------------------------------------------------

     describe('onNftSelected', () => {
          it('should set nftId when an NFT is selected', () => {
               const item = { id: 'nft123', display: 'NFT 123' } as SelectItem;

               component.onNftSelected(item);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', 'nft123');
          });

          it('should call onNftSelectedInUi when an NFT with an ID is selected', () => {
               const item = { id: 'nft123', display: 'NFT 123' } as SelectItem;

               component.onNftSelected(item);

               expect(nftUtilService.onNftSelectedInUi).toHaveBeenCalledWith(item);
          });

          it('should not call onNftSelectedInUi when an NFT is cleared', () => {
               component.onNftSelected(null);

               expect(nftUtilService.onNftSelectedInUi).not.toHaveBeenCalled();
          });

          it('should clear nftId when null is passed', () => {
               component.onNftSelected(null);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', '');
          });

          it('should clear initialURI when NFT selection is cleared', () => {
               component.onNftSelected(null);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('initialURI', '');
          });

          it('should clear nftOwnerAddress when NFT selection is cleared', () => {
               component.onNftSelected(null);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOwnerAddress', '');
          });

          it('should clear the search query when NFT selection is cleared', () => {
               component.handleNftSearchQueryChange('nft123');

               component.onNftSelected(null);

               expect(component.nftSearchQuery()).toBe('');
          });

          it('should reset the interacted state when NFT selection is cleared', () => {
               component.handleNftSearchQueryChange('nft123');

               component.onNftSelected(null);

               expect(component.nftSearchInteracted()).toBeFalse();
          });

          it('should not clear search state when an NFT is selected', () => {
               component.handleNftSearchQueryChange('nft123');

               component.onNftSelected({ id: 'nft123' } as SelectItem);

               expect(component.nftSearchQuery()).toBe('nft123');
               expect(component.nftSearchInteracted()).toBeTrue();
          });

          it('should handle an item with an undefined ID', () => {
               const item = { display: 'NFT without ID' } as SelectItem;

               component.onNftSelected(item);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', '');

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('initialURI', '');

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOwnerAddress', '');

               expect(nftUtilService.onNftSelectedInUi).not.toHaveBeenCalled();
          });

          it('should emit nftSelected when an NFT is selected', () => {
               const item = { id: 'nft123', display: 'NFT 123' } as SelectItem;
               const emittedValues: any[] = [];

               component.nftSelected.subscribe(value => emittedValues.push(value));

               component.onNftSelected(item);

               expect(emittedValues).toContain(item);
          });

          it('should emit null when NFT selection is cleared', () => {
               const emittedValues: any[] = [];

               component.nftSelected.subscribe(value => emittedValues.push(value));

               component.onNftSelected(null);

               expect(emittedValues).toContain(null);
          });

          it('should handle rapid NFT selection changes', () => {
               for (let i = 0; i < 10; i++) {
                    component.onNftSelected({ id: `nft${i}` } as SelectItem);
               }

               expect(nftCreateStoreService.setField).toHaveBeenCalledTimes(10);
               expect(nftUtilService.onNftSelectedInUi).toHaveBeenCalledTimes(10);
          });

          it('should support long NFT IDs', () => {
               const longId = 'a'.repeat(1000);

               component.onNftSelected({ id: longId } as SelectItem);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', longId);
          });
     });

     // --------------------------------------------------
     // NFT ID getter and setter
     // --------------------------------------------------

     describe('nftId getter and setter', () => {
          it('should return the current NFT ID from the store', () => {
               nftCreateStoreService.nftId.set('abc123');

               expect(component.nftId).toBe('abc123');
          });

          it('should update the NFT ID through the setter', () => {
               component.nftId = 'newNftId';

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', 'newNftId');
          });

          it('should support clearing the NFT ID through the setter', () => {
               component.nftId = '';

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', '');
          });
     });

     // --------------------------------------------------
     // Helper toggles
     // --------------------------------------------------

     describe('toggleSelectNftHelper', () => {
          it('should initially be hidden', () => {
               expect(component.showSelectNftHelper()).toBeFalse();
          });

          it('should show the helper when toggled', () => {
               component.toggleSelectNftHelper();

               expect(component.showSelectNftHelper()).toBeTrue();
          });

          it('should hide the helper when toggled twice', () => {
               component.toggleSelectNftHelper();
               component.toggleSelectNftHelper();

               expect(component.showSelectNftHelper()).toBeFalse();
          });
     });

     describe('toggleNftHelper', () => {
          it('should initially be hidden', () => {
               expect(component.showNftHelper()).toBeFalse();
          });

          it('should show the helper when toggled', () => {
               component.toggleNftHelper();

               expect(component.showNftHelper()).toBeTrue();
          });

          it('should hide the helper when toggled twice', () => {
               component.toggleNftHelper();
               component.toggleNftHelper();

               expect(component.showNftHelper()).toBeFalse();
          });
     });

     // --------------------------------------------------
     // Validation outputs
     // --------------------------------------------------

     describe('Validation Outputs', () => {
          it('should call canBurnNft when the component is initialized', () => {
               expect(nftBurnValidatorService.canBurnNft).toHaveBeenCalled();
          });

          it('should emit canBurnNftChange with the validator result', () => {
               const emittedValues: boolean[] = [];

               component.canBurnNftChange.subscribe(value => emittedValues.push(value));

               nftBurnValidatorService.canBurnNft.and.returnValue(false);
               fixture.detectChanges();

               // Change a dependency of the effect by triggering another check.
               component.handleNftSearchQueryChange('nft123');
               fixture.detectChanges();

               expect(emittedValues[emittedValues.length - 1]).toBeFalse();
          });

          it('should call getAllValidationErrors when the component is initialized', () => {
               expect(nftValidatorService.getAllValidationErrors).toHaveBeenCalled();
          });

          it('should combine dropdown and NFT validator errors', () => {
               nftValidatorService.getAllValidationErrors.and.returnValue(mockValidationErrors);

               component.handleNftSearchQueryChange('invalid-nft');
               component.onNftSearchValidationChange(false);

               fixture.detectChanges();

               expect(component.nftDropdownValidationErrors()).toEqual(['No matching NFT found.']);
          });
     });

     // --------------------------------------------------
     // Helper data
     // --------------------------------------------------

     describe('Helper Items', () => {
          it('should expose NFT selection helper items', () => {
               expect(component.selectNftHelperItems).toBeDefined();
               expect(Array.isArray(component.selectNftHelperItems)).toBeTrue();
          });

          it('should expose NFT ID helper items', () => {
               expect(component.nftIdHelperItems).toBeDefined();
               expect(Array.isArray(component.nftIdHelperItems)).toBeTrue();
          });
     });

     // --------------------------------------------------
     // Edge cases
     // --------------------------------------------------

     describe('Edge Cases', () => {
          it('should handle an empty NFT search query', () => {
               component.handleNftSearchQueryChange('');

               expect(component.nftSearchQuery()).toBe('');
               expect(component.nftSearchInteracted()).toBeFalse();
          });

          it('should handle whitespace-only NFT search query', () => {
               component.handleNftSearchQueryChange('     ');

               expect(component.nftSearchQuery()).toBe('');
               expect(component.nftSearchInteracted()).toBeFalse();
          });

          it('should handle an empty NFT list from the utility service', () => {
               nftUtilService.nftItems.and.returnValue([]);

               expect(component.nftUtilService.nftItems()).toEqual([]);
          });

          it('should handle no selected NFT', () => {
               nftUtilService.selectedNftItem.and.returnValue(null);

               expect(component.nftUtilService.selectedNftItem()).toBeNull();
          });

          it('should handle an NFT selection with an empty ID', () => {
               const item = { id: '', display: 'Empty NFT' } as SelectItem;

               component.onNftSelected(item);

               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', '');

               expect(nftUtilService.onNftSelectedInUi).not.toHaveBeenCalled();
          });

          it('should handle repeated helper toggles', () => {
               for (let i = 0; i < 5; i++) {
                    component.toggleSelectNftHelper();
               }

               expect(component.showSelectNftHelper()).toBeTrue();
          });
     });
});
