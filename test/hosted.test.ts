import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createGateway } from '../src/gateway/index.js';
import { htmlToText } from '../src/mcp/tools.js';

const ID = '11111111-1111-4111-8111-111111111111';
const EMAIL = {
  id: ID, fromAddress: 'ann@example.com', fromName: 'Ann', toAddress: 'agent@agents.usesendcore.com', subject: 'Hello',
  bodyText: null, bodyHtml: '<style>x{}</style><p>Hi &amp; welcome</p><script>bad()</script>', receivedAt: '2027-01-01T00:00:00Z',
  isRead: false, parsedOtp: '482913', embedding: [0.1, 0.2], headers: { received: 'internal' }, attachments: [{ filename: 'a.pdf', contentType: 'application/pdf', size: 5, storagePath: '/srv/a' }],
};
const calls: { method: string; url: string; key?: string; body: any }[] = [];
let api: Server; let hosted: Server; let url: URL;

before(async () => {
  api = createServer((req, res) => {
    let raw = '';
    req.on('data', (d) => (raw += d)).on('end', () => {
      const key = req.headers['x-api-key'] as string;
      calls.push({ method: req.method!, url: req.url!, key, body: raw ? JSON.parse(raw) : undefined });
      const send = (status: number, body: any) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
      if (key === 'expired') return send(401, { message: 'Invalid API Key' });
      if (req.url === '/api/v1/agent-inboxes') return send(200, [{ id: ID, emailAddress: 'a@agents.usesendcore.com', displayName: key, status: 'ACTIVE', webhookSecret: 'whsec_private' }]);
      if (req.url!.endsWith('/send') && req.url!.includes('agent-inboxes')) return send(200, { from: 'a@agents.usesendcore.com' });
      if (req.url!.includes('/emails?')) return send(200, { emails: [EMAIL], total: 1 });
      if (req.url!.includes(`/emails/${ID}`)) return send(200, EMAIL);
      const to = calls.at(-1)!.body?.to;
      if (req.url === '/api/v1/emails/send' && to === 'ok@example.com') return send(200, { id: ID, status: 'QUEUED' });
      if (req.url === '/api/v1/emails/send' && to === 'blocked@example.com') return send(200, { id: ID, status: 'SUPPRESSED' });
      if (req.url === '/api/v1/emails/send') return send(403, { message: 'Domain is not verified' });
      return send(404, { message: 'Not found' });
    });
  }).listen(0);
  hosted = await createGateway(`http://localhost:${(api.address() as AddressInfo).port}`, 0);
  url = new URL(`http://localhost:${(hosted.address() as AddressInfo).port}/mcp/v1/protocol`);
});
after(() => { api.close(); hosted.close(); api.closeAllConnections(); hosted.closeAllConnections(); });

async function connect(key?: string) {
  const client = new Client({ name: 'test', version: '1' });
  await client.connect(new StreamableHTTPClientTransport(url, key ? { requestInit: { headers: { Authorization: `Bearer ${key}` } } } : undefined));
  return client;
}
const text = (r: any) => r.content[0].text as string;
const rpc = (body: any, headers = {}) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers }, body: JSON.stringify(body) });

test('the tool list is public, complete, and asks for sign-in', async () => {
  const { tools } = await (await connect()).listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ['create_inbox', 'delete_inbox', 'email_logs', 'get_email', 'list_inboxes', 'read_emails', 'send_as_agent', 'send_email']);
  for (const t of tools) {
    for (const hint of ['readOnlyHint', 'destructiveHint', 'openWorldHint'] as const) assert.equal(typeof t.annotations?.[hint], 'boolean');
    assert.equal((t._meta as any).securitySchemes[0].type, 'oauth2');
  }
  for (const name of ['send_email', 'send_as_agent', 'delete_inbox']) assert.equal(tools.find((t) => t.name === name)!.annotations!.destructiveHint, true);
});

test('using a tool without an account gives the sign-in challenge', async () => {
  const call = { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'list_inboxes', arguments: {} } };
  for (const body of [call, [{ jsonrpc: '2.0', id: 0, method: 'ping' }, call]]) {
    const res = await rpc(body);
    assert.equal(res.status, 401);
    assert.match(res.headers.get('www-authenticate')!, /resource_metadata="https:\/\/mcp\.usesendcore\.com\/\.well-known\/oauth-protected-resource/);
  }
});

