import * as xrpl from 'xrpl';

import { DelegateState } from '../../../services/delegate/delegate-store/delegate-store.service';
import { Wallet } from '../../../services/wallets/manager/wallet-manager.service';
import { AccountConfiguratorState } from '../../account-configurator/constants/account-configurator.types';
import { XrplTxOptionsState } from '../../shared/stores/xrpl-tx-options.store';

export type DelegateActionTypes = 'delegateCreate' | 'delegateClear';
export type DelegateConfigTxDisplayType = 'delegateCreate' | 'delegateClear';

export type DelegateTxType = 'delegateCreate' | 'delegateClear';
export type DelegatePermissionCategory = 'trustline' | 'accountSettings' | 'payment' | 'mpts' | 'confidentialMpt' | 'other';

export interface XRPLPermissionEntry {
     Permission: {
          PermissionValue: string;
     };
}

export interface XRPLDelegate {
     LedgerEntryType: 'Delegate';
     name?: string;
     Account?: string;
     Authorize?: string;
     Flags?: number;
     PreviousTxnID?: string;
     PreviousTxnLgrSeq?: number;
     index: string;
     Permissions: XRPLPermissionEntry[];
}

export interface DelegateAction {
     id: number;
     key: string;
     txType: string;
     description: string;
}

export interface DelegatePermissionSection {
     key: DelegatePermissionCategory;
     label: string;
     description: string;
     actions: DelegateAction[];
}

export interface DelegateTxConfig {
     delegate: DelegateState;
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
