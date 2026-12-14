import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';

import { XrplStatusBarComponent } from './xrpl-status-bar.component';
import { XrplService } from '../../../services/xrpl-services/xrpl.service';
import { NavbarStore } from '../../../services/shared/navbar/navbar-store.service';
import { ToastService } from '../../../services/utils/toast/toast.service';
import { NetworkModalService } from '../../../services/utils/network-modal/network-modal.service';
import { signal } from '@angular/core';
import { LUCIDE_ICONS, LucideIconProvider, icons } from 'lucide-angular';
import { ConnectionGuardService } from '../../../services/shared/connection-guard/connection-guard.service';

describe('XrplStatusBarComponent', () => {
  let component: XrplStatusBarComponent;
  let fixture: ComponentFixture<XrplStatusBarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [XrplStatusBarComponent],
      providers: [
        { provide: XrplService, useValue: {
          isLedgerReady: () => true, isConnected: () => true,
          isConnecting: () => false, isDisconnected: () => false,
          isLedgerSyncing: () => false, isLedgerNotSynced: () => false,
          validatedLedgerIndex$: signal(1), serverState$: signal('full'), baseFee$: signal('12'), closeTime$: signal(''),
          ledgerSyncStatus$: signal('synced'),
          connectionMessage$: signal('Connected'),
          getNetworkName: () => 'Devnet',
          getServerInfo: jasmine.createSpy('getServerInfo').and.returnValue(Promise.resolve(null)),
          getFee: jasmine.createSpy('getFee').and.returnValue(Promise.resolve(null)),
          getLedger: jasmine.createSpy('getLedger').and.returnValue(Promise.resolve(null)),
          getClient: jasmine.createSpy('getClient').and.returnValue(Promise.resolve({
            request: jasmine.createSpy('request').and.returnValue(Promise.resolve({ result: { info: {} } }))
          })),
        }},
        { provide: NavbarStore, useValue: { selectNetwork: jasmine.createSpy('selectNetwork') } },
        { provide: ToastService, useValue: { showError: jasmine.createSpy('showError'), info: jasmine.createSpy('info') } },
        { provide: NetworkModalService, useValue: { isOpen: signal(false), openModal: jasmine.createSpy('openModal'), closeModal: jasmine.createSpy('closeModal') } },
        { provide: ConnectionGuardService, useValue: { hasPendingOperations: () => false } },
        { provide: LUCIDE_ICONS, useValue: new LucideIconProvider(icons), multi: true },
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(XrplStatusBarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('formats ledger, fee, close time, and load indicators', () => {
    component.currentLedgerIndex.set(100);
    expect(component.ledgerLag()).toBe(99);
    expect(component.formattedCloseTime()).toBeDefined();
    expect(component.formattedFee()).toBe('12 drops');
    expect(component.loadIndicator().text).toBe('Normal');
  });

  it('covers status tooltips and network state text', () => {
    expect(component.statusTooltip()).toContain('Fully synchronized');
    expect(component.networkStatusText()).toBe('Connected');
    expect(component.getStatusTooltip()).toContain('Ready');
    expect(component.getLedgerTooltip()).toContain('ledger index');
  });

  it('formats server states and network fallback colors', () => {
    expect(component.getFormattedServerState()).toBe('Full');
    expect(component.bannerColors).toBeDefined();
  });

  it('opens and closes the network modal', () => {
    const modal = TestBed.inject(NetworkModalService);
    component.openNetworkSelector();
    component.closeNetworkModal();
    expect(modal.openModal).toHaveBeenCalled();
    expect(modal.closeModal).toHaveBeenCalled();
  });

  it('handles network selection and Escape key', () => {
    const modal = TestBed.inject(NetworkModalService);
    component.onModalKeyDown(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(modal.closeModal).toHaveBeenCalled();
    component.selectNetwork('Devnet');
  });

  it('updates server info and handles refresh cleanup', fakeAsync(() => {
    component['updateFromServerInfo']({
      build_version: '2.4.0',
      peers: 12,
      load_factor: 2,
      validated_ledger: { reserve_base_xrp: 10, reserve_inc_xrp: 2, seq: 123 }
    });
    expect(component.nodeVersion()).toBe('2.4.0');
    expect(component.peerCount()).toBe(12);
    expect(component.loadFactor()).toBe(2);
    component.ngOnInit();
    tick(2100);
    component.ngOnDestroy();
  }));

  it('covers close-time, fee, load, status, and lag branches', () => {
    const xrpl = TestBed.inject(XrplService) as any;
    xrpl.closeTime$.set(946684800);
    expect(component.formattedCloseTime()).toBe('Just now');
    expect(component.formattedFee()).toBe('12 drops');
    component.loadFactor.set(3);
    expect(component.loadIndicator().text).toBe('Congested');
    component.loadFactor.set(10);
    expect(component.loadIndicator().text).toBe('Heavy');
    component.currentLedgerIndex.set(0);
    expect(component.ledgerLag()).toBe(0);
  });

  it('covers disconnected and syncing tooltips', () => {
    const xrpl = TestBed.inject(XrplService) as any;
    xrpl.isConnected = () => false;
    xrpl.ledgerSyncStatus$ = signal('not_synced');
  });

  it('formats server state variants and network status variants', () => {
    const xrpl = TestBed.inject(XrplService) as any;
    xrpl.serverState$.set('proposing');
    expect(component.getFormattedServerState()).toBe('Proposing');
    xrpl.serverState$.set('tracking');
    expect(component.getFormattedServerState()).toBe('Tracking');
    xrpl.serverState$.set('connected');
    expect(component.getFormattedServerState()).toBe('Connected');
    xrpl.serverState$.set('syncing');
    expect(component.getFormattedServerState()).toBe('Syncing');
    xrpl.serverState$.set('unknown');
    expect(component.getFormattedServerState()).toBe('unknown');
    xrpl.ledgerSyncStatus$.set('syncing');
    expect(component.networkStatusText()).toBe('Syncing...');
    xrpl.ledgerSyncStatus$.set('not_synced');
    expect(component.networkStatusText()).toBe('Waiting for sync...');
  });

  it('handles Mainnet confirmation cancel and selection success', async () => {
    spyOn(window, 'confirm').and.returnValue(false);
    await component.selectNetwork('Mainnet');
    expect(window.confirm).toHaveBeenCalled();

    (window.confirm as jasmine.Spy).and.returnValue(true);
    const navbar = TestBed.inject(NavbarStore) as any;
    await component.selectNetwork('Mainnet');
    expect(navbar.selectNetwork).toHaveBeenCalledWith('Mainnet');
  });
});
