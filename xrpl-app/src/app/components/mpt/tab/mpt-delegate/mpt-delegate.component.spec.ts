import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import * as xrpl from 'xrpl';

import { MptDelegateComponent } from './mpt-delegate.component';
import { MptStoreService } from '../../../../services/mpt/mpt-store/mpt-store.service';
import { WalletManagerService } from '../../../../services/wallets/manager/wallet-manager.service';

describe('MptDelegateComponent', () => {
     let component: MptDelegateComponent;
     let fixture: ComponentFixture<MptDelegateComponent>;

     let delegatorAddressSignal: ReturnType<typeof signal<string>>;
     let mockMptStore: jasmine.SpyObj<any>;
     let mockWalletManager: jasmine.SpyObj<WalletManagerService>;

     let selectedWalletAddress: string;
     let validDelegatorAddress: string;

     beforeEach(async () => {
          delegatorAddressSignal = signal('');

          selectedWalletAddress = xrpl.Wallet.generate().classicAddress;
          validDelegatorAddress = xrpl.Wallet.generate().classicAddress;

          mockMptStore = jasmine.createSpyObj<any>('MptStoreService', ['setField']);

          Object.defineProperty(mockMptStore, 'delegatorAddress', {
               value: delegatorAddressSignal,
               writable: true,
          });

          mockMptStore.setField.and.callFake((field: string, value: unknown) => {
               if (field === 'delegatorAddress') {
                    delegatorAddressSignal.set(value as string);
               }
          });

          mockWalletManager = jasmine.createSpyObj<WalletManagerService>('WalletManagerService', ['getSelectedWallet']);

          mockWalletManager.getSelectedWallet.and.returnValue({
               address: selectedWalletAddress,
          } as ReturnType<WalletManagerService['getSelectedWallet']>);

          await TestBed.configureTestingModule({
               imports: [MptDelegateComponent],
               providers: [
                    { provide: MptStoreService, useValue: mockMptStore },
                    { provide: WalletManagerService, useValue: mockWalletManager },
               ],
          }).compileComponents();

          fixture = TestBed.createComponent(MptDelegateComponent);
          component = fixture.componentInstance;

          fixture.detectChanges();
     });

     it('should create', () => {
          expect(component).toBeTruthy();
     });

     it('should have enabled set to false by default', () => {
          expect(component.enabled()).toBeFalse();
     });

     it('should not be delegating when disabled', () => {
          delegatorAddressSignal.set(validDelegatorAddress);
          fixture.detectChanges();

          expect(component.isDelegating()).toBeFalse();
     });

     it('should not be invalid when disabled', () => {
          delegatorAddressSignal.set('invalid-address');
          fixture.detectChanges();

          expect(component.isInvalid()).toBeFalse();
     });

     it('should not be delegating when the delegator address is empty', () => {
          fixture.componentRef.setInput('enabled', true);
          fixture.detectChanges();

          expect(component.isDelegating()).toBeFalse();
     });

     it('should be invalid when enabled and the delegator address is empty', () => {
          fixture.componentRef.setInput('enabled', true);
          fixture.detectChanges();

          expect(component.isInvalid()).toBeTrue();
     });

     it('should be invalid when the delegator address contains only whitespace', () => {
          fixture.componentRef.setInput('enabled', true);
          delegatorAddressSignal.set('   ');
          fixture.detectChanges();

          expect(component.isInvalid()).toBeTrue();
     });

     it('should be invalid when the delegator address is not a valid XRP address', () => {
          fixture.componentRef.setInput('enabled', true);
          delegatorAddressSignal.set('invalid-address');
          fixture.detectChanges();

          expect(component.isInvalid()).toBeTrue();
     });

     it('should be valid when the delegator address is a valid XRP address different from the selected wallet', () => {
          fixture.componentRef.setInput('enabled', true);
          delegatorAddressSignal.set(validDelegatorAddress);
          fixture.detectChanges();

          expect(xrpl.isValidAddress(validDelegatorAddress)).toBeTrue();
          expect(component.isDelegating()).toBeTrue();
          expect(component.isInvalid()).toBeFalse();
     });

     it('should be invalid when the delegator address matches the selected wallet', () => {
          fixture.componentRef.setInput('enabled', true);
          delegatorAddressSignal.set(selectedWalletAddress);
          fixture.detectChanges();

          expect(component.isDelegating()).toBeTrue();
          expect(component.isInvalid()).toBeTrue();
     });

     it('should trim whitespace when validating the delegator address', () => {
          fixture.componentRef.setInput('enabled', true);
          delegatorAddressSignal.set(`  ${validDelegatorAddress}  `);
          fixture.detectChanges();

          expect(component.isDelegating()).toBeTrue();
          expect(component.isInvalid()).toBeFalse();
     });

     it('should call getSelectedWallet when validating the delegator address', () => {
          fixture.componentRef.setInput('enabled', true);
          delegatorAddressSignal.set(validDelegatorAddress);

          component.isInvalid();

          expect(mockWalletManager.getSelectedWallet).toHaveBeenCalled();
     });

     it('should allow a valid delegator address when no wallet is selected', () => {
          mockWalletManager.getSelectedWallet.and.returnValue(null);

          fixture.componentRef.setInput('enabled', true);
          delegatorAddressSignal.set(validDelegatorAddress);
          fixture.detectChanges();

          expect(component.isInvalid()).toBeFalse();
     });

     it('should clear the delegator address', () => {
          delegatorAddressSignal.set(validDelegatorAddress);

          component.clear();

          expect(mockMptStore.setField).toHaveBeenCalledWith('delegatorAddress', '');
          expect(delegatorAddressSignal()).toBe('');
     });

     it('should display the delegate section when enabled', () => {
          fixture.componentRef.setInput('enabled', true);
          fixture.detectChanges();

          const element = fixture.nativeElement as HTMLElement;

          expect(element.textContent).toContain('Submit this MPT Payment (mint/burn) or Lock/Unlock');
     });

     it('should hide the delegate section when disabled', () => {
          fixture.componentRef.setInput('enabled', false);
          fixture.detectChanges();

          const element = fixture.nativeElement as HTMLElement;

          expect(element.textContent).not.toContain('Submit this MPT Payment (mint/burn) or Lock/Unlock');
     });

     it('should display the validation error when the delegator address is invalid', () => {
          fixture.componentRef.setInput('enabled', true);
          delegatorAddressSignal.set('invalid-address');
          fixture.detectChanges();

          const element = fixture.nativeElement as HTMLElement;

          expect(element.textContent).toContain('Enter a valid XRP address different from the selected wallet.');
     });

     it('should not display the validation error when the delegator address is valid', () => {
          fixture.componentRef.setInput('enabled', true);
          delegatorAddressSignal.set(validDelegatorAddress);
          fixture.detectChanges();

          const element = fixture.nativeElement as HTMLElement;

          expect(element.textContent).not.toContain('Enter a valid XRP address different from the selected wallet.');
     });

     it('should update the delegator address through the store when the input changes', () => {
          fixture.componentRef.setInput('enabled', true);
          fixture.detectChanges();

          const inputElement = fixture.nativeElement.querySelector('input') as HTMLInputElement;

          inputElement.value = validDelegatorAddress;
          inputElement.dispatchEvent(new Event('input'));

          fixture.detectChanges();

          expect(mockMptStore.setField).toHaveBeenCalledWith('delegatorAddress', validDelegatorAddress);
          expect(delegatorAddressSignal()).toBe(validDelegatorAddress);
     });
});
