import { AppConstants } from '../../../core/app.constants';
import { AmmConfigTxDisplayType } from './amm.constants';

type IconType = 'ng-icon' | 'lucide-icon';

// Tab configuration constants
export const AMM_TABS: {
     key: AmmConfigTxDisplayType;
     label: string;
     icon: string;
     iconType: IconType;
     color: string;
     iconSize: string;
}[] = [
     {
          key: 'createAMM',
          label: 'Create AMM',
          icon: 'heroPlusCircle',
          iconType: 'ng-icon',
          color: '#10b981',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'depositToAMM',
          label: 'Deposit / Withdraw Asset',
          icon: 'heroArrowDownCircle',
          iconType: 'ng-icon',
          color: '#10b981',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'clawbackFromAMM',
          label: 'Clawback Tokens from AMM',
          icon: 'heroArrowUturnLeft',
          iconType: 'ng-icon',
          color: '#3b82f6',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'swapViaAMM',
          label: 'Swap via AMM',
          icon: 'heroCurrencyDollar',
          iconType: 'ng-icon',
          color: '#10b981',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'voteAMM',
          label: 'Vote on AMM',
          icon: 'heroCheckCircle',
          iconType: 'ng-icon',
          color: '#10b981',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'bidAMM',
          label: 'Bid on AMM',
          icon: 'heroCurrencyDollar',
          iconType: 'ng-icon',
          color: '#10b981',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
     {
          key: 'deleteAMM',
          label: 'Delete AMM',
          icon: 'heroTrash',
          iconType: 'ng-icon',
          color: '#ef4444',
          iconSize: AppConstants.TAB_ICON_SIZE,
     },
] as const;

// Tab meta information constants
export const AMM_TAB_META: Record<
     AmmConfigTxDisplayType,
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
     createAMM: {
          icon: 'heroPlusCircle',
          colorClass: 'blue-button-submenu',
          title: 'Create',
          desc: 'Create an AMM.',
          color: '#10b981',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     depositToAMM: {
          icon: 'heroArrowDownCircle',
          colorClass: 'blue-button-submenu',
          title: 'Deposit / Withdraw AMM Assets',
          desc: 'Deposit assets into or withdraw assets from an AMM. Choose the action inside the form.',
          color: '#10b981',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     withdrawalFromAMM: {
          icon: 'heroCurrencyDollar',
          colorClass: 'blue-button-submenu',
          title: 'Withdrawl assets from AMM',
          desc: `Withdrawl assets from an AMM for the currency pair.`,
          color: '#3b82f6',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     clawbackFromAMM: {
          icon: 'heroArrowUturnLeft',
          colorClass: 'blue-button-submenu',
          title: 'Claw back tokens from AMM',
          desc: 'The token issuer can claw back its issued tokens from a holder’s AMM position.',
          color: '#3b82f6',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     swapViaAMM: {
          icon: 'heroCurrencyDollar',
          colorClass: 'blue-button-submenu',
          title: 'Swap XRP for tokens',
          desc: 'Swap XRP for the selected issued token through its AMM pool.',
          color: '#10b981',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     voteAMM: {
          icon: 'heroCheckCircle',
          colorClass: 'blue-button-submenu',
          title: 'Vote on AMM',
          desc: 'Vote on an AMM proposal.',
          color: '#10b981',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     bidAMM: {
          icon: 'heroCurrencyDollar',
          colorClass: 'blue-button-submenu',
          title: 'Bid on AMM',
          desc: 'Place a bid on an AMM auction slot.',
          color: '#10b981',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
     deleteAMM: {
          icon: 'heroTrash',
          colorClass: 'red-button-submenu',
          title: 'Delete AMM',
          desc: `Delete an AMM from the XRPL.`,
          color: '#ef4444',
          iconType: 'ng-icon',
          iconSize: AppConstants.TAB_META_INFO_ICON_SIZE,
     },
} as const;
