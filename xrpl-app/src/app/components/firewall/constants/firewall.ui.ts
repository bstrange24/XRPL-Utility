import { AppConstants } from '../../../core/app.constants';
import { FirewallConfigTxDisplayType } from './firewall.types';

type IconType = 'ng-icon' | 'lucide-icon';

// Tab configuration constants
export const FIREWALL_TABS: {
     key: FirewallConfigTxDisplayType;
     label: string;
     icon: string;
     iconType: IconType;
     color: string;
     iconSize: string;
}[] = [
     {
          key: 'createFirewall',
          label: 'Create Firewall',
          icon: 'heroPlusCircle',
          iconType: 'ng-icon',
          color: '#10b981',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'authorizeFirewall',
          label: 'Authorize',
          icon: 'shield-check',
          iconType: 'lucide-icon',
          color: '#fbbf24',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'unauthorizeFirewall',
          label: 'Unauthorize',
          icon: 'heroPaperAirplane',
          iconType: 'ng-icon',
          color: '#10b981',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'updateFirewall',
          label: 'Update Firewall',
          icon: 'heroArrowPath',
          iconType: 'ng-icon',
          color: '#3b82f6',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },

     {
          key: 'destroyFirewall',
          label: 'Destroy Firewall',
          icon: 'heroTrash',
          iconType: 'ng-icon',
          color: '#ef4444',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
] as const;

// Tab meta information constants
export const FIREWALL_TAB_META: Record<
     FirewallConfigTxDisplayType,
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
     createFirewall: {
          icon: 'heroPlusCircle',
          colorClass: 'green-button-submenu',
          title: 'Create Firewall',
          desc: 'Create a new Firewall for the selected account.',
          color: '#10b981',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     authorizeFirewall: {
          icon: 'shield-check',
          colorClass: 'orange-button-submenu',
          title: 'Authorize/Unauthorize Firewall',
          desc: 'Authorize/Unauthorize Firewalls for the selected account.',
          color: '#fbbf24',
          iconType: 'lucide-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     unauthorizeFirewall: {
          icon: 'heroPaperAirplane',
          colorClass: 'green-button-submenu',
          title: 'Unauthorize Firewall',
          desc: 'Unauthorize a previously authorized Firewall.',
          color: '#10b981',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     updateFirewall: {
          icon: 'heroArrowPath',
          colorClass: 'green-button-submenu',
          title: 'Update Firewall',
          desc: `Update selected fields and flags on an existing Firewall.`,
          color: '#3b82f6',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     destroyFirewall: {
          icon: 'heroTrash',
          colorClass: 'red-button-submenu',
          title: 'Destroy Firewall',
          desc: `Destroy a previously created Firewall.`,
          color: '#ef4444',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
} as const;
