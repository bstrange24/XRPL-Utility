import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, Input, Output, EventEmitter, signal, Directive } from '@angular/core';
import { By } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';

import { NftModifyComponent } from './nft-modify.component';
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
import { UriValidatorService } from '../../../../services/shared/validators/uri-validator/uri-validator.service';
import { NftCreateValidatorService } from '../../../../services/shared/validators/nft/nft-create-validator/nft-create-validator.service';
import { NftValidatorService } from '../../../../services/shared/validators/nft/nft-validator/nft-validator.service';
import { NftModifyValidatorService } from '../../../../services/shared/validators/nft/nft-modify-validator/nft-modify-validator.service';
import { ThemeService } from '../../../../services/utils/theme/theme.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { NgIcon } from '@ng-icons/core';
import { provideIcons } from '@ng-icons/core';
import { heroQuestionMarkCircle, heroExclamationTriangle } from '@ng-icons/heroicons/outline';

/* ==================== STUBS ==================== */

@Component({
     selector: 'app-select-search-dropdown',
     standalone: true,
     template: '<div data-testid="select-dropdown" [attr.data-placeholder]="placeholder" [attr.data-empty]="emptyMessage" [attr.data-mode]="optionCardMode"></div>',
})
class StubSelectSearchDropdownComponent {
     @Input() items: any;
     @Input() value: any;
     @Input() optionCardMode: any;
     @Input() placeholder: any;
     @Input() emptyMessage: any;
     @Output() searchQueryChange = new EventEmitter<string>();
     @Output() valueChange = new EventEmitter<any>();
     @Output() isValid = new EventEmitter<boolean>();
}

@Component({
     selector: 'app-field-helper',
     standalone: true,
     template: '<div data-testid="field-helper" [attr.data-title]="title" [attr.data-show]="show"></div>',
})
class StubFieldHelperComponent {
     @Input() title: any;
     @Input() items: any;
     @Input() show: any;
}

@Component({
     selector: 'app-input-icons',
     standalone: true,
     template: '<div data-testid="input-icons" [attr.data-valid]="isValid" [attr.data-invalid]="isInvalid" [attr.data-clear]="showClear"></div>',
})
class StubInputIconsComponent {
     @Input() isValid: any;
     @Input() isInvalid: any;
     @Input() showClear: any;
     @Output() clear = new EventEmitter<void>();
}

@Directive({
     selector: '[app-focus-border]',
     standalone: true,
})
class StubFocusBorderDirective {}

/* ==================== TEST SUITE ==================== */

