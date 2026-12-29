#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const origin = 'https://app.gocreatejourney.com';
const assets = [['index.html','/'], ['journey-ai-discovery.js','/journey-ai-discovery.js']];
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
let failed = false;
for (const [file, path] of assets) {
  try {
    const expected = digest(await readFile(new URL('../'+file, import.meta.url)));
    const url = new URL(path, origin);
    const response = await fetch(url, {redirect:'error', cache:'no-store', signal:AbortSignal.timeout(15000)});
    if (!response.ok || response.url !== url.href) throw new Error('Unexpected HTTP response');
    const type = response.headers.get('content-type') || '';
    if (!(file.endsWith('.html') ? /text\/html/i : /(?:javascript|ecmascript)/i).test(type)) throw new Error('Unexpected content type');
    const actual = digest(Buffer.from(await response.arrayBuffer()));
    const match = expected === actual;
    failed ||= !match;
    console.log(JSON.stringify({file, expected, actual, match}));
  } catch (error) {
    failed = true;
    console.error(JSON.stringify({file,error:error.message}));
  }
}
console.log(JSON.stringify({result:failed?'FAILED':'ASSET_BYTES_MATCH',limitation:'Exact bytes do not prove authenticated routing or execution.'}));
process.exitCode = failed ? 1 : 0;
