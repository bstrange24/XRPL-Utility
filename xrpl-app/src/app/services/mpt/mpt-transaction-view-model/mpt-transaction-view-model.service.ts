import { computed, inject, Injectable, signal } from '@angular/core';
import { MptActionTypes } from '../../../components/mpt/constants/mpt.types';
import { ChecksStoreService } from '../../checks/checks-store/checks-store.service';
import { CheckUtilService } from '../../checks/checks-util/check-util.service';
import { CurrencyStoreService } from '../../currency/currency-store/currency-store.service';
import { TransactionUiService } from '../../transaction-ui/transaction-ui.service';
import { TrustlineCurrencyService } from '../../trustlines/trustline-currency/trustline-currency.service';
import { TrustlineStoreService } from '../../trustlines/trustline-store/trustline-store.service';
import { UtilsService } from '../../utils/util-service/utils.service';
import { WalletManagerService } from '../../wallets/manager/wallet-manager.service';
import { MptUtilService } from '../mpt-util/mpt-util.service';
import { MptStoreService } from '../mpt-store/mpt-store.service';
import * as xrpl from 'xrpl';

@Injectable({
     providedIn: 'root',
})
export class MptTransactionViewModelService {
     public readonly checksStoreService = inject(ChecksStoreService);
     public readonly checkUtilService = inject(CheckUtilService);
     public readonly utilsService = inject(UtilsService);
     public readonly walletManagerService = inject(WalletManagerService);
     public readonly txUiService = inject(TransactionUiService);
     public readonly trustlineCurrencyService = inject(TrustlineCurrencyService);
     public readonly currencyStoreService = inject(CurrencyStoreService);
     public readonly trustlineStoreService = inject(TrustlineStoreService);
     public readonly mptUtilService = inject(MptUtilService);
     public readonly mptStoreService = inject(MptStoreService);

     readonly activeTab = signal<MptActionTypes>('createMpt');
     readonly nonIssuerMptSelection = signal<{ id?: string; mpt_issuance_id?: string; Issuer?: string | null } | null>(null);

     /** Memoize decoded MPT metadata by issuance ID to avoid repeated decoding. */
     private readonly _metadataCache = new Map<string, any>();
     private static readonly MAX_CACHE_SIZE = 50;

     private _decodeMetadata(mpt: any): any {
          const key = mpt.mpt_issuance_id || mpt.id || '';

          // Return from cache if exists
          if (this._metadataCache.has(key)) return this._metadataCache.get(key);

          let decoded: any;
          try {
               if (mpt.MPTokenMetadata) {
                    decoded = xrpl.decodeMPTokenMetadata(mpt.MPTokenMetadata);
               }
          } catch {
               // leave decoded undefined
          }

          // Implement LRU-like cleanup
          if (this._metadataCache.size >= MptTransactionViewModelService.MAX_CACHE_SIZE) {
               const firstKey = this._metadataCache.keys().next().value;
               if (firstKey !== undefined) {
                    this._metadataCache.delete(firstKey);
               }
          }

          this._metadataCache.set(key, decoded);
          return decoded;
     }

     clearMetadataCache(): void {
          this._metadataCache.clear();
     }

     private normalizeMaxAmount(value: unknown): string {
          if (value === undefined || value === null || value === '') {
               return 'Not set';
          }

          const normalized = String(value).trim();
          if (!normalized) {
               return 'Not set';
          }

          const lowered = normalized.toLowerCase();
          if (lowered === 'not set' || lowered === 'notset' || lowered === 'n/a' || lowered === 'null') {
               return 'Not set';
          }

          return normalized;
     }

     loadXls89Template() {
          this.mptStoreService.setField('metaData', JSON.stringify(this.mptStoreService.XLS89_TEMPLATE, null, 2));
     }

