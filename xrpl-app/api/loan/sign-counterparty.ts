import type { VercelRequest, VercelResponse } from '@vercel/node';
import { signLoanCounterparty } from './sign-counterparty-core.mjs';

export default function handler(req: VercelRequest, res: VercelResponse) {
     if (req.method !== 'POST') {
          res.setHeader('Allow', 'POST');
          return res.status(405).json({ success: false, error: 'Method not allowed.' });
     }

     const blob = String(req.body?.blob ?? '').replace(/\s+/g, '');
     const seed = String(req.body?.seed ?? '').trim();

     if (!blob) {
          return res.status(400).json({ success: false, error: 'Broker-signed request blob is required.' });
     }
     if (!seed) {
          return res.status(400).json({ success: false, error: 'Borrower seed is required.' });
     }

     try {
          const signed = signLoanCounterparty(blob, seed) as string;
          return res.status(200).json({ success: true, signed });
     } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          return res.status(400).json({ success: false, error: message });
     }
}
