import { Wallet } from '../../../services/wallets/manager/wallet-manager.service';
import { AccountConfiguratorState } from '../../account-configurator/constants/account-configurator.types';
import { XrplTxOptionsState } from '../../shared/stores/xrpl-tx-options.store';
import * as xrpl from 'xrpl';
import { MptState } from '../../../services/mpt/mpt-store/mpt-store.service';

export type FirewallActionTypes = 'createFirewall' | 'authorizeFirewall' | 'unauthorizeFirewall' | 'updateFirewall' | 'destroyFirewall';
export type FirewallConfigTxDisplayType = 'createFirewall' | 'authorizeFirewall' | 'unauthorizeFirewall' | 'updateFirewall' | 'destroyFirewall';

export type FirewallTxType = 'createFirewall' | 'authorizeFirewall' | 'unauthorizeFirewall' | 'updateFirewall' | 'destroyFirewall';
export type FirewallFlagKey = 'canLock' | 'isRequireAuth' | 'canEscrow' | 'canTrade' | 'canTransfer' | 'canClawback' | 'canHoldConfidentialBalance';

// export interface FirewallFlags {
//      canLock: boolean;
//      isRequireAuth: boolean;
//      canEscrow: boolean;
//      canTrade: boolean;
//      canTransfer: boolean;
//      canClawback: boolean;
//      canHoldConfidentialBalance: boolean;
// }

export interface FirewallObject {
     LedgerEntryType: 'FirewallObject';
     Account: string;
     MPTokenIssuanceID: string;
     MPTAmount?: string;
     balance?: string;
     [key: string]: any; // For other properties
}

export interface FirewallTxConfig {
     mpt: MptState;
     account?: AccountConfiguratorState;
     txOptions?: XrplTxOptionsState;
     wallet: Wallet;
     preFetchedEnv?: {
          client: xrpl.Client;
          accountInfo: any;
          accountObjects?: any;
          fee: string;
          currentLedger: number;
          ledgerInfo: any;
          wallet?: any;
     };
     extra?: Record<string, any>;
}
