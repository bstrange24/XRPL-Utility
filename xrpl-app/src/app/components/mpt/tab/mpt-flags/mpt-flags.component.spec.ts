import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';

import { MptFlagsComponent } from './mpt-flags.component';
import { MptUtilService } from '../../../../services/mpt/mpt-util/mpt-util.service';
import { MptFlags } from '../../constants/mpt.types';

describe('MptFlagsComponent', () => {
     let component: MptFlagsComponent;
     let fixture: ComponentFixture<MptFlagsComponent>;

     let mptUtilService: any;

     let flagsSignal: WritableSignal<MptFlags>;
     let totalFlagsValueSignal: WritableSignal<number>;
     let totalFlagsHexSignal: WritableSignal<string>;

     beforeEach(async () => {
          flagsSignal = signal<MptFlags>({
               canLock: false,
               isRequireAuth: false,
               canEscrow: false,
               canTrade: false,
               canTransfer: false,
               canClawback: false,
               canHoldConfidentialBalance: false,
          });

          totalFlagsValueSignal = signal(0);
          totalFlagsHexSignal = signal('0x0');

          mptUtilService = {
               flags: flagsSignal,
               totalFlagsValue: totalFlagsValueSignal,
               totalFlagsHex: totalFlagsHexSignal,
               toggleFlag: jasmine.createSpy('toggleFlag'),
          };

          await TestBed.configureTestingModule({
               imports: [MptFlagsComponent],
               providers: [{ provide: MptUtilService, useValue: mptUtilService }],
          })
               .overrideComponent(MptFlagsComponent, {
                    set: {
                         template: '<div></div>',
                    },
               })
               .compileComponents();

          fixture = TestBed.createComponent(MptFlagsComponent);
          component = fixture.componentInstance;

          fixture.detectChanges();
     });

     // --------------------------------------------------
     // Component creation
     // --------------------------------------------------

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     // --------------------------------------------------
     // Service injection
     // --------------------------------------------------

     describe('Service binding', () => {
          it('should inject MptUtilService', () => {
               expect(component.mptUtilService).toBe(mptUtilService);
          });

          it('should expose the MPT flags configuration', () => {
               expect(component.mptFlags).toBeDefined();
               expect(component.mptFlags.length).toBeGreaterThan(0);
          });

          it('should expose flags from the service', () => {
               expect(component.mptUtilService.flags()).toBe(flagsSignal());
          });

          it('should expose totalFlagsValue from the service', () => {
               totalFlagsValueSignal.set(42);

               expect(component.mptUtilService.totalFlagsValue()).toBe(42);
          });

          it('should expose totalFlagsHex from the service', () => {
               totalFlagsHexSignal.set('0x2A');

               expect(component.mptUtilService.totalFlagsHex()).toBe('0x2A');
          });
     });

     // --------------------------------------------------
     // Flag toggling
     // --------------------------------------------------

     describe('toggleFlag', () => {
          it('should toggle canLock', () => {
               component.toggleFlag('canLock');

               expect(mptUtilService.toggleFlag).toHaveBeenCalledWith('canLock');
          });

          it('should toggle isRequireAuth', () => {
               component.toggleFlag('isRequireAuth');

               expect(mptUtilService.toggleFlag).toHaveBeenCalledWith('isRequireAuth');
          });

          it('should toggle canEscrow', () => {
               component.toggleFlag('canEscrow');

               expect(mptUtilService.toggleFlag).toHaveBeenCalledWith('canEscrow');
          });

          it('should toggle canTrade', () => {
               component.toggleFlag('canTrade');

               expect(mptUtilService.toggleFlag).toHaveBeenCalledWith('canTrade');
          });

          it('should toggle canTransfer', () => {
               component.toggleFlag('canTransfer');

               expect(mptUtilService.toggleFlag).toHaveBeenCalledWith('canTransfer');
          });

          it('should toggle canClawback', () => {
               component.toggleFlag('canClawback');

               expect(mptUtilService.toggleFlag).toHaveBeenCalledWith('canClawback');
          });

          it('should toggle canHoldConfidentialBalance', () => {
               component.toggleFlag('canHoldConfidentialBalance');

               expect(mptUtilService.toggleFlag).toHaveBeenCalledWith('canHoldConfidentialBalance');
          });

          it('should handle rapid toggles of the same flag', () => {
               component.toggleFlag('canLock');
               component.toggleFlag('canLock');
               component.toggleFlag('canLock');

               expect(mptUtilService.toggleFlag).toHaveBeenCalledTimes(3);
               expect(mptUtilService.toggleFlag).toHaveBeenCalledWith('canLock');
          });

          it('should handle toggling all seven flags', () => {
               const flags = ['canLock', 'isRequireAuth', 'canEscrow', 'canTrade', 'canTransfer', 'canClawback', 'canHoldConfidentialBalance'];

               flags.forEach(flag => component.toggleFlag(flag));

               expect(mptUtilService.toggleFlag).toHaveBeenCalledTimes(7);

               flags.forEach(flag => {
                    expect(mptUtilService.toggleFlag).toHaveBeenCalledWith(flag);
               });
          });
     });

     // --------------------------------------------------
     // Flag state tracking
     // --------------------------------------------------

     describe('Flag state tracking', () => {
          it('should initialize all flags as false', () => {
               expect(flagsSignal()).toEqual({
                    canLock: false,
                    isRequireAuth: false,
                    canEscrow: false,
                    canTrade: false,
                    canTransfer: false,
                    canClawback: false,
                    canHoldConfidentialBalance: false,
               });
          });

          it('should reflect canLock state from the service', () => {
               flagsSignal.update(flags => ({ ...flags, canLock: true }));

               expect(component.mptUtilService.flags().canLock).toBeTrue();
          });

          it('should reflect isRequireAuth state from the service', () => {
               flagsSignal.update(flags => ({ ...flags, isRequireAuth: true }));

               expect(component.mptUtilService.flags().isRequireAuth).toBeTrue();
          });

          it('should reflect canEscrow state from the service', () => {
               flagsSignal.update(flags => ({ ...flags, canEscrow: true }));

               expect(component.mptUtilService.flags().canEscrow).toBeTrue();
          });

          it('should reflect canTrade state from the service', () => {
               flagsSignal.update(flags => ({ ...flags, canTrade: true }));

               expect(component.mptUtilService.flags().canTrade).toBeTrue();
          });

          it('should reflect canTransfer state from the service', () => {
               flagsSignal.update(flags => ({ ...flags, canTransfer: true }));

               expect(component.mptUtilService.flags().canTransfer).toBeTrue();
          });

          it('should reflect canClawback state from the service', () => {
               flagsSignal.update(flags => ({ ...flags, canClawback: true }));

               expect(component.mptUtilService.flags().canClawback).toBeTrue();
          });

          it('should reflect canHoldConfidentialBalance state from the service', () => {
               flagsSignal.update(flags => ({
                    ...flags,
                    canHoldConfidentialBalance: true,
               }));

               expect(component.mptUtilService.flags().canHoldConfidentialBalance).toBeTrue();
          });

          it('should preserve other flag values when one flag changes', () => {
               flagsSignal.set({
                    canLock: true,
                    isRequireAuth: false,
                    canEscrow: true,
                    canTrade: false,
                    canTransfer: true,
                    canClawback: false,
                    canHoldConfidentialBalance: true,
               });

               expect(component.mptUtilService.flags()).toEqual({
                    canLock: true,
                    isRequireAuth: false,
                    canEscrow: true,
                    canTrade: false,
                    canTransfer: true,
                    canClawback: false,
                    canHoldConfidentialBalance: true,
               });
          });
     });

     // --------------------------------------------------
     // Total flag values
     // --------------------------------------------------

     describe('Total flag values', () => {
          it('should return zero when no flags are selected', () => {
               expect(component.mptUtilService.totalFlagsValue()).toBe(0);
          });

          it('should reflect changes to totalFlagsValue', () => {
               totalFlagsValueSignal.set(6);

               expect(component.mptUtilService.totalFlagsValue()).toBe(6);
          });

          it('should reflect changes to totalFlagsHex', () => {
               totalFlagsHexSignal.set('0x00000006');

               expect(component.mptUtilService.totalFlagsHex()).toBe('0x00000006');
          });

          it('should handle a combined flags value', () => {
               totalFlagsValueSignal.set(0x00000002 | 0x00000004);

               expect(component.mptUtilService.totalFlagsValue()).toBe(6);
          });

          it('should handle a zero hexadecimal value', () => {
               totalFlagsHexSignal.set('0x0');

               expect(component.mptUtilService.totalFlagsHex()).toBe('0x0');
          });
     });

     // --------------------------------------------------
     // Configuration
     // --------------------------------------------------

     describe('MPT flags configuration', () => {
          it('should have a unique key for every configured flag', () => {
               const keys = component.mptFlags.map(flag => flag.key);

               expect(new Set(keys).size).toBe(keys.length);
          });

          it('should provide a label for every flag', () => {
               component.mptFlags.forEach(flag => {
                    expect(flag.label).toBeTruthy();
               });
          });

          it('should provide a hexadecimal value for every flag', () => {
               component.mptFlags.forEach(flag => {
                    expect(flag.hex).toBeTruthy();
               });
          });

          it('should provide a description for every flag', () => {
               component.mptFlags.forEach(flag => {
                    expect(flag.description).toBeTruthy();
               });
          });

          it('should include all seven supported MPT flag keys', () => {
               const keys = component.mptFlags.map(flag => flag.key);

               expect(keys).toContain('canLock');
               expect(keys).toContain('isRequireAuth');
               expect(keys).toContain('canEscrow');
               expect(keys).toContain('canTrade');
               expect(keys).toContain('canTransfer');
               expect(keys).toContain('canClawback');
               expect(keys).toContain('canHoldConfidentialBalance');
          });
     });

     // --------------------------------------------------
     // Edge cases
     // --------------------------------------------------

     describe('Edge cases', () => {
          it('should handle repeated changes to totalFlagsValue', () => {
               totalFlagsValueSignal.set(2);
               totalFlagsValueSignal.set(6);
               totalFlagsValueSignal.set(14);

               expect(component.mptUtilService.totalFlagsValue()).toBe(14);
          });

          it('should handle repeated changes to totalFlagsHex', () => {
               totalFlagsHexSignal.set('0x02');
               totalFlagsHexSignal.set('0x06');
               totalFlagsHexSignal.set('0x0E');

               expect(component.mptUtilService.totalFlagsHex()).toBe('0x0E');
          });

          it('should handle toggling flags in sequence', () => {
               component.toggleFlag('canLock');
               component.toggleFlag('canTrade');
               component.toggleFlag('canTransfer');
               component.toggleFlag('canClawback');

               expect(mptUtilService.toggleFlag).toHaveBeenCalledTimes(4);
          });
     });
});
