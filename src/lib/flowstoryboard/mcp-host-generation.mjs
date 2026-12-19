export function mcpHostInputs(args = {}) {
  // Keep reference media in the chat host.
  const omitted = ['modelImage', 'productImage', 'imageADataUrl', 'imageBDataUrl', 'imageAUrl', 'imageBUrl', 'customApiKey', 'quoteToken', 'acceptedCredits', 'hostStatus'];
  return Object.fromEntries(Object.entries(args || {}).filter(([key]) => !omitted.includes(key)));
}
