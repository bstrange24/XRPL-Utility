import * as xrpl from 'xrpl';

export interface AssetTransferFeeData {
     /** Fee as a multiplier, for example 1.002 for a 0.2% fee. */
     rate: number;
}

function format(value: number): string {
     return String(Number(value.toPrecision(12)));
}

/**
 * Loads the transfer fee charged by an issued-currency issuer (account TransferRate).
 * Returns null for XRP or when the issuer charges no transfer fee.
 */
export async function loadIssuedCurrencyTransferFee(client: xrpl.Client, currency: string, issuer: string): Promise<AssetTransferFeeData | null> {
     if (!currency || currency === 'XRP' || !issuer || !xrpl.isValidClassicAddress(issuer)) return null;
     const response: any = await client.request({ command: 'account_info', account: issuer, ledger_index: 'validated' } as any);
     const account = response?.result?.account_data;
     if (!account) throw new Error('Asset issuer not found');
     const rate = account.TransferRate ? Number(account.TransferRate) / 1000000000 : 1;
     if (!Number.isFinite(rate) || rate < 1) throw new Error('Invalid transfer fee');
     if (rate === 1) return null;
     return { rate };
}

/**
 * Loads the transfer fee of an MPT issuance. MPT TransferFee is in tenths of a basis point (1000 = 1%).
 * Returns null when the issuance charges no transfer fee.
 */
export async function loadMptTransferFee(client: xrpl.Client, issuanceId: string): Promise<(AssetTransferFeeData & { issuer: string }) | null> {
     if (!/^[0-9A-Fa-f]{48}$/.test(issuanceId || '')) return null;
     const issuance: any = await xrpl.fetchMPTokenIssuance(client, issuanceId);
     const fee = Number(issuance?.TransferFee ?? 0);
     if (!Number.isFinite(fee) || fee <= 0) return null;
     return { rate: 1 + fee / 100000, issuer: issuance?.Issuer || '' };
}

/**
 * Describes the transfer fee for a holder-to-holder transfer.
 * The fee is not charged when the sender or the destination is the issuer.
 */
export function describeHolderTransferFee(data: AssetTransferFeeData | null, assetLabel: string, amount: string, assetScale = 0): string {
     if (!data) return '';
     const asset = assetLabel || 'this token';
     const percent = format((data.rate - 1) * 100);
     const raw = String(amount ?? '').trim().replace(/,/g, '');
     let detail = '';
     if (raw && Number.isFinite(Number(raw)) && Number(raw) > 0) {
          const value = Number(raw) / Math.pow(10, assetScale || 0);
          detail = ` To deliver ${format(value)} ${asset}, up to about ${format(value * data.rate)} ${asset} can be taken from your balance, including a fee of about ${format(value * (data.rate - 1))}.`;
     }
     return `The issuer of ${asset} charges a ${percent}% transfer fee. When ${asset} is sent from one holder to another holder, that fee can be added to the ${asset} taken from your balance. The fee is not charged when the issuer sends or receives ${asset}.${detail}`;
}
