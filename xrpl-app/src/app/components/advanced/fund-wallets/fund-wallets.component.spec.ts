import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { FundWalletsComponent } from './fund-wallets.component';
import { WalletManagerService } from '../../../services/wallets/manager/wallet-manager.service';
import { WalletDataService } from '../../../services/wallets/refresh-wallet/refresh-wallets.service';
import { XrplService } from '../../../services/xrpl-services/xrpl.service';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';

describe('FundWalletsComponent', () => {
     let fixture: ComponentFixture<FundWalletsComponent>;
     let component: FundWalletsComponent;
     let walletManager: any;
     let walletDataService: { refreshWallets: jasmine.Spy };
     let xrplService: { getClient: jasmine.Spy };

     const wallets = [
          { address: 'rWalletOne', classicAddress: 'rWalletOne', name: 'One' },
          { address: 'rWalletTwo', classicAddress: 'rWalletTwo', name: 'Two' },
          { address: '', classicAddress: 'rWalletThree', name: 'Three' },
     ];

     beforeEach(async () => {
          localStorage.clear();
          walletManager = { wallets: signal(wallets) };
          walletDataService = { refreshWallets: jasmine.createSpy().and.resolveTo() };
          xrplService = { getClient: jasmine.createSpy().and.resolveTo({}) };
          await TestBed.configureTestingModule({
               imports: [FundWalletsComponent],
               providers: [provideNoopAnimations(), { provide: WalletManagerService, useValue: walletManager }, { provide: WalletDataService, useValue: walletDataService }, { provide: XrplService, useValue: xrplService }, { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true }],
          }).compileComponents();

          fixture = TestBed.createComponent(FundWalletsComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('creates and loads the default devnet configuration', () => {
          expect(component).toBeTruthy();
          expect(component.network).toContain('devnet');
          expect(component.numberOfWallets).toBe(5);
          expect(component.concurrency).toBe(5);
          expect(component.recipients).toEqual([]);
     });

     it('loads custom networks safely and handles invalid stored JSON', () => {
          localStorage.setItem('fundWalletCustomNetworks', 'not-json');
          const invalid = TestBed.runInInjectionContext(() => new FundWalletsComponent());
          expect(invalid.customNetworks).toEqual([]);

          localStorage.setItem('fundWalletCustomNetworks', JSON.stringify(['wss://one', 42]));
          const stored = TestBed.runInInjectionContext(() => new FundWalletsComponent());
          expect(stored.customNetworks).toEqual(['wss://one']);
     });

     it('changes devnet, testnet, custom, and saved custom network presets', () => {
          component.onNetworkPresetChange('testnet');
          expect(component.network).toContain('altnet');
          component.onNetworkPresetChange('devnet');
          expect(component.network).toContain('devnet');

          component.customNetworks = ['wss://saved'];
          component.onNetworkPresetChange('wss://saved');
          expect(component.network).toBe('wss://saved');
          component.onNetworkPresetChange('custom');
          expect(component.network).toBe('wss://saved');
     });

     it('validates and adds custom networks', () => {
          component.customNetwork = 'https://invalid';
          component.addCustomNetwork();
          expect(component.error()).toContain('ws://');

          component.customNetwork = 'wss://new.example';
          component.addCustomNetwork();
          expect(component.customNetworks).toContain('wss://new.example');
          expect(component.network).toBe('wss://new.example');
          expect(component.networkPreset).toBe('wss://new.example');
          expect(component.customNetwork).toBe('');

          component.customNetwork = 'wss://new.example';
          component.addCustomNetwork();
          expect(component.customNetworks.filter(value => value === 'wss://new.example').length).toBe(1);
     });

     it('filters, selects, removes, and clears recipients', () => {
          expect(component.filteredWallets().length).toBe(3);
          component.filterSuggestions('one');
          expect(component.filteredWallets().map(wallet => wallet.address)).toEqual(['rWalletOne']);

          component.onRecipientSelect('rWalletOne');
          component.onRecipientSelect('rWalletOne');
          expect(component.recipients).toEqual(['rWalletOne']);

          component.onRecipientSelect('rWalletTwo');
          expect(component.recipients).toEqual(['rWalletOne', 'rWalletTwo']);
          component.removeRecipient('rWalletOne');
          expect(component.recipients).toEqual(['rWalletTwo']);
          component.clearRecipients();
          expect(component.recipients).toEqual([]);
     });

     it('handles suggestion focus, close, document click, and Enter selection', () => {
          component.onInputFocus();
          expect(component.suggestionsOpen()).toBeTrue();
          component.closeSuggestions();
          expect(component.suggestionsOpen()).toBeFalse();

          const outside = document.createElement('div');
          component.onDocumentClick(new MouseEvent('click', { bubbles: true }));
          expect(component.suggestionsOpen()).toBeFalse();

          component.walletQuery.set('rWalletOne');
          component.filterSuggestions('rWalletOne');
          component.addFromQuery();
          expect(component.recipients).toContain('rWalletOne');

          component.walletQuery.set('rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh');
          component.filterSuggestions('rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh');
          component.addFromQuery();
          expect(component.recipients).toContain('rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh');

          component.walletQuery.set('');
          component.addFromQuery();
          expect(component.recipients).toContain('rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh');
     });

     it('adds all filtered recipients and canonicalizes bulk paste addresses', () => {
          component.walletQuery.set('');
          component.addAllFiltered();
          expect(component.recipients).toEqual(['rWalletOne', 'rWalletTwo', 'rWalletThree']);
          expect(component.addableCount()).toBe(0);

          component.clearRecipients();
          component.pasteInput = 'rWalletOne, rCustomAddress\nrWalletTwo rCustomAddress';
          component.applyPaste();
          expect(component.recipients).toEqual(['rWalletOne', 'rCustomAddress', 'rWalletTwo']);
          expect(component.pasteInput).toBe('');
          expect(component.showPaste).toBeFalse();

          component.pasteInput = '';
          component.applyPaste();
          expect(component.recipients.length).toBe(3);
     });

     it('validates run inputs', async () => {
          component.network = '';
          await component.run();
          expect(component.error()).toContain('Network and a positive');
          expect(component.running()).toBeFalse();

          component.network = 'wss://devnet';
          component.numberOfWallets = 0;
          await component.run();
          expect(component.error()).toContain('positive number');
     });

     it('runs the streaming endpoint and processes stdout, stderr, error, and done events', async () => {
          const chunks = ['data: {"type":"stdout","data":"hello "}\n\n', 'data: {"type":"stderr","data":"warning"}\n\ndata: {"type":"error","data":"failed"}\n\n', 'data: {"type":"done","exitCode":0}\n\n'];
          let index = 0;
          const reader = {
               read: jasmine.createSpy('read').and.callFake(async () => {
                    if (index >= chunks.length) return { done: true, value: undefined };
                    const value = new TextEncoder().encode(chunks[index++]);
                    return { done: false, value };
               }),
          };
          spyOn(window, 'fetch').and.resolveTo({
               ok: true,
               body: { getReader: () => reader },
          } as any);
          component.recWallets = 'rWalletOne';

          await component.run();

          expect(component.output()).toBe('hello warning');
          expect(component.error()).toBe('failed');
          expect(component.running()).toBeFalse();
          expect(component.recWallets).toBe('rWalletOne');
          expect(xrplService.getClient).toHaveBeenCalled();
          expect(walletDataService.refreshWallets).toHaveBeenCalledWith({}, ['rWalletOne']);
          expect(window.fetch).toHaveBeenCalledWith('/api/advance/fund-wallets/stream', jasmine.objectContaining({ method: 'POST' }));
     });

     it('handles non-ok responses and streaming unavailable', async () => {
          spyOn(window, 'fetch').and.resolveTo({
               ok: false,
               json: jasmine.createSpy().and.resolveTo({ error: 'Server rejected' }),
          } as any);
          await component.run();
          expect(component.error()).toBe('Server rejected');
          expect(component.running()).toBeFalse();

          (window.fetch as jasmine.Spy).and.resolveTo({ ok: true, body: null } as any);
          await component.run();
          expect(component.error()).toContain('Streaming is not supported');
     });

     it('processes done failures, malformed events, network failures, and object response errors', () => {
          (component as any).processEvent('{bad');
          expect(component.error()).toBe('');

          (component as any).processEvent(JSON.stringify({ type: 'done', exitCode: 7 }));
          expect(component.error()).toContain('code 7');

          (component as any).processEvent(JSON.stringify({ type: 'done', exitCode: null }));
          expect(component.error()).toContain('stopped unexpectedly');

          expect((component as any).getErrorMessage({ error: { error: 'Nested error' } })).toBe('Nested error');
          expect((component as any).getErrorMessage(new Error('Direct error'))).toBe('Direct error');
          expect((component as any).getErrorMessage('unknown')).toBe('The fund wallet script failed.');

          (component as any).processEvent(JSON.stringify({ type: 'stdout', data: 'line' }));
          expect(component.output()).toBe('line');
          (component as any).processEvent(JSON.stringify({ type: 'stderr', data: 'warn' }));
          expect(component.output()).toBe('linewarn');
          (component as any).processEvent(JSON.stringify({ type: 'error' }));
          expect(component.error()).toBe('The fund wallet script failed.');
     });

     it('closes suggestions on outside document clicks and ignores inside clicks', () => {
          component.suggestionsOpen.set(true);
          component.walletCombobox = { nativeElement: { contains: () => true } } as any;
          component.onDocumentClick(new MouseEvent('click'));
          expect(component.suggestionsOpen()).toBeTrue();

          component.walletCombobox = { nativeElement: { contains: () => false } } as any;
          component.onDocumentClick(new MouseEvent('click'));
          expect(component.suggestionsOpen()).toBeFalse();
     });

     it('covers empty wallet entries, empty selections, and no-op add-all', () => {
          walletManager.wallets.set([...wallets, { address: '', classicAddress: '', name: undefined }]);
          component.walletQuery.set('');
          expect(component.filteredWallets().length).toBe(3);
          component.walletQuery.set('missing');
          expect(component.filteredWallets().length).toBe(0);

          component.onRecipientSelect('');
          expect(component.recipients).toEqual([]);
          component.addAllFiltered();
          expect(component.recipients).toEqual([]);
     });

     it('canonicalizes fallback wallet addresses and handles empty output fields', async () => {
          walletManager.wallets.set([{ address: '', classicAddress: 'rFallbackAddress', name: '' }]);
          component.pasteInput = 'rFallbackAddress';
          component.applyPaste();
          expect(component.recipients).toEqual(['rFallbackAddress']);

          (component as any).processEvent(JSON.stringify({ type: 'stdout' }));
          (component as any).processEvent(JSON.stringify({ type: 'stderr' }));
          expect(component.output()).toBe('');

          component.fundOutput = { nativeElement: { scrollTop: 0, scrollHeight: 200 } } as any;
          (component as any).processEvent(JSON.stringify({ type: 'stdout', data: 'x' }));
          await Promise.resolve();
          expect(component.fundOutput!.nativeElement.scrollTop).toBe(200);
     });

     it('uses fallback non-ok and fetch error messages', async () => {
          spyOn(window, 'fetch').and.resolveTo({
               ok: false,
               json: jasmine.createSpy().and.resolveTo({}),
          } as any);
          await component.run();
          expect(component.error()).toBe('Unable to start the fund wallet script.');

          (window.fetch as jasmine.Spy).and.rejectWith(new Error('Network down'));
          await component.run();
          expect(component.error()).toBe('Network down');
     });
});
