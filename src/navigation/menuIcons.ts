import { IconFile, IconFileDescription, IconHome, IconList, IconReport, IconSettings, IconShield, IconWallet } from '@tabler/icons-vue';

/** Shared names for menu icons. Add reusable choices here when a new page needs one. */
export const menuIcons = {
  default: IconFile,
  dashboard: IconHome,
  collateral: IconShield,
  information: IconFileDescription,
  list: IconList,
  payment: IconWallet,
  report: IconReport,
  settings: IconSettings
} as const;
