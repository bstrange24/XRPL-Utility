import accountlib from 'xrpl-accountlib';

export default async function handler(req: any, res: any) {
     console.log('VERCEL NODE VERSION:', process.version);
     console.log('VERCEL NODE EXECUTABLE:', process.execPath);

     if (req.method !== 'POST') {
          return res.status(405).json({ error: 'Method not allowed' });
     }


     try {
          res.setHeader('Cache-Control', 'no-store');
          const { familySeed, algorithm = 'ed25519' } = req.body || {};

          if (!familySeed) {
               return res.status(400).json({ error: 'familySeed is required' });
          }

          const account = accountlib.derive.familySeed(familySeed, { algorithm });

          return res.status(200).json(account);
     } catch (err: any) {
          console.error('Family seed derivation error:', err);
          return res.status(500).json({ error: err.message || 'Derivation failed' });
     }
}
