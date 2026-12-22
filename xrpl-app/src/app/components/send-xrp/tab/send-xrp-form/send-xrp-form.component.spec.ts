import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA, signal } from '@angular/core';

import { SendXrpFormComponent } from './send-xrp-form.component';

import { TransactionUiService } from '../../../../services/transaction-ui/transaction-ui.service';
import { AccountConfiguratorStoreService } from '../../../../services/account-configurator/account-configurator-store/account-configurator-store.service';
import { AccountConfiguratorUtilService } from '../../../../services/account-configurator/account-configurator-util/account-configurator-util.service';
import { UtilsService } from '../../../../services/utils/util-service/utils.service';
import { XrplTxOptionsStore } from '../../../shared/stores/xrpl-tx-options.store';
import { XrplService } from '../../../../services/xrpl-services/xrpl.service';
import { XrplCacheService } from '../../../../services/xrpl-cache/xrpl-cache.service';
import { ConnectionGuardService } from '../../../../services/shared/connection-guard/connection-guard.service';
import { AmountValidatorService } from '../../../../services/shared/validators/amount-validator/amount-validator.service';

import { SelectSearchDropdownComponent } from '../../../shared/ui-components/select-search-dropdown/select-search-dropdown.component';
import { TransactionOptionsSectionComponent } from '../../../shared/transaction-options-section/transaction-options-section.component';
import { FieldHelperComponent } from '../../../shared/field-helper/field-helper.component';
import { InputIconsComponent } from '../../../shared/input-icons/input-icons.component';

