import { Component, inject, effect, ChangeDetectorRef, Output, EventEmitter, ViewChild, ElementRef, ChangeDetectionStrategy, computed, signal, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { DragDropModule, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { WalletManagerService, Wallet, WalletGroup } from '../../services/wallets/manager/wallet-manager.service';
import { WalletGeneratorService } from '../../services/wallets/generator/wallet-generator.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { AppConstants } from '../../core/app.constants';
import { ToastService } from '../../services/utils/toast/toast.service';
import { PerformanceBaseComponent } from '../shared/performance-base/performance-base.component';
import { WalletsStoreService } from '../../services/wallets/wallets-store/wallets-store.service';
import { WalletsUtilService } from '../../services/wallets/wallets-util/wallets-util.service';
import { WalletConfiguratorOrchestratorService } from '../../services/wallets/wallet-configurator-orchestrator/wallet-configurator-orchestrator.service';
import { TrustlineCurrencyService } from '../../services/trustlines/trustline-currency/trustline-currency.service';
import { animate, style, transition, trigger } from '@angular/animations';
import { ThemeService } from '../../services/utils/theme/theme.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { DialogService } from '../../services/shared/dialog/dialog.service';

interface WalletDisplayItem {
     wallet: Wallet;
     index: number;
}

interface WalletGroupSection {
     id: string;
     name: string;
     collapsed: boolean;
     hasSelectedWallet: boolean;
     group: WalletGroup | null;
     wallets: WalletDisplayItem[];
}

@Component({
     selector: 'app-wallet-panel',
     standalone: true,
     imports: [CommonModule, FormsModule, LucideAngularModule, DragDropModule],
     templateUrl: './wallet-panel.component.html',
     styleUrl: './wallet-panel.component.css',
     animations: [trigger('expandCollapse', [transition(':enter', [style({ height: 0, opacity: 0, overflow: 'hidden' }), animate('200ms ease-out', style({ height: '*', opacity: 1 }))]), transition(':leave', [animate('200ms ease-in', style({ height: 0, opacity: 0, overflow: 'hidden' }))])])],
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WalletPanelComponent extends PerformanceBaseComponent implements OnInit {
     private readonly walletManagerService = inject(WalletManagerService);
     private readonly walletGenerator = inject(WalletGeneratorService);
     private readonly walletDataService = inject(WalletDataService);
     public readonly copyUtilService = inject(CopyUtilService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly toastService = inject(ToastService);
     private readonly cdr = inject(ChangeDetectorRef);
     public readonly walletsStoreService = inject(WalletsStoreService);
     public readonly walletsUtilService = inject(WalletsUtilService);
     public readonly walletConfiguratorOrchestratorService = inject(WalletConfiguratorOrchestratorService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly themeService = inject(ThemeService);
     private readonly dialogService = inject(DialogService);
     private readonly elementRef = inject(ElementRef<HTMLElement>);
     isDark = toSignal(this.themeService.darkMode$, { initialValue: false });

     ngOnInit() {
          return;
     }

     readonly editingIndex = this.walletManagerService.isEditing.bind(this.walletManagerService);
     readonly walletGroups = this.walletManagerService.groups;
     readonly sortedWalletGroups = computed(() =>
          [...this.walletManagerService.groups()].sort((a, b) =>
               a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true })
          )
     );
     expandedWallets = signal<Set<number>>(new Set());
     isWalletPanelExpanded = signal(true);
     readonly walletSearch = signal('');

     readonly displayExecutionTime = computed(() => this.executionTime() || this.walletConfiguratorOrchestratorService.executionTimeValue());

     @Output() walletSelected = new EventEmitter<Wallet>();
     @Output() walletGenerated = new EventEmitter<Wallet>();
     @Output() accountMenuRequested = new EventEmitter<void>();
     @Output() closeRequested = new EventEmitter<void>();
     @Output() pinRequested = new EventEmitter<void>();
     @Output() dragRequested = new EventEmitter<PointerEvent>();
     @Input() pinned = false;
     @ViewChild('nameInput') nameInput!: ElementRef<HTMLInputElement>;
     @ViewChild('groupNameInput') groupNameInput!: ElementRef<HTMLInputElement>;
     @ViewChild('issuerCurrencyInputElement') issuerCurrencyInputElement!: ElementRef<HTMLInputElement>;

     wallets: Wallet[] = [];
     newGroupName = '';
     walletGenerationCount = 1;
     editingGroupId = signal<string | null>(null);
     editingGroupName = '';
     selectedWalletIndex = 0;
     currentWallet: Wallet = this.getEmptyWallet();
     hasWallets = false;
     tempName = '';
     issuerManagementIndex = signal<number | null>(null);
     issuerCurrencyInput = '';
     groupManagementIndex = signal<number | null>(null);

     onHeaderPointerDown(event: PointerEvent): void {
          const target = event.target as HTMLElement;
          if (!this.pinned || target.closest('button')) return;
          this.dragRequested.emit(event);
     }

     private readonly _hasWalletsEffect = effect(() => {
          if (this.walletManagerService.hasWallets()) {
               this.txUiService.clearWarning?.();
          } else {
               this.txUiService.setWarning('No wallets exist. Create a new wallet before continuing.');
               this.txUiService.setError('');
               this.txUiService.setInfoMessage('');
          }
     });

     readonly safeWarningMessage = computed(() => this.txUiService.warningMessage?.replaceAll('<', '&lt;').replaceAll('>', '&gt;') ?? '');

     readonly walletSections = computed<WalletGroupSection[]>(() => {
          const wallets = this.walletManagerService.wallets();
          const groups = this.walletManagerService.groups();
          const sortedGroups = [...groups].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true }));
          const selectedIndex = this.walletManagerService.selectedIndex();
          const selectedWallet = wallets[selectedIndex];
           const query = this.walletSearch().trim().toLowerCase();
           const items = wallets
                .map((wallet, index) => ({ wallet, index }))
                .filter(({ wallet }) => {
                     if (!query) return true;
                     const name = (wallet.name || '').toLowerCase();
                     const address = (wallet.address || wallet.classicAddress || '').toLowerCase();
                     const seed = (wallet.seed || '').toLowerCase();
                     const groupName = (groups.find(group => group.id === wallet.groupId)?.name || 'Ungrouped').toLowerCase();
                     return name.includes(query) || address.includes(query) || seed.includes(query) || groupName.includes(query);
                });

          const sortWalletItems = (sectionItems: WalletDisplayItem[]) =>
               [...sectionItems].sort((a, b) => {
                    const aName = a.wallet.name?.trim() || `Wallet ${a.index + 1}`;
                    const bName = b.wallet.name?.trim() || `Wallet ${b.index + 1}`;
                    return aName.localeCompare(bName, undefined, { sensitivity: 'base', numeric: true });
               });

          return [
               ...sortedGroups.map(group => ({
                    id: group.id,
                    name: group.name,
                    collapsed: group.collapsed,
                    hasSelectedWallet: selectedWallet?.groupId === group.id,
                    group,
                    wallets: sortWalletItems(items.filter(item => item.wallet.groupId === group.id)),
               })),
               {
                    id: 'ungrouped',
                    name: 'Ungrouped',
                    collapsed: false,
                    hasSelectedWallet: !!selectedWallet && !groups.some(group => group.id === selectedWallet.groupId),
                    group: null,
                    wallets: sortWalletItems(items.filter(item => !groups.some(group => group.id === item.wallet.groupId))),
               },
          ];
     });

     readonly visibleWalletItems = computed(() => this.walletSections().flatMap(section => (section.collapsed ? [] : section.wallets)));
      readonly hasFilteredWallets = computed(() => this.walletSections().some(section => section.wallets.length > 0));

     private readonly _walletsEffect = effect(() => {
          const currentWallets = this.walletManagerService.wallets();

          this.wallets = currentWallets ?? [];
          this.hasWallets = this.wallets.length > 0;

          // Clamp index
          this.selectedWalletIndex = Math.max(0, Math.min(this.selectedWalletIndex, this.wallets.length - 1));

          this.updateCurrentWallet();
          this.cdr.detectChanges();
     });

     private readonly _selectedIndexEffect = effect(() => {
          const index = this.walletManagerService.selectedIndex();

          if (index < 0 || index >= this.wallets.length) return;

          this.selectedWalletIndex = index;
          this.updateCurrentWallet();
          this.cdr.detectChanges();
     });

     private readonly _clampEffect = effect(() => {
          const list = this.walletManagerService.wallets();
          const idx = this.walletManagerService.selectedIndex();

          if (idx >= list.length) {
               this.walletManagerService.setSelectedIndex(Math.max(0, list.length - 1));
          }
     });

     constructor() {
          super();
          this.txUiService.clearAllOptionsAndMessages();
          const saved = localStorage.getItem('walletPanelExpanded');
          if (saved !== null) this.isWalletPanelExpanded.set(saved === 'true');

          effect(() => {
               localStorage.setItem('walletPanelExpanded', this.isWalletPanelExpanded().toString());
          });
     }

     private getEmptyWallet(): Wallet {
          return {
               classicAddress: '',
               address: '',
               seed: '',
               name: undefined,
               balance: '0',
               ownerCount: undefined,
               xrpReserves: undefined,
               spendableXrp: undefined,
          };
     }

     private updateCurrentWallet() {
          if (this.wallets.length > 0 && this.selectedWalletIndex >= 0) {
               this.currentWallet = { ...this.wallets[this.selectedWalletIndex] };
          } else {
               this.currentWallet = this.getEmptyWallet();
          }
     }

     selectWallet(index: number) {
          if (index === this.selectedWalletIndex) return;

          this.selectedWalletIndex = index;
          this.updateCurrentWallet();

          this.walletManagerService.setSelectedIndex(index);
          this.walletSelected.emit(this.currentWallet);
     }

     editName(index: number) {
          this.walletManagerService.startEdit(index);
          const wallet = this.wallets[index];
          this.tempName = wallet.name || `Wallet ${index + 1}`;
          setTimeout(() => {
               const input = this.nameInput?.nativeElement;
               input?.focus();
               input?.select();
          }, 0);
     }

     saveName() {
          this.walletManagerService.saveEdit(this.tempName);
          this.tempName = '';
     }

     cancelEdit() {
          this.walletManagerService.cancelEdit();
          this.tempName = '';
     }

     getIssuedCurrencies(wallet: Wallet): string[] {
          const address = wallet.classicAddress || wallet.address;
          if (!address) return [];

          return this.trustlineCurrencyService.getCurrenciesForIssuer(address);
     }

     toggleIssuerManagement(index: number): void {
          if (this.issuerManagementIndex() === index) {
               this.issuerManagementIndex.set(null);
               this.issuerCurrencyInput = '';
               return;
          }

          this.groupManagementIndex.set(null);
          this.issuerManagementIndex.set(index);
          this.issuerCurrencyInput = '';
          if (!this.isWalletExpanded(index)) this.toggleWalletExpansion(index);
          setTimeout(() => this.issuerCurrencyInputElement?.nativeElement.focus(), 0);
     }

     toggleGroupManagement(index: number): void {
          if (this.groupManagementIndex() === index) {
               this.groupManagementIndex.set(null);
               return;
          }

          this.issuerManagementIndex.set(null);
          this.issuerCurrencyInput = '';
          this.groupManagementIndex.set(index);
          if (!this.isWalletExpanded(index)) this.toggleWalletExpansion(index);
          this.cdr.detectChanges();
          setTimeout(() => {
               const select = this.elementRef.nativeElement.querySelector(`#wallet-group-${index}`) as HTMLSelectElement | null;
               select?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
               select?.focus();
          }, 0);
     }

     addWalletIssuer(index: number): void {
          const wallet = this.wallets[index];
          const currency = this.issuerCurrencyInput.trim();
          const issuer = wallet?.classicAddress || wallet?.address;

          if (!issuer || !currency || currency.toUpperCase() === 'XRP' || !this.trustlineCurrencyService.utilsService.isValidCurrencyCode(currency)) {
               this.toastService.error('Enter a valid IOU currency code (XRP cannot be issued).', AppConstants.TOAST.ERROR);
               return;
          }

          if (this.trustlineCurrencyService.getIssuersForCurrency(currency).includes(issuer)) {
               this.toastService.error(`${currency} is already registered for this wallet.`, AppConstants.TOAST.ERROR);
               return;
          }

          this.trustlineCurrencyService.addToken(currency, issuer);
          this.issuerCurrencyInput = '';
          this.toastService.success(`${currency} added as an IOU issued by this wallet.`);
     }

     onIssuerCurrencyKeydown(event: Event, index: number): void {
          event.preventDefault();
          if (!this.issuerCurrencyInput.trim()) return;
          this.addWalletIssuer(index);
     }

     removeWalletIssuer(index: number, currency: string): void {
          const wallet = this.wallets[index];
          const issuer = wallet?.classicAddress || wallet?.address;

          if (!issuer || !this.trustlineCurrencyService.getIssuersForCurrency(currency).includes(issuer)) {
               this.toastService.error(`${currency} is not registered for this wallet.`, AppConstants.TOAST.ERROR);
               return;
          }

          this.trustlineCurrencyService.removeToken(currency, issuer);
          this.toastService.success(`${currency} removed from this wallet's issued IOUs.`);
     }

     toggleSecret(index: number) {
          const wallet = this.wallets[index];
          if (!wallet) return;

          wallet.showSecret = !wallet.showSecret;
          this.cdr.detectChanges();
     }

     async refreshBalance(index: number) {
          const wallet = this.wallets[index];
          if (!wallet?.address) return;

          try {
               const client = await this.xrplService.getClient();
               await this.walletDataService.refreshWallets(client, [wallet.address]);
          } catch (err) {
               console.error('Refresh balance failed', err);
          }
     }

     async deleteWallet(index: number) {
          const confirmed = await this.dialogService.confirm('\n\nDelete this wallet? This cannot be undone and the wallet will need to be imported again.', 'Confirm Deletion');

          if (!confirmed) {
               this.toastService.info('Wallet Deletion cancelled', AppConstants.TOAST.INFO);
               return;
          }

          this.walletManagerService.deleteWallet(index);
     }

     createWalletGroup(): void {
          if (!this.newGroupName.trim()) return;

          if (!this.walletManagerService.addGroup(this.newGroupName)) {
               this.toastService.error('A group with that name already exists.', AppConstants.TOAST.ERROR);
               return;
          }

          this.newGroupName = '';
          this.toastService.success('Wallet group created.');
     }

     editWalletGroup(group: WalletGroup): void {
          this.editingGroupId.set(group.id);
          this.editingGroupName = group.name;
          setTimeout(() => this.groupNameInput?.nativeElement.focus(), 0);
     }

     saveWalletGroupName(groupId: string): void {
          const name = this.editingGroupName.trim();
          if (!name) {
               this.toastService.error('Group name cannot be empty.', AppConstants.TOAST.ERROR);
               return;
          }

          if (!this.walletManagerService.renameGroup(groupId, name)) {
               this.toastService.error('A group with that name already exists.', AppConstants.TOAST.ERROR);
               return;
          }

          this.cancelWalletGroupNameEdit();
          this.toastService.success('Wallet group renamed.');
     }

     cancelWalletGroupNameEdit(): void {
          this.editingGroupId.set(null);
          this.editingGroupName = '';
     }

     async deleteWalletGroup(group: WalletGroup): Promise<void> {
          const confirmed = await this.dialogService.confirm(`Delete the "${group.name}" group? Its wallets will be moved to Ungrouped and will not be deleted.`, 'Delete Wallet Group');
          if (!confirmed) return;

          this.walletManagerService.deleteGroup(group.id);
     }

     moveWalletToGroup(index: number, groupId: string): void {
          this.walletManagerService.setWalletGroup(index, groupId || undefined);
          this.groupManagementIndex.set(null);
          this.issuerManagementIndex.set(null);
          this.issuerCurrencyInput = '';
          this.expandedWallets.update(set => {
               const newSet = new Set(set);
               newSet.delete(index);
               return newSet;
          });
          this.cdr.detectChanges();
     }

     toggleGroup(section: WalletGroupSection): void {
          if (!section.group) return;
          this.walletManagerService.setGroupCollapsed(section.group.id, !section.collapsed);
     }

     moveWalletGroup(groupId: string, direction: 'up' | 'down'): void {
          this.walletManagerService.moveGroup(groupId, direction);
     }

     async generateNewAccount() {
          if (this.walletsStoreService.buttonLoading().generateNewWalletFromSeed) return;

          const loadingDialog = this.dialogService.openLoading(
               'Generating wallet',
               'Creating and funding the new wallet. Please wait...'
          );

          this.walletsStoreService.updateField('buttonLoading', state => ({
               ...state,
               generateNewWalletFromSeed: true,
          }));

          await this.withPerf('generateNewAccount', async () => {
               this.txUiService.clearTxResultsHash();
               this.txUiService.resetCurrentStepToIdle();

               try {
                    await this.generateAndAddWallet();
               } catch (error: any) {
                    console.error('Generate account failed', error);
                    const message = error.message || 'Wallet generation failed';
                    this.txUiService.setWalletOperationFailure('created', message);
                    this.toastService.error(message, AppConstants.TOAST.ERROR);
               } finally {
                    this.txUiService.resetCurrentStepToIdle();
                    this.walletsStoreService.updateField('buttonLoading', state => ({
                         ...state,
                         generateNewWalletFromSeed: false,
                    }));

                    loadingDialog.close();
                    this.cdr.detectChanges();
               }
          });
     }

     async generateNewAccounts() {
          if (this.walletsStoreService.buttonLoading().generateNewWalletFromSeed) return;

          const parsedCount = Number(this.walletGenerationCount);
          const count = Number.isFinite(parsedCount) ? Math.min(5, Math.max(1, Math.trunc(parsedCount))) : 1;
          this.walletGenerationCount = count;

          const loadingDialog = this.dialogService.openLoading(
               `Generating ${count} wallet${count === 1 ? '' : 's'}`,
               `Creating and funding ${count} wallet${count === 1 ? '' : 's'}. Please wait...`
          );

          this.walletsStoreService.updateField('buttonLoading', state => ({
               ...state,
               generateNewWalletFromSeed: true,
          }));

          await this.withPerf('generateNewAccounts', async () => {
               this.txUiService.clearTxResultsHash();
               this.txUiService.resetCurrentStepToIdle();
               let successful = 0;

               for (let i = 0; i < count; i++) {
                    if (await this.generateAndAddWallet(false)) {
                         successful++;
                    }
               }

               if (successful === count) {
                    this.toastService.success(
                         `Generated ${count} wallet${count === 1 ? '' : 's'} successfully!`,
                         AppConstants.TOAST.SUCCESS,
                         false
                    );
               } else if (successful > 0) {
                    this.toastService.success(
                         `Generated ${successful} of ${count} wallets successfully.`,
                         AppConstants.TOAST.SUCCESS,
                         false
                    );
               }

               this.txUiService.resetCurrentStepToIdle();
               this.walletsStoreService.updateField('buttonLoading', state => ({
                    ...state,
                    generateNewWalletFromSeed: false,
               }));
               this.walletGenerationCount = 1;
               loadingDialog.close();
               this.cdr.detectChanges();
          });
     }

     private async generateAndAddWallet(showIndividualSuccess = true): Promise<boolean> {
          try {
               this.txUiService.currentStep.set('waiting_for_wallet_creation');

               const newWallet = await this.walletGenerator.generateWallet(
                    'familySeed',
                    this.environment(),
                    this.walletsStoreService.encryptionType()
               );

               const client = await this.xrplService.getClient();
               await this.walletDataService.refreshWallets(client, [newWallet.address]);

               const generatedAddress = newWallet.address || newWallet.classicAddress || newWallet.wallet?.classicAddress;
               const generatedIndex = this.walletManagerService.wallets().findIndex(wallet =>
                    wallet.address === generatedAddress || wallet.classicAddress === generatedAddress
               );

               if (generatedIndex >= 0) {
                    this.walletManagerService.setSelectedIndex(generatedIndex);
                    this.selectedWalletIndex = generatedIndex;
                    this.isWalletPanelExpanded.set(true);
                    this.expandedWallets.update(set => {
                         const newSet = new Set(set);
                         newSet.add(generatedIndex);
                         return newSet;
                    });

                    const generatedWallet = this.walletManagerService.wallets()[generatedIndex];
                    if (generatedWallet?.groupId) {
                         this.walletManagerService.setGroupCollapsed(generatedWallet.groupId, false);
                    }
               }

               this.updateCurrentWallet();
               this.walletGenerated.emit(this.currentWallet);
               this.txUiService.setWalletOperationResult(newWallet, 'created');
               if (showIndividualSuccess) {
                    this.toastService.success(
                         `Generated ${newWallet.address || newWallet.wallet?.classicAddress} wallet successfully!`,
                         AppConstants.TOAST.SUCCESS,
                         false
                    );
               }
               return true;
          } catch (error: any) {
               console.error('Generate account failed', error);
               const message = error.message || 'Wallet generation failed';
               this.txUiService.setWalletOperationFailure?.('created', message);
               this.toastService.error(message, AppConstants.TOAST.ERROR);
               return false;
          }
     }

     drop(event: CdkDragDrop<WalletDisplayItem[]>) {
          if (event.previousIndex === event.currentIndex) return;

          const previousSelectedWallet = this.wallets[this.selectedWalletIndex];
          const expandedAddresses = new Set(this.wallets.filter((_, index) => this.isWalletExpanded(index)).map(wallet => wallet.address));
          const reorderedItems = [...event.container.data];
          moveItemInArray(reorderedItems, event.previousIndex, event.currentIndex);

          const visibleIndices = event.container.data.map(item => item.index).sort((a, b) => a - b);
          const nextWallets = [...this.wallets];
          reorderedItems.forEach((item, index) => {
               nextWallets[visibleIndices[index]] = item.wallet;
          });

          // Sync with service
          this.walletManagerService.setWallets(nextWallets);
          this.wallets = nextWallets;
          this.selectedWalletIndex = previousSelectedWallet ? nextWallets.findIndex(wallet => wallet.address === previousSelectedWallet.address) : 0;
          this.walletManagerService.setSelectedIndex(this.selectedWalletIndex);

          this.updateCurrentWallet();
          this.walletSelected.emit(this.currentWallet);

          this.expandedWallets.set(new Set(nextWallets.flatMap((wallet, index) => (expandedAddresses.has(wallet.address) ? [index] : []))));

          // Force change detection
          this.cdr.detectChanges();
     }

     toggleWalletExpansion(index: number): void {
          this.expandedWallets.update(set => {
               const newSet = new Set(set);
               if (newSet.has(index)) {
                    newSet.delete(index);
               } else {
                    newSet.add(index);
               }
               return newSet;
          });
          this.cdr.detectChanges();
     }

     isWalletExpanded(index: number): boolean {
          return this.expandedWallets().has(index);
     }

     collapseAllWallets(): void {
          this.expandedWallets.set(new Set());
          this.cdr.detectChanges();
     }

     handleWalletHeaderClick(event: MouseEvent, index: number) {
          const target = event.target as HTMLElement;

          // Prevent expansion when clicking on interactive elements
          if (target.closest('button') || target.closest('input') || target.closest('select') || target.closest('[cdkDragHandle]')) {
               return;
          }

          if (!this.editingIndex(index)) {
               this.toggleWalletExpansion(index);
          }
     }

     readonly areAllCollapsed = computed(() => {
          if (this.wallets.length === 0) return true;
          return this.wallets.every((_, i) => !this.isWalletExpanded(i));
     });

     setWalletSearch(event: Event): void {
          this.walletSearch.set((event.target as HTMLInputElement).value);
     }

     toggleAllWallets(): void {
          const expandAll = this.areAllCollapsed();
          this.walletManagerService.groups().forEach(group => {
               const collapsed = !expandAll;
               if (group.collapsed !== collapsed) this.walletManagerService.setGroupCollapsed(group.id, collapsed);
          });

          if (expandAll) {
               this.expandedWallets.set(new Set(this.wallets.map((_, i) => i)));
          } else {
               this.expandedWallets.set(new Set());
          }
          this.cdr.detectChanges();
     }

     toggleMainWalletPanel(): void {
          this.isWalletPanelExpanded.update(v => !v);
          if (!this.isWalletPanelExpanded()) {
               this.collapseAllWallets();
          }
     }
}
