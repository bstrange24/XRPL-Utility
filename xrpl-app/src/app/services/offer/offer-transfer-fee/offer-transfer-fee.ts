import * as xrpl from 'xrpl';

export interface OfferTransferFeeData {
     issuer: string;
     rate: number;
}

/**
 * Loads the issuer transfer fee for the asset an offer sells (its TakerGets).
 * Returns null when the asset is XRP or the issuer charges no transfer fee.
 *
 * Offer crossing charges the transfer fee on the asset the offer creator sells:
 * - If the new offer crosses existing offers when placed, the creator is the taker
 *   and pays the fee on the asset it gives (unless the creator is that issuer).
 * - If the offer rests and is crossed later, the creator is the offer owner, and
 *   offer crossing charges the owner the fee on the asset it gives.
 */
export async function loadOfferTransferFee(client: xrpl.Client, currency: string, issuer: string): Promise<OfferTransferFeeData | null> {
     if (!currency || currency === 'XRP' || !issuer || !xrpl.isValidClassicAddress(issuer)) return null;
     const request = async (req: any): Promise<any> => (await client.request(req as any)).result;
     const account = (await request({ command: 'account_info', account: issuer, ledger_index: 'validated' }))?.account_data;
     if (!account) throw new Error('Asset issuer not found');
     const rate = account.TransferRate ? Number(account.TransferRate) / 1000000000 : 1;
     if (!Number.isFinite(rate) || rate < 1) throw new Error('Invalid transfer fee');
     if (rate === 1) return null;
     return { issuer, rate };
}

function format(value: number): string {
     return String(Number(value.toPrecision(12)));
}

export function describeOfferSellTransferFee(data: OfferTransferFeeData | null, currencyLabel: string, amount: string): string {
     if (!data) return '';
     const percent = format((data.rate - 1) * 100);
     const asset = currencyLabel || 'this token';
     const value = Number(String(amount || '').trim());
     const detail = String(amount || '').trim() && Number.isFinite(value) && value > 0 ? ` For ${format(value)} ${asset} sold, up to about ${format(value * data.rate)} ${asset} can be taken from your balance, including a fee of about ${format(value * (data.rate - 1))}.` : '';
     return `The issuer of ${asset}, the asset you sell (Taker Pays side), charges a ${percent}% transfer fee. When this offer is filled, that fee can be added to the ${asset} taken from your balance.${detail}`;
}
