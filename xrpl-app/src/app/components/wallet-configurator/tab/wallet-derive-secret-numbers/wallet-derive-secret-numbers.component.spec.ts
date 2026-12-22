import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ElementRef, QueryList, signal } from '@angular/core';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';

import { WalletDeriveSecretNumbersComponent } from './wallet-derive-secret-numbers.component';
import { WalletsStoreService } from '../../../../services/wallets/wallets-store/wallets-store.service';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';
import { WalletsViewModelService } from '../../../../services/wallets/wallets-view-model/wallets-view-model.service';
import { WalletConfiguratorComponent } from '../../wallet-configurator.component';
import { ThemeService } from '../../../../services/utils/theme/theme.service';

describe('WalletDeriveSecretNumbersComponent', () => {
     let component: WalletDeriveSecretNumbersComponent;
     let fixture: ComponentFixture<WalletDeriveSecretNumbersComponent>;

     let storeMock: any;
     let utilMock: any;
     let viewModelMock: any;
     let parentMock: any;
     let themeMock: any;

     const validSecretNumbers = '123456 234567 345678 456789 567890 678901 789012 890123';

     const createInput = (value: string): HTMLInputElement => {
          const input = document.createElement('input');
          input.value = value;
          return input;
     };

     const createClipboardEvent = (value: string): ClipboardEvent => {
          const event = {
               preventDefault: jasmine.createSpy('preventDefault'),
               clipboardData: {
                    getData: jasmine.createSpy('getData').and.returnValue(value),
               },
          };

          return event as unknown as ClipboardEvent;
     };

     const createKeyboardEvent = (key: string, value = ''): KeyboardEvent => {
          const event = {
               key,
               target: { value },
               preventDefault: jasmine.createSpy('preventDefault'),
          };

          return event as unknown as KeyboardEvent;
     };

     const setSecretInputs = (count = 8): HTMLInputElement[] => {
          const inputs = Array.from({ length: count }, () => {
               const input = document.createElement('input');
               spyOn(input, 'focus');
               return input;
          });

          const queryList = new QueryList<ElementRef<HTMLInputElement>>();
          queryList.reset(inputs.map(input => new ElementRef(input)));

          component.secretInputs = queryList;

          return inputs;
     };

     beforeEach(async () => {
          storeMock = {
               secretNumbers: signal(''),
               secretNumberValid: signal(false),

               buttonLoading: () => ({
                    deriveWalletFromSecretNumbers: false,
               }),

               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    switch (field) {
                         case 'secretNumbers':
                              storeMock.secretNumbers.set(value);
                              break;

                         case 'secretNumberValid':
                              storeMock.secretNumberValid.set(value);
                              break;
                    }
               }),
          };

          utilMock = {
               isAnyButtonLoading: false,
          };

          viewModelMock = {
               activeTab: signal('deriveSecretNumbers'),
          };

          parentMock = {
               deriveWalletFromSecretNumbers: jasmine.createSpy('deriveWalletFromSecretNumbers').and.resolveTo(undefined),
          };

          themeMock = {
               darkMode$: of(false),
          };

          await TestBed.configureTestingModule({
               imports: [WalletDeriveSecretNumbersComponent],
               providers: [provideNoopAnimations(), { provide: WalletsStoreService, useValue: storeMock }, { provide: WalletsUtilService, useValue: utilMock }, { provide: WalletsViewModelService, useValue: viewModelMock }, { provide: WalletConfiguratorComponent, useValue: parentMock }, { provide: ThemeService, useValue: themeMock }],
          })
               .overrideComponent(WalletDeriveSecretNumbersComponent, {
                    set: { template: '<div></div>' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(WalletDeriveSecretNumbersComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          fixture.destroy();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // ----------------------------------------------------------------
     // Initialization and store synchronization
     // ----------------------------------------------------------------

     it('should initialize with eight empty secret number parts', () => {
          expect(component.secretNumberParts().length).toBe(8);
          expect(component.secretNumberParts()).toEqual(Array(8).fill(''));
     });

     it('should expose eight empty parts', () => {
          expect(component.emptyParts.length).toBe(8);
     });

     it('should synchronize secret numbers from the store on initialization', () => {
          storeMock.secretNumbers.set('123456 234567 345678');

          component.ngOnInit();

          expect(component.secretNumberParts()).toEqual(['123456', '234567', '345678', '', '', '', '', '']);
     });

     it('should not resynchronize when the store value has not changed', () => {
          component.onSecretNumbersPaste('123456 234567');

          const currentParts = component.secretNumberParts();

          component.ngDoCheck();

          expect(component.secretNumberParts()).toEqual(currentParts);
     });

     it('should synchronize when the store value changes while the correct tab is active', () => {
          storeMock.secretNumbers.set('111111 222222');

          component.ngDoCheck();

          expect(component.secretNumberParts().slice(0, 2)).toEqual(['111111', '222222']);
     });

     it('should not synchronize from the store when another tab is active', () => {
          component.onSecretNumbersPaste('123456 234567');

          viewModelMock.activeTab.set('createWallet');
          storeMock.secretNumbers.set('111111 222222');

          component.ngDoCheck();

          expect(component.secretNumberParts().slice(0, 2)).toEqual(['123456', '234567']);
     });

     it('should synchronize when returning to the secret numbers tab', () => {
          viewModelMock.activeTab.set('createWallet');
          storeMock.secretNumbers.set('111111 222222');

          component.ngDoCheck();

          expect(component.secretNumberParts()[0]).not.toBe('111111');

          viewModelMock.activeTab.set('deriveSecretNumbers');
          component.ngDoCheck();

          expect(component.secretNumberParts().slice(0, 2)).toEqual(['111111', '222222']);
     });

     // ----------------------------------------------------------------
     // Individual input
     // ----------------------------------------------------------------

     it('should update an individual secret number on input', () => {
          const event = {
               target: createInput('123456'),
          } as unknown as Event;

          component.onSecretPartInput(0, event);

          expect(component.secretNumberParts()[0]).toBe('123456');
          expect(storeMock.secretNumbers()).toBe('123456');
     });

     it('should remove non-numeric characters from individual input', () => {
          const event = {
               target: createInput('12a34b56'),
          } as unknown as Event;

          component.onSecretPartInput(0, event);

          expect(component.secretNumberParts()[0]).toBe('123456');
          expect(storeMock.secretNumbers()).toBe('123456');
     });

     it('should limit individual input to six digits', () => {
          const event = {
               target: createInput('123456789'),
          } as unknown as Event;

          component.onSecretPartInput(0, event);

          expect(component.secretNumberParts()[0]).toBe('123456');
     });

     it('should allow an empty individual input', () => {
          component.onSecretNumbersPaste(validSecretNumbers);

          const event = {
               target: createInput(''),
          } as unknown as Event;

          component.onSecretPartInput(0, event);

          expect(component.secretNumberParts()[0]).toBe('');
          expect(storeMock.secretNumbers()).toBe('234567 345678 456789 567890 678901 789012 890123');
     });

     it('should update the correct position when entering a secret number', () => {
          const event = {
               target: createInput('123456'),
          } as unknown as Event;

          component.onSecretPartInput(7, event);

          expect(component.secretNumberParts()[7]).toBe('123456');
          expect(component.secretNumberParts()[0]).toBe('');
     });

     it('should auto-advance when six digits are entered', () => {
          const inputs = setSecretInputs();

          const event = {
               target: createInput('123456'),
          } as unknown as Event;

          component.onSecretPartInput(0, event);

          expect(inputs[1].focus).toHaveBeenCalled();
     });

     it('should not auto-advance when fewer than six digits are entered', () => {
          const inputs = setSecretInputs();

          const event = {
               target: createInput('12345'),
          } as unknown as Event;

          component.onSecretPartInput(0, event);

          expect(inputs[1].focus).not.toHaveBeenCalled();
     });

     it('should not auto-advance from the last input', () => {
          const inputs = setSecretInputs();

          const event = {
               target: createInput('123456'),
          } as unknown as Event;

          component.onSecretPartInput(7, event);

          expect(inputs[7].focus).not.toHaveBeenCalled();
     });

     // ----------------------------------------------------------------
     // Keyboard navigation
     // ----------------------------------------------------------------

     it('should navigate to the previous input when backspace is pressed on an empty input', () => {
          const inputs = setSecretInputs();

          component.onSecretPartKeydown(1, createKeyboardEvent('Backspace', ''));

          expect(inputs[0].focus).toHaveBeenCalled();
     });

     it('should not navigate backward when backspace is pressed on a non-empty input', () => {
          const inputs = setSecretInputs();

          component.onSecretPartKeydown(1, createKeyboardEvent('Backspace', '123'));

          expect(inputs[0].focus).not.toHaveBeenCalled();
     });

     it('should not navigate backward from the first input', () => {
          const inputs = setSecretInputs();

          component.onSecretPartKeydown(0, createKeyboardEvent('Backspace', ''));

          expect(inputs[0].focus).not.toHaveBeenCalled();
     });

     it('should not navigate backward for a key other than backspace', () => {
          const inputs = setSecretInputs();

          component.onSecretPartKeydown(1, createKeyboardEvent('Enter', ''));

          expect(inputs[0].focus).not.toHaveBeenCalled();
     });

     // ----------------------------------------------------------------
     // Full phrase paste
     // ----------------------------------------------------------------

     it('should parse a full space-separated secret number string', () => {
          component.onSecretNumbersPaste(validSecretNumbers);

          expect(component.secretNumberParts()).toEqual(['123456', '234567', '345678', '456789', '567890', '678901', '789012', '890123']);

          expect(storeMock.secretNumbers()).toBe(validSecretNumbers);
     });

     it('should parse comma-separated secret numbers', () => {
          component.onSecretNumbersPaste('123456,234567,345678,456789,567890,678901,789012,890123');

          expect(component.secretNumberParts().length).toBe(8);
          expect(component.secretNumberCount()).toBe(8);
     });

     it('should parse newline-separated secret numbers', () => {
          component.onSecretNumbersPaste('123456\n234567\n345678\n456789\n567890\n678901\n789012\n890123');

          expect(component.secretNumberParts()[0]).toBe('123456');
          expect(component.secretNumberParts()[7]).toBe('890123');
     });

     it('should support mixed delimiters when pasting secret numbers', () => {
          component.onSecretNumbersPaste('123456, 234567\n345678 456789,567890 678901\n789012 890123');

          expect(component.secretNumberCount()).toBe(8);
          expect(component.isSecretNumbersValid()).toBeTrue();
     });

     it('should fill missing positions with empty strings', () => {
          component.onSecretNumbersPaste('123456 234567');

          expect(component.secretNumberParts()).toEqual(['123456', '234567', '', '', '', '', '', '']);
     });

     it('should ignore extra values after the eighth position', () => {
          component.onSecretNumbersPaste('123456 234567 345678 456789 567890 678901 789012 890123 999999');

          expect(component.secretNumberParts().length).toBe(8);
          expect(component.secretNumberParts()[7]).toBe('890123');
     });

     it('should clear all parts when an empty string is pasted', () => {
          component.onSecretNumbersPaste('');

          expect(component.secretNumberParts()).toEqual(Array(8).fill(''));
          expect(storeMock.secretNumbers()).toBe('');
          expect(storeMock.secretNumberValid()).toBeFalse();
     });

     // ----------------------------------------------------------------
     // Individual field paste
     // ----------------------------------------------------------------

     it('should prevent the default paste behavior', () => {
          const event = createClipboardEvent('123456');

          component.onSecretPartPaste(0, event);

          expect(event.preventDefault).toHaveBeenCalled();
     });

     it('should paste multiple secret numbers starting at the selected position', () => {
          const event = createClipboardEvent('123456 234567 345678');

          component.onSecretPartPaste(2, event);

          expect(component.secretNumberParts().slice(0, 5)).toEqual(['', '', '123456', '234567', '345678']);
     });

     it('should parse commas and whitespace in an individual field paste', () => {
          const event = createClipboardEvent('123456, 234567\n345678');

          component.onSecretPartPaste(0, event);

          expect(component.secretNumberParts().slice(0, 3)).toEqual(['123456', '234567', '345678']);
     });

     it('should remove non-numeric characters and limit pasted values to six digits', () => {
          const event = createClipboardEvent('12a3456789 23b456');

          component.onSecretPartPaste(0, event);

          expect(component.secretNumberParts().slice(0, 2)).toEqual(['123456', '23456']);
     });

     it('should ignore an empty individual field paste', () => {
          const event = createClipboardEvent('   ');

          const originalParts = component.secretNumberParts();

          component.onSecretPartPaste(0, event);

          expect(component.secretNumberParts()).toEqual(originalParts);
          expect(event.preventDefault).toHaveBeenCalled();
     });

     it('should ignore a paste containing no usable values', () => {
          const event = createClipboardEvent('abc, def');

          const originalParts = component.secretNumberParts();

          component.onSecretPartPaste(0, event);

          expect(component.secretNumberParts()).toEqual(originalParts);
     });

     it('should not paste beyond the eighth position', () => {
          const event = createClipboardEvent('111111 222222 333333');

          component.onSecretPartPaste(7, event);

          expect(component.secretNumberParts()[7]).toBe('111111');
          expect(component.secretNumberParts().length).toBe(8);
     });

     it('should focus the next logical field after an individual paste', done => {
          const inputs = setSecretInputs();

          component.onSecretPartPaste(0, createClipboardEvent('111111 222222'));

          setTimeout(() => {
               expect(inputs[2].focus).toHaveBeenCalled();
               done();
          });
     });

     it('should focus the last field when a paste reaches or exceeds the end', done => {
          const inputs = setSecretInputs();

          component.onSecretPartPaste(6, createClipboardEvent('111111 222222 333333'));

          setTimeout(() => {
               expect(inputs[7].focus).toHaveBeenCalled();
               done();
          });
     });

     // ----------------------------------------------------------------
     // Clearing
     // ----------------------------------------------------------------

     it('should clear all secret numbers', () => {
          component.onSecretNumbersPaste(validSecretNumbers);

          component.clearSecretNumbers();

          expect(storeMock.secretNumbers()).toBe('');
          expect(storeMock.secretNumberValid()).toBeFalse();
          expect(component.secretNumberParts()).toEqual(Array(8).fill(''));
     });

     it('should clear an individual secret number', () => {
          component.onSecretNumbersPaste(validSecretNumbers);

          component.clearSecretPart(2);

          expect(component.secretNumberParts()[2]).toBe('');
          expect(storeMock.secretNumbers()).toBe('123456 234567 456789 567890 678901 789012 890123');
     });

     it('should focus the cleared input after clearing an individual secret number', done => {
          const inputs = setSecretInputs();

          component.clearSecretPart(3);

          setTimeout(() => {
               expect(inputs[3].focus).toHaveBeenCalled();
               done();
          });
     });

     it('should safely clear an individual secret number when the input reference is unavailable', done => {
          component.secretInputs = new QueryList<ElementRef<HTMLInputElement>>();

          expect(() => component.clearSecretPart(0)).not.toThrow();

          setTimeout(() => {
               expect(component.secretNumberParts()[0]).toBe('');
               done();
          });
     });

     // ----------------------------------------------------------------
     // Validation
     // ----------------------------------------------------------------

     it('should accept a valid six-digit secret number part', () => {
          expect(component.isValidSecretPart('123456')).toBeTrue();
     });

     it('should reject a secret number part with fewer than six digits', () => {
          expect(component.isValidSecretPart('12345')).toBeFalse();
     });

     it('should reject a secret number part with more than six digits', () => {
          expect(component.isValidSecretPart('1234567')).toBeFalse();
     });

     it('should reject a secret number part containing letters', () => {
          expect(component.isValidSecretPart('12345a')).toBeFalse();
     });

     it('should reject an empty secret number part', () => {
          expect(component.isValidSecretPart('')).toBeFalse();
     });

     it('should mark eight valid secret numbers as valid', () => {
          component.onSecretNumbersPaste(validSecretNumbers);

          expect(storeMock.secretNumberValid()).toBeTrue();
          expect(component.isSecretNumbersValid()).toBeTrue();
          expect(component.isSecretNumbersInvalid()).toBeFalse();
          expect(component.hasValidationErrors()).toBeFalse();
     });

     it('should reject fewer than eight secret numbers', () => {
          component.onSecretNumbersPaste('123456 234567 345678');

          expect(storeMock.secretNumberValid()).toBeFalse();
          expect(component.isSecretNumbersInvalid()).toBeTrue();
          expect(component.hasValidationErrors()).toBeTrue();
     });

     it('should reject secret numbers that do not contain exactly six digits', () => {
          component.onSecretNumbersPaste('12345 234567 345678 456789 567890 678901 789012 890123');

          expect(storeMock.secretNumberValid()).toBeFalse();
          expect(component.isSecretNumbersInvalid()).toBeTrue();
     });

     it('should reject secret numbers containing non-numeric characters', () => {
          component.onSecretNumbersPaste('12345a 234567 345678 456789 567890 678901 789012 890123');

          expect(storeMock.secretNumberValid()).toBeFalse();
     });

     it('should return false when validating an empty secret number string', () => {
          component.onSecretNumbersPaste('');

          expect(storeMock.secretNumberValid()).toBeFalse();
     });

     it('should report the current number of entered secret numbers', () => {
          component.onSecretNumbersPaste('123456 234567 345678');

          expect(component.secretNumberCount()).toBe(3);
     });

     it('should return zero when no secret numbers are entered', () => {
          expect(component.secretNumberCount()).toBe(0);
     });

     it('should return the exact-count validation message', () => {
          component.onSecretNumbersPaste('123456 234567');

          expect(component.validationErrorMessage()).toBe('Secret numbers must contain exactly 8 values. Current count: 2');
     });

     it('should report an invalid individual secret number', () => {
          component.onSecretNumbersPaste('12345 234567 345678 456789 567890 678901 789012 890123');

          expect(component.validationErrorMessage()).toBe('Secret number 1 must contain exactly 6 digits.');
     });

     it('should return an empty validation message for valid secret numbers', () => {
          component.onSecretNumbersPaste(validSecretNumbers);

          expect(component.validationErrorMessage()).toBe('');
     });

     it('should not mark an empty store value as invalid', () => {
          storeMock.secretNumbers.set('');
          storeMock.secretNumberValid.set(false);

          expect(component.isSecretNumbersInvalid()).toBeFalse();
          expect(component.hasValidationErrors()).toBeFalse();
     });

     // ----------------------------------------------------------------
     // Derive wallet
     // ----------------------------------------------------------------

     it('should call the parent derive wallet method', async () => {
          await component.walletConfiguratorComponent.deriveWalletFromSecretNumbers();

          expect(parentMock.deriveWalletFromSecretNumbers).toHaveBeenCalled();
     });

     it('should expose the dark mode signal', () => {
          expect(component.isDark()).toBeFalse();
     });
});