test('an account connected after the first request works, and nobody can reuse it', async () => {
  const init = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'x', version: '1' } } };
  const call = { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'list_inboxes', arguments: {} } };
  assert.equal((await rpc(init)).status, 200);
  const signedIn = await (await rpc(call, { authorization: 'Bearer ann', 'mcp-session-id': 'old' })).json();
  assert.match(text(signedIn.result), /"displayName": "ann"/);
  const other = await (await rpc(call, { authorization: 'Bearer bob', 'mcp-session-id': 'old' })).json();
  assert.match(text(other.result), /"displayName": "bob"/);
  assert.equal((await rpc(call, { 'mcp-session-id': 'old' })).status, 401);
});

test('answers leave out secrets, codes and internal data', async () => {
  const client = await connect('ann');
  const out = [
    text(await client.callTool({ name: 'list_inboxes', arguments: {} })),
    text(await client.callTool({ name: 'read_emails', arguments: { inboxId: ID } })),
    text(await client.callTool({ name: 'get_email', arguments: { inboxId: ID, emailId: ID } })),
  ].join('\n');
  assert.doesNotMatch(out, /whsec_|482913|embedding|headers|storagePath|bad\(\)/);
  assert.match(out, /Hi & welcome/);
});

test('verification codes are not offered on the hosted server', async () => {
  await assert.rejects((await connect('ann')).callTool({ name: 'extract_otp', arguments: { inboxId: ID } }), /Unknown tool/);
});

test('a reply goes to the sender, in the same conversation', async () => {
  await (await connect('ann')).callTool({ name: 'send_as_agent', arguments: { inboxId: ID, emailId: ID, text: 'Thanks <b>' } });
  assert.deepEqual(calls.at(-1)!.body, { to: 'ann@example.com', subject: 'Re: Hello', body: 'Thanks &lt;b&gt;', inReplyTo: ID });
});

test('sending reports queued, never sent or delivered', async () => {
  const client = await connect('ann');
  const sendTo = async (to: string) => JSON.parse(text(await client.callTool({ name: 'send_email', arguments: { from: 'a@b.co', to, subject: 'Hi', text: 'Hi' } })));
  const reply = JSON.parse(text(await client.callTool({ name: 'send_as_agent', arguments: { inboxId: ID, emailId: ID, text: 'Thanks' } })));
  for (const result of [await sendTo('ok@example.com'), reply]) {
    assert.equal(result.status, 'QUEUED');
    assert.match(result.message, /not delivered yet/);
  }
  const blocked = await sendTo('blocked@example.com');
  assert.equal(blocked.status, 'SUPPRESSED');
  assert.match(blocked.message, /^Not sent/);
});

test('errors are clear, and an expired connection asks to connect again', async () => {
  const client = await connect('ann');
  const refused: any = await client.callTool({ name: 'send_email', arguments: { from: 'a@b.co', to: 'c@d.co', subject: 'Hi', text: 'Hi' } });
  assert.equal(text(refused), 'Error: Domain is not verified');
  const invalid: any = await client.callTool({ name: 'get_email', arguments: { inboxId: '../emails/send', emailId: ID } });
  assert.ok(invalid.isError && /inboxId/.test(text(invalid)));
  const expired: any = await (await connect('expired')).callTool({ name: 'list_inboxes', arguments: {} });
  assert.ok(expired.isError && /^Bearer resource_metadata=/.test(expired._meta['mcp/www_authenticate'][0]));
});

test('sign-in details are published, with only the access the tools use', async () => {
  for (const path of ['/.well-known/oauth-protected-resource', '/.well-known/oauth-protected-resource/mcp/v1/protocol', '/.well-known/oauth-authorization-server']) {
    const doc: any = await (await fetch(new URL(path, url))).json();
    assert.deepEqual(doc.scopes_supported, ['email:send', 'email:logs', 'inbox:*'], path);
  }
  const res = await fetch(url);
  assert.equal(res.status, 405);
});

test('a crafted HTML email is handled quickly', () => {
  const start = Date.now();
  for (const bad of ['<', '<style', '<script>', '</', '&', ' \n']) htmlToText(bad.repeat(200_000));
  assert.ok(Date.now() - start < 1500, `${Date.now() - start} ms`);
});
