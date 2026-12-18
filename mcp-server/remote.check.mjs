import test from 'node:test';
import assert from 'node:assert/strict';
import { connectRemote } from './remote.mjs';
import { gatewayResult } from './index.mjs';

async function relay(request) {
  const replies = [];
  const transport = { start() {}, send(reply) { replies.push(reply); } };
  await connectRemote(transport, 'test-only', request);
  return async message => {
    await transport.onmessage({ jsonrpc: '2.0', ...message });
    return replies.shift();
  };
}

test('requires configured Fixprom credentials', async () => {
  await assert.rejects(connectRemote({}, ''), /FIXPROM_API_KEY/);
});

test('preserves dynamic tools, resources, tool results and request IDs', async () => {
  const results = {
    initialize: { capabilities: { resources: {}, tools: {} } },
    'tools/list': { tools: [{ name: 'future_tool', inputSchema: { type: 'object' } }] },
    'resources/list': { resources: [] },
    'resources/read': { contents: [{ text: 'widget' }] },
    'tools/call': { isError: true, content: [{ type: 'text', text: 'failed' }] },
  };
  const send = await relay((url, options) => {
    assert.equal(url, 'https://www.fixprom.com/api/mcp');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.Authorization, 'Bearer test-only');
    const { id, method, params } = JSON.parse(options.body);
    assert.deepEqual(params, { name: 'future_tool' });
    return Response.json({ jsonrpc: '2.0', id, result: results[method] });
  });
  for (const [method, result] of Object.entries(results)) {
    assert.deepEqual(await send({ id: 0, method, params: { name: 'future_tool' } }),
      { jsonrpc: '2.0', id: 0, result });
  }
});

test('does not reply to notifications and handles ping locally', async () => {
  let calls = 0;
  const send = await relay(() => { calls++; return new Response(null, { status: 202 }); });
  assert.equal(await send({ method: 'notifications/initialized' }), undefined);
  assert.equal(await send({ method: 'notifications/cancelled' }), undefined);
  assert.deepEqual((await send({ id: 2, method: 'ping' })).result, {});
  assert.equal(calls, 1);
});

test('handles transport errors without leaking upstream bodies', async () => {
  for (const request of [
    () => new Response('private', { status: 401 }),
    () => Response.json({ jsonrpc: '2.0', id: 42, result: {} }),
    () => { throw new Error('private'); },
  ]) {
    const send = await relay(request);
    const reply = await send({ method: 'tools/list', id: 'abc' });
    assert.equal(reply.id, 'abc');
    assert.ok(reply.error);
    assert.doesNotMatch(reply.error.message, /private/);
  }
});

test('legacy gateway distinguishes HTTP and application failures from success', async () => {
  for (const [status, success, expected] of [[401, false, true], [200, false, true], [200, true, false]]) {
    assert.equal((await gatewayResult(Response.json({ success }, { status }))).isError, expected);
  }
});
