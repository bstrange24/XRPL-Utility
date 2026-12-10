import { FlagOption } from '../../shared/flag-selector/flag-selector.component';
import { FirewallTxType } from './firewall.types';

export const FIREWALL_TAB = ['createFirewall', 'authorizeFirewall', 'unauthorizeFirewall', 'updateFirewall', 'destroyFirewall'] as const;
export type FirewallTab = (typeof FIREWALL_TAB)[number];

export const FIREWALL_TX_TYPE_MAP = {
     createFirewall: 'createFirewall',
     authorizeFirewall: 'authorizeFirewall',
     unauthorizeFirewall: 'unauthorizeFirewall',
     updateFirewall: 'updateFirewall',
     destroyFirewall: 'destroyFirewall',
} as const;

export const FIREWALL_TX_TYPES = {
     CREATE: 'createFirewall',
     AUTHORIZE: 'authorizeFirewall',
     UNAUTHORIZE: 'unauthorizeFirewall',
     UPDATE: 'updateFirewall',
     DESTROY: 'destroyFirewall',
} as const;

export const FIREWALL_CONFIG_TX_DISPLAY_TYPES = {
     CREATE: 'createFirewall',
     AUTHORIZE: 'authorizeFirewall',
     UNAUTHORIZE: 'unauthorizeFirewall',
     UPDATE: 'updateFirewall',
     DESTROY: 'destroyFirewall',
} as const;

export type FirewallTxTypes = (typeof FIREWALL_TX_TYPES)[keyof typeof FIREWALL_TX_TYPES];
export type FirewallConfigTxDisplayType = (typeof FIREWALL_CONFIG_TX_DISPLAY_TYPES)[keyof typeof FIREWALL_CONFIG_TX_DISPLAY_TYPES];

export const FIREWALL_VALIDATION_RULES: Record<FirewallTxType, string> = {
     [FIREWALL_TX_TYPES.CREATE]: 'CreateFirewall',
     [FIREWALL_TX_TYPES.AUTHORIZE]: 'AuthorizeFirewall',
     [FIREWALL_TX_TYPES.UNAUTHORIZE]: 'UnauthorizeFirewall',
     [FIREWALL_TX_TYPES.UPDATE]: 'UpdateFirewall',
     [FIREWALL_TX_TYPES.DESTROY]: 'DestroyFirewall',
} as const;

// export const MPT_FLAGS_CONFIG: FlagOption<MptFlagKey>[] = [
//      { key: 'canLock', label: 'MPTCanLock', hex: '0x00000002', description: 'The MPT can be locked both individually and globally.' },
//      { key: 'isRequireAuth', label: 'MPTRequireAuth', hex: '0x00000004', description: 'Individual holders must be authorized.' },
//      { key: 'canEscrow', label: 'MPTCanEscrow', hex: '0x00000008', description: 'Holders can place balances into escrow.' },
//      { key: 'canTrade', label: 'MPTCanTrade', hex: '0x00000010', description: 'Holders can trade on DEX or AMM.' },
//      { key: 'canTransfer', label: 'MPTCanTransfer', hex: '0x00000020', description: 'Tokens can be transferred to other accounts.' },
//      { key: 'canClawback', label: 'MPTCanClawback', hex: '0x00000040', description: 'Issuer can clawback value from holders.' },
//      { key: 'canHoldConfidentialBalance', label: 'MPTCanHoldConfidentialBalance', hex: '0x00000080', description: 'Enable confidential balances.' },
// ];
