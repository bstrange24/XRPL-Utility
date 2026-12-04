import { AppConstants, TabConfig, TabMetaInfo } from '../../../core/app.constants';
import { SponsorshipTab } from './sponsorship.constants';

export const SPONSORSHIP_TABS: TabConfig[] = [
     { key: 'manage', label: 'Manage Sponsorship', icon: 'handshake', iconType: 'lucide-icon', color: '#10b981', iconSize: AppConstants.TAB_ICON_SIZE },
     { key: 'cosign', label: 'Co-sign Transaction', icon: 'heroPencilSquare', iconType: 'ng-icon', color: '#a855f7', iconSize: AppConstants.TAB_ICON_SIZE },
     { key: 'transfer', label: 'Transfer Reserve', icon: 'heroArrowsRightLeft', iconType: 'ng-icon', color: '#3b82f6', iconSize: AppConstants.TAB_ICON_SIZE },
     { key: 'ledger', label: 'Sponsorship Ledger', icon: 'heroQueueList', iconType: 'ng-icon', color: '#f59e0b', iconSize: AppConstants.TAB_ICON_SIZE },
     { key: 'delete', label: 'Delete Sponsorship', icon: 'heroTrash', iconType: 'ng-icon', color: '#ef4444', iconSize: AppConstants.TAB_ICON_SIZE },
];

export const SPONSORSHIP_TAB_META: Record<SponsorshipTab, TabMetaInfo> = {
     manage: { icon: 'handshake', colorClass: 'green-button-submenu', title: 'Manage sponsorship', desc: 'Create or update a prefunded sponsor relationship and adjust its fee or reserve budgets.', color: '#10b981', iconType: 'lucide-icon', iconSize: AppConstants.TAB_META_INFO_ICON_SIZE },
     cosign: { icon: 'heroPencilSquare', colorClass: 'green-button-submenu', title: 'Co-sign as sponsor', desc: 'Add the sponsor signature to a transaction already signed by its submitting account.', color: '#a855f7', iconType: 'ng-icon', iconSize: AppConstants.TAB_META_INFO_ICON_SIZE },
     transfer: { icon: 'heroArrowsRightLeft', colorClass: 'green-button-submenu', title: 'Transfer reserve sponsorship', desc: 'Start, end, or reassign reserve sponsorship for an account or supported ledger object.', color: '#3b82f6', iconType: 'ng-icon', iconSize: AppConstants.TAB_META_INFO_ICON_SIZE },
     ledger: { icon: 'heroQueueList', colorClass: 'green-button-submenu', title: 'Sponsorship ledger', desc: 'Review sponsorship relationships and sponsored ledger objects associated with the selected account.', color: '#f59e0b', iconType: 'ng-icon', iconSize: AppConstants.TAB_META_INFO_ICON_SIZE },
     delete: { icon: 'heroTrash', colorClass: 'green-button-submenu', title: 'Delete sponsorship', desc: 'Remove the prefunded sponsorship relationship for the selected sponsor or sponsee.', color: '#ef4444', iconType: 'ng-icon', iconSize: AppConstants.TAB_META_INFO_ICON_SIZE },
};
