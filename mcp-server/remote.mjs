const endpoint = 'https://www.fixprom.com/api/mcp';

export async function connectRemote(transport, apiKey, request = fetch) {
  const key = apiKey?.trim();
  if (!key) throw new Error('Mode remote memerlukan FIXPROM_API_KEY.');

  transport.onmessage = async (message) => {
    if (!('method' in message)) return;
    const { id, method } = message;
    if (method === 'ping' && id !== undefined) {
      return transport.send({ jsonrpc: '2.0', id, result: {} });
    }
    if (id === undefined && method !== 'notifications/initialized') return;

    let response;
    try {
      const res = await request(endpoint, {
        method: 'POST',
        redirect: 'error',
        headers: {
          Authorization: 'Bearer ' + key,
          'Content-Type': 'application/json',
          Accept: 'application/json, text/event-stream',
        },
        body: JSON.stringify(message),
        signal: AbortSignal.timeout(300000),
      });
      if (id === undefined) {
        await res.body?.cancel();
        return;
      }
      if (!res.ok) {
        await res.body?.cancel();
        response = { jsonrpc: '2.0', id, error: { code: -32000, message: 'Fixprom HTTP ' + res.status } };
      } else {
        response = await res.json();
        if (response?.jsonrpc !== '2.0' || response.id !== id ||
            ('result' in response) === ('error' in response)) throw new Error();
      }
    } catch {
      if (id === undefined) return;
      response = { jsonrpc: '2.0', id, error: { code: -32603, message: 'Respons MCP Fixprom tidak tersedia atau tidak valid.' } };
    }
    await transport.send(response);
  };
  await transport.start();
}
