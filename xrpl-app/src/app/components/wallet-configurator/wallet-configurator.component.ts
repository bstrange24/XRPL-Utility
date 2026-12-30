import { Component, OnDestroy, OnInit, ViewChild, inject, computed, signal, ChangeDetectionStrategy } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { OverlayModule } from '@angular/cdk/overlay';
import * as xrpl from 'xrpl';
import { AppConstants } from '../../core/app.constants';
import { StorageService } from '../../services/shared/local-storage/storage.service';
import { TransactionUiService } from '../../services/transaction-ui/transaction-ui.service';
import { DownloadUtilService } from '../../services/utils/download-util/download-util.service';
import { CopyUtilService } from '../../services/utils/copy-util/copy-util.service';
import { WalletManagerService, Wallet } from '../../services/wallets/manager/wallet-manager.service';
import { ToastService } from '../../services/utils/toast/toast.service';
import { XrplCacheService } from '../../services/xrpl-cache/xrpl-cache.service';
import { TransactionPreviewComponent } from '../shared/transaction-preview/transaction-preview.component';
import { WalletDataService } from '../../services/wallets/refresh-wallet/refresh-wallets.service';
import { TxEnvironmentService } from '../../services/transaction-environment/tx-environment.service';
import { WalletDestinationBase } from '../../services/wallets/walletDestinationBase';
import { TransactionDropdownService } from '../../services/transaction-dropdown/transaction-dropdown.service';
import { ActivatedRoute } from '@angular/router';
import { AcccountDataService } from '../../services/account-data/acccount-data.service';
import { WalletsStoreService } from '../../services/wallets/wallets-store/wallets-store.service';
import { WALLET_GENERATOR_TAB_META, WALLET_GENERATOR_TABS } from './constants/wallet-generator.ui';
import { WALLET_GENERATOR_TAB } from './constants/wallet-generator.constants';
import { WalletGeneratorActionTypes } from './constants/wallet-generator.types';
import { WalletsViewModelService } from '../../services/wallets/wallets-view-model/wallets-view-model.service';
import { WarningMessageComponent } from '../shared/ui-components/warning-message/warning-message.component';
import { ExecutionTimeDisplayComponent } from '../shared/ui-components/execution-time/execution-time.component';
import { WalletGeneratorRequirementsInfoComponent } from './ui-components/wallet-generator-requirements-info/wallet-generator-requirements-info.component';
import { WalletDeriveSeedComponent } from './tab/wallet-derive-seed/wallet-derive-seed.component';
import { WalletDeriveMnemonicComponent } from './tab/wallet-derive-mnemonic/wallet-derive-mnemonic.component';
import { WalletDeriveSecretNumbersComponent } from './tab/wallet-derive-secret-numbers/wallet-derive-secret-numbers.component';
import { WalletRemoveCustomWalletComponent } from './tab/wallet-remove-custom-wallet/wallet-remove-custom-wallet.component';
import { WalletGenerateComponent } from './tab/wallet-generate/wallet-generate.component';
import { ConnectionGuardService } from '../../services/shared/connection-guard/connection-guard.service';
import { WalletConfiguratorOrchestratorService } from '../../services/wallets/wallet-configurator-orchestrator/wallet-configurator-orchestrator.service';
import { RightPanelService } from '../../services/utils/right-panel/right-panel.service';
import { ButtonTooltipComponent } from '../shared/button-tooltip/button-tooltip.component';
import { ErrorMessageComponent } from '../shared/ui-components/error-message/error-message.component';

