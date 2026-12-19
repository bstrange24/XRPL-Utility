import { Wallet } from '../../../services/wallets/manager/wallet-manager.service';
import { AccountConfiguratorState } from '../../account-configurator/constants/account-configurator.types';
import { XrplTxOptionsState } from '../../shared/stores/xrpl-tx-options.store';
import * as xrpl from 'xrpl';

export type MptActionTypes = 'createMpt' | 'authorizeMpt' | 'sendMpt' | 'lockMpt' | 'updateMpt' | 'clawbackMpt' | 'destroyMpt' | 'confidentialMpt';
export type MptConfigTxDisplayType = 'createMpt' | 'authorizeMpt' | 'sendMpt' | 'lockMpt' | 'updateMpt' | 'clawbackMpt' | 'destroyMpt' | 'confidentialMpt';

export type MptTxType = 'createMpt' | 'authorizeMpt' | 'unauthorizeMpt' | 'sendMpt' | 'lockMpt' | 'unlockMpt' | 'updateMpt' | 'clawbackMpt' | 'destroyMpt';
export type MptFlagKey = 'canLock' | 'isRequireAuth' | 'canEscrow' | 'canTrade' | 'canTransfer' | 'canClawback' | 'canHoldConfidentialBalance';

export interface MptTxState {
     mptIssuanceId: string;
     metaData: string;
     updateMetadataEnabled: boolean;
     updateTransferFeeEnabled: boolean;
     updateCapabilityFlags: number;
     immutableFlags: number;
     issuerEncryptionKey: string;
     auditorEncryptionKey: string;
     authAction: string;
     lockAction: string;
     holderAccount: string;
     destination: string;
     delegatorAddress: string;
     amount: string;
     deliverMinAmount: string;
     useDeliverMin: boolean;
     outstandingMpts: string;
     tokenCount: number;
     assetScale: number;
     transferFee: number;
     assetScaleCache: Map<string, number>;
     domainId?: string;
}

export interface MptFlags {
     canLock: boolean;
     isRequireAuth: boolean;
     canEscrow: boolean;
     canTrade: boolean;
     canTransfer: boolean;
     canClawback: boolean;
     canHoldConfidentialBalance: boolean;
}

export interface MPTokenObject {
     LedgerEntryType: 'MPToken';
     Account: string;
     MPTokenIssuanceID: string;
     MPTAmount?: string;
     balance?: string;
     [key: string]: any; // For other properties
}

export interface MptTxConfig {
     mpt: MptTxState;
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
