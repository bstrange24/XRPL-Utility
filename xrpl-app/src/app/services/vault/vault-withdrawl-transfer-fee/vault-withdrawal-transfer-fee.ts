import * as xrpl from 'xrpl';

export const VAULT_TRANSFER_FEE_AMENDMENT = '7300E10109D19BF1E87ACE63D3A79CD4ED6B9851C37D93ED94DE9BD41CF56835';
const AMENDMENTS_ENTRY = '7DB0788C020F02780A673DC74757F23823FA3014C1866E72CC4CD8B226CD6EF4';

export interface VaultWithdrawalFeeData {
     issuer: string;
     rate: number;
     enabled: boolean;
     pending: boolean;
}

export async function loadVaultWithdrawalFee(client: xrpl.Client, vaultId: string): Promise<VaultWithdrawalFeeData | null> {
     const request = async (req: any): Promise<any> => (await client.request(req as any)).result;
     const vault = (await request({ command: 'ledger_entry', index: vaultId, ledger_index: 'validated' }))?.node;
     if (!vault || vault.LedgerEntryType !== 'Vault') throw new Error('Vault not found');
     const asset = vault.Asset;
     if (!asset || asset === 'XRP' || asset.currency === 'XRP') return null;

     let issuer = '';
     let rate = 1;
     if (asset.mpt_issuance_id) {
          const issuance = (await request({ command: 'ledger_entry', mpt_issuance: asset.mpt_issuance_id, ledger_index: 'validated' }))?.node;
          if (!issuance) throw new Error('Token issuance not found');
          issuer = String(issuance.Issuer || '');
          rate = 1 + Number(issuance.TransferFee || 0) / 100000;
     } else if (asset.issuer) {
          issuer = String(asset.issuer);
          const account = (await request({ command: 'account_info', account: issuer, ledger_index: 'validated' }))?.account_data;
          if (!account) throw new Error('Asset issuer not found');
          rate = account.TransferRate ? Number(account.TransferRate) / 1000000000 : 1;
     } else {
          throw new Error('Unknown vault asset');
     }
     if (!issuer || !Number.isFinite(rate) || rate < 1) throw new Error('Invalid transfer fee');
     if (rate === 1) return null;

     let enabled = false;
     let pending = false;
     try {
          const amendments = (await request({ command: 'ledger_entry', index: AMENDMENTS_ENTRY, ledger_index: 'validated' }))?.node;
          if (!amendments || amendments.LedgerEntryType !== 'Amendments') throw new Error('Amendments not found');
          enabled = (amendments.Amendments || []).includes(VAULT_TRANSFER_FEE_AMENDMENT);
          pending = (amendments.Majorities || []).some((entry: any) => entry?.Majority?.Amendment === VAULT_TRANSFER_FEE_AMENDMENT);
     } catch {
          const feature = (await request({ command: 'feature', feature: VAULT_TRANSFER_FEE_AMENDMENT }))?.[VAULT_TRANSFER_FEE_AMENDMENT];
          if (!feature || typeof feature.enabled !== 'boolean') throw new Error('Amendment status unavailable');
          enabled = feature.enabled;
          pending = typeof feature.majority === 'number';
     }
     return { issuer, rate, enabled, pending };
}

function classic(address: string): string {
     const value = String(address || '').trim();
     if (/^[TX]/.test(value)) {
          try {
               return xrpl.xAddressToClassicAddress(value).classicAddress;
          } catch {
               return value;
          }
     }
     return value;
}

function format(value: number): string {
     return String(Number(value.toPrecision(12)));
}

export function describeVaultWithdrawalFee(data: VaultWithdrawalFeeData | null, sender: string, destination: string, amount: string, shares: boolean): string {
     if (!data) return '';
     const from = classic(sender);
     const to = classic(destination);
     if (!from || !to || from === to || from === data.issuer || to === data.issuer) return '';
     if (!data.enabled && !data.pending) return '';

     const percent = format((data.rate - 1) * 100);
     const prefix = data.enabled
          ? `This withdrawal to another account charges the asset issuer's ${percent}% transfer fee.`
          : `The asset issuer's ${percent}% transfer fee is due to apply on this network to withdrawals to another account.`;
     const value = Number(amount);
     let detail: string;
     if (shares) {
          detail = 'The destination will receive fewer assets after the fee is deducted.';
     } else if (String(amount || '').trim() && Number.isFinite(value) && value > 0) {
          detail = `Your vault position must cover approximately ${format(value * data.rate)} in total, including a fee of approximately ${format(value * (data.rate - 1))}.`;
     } else {
          detail = 'Your vault position must cover the withdrawal amount plus this fee.';
     }
     return `${prefix} ${detail} Withdrawing to your own wallet avoids this transfer fee.`;
}
