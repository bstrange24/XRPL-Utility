import { main as runCreateLiquidity } from '../create_liquidity.js';
import type { VercelRequest, VercelResponse } from '@vercel/node';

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

function formatTable(value: unknown): string {
     const cleanText = (text: unknown) =>
          String(text ?? '')
                .replace(/\x1B\[[0-?]*[ -/]*[@-~]/g, '')
                .replace(/(?:\\x1b|\\u001b|\\e|\x1b)?\[[0-9;]*[a-zA-Z]/gi, '')
                .replace(/\\x1B/gi, '')
                .replace(/\\u001[bB]/gi, '')
                .replace(/\x1B/g, '')
                .replace(/\[[0-9;]*[ABCDEFGHJKSTfm]/g, '')
                .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
               .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '');

     if (!Array.isArray(value) || value.length === 0) {
          return typeof value === 'object' && value !== null
               ? JSON.stringify(value, null, 2).replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
               : cleanText(value);
     }

     const rows = value as Record<string, unknown>[];
     const columns = Array.from(new Set(rows.flatMap(row => Object.keys(row))));
     const data = rows.map(row =>
          Object.fromEntries(columns.map(column => [column, cleanText(row[column])]))
     );
     const widths = columns.map(column =>
          Math.max(column.length, ...data.map(row => row[column].length))
     );
     const border = `+${widths.map(width => '-'.repeat(width + 2)).join('+')}+`;
     const header = `| ${columns.map((column, index) => column.padEnd(widths[index])).join(' | ')} |`;
     const body = data.map(row =>
          `| ${columns.map((column, index) => row[column].padEnd(widths[index])).join(' | ')} |`
     ).join('\n');
     return [border, header, border, body, border].join('\n');
}

function cleanText(text: unknown): string {
     return String(text ?? '')
          .replace(/\x1B\[[0-?]*[ -/]*[@-~]/g, '')
          .replace(/(?:\\x1b|\\u001b|\\e|\x1b)?\[[0-9;]*[a-zA-Z]/gi, '')
          .replace(/\\x1B/gi, '')
          .replace(/\\u001[bB]/gi, '')
          .replace(/\x1B/g, '')
          .replace(/\[[0-9;]*[ABCDEFGHJKSTfm]/g, '')
          .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
          .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
     if (req.method !== 'POST') {
          return res.status(405).json({ error: 'Method not allowed' });
     }

     const body = (req.body || {}) as Record<string, unknown>;
     const hotSeed = String(body['hotSeed'] || process.env['HOT_WALLET_SEED'] || '').trim();
     const warmSeed = String(body['warmSeed'] || process.env['WARM_WALLET_SEED'] || '').trim();
     const coldSeed = String(body['coldSeed'] || process.env['COLD_WALLET_SEED'] || '').trim();
     if (!hotSeed || !warmSeed || !coldSeed) {
          return res.status(400).json({ error: 'Hot, Warm, and Cold wallet seeds are required.' });
     }

     res.setHeader('Content-Type', 'text/event-stream');
     res.setHeader('Cache-Control', 'no-cache');
     res.setHeader('Connection', 'keep-alive');
     res.setHeader('X-Accel-Buffering', 'no');
     res.flushHeaders?.();

     const sendEvent = (type: string, data: string, exitCode?: number) => {
          res.write(`data: ${JSON.stringify({ type, data: cleanText(data), exitCode })}\n\n`);
     };

     const originals = {
          log: console.log,
          warn: console.warn,
          error: console.error,
          table: console.table,
     };
     console.log = (...values: unknown[]) => sendEvent('stdout', `${values.map(String).join(' ')}\n`);
     console.warn = (...values: unknown[]) => sendEvent('stderr', `${values.map(String).join(' ')}\n`);
     console.error = (...values: unknown[]) => sendEvent('stderr', `${values.map(String).join(' ')}\n`);
     console.table = (value: unknown) => sendEvent('stdout', `${formatTable(value)}\n`);

     try {
          await runCreateLiquidity(buildArgs(body), { hot: hotSeed, warm: warmSeed, cold: coldSeed });
          sendEvent('done', '', 0);
     } catch (error: unknown) {
          sendEvent('error', error instanceof Error ? error.message : String(error));
          sendEvent('done', '', 1);
     } finally {
          console.log = originals.log;
          console.warn = originals.warn;
          console.error = originals.error;
          console.table = originals.table;
     }
     return res.end();
}
