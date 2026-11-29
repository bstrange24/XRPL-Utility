import { DelegatePermissionCategory } from './delegate.types';

/**
 * Maps a DelegateAction.key to the permission section it belongs to.
 * Add entries here as new actions are supported.
 */
export const DELEGATE_ACTION_CATEGORY_MAP: Record<string, DelegatePermissionCategory> = {
     // Trustline
     TrustlineAuthorize: 'trustline',
     TrustlineFreeze: 'trustline',
     TrustlineUnfreeze: 'trustline',

     // Account settings
     AccountDomainSet: 'accountSettings',
     AccountEmailHashSet: 'accountSettings',
     AccountMessageKeySet: 'accountSettings',
     AccountTransferRateSet: 'accountSettings',
     AccountTickSizeSet: 'accountSettings',

     // Payment
     PaymentMint: 'payment',
     PaymentBurn: 'payment',

     // MPTs
     MPTokenIssuanceLock: 'mpts',
     MPTokenIssuanceUnlock: 'mpts',

     // Confidential MPTs
     ConfidentialMPTSend: 'confidentialMpt',
     ConfidentialMPTMergeInbox: 'confidentialMpt',
     ConfidentialMPTConvertBack: 'confidentialMpt',
     ConfidentialMPTClawback: 'confidentialMpt',
};

export function categoryForKey(key: string): DelegatePermissionCategory {
     return DELEGATE_ACTION_CATEGORY_MAP[key] ?? 'other';
}
