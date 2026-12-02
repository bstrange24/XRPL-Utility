import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { StorageService } from '../../shared/local-storage/storage.service';
import { NetworkService } from '../../utils/network/network-service';

export interface Wallet {
     name?: string;
     groupId?: string;
     classicAddress: string;
     address: string;
     seed: string;
     mnemonic?: string;
     secretNumbers?: string;
     balance?: string;
     ownerCount?: string;
     xrpReserves?: string;
     sponsorshipReserve?: string;
     spendableXrp?: string;
     showSecret?: boolean;
     lastUpdated?: any;
     isIssuer?: boolean;
     publicKey?: string;
     algorithm?: 'ed25519' | 'secp256k1';
     encryptionAlgorithm?: string;
}

export interface WalletGroup {
     id: string;
     name: string;
     collapsed: boolean;
}

@Injectable({
     providedIn: 'root',
})
export class WalletManagerService {
     // Internal writable signals
     private readonly storageService = inject(StorageService);
     private readonly networkService = inject(NetworkService);

     private readonly _wallets = signal<Wallet[]>([]);
     private readonly _groups = signal<WalletGroup[]>([]);
     private readonly _selectedIndex = signal<number>(0);
     private readonly currentNetwork = signal<string>('devnet');

     // Public readonly API
     readonly wallets = this._wallets.asReadonly();
     readonly groups = this._groups.asReadonly();
     readonly selectedIndex = this._selectedIndex.asReadonly();
     readonly hasWallets = computed(() => this._wallets().length > 0);

     readonly currentWallet = computed(() => {
          const idx = this.selectedIndex();
          const list = this.wallets();
          return idx >= 0 && idx < list.length ? list[idx] : ({} as Wallet);
     });

     // Computed values
     readonly walletVm = computed(() => {
          const wallet = this.getSelectedWallet();

          if (!wallet) {
               return {
                    wallet: null,
                    address: '',
                    name: '',
                    hasWallet: false,
               };
          }

          return {
               wallet,
               address: wallet.address,
               name: wallet.name,
               hasWallet: true,
          };
     });

     private editingIndex: number | null = null;

     constructor() {
          // Initialize network
          const net = this.storageService.getNet();
          this.currentNetwork.set(net?.environment || 'devnet');

          // Load wallets for initial network
          this.loadFromStorage();

          // React to network changes using effect
          effect(() => {
               const network = this.networkService.networkChanged();
               if (network) {
                    console.log('Network changed to:', network);
                    this.currentNetwork.set(network);
                    this.loadFromStorage();
               }
          });
     }

     private loadFromStorage(): void {
          console.log('loadFromStorage called for network:', this.currentNetwork());
          const key = `wallets_${this.currentNetwork()}`;
          const stored = this.storageService.get(key);
          const groupsKey = `walletGroups_${this.currentNetwork()}`;
          const storedGroups = this.storageService.get(groupsKey);

          let groups: WalletGroup[] = [];
          if (storedGroups) {
               try {
                    const parsedGroups = JSON.parse(storedGroups);
                    groups = Array.isArray(parsedGroups)
                         ? parsedGroups
                                .filter((group): group is WalletGroup => typeof group?.id === 'string' && typeof group?.name === 'string')
                                .map(group => ({ id: group.id, name: group.name, collapsed: Boolean(group.collapsed) }))
                         : [];
               } catch (e) {
                    console.error('Failed to parse wallet groups from storage', e);
               }
          }
          this._groups.set(groups);

          let wallets: Wallet[] = [];

          if (stored) {
               try {
                    const parsed = JSON.parse(stored);
                    wallets = Array.isArray(parsed) ? parsed : [];
               } catch (e) {
                    console.error('Failed to parse wallets from storage', e);
                    wallets = [];
               }
          }

          this._wallets.set(wallets);
          console.log('wallets updated:', wallets.length, 'wallets');

          // Load persisted selected index for this network
          const selectedKey = `selectedIndex_${this.currentNetwork()}`;
          const storedIndex = this.storageService.get(selectedKey);

          if (storedIndex === null) {
               this._selectedIndex.set(0);
          } else {
               const index = Number.parseInt(storedIndex, 10);
               if (!Number.isNaN(index) && index >= 0 && index < wallets.length) {
                    this._selectedIndex.set(index);
               } else {
                    this._selectedIndex.set(0);
               }
          }
     }

     private saveToStorage(wallets: Wallet[]): void {
          const key = `wallets_${this.currentNetwork()}`;
          this.storageService.set(key, JSON.stringify(wallets));
     }

     private saveGroupsToStorage(groups: WalletGroup[]): void {
          const key = `walletGroups_${this.currentNetwork()}`;
          this.storageService.set(key, JSON.stringify(groups));
     }

