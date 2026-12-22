import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { WalletDeriveMnemonicComponent } from './wallet-derive-mnemonic.component';

import { WalletsStoreService } from '../../../../services/wallets/wallets-store/wallets-store.service';
import { WalletsUtilService } from '../../../../services/wallets/wallets-util/wallets-util.service';
import { WalletsViewModelService } from '../../../../services/wallets/wallets-view-model/wallets-view-model.service';
import { WalletConfiguratorComponent } from '../../wallet-configurator.component';
import { ThemeService } from '../../../../services/utils/theme/theme.service';

describe('WalletDeriveMnemonicComponent', () => {
     let component: WalletDeriveMnemonicComponent;
     let fixture: ComponentFixture<WalletDeriveMnemonicComponent>;

     let storeMock: any;
     let utilMock: any;
     let viewModelMock: any;
     let parentMock: any;
     let themeMock: any;

     const validMnemonic12 = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';

     const validMnemonic24 = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon art';

     const createInput = (value = ''): HTMLInputElement => {
          const input = document.createElement('input');
          input.value = value;
          return input;
     };

     const createKeyboardEvent = (key: string, value = ''): KeyboardEvent => {
          const input = createInput(value);
          const event = new KeyboardEvent('keydown', {
               key,
               bubbles: true,
               cancelable: true,
          });

          Object.defineProperty(event, 'target', {
               value: input,
          });

          return event;
     };

     const createClipboardEvent = (text: string): ClipboardEvent => {
          const event = new Event('paste', {
               bubbles: true,
               cancelable: true,
          }) as ClipboardEvent;

          Object.defineProperty(event, 'clipboardData', {
               value: {
                    getData: jasmine.createSpy('getData').and.returnValue(text),
               },
          });

          return event;
     };

     const setMnemonicInputs = (count = 24) => {
          const inputs = Array.from({ length: count }, () => ({
               nativeElement: createInput(),
          }));

          component.mnemonicInputs = {
               toArray: () => inputs,
          } as any;

          return inputs;
     };

     beforeEach(async () => {
          storeMock = {
               mnemonic: signal(''),
               mnemonicInput: signal(''),
               mnemonicValid: signal(false),

               buttonLoading: signal({
                    deriveWalletFromMnemonic: false,
               }),

               setField: jasmine.createSpy('setField').and.callFake((field: string, value: any) => {
                    const fields: Record<string, any> = {
                         mnemonic: storeMock.mnemonic,
                         mnemonicInput: storeMock.mnemonicInput,
                         mnemonicValid: storeMock.mnemonicValid,
                    };

                    fields[field]?.set(value);
               }),
          };

          utilMock = {
               onMnemonicInput: jasmine.createSpy('onMnemonicInput'),
               isAnyButtonLoading: false,
               statusMessage: signal(''),
          };

          viewModelMock = {
               activeTab: signal('deriveMnemonic'),
          };

          parentMock = {
               deriveWalletFromMnemonic: jasmine.createSpy('deriveWalletFromMnemonic').and.resolveTo(undefined),
          };

          themeMock = {
               darkMode$: new BehaviorSubject<boolean>(false),
          };

          await TestBed.configureTestingModule({
               imports: [WalletDeriveMnemonicComponent],
               providers: [
                    { provide: WalletsStoreService, useValue: storeMock },
                    { provide: WalletsUtilService, useValue: utilMock },
                    { provide: WalletsViewModelService, useValue: viewModelMock },
                    { provide: WalletConfiguratorComponent, useValue: parentMock },
                    { provide: ThemeService, useValue: themeMock },
               ],
          })
               .overrideComponent(WalletDeriveMnemonicComponent, {
                    set: { template: '' },
               })
               .compileComponents();

          fixture = TestBed.createComponent(WalletDeriveMnemonicComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     afterEach(() => {
          fixture.destroy();
     });

     // -------------------------------------------------------------------------
     // Component initialization
     // -------------------------------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should initialize with 24 selected words', () => {
          expect(component.selectedWordCount()).toBe(24);
          expect(component.maxWords).toBe(24);
          expect(component.mnemonicWords().length).toBe(24);
     });

     it('should initialize all mnemonic words as empty strings', () => {
          expect(component.mnemonicWords()).toEqual(Array(24).fill(''));
     });

     it('should synchronize the mnemonic from the store during initialization', () => {
          storeMock.mnemonic.set(validMnemonic12);

          component.ngOnInit();

          expect(component.mnemonicWords().slice(0, 12)).toEqual(validMnemonic12.split(' '));
     });

     it('should fill remaining mnemonic positions with empty strings', () => {
          storeMock.mnemonic.set(validMnemonic12);

          component.ngOnInit();

          expect(component.mnemonicWords().length).toBe(24);
          expect(component.mnemonicWords()[12]).toBe('');
          expect(component.mnemonicWords()[23]).toBe('');
     });

     it('should not synchronize the mnemonic again when the store value has not changed', () => {
          storeMock.mnemonic.set(validMnemonic12);
          component.ngOnInit();

          const wordsBefore = component.mnemonicWords();

          component.mnemonicWords.set(Array(24).fill('changed'));
          component.ngDoCheck();

          expect(component.mnemonicWords()).toEqual(Array(24).fill('changed'));
          expect(component.mnemonicWords()).not.toBe(wordsBefore);
     });

     it('should synchronize the mnemonic when returning to the derive mnemonic tab', () => {
          storeMock.mnemonic.set(validMnemonic12);
          component.ngOnInit();

          storeMock.mnemonic.set('abandon ability able');
          viewModelMock.activeTab.set('deriveMnemonic');

          component.ngDoCheck();

          expect(component.mnemonicWords().slice(0, 3)).toEqual(['abandon', 'ability', 'able']);
     });

     it('should not synchronize the mnemonic when another tab is active', () => {
          storeMock.mnemonic.set(validMnemonic12);
          component.ngOnInit();

          component.mnemonicWords.set(Array(24).fill('custom'));

          storeMock.mnemonic.set('abandon ability');
          viewModelMock.activeTab.set('createWallet');

          component.ngDoCheck();

          expect(component.mnemonicWords()[0]).toBe('custom');
     });

     // -------------------------------------------------------------------------
     // Theme
     // -------------------------------------------------------------------------

     it('should initialize with light mode', () => {
          expect(component.isDark()).toBeFalse();
     });

     it('should update dark mode when the theme observable changes', () => {
          themeMock.darkMode$.next(true);

          expect(component.isDark()).toBeTrue();

          themeMock.darkMode$.next(false);

          expect(component.isDark()).toBeFalse();
     });

     // -------------------------------------------------------------------------
     // Word count
     // -------------------------------------------------------------------------

     it('should change the selected word count', () => {
          component.onWordCountChange(12);

          expect(component.selectedWordCount()).toBe(12);
     });

     it('should convert the selected word count to a number', () => {
          component.onWordCountChange('15' as any);

          expect(component.selectedWordCount()).toBe(15);
     });

     it('should clear the mnemonic when the selected word count changes', () => {
          storeMock.mnemonic.set(validMnemonic12);
          component.mnemonicWords.set(validMnemonic12.split(' ').concat(Array(12).fill('')));

          component.onWordCountChange(15);

          expect(storeMock.mnemonic()).toBe('');
          expect(storeMock.mnemonicValid()).toBeFalse();
          expect(component.mnemonicWords()).toEqual(Array(24).fill(''));
     });

     it('should focus the first input after the word count changes', done => {
          const inputs = setMnemonicInputs();

          const focusSpy = spyOn(inputs[0].nativeElement, 'focus');

          component.onSelectedWordCountChange();

          setTimeout(() => {
               expect(focusSpy).toHaveBeenCalled();
               done();
          }, 150);
     });

     it('should not throw when there are no mnemonic inputs after changing word count', done => {
          component.mnemonicInputs = {
               toArray: () => [],
          } as any;

          expect(() => component.onSelectedWordCountChange()).not.toThrow();

          setTimeout(() => done(), 150);
     });

     // -------------------------------------------------------------------------
     // Individual word input
     // -------------------------------------------------------------------------

     it('should update an individual mnemonic word', () => {
          component.selectedWordCount.set(12);

          component.onMnemonicWordInput(0, {
               target: { value: 'abandon' },
          } as any);

          expect(component.mnemonicWords()[0]).toBe('abandon');
          expect(storeMock.mnemonic()).toBe('abandon');
     });

     it('should convert input to lowercase', () => {
          component.onMnemonicWordInput(0, {
               target: { value: 'ABANDON' },
          } as any);

          expect(component.mnemonicWords()[0]).toBe('abandon');
     });

     it('should remove non-alphabetic characters from input', () => {
          component.onMnemonicWordInput(0, {
               target: { value: 'ab4an-don!123' },
          } as any);

          expect(component.mnemonicWords()[0]).toBe('abandon');
     });

     it('should remove spaces from the individual word value', () => {
          const inputs = setMnemonicInputs();

          const focusSpy = spyOn(inputs[1].nativeElement, 'focus');

          component.onMnemonicWordInput(0, {
               target: { value: 'aban don' },
          } as any);

          expect(component.mnemonicWords()[0]).toBe('abandon');
          expect(focusSpy).toHaveBeenCalled();
     });

     it('should preserve other mnemonic words when updating one word', () => {
          component.mnemonicWords.set(['abandon', 'ability', ...Array(22).fill('')]);

          component.onMnemonicWordInput(1, {
               target: { value: 'able' },
          } as any);

          expect(component.mnemonicWords()[0]).toBe('abandon');
          expect(component.mnemonicWords()[1]).toBe('able');
     });

     it('should update mnemonic validity after individual word input', () => {
          component.selectedWordCount.set(12);

          component.onMnemonicWordInput(0, {
               target: { value: 'abandon' },
          } as any);

          expect(storeMock.setField).toHaveBeenCalledWith('mnemonicValid', false);
     });

     // -------------------------------------------------------------------------
     // Paste into an individual word field
     // -------------------------------------------------------------------------

     it('should prevent the default paste behavior', () => {
          const event = createClipboardEvent('abandon');

          component.onMnemonicWordPaste(0, event);

          expect(event.defaultPrevented).toBeTrue();
     });

     it('should ignore empty pasted text', () => {
          component.mnemonicWords.set(Array(24).fill(''));
          const event = createClipboardEvent('   ');

          component.onMnemonicWordPaste(0, event);

          expect(component.mnemonicWords()).toEqual(Array(24).fill(''));
     });

     it('should ignore pasted text that contains no alphabetic words', () => {
          component.mnemonicWords.set(Array(24).fill(''));
          const event = createClipboardEvent('123 !!! ,');

          component.onMnemonicWordPaste(0, event);

          expect(component.mnemonicWords()).toEqual(Array(24).fill(''));
     });

     it('should paste multiple words starting at the selected index', () => {
          component.selectedWordCount.set(12);

          const event = createClipboardEvent('abandon ability able');

          component.onMnemonicWordPaste(2, event);

          expect(component.mnemonicWords()[0]).toBe('');
          expect(component.mnemonicWords()[1]).toBe('');
          expect(component.mnemonicWords().slice(2, 5)).toEqual(['abandon', 'ability', 'able']);
     });

     it('should normalize pasted words to lowercase', () => {
          component.onMnemonicWordPaste(0, createClipboardEvent('ABANDON ABILITY'));

          expect(component.mnemonicWords().slice(0, 2)).toEqual(['abandon', 'ability']);
     });

     it('should split pasted words using whitespace, commas, and newlines', () => {
          component.onMnemonicWordPaste(0, createClipboardEvent('abandon, ability\nable\tabout'));

          expect(component.mnemonicWords().slice(0, 4)).toEqual(['abandon', 'ability', 'able', 'about']);
     });

     it('should remove non-alphabetic characters from pasted words', () => {
          component.onMnemonicWordPaste(0, createClipboardEvent('ab4an-don ab!ility'));

          expect(component.mnemonicWords().slice(0, 2)).toEqual(['abandon', 'ability']);
     });

     it('should not paste beyond the selected word count', () => {
          component.selectedWordCount.set(12);

          const words = Array(15).fill('abandon').join(' ');

          component.onMnemonicWordPaste(10, createClipboardEvent(words));

          expect(component.mnemonicWords()[10]).toBe('abandon');
          expect(component.mnemonicWords()[11]).toBe('abandon');
          expect(component.mnemonicWords()[12]).toBe('');
     });

     it('should update the store after pasting words', () => {
          component.selectedWordCount.set(12);

          component.onMnemonicWordPaste(0, createClipboardEvent(validMnemonic12));

          expect(storeMock.mnemonic()).toBe(validMnemonic12);
          expect(storeMock.mnemonicValid()).toBeTrue();
     });

     it('should focus the next input after pasting words', done => {
          const inputs = setMnemonicInputs();
          const focusSpy = spyOn(inputs[2].nativeElement, 'focus');

          component.selectedWordCount.set(12);

          component.onMnemonicWordPaste(0, createClipboardEvent('abandon ability'));

          setTimeout(() => {
               expect(focusSpy).toHaveBeenCalled();
               done();
          }, 20);
     });

     it('should focus the last selected input when pasted words exceed the selected count', done => {
          const inputs = setMnemonicInputs();
          const focusSpy = spyOn(inputs[11].nativeElement, 'focus');

          component.selectedWordCount.set(12);

          component.onMnemonicWordPaste(10, createClipboardEvent('abandon ability able'));

          setTimeout(() => {
               expect(focusSpy).toHaveBeenCalled();
               done();
          }, 20);
     });

     it('should not throw when no mnemonic inputs are available after pasting', done => {
          component.mnemonicInputs = {
               toArray: () => [],
          } as any;

          component.onMnemonicWordPaste(0, createClipboardEvent('abandon ability'));

          setTimeout(() => done(), 20);
     });

     // -------------------------------------------------------------------------
     // Keyboard navigation
     // -------------------------------------------------------------------------

     it('should prevent default behavior when Space is pressed', () => {
          const event = createKeyboardEvent(' ', 'abandon');

          component.onMnemonicKeydown(0, event);

          expect(event.defaultPrevented).toBeTrue();
     });

     it('should prevent default behavior when Enter is pressed', () => {
          const event = createKeyboardEvent('Enter', 'abandon');

          component.onMnemonicKeydown(0, event);

          expect(event.defaultPrevented).toBeTrue();
     });

     it('should auto-complete a partial word when only one BIP39 word matches', () => {
          component.selectedWordCount.set(12);

          const inputs = setMnemonicInputs();
          spyOn(inputs[1].nativeElement, 'focus');

          component.onMnemonicKeydown(0, createKeyboardEvent('Enter', 'abou'));

          expect(component.mnemonicWords()[0]).toBe('about');
     });

     it('should not auto-complete a partial word shorter than two characters', () => {
          component.mnemonicWords.set(Array(24).fill(''));

          component.onMnemonicKeydown(0, createKeyboardEvent('Enter', 'a'));

          expect(component.mnemonicWords()[0]).toBe('');
     });

     it('should not auto-complete when multiple words match', () => {
          component.mnemonicWords.set(Array(24).fill(''));

          component.onMnemonicKeydown(0, createKeyboardEvent('Enter', 'ab'));

          expect(component.mnemonicWords()[0]).toBe('');
     });

     it('should focus the next input when Space is pressed', () => {
          const inputs = setMnemonicInputs();
          const focusSpy = spyOn(inputs[1].nativeElement, 'focus');

          component.onMnemonicKeydown(0, createKeyboardEvent(' ', 'abandon'));

          expect(focusSpy).toHaveBeenCalled();
     });

     it('should focus the next input when Enter is pressed', () => {
          const inputs = setMnemonicInputs();
          const focusSpy = spyOn(inputs[1].nativeElement, 'focus');

          component.onMnemonicKeydown(0, createKeyboardEvent('Enter', 'abandon'));

          expect(focusSpy).toHaveBeenCalled();
     });

     it('should not move to the next input when already at the last selected word', () => {
          component.selectedWordCount.set(12);

          const inputs = setMnemonicInputs();
          const focusSpy = spyOn(inputs[12].nativeElement, 'focus');

          component.onMnemonicKeydown(11, createKeyboardEvent('Enter', 'abandon'));

          expect(focusSpy).not.toHaveBeenCalled();
     });

     it('should focus the previous input when Backspace is pressed on an empty field', () => {
          const inputs = setMnemonicInputs();
          const focusSpy = spyOn(inputs[0].nativeElement, 'focus');

          component.onMnemonicKeydown(1, createKeyboardEvent('Backspace', ''));

          expect(focusSpy).toHaveBeenCalled();
     });

     it('should not move to the previous input when Backspace is pressed on a non-empty field', () => {
          const inputs = setMnemonicInputs();
          const focusSpy = spyOn(inputs[0].nativeElement, 'focus');

          component.onMnemonicKeydown(1, createKeyboardEvent('Backspace', 'abandon'));

          expect(focusSpy).not.toHaveBeenCalled();
     });

     it('should not move to the previous input from the first word', () => {
          const inputs = setMnemonicInputs();
          const focusSpy = spyOn(inputs[0].nativeElement, 'focus');

          component.onMnemonicKeydown(0, createKeyboardEvent('Backspace', ''));

          expect(focusSpy).not.toHaveBeenCalled();
     });

     // -------------------------------------------------------------------------
     // Full mnemonic paste
     // -------------------------------------------------------------------------

     it('should parse a full mnemonic phrase', () => {
          component.onMnemonicPaste(validMnemonic12);

          expect(component.mnemonicWords().slice(0, 12)).toEqual(validMnemonic12.split(' '));
     });

     it('should normalize a full mnemonic phrase to lowercase', () => {
          component.onMnemonicPaste(validMnemonic12.toUpperCase());

          expect(storeMock.mnemonic()).toBe(validMnemonic12);
     });

     it('should trim whitespace from a full mnemonic phrase', () => {
          component.onMnemonicPaste(`   ${validMnemonic12}   `);

          expect(storeMock.mnemonic()).toBe(validMnemonic12);
     });

     it('should truncate a full mnemonic phrase to the selected word count', () => {
          component.selectedWordCount.set(12);

          component.onMnemonicPaste(validMnemonic24);

          expect(component.mnemonicWords().filter(Boolean).length).toBe(12);
          expect(storeMock.mnemonic().split(' ').length).toBe(12);
     });

     it('should fill unused mnemonic positions with empty strings', () => {
          component.selectedWordCount.set(12);

          component.onMnemonicPaste(validMnemonic12);

          expect(component.mnemonicWords().length).toBe(24);
          expect(component.mnemonicWords()[12]).toBe('');
     });

     it('should clear all words when an empty phrase is pasted', () => {
          component.onMnemonicPaste('');

          expect(component.mnemonicWords()).toEqual(Array(24).fill(''));
          expect(storeMock.mnemonic()).toBe('');
          expect(storeMock.mnemonicValid()).toBeFalse();
     });

     // -------------------------------------------------------------------------
     // Clear mnemonic
     // -------------------------------------------------------------------------

     it('should clear the entire mnemonic', () => {
          storeMock.mnemonic.set(validMnemonic12);
          storeMock.mnemonicValid.set(true);
          component.mnemonicWords.set(validMnemonic12.split(' ').concat(Array(12).fill('')));

          component.clearMnemonic();

          expect(storeMock.mnemonic()).toBe('');
          expect(storeMock.mnemonicValid()).toBeFalse();
          expect(component.mnemonicWords()).toEqual(Array(24).fill(''));
     });

     it('should reset the last synchronized mnemonic when clearing', () => {
          storeMock.mnemonic.set(validMnemonic12);
          component.ngOnInit();

          component.clearMnemonic();

          storeMock.mnemonic.set(validMnemonic12);
          component.ngDoCheck();

          expect(component.mnemonicWords().slice(0, 12)).toEqual(validMnemonic12.split(' '));
     });

     it('should clear an individual mnemonic word', () => {
          component.selectedWordCount.set(12);
          component.mnemonicWords.set(validMnemonic12.split(' ').concat(Array(12).fill('')));

          component.clearMnemonicWord(0);

          expect(component.mnemonicWords()[0]).toBe('');
          expect(component.mnemonicWords()[1]).toBe('abandon');
          expect(storeMock.mnemonic()).not.toBe(validMnemonic12);
     });

     it('should focus the cleared word input', done => {
          const inputs = setMnemonicInputs();
          const focusSpy = spyOn(inputs[2].nativeElement, 'focus');

          component.clearMnemonicWord(2);

          setTimeout(() => {
               expect(focusSpy).toHaveBeenCalled();
               done();
          }, 20);
     });

     it('should not throw when clearing a word without available inputs', done => {
          component.mnemonicInputs = {
               toArray: () => [],
          } as any;

          expect(() => component.clearMnemonicWord(0)).not.toThrow();

          setTimeout(() => done(), 20);
     });

     // -------------------------------------------------------------------------
     // Mnemonic word validation
     // -------------------------------------------------------------------------

     it('should consider a valid BIP39 word valid', () => {
          expect(component.isValidMnemonicWord('abandon')).toBeTrue();
     });

     it('should consider an invalid BIP39 word invalid', () => {
          expect(component.isValidMnemonicWord('notaword')).toBeFalse();
     });

     it('should consider an empty word invalid', () => {
          expect(component.isValidMnemonicWord('')).toBeFalse();
     });

     // -------------------------------------------------------------------------
     // Mnemonic validity
     // -------------------------------------------------------------------------

     it('should validate a valid 12-word mnemonic', () => {
          component.selectedWordCount.set(12);

          component.onMnemonicPaste(validMnemonic12);

          expect(storeMock.mnemonicValid()).toBeTrue();
          expect(component.isMnemonicValid()).toBeTrue();
          expect(component.isMnemonicInvalid()).toBeFalse();
     });

     it('should validate a valid 24-word mnemonic', () => {
          component.selectedWordCount.set(24);

          component.onMnemonicPaste(validMnemonic24);

          expect(storeMock.mnemonicValid()).toBeTrue();
          expect(component.isMnemonicValid()).toBeTrue();
     });

     it('should reject a mnemonic with the wrong number of words', () => {
          component.selectedWordCount.set(12);

          component.onMnemonicPaste('abandon abandon abandon');

          expect(storeMock.mnemonicValid()).toBeFalse();
     });

     it('should reject a mnemonic containing an invalid BIP39 word', () => {
          component.selectedWordCount.set(12);

          component.onMnemonicPaste('invalid abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about');

          expect(storeMock.mnemonicValid()).toBeFalse();
     });

     it('should reject a mnemonic with an invalid checksum', () => {
          component.selectedWordCount.set(12);

          component.onMnemonicPaste('abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon');

          expect(storeMock.mnemonicValid()).toBeFalse();
     });

     it('should reject an empty mnemonic', () => {
          component.onMnemonicPaste('');

          expect(storeMock.mnemonicValid()).toBeFalse();
     });

     it('should return false for a mnemonic with fewer than 12 words', () => {
          component.selectedWordCount.set(12);

          component.onMnemonicPaste('abandon abandon abandon');

          expect(component.isMnemonicValid()).toBeFalse();
     });

     // -------------------------------------------------------------------------
     // Computed word count and validity
     // -------------------------------------------------------------------------

     it('should return the entered word count', () => {
          storeMock.mnemonic.set('one two three');

          expect(component.enteredWordCount()).toBe(3);
     });

     it('should return zero when the mnemonic is empty', () => {
          storeMock.mnemonic.set('');

          expect(component.enteredWordCount()).toBe(0);
     });

     it('should count words separated by multiple spaces', () => {
          storeMock.mnemonic.set('abandon   ability    able');

          expect(component.enteredWordCount()).toBe(3);
     });

     it('should return false when no mnemonic is entered', () => {
          expect(component.isMnemonicValid()).toBeFalse();
     });

     it('should return false when the store marks the mnemonic invalid', () => {
          storeMock.mnemonic.set(validMnemonic12);
          storeMock.mnemonicValid.set(false);

          expect(component.isMnemonicValid()).toBeFalse();
          expect(component.isMnemonicInvalid()).toBeTrue();
     });

     it('should return true when the store marks a non-empty mnemonic valid', () => {
          storeMock.mnemonic.set(validMnemonic12);
          storeMock.mnemonicValid.set(true);

          expect(component.isMnemonicValid()).toBeTrue();
          expect(component.isMnemonicInvalid()).toBeFalse();
     });

     it('should not report invalid when the mnemonic is empty', () => {
          storeMock.mnemonic.set('');
          storeMock.mnemonicValid.set(false);

          expect(component.isMnemonicInvalid()).toBeFalse();
     });

     it('should expose validation errors when the mnemonic is invalid', () => {
          storeMock.mnemonic.set(validMnemonic12);
          storeMock.mnemonicValid.set(false);

          expect(component.hasValidationErrors()).toBeTrue();
     });

     it('should not expose validation errors when the mnemonic is valid', () => {
          storeMock.mnemonic.set(validMnemonic12);
          storeMock.mnemonicValid.set(true);

          expect(component.hasValidationErrors()).toBeFalse();
     });

     // -------------------------------------------------------------------------
     // Validation error messages
     // -------------------------------------------------------------------------

     it('should return an empty error message when the mnemonic is empty', () => {
          storeMock.mnemonic.set('');

          expect(component.validationErrorMessage()).toBe('');
     });

     it('should report an incorrect word count', () => {
          component.selectedWordCount.set(12);
          storeMock.mnemonic.set('abandon abandon abandon');
          storeMock.mnemonicValid.set(false);

          expect(component.validationErrorMessage()).toBe('Mnemonic must contain exactly 12 words. Current count: 3');
     });

     it('should report the first invalid BIP39 word', () => {
          component.selectedWordCount.set(12);

          storeMock.mnemonic.set('invalid abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about');

          expect(component.validationErrorMessage()).toBe('Word 1 "invalid" is not a valid BIP39 word.');
     });

     it('should report an invalid word at its correct position', () => {
          component.selectedWordCount.set(12);

          storeMock.mnemonic.set('abandon abandon abandon abandon invalid abandon abandon abandon abandon abandon abandon about');

          expect(component.validationErrorMessage()).toBe('Word 5 "invalid" is not a valid BIP39 word.');
     });

     it('should report an incorrect checksum', () => {
          component.selectedWordCount.set(12);

          storeMock.mnemonic.set('abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon');

          expect(component.validationErrorMessage()).toBe('Invalid mnemonic phrase. The checksum is incorrect. Please verify the word order.');
     });

     it('should return an empty error message for a valid mnemonic', () => {
          component.selectedWordCount.set(12);
          storeMock.mnemonic.set(validMnemonic12);

          expect(component.validationErrorMessage()).toBe('');
     });

     // -------------------------------------------------------------------------
     // Wallet derivation
     // -------------------------------------------------------------------------

     it('should call the parent wallet derivation method', async () => {
          await component.deriveWalletFromMnemonic();

          expect(parentMock.deriveWalletFromMnemonic).toHaveBeenCalled();
     });

     it('should return the parent wallet derivation promise', async () => {
          const result = await component.deriveWalletFromMnemonic();

          expect(result).toBeUndefined();
     });
});
