import type { VercelRequest, VercelResponse } from '@vercel/node';
import { main as runCreateLiquidity } from './create_liquidity.js';

function buildArgs(body: Record<string, unknown>): string[] {
     const args = [`--net=${String(body['net'] || 'devnet')}`];
     if (body['currency']) args.push(`--currency=${String(body['currency']).toUpperCase()}`);
     for (const key of ['steps', 'base', 'midPrice', 'spread', 'minPrice', 'maxPrice', 'fund', 'reportFormat', 'reportDepth', 'offerFlag', 'domainId']) {
          if (body[key] !== undefined && body[key] !== null && body[key] !== '') {
               args.push(`--${key}=${String(body[key])}`);
          }
     }
     for (const flag of ['trust', 'issue', 'buy', 'sell', 'cancel', 'reset', 'report', 'dry-run']) {
          if (body[flag] === true) args.push(`--${flag}`);
     }
     return args;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
     if (req.method !== 'POST') {
          return res.status(405).json({ error: 'Method not allowed' });
     }

     try {
          const body = (req.body || {}) as Record<string, unknown>;
          const hotSeed = String(body['hotSeed'] || process.env['HOT_WALLET_SEED'] || '').trim();
          const warmSeed = String(body['warmSeed'] || process.env['WARM_WALLET_SEED'] || '').trim();
          const coldSeed = String(body['coldSeed'] || process.env['COLD_WALLET_SEED'] || '').trim();
          if (!hotSeed || !warmSeed || !coldSeed) {
               return res.status(400).json({ error: 'Hot, Warm, and Cold wallet seeds are required.' });
          }

          const lines: string[] = [];
          const originals = {
               log: console.log,
               warn: console.warn,
               error: console.error,
               table: console.table,
          };
          console.log = (...values: unknown[]) => lines.push(values.map(String).join(' '));
          console.warn = (...values: unknown[]) => lines.push(values.map(String).join(' '));
          console.error = (...values: unknown[]) => lines.push(values.map(String).join(' '));
          console.table = (value: unknown) => lines.push(JSON.stringify(value, null, 2));

          try {
               await runCreateLiquidity(buildArgs(body), { hot: hotSeed, warm: warmSeed, cold: coldSeed });
          } finally {
               console.log = originals.log;
               console.warn = originals.warn;
               console.error = originals.error;
               console.table = originals.table;
          }

          return res.status(200).json({
               success: true,
               exitCode: 0,
               stdout: lines.join('\n'),
               stderr: '',
          });
     } catch (error: unknown) {
          const message = error instanceof Error ? error.message : String(error);
          return res.status(500).json({
               success: false,
               exitCode: 1,
               stdout: '',
               stderr: message,
          });
     }
}
