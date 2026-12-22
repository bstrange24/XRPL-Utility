import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NftFlagsComponent } from './nft-flags.component';
import { NftUtilService } from '../../../../services/nft/nft-util/nft-util.service';
import { signal } from '@angular/core';

describe('NftFlagsComponent', () => {
     let component: NftFlagsComponent;
     let fixture: ComponentFixture<NftFlagsComponent>;
     let nftUtilService: jasmine.SpyObj<NftUtilService>;

     const initialFlags = {
          burnableNft: false,
          onlyXrpNft: false,
          transferableNft: false,
          mutableNft: false,
     };

     const flagValues = {
          burnableNft: 0x00000001,
          onlyXrpNft: 0x00000002,
          transferableNft: 0x00000008,
          mutableNft: 0x00000010,
     };

     beforeEach(async () => {
          const nftFlagsSignal = signal({ ...initialFlags });
          const totalFlagsValueSignal = signal(0);
          const totalFlagsHexSignal = signal('0x00000000');

          nftUtilService = jasmine.createSpyObj<NftUtilService>('NftUtilService', ['toggleFlag'], {
               nftFlags: nftFlagsSignal,
               nftFlagValues: flagValues,
               totalFlagsValue: totalFlagsValueSignal,
               totalFlagsHex: totalFlagsHexSignal,
          });

          // Reproduce the service behavior used by the template.
          nftUtilService.toggleFlag.and.callFake((key: keyof typeof initialFlags) => {
               nftFlagsSignal.update(current => ({
                    ...current,
                    [key]: !current[key],
               }));
          });

          await TestBed.configureTestingModule({
               imports: [NftFlagsComponent],
               providers: [{ provide: NftUtilService, useValue: nftUtilService }],
          }).compileComponents();

          fixture = TestBed.createComponent(NftFlagsComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     describe('Component configuration', () => {
          it('should inject NftUtilService', () => {
               expect(component.nftUtilService).toBe(nftUtilService);
          });

          it('should expose the NFT flags configuration', () => {
               expect(component.nftFlags).toBeDefined();
               expect(component.nftFlags.length).toBeGreaterThan(0);
          });

          it('should initialize with all flags disabled', () => {
               expect(nftUtilService.nftFlags()).toEqual(initialFlags);
          });

          it('should initialize the total flags value to zero', () => {
               expect(nftUtilService.totalFlagsValue()).toBe(0);
          });

          it('should initialize the total flags hex value', () => {
               expect(nftUtilService.totalFlagsHex()).toBe('0x00000000');
          });
     });

     describe('toggleFlag()', () => {
          it('should enable burnableNft', () => {
               component.toggleFlag('burnableNft');

               expect(nftUtilService.nftFlags().burnableNft).toBeTrue();
          });

          it('should disable burnableNft when already enabled', () => {
               component.toggleFlag('burnableNft');
               component.toggleFlag('burnableNft');

               expect(nftUtilService.nftFlags().burnableNft).toBeFalse();
          });

          it('should enable onlyXrpNft', () => {
               component.toggleFlag('onlyXrpNft');

               expect(nftUtilService.nftFlags().onlyXrpNft).toBeTrue();
          });

          it('should enable transferableNft', () => {
               component.toggleFlag('transferableNft');

               expect(nftUtilService.nftFlags().transferableNft).toBeTrue();
          });

          it('should enable mutableNft', () => {
               component.toggleFlag('mutableNft');

               expect(nftUtilService.nftFlags().mutableNft).toBeTrue();
          });

          it('should update the total value when enabling a flag', () => {
               component.toggleFlag('burnableNft');

               expect(nftUtilService.totalFlagsValue()).toBe(flagValues.burnableNft);
               expect(nftUtilService.totalFlagsHex()).toBe('0x00000001');
          });

          it('should update the total value when disabling a flag', () => {
               component.toggleFlag('burnableNft');
               component.toggleFlag('burnableNft');

               expect(nftUtilService.totalFlagsValue()).toBe(0);
               expect(nftUtilService.totalFlagsHex()).toBe('0x00000000');
          });

          it('should combine multiple enabled flag values using bitwise OR', () => {
               component.toggleFlag('burnableNft');
               component.toggleFlag('onlyXrpNft');
               component.toggleFlag('transferableNft');

               const expectedValue = flagValues.burnableNft | flagValues.onlyXrpNft | flagValues.transferableNft;

               expect(nftUtilService.totalFlagsValue()).toBe(expectedValue);
               expect(nftUtilService.totalFlagsHex()).toBe('0x0000000B');
          });

          it('should remove only the disabled flag from the total', () => {
               component.toggleFlag('burnableNft');
               component.toggleFlag('onlyXrpNft');
               component.toggleFlag('transferableNft');

               component.toggleFlag('onlyXrpNft');

               const expectedValue = flagValues.burnableNft | flagValues.transferableNft;

               expect(nftUtilService.totalFlagsValue()).toBe(expectedValue);
               expect(nftUtilService.totalFlagsHex()).toBe('0x00000009');
          });

          it('should calculate the total correctly when all flags are enabled', () => {
               component.toggleFlag('burnableNft');
               component.toggleFlag('onlyXrpNft');
               component.toggleFlag('transferableNft');
               component.toggleFlag('mutableNft');

               const expectedValue = flagValues.burnableNft | flagValues.onlyXrpNft | flagValues.transferableNft | flagValues.mutableNft;

               expect(nftUtilService.totalFlagsValue()).toBe(expectedValue);
               expect(nftUtilService.totalFlagsHex()).toBe('0x0000001B');
          });

          it('should produce a zero total when all flags are disabled', () => {
               component.toggleFlag('burnableNft');
               component.toggleFlag('onlyXrpNft');
               component.toggleFlag('transferableNft');
               component.toggleFlag('mutableNft');

               component.toggleFlag('burnableNft');
               component.toggleFlag('onlyXrpNft');
               component.toggleFlag('transferableNft');
               component.toggleFlag('mutableNft');

               expect(nftUtilService.totalFlagsValue()).toBe(0);
               expect(nftUtilService.totalFlagsHex()).toBe('0x00000000');
          });
     });

     describe('Flag total formatting', () => {
          it('should format the total as uppercase hexadecimal', () => {
               component.toggleFlag('mutableNft');

               expect(nftUtilService.totalFlagsHex()).toBe('0x00000010');
          });

          it('should pad the hexadecimal value to eight characters', () => {
               component.toggleFlag('burnableNft');

               expect(nftUtilService.totalFlagsHex().length).toBe(10);
               expect(nftUtilService.totalFlagsHex()).toBe('0x00000001');
          });

          it('should keep the numeric and hexadecimal totals synchronized', () => {
               component.toggleFlag('burnableNft');
               component.toggleFlag('mutableNft');

               const value = nftUtilService.totalFlagsValue();
               const expectedHex = '0x' + value.toString(16).toUpperCase().padStart(8, '0');

               expect(nftUtilService.totalFlagsHex()).toBe(expectedHex);
          });
     });

     describe('Rapid flag changes', () => {
          it('should correctly handle an even number of toggles', () => {
               for (let i = 0; i < 10; i++) {
                    component.toggleFlag('burnableNft');
               }

               expect(nftUtilService.nftFlags().burnableNft).toBeFalse();
               expect(nftUtilService.totalFlagsValue()).toBe(0);
          });

          it('should correctly handle an odd number of toggles', () => {
               for (let i = 0; i < 9; i++) {
                    component.toggleFlag('transferableNft');
               }

               expect(nftUtilService.nftFlags().transferableNft).toBeTrue();
               expect(nftUtilService.totalFlagsValue()).toBe(flagValues.transferableNft);
          });

          it('should preserve other enabled flags when toggling one flag repeatedly', () => {
               component.toggleFlag('burnableNft');
               component.toggleFlag('mutableNft');

               for (let i = 0; i < 5; i++) {
                    component.toggleFlag('onlyXrpNft');
               }

               expect(nftUtilService.nftFlags().burnableNft).toBeTrue();
               expect(nftUtilService.nftFlags().onlyXrpNft).toBeTrue();
               expect(nftUtilService.nftFlags().mutableNft).toBeTrue();
               expect(nftUtilService.nftFlags().transferableNft).toBeFalse();

               const expectedValue = flagValues.burnableNft | flagValues.onlyXrpNft | flagValues.mutableNft;

               expect(nftUtilService.totalFlagsValue()).toBe(expectedValue);
          });
     });

     describe('Template rendering', () => {
          it('should render the NFT Flags heading', () => {
               const heading = fixture.nativeElement.querySelector('span');

               expect(heading.textContent).toContain('NFT Flags');
          });

          it('should render one checkbox for each configured flag', () => {
               const checkboxes = fixture.nativeElement.querySelectorAll('input[type="checkbox"]');

               expect(checkboxes.length).toBe(component.nftFlags.length);
          });

          it('should render each configured flag label', () => {
               const text = fixture.nativeElement.textContent;

               component.nftFlags.forEach(flag => {
                    expect(text).toContain(flag.label);
               });
          });

          it('should render each configured flag hexadecimal value', () => {
               const text = fixture.nativeElement.textContent;

               component.nftFlags.forEach(flag => {
                    expect(text).toContain(flag.hex);
               });
          });

          it('should render each configured flag description', () => {
               const text = fixture.nativeElement.textContent;

               component.nftFlags.forEach(flag => {
                    expect(text).toContain(flag.description);
               });
          });

          it('should display the total flags value', () => {
               component.toggleFlag('burnableNft');
               fixture.detectChanges();

               const text = fixture.nativeElement.textContent;

               expect(text).toContain('Total Flags Value');
               expect(text).toContain('1');
               expect(text).toContain('0x00000001');
          });

          it('should update the displayed total when flags change', () => {
               component.toggleFlag('burnableNft');
               component.toggleFlag('mutableNft');
               fixture.detectChanges();

               const text = fixture.nativeElement.textContent;

               expect(text).toContain('17');
               expect(text).toContain('0x00000011');
          });
     });

     describe('Checkbox interactions', () => {
          it('should call toggleFlag when a checkbox is changed', () => {
               const checkbox = fixture.nativeElement.querySelector('input[type="checkbox"]') as HTMLInputElement;

               checkbox.dispatchEvent(new Event('change'));
               fixture.detectChanges();

               expect(nftUtilService.toggleFlag).toHaveBeenCalled();
          });

          it('should update the checkbox checked state after a flag is enabled', () => {
               component.toggleFlag('burnableNft');
               fixture.detectChanges();

               const checkbox = fixture.nativeElement.querySelector('input[type="checkbox"]') as HTMLInputElement;

               expect(checkbox.checked).toBeTrue();
          });

          it('should update the checkbox checked state after a flag is disabled', () => {
               component.toggleFlag('burnableNft');
               fixture.detectChanges();

               component.toggleFlag('burnableNft');
               fixture.detectChanges();

               const checkbox = fixture.nativeElement.querySelector('input[type="checkbox"]') as HTMLInputElement;

               expect(checkbox.checked).toBeFalse();
          });
     });
});