describe('NftModifyComponent', () => {
     let component: NftModifyComponent;
     let fixture: ComponentFixture<NftModifyComponent>;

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
     let uriValidatorService: any;
     let nftCreateValidator: any;
     let nftValidatorService: any;
     let nftModifyValidatorService: any;
     let themeService: any;

     const mockNftItems = [
          { id: 'nft1', display: 'NFT 1', secondary: 'Token 1' },
          { id: 'nft2', display: 'NFT 2', secondary: 'Token 2' },
     ];

     const mockDestinationItems = [
          { id: 'rDest1', display: 'Destination 1' },
          { id: 'rDest2', display: 'Destination 2' },
     ];

     beforeEach(async () => {
          txUiService = {
               currentStep: signal('idle'),
               wantsOptions: signal(false),
               explorerUrl: signal('https://testnet.xrpl.org/'),
          };

          utilsService = {
               updateAmount: jasmine.createSpy('updateAmount'),
               formatAmount: jasmine.createSpy('formatAmount').and.callFake((val: any) => val),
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
               expiration: signal(''),
               enableSellOnNftCreation: signal(false),
               nftOwnerAddress: signal(''),
               nftIdSearchQuery: signal(''),
               destination: signal(''),
               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    if (field in nftCreateStoreService) {
                         nftCreateStoreService[field].set(value);
                    }
               }),
          };

          nftUtilService = {
               nftItems: signal(mockNftItems),
               selectedNftItem: signal(mockNftItems[0]),
               nftFlags: signal({ transferableNft: true }),
               onNftSelectedInUi: jasmine.createSpy('onNftSelectedInUi'),
          };

          nftTransactionOrchestrator = {};

          uriValidatorService = {
               isNFtCreateUriValid: jasmine.createSpy('isNFtCreateUriValid').and.returnValue(true),
               hasNftCreateInvalidUri: jasmine.createSpy('hasNftCreateInvalidUri').and.returnValue(false),
          };

          nftCreateValidator = {
               canCreateNft: signal(true),
          };

          nftValidatorService = {
               isNftOwnerValid: jasmine.createSpy('isNftOwnerValid').and.returnValue(true),
               isNftOwnerInvalid: jasmine.createSpy('isNftOwnerInvalid').and.returnValue(false),
               getAllValidationErrors: jasmine.createSpy('getAllValidationErrors').and.returnValue([]),
          };

          nftModifyValidatorService = {
               canModifyNft: signal(true),
          };

          themeService = {
               darkMode$: of(false),
          };

          await TestBed.configureTestingModule({
               imports: [NftModifyComponent, FormsModule, NgIcon],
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
                    { provide: UriValidatorService, useValue: uriValidatorService },
                    { provide: NftCreateValidatorService, useValue: nftCreateValidator },
                    { provide: NftValidatorService, useValue: nftValidatorService },
                    { provide: NftModifyValidatorService, useValue: nftModifyValidatorService },
                    { provide: ThemeService, useValue: themeService },
                    { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
                    provideIcons({ heroQuestionMarkCircle, heroExclamationTriangle }),
               ],
          })
               .overrideComponent(NftModifyComponent, {
                    set: {
                         imports: [StubSelectSearchDropdownComponent, StubFieldHelperComponent, StubInputIconsComponent, StubFocusBorderDirective, FormsModule, NgIcon],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(NftModifyComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('destinationItems', mockDestinationItems);
          fixture.componentRef.setInput('selectedDestinationItem', mockDestinationItems[0]);
          fixture.componentRef.setInput('destinationSearchQuery', '');

          fixture.detectChanges();
     });

     // ---------------------------------------------------------------------
     // Existing class-logic tests (preserved)
     // ---------------------------------------------------------------------

     describe('Existing behavior (preserved)', () => {
          it('should create', () => {
               expect(component).toBeTruthy();
          });

          it('should accept destinationItems input', () => {
               expect(component.destinationItems()).toEqual(mockDestinationItems);
          });

          it('should accept selectedDestinationItem input', () => {
               expect(component.selectedDestinationItem()).toEqual(mockDestinationItems[0]);
          });

          it('should accept destinationSearchQuery input', () => {
               expect(component.destinationSearchQuery()).toBe('');
          });

          it('should have destinationChanged emitter', () => {
               expect(component.destinationChanged).toBeDefined();
               expect(component.destinationChanged.emit).toBeDefined();
          });

          it('should have optionsToggled emitter', () => {
               expect(component.optionsToggled).toBeDefined();
               expect(component.optionsToggled.emit).toBeDefined();
          });

          it('should have expirationToggled emitter', () => {
               expect(component.expirationToggled).toBeDefined();
               expect(component.expirationToggled.emit).toBeDefined();
          });

          it('should have destinationSearchQueryChange emitter', () => {
               expect(component.destinationSearchQueryChange).toBeDefined();
               expect(component.destinationSearchQueryChange.emit).toBeDefined();
          });

          it('should have destinationValueChange emitter', () => {
               expect(component.destinationValueChange).toBeDefined();
               expect(component.destinationValueChange.emit).toBeDefined();
          });

          it('should set nftId when item is provided', () => {
               const item = { id: 'nft123', display: 'NFT 1' } as SelectItem;
               component.onNftSelected(item);
               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', 'nft123');
          });

          it('should handle null item', () => {
               component.onNftSelected(null);
               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', '');
          });

          it('should return false for selectedNftIsNotMutable', () => {
               expect(component.selectedNftIsNotMutable()).toBeFalse();
          });

          it('should return false for selectedNftOwnerMismatch', () => {
               expect(component.selectedNftOwnerMismatch()).toBeFalse();
          });

          it('should return false for selectedNftIsNotBurnable', () => {
               expect(component.selectedNftIsNotBurnable()).toBeFalse();
          });

          it('should have txUiService injected', () => {
               expect(component.txUiService).toBe(txUiService);
          });

          it('should have utilsService injected', () => {
               expect(component.utilsService).toBe(utilsService);
          });

          it('should have trustlineUtilService injected', () => {
               expect(component.trustlineUtilService).toBe(trustlineUtilService);
          });

          it('should have xrplDateService injected', () => {
               expect(component.xrplDateService).toBe(xrplDateService);
          });

          it('should have walletManagerService injected', () => {
               expect(component.walletManagerService).toBe(walletManagerService);
          });

          it('should have downloadUtilService injected', () => {
               expect(component.downloadUtilService).toBe(downloadUtilService);
          });

          it('should have nftCreateStoreService injected', () => {
               expect(component.nftCreateStoreService).toBe(nftCreateStoreService);
          });

          it('should have nftUtilService injected', () => {
               expect(component.nftUtilService).toBe(nftUtilService);
          });

          it('should handle empty destinationItems array', () => {
               fixture.componentRef.setInput('destinationItems', []);
               fixture.detectChanges();
               expect(component.destinationItems()).toEqual([]);
          });

          it('should handle null selectedDestinationItem', () => {
               fixture.componentRef.setInput('selectedDestinationItem', null);
               fixture.detectChanges();
               expect(component.selectedDestinationItem()).toBeNull();
          });

          it('should handle empty nftItems', () => {
               nftUtilService.nftItems.set([]);
               const items = component.nftUtilService.nftItems();
               expect(items).toEqual([]);
          });

          it('should handle long NFT IDs', () => {
               const longId = 'a'.repeat(1000);
               component.onNftSelected({ id: longId } as SelectItem);
               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', longId);
          });
     });

     // ---------------------------------------------------------------------
     // Structural
     // ---------------------------------------------------------------------

     describe('Structural', () => {
          it('should render the card-stack container', () => {
               expect(fixture.nativeElement.querySelector('.card-stack')).toBeTruthy();
          });

          it('should render the card-stack--flush and card-stack--divided classes', () => {
               const stack: HTMLElement = fixture.nativeElement.querySelector('.card-stack');
               expect(stack.classList.contains('card-stack--flush')).toBeTrue();
               expect(stack.classList.contains('card-stack--divided')).toBeTrue();
          });

          it('should render the card-section card-section--divided container', () => {
               expect(fixture.nativeElement.querySelector('.card-section.card-section--divided')).toBeTruthy();
          });

          it('should render the stack container', () => {
               expect(fixture.nativeElement.querySelector('.stack')).toBeTruthy();
          });

          it('should render the NFT Details heading', () => {
               const heading: HTMLElement = fixture.nativeElement.querySelector('.section-heading');
               expect(heading).toBeTruthy();
               expect(heading.textContent).toContain('NFT Details');
          });

          it('should render the lucideBadgeInfo lucide icon in the heading', () => {
               expect(fixture.nativeElement.querySelector('.section-heading lucide-icon[name="lucideBadgeInfo"]')).toBeTruthy();
          });
     });

     // ---------------------------------------------------------------------
     // NFT selector field
     // ---------------------------------------------------------------------

     describe('NFT selector field', () => {
          it('should render the "Select NFT to Update" label with required asterisk', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="selectNft"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('Select NFT to Update');
               expect(label.querySelector('.text-red-500')).toBeTruthy();
          });

          it('should render the NFT description', () => {
               expect(fixture.nativeElement.textContent).toContain('Select an existing NFT to update its metadata.');
          });

          it('should render the question-mark toggle button', () => {
               const icons = fixture.nativeElement.querySelectorAll('ng-icon[name="heroQuestionMarkCircle"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should call toggleUpdateNftHelper when the toggle is clicked', () => {
               spyOn(component, 'toggleUpdateNftHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[0] as HTMLButtonElement).click();
               expect(component.toggleUpdateNftHelper).toHaveBeenCalled();
          });

          it('should render the NFT dropdown', () => {
               expect(fixture.nativeElement.querySelector('[data-testid="select-dropdown"]')).toBeTruthy();
          });

          it('should pass nftItems to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual(mockNftItems);
          });

          it('should pass selectedNftItem to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual(mockNftItems[0]);
          });

          it('should pass optionCardMode=true to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.optionCardMode).toBeTrue();
          });

          it('should pass placeholder to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.placeholder).toBe('Search by NFT ID or URI...');
          });

          it('should pass emptyMessage to the dropdown', () => {
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.emptyMessage).toBe('No NFTs found');
          });

          it('should wire (searchQueryChange) to handleNftSearchQueryChange', () => {
               spyOn(component, 'handleNftSearchQueryChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.searchQueryChange.emit('nft1');
               expect(component.handleNftSearchQueryChange).toHaveBeenCalledWith('nft1');
          });

          it('should wire (valueChange) to onNftSelected', () => {
               spyOn(component, 'onNftSelected');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.valueChange.emit(mockNftItems[0]);
               expect(component.onNftSelected).toHaveBeenCalledWith(mockNftItems[0]);
          });

          it('should wire (isValid) to onNftSearchValidationChange', () => {
               spyOn(component, 'onNftSearchValidationChange');
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               dropdown.componentInstance.isValid.emit(true);
               expect(component.onNftSearchValidationChange).toHaveBeenCalledWith(true);
          });

          it('should render the Select NFT to Update field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const updateHelper = helpers.find(h => h.componentInstance.title === 'Select NFT to Update');
               expect(updateHelper).toBeTruthy();
          });

          it('should pass updateNftHelperItems to the field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const updateHelper = helpers.find(h => h.componentInstance.title === 'Select NFT to Update');
               expect(updateHelper!.componentInstance.items).toBe(component.updateNftHelperItems);
          });

          it('should pass showUpdateNftHelper to the field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const updateHelper = helpers.find(h => h.componentInstance.title === 'Select NFT to Update');
               expect(updateHelper!.componentInstance.show).toBe(component.showUpdateNftHelper());
          });
     });

     // ---------------------------------------------------------------------
     // URI field
     // ---------------------------------------------------------------------

     describe('URI field', () => {
          it('should render the URI label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="nftURI"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('URI');
          });

          it('should render the URI description', () => {
               expect(fixture.nativeElement.textContent).toContain('URI that points to the data/metadata for this NFT.');
          });

          it('should call toggleUriHelper when the URI toggle is clicked', () => {
               spyOn(component, 'toggleUriHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[1] as HTMLButtonElement).click();
               expect(component.toggleUriHelper).toHaveBeenCalled();
          });

          it('should render the URI input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="Enter a URI (e.g., https://example.com/credential)"]');
               expect(input).toBeTruthy();
               expect(input.getAttribute('type')).toBe('url');
          });

          it('should call nftCreateStoreService.setField on URI input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="Enter a URI (e.g., https://example.com/credential)"]');
               input.value = 'https://example.com';
               input.dispatchEvent(new Event('input'));
               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('initialURI', 'https://example.com');
          });

          it('should render the app-input-icons for URI', () => {
               const icons = fixture.nativeElement.querySelectorAll('[data-testid="input-icons"]');
               expect(icons.length).toBeGreaterThanOrEqual(1);
          });

          it('should render the URI Guidelines field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const uriHelper = helpers.find(h => h.componentInstance.title === 'URI Guidelines');
               expect(uriHelper).toBeTruthy();
          });

          it('should not render the URI value preview when URI is empty', () => {
               nftCreateStoreService.initialURI.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('URI Value');
          });

          it('should render the URI value preview when URI is set', () => {
               nftCreateStoreService.initialURI.set('https://example.com');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('URI Value');
               expect(fixture.nativeElement.textContent).toContain('https://example.com');
               expect(fixture.nativeElement.textContent).toContain('Length');
          });

          it('should render the URI length count', () => {
               nftCreateStoreService.initialURI.set('https://example.com');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('/ 256 characters');
          });

          it('should render "URI exceeds 256 character limit" when URI > 256 chars', () => {
               nftCreateStoreService.initialURI.set('https://example.com/' + 'a'.repeat(300));
               uriValidatorService.hasNftCreateInvalidUri.and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('URI exceeds 256 character limit');
          });

          it('should render "Please enter a valid URL format" when URI starts with http and is invalid', () => {
               nftCreateStoreService.initialURI.set('http://bad');
               uriValidatorService.hasNftCreateInvalidUri.and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Please enter a valid URL format');
          });

          it('should render "Please enter a valid URI format" for other invalid URIs', () => {
               nftCreateStoreService.initialURI.set('invalid');
               uriValidatorService.hasNftCreateInvalidUri.and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Please enter a valid URI format');
          });
     });

     // ---------------------------------------------------------------------
     // NFT Owner field
     // ---------------------------------------------------------------------

     describe('NFT Owner field', () => {
          it('should render the NFT Owner label', () => {
               const label: HTMLLabelElement = fixture.nativeElement.querySelector('label[for="nftTaxon"]');
               expect(label).toBeTruthy();
               expect(label.textContent).toContain('NFT Owner');
          });

          it('should render the owner description', () => {
               expect(fixture.nativeElement.textContent).toContain('The current owner of the NFT');
          });

          it('should call toggleNftOwnerHelper when the owner toggle is clicked', () => {
               spyOn(component, 'toggleNftOwnerHelper');
               const buttons = fixture.nativeElement.querySelectorAll('button[type="button"]');
               const toggles = Array.from(buttons).filter((b: any) => b.querySelector('ng-icon[name="heroQuestionMarkCircle"]'));
               (toggles[2] as HTMLButtonElement).click();
               expect(component.toggleNftOwnerHelper).toHaveBeenCalled();
          });

          it('should render the owner input with placeholder', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="r..."]');
               expect(input).toBeTruthy();
          });

          it('should call nftCreateStoreService.setField on owner input', () => {
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="r..."]');
               input.value = 'rNewOwner';
               input.dispatchEvent(new Event('input'));
               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOwnerAddress', 'rNewOwner');
          });

          it('should render the NFT Owner Address Examples field-helper', () => {
               const helpers = fixture.debugElement.queryAll(By.directive(StubFieldHelperComponent));
               const ownerHelper = helpers.find(h => h.componentInstance.title === 'NFT Owner Address Examples');
               expect(ownerHelper).toBeTruthy();
          });

          it('should render the owner error when isNftOwnerInvalid is true', () => {
               nftValidatorService.isNftOwnerInvalid.and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('Please enter a valid XRP address.');
          });

          it('should not render the owner error when isNftOwnerInvalid is false', () => {
               nftValidatorService.isNftOwnerInvalid.and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('Please enter a valid XRP address.');
          });
     });

     // ---------------------------------------------------------------------
     // Non-mutable warning
     // ---------------------------------------------------------------------

     describe('Non-mutable warning', () => {
          it('should not render the non-mutable warning when selectedNftIsNotMutable is false', () => {
               spyOn(component, 'selectedNftIsNotMutable').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('This NFT is not mutable.');
          });

          it('should render the non-mutable warning when selectedNftIsNotMutable is true', () => {
               spyOn(component, 'selectedNftIsNotMutable').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('This NFT is not mutable. Only NFTs with the Mutable flag can have their URI updated.');
          });

          it('should render the heroExclamationTriangle icon in the non-mutable warning', () => {
               spyOn(component, 'selectedNftIsNotMutable').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });

          it('should render the red card styling for the non-mutable warning', () => {
               spyOn(component, 'selectedNftIsNotMutable').and.returnValue(true);
               fixture.detectChanges();
               const card = fixture.nativeElement.querySelector('.bg-red-50');
               expect(card).toBeTruthy();
               expect(card.classList.contains('border-red-200')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Owner mismatch warning
     // ---------------------------------------------------------------------

     describe('Owner mismatch warning', () => {
          it('should not render the owner mismatch warning when selectedNftOwnerMismatch is false', () => {
               spyOn(component, 'selectedNftOwnerMismatch').and.returnValue(false);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain("The owner address doesn't match");
          });

          it('should render the owner mismatch warning when selectedNftOwnerMismatch is true', () => {
               spyOn(component, 'selectedNftOwnerMismatch').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain("The owner address doesn't match the selected NFT's current owner. Update may fail.");
          });

          it('should render the heroExclamationTriangle icon in the owner mismatch warning', () => {
               spyOn(component, 'selectedNftOwnerMismatch').and.returnValue(true);
               fixture.detectChanges();
               expect(fixture.nativeElement.querySelector('ng-icon[name="heroExclamationTriangle"]')).toBeTruthy();
          });

          it('should render the amber card styling for the owner mismatch warning', () => {
               spyOn(component, 'selectedNftOwnerMismatch').and.returnValue(true);
               fixture.detectChanges();
               const card = fixture.nativeElement.querySelector('.bg-amber-50');
               expect(card).toBeTruthy();
               expect(card.classList.contains('border-amber-200')).toBeTrue();
          });
     });

     // ---------------------------------------------------------------------
     // Helper toggling
     // ---------------------------------------------------------------------

     describe('Helper toggling', () => {
          it('should toggle showUriHelper', () => {
               const before = component.showUriHelper();
               component.toggleUriHelper();
               expect(component.showUriHelper()).toBe(!before);
          });

          it('should toggle back to false on second call', () => {
               const before = component.showUriHelper();
               component.toggleUriHelper();
               component.toggleUriHelper();
               expect(component.showUriHelper()).toBe(before);
          });

          it('should toggle showNftOwnerHelper', () => {
               const before = component.showNftOwnerHelper();
               component.toggleNftOwnerHelper();
               expect(component.showNftOwnerHelper()).toBe(!before);
          });

          it('should toggle showNftHelper', () => {
               const before = component.showNftHelper();
               component.toggleNftHelper();
               expect(component.showNftHelper()).toBe(!before);
          });

          it('should toggle showUpdateNftHelper', () => {
               const before = component.showUpdateNftHelper();
               component.toggleUpdateNftHelper();
               expect(component.showUpdateNftHelper()).toBe(!before);
          });
     });

     // ---------------------------------------------------------------------
     // Handlers
     // ---------------------------------------------------------------------

     describe('handleNftSearchQueryChange', () => {
          it('should update nftSearchQuery signal', () => {
               component.handleNftSearchQueryChange('nft1');
               expect(component.nftSearchQuery()).toBe('nft1');
          });

          it('should mark nftSearchInteracted when query is non-empty', () => {
               component.handleNftSearchQueryChange('nft1');
               expect(component.nftSearchInteracted()).toBeTrue();
          });

          it('should clear nftSearchInteracted when query is empty', () => {
               component.nftSearchInteracted.set(true);
               component.handleNftSearchQueryChange('');
               expect(component.nftSearchInteracted()).toBeFalse();
          });

          it('should trim the query', () => {
               component.handleNftSearchQueryChange('  nft1  ');
               expect(component.nftSearchQuery()).toBe('nft1');
          });
     });

     describe('onNftSearchValidationChange', () => {
          it('should update isNftSearchValid to true', () => {
               component.onNftSearchValidationChange(true);
               expect(component.isNftSearchValid()).toBeTrue();
          });

          it('should update isNftSearchValid to false', () => {
               component.onNftSearchValidationChange(false);
               expect(component.isNftSearchValid()).toBeFalse();
          });
     });

     describe('onNftSelected — additional', () => {
          it('should call nftUtilService.onNftSelectedInUi when item has id', () => {
               component.onNftSelected({ id: 'nft1', display: 'NFT 1' } as SelectItem);
               expect(nftUtilService.onNftSelectedInUi).toHaveBeenCalledWith({ id: 'nft1', display: 'NFT 1' } as SelectItem);
          });

          it('should clear initialURI and nftOwnerAddress when item is null', () => {
               component.onNftSelected(null);
               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('initialURI', '');
               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOwnerAddress', '');
          });

          it('should clear nftSearchQuery and nftSearchInteracted when item is null', () => {
               component.nftSearchQuery.set('nft1');
               component.nftSearchInteracted.set(true);
               component.onNftSelected(null);
               expect(component.nftSearchQuery()).toBe('');
               expect(component.nftSearchInteracted()).toBeFalse();
          });

          it('should emit nftSelected', () => {
               spyOn(component.nftSelected, 'emit');
               const item = { id: 'nft1', display: 'NFT 1' } as SelectItem;
               component.onNftSelected(item);
               expect(component.nftSelected.emit).toHaveBeenCalledWith(item);
          });
     });

     // ---------------------------------------------------------------------
     // Computed — nftDropdownValidationErrors
     // ---------------------------------------------------------------------

     describe('nftDropdownValidationErrors', () => {
          it('should return empty array when no interaction', () => {
               expect(component.nftDropdownValidationErrors()).toEqual([]);
          });

          it('should return "No matching NFT found." when interacted and invalid', () => {
               component.handleNftSearchQueryChange('nft1');
               component.onNftSearchValidationChange(false);
               expect(component.nftDropdownValidationErrors()).toEqual(['No matching NFT found.']);
          });

          it('should return empty array when interacted and valid', () => {
               component.handleNftSearchQueryChange('nft1');
               component.onNftSearchValidationChange(true);
               expect(component.nftDropdownValidationErrors()).toEqual([]);
          });

          it('should return empty array when query is empty', () => {
               component.onNftSearchValidationChange(false);
               expect(component.nftDropdownValidationErrors()).toEqual([]);
          });
     });

     // ---------------------------------------------------------------------
     // Getters / setters
     // ---------------------------------------------------------------------

     describe('uri getter / setter', () => {
          it('should get uri from store', () => {
               nftCreateStoreService.initialURI.set('https://example.com');
               expect(component.uri).toBe('https://example.com');
          });

          it('should set uri in store', () => {
               component.uri = 'https://new.com';
               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('initialURI', 'https://new.com');
          });
     });

     describe('nftOwnerAddress getter / setter', () => {
          it('should get nftOwnerAddress from store', () => {
               nftCreateStoreService.nftOwnerAddress.set('rOwner');
               expect(component.nftOwnerAddress).toBe('rOwner');
          });

          it('should set nftOwnerAddress in store', () => {
               component.nftOwnerAddress = 'rNewOwner';
               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftOwnerAddress', 'rNewOwner');
          });
     });

     describe('nftId getter / setter', () => {
          it('should get nftId from store', () => {
               nftCreateStoreService.nftId.set('nft-1');
               expect(component.nftId).toBe('nft-1');
          });

          it('should set nftId in store', () => {
               component.nftId = 'nft-2';
               expect(nftCreateStoreService.setField).toHaveBeenCalledWith('nftId', 'nft-2');
          });
     });

     // ---------------------------------------------------------------------
     // ThemeService integration
     // ---------------------------------------------------------------------

     describe('ThemeService integration', () => {
          it('should expose isDark signal', () => {
               expect(component.isDark).toBeDefined();
          });

          it('should reflect darkMode$ value', () => {
               expect(component.isDark()).toBeFalse();
          });
     });

     // ---------------------------------------------------------------------
     // Reactivity
     // ---------------------------------------------------------------------

     describe('Reactivity', () => {
          it('should react to nftItems changes', () => {
               nftUtilService.nftItems.set([{ id: 'nft3', display: 'NFT 3' }]);
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.items).toEqual([{ id: 'nft3', display: 'NFT 3' }]);
          });

          it('should react to selectedNftItem changes', () => {
               nftUtilService.selectedNftItem.set({ id: 'nft2', display: 'NFT 2' });
               fixture.detectChanges();
               const dropdown = fixture.debugElement.query(By.directive(StubSelectSearchDropdownComponent));
               expect(dropdown.componentInstance.value).toEqual({ id: 'nft2', display: 'NFT 2' });
          });

          it('should react to initialURI changes', () => {
               nftCreateStoreService.initialURI.set('');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).not.toContain('URI Value');

               nftCreateStoreService.initialURI.set('https://example.com');
               fixture.detectChanges();
               expect(fixture.nativeElement.textContent).toContain('URI Value');
          });

          it('should react to nftOwnerAddress changes', () => {
               nftCreateStoreService.nftOwnerAddress.set('rOwner1');
               fixture.detectChanges();
               const input: HTMLInputElement = fixture.nativeElement.querySelector('input[placeholder="r..."]');
               expect(input.value).toBe('rOwner1');
          });
     });

     // ---------------------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle empty nftItems', () => {
               nftUtilService.nftItems.set([]);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle null selectedNftItem', () => {
               nftUtilService.selectedNftItem.set(null);
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should handle empty nftFlags', () => {
               nftUtilService.nftFlags.set({});
               expect(() => fixture.detectChanges()).not.toThrow();
          });

          it('should destroy without errors', () => {
               expect(() => fixture.destroy()).not.toThrow();
          });
     });
});
