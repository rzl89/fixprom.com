# BYOK provider audit — 2026-12-26
Source baseline: c5c75e46. Provider docs were reviewed without sending any live generation requests or accessing a production API key.

## Supported workflow and boundaries

- OpenRouter is an explicit user-key connector, not a direct connection to OpenAI, Google or other underlying providers. The user pays their own OpenRouter credits. Store the API key only in the existing encrypted user vault, verify with GET /key, fetch the official model catalogs; do not use an operator key or automatically switch to another provider/model. Selection is scoped to the signed-in account and browser. Text/vision model must advertise JSON support and image input; image model must accept reference images. Provider access, billing and individual endpoint capabilities remain subject to the user's account.
- Web Studio calls the existing prompt/scene engine and normalizes actual OpenRouter chat and image responses. Image data must be valid raster and within Vercel response limits. No changes to MCP host-only generation; raw OpenRouter keys are not forwarded to the direct developer API.
- BYOK video studio discovers OpenRouter video models and their advertised durations, ratios, resolutions and first-frame support, requiring explicit parameters. It uses asynchronous submit/poll and a signed account-bound task reference, not a platform API key or an untrusted provider URL. Signed output URLs expire. The user can download completed video clips; full storyboard-to-video batch assembly is a later feature.
- Existing direct native adapters have narrower, documented compatibility catalogs; the presence of a saved credential is not proof of paid generation capability. Legacy direct Veo (Gemini Developer API), Sora, Pika/fal, and Tencent Hunyuan legacy TC3 video routes are disabled for new renders, without removing saved key records. Google and OpenAI general API credential checks are separate from video capability. Tencent TokenHub and Gemini Omni native async/storage migration require separately designed adapters. Kling legacy T2V is preserved; its current principal documentation could not be independently opened. No claim of Kling I2V support.
- Existing direct project dispatch validates project ownership and records a pending job before sending a request. OpenRouter dynamic studio has signed task tokens but does not yet persist a cross-session job history. Legacy dynamic studio does not yet have a durable job table. Provider timeouts may be ambiguous; users should check provider activity before manually resubmitting. No automatic retry of rejected PixVerse generation.
- Existing BYOK keys are never silently substituted with admin keys when eligibility or key validation fails. Failure of a request is not evidence of a provider refund; check provider billing. Keep the original admin credit rules and MCP eligibility unchanged.

## Principal documentation / compatibility evidence

| Provider / surface | Source | Audit decision |
|---|---|---|
| OpenRouter authentication/catalog | https://openrouter.ai/docs/api_reference/authentication ; https://openrouter.ai/docs/quickstart ; https://openrouter.ai/docs/api_reference/limits | Explicit user bearer, GET key, no automatic fallback |
| OpenRouter image | https://openrouter.ai/docs/guides/overview/multimodal/image-generation | Dedicated image endpoint, reference input and actual raster bytes |
| OpenRouter video | https://openrouter.ai/docs/api_reference/videos ; https://openrouter.ai/docs/cookbook/video-generation/image-to-video | Live parameters, first frame, owner-bound polling, signed downloads |
| Google Gemini | https://aistudio.google.com/docs/deprecations#veo-deprecated-models ; https://aistudio.google.com/docs/omni | Direct Veo retired; Omni is a different API, do not rename old endpoint |
| OpenAI | https://developers.openai.com/api/docs/deprecations | Sora Videos API retired; do not dispatch |
| Runway | https://docs.dev.runwayml.com/api/ ; https://docs.dev.runwayml.com/guides/models/ ; https://docs.dev.runwayml.com/assets/inputs/ | Explicit T2V/I2V, model and duration compatibility |
| BytePlus | https://docs.byteplus.com/en/docs/ModelArk/create-video-generation-task-api ; https://docs.byteplus.com/en/docs/ModelArk/model-list | Legacy Seedance 1.0 Pro, preserve first frame and duration |
| Luma | https://docs.lumalabs.ai/docs/video-generation ; https://docs.lumalabs.ai/reference/creategeneration | Ray2 legacy, first-frame keyframe and explicit duration |
| Alibaba | https://www.alibabacloud.com/help/en/model-studio/legacy-wan-text-to-video-api-reference ; https://www.alibabacloud.com/help/en/model-studio/legacy-image-to-video-api-reference | Wan 2.2 compatibility, correct image field and 480p parameter |
| MiniMax | https://platform.minimax.io/docs/api-reference/video-generation-t2v ; https://platform.minimax.io/docs/api-reference/video-generation-v2-create | Documented Hailuo legacy; H3 V2 is separate |
| PixVerse | https://docs.platform.pixverse.ai/image-to-video-generation-13016633e0 ; https://docs.platform.pixverse.ai/model-capability-map-2394982m0 ; https://docs.platform.pixverse.ai/billing-and-usage-2394984m0 | Single generation request, reference image, balance probe |
| Kling | https://app.klingai.com/global/dev/document-api | Principal page blocked/JS-only in audit; limited legacy T2V only |
| Renderful | https://renderful.ai/docs | Existing direct live catalog retained, credential redirect blocked |
| Pika/fal | https://fal.ai/changelog ; https://blog.fal.ai/pika-api-is-now-powered-by-fal/ | Old endpoint removed; no silent substitute |
| Tencent | https://indonesia.tencentcloud.com/ind/document/product/1300/83716 | Current TokenHub differs from legacy TC3; disable unverified video adapter |

## Verification
All tests use fake credentials/mock fetch; no production key, render, token or credit usage. Full CI required before release. A real user-account connection and generation test are not claimed. 