@Component({
     selector: 'app-wallet-configurator',
     standalone: true,
     imports: [A11yModule, CommonModule, FormsModule, LucideAngularModule, OverlayModule, TransactionPreviewComponent, ExecutionTimeDisplayComponent, WarningMessageComponent, ButtonTooltipComponent, ErrorMessageComponent, WalletDeriveSeedComponent, WalletDeriveMnemonicComponent, WalletDeriveSecretNumbersComponent, WalletRemoveCustomWalletComponent, WalletGenerateComponent],
     templateUrl: './wallet-configurator.component.html',
     changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WalletConfiguratorComponent extends WalletDestinationBase implements OnInit, OnDestroy {
     @ViewChild(WalletDeriveSeedComponent) walletDeriveSeed?: WalletDeriveSeedComponent;
     @ViewChild(WalletDeriveMnemonicComponent) walletDeriveMnemonic?: WalletDeriveMnemonicComponent;
     @ViewChild(WalletDeriveSecretNumbersComponent) walletDeriveSecretNumbers?: WalletDeriveSecretNumbersComponent;
     @ViewChild(WalletRemoveCustomWalletComponent) walletRemoveCustomWallet?: WalletRemoveCustomWalletComponent;
     public readonly connectionGuard = inject(ConnectionGuardService);
     public readonly walletManagerService = inject(WalletManagerService);
     protected override readonly xrplCache = inject(XrplCacheService);
     public readonly downloadUtilService = inject(DownloadUtilService);
     public readonly walletsStoreService = inject(WalletsStoreService);
     public readonly walletsViewModelService = inject(WalletsViewModelService);
     public readonly walletConfiguratorOrchestrator = inject(WalletConfiguratorOrchestratorService);
     private rightPanelService = inject(RightPanelService);
     menuTabs = WALLET_GENERATOR_TABS;
     tabMeta = WALLET_GENERATOR_TAB_META;

     customDestinations = signal<{ name?: string; address: string }[]>([]);
     destinations = computed(() => [...this.customDestinations()]);
     selectedWordCount = signal<string>('24');
     readonly walletDrawerOpen = signal(false);
     private walletReturnFocus: HTMLElement | null = null;
     private walletBodyOverflow: string | null = null;

     async onWordCountChange(event: Event) {
          this.selectedWordCount.set((event.target as HTMLInputElement).value);
          console.log('selectedWordCount: ', this.selectedWordCount());
     }

     constructor(walletManager: WalletManagerService, transactionUiService: TransactionUiService, transactionDropdownService: TransactionDropdownService, walletDataService: WalletDataService, txEnvironmentService: TxEnvironmentService, copyUtilService: CopyUtilService, toastService: ToastService, acccountDataService: AcccountDataService, route: ActivatedRoute, storageService: StorageService) {
          super(walletManager, transactionUiService, transactionDropdownService, walletDataService, txEnvironmentService, copyUtilService, toastService, acccountDataService, route, storageService);
          this.transactionDropdownService.setupAutoSelectOnValidTypedAddress(this.destinationSearchQuery, this.selectedDestinationAddress, this.destinationMap);
          this.txUiService.clearAllOptionsAndMessages();
     }

     ngOnInit(): void {
          this.transactionDropdownService.loadCustomDestinations();
          this.walletsStoreService.resetAll();
          this.walletsStoreService.setField('secp256k1_encryption_type', true);

          // Initial setup
          this.setRightPanel();
     }

     ngOnDestroy(): void {
          this.rightPanelService.clearPanel();
          if (typeof document !== 'undefined' && this.walletBodyOverflow !== null) document.body.style.overflow = this.walletBodyOverflow;
     }

     onWalletSelected(wallet: Wallet): void {
          this.selectWallet(wallet);
     }

     selectWallet(wallet: Wallet): void {
          const address = wallet?.address || wallet?.classicAddress;
          if (!address) return;

          const index = this.walletManagerService.wallets().findIndex(item => (item.address || item.classicAddress) === address);
          if (index < 0) return;

          if (this.walletManagerService.selectedIndex() === index) {
               this.currentWallet.set(wallet);
               return;
          }

          this.walletManagerService.setSelectedIndex(index);
          this.currentWallet.set(this.walletManagerService.getSelectedWallet() || wallet);
          this.xrplCache.invalidateAccountCache(address);
          if (this.walletsStoreService.selectedAddress() === address) this.walletsStoreService.setField('selectedAddress', '');
     }

     async setTab(tab: string): Promise<void> {
          if (!WALLET_GENERATOR_TAB.includes(tab as any)) return;
          this.txUiService.clearTxResultsHash();
          this.walletConfiguratorOrchestrator.clearExecutionTime();
          this.walletsViewModelService.activeTab.set(tab as WalletGeneratorActionTypes);
          this.clearInputFields();
          this.walletsStoreService.resetAll();
          this.walletsStoreService.setField('secp256k1_encryption_type', true);
     }

     async openWalletOperation(tab: string): Promise<void> {
          await this.setTab(tab);
          this.txUiService.clearTxResultsHash();
          this.txUiService.clearMessages();
          this.openWalletDrawer();
     }

     openWalletDrawer(): void {
          if (typeof document !== 'undefined' && !this.walletDrawerOpen()) {
               this.walletReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
               this.walletBodyOverflow = document.body.style.overflow;
               document.body.style.overflow = 'hidden';
          }
          this.walletDrawerOpen.set(true);
     }

     closeWalletDrawer(): void {
          this.walletDrawerOpen.set(false);
          if (typeof document !== 'undefined' && this.walletBodyOverflow !== null) {
               document.body.style.overflow = this.walletBodyOverflow;
               this.walletBodyOverflow = null;
          }
          const target = this.walletReturnFocus;
          this.walletReturnFocus = null;
          setTimeout(() => target?.isConnected && target.focus(), 0);
     }

     operationTitle(): string {
          return this.tabMeta[this.walletsViewModelService.activeTab()]?.title || 'Wallet Operation';
     }

     operationDescription(): string {
          return this.tabMeta[this.walletsViewModelService.activeTab()]?.desc || 'Configure this wallet operation.';
     }

     async generateNewAccount(): Promise<void> {
          const result = await this.walletConfiguratorOrchestrator.executeWalletFlow({
               perfLabel: 'generateNewAccount',
               loadingKey: 'generateNewWalletFromSeed',
               walletType: 'familySeed',
               mode: 'generate',
               successMessage: addr => `Generated ${addr} wallet successfully!`,
          });
          if (result.success && result.wallet) {
               await this.refreshWallets(await this.xrplService.getClient(), [result.wallet.address]);
          }
     }

     async deriveWalletFromFamilySeed(): Promise<void> {
          const result = await this.walletConfiguratorOrchestrator.executeWalletFlow({
               perfLabel: 'deriveWalletFromFamilySeed',
               loadingKey: 'deriveWalletFromFamilySeed',
               walletType: 'familySeed',
               mode: 'import',
               input: () => this.walletsStoreService.seed(),
               validate: () => (xrpl.isValidSecret(this.walletsStoreService.seed()) ? null : 'Invalid seed value.'),
               successMessage: addr => `Successfully added ${addr}`,
          });
          if (result.success && result.wallet) {
               await this.refreshWallets(await this.xrplService.getClient(), [result.wallet.address]);
               this.walletsStoreService.setField('seed', '');
               this.walletsStoreService.setField('seedValid', false);
          }
     }

     async generateNewWalletFromMnemonic(): Promise<void> {
          const result = await this.walletConfiguratorOrchestrator.executeWalletFlow({
               perfLabel: 'generateNewWalletFromMnemonic',
               loadingKey: 'generateNewWalletFromMnemonic',
               walletType: 'mnemonic',
               mode: 'generate',
               wordCount: Number.parseInt(this.selectedWordCount()),
               successMessage: addr => `Generated ${addr} wallet from a mnemonic successfully!`,
          });
          if (result.success && result.wallet) {
               await this.refreshWallets(await this.xrplService.getClient(), [result.wallet.address]);
          }
     }

     async deriveWalletFromMnemonic(): Promise<void> {
          const result = await this.walletConfiguratorOrchestrator.executeWalletFlow({
               perfLabel: 'deriveWalletFromMnemonic',
               loadingKey: 'deriveWalletFromMnemonic',
               walletType: 'mnemonic',
               mode: 'import',
               input: () => this.walletsStoreService.mnemonic(),
               validate: () => (this.walletsUtilService.isValidMnemonic(this.walletsStoreService.mnemonic()) ? null : 'Invalid mnemonic value.'),
               successMessage: addr => `Successfully added ${addr}`,
          });
          if (result.success && result.wallet) {
               await this.refreshWallets(await this.xrplService.getClient(), [result.wallet.address]);
               this.walletsStoreService.setField('mnemonic', '');
               this.walletsStoreService.setField('mnemonicValid', false);
          }
     }

     async generateNewWalletFromSecretNumbers(): Promise<void> {
          const result = await this.walletConfiguratorOrchestrator.executeWalletFlow({
               perfLabel: 'generateNewWalletFromSecretNumbers',
               loadingKey: 'generateNewWalletFromSecretNumbers',
               walletType: 'secretNumbers',
               mode: 'generate',
               successMessage: addr => `Generated ${addr} wallet from secret numbers successfully!`,
          });
          if (result.success && result.wallet) {
               await this.refreshWallets(await this.xrplService.getClient(), [result.wallet.address]);
          }
     }

     async deriveWalletFromSecretNumbers(): Promise<void> {
          const result = await this.walletConfiguratorOrchestrator.executeWalletFlow({
               perfLabel: 'deriveWalletFromSecretNumbers',
               loadingKey: 'deriveWalletFromSecretNumbers',
               walletType: 'secretNumbers',
               mode: 'import',
               input: () => this.walletsStoreService.secretNumbers(),
               validate: () => {
                    const converted = this.walletsUtilService.convertSecretNumberStringToArray(this.walletsStoreService.secretNumbers());
                    return this.walletsUtilService.isValidSecret(converted) ? null : 'Invalid Secret Number.';
               },
               successMessage: addr => `Successfully added ${addr}`,
          });
          if (result.success && result.wallet) {
               await this.refreshWallets(await this.xrplService.getClient(), [result.wallet.address]);
               this.walletsStoreService.setField('secretNumbers', '');
          }
     }

     removeCustomWallet(): void {
          const address = this.walletsStoreService.selectedAddress();

          if (!address) {
               this.toastService.error('Please select a custom wallet first', AppConstants.TOAST.ERROR);
               return;
          }

          if (!xrpl.isValidAddress(address)) {
               this.toastService.error('Invalid address selected', AppConstants.TOAST.ERROR);
               return;
          }

          const result = this.walletConfiguratorOrchestrator.removeCustomWallet(address);

          if (!result.success) {
               this.toastService.error(result.error ?? 'Selected wallet not found in custom list', AppConstants.TOAST.ERROR);
               return;
          }

          this.updateDestinations();
          this.walletsStoreService.setField('selectedAddress', '');
     }

     protected async onSelectedWalletIndexChange(): Promise<void> {
          return;
     }

     protected async refreshAccountObject(_env: any): Promise<void> {
          return;
     }

     private setRightPanel(): void {
          this.rightPanelService.setPanel({
               mainComponent: WalletGeneratorRequirementsInfoComponent,
               mainInputs: {
                    activeTab: this.walletsViewModelService.activeTab,
               },
          });
     }

     protected clearInputFields(): void {
          this.walletsStoreService.resetAll();
          this.selectedDestinationAddress.set('');
          this.destinationSearchQuery.set('');
     }

     clearFields(all = true) {
          if (all) {
               this.txUiService.clearMessages();
               this.txUiService.clearWarning();
          }
          this.walletsStoreService.resetAll();
     }
}
