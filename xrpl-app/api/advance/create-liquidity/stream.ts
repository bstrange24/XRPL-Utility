import { main as runCreateLiquidity } from '../create_liquidity.js';

export const config = { runtime: 'nodejs' };

function buildArgs(body: Record<string, unknown>): string[] {
     const args = [`--net=${String(body['net'] || 'devnet')}`];
     if (body['currency']) args.push(`--currency=${String(body['currency']).toUpperCase()}`);
     for (const key of ['steps', 'base', 'midPrice', 'spread', 'minPrice', 'maxPrice', 'fund', 'reportFormat', 'reportDepth']) {
          if (body[key] !== undefined && body[key] !== null && body[key] !== '') {
               args.push(`--${key}=${String(body[key])}`);
          }
     }
     for (const flag of ['trust', 'issue', 'buy', 'sell', 'cancel', 'reset', 'report', 'dry-run']) {
          if (body[flag] === true) args.push(`--${flag}`);
     }
     return args;
}

export default async function handler(req: Request) {
     if (req.method !== 'POST') {
          return new Response('Method Not Allowed', { status: 405 });
     }

     const body = await req.json() as Record<string, unknown>;
     const hotSeed = String(body['hotSeed'] || process.env['HOT_WALLET_SEED'] || '').trim();
     const warmSeed = String(body['warmSeed'] || process.env['WARM_WALLET_SEED'] || '').trim();
     const coldSeed = String(body['coldSeed'] || process.env['COLD_WALLET_SEED'] || '').trim();
     if (!hotSeed || !warmSeed || !coldSeed) {
          return Response.json({ error: 'Hot, Warm, and Cold wallet seeds are required.' }, { status: 400 });
     }

     const stream = new ReadableStream({
          async start(controller) {
               const sendEvent = (type: string, data: string, exitCode?: number) => {
                    controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ type, data, exitCode })}\n\n`));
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
               console.table = (value: unknown) => sendEvent('stdout', `${JSON.stringify(value, null, 2)}\n`);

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
                    controller.close();
               }
          },
     });

     return new Response(stream, {
          headers: {
               'Content-Type': 'text/event-stream',
               'Cache-Control': 'no-cache',
               Connection: 'keep-alive',
          },
     });
}