import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('SendXrpFormComponent', () => {
     let fixture: ComponentFixture<SendXrpFormComponent>;
     let component: SendXrpFormComponent;

     let txUiServiceMock: any;
     let accountConfiguratorStoreMock: any;
     let utilsServiceMock: any;
     let xrplTxOptionsStoreMock: any;
     let xrplServiceMock: any;
     let xrplCacheMock: any;
     let connectionGuardMock: any;
     let amountValidatorMock: any;

     let amountSignal: ReturnType<typeof signal<any>>;
     let wantsOptionsSignal: ReturnType<typeof signal<boolean>>;
     let spendableXrpSignal: ReturnType<typeof signal<string>>;

     const validAddress = 'rUqUMgjCB4hq4rbCnNFx7WGMK2zhyvKcxe';
     const anotherValidAddress = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';

     beforeEach(async () => {
          amountSignal = signal<any>('10');
          wantsOptionsSignal = signal(false);
          spendableXrpSignal = signal('100');

          txUiServiceMock = {
               wantsOptions: wantsOptionsSignal,
          };

          accountConfiguratorStoreMock = {
               amount: amountSignal,
               multiSignAddress: signal(''),
               multiSignSeeds: signal(''),
               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    if (field === 'amount') {
                         amountSignal.set(value);
                    }
               }),
          };

          utilsServiceMock = {
               preventNegative: jasmine.createSpy('preventNegative'),
               getMultiSignAddress: jasmine.createSpy('getMultiSignAddress').and.returnValue([]),
               getMultiSignSeeds: jasmine.createSpy('getMultiSignSeeds').and.returnValue([]),
          };

          xrplTxOptionsStoreMock = {
               isMemoEnabled: signal(false),
               useMultiSign: signal(false),
               isRegularKeyAddress: signal(false),
               isTicket: signal(false),
               isSimulateEnabled: signal(false),
          };

          xrplServiceMock = {
               baseFee$: signal(12),
          };

          xrplCacheMock = {
               getFee: jasmine.createSpy('getFee').and.resolveTo('12'),
          };

          connectionGuardMock = {
               isConnectionReady: jasmine.createSpy('isConnectionReady').and.returnValue(true),
          };

          amountValidatorMock = {
               isAmountValid: jasmine.createSpy('isAmountValid').and.returnValue(true),
               isAmountInvalid: jasmine.createSpy('isAmountInvalid').and.returnValue(false),
               isAmountOverSpendable: jasmine.createSpy('isAmountOverSpendable').and.returnValue(false),
               spendableXrp: spendableXrpSignal,
               onAmountInput: jasmine.createSpy('onAmountInput'),
               onAmountBlur: jasmine.createSpy('onAmountBlur'),
               onAmountKeyPress: jasmine.createSpy('onAmountKeyPress'),
          };

          await TestBed.configureTestingModule({
               imports: [SendXrpFormComponent],
               providers: [
                    { provide: TransactionUiService, useValue: txUiServiceMock },
                    { provide: AccountConfiguratorStoreService, useValue: accountConfiguratorStoreMock },
                    { provide: AccountConfiguratorUtilService, useValue: {} },
                    { provide: UtilsService, useValue: utilsServiceMock },
                    { provide: XrplTxOptionsStore, useValue: xrplTxOptionsStoreMock },
                    { provide: XrplService, useValue: xrplServiceMock },
                    { provide: XrplCacheService, useValue: xrplCacheMock },
                    { provide: ConnectionGuardService, useValue: connectionGuardMock },
                    { provide: AmountValidatorService, useValue: amountValidatorMock },
                    {
                         provide: LUCIDE_ICONS,
                         useValue: new LucideIconProvider(icons),
                         multi: true,
                    },
               ],
               schemas: [NO_ERRORS_SCHEMA],
          })
               // These child components are not the subject of this spec.
               // Removing them keeps the tests focused on SendXrpFormComponent.
               .overrideComponent(SendXrpFormComponent, {
                    remove: {
                         imports: [SelectSearchDropdownComponent, TransactionOptionsSectionComponent, FieldHelperComponent, InputIconsComponent],
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(SendXrpFormComponent);
          component = fixture.componentInstance;

          fixture.componentRef.setInput('view', {});
          fixture.componentRef.setInput('info', {});
          fixture.componentRef.setInput('destinationItems', []);
          fixture.componentRef.setInput('selectedDestinationItem', null);
          fixture.componentRef.setInput('destinationSearchQuery', '');
          fixture.componentRef.setInput('wantsOptions', false);
          fixture.componentRef.setInput('tab', 'sendXrp');

          fixture.detectChanges();
     });

     afterEach(() => {
          fixture.destroy();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ---------------------------------------------------------
     // Dependency injection
     // ---------------------------------------------------------

     describe('Service injections', () => {
          it('should inject the transaction UI service', () => {
               expect(component.txUiService).toBe(txUiServiceMock);
          });

          it('should inject the account configurator store', () => {
               expect(component.accountConfiguratorStoreService).toBe(accountConfiguratorStoreMock);
          });

          it('should inject the utility service', () => {
               expect(component.utilsService).toBe(utilsServiceMock);
          });

          it('should inject the XRPL transaction options store', () => {
               expect(component.xrplTxOptionsStore).toBe(xrplTxOptionsStoreMock);
          });

          it('should inject the amount validator service', () => {
               expect(component.amountValidatorService).toBe(amountValidatorMock);
          });

          it('should inject the connection guard service', () => {
               expect(component.connectionGuard).toBe(connectionGuardMock);
          });
     });

     // ---------------------------------------------------------
     // Inputs
     // ---------------------------------------------------------

     describe('Inputs', () => {
          it('should accept all required inputs', () => {
               expect(component.view()).toEqual({});
               expect(component.info()).toEqual({});
               expect(component.destinationItems()).toEqual([]);
               expect(component.selectedDestinationItem()).toBeNull();
               expect(component.destinationSearchQuery()).toBe('');
               expect(component.wantsOptions()).toBeFalse();
               expect(component.tab()).toBe('sendXrp');
          });

          it('should initialize canSubmit to false', () => {
               expect(component.canSubmit()).toBeFalse();
          });

          it('should initialize currentAddress to an empty string', () => {
               expect(component.currentAddress()).toBe('');
          });

          it('should initialize lastIntendedDestination to an empty string', () => {
               expect(component.lastIntendedDestination()).toBe('');
          });

          it('should accept destination item changes', () => {
               const items = [{ id: validAddress, display: 'Destination 1' }];

               fixture.componentRef.setInput('destinationItems', items);
               fixture.detectChanges();

               expect(component.destinationItems()).toEqual(items);
          });

          it('should accept permissioned domain items', () => {
               const domains = [{ id: 'domain-1', display: 'Domain 1' }];

               fixture.componentRef.setInput('permissionedDomainItems', domains);
               fixture.detectChanges();

               expect(component.permissionedDomainItems()).toEqual(domains);
          });

          it('should accept selected destination address changes', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.detectChanges();

               expect(component.selectedDestinationAddress()).toBe(validAddress);
          });

          it('should accept current wallet address changes', () => {
               fixture.componentRef.setInput('currentAddress', validAddress);
               fixture.detectChanges();

               expect(component.currentAddress()).toBe(validAddress);
          });

          it('should accept last intended destination changes', () => {
               fixture.componentRef.setInput('lastIntendedDestination', anotherValidAddress);
               fixture.detectChanges();

               expect(component.lastIntendedDestination()).toBe(anotherValidAddress);
          });
     });

     // ---------------------------------------------------------
     // Initial UI state
     // ---------------------------------------------------------

     describe('Initial state', () => {
          it('should initialize destination validity to false', () => {
               expect(component.isDestinationValid()).toBeFalse();
          });

          it('should initialize all helper visibility signals to false', () => {
               expect(component.showSendXrpDestinationHelper()).toBeFalse();
               expect(component.showSendXrpAmountHelper()).toBeFalse();
               expect(component.showOptionalFieldsHelper()).toBeFalse();
          });

          it('should initialize isFocused to false', () => {
               expect(component.isFocused()).toBeFalse();
          });

          it('should initialize hasUserInteracted to false', () => {
               expect(component.hasUserInteracted()).toBeFalse();
          });

          it('should expose the helper item collections', () => {
               expect(component.optionalFieldsHelperItems).toBeTruthy();
               expect(component.sendXrpDestinationHelperItems).toBeTruthy();
               expect(component.sendXrpAmountHelperItems).toBeTruthy();
          });
     });

     // ---------------------------------------------------------
     // Amount getter and setter
     // ---------------------------------------------------------

     describe('amount getter and setter', () => {
          it('should return the amount from the store', () => {
               amountSignal.set('25.5');

               expect(component.amount).toBe('25.5');
          });

          it('should convert a numeric amount to a string', () => {
               amountSignal.set(10);

               expect(component.amount).toBe('10');
          });

          it('should return an empty string when the amount is null', () => {
               amountSignal.set(null);

               expect(component.amount).toBe('');
          });

          it('should return an empty string when the amount is undefined', () => {
               amountSignal.set(undefined);

               expect(component.amount).toBe('');
          });

          it('should update the amount through the store setter', () => {
               component.amount = '12.5';

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('amount', '12.5');
               expect(amountSignal()).toBe('12.5');
          });

          it('should allow clearing the amount', () => {
               component.amount = '';

               expect(amountSignal()).toBe('');
          });
     });

     // ---------------------------------------------------------
     // Destination resolution
     // ---------------------------------------------------------

     describe('resolvedDestinationAddress', () => {
          it('should use selectedDestinationAddress when provided', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.componentRef.setInput('destinationSearchQuery', '');
               fixture.detectChanges();

               expect(component.resolvedDestinationAddress()).toBe(validAddress);
          });

          it('should fall back to destinationSearchQuery when no selected address exists', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', '');
               fixture.componentRef.setInput('destinationSearchQuery', validAddress);
               fixture.detectChanges();

               expect(component.resolvedDestinationAddress()).toBe(validAddress);
          });

          it('should trim the selected destination address', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', `  ${validAddress}  `);
               fixture.detectChanges();

               expect(component.resolvedDestinationAddress()).toBe(validAddress);
          });

          it('should trim the search query fallback', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', '');
               fixture.componentRef.setInput('destinationSearchQuery', `  ${validAddress}  `);
               fixture.detectChanges();

               expect(component.resolvedDestinationAddress()).toBe(validAddress);
          });

          it('should return an empty string when both destination sources are empty', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', '');
               fixture.componentRef.setInput('destinationSearchQuery', '');
               fixture.detectChanges();

               expect(component.resolvedDestinationAddress()).toBe('');
          });

          it('should prefer the selected destination over the search query', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.componentRef.setInput('destinationSearchQuery', anotherValidAddress);
               fixture.detectChanges();

               expect(component.resolvedDestinationAddress()).toBe(validAddress);
          });
     });

     // ---------------------------------------------------------
     // Current wallet destination check
     // ---------------------------------------------------------

     describe('isSendingToCurrentWallet', () => {
          it('should return true when destination matches the current wallet', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.componentRef.setInput('currentAddress', validAddress);
               fixture.detectChanges();

               expect(component.isSendingToCurrentWallet()).toBeTrue();
          });

          it('should return false when destination differs from the current wallet', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.componentRef.setInput('currentAddress', anotherValidAddress);
               fixture.detectChanges();

               expect(component.isSendingToCurrentWallet()).toBeFalse();
          });

          it('should return false when the current address is empty', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.componentRef.setInput('currentAddress', '');
               fixture.detectChanges();

               expect(component.isSendingToCurrentWallet()).toBeFalse();
          });

          it('should return false when the destination is empty', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', '');
               fixture.componentRef.setInput('destinationSearchQuery', '');
               fixture.componentRef.setInput('currentAddress', validAddress);
               fixture.detectChanges();

               expect(component.isSendingToCurrentWallet()).toBeFalse();
          });

          it('should trim both addresses before comparing them', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', ` ${validAddress} `);
               fixture.componentRef.setInput('currentAddress', ` ${validAddress} `);
               fixture.detectChanges();

               expect(component.isSendingToCurrentWallet()).toBeTrue();
          });
     });

     // ---------------------------------------------------------
     // Destination validation
     // ---------------------------------------------------------

     describe('onDestinationValidationChange', () => {
          it('should accept true for a valid XRPL address', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.detectChanges();

               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeTrue();
          });

          it('should reject true when the destination is empty', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', '');
               fixture.componentRef.setInput('destinationSearchQuery', '');
               fixture.detectChanges();

               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeFalse();
          });

          it('should reject true when the destination is not a valid XRPL address', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', 'not-an-xrpl-address');
               fixture.detectChanges();

               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeFalse();
          });

          it('should reject false even when the address is valid', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.detectChanges();

               component.onDestinationValidationChange(false);

               expect(component.isDestinationValid()).toBeFalse();
          });

          it('should accept a valid address from the search query fallback', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', '');
               fixture.componentRef.setInput('destinationSearchQuery', validAddress);
               fixture.detectChanges();

               component.onDestinationValidationChange(true);

               expect(component.isDestinationValid()).toBeTrue();
          });
     });

     describe('destination validation effect', () => {
          it('should mark a valid resolved address as valid', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.detectChanges();

               expect(component.isDestinationValid()).toBeTrue();
          });

          it('should mark an invalid resolved address as invalid', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', 'invalid-address');
               fixture.detectChanges();

               expect(component.isDestinationValid()).toBeFalse();
          });

          it('should mark an empty destination as invalid', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', '');
               fixture.componentRef.setInput('destinationSearchQuery', '');
               fixture.detectChanges();

               expect(component.isDestinationValid()).toBeFalse();
          });
     });

     // ---------------------------------------------------------
     // User interaction state
     // ---------------------------------------------------------

     describe('markUserInteracted', () => {
          it('should set hasUserInteracted to true', () => {
               component.markUserInteracted();

               expect(component.hasUserInteracted()).toBeTrue();
          });

          it('should remain true when called multiple times', () => {
               component.markUserInteracted();
               component.markUserInteracted();

               expect(component.hasUserInteracted()).toBeTrue();
          });
     });

     describe('resetValidationState', () => {
          it('should reset hasUserInteracted', () => {
               component.markUserInteracted();

               component.resetValidationState();

               expect(component.hasUserInteracted()).toBeFalse();
          });

          it('should reset destination validity', () => {
               component.isDestinationValid.set(true);

               component.resetValidationState();

               expect(component.isDestinationValid()).toBeFalse();
          });

          it('should clear options validation state', () => {
               component.onOptionsValidationChange({
                    hasError: true,
                    message: 'Invalid options',
                    errors: ['Invalid option'],
               });

               component.resetValidationState();

               expect(component.validationErrorMessages()).not.toContain('Invalid option');
          });

          it('should reset all validation state together', () => {
               component.markUserInteracted();
               component.isDestinationValid.set(true);
               component.onOptionsValidationChange({
                    hasError: true,
                    message: 'Invalid options',
                    errors: ['Invalid option'],
               });

               component.resetValidationState();

               expect(component.hasUserInteracted()).toBeFalse();
               expect(component.isDestinationValid()).toBeFalse();
               expect(component.validationErrorMessages()).not.toContain('Invalid option');
          });
     });

     // ---------------------------------------------------------
     // Remaining spendable XRP
     // ---------------------------------------------------------

     describe('remainingSpendableXrp', () => {
          it('should calculate the remaining spendable balance', () => {
               spendableXrpSignal.set('100');
               amountSignal.set('25');

               expect(component.remainingSpendableXrp()).toBe('75');
          });

          it('should calculate remaining balance with decimal XRP amounts', () => {
               spendableXrpSignal.set('10');
               amountSignal.set('2.5');

               expect(component.remainingSpendableXrp()).toBe('7.5');
          });

          it('should preserve six-decimal XRP precision', () => {
               spendableXrpSignal.set('1');
               amountSignal.set('0.000001');

               expect(component.remainingSpendableXrp()).toBe('0.999999');
          });

          it('should return zero when the amount equals the spendable balance', () => {
               spendableXrpSignal.set('10');
               amountSignal.set('10');

               expect(component.remainingSpendableXrp()).toBe('0');
          });

          it('should not return a negative remaining balance', () => {
               spendableXrpSignal.set('10');
               amountSignal.set('15');

               expect(component.remainingSpendableXrp()).toBe('0');
          });

          it('should return the spendable balance when the amount is invalid', () => {
               spendableXrpSignal.set('10');
               amountSignal.set('invalid');

               expect(component.remainingSpendableXrp()).toBe('10');
          });

          it('should return the spendable balance when the amount is empty', () => {
               spendableXrpSignal.set('10');
               amountSignal.set('');

               expect(component.remainingSpendableXrp()).toBe('10');
          });

          it('should handle a spendable balance with fractional XRP', () => {
               spendableXrpSignal.set('10.123456');
               amountSignal.set('0.123456');

               expect(component.remainingSpendableXrp()).toBe('10');
          });
     });

     // ---------------------------------------------------------
     // Max amount
     // ---------------------------------------------------------

     describe('setMaxAmount', () => {
          it('should subtract the network fee from the spendable balance', async () => {
               spendableXrpSignal.set('10');
               xrplCacheMock.getFee.and.resolveTo('12');

               await component.setMaxAmount();

               expect(accountConfiguratorStoreMock.setField).toHaveBeenCalledWith('amount', '9.999988');
          });

          it('should use the fee returned by the XRPL cache', async () => {
               spendableXrpSignal.set('5');
               xrplCacheMock.getFee.and.resolveTo('20');

               await component.setMaxAmount();

               expect(xrplCacheMock.getFee).toHaveBeenCalledWith(xrplServiceMock, false);
               expect(amountSignal()).toBe('4.99998');
          });

          it('should use the base fee when fetching the fee fails', async () => {
               spendableXrpSignal.set('10');
               xrplCacheMock.getFee.and.rejectWith(new Error('Fee unavailable'));
               xrplServiceMock.baseFee$.set(15);

               await component.setMaxAmount();

               expect(amountSignal()).toBe('9.999985');
          });

          it('should use the default fee when the cache returns a non-numeric fee and the call does not throw', async () => {
               spendableXrpSignal.set('10');
               xrplCacheMock.getFee.and.resolveTo('invalid');

               await component.setMaxAmount();

               // The default fee is 12 drops.
               expect(amountSignal()).toBe('9.999988');
          });

          it('should use the default fee when the fallback base fee is invalid', async () => {
               spendableXrpSignal.set('10');
               xrplCacheMock.getFee.and.rejectWith(new Error('Fee unavailable'));
               xrplServiceMock.baseFee$.set(0);

               await component.setMaxAmount();

               expect(amountSignal()).toBe('9.999988');
          });

          it('should not set a negative amount when the fee exceeds the spendable balance', async () => {
               spendableXrpSignal.set('0.000005');
               xrplCacheMock.getFee.and.resolveTo('12');

               await component.setMaxAmount();

               expect(amountSignal()).toBe('0');
          });

          it('should calculate the fee using the multisign signer count', async () => {
               spendableXrpSignal.set('10');
               xrplTxOptionsStoreMock.useMultiSign.set(true);
               utilsServiceMock.getMultiSignAddress.and.returnValue(['rSigner1', 'rSigner2']);

               await component.setMaxAmount();

               // Three fee units: the transaction plus two signers.
               expect(utilsServiceMock.getMultiSignAddress).toHaveBeenCalled();
               expect(amountSignal()).toBe('9.999964');
          });

          it('should fall back to multisign seeds when no signer addresses are returned', async () => {
               spendableXrpSignal.set('10');
               xrplTxOptionsStoreMock.useMultiSign.set(true);
               utilsServiceMock.getMultiSignAddress.and.returnValue([]);
               utilsServiceMock.getMultiSignSeeds.and.returnValue(['seed1', 'seed2']);

               await component.setMaxAmount();

               expect(utilsServiceMock.getMultiSignSeeds).toHaveBeenCalled();
               expect(amountSignal()).toBe('9.999964');
          });

          it('should not calculate multisign fees when multisign is disabled', async () => {
               spendableXrpSignal.set('10');
               xrplTxOptionsStoreMock.useMultiSign.set(false);

               await component.setMaxAmount();

               expect(utilsServiceMock.getMultiSignAddress).not.toHaveBeenCalled();
               expect(utilsServiceMock.getMultiSignSeeds).not.toHaveBeenCalled();
               expect(amountSignal()).toBe('9.999988');
          });

          it('should not change the amount when the spendable balance cannot be converted to drops', async () => {
               spendableXrpSignal.set('invalid');
               amountSignal.set('5');

               await component.setMaxAmount();

               expect(accountConfiguratorStoreMock.setField).not.toHaveBeenCalled();
               expect(amountSignal()).toBe('5');
          });

          it('should not change the amount when the spendable balance is empty', async () => {
               spendableXrpSignal.set('');
               amountSignal.set('5');

               await component.setMaxAmount();

               expect(accountConfiguratorStoreMock.setField).not.toHaveBeenCalled();
               expect(amountSignal()).toBe('5');
          });
     });

     // ---------------------------------------------------------
     // Options validation
     // ---------------------------------------------------------

     describe('onOptionsValidationChange', () => {
          it('should store options validation errors', () => {
               component.onOptionsValidationChange({
                    hasError: true,
                    message: 'Invalid transaction options',
                    errors: ['Invalid memo', 'Invalid ticket'],
               });

               expect(component.validationErrorMessages()).toContain('Invalid memo');
               expect(component.validationErrorMessages()).toContain('Invalid ticket');
          });

          it('should clear options errors when validation succeeds', () => {
               component.onOptionsValidationChange({
                    hasError: true,
                    message: 'Invalid options',
                    errors: ['Invalid memo'],
               });

               component.onOptionsValidationChange({
                    hasError: false,
                    message: '',
                    errors: [],
               });

               expect(component.validationErrorMessages()).not.toContain('Invalid memo');
          });

          it('should use an empty message when message is null', () => {
               component.onOptionsValidationChange({
                    hasError: true,
                    message: null as any,
                    errors: ['Invalid option'],
               });

               expect(component.validationErrorMessages()).toContain('Invalid option');
          });

          it('should use an empty errors array when errors is null', () => {
               component.onOptionsValidationChange({
                    hasError: true,
                    message: 'Invalid options',
                    errors: null as any,
               });

               expect(component.validationErrorMessages()).not.toContain('');
          });

          it('should not include option errors when wantsOptions is false', () => {
               fixture.componentRef.setInput('wantsOptions', false);
               fixture.detectChanges();

               component.onOptionsValidationChange({
                    hasError: true,
                    message: 'Invalid options',
                    errors: ['Invalid memo'],
               });

               expect(component.validationErrorMessages()).not.toContain('Invalid memo');
          });

          it('should include option errors when wantsOptions is true', () => {
               fixture.componentRef.setInput('wantsOptions', true);
               fixture.detectChanges();

               component.onOptionsValidationChange({
                    hasError: true,
                    message: 'Invalid options',
                    errors: ['Invalid memo'],
               });

               expect(component.validationErrorMessages()).toContain('Invalid memo');
          });
     });

     // ---------------------------------------------------------
     // Validation error messages
     // ---------------------------------------------------------

     describe('validationErrorMessages', () => {
          it('should report a missing destination', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', '');
               fixture.componentRef.setInput('destinationSearchQuery', '');
               fixture.detectChanges();

               expect(component.validationErrorMessages()).toContain('Destination address is required.');
          });

          it('should report an invalid destination', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', 'invalid-address');
               fixture.detectChanges();

               expect(component.validationErrorMessages()).toContain('Destination address is invalid. Please enter a valid XRP address.');
          });

          it('should report a destination matching the current wallet', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.componentRef.setInput('currentAddress', validAddress);
               fixture.detectChanges();

               expect(component.validationErrorMessages()).toContain('Destination cannot be the currently active wallet.');
          });

          it('should report an invalid amount', () => {
               amountValidatorMock.isAmountInvalid.and.returnValue(true);

               expect(component.validationErrorMessages()).toContain('Amount must be a positive number greater than 0.');
          });

          it('should report an amount exceeding spendable balance', () => {
               amountValidatorMock.isAmountOverSpendable.and.returnValue(true);
               spendableXrpSignal.set('10');

               expect(component.validationErrorMessages()).toContain('Amount exceeds your spendable balance of 10 XRP.');
          });

          it('should report multiple validation errors together', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', '');
               fixture.componentRef.setInput('destinationSearchQuery', '');
               fixture.detectChanges();

               amountValidatorMock.isAmountInvalid.and.returnValue(true);
               amountValidatorMock.isAmountOverSpendable.and.returnValue(true);

               const errors = component.validationErrorMessages();

               expect(errors).toContain('Destination address is required.');
               expect(errors).toContain('Amount must be a positive number greater than 0.');
               expect(errors).toContain('Amount exceeds your spendable balance of 100 XRP.');
          });

          it('should not include options errors when options are disabled', () => {
               fixture.componentRef.setInput('wantsOptions', false);
               fixture.detectChanges();

               component.onOptionsValidationChange({
                    hasError: true,
                    message: 'Invalid options',
                    errors: ['Invalid memo'],
               });

               expect(component.validationErrorMessages()).not.toContain('Invalid memo');
          });
     });

     describe('hasValidationErrors', () => {
          it('should return true when validation errors exist', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', '');
               fixture.componentRef.setInput('destinationSearchQuery', '');
               fixture.detectChanges();

               expect(component.hasValidationErrors()).toBeTrue();
          });

          it('should return false when there are no validation errors', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.detectChanges();

               component.onDestinationValidationChange(true);
               amountValidatorMock.isAmountInvalid.and.returnValue(false);
               amountValidatorMock.isAmountOverSpendable.and.returnValue(false);

               expect(component.hasValidationErrors()).toBeFalse();
          });
     });

     // ---------------------------------------------------------
     // canSendXrp
     // ---------------------------------------------------------

     describe('canSendXrp', () => {
          beforeEach(() => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.componentRef.setInput('currentAddress', anotherValidAddress);
               fixture.detectChanges();

               component.onDestinationValidationChange(true);
               amountValidatorMock.isAmountValid.and.returnValue(true);
               amountValidatorMock.isAmountOverSpendable.and.returnValue(false);
               connectionGuardMock.isConnectionReady.and.returnValue(true);
          });

          it('should return true when all send requirements are satisfied', () => {
               expect(component.canSendXrp()).toBeTrue();
          });

          it('should return false when the connection is not ready', () => {
               connectionGuardMock.isConnectionReady.and.returnValue(false);

               expect(component.canSendXrp()).toBeFalse();
          });

          it('should return false when sending to the current wallet', () => {
               fixture.componentRef.setInput('currentAddress', validAddress);
               fixture.detectChanges();

               expect(component.canSendXrp()).toBeFalse();
          });

          it('should return false when the destination is missing', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', '');
               fixture.componentRef.setInput('destinationSearchQuery', '');
               fixture.detectChanges();

               expect(component.canSendXrp()).toBeFalse();
          });

          it('should return false when the destination is invalid', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', 'invalid-address');
               fixture.detectChanges();

               expect(component.canSendXrp()).toBeFalse();
          });

          it('should return false when the amount is invalid', () => {
               amountValidatorMock.isAmountValid.and.returnValue(false);

               expect(component.canSendXrp()).toBeFalse();
          });

          it('should return false when the amount exceeds spendable balance', () => {
               amountValidatorMock.isAmountOverSpendable.and.returnValue(true);

               expect(component.canSendXrp()).toBeFalse();
          });

          it('should return false when enabled options contain errors', () => {
               fixture.componentRef.setInput('wantsOptions', true);
               fixture.detectChanges();

               component.onOptionsValidationChange({
                    hasError: true,
                    message: 'Invalid options',
                    errors: ['Invalid memo'],
               });

               expect(component.canSendXrp()).toBeFalse();
          });

          it('should ignore options errors when options are disabled', () => {
               fixture.componentRef.setInput('wantsOptions', false);
               fixture.detectChanges();

               component.onOptionsValidationChange({
                    hasError: true,
                    message: 'Invalid options',
                    errors: ['Invalid memo'],
               });

               expect(component.canSendXrp()).toBeTrue();
          });
     });

     // ---------------------------------------------------------
     // canSendXrpChange output
     // ---------------------------------------------------------

     describe('canSendXrpChange output', () => {
          it('should emit the current send validation status', () => {
               const emittedValues: boolean[] = [];

               component.canSendXrpChange.subscribe(value => {
                    emittedValues.push(value);
               });

               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.componentRef.setInput('currentAddress', anotherValidAddress);
               fixture.detectChanges();

               component.onDestinationValidationChange(true);
               fixture.detectChanges();

               expect(emittedValues).toContain(true);
          });

          it('should emit false when the destination is missing', () => {
               const emittedValues: boolean[] = [];

               component.canSendXrpChange.subscribe(value => {
                    emittedValues.push(value);
               });

               fixture.componentRef.setInput('selectedDestinationAddress', '');
               fixture.componentRef.setInput('destinationSearchQuery', '');
               fixture.detectChanges();

               expect(emittedValues).toContain(false);
          });
     });

     // ---------------------------------------------------------
     // Option state
     // ---------------------------------------------------------

     describe('hasAnyOptionEnabled', () => {
          it('should return false when all options are disabled', () => {
               expect(component.hasAnyOptionEnabled()).toBeFalse();
          });

          it('should return true when memo is enabled', () => {
               xrplTxOptionsStoreMock.isMemoEnabled.set(true);

               expect(component.hasAnyOptionEnabled()).toBeTrue();
          });

          it('should return true when multisigning is enabled', () => {
               xrplTxOptionsStoreMock.useMultiSign.set(true);

               expect(component.hasAnyOptionEnabled()).toBeTrue();
          });

          it('should return true when regular key is enabled', () => {
               xrplTxOptionsStoreMock.isRegularKeyAddress.set(true);

               expect(component.hasAnyOptionEnabled()).toBeTrue();
          });

          it('should return true when tickets are enabled', () => {
               xrplTxOptionsStoreMock.isTicket.set(true);

               expect(component.hasAnyOptionEnabled()).toBeTrue();
          });

          it('should return true when simulation is enabled', () => {
               xrplTxOptionsStoreMock.isSimulateEnabled.set(true);

               expect(component.hasAnyOptionEnabled()).toBeTrue();
          });
     });

     // ---------------------------------------------------------
     // Helper toggles
     // ---------------------------------------------------------

     describe('toggleDestinationHelper', () => {
          it('should show the destination helper', () => {
               component.toggleDestinationHelper();

               expect(component.showSendXrpDestinationHelper()).toBeTrue();
          });

          it('should hide the destination helper when toggled twice', () => {
               component.toggleDestinationHelper();
               component.toggleDestinationHelper();

               expect(component.showSendXrpDestinationHelper()).toBeFalse();
          });
     });

     describe('toggleAmountHelper', () => {
          it('should show the amount helper', () => {
               component.toggleAmountHelper();

               expect(component.showSendXrpAmountHelper()).toBeTrue();
          });

          it('should hide the amount helper when toggled twice', () => {
               component.toggleAmountHelper();
               component.toggleAmountHelper();

               expect(component.showSendXrpAmountHelper()).toBeFalse();
          });
     });

     describe('toggleOptionalFieldsHelper', () => {
          it('should show the optional fields helper', () => {
               component.toggleOptionalFieldsHelper();

               expect(component.showOptionalFieldsHelper()).toBeTrue();
          });

          it('should hide the optional fields helper when toggled twice', () => {
               component.toggleOptionalFieldsHelper();
               component.toggleOptionalFieldsHelper();

               expect(component.showOptionalFieldsHelper()).toBeFalse();
          });
     });

     // ---------------------------------------------------------
     // Template rendering
     // ---------------------------------------------------------

     describe('Template rendering', () => {
          it('should render the Payment Details heading', () => {
               expect(fixture.nativeElement.textContent).toContain('Payment Details');
          });

          it('should render the Destination label', () => {
               expect(fixture.nativeElement.textContent).toContain('Destination');
          });

          it('should render the XRP Amount label', () => {
               expect(fixture.nativeElement.textContent).toContain('XRP Amount');
          });

          it('should render the destination dropdown element', () => {
               expect(fixture.nativeElement.querySelector('app-select-search-dropdown')).toBeTruthy();
          });

          it('should render the amount input', () => {
               expect(fixture.nativeElement.querySelector('input[inputmode="decimal"]')).toBeTruthy();
          });

          it('should render the Max button', () => {
               const buttons = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];

               expect(buttons.some(button => button.textContent?.trim() === 'Max')).toBeTrue();
          });

          it('should show the current-wallet warning when destination matches current wallet', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.componentRef.setInput('currentAddress', validAddress);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('This is your currently active wallet. You cannot send XRP to yourself.');
          });

          it('should not show the current-wallet warning for a different destination', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', validAddress);
               fixture.componentRef.setInput('currentAddress', anotherValidAddress);
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).not.toContain('This is your currently active wallet.');
          });

          it('should show the spendable balance when the amount is not over spendable', () => {
               amountValidatorMock.isAmountOverSpendable.and.returnValue(false);
               spendableXrpSignal.set('100');
               amountSignal.set('10');
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Remaining spendable:');
               expect(fixture.nativeElement.textContent).toContain('90 XRP');
          });

          it('should show the over-spendable error when the amount exceeds the balance', () => {
               amountValidatorMock.isAmountOverSpendable.and.returnValue(true);
               spendableXrpSignal.set('100');
               fixture.detectChanges();

               expect(fixture.nativeElement.textContent).toContain('Amount exceeds your spendable balance of 100 XRP.');
          });

          it('should render the optional fields section when wantsOptions is true', () => {
               fixture.componentRef.setInput('wantsOptions', true);
               fixture.detectChanges();

               expect(fixture.nativeElement.querySelector('app-transaction-options-section')).toBeTruthy();
          });

          it('should not render the optional fields section when wantsOptions is false', () => {
               fixture.componentRef.setInput('wantsOptions', false);
               fixture.detectChanges();

               expect(fixture.nativeElement.querySelector('app-transaction-options-section')).toBeFalsy();
          });

          it('should display the optional fields toggle text', () => {
               expect(fixture.nativeElement.textContent).toContain('Include option fields in transaction');
          });
     });

     // ---------------------------------------------------------
     // Edge cases
     // ---------------------------------------------------------

     describe('Edge cases', () => {
          it('should handle a null amount', () => {
               amountSignal.set(null);

               expect(component.amount).toBe('');
               expect(component.remainingSpendableXrp()).toBe('100');
          });

          it('should handle a numeric amount', () => {
               amountSignal.set(10);

               expect(component.amount).toBe('10');
               expect(component.remainingSpendableXrp()).toBe('90');
          });

          it('should handle an empty destination', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', '');
               fixture.componentRef.setInput('destinationSearchQuery', '');
               fixture.detectChanges();

               expect(component.resolvedDestinationAddress()).toBe('');
               expect(component.isSendingToCurrentWallet()).toBeFalse();
          });

          it('should handle whitespace-only destination input', () => {
               fixture.componentRef.setInput('selectedDestinationAddress', '   ');
               fixture.componentRef.setInput('destinationSearchQuery', '   ');
               fixture.detectChanges();

               expect(component.resolvedDestinationAddress()).toBe('');
          });

          it('should handle a very small XRP amount', () => {
               spendableXrpSignal.set('1');
               amountSignal.set('0.000001');

               expect(component.remainingSpendableXrp()).toBe('0.999999');
          });

          it('should handle an amount with more than six decimal places as invalid for drop conversion', () => {
               spendableXrpSignal.set('10');
               amountSignal.set('0.0000001');

               expect(component.remainingSpendableXrp()).toBe('10');
          });

          it('should handle a negative amount as invalid for drop conversion', () => {
               spendableXrpSignal.set('10');
               amountSignal.set('-1');

               expect(component.remainingSpendableXrp()).toBe('10');
          });

          it('should handle an invalid spendable balance when calculating remaining XRP', () => {
               spendableXrpSignal.set('not-a-number');
               amountSignal.set('1');

               expect(component.remainingSpendableXrp()).toBe('not-a-number');
          });
     });
});
