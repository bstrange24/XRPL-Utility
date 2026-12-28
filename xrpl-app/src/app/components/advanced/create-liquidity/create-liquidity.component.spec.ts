import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateLiquidityComponent } from './create-liquidity.component';

describe('CreateLiquidityComponent', () => {
     let component: CreateLiquidityComponent;
     let fixture: ComponentFixture<CreateLiquidityComponent>;

     beforeEach(async () => {
          localStorage.clear();
          await TestBed.configureTestingModule({
               imports: [CreateLiquidityComponent],
          })
               .overrideComponent(CreateLiquidityComponent, { set: { template: '<div></div>' } })
               .compileComponents();

          fixture = TestBed.createComponent(CreateLiquidityComponent);
          component = fixture.componentInstance;
          fixture.detectChanges();
     });

     it('should create with devnet defaults', () => {
          expect(component).toBeTruthy();
          expect(component.net).toBe('devnet');
          expect(component.netPreset).toBe('devnet');
          expect(component.steps).toBe(5);
          expect(component.offerFlag).toBe('passive');
     });

     it('should require a Domain ID for Hybrid offers', async () => {
          component.currency = 'USD';
          component.recipients = ['hot', 'warm', 'cold'];
          component.offerFlag = 'hybrid';
          component.domainId = '';

          await component.run();

          expect(component.error()).toBe('Domain ID is required for Hybrid offers.');
     });

     it('should include the selected offer flag and Domain ID in the request', async () => {
          component.currency = 'USD';
          component.recipients = ['hot', 'warm', 'cold'];
          component.buy = true;
          component.sell = true;
          component.offerFlag = 'hybrid';
          component.domainId = 'ABCDEF1234';
          const fetchSpy = spyOn(window, 'fetch').and.resolveTo(
               new Response(JSON.stringify({ error: 'stop' }), {
                    status: 500,
                    headers: { 'Content-Type': 'application/json' },
               })
          );

          await component.run();

          const request = fetchSpy.calls.mostRecent().args[1] as RequestInit;
          const body = JSON.parse(String(request.body));
          expect(body.offerFlag).toBe('hybrid');
          expect(body.domainId).toBe('ABCDEF1234');
          expect(body.buy).toBeTrue();
          expect(body.sell).toBeTrue();
     });

     it('should close suggestions on outside document clicks', () => {
          component.suggestionsOpen.set(true);
          component.onDocumentClick(new MouseEvent('click'));
          expect(component.suggestionsOpen()).toBeFalse();
     });

     it('should switch preset networks', () => {
          component.onNetworkPresetChange('testnet');
          expect(component.net).toBe('testnet');
          component.onNetworkPresetChange('devnet');
          expect(component.net).toBe('devnet');
     });

     it('should reject invalid custom networks', () => {
          component.customNetwork = 'https://example.com';
          component.addCustomNetwork();
          expect(component.error()).toContain('ws://');
          expect(component.customNetworks).toEqual([]);
     });

     it('should add and persist a valid custom network', () => {
          component.customNetwork = 'wss://example.com';
          component.addCustomNetwork();
          expect(component.net).toBe('wss://example.com');
          expect(component.customNetworks).toContain('wss://example.com');
          expect(JSON.parse(localStorage.getItem('liquidityCustomNetworks') || '[]')).toContain('wss://example.com');
     });

     it('should restore custom networks from localStorage', () => {
          localStorage.setItem('liquidityCustomNetworks', JSON.stringify(['wss://one.example', 'invalid']));
          const restarter = TestBed.createComponent(CreateLiquidityComponent).componentInstance;
          expect(restarter.customNetworks).toEqual(['wss://one.example', 'invalid']);
     });

     it('should open and close the recipient suggestions', () => {
          component.onInputFocus();
          expect(component.suggestionsOpen()).toBeTrue();
          component.closeSuggestions();
          expect(component.suggestionsOpen()).toBeFalse();
     });

     it('should add, deduplicate, and remove recipients', () => {
          component.walletQuery.set('hotSeed');
          component.addFromQuery();
          component.walletQuery.set('hotSeed');
          component.addFromQuery();
          expect(component.recipients).toEqual(['hotSeed']);

          component.onRecipientSelect('warmSeed');
          component.onRecipientSelect('coldSeed');
          expect(component.recipients).toEqual(['hotSeed', 'warmSeed', 'coldSeed']);
          component.removeRecipient('warmSeed');
          expect(component.recipients).toEqual(['hotSeed', 'coldSeed']);
          component.clearRecipients();
          expect(component.recipients).toEqual([]);
     });

     it('should ignore empty recipient queries', () => {
          component.walletQuery.set('   ');
          component.addFromQuery();
          expect(component.recipients).toEqual([]);
     });

     it('should set and clear each role seed independently', () => {
          component.onBuyerSeedSelected({ id: 'buyerSeed', display: 'Buyer Wallet' });
          component.onSellerSeedSelected({ id: 'sellerSeed', display: 'Seller Wallet' });
          component.onIssuerSeedSelected({ id: 'issuerSeed', display: 'Issuer Wallet' });

          expect(component.buyerSeed()).toBe('buyerSeed');
          expect(component.sellerSeed()).toBe('sellerSeed');
          expect(component.issuerSeed()).toBe('issuerSeed');
          expect(component.recipients).toEqual(['buyerSeed', 'sellerSeed', 'issuerSeed']);

          component.onSellerSeedSelected(null);
          expect(component.sellerSeed()).toBe('');
          expect(component.recipients).toEqual(['buyerSeed', 'issuerSeed']);
     });

     it('should accept manually entered seeds for each role', () => {
          component.onBuyerSeedQueryChange('sBuyerManual');
          component.onSellerSeedQueryChange('sSellerManual');
          component.onIssuerSeedQueryChange('sIssuerManual');

          expect(component.buyerSeed()).toBe('sBuyerManual');
          expect(component.sellerSeed()).toBe('sSellerManual');
          expect(component.issuerSeed()).toBe('sIssuerManual');
          expect(component.recipients).toEqual(['sBuyerManual', 'sSellerManual', 'sIssuerManual']);
     });

     it('should return the correct seed labels', () => {
          expect(component.getSeedLabel(0)).toBe('Buyer Seed');
          expect(component.getSeedLabel(1)).toBe('Seller Seed');
          expect(component.getSeedLabel(2)).toBe('Issuer Seed');
          expect(component.getSeedLabel(3)).toBe('Seed 4');
     });

     it('should require a network', async () => {
          component.net = '';
          await component.run();
          expect(component.error()).toBe('Network is required.');
     });

     it('should require a currency', async () => {
          component.net = 'devnet';
          component.currency = '';
          await component.run();
          expect(component.error()).toBe('Currency is required.');
     });

     it('should require three recipients', async () => {
          component.currency = 'USD';
          component.recipients = ['hot', 'warm'];
          await component.run();
          expect(component.error()).toBe('Buyer, Seller, and Issuer seeds are required.');
     });

     it('should report HTTP JSON errors', async () => {
          component.net = 'devnet';
          component.currency = 'USD';
          component.recipients = ['hot', 'warm', 'cold'];
          spyOn(window, 'fetch').and.resolveTo(
               new Response(JSON.stringify({ error: 'Script failed' }), {
                    status: 500,
                    headers: { 'Content-Type': 'application/json' },
               })
          );
          await component.run();
          expect(component.error()).toBe('Script failed');
          expect(component.running()).toBeFalse();
     });

     it('should report streaming errors', async () => {
          component.net = 'devnet';
          component.currency = 'USD';
          component.recipients = ['hot', 'warm', 'cold'];
          const chunks = [new TextEncoder().encode('data: {"type":"error","data":"Stream failed"}\n\ndata: {"type":"done","exitCode":0}\n\n')];
          let index = 0;
          const reader = {
               read: jasmine.createSpy('read').and.callFake(async () => (index < chunks.length ? { done: false, value: chunks[index++] } : { done: true, value: undefined })),
          };
          spyOn(window, 'fetch').and.resolveTo({ ok: true, body: { getReader: () => reader } } as any);

          await component.run();
          expect(component.error()).toBe('Stream failed');
          expect(component.output()).toBe('');
     });

     it('should append stdout stream events and handle done failures', async () => {
          component.net = 'devnet';
          component.currency = 'USD';
          component.recipients = ['hot', 'warm', 'cold'];
          const chunk = new TextEncoder().encode('data: {"type":"stdout","data":"hello"}\n\ndata: {"type":"done","exitCode":2}\n\n');
          let index = 0;
          const reader = {
               read: jasmine.createSpy('read').and.callFake(async () => (index++ === 0 ? { done: false, value: chunk } : { done: true, value: undefined })),
          };
          spyOn(window, 'fetch').and.resolveTo({ ok: true, body: { getReader: () => reader } } as any);

          await component.run();
          expect(component.output()).toBe('hello');
          expect(component.error()).toBe('Script exited with code 2.');
     });

     it('should ignore malformed stream frames', () => {
          (component as any).processEvent('{bad json');
          expect(component.output()).toBe('');
          expect(component.error()).toBe('');
     });

     it('should handle thrown fetch errors', async () => {
          component.net = 'devnet';
          component.currency = 'USD';
          component.recipients = ['hot', 'warm', 'cold'];
          spyOn(window, 'fetch').and.rejectWith(new Error('Network unavailable'));
          await component.run();
          expect(component.error()).toBe('Network unavailable');
          expect(component.running()).toBeFalse();
     });

     it('should handle malformed localStorage JSON', () => {
          localStorage.setItem('liquidityCustomNetworks', '{bad');
          const restarter = TestBed.createComponent(CreateLiquidityComponent).componentInstance;
          expect(restarter.customNetworks).toEqual([]);
     });

     it('should use the first custom network and recognize stored custom presets', () => {
          component.customNetworks = ['wss://one.example', 'wss://two.example'];
          component.onNetworkPresetChange('custom');
          expect(component.net).toBe('wss://one.example');
          component.onNetworkPresetChange('wss://two.example');
          expect(component.net).toBe('wss://two.example');
     });

     it('should not duplicate an existing custom network', () => {
          component.customNetworks = ['wss://one.example'];
          component.customNetwork = 'wss://one.example';
          component.addCustomNetwork();
          expect(component.customNetworks).toEqual(['wss://one.example']);
     });

     it('should keep the element inside document clicks', () => {
          component.suggestionsOpen.set(true);
          const inside = document.createElement('div');
          (component as any).el = { nativeElement: { contains: () => true } };
          component.onDocumentClick({ target: inside } as unknown as MouseEvent);
          expect(component.suggestionsOpen()).toBeTrue();
     });

     it('should use fallback text when HTTP headers and response text are empty', async () => {
          component.net = 'devnet';
          component.currency = 'USD';
          component.recipients = ['hot', 'warm', 'cold'];
          spyOn(window, 'fetch').and.resolveTo({
               ok: false,
               headers: { get: () => null },
               text: () => Promise.resolve(''),
          } as any);
          await component.run();
          expect(component.error()).toBe('Unable to start the create liquidity script.');
     });

     it('should report plain text HTTP errors and JSON errors without messages', async () => {
          component.net = 'devnet';
          component.currency = 'USD';
          component.recipients = ['hot', 'warm', 'cold'];
          spyOn(window, 'fetch').and.resolveTo({ ok: false, headers: { get: () => 'text/plain' }, text: () => Promise.resolve('Plain failure') } as any);
          await component.run();
          expect(component.error()).toBe('Plain failure');

          (window.fetch as jasmine.Spy).and.resolveTo({ ok: false, headers: { get: () => 'application/json' }, json: () => Promise.resolve({}) } as any);
          await component.run();
          expect(component.error()).toBe('Unable to start the create liquidity script.');
     });

     it('should process stdout, stderr, error fallback, and done events', () => {
          (component as any).processEvent(JSON.stringify({ type: 'stdout' }));
          expect(component.output()).toBe('');
          (component as any).processEvent(JSON.stringify({ type: 'stderr', data: 'warning' }));
          expect(component.output()).toContain('warning');
          (component as any).processEvent(JSON.stringify({ type: 'error' }));
          expect(component.error()).toBe('The create liquidity script failed.');
          (component as any).processEvent(JSON.stringify({ type: 'done', exitCode: 0 }));
          expect(component.error()).toBe('The create liquidity script failed.');
     });

     it('should scroll the output element after stream events', () => {
          (component as any).liquidityOutput = { nativeElement: { scrollTop: 0, scrollHeight: 100 } };
          (component as any).processEvent(JSON.stringify({ type: 'stdout', data: 'line' }));
          return Promise.resolve().then(() => {
               expect((component as any).liquidityOutput.nativeElement.scrollTop).toBe(100);
          });
     });

     it('should normalize nested and unknown error values', () => {
          expect((component as any).getErrorMessage({ error: { error: 'Nested failure' } })).toBe('Nested failure');
          expect((component as any).getErrorMessage({ error: {} })).toBe('The liquidity script failed.');
          expect((component as any).getErrorMessage('plain failure')).toBe('The liquidity script failed.');
     });

     it('should report missing browser streaming support', async () => {
          component.net = 'devnet';
          component.currency = 'USD';
          component.recipients = ['hot', 'warm', 'cold'];
          spyOn(window, 'fetch').and.resolveTo({ ok: true, body: null } as any);
          await component.run();
          expect(component.error()).toBe('Streaming is not supported by this browser.');
     });
});
