/** MCP eligibility is independent of current plan and credit balance. */
export async function readMcpEntitlement(db, userId, signal) {
  let query = db.from('mcp_lifetime_entitlements').select('user_id, revoked_at').eq('user_id', userId);
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error('MCP_ENTITLEMENT_LOOKUP_FAILED');
  return Boolean(data && data.revoked_at == null);
}
