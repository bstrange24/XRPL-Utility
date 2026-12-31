import accountlib from 'xrpl-accountlib';

export default async function handler(req: any, res: any) {
     console.log('VERCEL NODE VERSION:', process.version);
     console.log('VERCEL NODE EXECUTABLE:', process.execPath);

     if (req.method !== 'POST') {
          return res.status(405).json({ error: 'Method not allowed' });
     }


     try {
          res.setHeader('Cache-Control', 'no-store');
          const { mnemonic } = req.body || {};

          if (!mnemonic) {
               return res.status(400).json({ error: 'mnemonic is required' });
          }

          const account = accountlib.derive.mnemonic(mnemonic);
          return res.status(200).json(account);
     } catch (err: any) {
          return res.status(500).json({ error: err.message });
     }
}
