# Remote MCP generation in Gemini, ChatGPT and Claude

The remote connector authenticates the user, supplies catalog data, guides the three-step intake and validates storyboard JSON. The current chat application handles ideas, attachment analysis, storyboards and optional images in the user's chat. Send only visual descriptions through the intake. Keep image files in chat.

Show Image JSON, Video JSON and per-panel prompts before invoking native image generation. If generation is unavailable, fails or reaches the user's limit, keep the safe text output and stop. Respect safety refusals. Omit web pricing and balance notices throughout the flow.

The remote server no longer exposes a render tool. The Developer API rejects signed internal MCP generation requests before looking up a profile or selecting a provider. Old render offers cannot be redeemed through this gateway. Web Studio and direct Developer API billing remain separate.

## Verification

Run the MCP chat and credit policy tests. Check that product intake and generated instructions contain no pricing, that retired render calls fail without network access and that the public health endpoint reports version 2.13.0 with 17 tools. Refresh the client tool list when testing a previously connected account.
