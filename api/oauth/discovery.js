/**
 * OAuth 2.0 Discovery Endpoint
 * Supports:
 * 1. RFC 9728: OAuth Protected Resource Metadata
 *    /.well-known/oauth-protected-resource
 * 2. RFC 8414: OAuth Authorization Server Metadata
 *    /.well-known/oauth-authorization-server
 * 3. OpenID Connect Discovery
 *    /.well-known/openid-configuration
 */
export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const url = req.url || '';

  // RFC 9728 — OAuth Protected Resource Metadata
  if (url.includes('protected-resource')) {
    return res.status(200).json({
      resource: 'https://fixprom.com/api/mcp',
      authorization_servers: ['https://fixprom.com'],
      scopes_supported: ['mcp'],
      bearer_methods_supported: ['header'],
    });
  }

  // RFC 8414 & OpenID Connect — Authorization Server Metadata
  return res.status(200).json({
    issuer: 'https://fixprom.com',
    authorization_endpoint: 'https://fixprom.com/api/oauth/authorize',
    token_endpoint: 'https://fixprom.com/api/oauth/token',
    jwks_uri: 'https://fixprom.com/api/oauth/discovery',
    scopes_supported: ['mcp', 'openid'],
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
    service_documentation: 'https://fixprom.com/developer-tools',
  });
}
