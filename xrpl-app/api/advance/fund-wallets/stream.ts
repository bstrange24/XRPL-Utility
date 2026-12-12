import * as xrpl from 'xrpl';

export const config = { runtime: 'edge' };

export default async function handler(req: Request) {
     if (req.method !== 'POST') {
          return new Response('Method Not Allowed', { status: 405 });
     }

     const body = await req.json();
     const { network, numberOfWallets, recWallets, concurrency = 5 } = body;

     const stream = new ReadableStream({
          async start(controller) {
               const sendEvent = (type: string, data: string, exitCode?: number) => {
                    controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ type, data, exitCode })}\n\n`));
               };

               try {
                    const count = parseInt(numberOfWallets, 10);
                    const maxConcurrency = parseInt(concurrency, 10) || 5;
                    if (!network || !count) throw new Error('Network and numberOfWallets are required.');

                    const cliWallets = (recWallets || '')
                         .split(',')
                         .map((a: string) => a.trim())
                         .filter(Boolean);
                    const allRecipients = [...new Set(cliWallets)];

                    const client = new xrpl.Client(network);
                    await client.connect();

                    sendEvent('stdout', `Connected to ${network}\n`);
                    sendEvent('stdout', `Jobs: ${allRecipients.length * count} (concurrency: ${maxConcurrency})\n\n`);

                    const AMOUNT_DROPS = '98990000';
                    const jobs: { recWallet: any; seq: any }[] = [];
                    for (const recWallet of allRecipients) {
                         for (let i = 0; i < count; i++) jobs.push({ recWallet, seq: i + 1 });
                    }

                    let completed = 0;
                    const total = jobs.length;
                    let index = 0;

                    const workers = Array.from({ length: Math.min(maxConcurrency, jobs.length) }, async () => {
                         while (index < jobs.length) {
                              const { recWallet, seq } = jobs[index++];
                              const label = `[${seq}/${count} → ${recWallet}]`;
                              try {
                                   const { wallet, balance } = await client.fundWallet();
                                   sendEvent('stdout', `${label} Funded ${wallet.address} (balance: ${balance} XRP)\n`);

                                   const prepared = await client.autofill({
                                        TransactionType: 'Payment',
                                        Account: wallet.classicAddress,
                                        Destination: recWallet,
                                        Amount: AMOUNT_DROPS,
                                   });

                                   const signed = wallet.sign(prepared);
                                   const result = await client.submitAndWait(signed.tx_blob);
                                   completed++;

                                   // Use as any because TS is strict about xrpl meta types
                                   const txResult = (result.result.meta as any).TransactionResult;
                                   sendEvent('stdout', `${label} Sent → ${txResult} (${completed}/${total} done)\n`);
                              } catch (err: any) {
                                   completed++;
                                   sendEvent('stderr', `${label} Failed: ${err.message || err} (${completed}/${total} done)\n`);
                              }
                         }
                    });

                    await Promise.all(workers);
                    await client.disconnect();
                    sendEvent('stdout', '\nDone.\n');
                    sendEvent('done', '', 0);
               } catch (error: any) {
                    sendEvent('error', error.message);
                    sendEvent('done', '', 1);
               } finally {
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