     addGroup(name: string): boolean {
          const normalizedName = name.trim();
          if (!normalizedName || this._groups().some(group => group.name.toLowerCase() === normalizedName.toLowerCase())) {
               return false;
          }

          const group: WalletGroup = {
               id: `group-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
               name: normalizedName,
               collapsed: false,
          };
          const groups = [...this._groups(), group];
          this._groups.set(groups);
          this.saveGroupsToStorage(groups);
          return true;
     }

     renameGroup(groupId: string, name: string): boolean {
          const normalizedName = name.trim();
          const groups = this._groups();
          if (!normalizedName || !groups.some(group => group.id === groupId) || groups.some(group => group.id !== groupId && group.name.toLowerCase() === normalizedName.toLowerCase())) {
               return false;
          }

          const updatedGroups = groups.map(group => (group.id === groupId ? { ...group, name: normalizedName } : group));
          this._groups.set(updatedGroups);
          this.saveGroupsToStorage(updatedGroups);
          return true;
     }

     setWalletGroup(index: number, groupId?: string): void {
          if (index < 0 || index >= this._wallets().length) return;
          if (groupId && !this._groups().some(group => group.id === groupId)) return;

          this.updateWallet(index, { groupId: groupId || undefined });
     }

     setGroupCollapsed(groupId: string, collapsed: boolean): void {
          const groups = this._groups().map(group => (group.id === groupId ? { ...group, collapsed } : group));
          this._groups.set(groups);
          this.saveGroupsToStorage(groups);
     }

     moveGroup(groupId: string, direction: 'up' | 'down'): void {
          const groups = [...this._groups()];
          const index = groups.findIndex(group => group.id === groupId);
          const nextIndex = index + (direction === 'up' ? -1 : 1);
          if (index < 0 || nextIndex < 0 || nextIndex >= groups.length) return;

          [groups[index], groups[nextIndex]] = [groups[nextIndex], groups[index]];
          this._groups.set(groups);
          this.saveGroupsToStorage(groups);
     }

     deleteGroup(groupId: string): void {
          if (!this._groups().some(group => group.id === groupId)) return;

          const groups = this._groups().filter(group => group.id !== groupId);
          this._groups.set(groups);
          this.saveGroupsToStorage(groups);

          const wallets = this._wallets().map(wallet => {
               if (wallet.groupId !== groupId) return wallet;
               const ungroupedWallet = { ...wallet };
               delete ungroupedWallet.groupId;
               return ungroupedWallet;
          });
          this._wallets.set(wallets);
          this.saveToStorage(wallets);
     }

     // Public mutation methods
     updateWallets(wallets: Wallet[]): void {
          this._wallets.set(wallets);
          this.saveToStorage(wallets);
     }

     addWallet(wallet: Wallet): void {
          this._wallets.update(current => [...current, wallet]);
          this.saveToStorage(this._wallets());
     }

     updateWallet(index: number, updates: Partial<Wallet>): void {
          this._wallets.update(wallets => wallets.map((w, i) => (i === index ? { ...w, ...updates } : w)));
          this.saveToStorage(this._wallets());
     }

     updateWalletByAddress(address: string, updates: Partial<Wallet>): void {
          this._wallets.update(wallets =>
               wallets.map(w => {
                    const addr = w.classicAddress || w.address;
                    return addr === address ? { ...w, ...updates } : w;
               })
          );
          this.saveToStorage(this._wallets());
     }

     setWallets(wallets: Wallet[]): void {
          this.updateWallets(wallets);
     }

     deleteWallet(index: number): void {
          const wallet = this._wallets()[index];
          this._wallets.update(current => current.filter((_, i) => i !== index));
          this.saveToStorage(this._wallets());

          this.removeAddressFromDestinations(wallet.address);

          // Adjust selected index if needed
          if (this._selectedIndex() >= this._wallets().length) {
               this.setSelectedIndex(Math.max(0, this._wallets().length - 1));
          }
     }

     private removeAddressFromDestinations(address: string): void {
          const destinations = this.storageService.get('destinations') || [];
          const updated = destinations.filter((d: { address: string }) => d.address !== address);
          this.storageService.set('destinations', updated);
     }

     clearWallets(): void {
          this._wallets.set([]);
          this.saveToStorage([]);
          this.setSelectedIndex(0);
     }

     // Editing logic
     startEdit(index: number) {
          this.editingIndex = index;
     }

     saveEdit(newName: string) {
          if (this.editingIndex === null) return;

          const index = this.editingIndex;
          const finalName = newName.trim() || `Wallet ${index + 1}`;

          this._wallets.update(wallets => wallets.map((w, i) => (i === index ? { ...w, name: finalName } : w)));
          this.saveToStorage(this._wallets());

          this.resetEdit();
     }

     cancelEdit() {
          this.resetEdit();
     }

     private resetEdit() {
          this.editingIndex = null;
     }

     isEditing(index: number): boolean {
          return this.editingIndex === index;
     }

     // Selection
     setSelectedIndex(index: number): void {
          this._selectedIndex.set(index);
          const selectedKey = `selectedIndex_${this.currentNetwork()}`;
          this.storageService.set(selectedKey, index.toString());
     }

     getSelectedIndex(): number {
          return this._selectedIndex();
     }

     getSelectedWallet(): Wallet | null {
          const wallets = this._wallets();
          const index = this._selectedIndex();
          if (!wallets.length || index < 0 || index >= wallets.length) {
               return null;
          }
          return wallets[index];
     }

     readonly selectedWallet = computed(() => {
          const idx = this.selectedIndex(); // signal — tracked
          return this.wallets()[idx] ?? null; // signal — tracked
     });

     // Utility
     getDestinationFromDisplay(displayString: string, destinations: any) {
          const match = new RegExp(/\((.+)\)/).exec(displayString);
          if (!match) return null;

          const shortAddr = match[1];
          for (const dest of destinations) {
               const full = dest.address;
               const first = full.slice(0, 6);
               const last = full.slice(-6);
               if (shortAddr === `${first}...${last}`) {
                    return dest;
               }
          }
          return null;
     }

     ensureWalletSelected(): boolean {
          if (!this.hasWallets() || this.getSelectedIndex() < 0) {
               console.warn('No wallets have been selected. Possibly no wallets are in the app right now.');
               return false;
          }
          return true;
     }
}
