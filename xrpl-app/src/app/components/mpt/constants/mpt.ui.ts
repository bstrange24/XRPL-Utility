import { AppConstants } from '../../../core/app.constants';
import { MptConfigTxDisplayType } from './mpt.types';

type IconType = 'ng-icon' | 'lucide-icon';

// Tab configuration constants
export const MPT_TABS: {
     key: MptConfigTxDisplayType;
     label: string;
     icon: string;
     iconType: IconType;
     color: string;
     iconSize: string;
}[] = [
     {
          key: 'createMpt',
          label: 'Create MPT',
          icon: 'heroPlusCircle',
          iconType: 'ng-icon',
          color: '#10b981',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'authorizeMpt',
          label: 'Authorize',
          icon: 'shield-check',
          iconType: 'lucide-icon',
          color: '#fbbf24',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'sendMpt',
          label: 'Send MPT',
          icon: 'heroPaperAirplane',
          iconType: 'ng-icon',
          color: '#10b981',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'updateMpt',
          label: 'Update MPT',
          icon: 'heroArrowPath',
          iconType: 'ng-icon',
          color: '#3b82f6',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'confidentialMpt',
          label: 'Confidential MPT',
          icon: 'heroLockClosed',
          iconType: 'ng-icon',
          color: '#8b5cf6',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'lockMpt',
          label: 'Lock / Unlock MPT',
          icon: 'heroLockClosed',
          iconType: 'ng-icon',
          color: '#c084fc',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'clawbackMpt',
          label: 'Clawback MPT',
          icon: 'heroArrowUturnLeft',
          iconType: 'ng-icon',
          color: '#3b82f6',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'destroyMpt',
          label: 'Destroy MPT',
          icon: 'heroTrash',
          iconType: 'ng-icon',
          color: '#ef4444',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
] as const;

// Tab meta information constants
export const MPT_TAB_META: Record<
     MptConfigTxDisplayType,
     {
          icon: string;
          colorClass: string;
          title: string;
          desc: string;
          color: string;
          iconType: IconType;
          iconSize: string;
     }
> = {
     createMpt: {
          icon: 'heroPlusCircle',
          colorClass: 'green-button-submenu',
          title: 'Create MPT Token',
          desc: 'Create a new MPT Token for the selected account.',
          color: '#10b981',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     authorizeMpt: {
          icon: 'shield-check',
          colorClass: 'orange-button-submenu',
          title: 'Authorize/Unauthorize MPT Token',
          desc: 'Authorize/Unauthorize MPT Tokens for the selected account.',
          color: '#fbbf24',
          iconType: 'lucide-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     sendMpt: {
          icon: 'heroPaperAirplane',
          colorClass: 'green-button-submenu',
          title: 'Send MPT',
          desc: 'Send created MPT to another XRPL address.',
          color: '#10b981',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     lockMpt: {
          icon: 'heroLockClosed',
          colorClass: 'green-button-submenu',
          title: 'Lock / Unlock MPT',
          desc: `Lock or unlock an MPT holder so another XRPL address can or cannot hold or interact with it.`,
          color: '#ef4444',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     updateMpt: {
          icon: 'heroArrowPath',
          colorClass: 'green-button-submenu',
          title: 'Update MPT',
          desc: `Update selected fields and flags on an existing MPT.`,
          color: '#3b82f6',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     confidentialMpt: {
          icon: 'heroLockClosed',
          colorClass: 'green-button-submenu',
          title: 'Confidential MPT',
          desc: 'Convert, send, merge, or claw back confidential MPT balances using XLS-0096.',
          color: '#8b5cf6',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     clawbackMpt: {
          icon: 'heroArrowUturnLeft',
          colorClass: 'red-button-submenu',
          title: 'Clawback MPT',
          desc: `Clawback a previously created MPT.`,
          color: '#3b82f6',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     destroyMpt: {
          icon: 'heroTrash',
          colorClass: 'red-button-submenu',
          title: 'Destroy MPT',
          desc: `Destroy a previously created MPT.`,
          color: '#ef4444',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
} as const;