     infoData = computed(() => {
          const wallet = this.walletManagerService.getSelectedWallet();
          if (!wallet?.address) return null;

          const walletName = wallet.name || wallet.address.slice(0, 10) + '...';
          const explorerBase = this.txUiService.explorerUrl();
          const address = wallet.address;

          const mpts = this.mptStoreService.existingMpts();
          const count = mpts.length;

          const links = count > 0 ? `<a href="${explorerBase}account/${address}/mpts/owned" target="_blank" rel="noopener noreferrer" class="xrpl-win-link">View MPTs</a>` : '';

          const mptsToShow = mpts.map(m => {
               const decodedMetadata = this._decodeMetadata(m);

               const rawAmount = m.amount || m.MPTAmount || m.OutstandingAmount || '0';
               const rawOutstanding = m.OutstandingAmount || '0';
               const rawMaxAmount = this.normalizeMaxAmount(m.MaximumAmount);

               // AssetScale should now be properly set on both holdings and issuances
               const assetScale = m.AssetScale ?? 0;

               const formattedAmount = this.mptUtilService.formatMptAmount(rawAmount, assetScale);
               const formattedOutstanding = this.mptUtilService.formatMptAmount(rawOutstanding, assetScale);
               const formattedMaxAmount = this.mptUtilService.formatMptAmount(rawMaxAmount, assetScale);
               const maxAmountDisplay = rawMaxAmount === 'Not set' ? 'No max set' : rawMaxAmount;
               const isVaultMpt = Boolean(m.isVaultMpt);

               return {
                    mpt_issuance_id: m.mpt_issuance_id || 'Unknown issuance ID',
                    id: m.id || 'Unknown record ID',
                    amount: m.amount,
                    formattedAmount,
                    formattedOutstanding,
                    formattedMaxAmount,
                    maxAmountDisplay,
                    isHolder: m.isHolder,
                    isVaultMpt,
                    maxAmount: rawMaxAmount,
                    assetScale: assetScale, // This will now be correct for holders
                    outstanding: m.OutstandingAmount,
                    transferFee: m.TransferFee,
                    flags: this.mptUtilService.decodeMptFlagsForUi(m.Flags || 0),
                    holderFlags: m.holderFlags ?? 0,
                    Issuer: m.Issuer,

                    ticker: decodedMetadata?.ticker ? decodedMetadata?.ticker : 'N/A',
                    usefulLinks: (decodedMetadata?.uris || []).map((link: { uri: any; u: any; title: any; t: any; c: any; category: any }) => ({
                         uri: link.uri || link.u || '',
                         title: link.title || link.t || link.c || 'Link',
                         category: link.category || '',
                    })),

                    linkHtml:
                         (decodedMetadata?.uris || []).length > 0
                              ? (decodedMetadata?.uris || [])
                                     .map(
                                          (link: { u: any; t: any; c: any }) => `
                         <a href="${link.u}" target="_blank" rel="noopener noreferrer" class="mpt-link">${link.t || link.c || 'Link'}</a>`
                                     )
                                     .join(' • ')
                              : 'No links provided',

                    MPTokenMetadataFull: JSON.stringify(decodedMetadata, null, '\t'),
               };
          });

          return {
               walletName,
               walletAddress: address,
               mptCount: count,
               mptsToShow,
               links,
          };
     });

     mptItems = computed(() => {
          return this.mptStoreService.existingMpts().map(m => {
               const assetScale = m.AssetScale ?? 0;

               // Get the appropriate amount based on the entry type
               let rawAmount: string;
               let displayType: string;

               if (m.LedgerEntryType === 'MPToken') {
                    // Holder: use their balance
                    rawAmount = m.MPTAmount || '0';
                    displayType = 'held';
               } else {
                    // Issuer: show OutstandingAmount (tokens issued so far)
                    // If OutstandingAmount is 0, it means no tokens have been issued yet
                    rawAmount = m.OutstandingAmount || m.MPTAmount || '0';
                    displayType = 'issued';
               }

               const formatted = this.mptUtilService.formatMptAmount(rawAmount, assetScale);
               const badgeTone: 'green' | 'blue' = displayType === 'held' ? 'green' : 'blue';

               return {
                    id: m.mpt_issuance_id || m.id,
                    display: `MPT • ${formatted} ${displayType}`,
                    secondary: (m.mpt_issuance_id || m.id || '').slice(0, 15) + '...' + (m.mpt_issuance_id || m.id || '').slice(-10),
                    title: 'MPT',
                    icon: 'coins',
                    badge: `${formatted} ${displayType}`,
                    badgeTone,
                    detailFields: [
                         { label: 'MPT Issuance ID', value: m.mpt_issuance_id || m.id },
                    ],
               };
          });
     });

     issuerMptItems = computed(() => {
          const wallet = this.walletManagerService.getSelectedWallet();
          const walletAddress = wallet?.classicAddress || wallet?.address;
          if (!walletAddress) return [];

          const ownedIssuanceIds = new Set(
               this.mptStoreService
                    .existingMpts()
                    .filter(m => m.Issuer === walletAddress)
                    .map(m => m.mpt_issuance_id || m.id)
                    .filter((id): id is string => !!id)
          );

          return this.mptItems().filter(item => ownedIssuanceIds.has(item.id));
     });

     destroyMptItems = computed(() => this.issuerMptItems());
     updateMptItems = computed(() => this.issuerMptItems());

     selectedIssuerMptItem = computed(() => {
          const id = this.mptStoreService.mptIssuanceId();
          if (!id) return null;
          return this.issuerMptItems().find(item => item.id === id) || null;
     });

     isMptIssuedBySelectedWallet(mpt: { Issuer?: string | null } | null | undefined): boolean {
          const wallet = this.walletManagerService.getSelectedWallet();
          const walletAddress = wallet?.classicAddress || wallet?.address;
          return !!walletAddress && mpt?.Issuer === walletAddress;
     }

     selectedDestroyMptItem = computed(() => {
          const id = this.mptStoreService.mptIssuanceId();
          if (!id) return null;
          return this.destroyMptItems().find(item => item.id === id) || null;
     });

     selectedMptItem = computed(() => {
          const id = this.mptStoreService.mptIssuanceId();
          if (!id) return null;
          return this.mptItems().find((i: { id: string }) => i.id === id) || null;
     });

     metadataByteLength = computed(() => {
          const meta = this.mptStoreService.metaData().trim();
          if (!meta) return 0;

          try {
               // Convert to hex (same as xrpl.convertStringToHex does)
               const hex = xrpl.convertStringToHex(meta);
               return hex.length / 2; // hex string: 2 chars = 1 byte
          } catch {
               return 0;
          }
     });

     metadataIsValid = computed(() => {
          return this.metadataByteLength() <= 1024;
     });
}
