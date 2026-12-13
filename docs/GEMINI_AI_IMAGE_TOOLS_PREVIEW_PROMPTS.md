# Fixprom — Gemini Preview Image Prompt Pack

**Scope:** 76 active tools (73 curated templates + 3 flagship studios)  
**Language:** English  
**Target:** one representative preview image per tool  
**Gallery card:** 16:9 center crop

## How to use

1. Open Gemini with image generation enabled.
2. Copy one prompt block for a tool into a new Gemini message.
3. Submit it as written. These preview prompts do not require you to attach a reference image.
4. Export the result as WebP or high-quality JPEG using the suggested filename.

## Shared preview rules

- Generate the finished image itself. Do not return an explanation, a new prompt, a webpage, a software interface, a UI card, a device mockup, or a screenshot.
- Treat each source engine template as the visual specification. Preserve its actual purpose, subject type, composition, camera direction, lighting, material, native aspect ratio, number of panels/views, and negative constraints.
- If a tool normally expects an uploaded reference image, create one coherent fictional demo reference concept internally and treat it as the reference. Keep the same synthetic identity/product/food/object consistent wherever the engine requires reference fidelity.
- Replace unrelated sample brand names, named products, example people, or copyrighted character examples with a neutral fictional demo subject, unless the tool's purpose specifically requires branding or a specific user-provided name.
- Do not invent factual product benefits, prices, certifications, customer endorsements, medical claims, or guarantees. Use readable typography only when the engine explicitly requires it.
- Follow the engine's native output ratio and exact layout. The website gallery displays thumbnails in a 16:9 frame with a center crop, so keep the main subject and essential labels/panels within a central horizontal safe area without deleting required cells or distorting the engine's native layout.
- Produce one representative preview per tool. For tools with multiple variations, the prompt below uses the first/default variation in the Fixprom interface unless the section explicitly says otherwise.



## Photography

### 01. Cinematic Selfie Identity Lock

- **Tool ID:** `cinematic-selfie-identity-lock`
- **Category:** Photography
- **Purpose:** Turn an uploaded selfie into a cinematic portrait while preserving the person's recognizable identity.
- **Preview filename:** `cinematic-selfie-identity-lock.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Cinematic Selfie Identity Lock

TOOL ID: cinematic-selfie-identity-lock

CATEGORY: Photography

TOOL PURPOSE: Turn an uploaded selfie into a cinematic portrait while preserving the person's recognizable identity.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose identity or appearance should guide the image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
{
  "type": "image_generation_prompt",
  "language": "en",
  "style": "hyper-realistic cinematic selfie photography",
  "aspect_ratio": "9:16",
  "identity_preservation": {
    "use_reference_image": true,
    "strict_identity_lock": true,
    "alter_face": false,
    "alter_skin": false,
    "alter_hair": false,
    "alter_gender": false,
    "notes": "Preserve identical facial features, skin texture, hair, glasses, age, and gender from the uploaded reference image. No synthetic skin or sculptural look."
  },
  "subject": {
    "gender": "female",
    "capture_method": "selfie taken by the subject herself",
    "pose": {
      "selfie_arm": {
        "description": "one arm fully straight and completely extended upward holding the camera that takes the selfie",
        "visibility": "arm clearly visible, straight and dominant in frame",
        "camera_visibility": "the selfie camera device itself must NOT be visible in the frame"
      },
      "product_arm": {
        "description": "the other arm fully extended toward the camera holding the attached Canon camera",
        "importance": "product is closest to the camera and visually dominant"
      },
      "head": {
        "tilt": "slightly tilted toward the selfie camera"
      },
      "expression": "natural and relaxed facial expression"
    },
    "body_visibility": "full body visible from head to toe",
    "feet": "feet clearly touching the road surface"
  },
  "composition": {
    "perspective": "natural selfie perspective at chest height",
    "camera_angle": "extreme top-down angle, camera above the subject looking directly downward",
    "layer_depth": [
      "product (closest to camera)",
      "face",
      "full body",
      "city environment (background)"
    ]
  },
  "scale_and_perspective": {
    "effect": "forced perspective",
    "subject_scale": "the woman appears extremely giant",
    "buildings_scale": "buildings appear much smaller, reaching no higher than her knees",
    "dominance": "the subject visually dominates the entire scene",
    "realism": "inspiring scale while remaining physically believable"
  },
  "environment": {
    "location": "real urban intersection",
    "elements": [
      "pedestrian crosswalk",
      "road markings",
      "traffic signs",
      "cars",
      "bicycles",
      "pedestrians at realistic human scale"
    ],
    "setting": "ground-level urban environment"
  },
  "lighting": {
    "type": "natural daylight",
    "conditions": "clear or lightly cloudy sky",
    "shadows": "soft and realistic",
    "restrictions": "no fantasy or dramatic lighting"
  },
  "product_rules": {
    "usage": "use the uploaded Canon product exactly as provided",
    "distortion": "none",
    "logo": "unchanged",
    "appearance": "natural reflections and realistic highlights only"
  },
  "camera_quality": {
    "realism": "maximum photorealism",
    "depth": "clear separation of foreground, subject, and background",
    "artifacts": "none"
  },
  "constraints": [
    "No AI-art look",
    "No plastic or sculpted skin",
    "No distortion of face or body",
    "No extra limbs or incorrect anatomy",
    "No text or watermarks",
    "No visible selfie camera device"
  ],
  "output_goal": "Create a hyper-realistic cinematic selfie image of a woman using her exact reference identity, captured from an extreme top-down perspective in a real urban crosswalk, with forced perspective scale, natural daylight, and a Canon camera product prominently held toward the lens."
}

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 02. Face-Preserved Fashion Editorial

- **Tool ID:** `face-preserved-fashion-editorial`
- **Category:** Photography
- **Purpose:** Create a fashion editorial portrait using the uploaded person photo as the identity reference.
- **Preview filename:** `face-preserved-fashion-editorial.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Face-Preserved Fashion Editorial

TOOL ID: face-preserved-fashion-editorial

CATEGORY: Photography

TOOL PURPOSE: Create a fashion editorial portrait using the uploaded person photo as the identity reference.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose identity or appearance should guide the image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Using the uploaded reference image STRICTLY, preserve the same woman’s face, identity, age, facial structure, skin tone, and natural expression with 100% accuracy. No facial alteration, beautification, or identity change.\n\nGenerate a highly realistic cinematic fashion editorial photoshoot featuring a stylish adult woman leaning casually against a warm beige textured wall. Her body is slightly angled, one shoulder gently resting on the wall, conveying relaxed confidence, elegance, and quiet strength.\n\nOutfit:\nShe wears a loose pastel blue button-down shirt with softly rolled-up sleeves, styled effortlessly. Paired with tailored white relaxed-fit trousers that drape naturally. Footwear consists of clean minimalist white or soft blue-white sneakers, maintaining a modern, understated luxury feel.\n\nPose & Expression:\nShe stands with natural posture — one hand casually placed in her trouser pocket, the other delicately holding a small white daisy flower. Her facial expression is calm, self-assured, and serene, with a soft editorial gaze slightly away from the camera. Emotion feels confident yet gentle.\n\nHair & Makeup:\nHair is neatly styled in a natural, modern look (soft waves, low ponytail, or loose bun). Makeup is minimal and refined — clean skin, subtle blush, neutral lips, no heavy contouring or glow.\n\nLighting & Atmosphere:\nWarm natural sunlight streams from the side, creating soft highlights along her face and clothing, with gentle shadows adding depth to the textured wall. The mood is airy, sunlit, and cinematic.\n\nVisual Style:\nHigh-end fashion editorial aesthetic with realistic skin texture, crisp fabric details, refined neutral color palette, and elegant composition.\n\nCamera & Quality:\nProfessional fashion photography style, shallow depth of field, cinematic framing, ultra-realistic 8K quality, sharp focus on subject with smooth background falloff.\n\nOverall Feel:\nModern, minimal, sun-drenched lifestyle fashion campaign — confident, graceful, and timeless.",
  
  "style": "cinematic, high-end female fashion editorial",
  "lighting": "warm natural sunlight with soft shadows",
  "background": "minimal beige textured wall, sunlit",
  "quality": "ultra-realistic, 8K, ultra-sharp",
  "camera": "professional fashion photography, shallow depth of field",
  "mood": "clean, modern, elegant, confident, relaxed"

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 03. Black & White Fashion Portrait

- **Tool ID:** `black-white-fashion-portrait`
- **Category:** Photography
- **Purpose:** Create a refined monochrome editorial portrait from the uploaded model reference.
- **Preview filename:** `black-white-fashion-portrait.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Black & White Fashion Portrait

TOOL ID: black-white-fashion-portrait

CATEGORY: Photography

TOOL PURPOSE: Create a refined monochrome editorial portrait from the uploaded model reference.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose identity or appearance should guide the image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Use the attached image of the model as facial reference and physical features. Black and white high-fashion editorial portrait of uploaded person, wearing a loose white blouse. She poses with one arm raised, partially covering her face while holding her hair up, creating a dramatic and artistic composition. Her gaze is intense and captivating, directed toward the camera, exuding a strong, enigmatic aura. Background: minimalist plain wall with sharp natural daylight casting defined shadows, adding depth and contrast. Lighting: harsh natural sunlight, high-contrast setup highlighting facial contours, sharp cheekbones, and texture of the hair and fabric. Pose: bold and expressive, arm lifted framing the face, emphasizing raw emotion and editorial style. Camera: eye-level angle, close-up framing focusing on facial expression, texture, and dramatic shadow play. Captured with a Canon EOS R5 full-frame DSLR, 85mm f/1.8 lens for crisp detail, tonal depth, and fine grain. Style: high-fashion editorial in monochrome.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 04. Night Station Streetwear Portrait

- **Tool ID:** `night-station-streetwear-portrait`
- **Category:** Photography
- **Purpose:** Place the person from the uploaded photo into a cinematic night-station streetwear scene.
- **Preview filename:** `night-station-streetwear-portrait.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Night Station Streetwear Portrait

TOOL ID: night-station-streetwear-portrait

CATEGORY: Photography

TOOL PURPOSE: Place the person from the uploaded photo into a cinematic night-station streetwear scene.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose identity or appearance should guide the image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A high quality mixed media portrait of a trendy young man (using my uploaded person photo) standing on a train station platform at night. The subject is posing coolly, holding the strap of an olive backpack with one hand. He is wearing a stylish streetwear outfit with an oversized layered black hoodie, gray sweatpants, and chunky sneakers.

The background features a realistic KRL Jabodetabek Commuter Line train side view with its signature red striping, with the train doors wide open, bathed in bright cinematic station lighting and city night ambiance.

Surrounding the realistic main subject are several cute 3D style chibi versions of himself, same outfit and same face. These chibis are interacting playfully, one sitting on his shoulder, one climbing his leg, and another peeking out from the backpack.

Overlay the image with vibrant hand drawn doodle effects, white drawn outlines around the subject, playful scribbles, stars, sparkles, electric sparks, and floating white and black handwritten slogans like “forever young”, “krl”, “night”, and “gen z vibes”. The style should seamlessly blend hyper realistic photography with colorful flat cartoon illustrations while keeping the face and body shape unchanged.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 05. Smartphone Surreal Portrait Composite

- **Tool ID:** `smartphone-surreal-portrait-composite`
- **Category:** Photography
- **Purpose:** Build a surreal dimensional-break composition featuring the person from the uploaded photo.
- **Preview filename:** `smartphone-surreal-portrait-composite.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Smartphone Surreal Portrait Composite

TOOL ID: smartphone-surreal-portrait-composite

CATEGORY: Photography

TOOL PURPOSE: Build a surreal dimensional-break composition featuring the person from the uploaded photo.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose identity or appearance should guide the image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A hyper-realistic surreal composite scene set on a wooden tabletop. A large oversized smartphone dominates the frame, creating a strong dimensional-break illusion. On the phone screen, the woman from the reference image appears much larger in a close-up winter environment, smiling happily while holding a clear glass with a visible Pepsi logo on it.

A real human hand pours dark Pepsi cola from a cold bottle covered in condensation droplets directly toward the phone screen. The liquid visually breaks through the display and flows into the glass she is holding inside the screen, creating a powerful surreal effect.

A closed book and a black pen sit on the wooden table beside the oversized phone to emphasize scale distortion. Warm natural lighting, soft cinematic shadows, ultra-sharp liquid splash details, hyper-realistic skin texture, realistic reflections on glass and screen, surreal cinematic advertising look, professional commercial photography quality, 8K realism.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 06. Vintage Character Fashion Editorial

- **Tool ID:** `vintage-character-fashion-editorial`
- **Category:** Photography
- **Purpose:** Reimagine the uploaded person in a vintage fashion editorial scene.
- **Preview filename:** `vintage-character-fashion-editorial.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Vintage Character Fashion Editorial

TOOL ID: vintage-character-fashion-editorial

CATEGORY: Photography

TOOL PURPOSE: Reimagine the uploaded person in a vintage fashion editorial scene.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose identity or appearance should guide the image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
The generated image uses the uploaded image as a reference for the character, wearing a high-necked, tight-fitting black long-sleeved dress. A cluster of withered wood and orange-pink flowers lies beside an old newsstand, the grainy texture of vintage film interwoven, the blurred background with noticeable trailing shadows, and the double-image effect creating a fantastical atmosphere. A bewitchingly beautiful girl, carrying flowers, is shown in profile, her fair skin delicate and translucent. Her exquisite face is blurred with motion, the outline of her figure slightly swaying with the panning camera, the soft focus making the image even more hazy and languid. A warm-toned, low-saturation filter enhances the effect, her long, backlit hair glowing with a soft glow, the messy strands sweeping wildly across her jawline, the details concealing a captivating yet dangerous allure. Cute movements add dynamism, the motion blur blending with the film grain, creating a trendy, Instagram-worthy image while the blurred image outlines a dynamic scene full of story, cleverly balancing bewitching and sweetness.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## Illustration & 3D

### 07. Industrial Packaging Reference Sheet

- **Tool ID:** `industrial-packaging-reference-sheet`
- **Category:** Illustration & 3D
- **Purpose:** Create a professional 3D packaging design sheet from an uploaded package reference.
- **Preview filename:** `industrial-packaging-reference-sheet.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Industrial Packaging Reference Sheet

TOOL ID: industrial-packaging-reference-sheet

CATEGORY: Illustration & 3D

TOOL PURPOSE: Create a professional 3D packaging design sheet from an uploaded package reference.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Packaging Reference — required: Upload a clear photo of the package or packaging design.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Using the attached image, create an illustration sheet of professional industrial design packaging for the package (PACKAGE TYPE). A centered heroic 3D rendering with realistic materials, soft studio lighting and commercial quality finishes. Surrounded by technical views: front, side, top, bottom, oblique perspective and flat position. Include sketches of the frame structure, crease lines, seam details, and size arrows in millimeters. Show materials and finishes (matte, glossy print, plastic, paper, glass, etc.) in handwritten annotations. Add color swatches, realistic product illustrations, and subtle shadows. Clean sketchbook background, realistic rendering + pencil sketch style, modern design design, ultra-detailed, portfolio ready.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 08. 3D Character Caricature

- **Tool ID:** `3d-character-caricature`
- **Category:** Illustration & 3D
- **Purpose:** Transform an uploaded person reference into a stylized 3D caricature.
- **Preview filename:** `3d-character-caricature.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: 3D Character Caricature

TOOL ID: 3d-character-caricature

CATEGORY: Illustration & 3D

TOOL PURPOSE: Transform an uploaded person reference into a stylized 3D caricature.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose identity or appearance should guide the image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Create an exaggerated stylized 3D caricature character portrait with strong intentional deformation and a clean, controlled surface finish. Use the person from the ATTACHED REFERENCE PHOTO. Preserve the subject’s identity, facial likeness, skin tone, and defining features, but reinterpret them into a bold caricatured 3D form with an elongated neck, oversized head-to-neck ratio, droopy eyelids, heavy lips, and slightly asymmetrical facial structure. Render as a human-like 3D character with smooth, studio-clean skin and intentionally designed detail, avoiding random texture or noise. Style with bold accessories such as round or oval glasses, hoop earrings, gold chains, headscarves or bandanas, and street-luxury clothing. Use neutral studio lighting with soft shadows and even illumination, no dramatic contrast, against a plain neutral grey or off-white background. The overall aesthetic should feel weird, fashion-forward, collectible, and character-driven rather than cute or realistic. Ultra high definition, premium cinematic 3D render quality, hyper realistic hyper realism, clean materials, no freckles, no dirt, no grain, no noise, no speckling, no text, no logos, no watermarks. Aspect ratio 4:5

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 09. 3D Character Sticker Generator

- **Tool ID:** `3d-character-sticker-generator`
- **Category:** Illustration & 3D
- **Purpose:** Create a consistent 3-by-3 sticker set based on an uploaded person photo.
- **Preview filename:** `3d-character-sticker-generator.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: 3D Character Sticker Generator

TOOL ID: 3d-character-sticker-generator

CATEGORY: Illustration & 3D

TOOL PURPOSE: Create a consistent 3-by-3 sticker set based on an uploaded person photo.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose identity or appearance should guide the image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Create a premium Pixar-style 3D character sticker set that is clearly recognizable as the same person. Use the uploaded image as the ONLY facial reference.
Output Requirements:
3×3 grid layout (9 stickers total)
Final aspect ratio: 4:5
Ultra high resolution (8K)
Clean cream background
Each sticker is separated with clear spacing
Add a subtle drop shadow under each sticker for depth
Character Identity (VERY IMPORTANT):
MUST preserve exact facial structure, hairstyle, grooming details, and unique features from the uploaded image
Maintain high likeness accuracy
Do NOT over beautify or alter identity beyond recognition
Style:
Pixar-style 3D animation
Glossy, high-end rendering
Soft global illumination
Smooth shading
High-detail facial textures
Framing:
All stickers must be head and shoulders (portrait close-up) only
No full-body or mid-body shots allowed
Focus tightly on face and upper shoulders to emphasize expressions
Outfit:
Modern casual and slightly stylized clothing
Each sticker must have a different outfit (no repetition at all)
Clean, minimal, and visually appealing for sticker use
Expressions & Poses (9 variations):
1. Happy smile
2. Laughing
3. Cool (with sunglasses)
4. Angry/serious
5. Surprised
6. Thinking
7. Wink
8. Love (heart eyes and heart gesture)
9. Thumbs up
Sticker Design:
Bold, clean outline
Slightly exaggerated cartoon proportions
Strong emphasis on facial expressions
Optimized for digital sticker platforms
Each sticker must have a smooth rounded bottom cutout (semi-curved base)
No text
Lighting:
Soft studio lighting
Subtle rim light for depth and separation
Goal:
Create a highly engaging, cute, and expressive sticker pack that feels premium and collectable.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 10. Palm-Sized Chibi Character

- **Tool ID:** `palm-sized-chibi-character`
- **Category:** Illustration & 3D
- **Purpose:** Turn the uploaded character into a miniature chibi figure interacting with a hand.
- **Preview filename:** `palm-sized-chibi-character.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Palm-Sized Chibi Character

TOOL ID: palm-sized-chibi-character

CATEGORY: Illustration & 3D

TOOL PURPOSE: Turn the uploaded character into a miniature chibi figure interacting with a hand.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose identity or appearance should guide the image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A mini chibi version of the character in the uploaded image, with a big head and small body, sitting on an open left palm for realistic scale. A right hand gently pressing its cheek with an index finger. The character looks annoyed and pouty — puffed cheeks, slightly frowning, squinting eyes. Ultra-detailed chibi style, soft pastel colors, smooth texture, clean lighting, shallow depth of field, strong focus on facial expression and hand interaction, vertical composition 4:5 ratio.​​​​​​​​​​​​​​​​

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 11. Photo-to-3D Character Transfer

- **Tool ID:** `photo-to-3d-character-transfer`
- **Category:** Illustration & 3D
- **Purpose:** Transfer the uploaded person's identity, pose, and composition into a stylized 3D character.
- **Preview filename:** `photo-to-3d-character-transfer.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Photo-to-3D Character Transfer

TOOL ID: photo-to-3d-character-transfer

CATEGORY: Illustration & 3D

TOOL PURPOSE: Transfer the uploaded person's identity, pose, and composition into a stylized 3D character.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose identity or appearance should guide the image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
{
 "task": "image_style_transfer_3d_character",
 "input": {
 "source_image": "USER_UPLOADED_IMAGE",
 "preserve_identity": true,
 "preserve_pose": true,
 "preserve_composition": true
 },
 "style_reference": {
 "render_style": "stylized_3d_character",
 "aesthetic": "soft_minimal_cartoon_3d",
 "inspiration": [
 "pixar_like_but_more_minimal",
 "toy_figure_render",
 "clean_product_character_design"
 ]
 },
 "character_design": {
 "skin": {
 "material": "smooth_matte_plastic",
 "texture": "soft_uniform",
 "subsurface_scattering": "gentle"
 },
 "facial_features": {
 "eyes": "half_closed_bored_expression",
 "eyelids": "heavy",
 "nose": "rounded_simplified",
 "mouth": "flat_neutral",
 "ears": "simplified_rounded"
 },
 "emotion": "unimpressed_calm_bored"
 },
 "clothing": {
 "style": "minimal_streetwear",
 "details": "no_logos_no_patterns",
 "fabric": "soft_matte"
 },
 "accessories": {
 "headwear": "simple_baseball_cap_optional",
 "ear_accessories": "wireless_earbuds_optional"
 },
 "lighting": {
 "setup": "studio_softbox",
 "shadows": "very_soft",
 "contrast": "low",
 "highlights": "subtle"
 },
 "background": {
 "type": "solid_color",
 "color_palette": [
 "muted_green",
 "pastel_tone"
 ],
 "gradient": "none"
 },
 "camera": {
 "angle": "front_facing",
 "framing": "medium_close_up",
 "lens": "50mm_equivalent",
 "distortion": "none"
 },
 "render_quality": {
 "resolution": "high",
 "edges": "clean",
 "noise": "none",
 "realism_balance": "stylized_over_realistic"
 },
 "output": {
 "consistency": "high",
 "style_strength": "strong",
 "photorealism": false
 }
}

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 12. Frosted Glass Product Packaging

- **Tool ID:** `frosted-glass-product-packaging`
- **Category:** Illustration & 3D
- **Purpose:** Recreate the uploaded packaging as a translucent frosted-glass 3D object.
- **Preview filename:** `frosted-glass-product-packaging.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Frosted Glass Product Packaging

TOOL ID: frosted-glass-product-packaging

CATEGORY: Illustration & 3D

TOOL PURPOSE: Recreate the uploaded packaging as a translucent frosted-glass 3D object.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Packaging Reference — required: Upload a clear photo of the package or packaging design.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A hyper-detailed 3D frosted translucent glass version of the attached product packaging, maintaining accurate proportions and original colors, semi-transparent material with realistic refraction and soft internal glow, smooth softened corners, subtle surface texture, embossed branding details integrated into the glass, centered on a light gray background, floating gently with a soft shadow below, natural studio lighting, clean minimal layout, high-end product visualization style

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## Product & Brand

### 13. Product Flat-Lay Studio

- **Tool ID:** `product-flat-lay-studio`
- **Category:** Product & Brand
- **Purpose:** Susun foto produk dari atas dengan pilihan komposisi bersih minimalis atau komposisi bahan dan elemen pendukung.
- **Preview filename:** `product-flat-lay-studio.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Product Flat-Lay Studio

TOOL ID: product-flat-lay-studio

CATEGORY: Product & Brand

TOOL PURPOSE: Susun foto produk dari atas dengan pilihan komposisi bersih minimalis atau komposisi bahan dan elemen pendukung.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: Clean Product Flat-Lay (`clean-flatlay`).

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear product photo. Preserve its shape, color, label, and distinctive details.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Create top-down flat lay product photo. Use the uploaded product as the main object, centered. Analyze the product type from the photo and automatically choose matching props/ingredients for an aesthetic flat lay around it (minimal, premium, on-brand). Preserve exact geometry, size, colors, label design, and all text on the product (no changes). Warm beige seamless background, soft directional sunlight, crisp realistic shadow. 
Ultra-realistic macro product photography, 100mm lens look, f/8, sharp focus, clean composition, no extra text, 8k, format 2:3.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 14. Product Advertising Storyboard

- **Tool ID:** `product-9-panel-campaign-storyboard`
- **Category:** Product & Brand
- **Purpose:** Mesin fotografi komersial 8K hiper-realistis (Dynamic Splash Module 1, Hero Moody Splash Module 2, atau Storyboard 9-Panel) dari tepat 1 foto produk.
- **Preview filename:** `product-9-panel-campaign-storyboard.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Product Advertising Storyboard

TOOL ID: product-9-panel-campaign-storyboard

CATEGORY: Product & Brand

TOOL PURPOSE: Mesin fotografi komersial 8K hiper-realistis (Dynamic Splash Module 1, Hero Moody Splash Module 2, atau Storyboard 9-Panel) dari tepat 1 foto produk.

OUTPUT TYPE: single-image; supported native aspect ratios: 3:4, 4:5, 9:16, 1:1, 16:9.

Selected UI default variation: Module 1 · Dynamic 3/4 Splash Studio (8K) (`dynamic_splash`).

REFERENCE / INPUT SLOTS:
1. Single Product Reference (1 Product Only) — required: Upload ONLY 1 clear product photo. Keep its exact shape, color, branding, and label intact across the generated commercial visual.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
MASTER PROMPT ENGINE — MODULE 1: DYNAMIC 3/4 HIGH-SPEED SPLASH COMMERCIAL PHOTOGRAPHY (SINGLE UPLOADED PRODUCT):
{
  "global_settings": {
    "resolution": "8K ultra-high-definition",
    "aspect_ratio": "3:4 vertical (or exact requested ratio)",
    "style": "hyper-realistic AI-edited commercial product photography",
    "sharpness": "extreme clarity, micro-detail visibility",
    "lighting_quality": "cinematic studio lighting with controlled highlights and shadows",
    "motion_freeze": "high-speed capture, frozen splashes and particles",
    "noise": "none",
    "artifacts": "none"
  },
  "subject": {
    "source": "Reference Image 1 ONLY — preserve 100% original product shape, material, color, cap/packaging, and printed branding/label verbatim (do NOT invent sample coffee/protein labels)",
    "surface_details": "micro-condensation droplets across body where natural to the product"
  },
  "pose_and_orientation": {
    "position": "slightly tilted to the right",
    "angle": "three-quarter view",
    "motion_feel": "dynamic, leaning into splash"
  },
  "liquid_and_motion": {
    "liquid_color": "harmonized creamy swirl, translucent serum/elixir, or sparkling fluid matched naturally to Reference Image 1",
    "texture": "smooth, silky, fluid",
    "motion": "swirling high-speed splash rising around product base and sides"
  },
  "floating_elements": {
    "ingredients": "fresh natural fruits, botanicals, or core ingredients true to Reference Image 1 at multiple depths",
    "foliage": "crisp small green leaves with visible veins",
    "droplets": "frozen spherical droplets and mist suspended mid-air"
  },
  "background": {
    "color_gradient": "dark blue to warm amber atmospheric studio gradient",
    "bokeh": "soft circular light particles scattered throughout"
  },
  "surface_and_reflection": {
    "base": "matte studio ground with subtle liquid pooling",
    "shadow_style": "soft separated shadow under the single hero product"
  }
}
Render ONE 8K commercial hero photograph starring ONLY the uploaded product in Reference Image 1. No second product, no fabricated logos, no noise or artifacts.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 15. Product Identity Protection Ad

- **Tool ID:** `product-identity-protection-ad`
- **Category:** Product & Brand
- **Purpose:** Generate a commercial product visual while protecting the original shape, label, and identity.
- **Preview filename:** `product-identity-protection-ad.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Product Identity Protection Ad

TOOL ID: product-identity-protection-ad

CATEGORY: Product & Brand

TOOL PURPOSE: Generate a commercial product visual while protecting the original shape, label, and identity.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear product photo. Preserve its shape, color, label, and distinctive details.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
{
 "task": "photorealistic_product_visual",
 "input": {
 "reference_image": "USER_UPLOADED_IMAGE",
 "preserve_product_identity": true,
 "preserve_label_text": true,
 "preserve_object_shape": true,
 "preserve_centered_composition": true
 },
 "scene": {
 "environment": "high-key studio",
 "background": "pure white seamless",
 "negative_space": "very high",
 "depth_of_field": "layered depth with strong subject isolation"
 },
 "subject": {
 "primary_object": "single product object",
 "position": "perfectly centered, floating",
 "orientation": "upright",
 "scale": "natural product scale",
 "clarity": "ultra-sharp, high micro-contrast"
 },
 "human_elements": {
 "hands": {
 "count": 2,
 "layering": "positioned behind a frosted glass surface",
 "visual_effect": "frosted glass diffusion, milky blur, softened edges",
 "transparency": "semi-opaque",
 "focus": "intentionally out of focus",
 "gesture": "slow, delicate, abstract reach",
 "interaction": "no contact with the product"
 }
 },
 "optical_effects": {
 "frosted_glass": {
 "applied_to": "hands only",
 "blur_type": "diffusion blur",
 "edge_softness": "high",
 "light_scatter": "subtle bloom"
 }
 },
 "lighting": {
 "style": "soft diffused studio lighting",
 "direction": "frontal with gentle top wash",
 "shadows": "extremely soft and minimal",
 "highlights": "clean, controlled highlights on the product only",
 "contrast": "low overall, high on product"
 },
 "materials_rendering": {
 "product_surface": "premium, realistic, tactile",
 "reflections": "clean and intentional",
 "imperfections": "none"
 },
 "aesthetic": {
 "mood": "ethereal, calm, refined",
 "style": "high-end editorial product photography",
 "visual_language": "minimal, airy, modern, poetic",
 "emotion": "care, purity, precision"
 },
 "camera": {
 "lens": "85mm",
 "aperture": "f/2.0",
 "angle": "eye-level",
 "camera_motion": "none"
 },
 "post_processing": {
 "retouching": "luxury commercial polish",
 "grain": "none",
 "color_grading": "clean whites with subtle warmth on the product"
 },
 "output": {
 "resolution": "ultra_high_resolution",
 "focus_priority": "product only",
 "clarity_separation": "product razor sharp, background and hands diffused",
 "artifacts": "none"
 }
}

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 16. Multi-View Product Reference Sheet

- **Tool ID:** `multi-view-product-reference-sheet`
- **Category:** Product & Brand
- **Purpose:** Create a product presentation sheet from an uploaded product photo.
- **Preview filename:** `multi-view-product-reference-sheet.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Multi-View Product Reference Sheet

TOOL ID: multi-view-product-reference-sheet

CATEGORY: Product & Brand

TOOL PURPOSE: Create a product presentation sheet from an uploaded product photo.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear product photo. Preserve its shape, color, label, and distinctive details.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
{
 "reference_images": {
 "product_image": "UPLOADED_IMAGE",
 "usage_rule": "Use the uploaded image as the exact visual reference for the product’s form, proportions, materials, and overall identity. Do not redesign or reinterpret the product."
 },

 "layout": {
 "canvas": {
 "orientation": "vertical",
 "aspect_ratio": "3:4",
 "background": "warm neutral paper-like surface"
 },
 "structure": {
 "top_section": "lifestyle_hero",
 "bottom_section": "technical_specification"
 }
 },

 "top_section": {
 "type": "lifestyle_product_image",
 "composition": {
 "placement": "top_center",
 "scale": "dominant",
 "margin": "generous whitespace around product"
 },
 "environment": {
 "setting": "minimal architectural interior",
 "lighting": {
 "type": "natural sunlight",
 "direction": "angled side light",
 "quality": "soft but high-contrast shadows"
 },
 "floor": "subtle concrete or stone surface",
 "background": "textured plaster wall"
 },
 "rendering": {
 "style": "editorial lifestyle photography",
 "detail": "high realism",
 "color_grading": "warm, muted, premium"
 }
 },

 "bottom_section": {
 "type": "technical_specification_panel",
 "layout": {
 "grid": "modular",
 "alignment": "clean, architectural"
 },

 "technical_drawings": {
 "placement": "bottom_left_and_center",
 "style": "architectural line drawings",
 "views": [
 "front view",
 "side view",
 "three-quarter cutaway or profile view"
 ],
 "projection": "orthographic",
 "line_style": {
 "color": "muted red or sepia",
 "weight": "fine technical lines"
 },
 "annotations": {
 "type": "measurement and construction callouts",
 "language": "neutral technical labels",
 "density": "minimal, editorial"
 }
 },

 "materials_panel": {
 "placement": "bottom_right",
 "content": {
 "type": "material_swatches",
 "count": "3-4 depending on product",
 "format": "square or rectangular samples"
 },
 "textures": {
 "source": "derived from the product materials",
 "examples": [
 "fabric",
 "leather",
 "metal",
 "wood",
 "plastic"
 ]
 },
 "labels": {
 "style": "small editorial captions",
 "tone": "technical but refined"
 }
 }
 },

 "typography": {
 "style": "minimal editorial",
 "usage": "subtle captions, no large headlines",
 "color": "soft black or dark brown"
 },

 "overall_style": {
 "mood": "design catalog / product design journal",
 "aesthetic": "architectural, premium, calm",
 "avoid": [
 "clutter",
 "bold colors",
 "heavy branding",
 "overly decorative graphics"
 ]
 },

 "constraints": {
 "do_not": [
 "change product design",
 "invent new materials",
 "add logos unless present in reference",
 "use perspective distortion in drawings"
 ]
 }
}

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 17. Product Jar Hero Advertisement

- **Tool ID:** `product-jar-hero-advertisement`
- **Category:** Product & Brand
- **Purpose:** Create a premium hero advertisement while preserving the uploaded jar, label, and details.
- **Preview filename:** `product-jar-hero-advertisement.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Product Jar Hero Advertisement

TOOL ID: product-jar-hero-advertisement

CATEGORY: Product & Brand

TOOL PURPOSE: Create a premium hero advertisement while preserving the uploaded jar, label, and details.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear product photo. Preserve its shape, color, label, and distinctive details.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Use the uploaded image as the exact visual reference for jar design, label, strawberries, raspberries, flowers, leaves, condensation droplets, red gradient background, and reflective surface.

Camera:
Locked front-facing camera.
No zoom.
No rotation.
No angle change.
Studio composition remains centered.

Style:
Premium beauty commercial.
Smooth assembling sequence.
Ultra realistic.
Slow motion but not dramatic.

Scene – Start (Empty Setup):
Start with an empty red gradient background and glossy reflective surface.
No jar.
No fruits.
No flowers.
No water droplets.

Assembling Sequence:

1. The glass jar base smoothly slides into frame from below and settles perfectly centered.
2. The lid gently lowers from above and aligns perfectly on the jar.
3. Condensation droplets subtly appear on the glass surface as if forming naturally.
4. Raspberries roll in softly from left and right, stopping naturally around the base.
5. Strawberry halves slide into position at the front.
6. Whole strawberries gently drop from above into the open jar top and settle naturally.
7. Small white flowers softly fall into place between the strawberries.
8. Green leaves slide in behind the jar to frame it.
9. Final micro water droplets appear on fruits for freshness effect.

All movements smooth and controlled.
No bouncing.
No exaggerated motion.
No dramatic lighting changes.

Lighting:
Keep original studio lighting.
Deep red background glow remains consistent.
Soft reflections on the glossy surface.

Sound (if supported):
Soft subtle assembling sound design.
Gentle fruit placement sounds.
Light glass contact sound.
No music or very subtle premium ambient tone.

End Frame:
Fully assembled composition exactly matching the reference image.
Everything perfectly arranged.
Hold for 1–2 seconds.
Ultra clean luxury skincare commercial finish.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 18. Luxury Skincare Campaign

- **Tool ID:** `luxury-skincare-campaign`
- **Category:** Product & Brand
- **Purpose:** Create a luxury skincare commercial using the uploaded product as the identity reference.
- **Preview filename:** `luxury-skincare-campaign.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Luxury Skincare Campaign

TOOL ID: luxury-skincare-campaign

CATEGORY: Product & Brand

TOOL PURPOSE: Create a luxury skincare commercial using the uploaded product as the identity reference.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear product photo. Preserve its shape, color, label, and distinctive details.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Luxury skincare commercial, ultra-premium aesthetic. Use the provided product image as the exact reference for bottle shape, label design, liquid tone, reflections, and overall styling.

The bottle stands perfectly upright at the center of the frame, surrounded by a glossy liquid surface with smooth, elegant ripples. Soft fluid splashes form a graceful crown around the base, catching light like crystal. Background is a dreamy pastel aqua-to-soft lavender gradient with a silky, creamy atmosphere and subtle mist particles floating in the air.

Camera motion:
Slow, continuous 360-degree cinematic orbit around the product. Movement is smooth, controlled, and hypnotic. Constant speed throughout. No shaking, no zooming, no speed changes. The product remains perfectly centered and stable at all times.

Framing:
Mid close-up beauty shot. Bottle remains vertical and motionless, hero focus.

Lighting:
High-end studio lighting, soft diffused glow with gentle highlights and glossy reflections. Subtle rim light to outline the bottle. Liquid and glass look luminous, hydrated, and silky.

Mood & style:
Sensual, elegant, and premium beauty campaign. Smooth motion, glossy textures, soft reflections, cinematic depth of field, slow-motion feel, luxury skincare advertisement, 4K photorealistic, polished commercial look.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## Food & Drink

### 19. Food Identity Preservation Ad

- **Tool ID:** `food-identity-preservation-ad`
- **Category:** Food & Drink
- **Purpose:** Create a food advertisement while preserving the uploaded dish and its ingredients.
- **Preview filename:** `food-identity-preservation-ad.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Food Identity Preservation Ad

TOOL ID: food-identity-preservation-ad

CATEGORY: Food & Drink

TOOL PURPOSE: Create a food advertisement while preserving the uploaded dish and its ingredients.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Food Reference — required: Upload a clear photo of the exact dish or food item to preserve.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Use uploaded photo as absolute main reference. Preserve Seblak kuah identity, ingredients, textures, and proportions; do not add anything not present.
Intact ceramic bowl rises in a smooth swirling twirl motion; slight controlled tilt, stable anchor.
Destroy ONLY the FOOD: crackers/kerupuk tear and split revealing bubbly porous texture; toppings (as in reference) separate naturally; spicy broth stretches

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 20. Taco Commercial Recomposition

- **Tool ID:** `taco-commercial-recomposition`
- **Category:** Food & Drink
- **Purpose:** Create a premium commercial food photo based on the uploaded taco reference.
- **Preview filename:** `taco-commercial-recomposition.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Taco Commercial Recomposition

TOOL ID: taco-commercial-recomposition

CATEGORY: Food & Drink

TOOL PURPOSE: Create a premium commercial food photo based on the uploaded taco reference.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Food Reference — required: Upload a clear photo of the exact dish or food item to preserve.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A high-end commercial food photograph of the same two tacos from the reference image, preserving their exact structure, fillings, proportions, and arrangement. The camera angle is slightly adjusted to a more flattering three-quarter close-up, enhancing depth and appetite appeal without altering the tacos themselves. Soft cinematic lighting highlights the textures of the tortillas and fillings, with subtle steam and natural sheen to emphasize freshness. The background is replaced with a clean, modern, out-of-focus setting in warm complementary tones that enhance the food without distracting from it. Shallow depth of field, crisp focus on the tacos, rich contrast, natural colors, and premium restaurant advertising quality. No added or removed ingredients, refined composition, lighting, and environment.

Image 2: Exploded-view commercial visualization of the taco from the image, presented as premium recipe-style breakdown.

The taco is deconstructed into four visible ingredients, matching the original taco precisely in composition, color, and texture. No additional ingredients.

The ingredients are separated and arranged in a clean vertical stack, evenly spaced from bottom to top, floating in place with precise alignment and symmetry.

Ingredient order (bottom → top):

Soft wheat taco tortilla

Shredded red cabbage

Grilled chicken pieces

Sauce with garnish (topped with a small mixed garnish of diced onion, tomato, and parsley, approximately 5–6 small cubes total, lightly mixed, placed naturally on top)

Each ingredient is visually distinct and clearly readable in shape and texture.

Annotation design requirements:

– Large, bold sans-serif font, high legibility at feed scale

– Each annotation placed inside a solid or softly rounded rectangular color block

– Background color of each block corresponds subtly to the ingredient color (tomato red, lettuce green, meat warm brown, sauce white/cream, pita beige)

– High contrast text (dark on light, light on dark)

– Thick, clean connector lines pointing clearly to each ingredient

– No transparency that reduces readability

– Annotations must visually dominate over background without covering ingredients

Background is soft, neutral, and atmospheric, with subtle depth and gentle gradients, inspired by premium food advertising.

Overall style is clean, modern, and appetizing, commercial-ready without technical or schematic feel.

No extra elements, no substitutions, no reinterpretation of ingredients.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 21. Chocolate Bar Hero Advertisement

- **Tool ID:** `chocolate-bar-hero-advertisement`
- **Category:** Food & Drink
- **Purpose:** Create an indulgent commercial chocolate visual using the uploaded product photo.
- **Preview filename:** `chocolate-bar-hero-advertisement.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Chocolate Bar Hero Advertisement

TOOL ID: chocolate-bar-hero-advertisement

CATEGORY: Food & Drink

TOOL PURPOSE: Create an indulgent commercial chocolate visual using the uploaded product photo.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear product photo. Preserve its shape, color, label, and distinctive details.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Use the uploaded product image as reference. Create an ultra-realistic commercial image of a Garoto chocolate bar. Show a broken bar with melted chocolate texture, visible cocoa details and rich gloss. Add subtle chocolate splashes and floating crumbs. Clean studio setup, vibrant colored background, bold advertising style for social media. 8K ultra realistic, high sharpness, high contrast, professional lighting with realistic shadows and highlights, no text, no watermark, no blur, no distortion, no low quality, no cartoonish style

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 22. Food Photo-to-Poster Generator

- **Tool ID:** `food-photo-to-poster-generator`
- **Category:** Food & Drink
- **Purpose:** Transform the uploaded food photo into a polished advertising poster.
- **Preview filename:** `food-photo-to-poster-generator.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Food Photo-to-Poster Generator

TOOL ID: food-photo-to-poster-generator

CATEGORY: Food & Drink

TOOL PURPOSE: Transform the uploaded food photo into a polished advertising poster.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Food Reference — required: Upload a clear photo of the exact dish or food item to preserve.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Generate a '2:3' hyper-realistic, high-resolution poster featuring the attached taco image. Adjust its perspective if needed to match the scene’s perspective and blend naturally into the composition.

COMPOSITION:
Capture a dynamic freeze-frame moment of a taco mid-flip during a street-side catch, shot from a Dutch tilted low three-quarter angle that exaggerates motion and urgency. The camera is positioned slightly below the taco, angled upward, with the taco large and dominant dead-center in the frame, sharply in focus, suspended just above a scarred stainless-steel street cart counter. A single harsh overhead streetlamp mounted top left casts a focused cone of warm light, carving crisp highlights and deep shadows that emphasize motion blur in the background while keeping the taco tack-sharp. The atmosphere is alive with subtle steam rising from the cart grill at bottom left, faint oil smoke drifting upward, and tiny airborne crumbs frozen mid-air. The tone is clean, appetizing, cinematic, and urban. The food-signature prop is a custom round taco press stamped with geometric chili patterns, resting closed on the counter in the lower right foreground beneath the airborne taco, its metal edges catching the lamp’s glare. The story-signature prop is a battered transit-station flip-clock timer mounted on the back wall at top right, showing '19 03' on split flip panels, implying split-second timing and street rhythm. Wet pavement reflections shimmer in the blurred background, grounding the scene in a late-night street setting. Keep visible wiring and cables subtly running along the wall toward the neon and props, with a faint magenta/purple spill mixing into the neon glow on the wall and paper.

HEADER: 'STREET FLIGHT'
The header is physically formed from bent single neon tubing (no double tubes). Neon tubes are made of reflective glass with neon gas inside, mounted on a chipped concrete wall in the upper center background behind the taco. The neon tubes glow 'warm amber', with uneven brightness, faint buzzing, and soot-darkened mounting brackets. The header is stacked on two lines: 'STREET' above 'FLIGHT'. The letters cast soft neon spill and distorted shadows across the wall’s cracked surface, with minimal grime dulling parts of the glow, and thin black power cables feeding into the neon from the right.

TAGLINE: 'Caught in Motion'
The tagline is printed in bold condensed sans-serif on a narrow strip of grease-stained receipt paper taped directly beneath the neon header using four translucent yellow tape pieces. The paper sags slightly at the center, edges curled and darkened by oil, catching a softer secondary glow from the neon above with a faint magenta/purple tint in the spill.

CALL TO ACTION: 'ORDER NOW'
The cta is integrated into the taco press hardware in the foreground as on an angled metal bar/handle element, reading as bold, worn black lettering with slight chipping and grease settled into the letter edges, plus a hard specular highlight running along the metal.

STICKER: 'HOT'
A small circular red vinyl sticker is physically adhered directly to the taco shell, perfectly centered, with slight white highlights. The sticker conforms to the taco curvature, shows tiny wrinkles under the adhesive, and tiny air pockets are trapped beneath the adhesive to reflect realism.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## Poster Design

### 23. Fashion Editorial Poster Studio

- **Tool ID:** `fashion-editorial-poster`
- **Category:** Poster Design
- **Purpose:** Buat poster fashion dari foto referensi dengan pilihan gaya editorial high-fashion atau poster sosial bergaya feed.
- **Preview filename:** `fashion-editorial-poster.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Fashion Editorial Poster Studio

TOOL ID: fashion-editorial-poster

CATEGORY: Poster Design

TOOL PURPOSE: Buat poster fashion dari foto referensi dengan pilihan gaya editorial high-fashion atau poster sosial bergaya feed.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: High-Fashion Editorial Poster (`high-fashion`).

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose identity or appearance should guide the image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
[INPUT IMAGE: USER_PHOTO] Use the person in the input image as the ONLY subject. Preserve their identity and facial features clearly.

Create a hyper-realistic high-fashion editorial photo inside a surreal 3D geometric “color box” room (a hollow cube / tilted cube set). Each render MUST randomly choose:
1) a bold single-color box (monochrome environment, vivid and saturated),
2) a dynamic “cool” fashion pose (gravity-defying or extreme stretch / leap / sideways bracing against the walls),
3) a dramatic camera angle (wide-angle 24–35mm equivalent, tilted horizon, strong perspective).

The subject appears full-body and sharp, wearing an avant-garde fashion styling that feels modern and editorial (clean silhouette, stylish layering, premium fabric texture). Keep clothing tasteful and fashion-forward. The subject’s pose should feel athletic, stylish, and unusual—like a magazine campaign shot.

Lighting: studio quality, crisp and cinematic; strong key light with controlled soft shadows, subtle rim light; realistic reflections and bounce light from the colored walls. Ultra-detailed skin texture, natural pores, realistic fabric weave, clean edges, high dynamic range. 
Composition: subject centered with plenty of negative space and strong geometric lines; the box perspective frames the subject. 
Color: the box color is a SINGLE bold color and MUST be different each run (random vivid hue). The subject’s outfit contrasts well with the box color.

Output: hyper-real, photorealistic, 8k detail, editorial campaign quality, sharp focus on subject, no motion blur, no distortion of face, natural proportions.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 24. Oversized Product Fashion Poster

- **Tool ID:** `oversized-product-fashion-poster`
- **Category:** Poster Design
- **Purpose:** Create a fashion editorial poster using the uploaded product as an oversized hero prop.
- **Preview filename:** `oversized-product-fashion-poster.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Oversized Product Fashion Poster

TOOL ID: oversized-product-fashion-poster

CATEGORY: Poster Design

TOOL PURPOSE: Create a fashion editorial poster using the uploaded product as an oversized hero prop.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear product photo. Preserve its shape, color, label, and distinctive details.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
[person], [pose], oversized product in the attached image as the main hero prop, playful fun energy, fashion editorial styling, clean minimal background, high key studio lighting, crisp soft shadow, ultra realistic commercial photography, wide angle low perspective, sharp focus, 8k, 1:1

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 25. Model Reference Fashion Campaign

- **Tool ID:** `model-reference-fashion-campaign`
- **Category:** Poster Design
- **Purpose:** Create a commercial fashion campaign featuring the uploaded model reference.
- **Preview filename:** `model-reference-fashion-campaign.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Model Reference Fashion Campaign

TOOL ID: model-reference-fashion-campaign

CATEGORY: Poster Design

TOOL PURPOSE: Create a commercial fashion campaign featuring the uploaded model reference.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose identity or appearance should guide the image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A professional commercial fashion advertisement featuring [a young male model] in the uploaded image, sitting on a minimalist white matte cube. He has a neutral, confident expression and is looking directly at the camera.

Attire & Styling:
Hoodie: A high-quality, [heavyweight forest green (British Racing Green) hoodie]. It features a relaxed fit, a spacious kangaroo pocket, and metal-tipped drawstrings.
Bottoms: Clean, slim-fit white trousers with visible seams.
Footwear: Stylish low-top sneakers in a color-blocked design of forest green, navy blue, and white, with off-white midsoles and white laces.
Accessories: Simple silver bands/rings on his fingers.

Graphic Design & Layout:
Typography: The word [HOODIE] is written in a massive, elegant high-contrast serif font across the top. A small, four-pointed yellow spark icon is centered inside the "O". Above this, [K A I R O  P R E M I U M] is printed in a wide-spaced sans-serif font.
Branding Elements: A dark green diagonal "caution tape" style ribbon crosses the bottom third of the frame, with the words [PREMIUM HOODIE] repeating in white uppercase text.
UI Accents: * A yellow pill-shaped size selector labeled "S M L XL" on the left.
A small thumbnail of the hoodie floating on the mid-left.
Three circular color swatches (Green, Yellow, Black) on the right side.
Two blocks of justified serif body text describing the product's comfort and eco-friendly materials.
The URL [www.meigen.ai] in the bottom left corner.

Environment & Lighting:
Setting: A clean, bright, white-on-white minimalist studio cove.
Lighting: Soft, diffused studio lighting creates gentle shadows under the model and the cube, emphasizing the rich texture of the green fabric and the crispness of the white pants.
Color Palette: Deep forest green, bright white, and golden yellow accents.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 26. Vehicle Reference Social Poster

- **Tool ID:** `vehicle-reference-social-poster`
- **Category:** Poster Design
- **Purpose:** Create a social poster using the uploaded vehicle as the principal subject.
- **Preview filename:** `vehicle-reference-social-poster.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Vehicle Reference Social Poster

TOOL ID: vehicle-reference-social-poster

CATEGORY: Poster Design

TOOL PURPOSE: Create a social poster using the uploaded vehicle as the principal subject.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Vehicle Reference — required: Upload a clear photo of the vehicle to feature.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Create a 4:5 vertical social poster in ultra high resolution, 8K print quality sharpness. Use the BMW car from the reference image as the main subject and use the background structure/composition from the reference image, but transform it into a BMW themed design. Replace all black tones with a flat high-saturation BMW blue background. Keep the same layout, spacing, visual balance, and poster composition from the reference image.

Background should use a smooth gradient from slightly lighter electric blue at the top to deep navy blue at the bottom. Add subtle grain texture (2 to 3%) and faint rectangular overlays (2 to 4% opacity). Keep it clean, graphic, premium, and non-realistic. Add a soft contact shadow under the car.

Use the same BMW from the reference image, changing only the paint color to matte frozen blue or deep metallic navy. Keep the original body shape, wheels, stance, and design details from the reference image.

Show the car in a rear 3/4 perspective matching the reference image angle exactly. Use a slightly elevated camera angle. Position the car slightly right of center.

Include visible carbon roof, aggressive rear diffuser, sharp controlled reflections, and subtle brake details.

Keep composition identical to the reference image:
Top: branding
Middle: giant type
Center: car overlapping text
Bottom: editorial block and specs

Typography:

Primary text: “BMW”
Ultra condensed bold sans serif, tall vertical scaling like the reference poster. Color deep navy or near black. Static text with no distortion. Acts as structural backdrop.

Secondary header: “BMW M4 G82”
Thin font with wide tracking.

Logo area: BMW roundel centered above.

Editorial block:

Headline: “BMW — Where Driving Becomes Instinct”

Body copy focused on:

driver connection

control

performance precision

Use the same boxed editorial layout as the reference image.

Background faded text: “M4” large scale with 3 to 5% opacity behind the box.

Bottom left:
“ M4 G82”

Bottom right specs:

405 kW / 550 PS
3.4 s
307 km/h

Lighting should be clean studio lighting with sharp but controlled highlights.

Color grading should use deep blues, high contrast, clean blacks.

Camera lens: 50mm, slightly elevated rear 3/4 angle.

Mood:
Performance.
Precision.
Driver focus.

Add Bottom-right watermark: harboriis , with small x and Instagram logo

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 27. Character and Background Composite

- **Tool ID:** `character-and-background-composite`
- **Category:** Poster Design
- **Purpose:** Composite an uploaded character over an uploaded background with clear foreground/background control.
- **Preview filename:** `character-and-background-composite.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Character and Background Composite

TOOL ID: character-and-background-composite

CATEGORY: Poster Design

TOOL PURPOSE: Composite an uploaded character over an uploaded background with clear foreground/background control.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Character Reference — required: Upload the character/person image to place in the foreground.
2. Background Reference — required: Upload the background or scene image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
{
  "edit_type": "creative_composite_layering",

  "source": {
    "_hint": "Base logic: Character (Ref 1) superimposed ON TOP OF the Background Image (Ref 2).",
    "mode": "EDIT",
    "reference_images": {
      "first": "foreground_character_person",
      "second": "background_scenery_or_pattern"
    },
    "preserve_from_first": {
      "same_person_or_group": true,
      "same_faces": true,
      "same_hairstyles": true,
      "same_outfits": true
    }
  },

  "identity": {
    "keep_identity_consistent": true,
    "expression": "bright_engaging_smile_at_camera"
  },

  "camera_effect": {
    "_hint": "High-angle selfie style, creating a sense of depth between the hand and face.",
    "perspective": "high_angle_shot_looking_down",
    "style": "social_media_call_to_action",
    "depth_of_field": "focus_on_face_and_pointing_finger",
    "framing": "character_centered_with_space_at_top_right"
  },

  "pose": {
    "_hint": "Key action: Lying down but actively pointing to the 'Follow' button area (Top Right).",
    "pose_style": "lying_down_or_reclining_on_back",
    "face_direction": "looking_directly_up_into_lens",
    "hand_gestures": {
      "right_hand_action": "pointing_index_finger",
      "target_direction": "upper_right_corner_45_degrees",
      "purpose": "mimicking_pressing_subscribe_button",
      "arm_position": "extended_towards_camera_top_right"
    },
    "body_language": "inviting_and_energetic",
    "style_tags": [
      "kpop_idol_fan_service",
      "influencer_promo_style",
      "dynamic_perspective"
    ]
  },

  "background_integration": {
    "_hint": "The second reference image is the background/floor.",
    "method": "full_background_replacement",
    "target_area": "entire_canvas_behind_character",
    "content_source": "reference_image_second",
    "perspective_match": "flat_lay_style",
    "rules": {
      "character_must_be_top_layer": true,
      "leave_space_in_upper_right_for_ui": true
    }
  },

  "composition": {
    "_hint": "Ensure the pointing finger leads the viewer's eye to the top right corner.",
    "visual_flow": "diagonal_line_from_face_to_top_right_corner",
    "focal_points": [
      "character_eyes",
      "pointing_finger_tip"
    ],
    "negative_space": "clear_area_at_top_right_45_degrees"
  },

  "constraints": {
    "no_holding_phone_device": true,
    "finger_must_not_be_cropped_out": true,
    "ensure_arm_is_natural_length": true
"3:4"
  }
}

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## UI & Graphic

### 28. Typographic Portrait from User Photo

- **Tool ID:** `typographic-portrait-from-user-photo`
- **Category:** UI & Graphic
- **Purpose:** Build a typographic portrait using the person's uploaded photo as reference.
- **Preview filename:** `typographic-portrait-from-user-photo.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Typographic Portrait from User Photo

TOOL ID: typographic-portrait-from-user-photo

CATEGORY: UI & Graphic

TOOL PURPOSE: Build a typographic portrait using the person's uploaded photo as reference.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose identity or appearance should guide the image.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Create a typographic art portrait using the uploaded photo of a person as reference. Display a left-facing side profile portrait. The entire image--including the face. hair. and facial features--must be formed exclusively from repeated white calligraphic text using the words: "[PUT WHATEVER WORDS YOU WANT HERE]" The text should follow the natural contours of the face and hair, clearly shaping the person's profile silhouette. Use a deep navy blue background with high contrast The stvle should be clean vector art with sharp edges. Output in high-resolution 8K quality. Do not alter the person's facial identity. No additional colors. no textures. and no watermark. Dimension 4:5

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## Photography

### 29. Motion Blur Silhouette Photography

- **Tool ID:** `motion-blur-silhouette-photography`
- **Category:** Photography
- **Purpose:** Create a dramatic panning photograph with a blurred silhouette, film grain, and glowing atmosphere.
- **Preview filename:** `motion-blur-silhouette-photography.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Motion Blur Silhouette Photography

TOOL ID: motion-blur-silhouette-photography

CATEGORY: Photography

TOOL PURPOSE: Create a dramatic panning photograph with a blurred silhouette, film grain, and glowing atmosphere.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
panning shot of a blurry female silhouette, soft motion blur trailing behind her, gentle film grain, diffused edge lighting, deep red gradient background with glowing haze, soft-focus facial features, smooth atmospheric glow,

slow-shutter cinematic effect

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 30. Transparent Floor Perspective Shot

- **Tool ID:** `transparent-floor-perspective-shot`
- **Category:** Photography
- **Purpose:** Create an unusual upward perspective through a transparent floor with people walking above.
- **Preview filename:** `transparent-floor-perspective-shot.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Transparent Floor Perspective Shot

TOOL ID: transparent-floor-perspective-shot

CATEGORY: Photography

TOOL PURPOSE: Create an unusual upward perspective through a transparent floor with people walking above.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
View from under a plane of completely transparent plexiglass. We are looking straight up. Many people are walking on the plexiglass. In the background is a pure blue sky. No buildings visible. No edges or separations in the plexiglass. It’s as if the plexiglass isn’t even there. We are very close to the people. The people are in the process of walking. The people are walking generally from left to right. The soles of their shoes are very close to the foreground.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 31. 9-Panel Consistent Photoshoot

- **Tool ID:** `9-panel-consistent-photoshoot`
- **Category:** Photography
- **Purpose:** Generate a coordinated nine-frame photoshoot with consistent subject, outfit, and lighting.
- **Preview filename:** `9-panel-consistent-photoshoot.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: 9-Panel Consistent Photoshoot

TOOL ID: 9-panel-consistent-photoshoot

CATEGORY: Photography

TOOL PURPOSE: Generate a coordinated nine-frame photoshoot with consistent subject, outfit, and lighting.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
9:16 vertical — a 3x3 grid collage (nine images) forming a Korean idol portrait photoshoot series. Each frame features the same young Korean female idol, maintaining 100% consistency in facial features, proportions, hairstyle, and identity across all nine shots.   Natural, ultra-realistic skin texture, no retouching, no smoothing. Clean idol-style minimal makeup, soft glow, subtle imperfections.   Hair: long, voluminous dark hair, slightly tousled, consistent across all frames (natural loose flow, slight movement).  Outfit: cohesive Korean idol photoshoot styling — white shirt + short bottoms (or simple neutral-toned outfit), youthful, clean, slightly casual but styled. Same outfit across all frames.  Setting: minimal studio or simple indoor environment (plain wall, soft window light, clean background). Focus on subject, not environment.  Lighting: soft diffused natural light, gentle highlights, low contrast, slightly airy tones, subtle film-like softness.  Camera style: intimate portrait photography, slightly handheld feel, subtle imperfections (minor grain, slight blur in motion frames, imperfect framing).  Frame breakdown (3x3 grid):  Top row: - Top left: standing naturally, looking slightly away, relaxed expression - Top center: facing camera, casual mid-motion (hair or body slight movement) - Top right: slight side angle, soft gaze, natural candid feel  Middle row: - Center left: looking slightly upward, soft thoughtful expression - Center: close-up portrait, direct eye contact, gentle idol smile - Center right: turning body slightly, mid-motion candid frame  Bottom row: - Bottom left: seated or leaning casually, relaxed posture - Bottom center: back partially turned, looking over shoulder toward camera - Bottom right: standing close to frame, slightly playful or soft expression  Mood: Korean idol photobook / photocard aesthetic, intimate, soft, natural, everyday charm.  Quality: ultra-realistic, 8K detail, subtle analog film grain, natural imperfections, soft dreamy tone

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 32. Gen Z Photo Collage Generator

- **Tool ID:** `gen-z-photo-collage-generator`
- **Category:** Photography
- **Purpose:** Create a nine-panel home-party editorial collage with a coherent visual identity.
- **Preview filename:** `gen-z-photo-collage-generator.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Gen Z Photo Collage Generator

TOOL ID: gen-z-photo-collage-generator

CATEGORY: Photography

TOOL PURPOSE: Create a nine-panel home-party editorial collage with a coherent visual identity.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
3x3 Photo Collage / 9-Panel Grid.",
      "layout": "Nine vertical portrait images arranged in a square grid.",
      "consistency": "Same subject, same outfit, and same lighting across all 9 panels."
    },
    "aesthetic_style": {
      "theme": "Gen Z Home Party / 'Maiden Pavilion' Photoshoot.",
      "lighting_technique": "Direct On-Camera Flash (Hard Light).",
      "visuals": "High contrast, sharp shadows, chaotic fun, vibrant colors against a white background."
    },
    "subject_details": {
      "appearance": "Young Asian woman, fair skin, long dark wavy hair with volume.",
      "outfit": "White floral camisole top, blue denim shorts.",
      "makeup": "Heavy pink blush (Igari style), red lips, glitter on cheeks."
    },
    "environment_and_props": {
      "background": "White wall with taped photos, white bed sheets.",
      "decor": "Silver disco balls (various sizes), colorful metallic confetti scattered everywhere, brown teddy bear, pink retro corded phone."
    },
    "panel_pose_breakdown": {
      "1_top_left": "Lying on stomach (prone), resting chin on crossed arms, looking at camera. Confetti in hair.",
      "2_top_center": "Top-down view lying on back, winking one eye, making a peace sign near face. Hair fanned out.",
      "3_top_right": "Sitting sideways, knees bent, laughing candidly while throwing a handful of confetti in the air.",
      "4_middle_left": "Leaning upper body over a large silver disco ball, looking intensely at the camera.",
      "5_middle_center": "Close-up portrait. Hands touching cheeks in a 'surprised' or 'shy' gesture. Confetti stuck to cheeks.",
      "6_middle_right": "Lying on back amongst the disco balls, one arm reaching up towards the ceiling/camera.",
      "7_bottom_left": "Upside-down perspective (head at bottom of frame), playful expression, hair cascading down.",
      "8_bottom_center": "Sitting cross-legged (Lotus position), hugging the brown teddy bear tight, pouting slightly.",
      "9_bottom_right": "Sitting up, holding the pink retro telephone receiver to ear, looking sideways as if listening to gossip."
    },
    "camera_technical_values": {
      "focal_length": "35mm (Versatile environmental portrait lens).",
      "aperture": "f/5.6 (Ensures subject and props are in focus).",
      "shutter_speed": "1/200s (Flash sync to freeze confetti motion).",
      "iso": "ISO 200.",
      "lighting": "Hard flash creates a distinct drop shadow behind the subject on the white wall and specular highlights on the disco balls."
    }
  },
  "midjourney_string": "3x3 photo grid collage of a cute Asian girl at a home party, wearing white floral top and

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 33. Fashion Magazine Portrait

- **Tool ID:** `fashion-magazine-portrait`
- **Category:** Photography
- **Purpose:** Create a high-fashion magazine pictorial portrait with editorial composition.
- **Preview filename:** `fashion-magazine-portrait.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Fashion Magazine Portrait

TOOL ID: fashion-magazine-portrait

CATEGORY: Photography

TOOL PURPOSE: Create a high-fashion magazine pictorial portrait with editorial composition.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A high fashion magazine pictorial of an Alpine-looking woman in her early 20s who stands still, looking at the camera, turning her head in the center, surrounded by a blurry silhouette of people passing by. She has a calm, stoic look on her face and is wearing a black minimalist outfit. The background is clean, bright and slightly abstract, and emphasizes the contrast between motion blur and static appearance. Editing style, film composition, pure art photography, soft magazine texture, high resolution. --ar 4:5

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 34. Monochrome Studio Headshot

- **Tool ID:** `monochrome-studio-headshot`
- **Category:** Photography
- **Purpose:** Generate a refined black-and-white studio headshot with natural skin detail.
- **Preview filename:** `monochrome-studio-headshot.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Monochrome Studio Headshot

TOOL ID: monochrome-studio-headshot

CATEGORY: Photography

TOOL PURPOSE: Generate a refined black-and-white studio headshot with natural skin detail.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Ultra-realistic studio portrait of a man, close-up headshot, centered composition, neutral expression, sharp facial details, textured skin, clean grooming, wearing a black turtleneck and dark tailored coat, modern minimalist fashion, monochrome black and white photography style, only the glasses in color (Translucent amber-orange frame and lenses
), high contrast lighting, soft studio light, cinematic shadows, editorial fashion photography, plain light background, 85mm lens, shallow depth of field, ultra detailed, photorealistic, magazine quality, 8K.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 35. Minimalist Tailored Editorial Portrait

- **Tool ID:** `minimalist-tailored-editorial-portrait`
- **Category:** Photography
- **Purpose:** Create a close-up studio portrait with tailored fashion styling and natural skin texture.
- **Preview filename:** `minimalist-tailored-editorial-portrait.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Minimalist Tailored Editorial Portrait

TOOL ID: minimalist-tailored-editorial-portrait

CATEGORY: Photography

TOOL PURPOSE: Create a close-up studio portrait with tailored fashion styling and natural skin texture.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A studio-style close-up editorial portrait of a person with strong, well-defined facial features and slightly imperfect, natural skin texture. The subject wears a black tailored turtleneck with sharp, clean lines, layered under a high-collared black jacket in a minimalist contemporary fashion style.The subject wears semi-transparent orange acetate sunglasses — rectangular frames with softly rounded edges, glossy finish, and amber gradient lenses — serving as the only colored element in the image.Color concept: selective color photography — monochrome black-and-white image with only the sunglasses in vivid orange.
Mood is calm and confident, serious expression, direct gaze into the camera.
Lighting is soft frontal studio light with gentle shadows, even skin tones, cinematic contrast, and visible natural skin texture. Shot on a professional portrait camera, f/2.0, ISO 100, 1/125s. High resolution, ultra-sharp focus on the face.

Style: editorial luxury fashion portrait, photorealistic, professional studio photography, no illustration, no painterly effects.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 36. Multi-Expression Portrait Grid

- **Tool ID:** `multi-expression-portrait-grid`
- **Category:** Photography
- **Purpose:** Create a polished multi-expression portrait grid with consistent panel spacing and styling.
- **Preview filename:** `multi-expression-portrait-grid.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Multi-Expression Portrait Grid

TOOL ID: multi-expression-portrait-grid

CATEGORY: Photography

TOOL PURPOSE: Create a polished multi-expression portrait grid with consistent panel spacing and styling.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Panels are NOT edge-to-edge
Visible thin white spacing between panels Subtle outer white margin around the entire grid clean modern UI-style layout
Slight rounded corners on each tile
Panel 1 — Joyful / Celebratory (Yellow) Bright yellow gradient background
Arms raised
Eyes closed
Big open laugh
Energetic posture
Panel 2 — Shocked (Blue)
Blue gradient background
Hands on cheeks
Wide eyes
Open mouth
Raised brows
Panel 3 — Serious / Stern (Red)
Red background
Arms crossed
Furrowed brows
Neutral tight lips
Wearing dark hoodie
Panel 4 — Affectionate (Pink)
Soft pink gradient
Holding small brown puppy
Gentle smile
Cozy knit sweater
Panel 5 — Confident / Sassy (Purple)
Purple gradient background
One hand on hip
Slight smirk
Graphic t-shirt
Relaxed stance
Panel 6 — Friendly / Casual Approval (Green)
Green gradient background
Wearing cap + denim jacket
Thumbs-up
Relaxed smile
Panel 7 — Sad / Emotional (Gray)
Gray gradient background
Slight downward gaze
Eyebrows slightly raised in center
Lips slightly curved downward

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 37. Extreme Wide-Angle Portrait

- **Tool ID:** `extreme-wide-angle-portrait`
- **Category:** Photography
- **Purpose:** Create an expressive low-angle ultra-wide portrait with strong foreground perspective.
- **Preview filename:** `extreme-wide-angle-portrait.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Extreme Wide-Angle Portrait

TOOL ID: extreme-wide-angle-portrait

CATEGORY: Photography

TOOL PURPOSE: Create an expressive low-angle ultra-wide portrait with strong foreground perspective.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Ultra wide-angle low-angle portrait shot from ground perspective, young woman leaning over camera, hands reaching toward lens creating foreground distortion, bright midday sun with strong lens flare, clear blue sky background, wind-blown messy hair glowing in backlight, soft freckles and natural skin texture, wearing cozy cream knit sweater and mustard wide-leg pants, cinematic lighting, shallow depth of field, high detail, 35mm fisheye look, vibrant colors, fashion editorial style

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 38. Rainy Window Cinematic Photography

- **Tool ID:** `rainy-window-cinematic-photography`
- **Category:** Photography
- **Purpose:** Create a moody cinematic café portrait through a rain-covered window.
- **Preview filename:** `rainy-window-cinematic-photography.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Rainy Window Cinematic Photography

TOOL ID: rainy-window-cinematic-photography

CATEGORY: Photography

TOOL PURPOSE: Create a moody cinematic café portrait through a rain-covered window.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Person / Face Reference — required: Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A cinematic, moody photograph of a young woman sitting inside a café at night, seen through a rain-covered window. Raindrops and condensation blur the glass, creating a dreamy, nostalgic atmosphere. She has soft features, dark hair with bangs, and is holding a small white ceramic mug close to her face, sipping a warm drink. Warm interior light contrasts with cool teal and blue city lights outside. Shallow depth of field, soft focus, film grain, muted colors, melancholic mood, intimate composition, reflective glass, bokeh lights in the background, realistic photography, 35mm film look, low light, cinematic color grading.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## Illustration & 3D

### 39. 3D Country Travel Guide

- **Tool ID:** `3d-country-travel-guide`
- **Category:** Illustration & 3D
- **Purpose:** Create a raised 3D terrain map travel-guide infographic for a chosen country.
- **Preview filename:** `3d-country-travel-guide.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: 3D Country Travel Guide

TOOL ID: 3d-country-travel-guide

CATEGORY: Illustration & 3D

TOOL PURPOSE: Create a raised 3D terrain map travel-guide infographic for a chosen country.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Landmark / Map / World Reference — optional: Optional: upload a landmark photo, map sketch, or architectural moodboard to guide the 3D world/map.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A hyper-realistic 3D travel guide infographic poster for [COUNTRY]. The country shape is rendered as a raised, textured terrain map floating on a clean light gray surface. Iconic landmarks are placed as miniature 3D sculpted models at their correct geographic locations across the map — each one highly detailed and photorealistic. Roads or railway lines connect key cities as white paths across the terrain. Around the map, floating 3D decorative props related to travel are scattered: a vintage leather suitcase with travel stickers, a compass rose, crystal heart charms, and a postage stamp seal reading “Travel to COUNTRY.” The national flag of [COUNTRY] is shown as a small realistic folded flag in the upper right corner. Each major city has a bold black label on the map, and beside the map, each city has a neat checklist of its top attractions in clean sans-serif typography. A large bold title at the top reads: “TRAVEL GUIDE TO “COUNTRY”” in black uppercase typography with the word [COUNTRY] in heavy bold. The overall aesthetic is premium editorial travel content — soft studio lighting, photorealistic 3D render, white/light gray background, clean layout.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 40. Minimalist Black & White Illustration

- **Tool ID:** `minimalist-black-white-illustration`
- **Category:** Illustration & 3D
- **Purpose:** Generate a clean monochrome editorial illustration of a chosen subject and action.
- **Preview filename:** `minimalist-black-white-illustration.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Minimalist Black & White Illustration

TOOL ID: minimalist-black-white-illustration

CATEGORY: Illustration & 3D

TOOL PURPOSE: Generate a clean monochrome editorial illustration of a chosen subject and action.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Subject / Person Reference — required: Upload a clear photo of the person or subject to transform into the target illustration, figurine, or poster.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A simple black-and-white illustration of a [subject] in [outfit], [doing action], with a [facial expression] expression, in a Notion-style minimalist editorial aesthetic, clean line art, flat monochrome design, simple shapes, subtle hand-drawn feel, minimal detail, expressive posture, clean white background, neat modern layout, soft playful character style

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 41. Fictional World 3D Map Generator

- **Tool ID:** `fictional-world-3d-map-generator`
- **Category:** Illustration & 3D
- **Purpose:** Create a 3D world-guide infographic for a fictional universe or show.
- **Preview filename:** `fictional-world-3d-map-generator.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Fictional World 3D Map Generator

TOOL ID: fictional-world-3d-map-generator

CATEGORY: Illustration & 3D

TOOL PURPOSE: Create a 3D world-guide infographic for a fictional universe or show.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Landmark / Map / World Reference — optional: Optional: upload a landmark photo, map sketch, or architectural moodboard to guide the 3D world/map.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A hyper-realistic 3D world guide infographic poster for [SHOW]. The fictional world of [SHOW] is rendered as a raised, textured terrain map floating on a clean light gray surface — the map shape and landscape must reflect the actual geography and visual aesthetic of [SHOW] (fantasy kingdoms, post-apocalyptic cities, island archipelagos, ninja villages etc). Iconic locations from [SHOW] are placed as miniature 3D sculpted models at their correct canonical positions across the map — each one highly detailed, photorealistic and instantly recognizable to fans. Roads or paths connect key locations as white lines across the terrain. Around the map, floating 3D decorative props and iconic items from [SHOW] are scattered on the light gray surface. The official logo of [SHOW] is shown in the upper right corner. Each major location has a bold black label on the map, and beside the map, each location has a neat checklist of its most iconic characters or moments associated with that place, in clean sans-serif typography. A large bold title at the top reads: “THE WORLD OF SHOW” in black uppercase typography with [SHOW] in heavy bold. The overall aesthetic is premium editorial — soft studio lighting, photorealistic 3D render, white/light gray background, clean layout, 4:5 aspect ratio.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 42. Giant Fountain Pen Fantasy Artwork

- **Tool ID:** `giant-fountain-pen-fantasy-artwork`
- **Category:** Illustration & 3D
- **Purpose:** Create a surreal giant fountain-pen artwork with an imaginative scene emerging from ink.
- **Preview filename:** `giant-fountain-pen-fantasy-artwork.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Giant Fountain Pen Fantasy Artwork

TOOL ID: giant-fountain-pen-fantasy-artwork

CATEGORY: Illustration & 3D

TOOL PURPOSE: Create a surreal giant fountain-pen artwork with an imaginative scene emerging from ink.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Landmark / Map / World Reference — optional: Optional: upload a landmark photo, map sketch, or architectural moodboard to guide the 3D world/map.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A colossal hand gripping an enormous vintage fountain pen, captured in vertical portrait format (9:16), writing on endless textured paper that fills the frame. Where the ink flows, the story of [BOOK_NAME] bursts into vivid life — [iconic characters, key objects, and signature scenes from [BOOK_NAME] emerging as tiny miniature figures on the paper, each no larger than a fingernail, ultra-miniature scale]. The miniature world cascades downward across the page as the pen moves, characters frozen mid-story, ink still wet at the edges where they emerge. Extreme close-up of the enormous pen nib touching paper, ink bleeding into fiber, fingertips with visible skin texture. Warm amber and soft golden light raking across the paper surface, deep shadows, cinematic depth of field, magical realism, hyper-detailed, photorealistic, 8K, --ar 9:16

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 43. 3D Plush Character Generator

- **Tool ID:** `3d-plush-character-generator`
- **Category:** Illustration & 3D
- **Purpose:** Create a detailed soft-toy character with expressive proportions and plush materials.
- **Preview filename:** `3d-plush-character-generator.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: 3D Plush Character Generator

TOOL ID: 3d-plush-character-generator

CATEGORY: Illustration & 3D

TOOL PURPOSE: Create a detailed soft-toy character with expressive proportions and plush materials.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Character / Subject Reference — required: Upload a photo of the person, character, or creature to convert into a 3D plush toy.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Ultra-detailed 3D plush cartoon character, inspired by classic animated TV style, standing in center frame, full body visible. Character designed as a soft toy with realistic fluffy fur texture, smooth rounded shapes, vibrant saturated colors, big expressive eyes, cute proportions, Using the image of [Doraemon's] character, [Nobita carries Doraemon on his back].

High-resolution Pixar-style 3D rendering, soft studio lighting, subtle rim light, clean gradient background (blue tone), cinematic lighting, depth of field, highly detailed fur strands, soft shadows under feet, glossy nose, toy-like material, ultra sharp 8K render.

Centered composition, minimal background, character facing camera, symmetrical pose, adorable expression.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 44. Anthropomorphic Streetwear Pet

- **Tool ID:** `anthropomorphic-streetwear-pet`
- **Category:** Illustration & 3D
- **Purpose:** Create a full-body 3D animal character in contemporary streetwear.
- **Preview filename:** `anthropomorphic-streetwear-pet.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Anthropomorphic Streetwear Pet

TOOL ID: anthropomorphic-streetwear-pet

CATEGORY: Illustration & 3D

TOOL PURPOSE: Create a full-body 3D animal character in contemporary streetwear.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Pet / Animal Reference — required: Upload a clear photo of your pet or animal (dog, cat, rabbit, etc.) to style in 3D streetwear.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Full-body 3D stylized anthropomorphic cartoon dog character wearing modern streetwear, oversized neon green hoodie, cargo pants, chunky sneakers, reflective sunglasses, silver chain necklace. Confident relaxed pose with hands in pockets. Minimal studio background in solid lime green. Soft studio lighting, smooth shadows, high detail fabric texture, Pixar-quality 3D render, ultra-clean composition, centered framing, fashion editorial character design, 8K resolution.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 45. Notebook Breakout 3D Illusion

- **Tool ID:** `notebook-breakout-3d-illusion`
- **Category:** Illustration & 3D
- **Purpose:** Create a playful 3D illusion of a character emerging from a notebook page.
- **Preview filename:** `notebook-breakout-3d-illusion.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Notebook Breakout 3D Illusion

TOOL ID: notebook-breakout-3d-illusion

CATEGORY: Illustration & 3D

TOOL PURPOSE: Create a playful 3D illusion of a character emerging from a notebook page.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Subject / Person Reference — required: Upload a clear photo of the person or subject to transform into the target illustration, figurine, or poster.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A creative 3D illusion artwork of a cute young girl stepping out of a spiral notebook page placed on a wooden desk. The notebook has lined paper with handwritten text at the top. The girl looks semi-realistic 3D cartoon style, soft wavy brown hair, natural makeup, sweet smile, wearing a pastel crop top and high-waisted light grey jeans with white sneakers. Her lower body appears sketched in pencil on the notebook while the upper body looks realistic and popping out of the page.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## Product & Brand

### 46. Brand Logo Sculpture Studio

- **Tool ID:** `brand-logo-sculpture-studio`
- **Category:** Product & Brand
- **Purpose:** Ubah logo menjadi visual tiga dimensi dengan pilihan material es, awan, busa sabun, atau monumen patung.
- **Preview filename:** `brand-logo-sculpture-studio.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Brand Logo Sculpture Studio

TOOL ID: brand-logo-sculpture-studio

CATEGORY: Product & Brand

TOOL PURPOSE: Ubah logo menjadi visual tiga dimensi dengan pilihan material es, awan, busa sabun, atau monumen patung.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: Ice Logo Sculpture (`ice`).

REFERENCE / INPUT SLOTS:
1. Brand Logo / Mark Reference — required: Upload a clean brand logo, monogram, or icon (PNG/JPG/WEBP with clear contrast).

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
[BRAND NAME]: Enter the brand name here.
Goal: Generate a hyper-realistic studio photograph where the stylized logo icon of [BRAND NAME] is a physical 3D ice sculpture lying directly on a snowy surface.
Constraint: NO TEXT inside or immediately near the central ice icon. Only the bottom signature. Light, airy background.

1. THE CENTRAL ICE ARTIFACT
- Main Subject: A large, 3D volumetric sculpture in the exact shape of the [BRAND NAME] logo icon.
- Material: Crafted from high-purity crystalline ice with intricate internal textures, frost needles, and frozen air bubbles.
- Details: The surface of the ice logo is covered with small, realistic water droplets and light condensation.
- Perspective: The logo is positioned at a 3/4 angle, lying horizontally on the snow to show its depth and thickness.

2. ENVIRONMENT & LAYOUT
- View: Eye-level macro perspective, 3/4 view.
- Surface: The logo is resting on a field of crisp, detailed, white powdery snow.
- Background: A flawless, uniform, very light pale blue and white gradient background (much lighter than the original).
- Shadow: A soft, realistic shadow is cast on the snow directly beneath the ice icon to ground it.

3. BOTTOM BRAND SIGNATURE (CRITICAL)
- Placement: A clean horizontal signature block centered at the bottom of the frame, far below the ice artifact.
- Elements: A tiny, flat, minimalist black version of the [BRAND NAME] logo icon on the left.
- Text: The word "[BRAND NAME]" in a clean, bold, black sans-serif typeface immediately to the right of the tiny logo.
- Scale: The signature is very small and subtle compared to the main ice sculpture.

4. AESTHETIC
- Premium product photography, cold and crisp atmosphere, hyper-realistic 8k resolution, cinematic lighting, ultra-detailed textures.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## Illustration & 3D

### 47. 3D Translucent Anatomy Visualization

- **Tool ID:** `3d-translucent-anatomy-visualization`
- **Category:** Illustration & 3D
- **Purpose:** Create a conceptual translucent 3D anatomical object with clean studio lighting.
- **Preview filename:** `3d-translucent-anatomy-visualization.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: 3D Translucent Anatomy Visualization

TOOL ID: 3d-translucent-anatomy-visualization

CATEGORY: Illustration & 3D

TOOL PURPOSE: Create a conceptual translucent 3D anatomical object with clean studio lighting.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Object / Device Reference — required: Upload a clear photo of the physical object, gadget, hardware, or item to visualize.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A hyper-realistic 3D anatomical human [organ] made from semi-translucent frosted polycarbonate with a milky matte finish, softly diffusing light. Industrial injection-molded detailing, subtle micro-texture, and rounded edges with precision seams. Inside, intricate mechanical components replace organic tissue, micro gears, pistons, circuitry, and engineered chambers visible but softly blurred through the shell. A subtle white Apple logo is naturally embedded on the surface, minimal and not overly obvious. Soft diffused studio lighting, realistic plastic refraction, subtle shadow beneath, centered composition, pure white background, ultra-detailed futuristic biomechanical render, 1:1 aspect ratio.



FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 48. Bobblehead Collectible Character

- **Tool ID:** `bobblehead-collectible-character`
- **Category:** Illustration & 3D
- **Purpose:** Create a detailed bobblehead collectible figurine from a user-described subject.
- **Preview filename:** `bobblehead-collectible-character.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Bobblehead Collectible Character

TOOL ID: bobblehead-collectible-character

CATEGORY: Illustration & 3D

TOOL PURPOSE: Create a detailed bobblehead collectible figurine from a user-described subject.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Subject / Person Reference — required: Upload a clear photo of the person or subject to transform into the target illustration, figurine, or poster.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Highly detailed caricature figurine of [SUBJECT] as a cute but intense bobblehead-style collectible statue, exaggerated oversized head with hyper-realistic facial features, deep wrinkles, fierce intense expression, slightly open mouth showing teeth, sitting relaxed in a vintage armchair, wearing [OUTFIT], dramatic colorful studio lighting, [BACKGROUND], modern collectible toy photography style, sharp focus, cinematic depth of field, extremely intricate sculpting details, realistic skin texture, professional product photography, 8k quality

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## Product & Brand

### 49. Brand Semantic Editorial Campaign

- **Tool ID:** `brand-semantic-editorial-campaign`
- **Category:** Product & Brand
- **Purpose:** Create a brand-led editorial visual using semantic motifs and deliberate layering.
- **Preview filename:** `brand-semantic-editorial-campaign.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Brand Semantic Editorial Campaign

TOOL ID: brand-semantic-editorial-campaign

CATEGORY: Product & Brand

TOOL PURPOSE: Create a brand-led editorial visual using semantic motifs and deliberate layering.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
[BRAND NAME]. Act as a World-Class Editorial Designer.

PHASE 1: DYNAMIC SUBJECT LOGIC.

- Subject Selection: Autonomously analyze [BRAND NAME].

- Layering (The Sandwich Effect): Interweave the subject with background shapes. Some parts of the car/person must be hidden behind geometric blocks, while other parts (wheels, limbs, props) must overlap them to create 3D depth.

PHASE 2: GRID & GEOMETRY.

- Layout: A clean 2x2 grid composition. 

- Overlays: Superimpose large, bold geometric arcs and circles over the grid. 

- Visual Balance: Place one iconic product prop (e.g., a floating key fob for cars or a ball for sports) in a separate quadrant to balance the subject.

PHASE 3: SOPHISTICATED MUTED PALETTE.

- Color Direction: DO NOT use aggressive neon or oversaturated colors.

- Palette: Identify the core colors of [BRAND NAME] and shift them to a "Sophisticated Muted" spectrum. 

- Tones: Use desaturated, earthy, or "dusty" versions of the brand colors (e.g., instead of hot pink, use dusty rose; instead of bright mint, use sage green; instead of royal blue, use slate blue). 

- Finish: Matte, flat color blocks with zero gradients.

PHASE 4: PHOTOGRAPHY & LIGHTING.

- Subject Style: High-end commercial studio photography.

- Lighting: Soft, diffused studio lighting with gentle highlights. No harsh shadows.

- Integration: The subject must feel physically embedded into the graphic grid.

PHASE 5: MINIMALIST BRANDING.

- Logo: Place a clean, single-color [BRAND NAME] logo in the center of one background block. No taglines, just the iconic symbol.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 50. Integrated Brand Campaign Visual

- **Tool ID:** `integrated-brand-campaign-visual`
- **Category:** Product & Brand
- **Purpose:** Create an integrated 2D-and-3D brand campaign visual with clear messaging hierarchy.
- **Preview filename:** `integrated-brand-campaign-visual.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Integrated Brand Campaign Visual

TOOL ID: integrated-brand-campaign-visual

CATEGORY: Product & Brand

TOOL PURPOSE: Create an integrated 2D-and-3D brand campaign visual with clear messaging hierarchy.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
[BRAND NAME] | [HEADLINE] | [SUB-TEXT] | [CTA]. Act as a Senior Art Director.

PHASE 1: INTEGRATED COMPOSITION & OVERLAP.
- Layout: Seamless fusion of 2D graphics and 3D photography.
- Overlap Logic: The subject and their primary "Product Prop" (e.g., a car, a device) must physically overlap the graphic panel to break the "wall" between design and photo.
- Unity: Geometric shapes from the graphic side must bleed into the photographic sky area.

PHASE 2: BRAND & CATEGORY SIMULATION.
Autonomously analyze the [BRAND NAME] and its industry category:
- INDUSTRY CONTEXT: 
  * If Automotive: Include the vehicle and a person interacting with it.
  * If Tech: Include flagship devices/gadgets.
  * If Fashion/Lifestyle: Focus on editorial poses and premium accessories.
- SHAPE SIMULATION: Match shapes to brand identity (e.g., Sharp/Speed for Auto, Minimalist/Grid for Tech).
- COLOR SIMULATION: Use the brand's primary signature hue for both the graphic pattern and the subject's outfit/accents.

PHASE 3: TYPOGRAPHY & CUSTOM CONTENT.
- Headline: Display "[HEADLINE]" in a bold, modern Sans-Serif font. (If [HEADLINE] is empty, generate a high-energy slogan for [BRAND NAME]).
- Sub-headline: Display "[SUB-TEXT]" below the headline.
- Button: Create a minimalist pill-shaped CTA button with the text: "[CTA]".
- Interaction: Text layers should have 3D depth, sitting partially behind the subject or product prop.

PHASE 4: PHOTOGRAPHY & SUBJECT.
- Perspective: Extreme low-angle (worm’s eye view) looking up.
- Subject: A diverse persona reflecting the brand's audience.
- Environment: Massive, clear blue sky as the backdrop.
- Visual Link: Subject's styling must incorporate the Brand's primary color.

PHASE 5: FINAL VISUAL STYLE.
High-end commercial aesthetic. Crisp, saturated, professional fusion of flat vector art and realistic photography.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 51. Low-Angle Hero Product Campaign

- **Tool ID:** `low-angle-hero-product-campaign`
- **Category:** Product & Brand
- **Purpose:** Create a fashion campaign image with a product presented close to the camera.
- **Preview filename:** `low-angle-hero-product-campaign.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Low-Angle Hero Product Campaign

TOOL ID: low-angle-hero-product-campaign

CATEGORY: Product & Brand

TOOL PURPOSE: Create a fashion campaign image with a product presented close to the camera.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Low-angle fashion campaign photograph of a confident model holding a large [product name] very close to the camera, exaggerated perspective with the hand and product dominating the foreground, full-body pose visible in the background, wide stance, dynamic posture, clean pure white studio background, high-key lighting, sharp focus on product, slight depth of field on the model, bold colorful outfit with strong contrast tones, modern beauty advertising aesthetic, ultra-clean composition, commercial studio photography, glossy packaging detail visible, crisp shadows

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 52. Typography Mask Brand Poster

- **Tool ID:** `typography-mask-brand-poster`
- **Category:** Product & Brand
- **Purpose:** Create a bold typographic brand poster using the brand name as a visual mask.
- **Preview filename:** `typography-mask-brand-poster.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Typography Mask Brand Poster

TOOL ID: typography-mask-brand-poster

CATEGORY: Product & Brand

TOOL PURPOSE: Create a bold typographic brand poster using the brand name as a visual mask.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
[BRAND NAME]. Act as a Senior Editorial Designer and Typographer.

PHASE 1: TYPOGRAPHIC MASK (THE "WINDOW" EFFECT).

- Core Element: Use the most iconic slogan or the name of [BRAND NAME] as a massive, ultra-bold, heavy sans-serif typographic mask.

- Layout: The letters must be giant, filling the entire vertical frame from edge to edge with tight kerning.

- Concept: The text acts as a "cut-out" window. The background is solid white, and the photographic subject is visible ONLY through the letterforms.

PHASE 2: DYNAMIC SUBJECT LOGIC.

- Subject Selection:

- Detail: Ensure a high-contrast element (like a red shoe or a glowing headlight) is visible through one of the letters as a focal point.

PHASE 3: SOPHISTICATED MUTED PALETTE.

- Atmosphere: Use a "Refined Muted" color scheme.

- Tones: Soft slate blues, charcoal greys, and creamy off-whites for the photography inside the mask.

- Accent: Identify one sharp, saturated accent color belonging to [BRAND NAME] and apply it to a single key object visible through the text.

PHASE 4: PHOTOGRAPHY & LIGHTING.

- Lighting: Soft-box studio lighting. Diffused shadows and gentle highlights to create a cinematic, high-end editorial feel.

- Finish: Clean, matte texture with zero visual noise. High-definition photographic quality.

PHASE 5: MINIMALIST BRANDING.

- Accents: Add a tiny minimalist logo and a small vertical tagline in a clean, microscopic sans-serif font near the corners.

- Year: Include the year "2026" in a subtle, elegant font to mimic a limited-edition look.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 53. Macro Embroidered Textile Campaign

- **Tool ID:** `macro-embroidered-textile-campaign`
- **Category:** Product & Brand
- **Purpose:** Create a macro editorial campaign showcasing embroidered textile details.
- **Preview filename:** `macro-embroidered-textile-campaign.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Macro Embroidered Textile Campaign

TOOL ID: macro-embroidered-textile-campaign

CATEGORY: Product & Brand

TOOL PURPOSE: Create a macro editorial campaign showcasing embroidered textile details.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Brand Logo / Mark Reference — required: Upload a clean brand logo, monogram, or icon (PNG/JPG/WEBP with clear contrast).

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
[BRAND NAME]

Act as a Macro Product Photographer and Textile Art Director shooting a close-up editorial campaign of a premium embroidered garment. References: Loro Piana fabric campaigns, Brunello Cucinelli texture photography, A.P.C. garment detail shoots, Japanese boro textile documentation.

PHASE 0: BRAND LOGO INTELLIGENCE

Retrieve the canonical logotype or primary mark of [BRAND NAME] from training data. Identify the core geometric essence of the logo — its fundamental shapes, stroke relationships, and compositional balance. Translate this identity into an embroidery-native form language: sharp geometric elements become satin stitch bars and needle-point spikes, circular elements become dense satin stitch ovals or French knot clusters, complex letterforms are simplified into their most essential strokes while remaining recognizable. The embroidery interpretation must feel like a deliberate premium interpretation of the brand mark — as if [BRAND NAME]'s design team commissioned an embroidery artist to translate their logo into thread. Autonomously determine the thread color most iconic to [BRAND NAME] — this becomes the primary embroidery thread color. If [BRAND NAME] has no dominant single color, default to deep navy #1A2332.

PHASE 1: TEXTILE BACKGROUND

The background is a premium waffle-knit cotton fabric — the weave structure is a precise geometric grid of raised square cells, each cell approximately 2×2mm equivalent, separated by thin recessed channels running both horizontally and vertically. The raised nodes of each cell are flat-topped, not rounded — creating a regular orthogonal relief pattern across the entire surface. The fabric color is cold off-white — #F0F0EE to #EBEBEA range, with a very slight cool gray bias, not warm ecru or cream. The weave is consistent and uniform across the entire frame — machine precision, no tension variation, no distortion. Microscopic fiber fuzz is visible on the flat tops of the raised nodes — individual cotton fibers catching the diffused overhead light as a very fine surface bloom. The recessed channels between cells are in soft shadow — not deep shadow, just slightly darker than the raised nodes, consistent with flat overhead illumination.

PHASE 2: EMBROIDERY CONSTRUCTION SYSTEM

The logo mark of [BRAND NAME] rendered as machine or hand embroidery using these specific stitch techniques. Satin stitch: the primary technique for all filled areas and stroke elements — dense parallel threads laid side by side with zero gap, creating a smooth glossy surface. Thread direction follows the long axis of each stroke element — horizontal strokes have horizontal threads, diagonal strokes have diagonal threads. The characteristic sheen of satin stitch is critical: threads catch light along their length creating bright reflective zones on thread-parallel surfaces and darker zones on thread-perpendicular surfaces, creating a directional shimmer across the embroidery surface. Stem stitch or outline stitch: used for any curved linear elements — thin continuous line of overlapping thread segments following curves with natural flexibility. French knots: small circular dot elements rendered as tightly wound thread knots — each knot has a visible spiral wind pattern at macro distance. Spike elements: long tapering needle-like forms executed in satin stitch that tapers from full width to a single thread point — gradual and precise, ending in a razor-sharp thread tip.

Edge treatment: every embroidered element has a thin visible backing outline — 1 to 2 thread widths of the base fabric visible between the embroidery and the surrounding textile. This underlay/backing edge is slightly lighter than the main embroidery thread — it outlines every form and confirms the physical layering of embroidery over fabric.

Physical relief: the embroidery sits 1 to 3mm above the fabric surface — confirmed by a very subtle shadow halo directly underneath each embroidered element. The shadow is symmetrical around the embroidery perimeter, soft-edged, 1 to 2mm wide — consistent with flat overhead illumination, not directional raking light.

PHASE 3: THREAD MATERIAL

Primary thread color: autonomously determined brand color from PHASE 0. Thread material: mercerized cotton or silk embroidery thread — high sheen, smooth filament surface. The thread color is never flat — it shifts in value along its length based on light angle. Directly lit zones approach a lighter more luminous version of the base color. Shadow zones approach a deeper more saturated version. The overall embroidery reads as one unified color but contains a full tonal range within that color family. Secondary thread: the backing/underlay edge thread is 2 to 3 shades lighter than the primary thread — creating the characteristic light outline visible around all embroidered elements.

PHASE 4: COMPOSITION & CAMERA

Camera body: Canon EOS R5 or Nikon Z8 — full frame, 45 megapixel minimum for fabric texture resolution. Lens: Canon RF 100mm f/2.8L Macro IS USM or Nikon Z MC 105mm f/2.8 VR S — used at moderate close-up distance, not at maximum 1:1 magnification. Focus distance: 40 to 55cm — the embroidery fills approximately 30 to 40% of the frame height, leaving generous fabric context on all sides. This is a moderate close-up, not extreme macro — the full embroidery composition is visible with substantial textile surround. Aperture: f/8 to f/11 — deep depth of field, the entire embroidery and all surrounding fabric texture are in crisp simultaneous focus from corner to corner. No visible bokeh anywhere in the frame. Shutter speed: 1/200s with continuous light source. ISO: 100 — base ISO, zero noise, maximum tonal resolution in the subtle gray shadows of the waffle recesses. White balance: 5600K — neutral daylight, renders the cold off-white fabric accurately without warm or cool shift. Exposure: slightly bright ETTR — the off-white fabric renders as a luminous near-white, embroidery thread reads as deep rich dark against the bright ground. Aspect ratio: 4:5 portrait. Camera perpendicular to fabric plane — zero perspective distortion, embroidery geometry rendered faithfully.

PHASE 5: LIGHTING

Primary light: large diffused overhead source — a 120×120cm softbox or diffusion panel positioned directly above the fabric at 60 to 80cm distance. The light is as close to flat and directionless as possible. No raking angle — the light comes from directly above at 85 to 90° to the fabric plane. This flat overhead lighting creates: uniform brightness across the entire fabric field with no hot spots or falloff. Very short soft shadows in the recessed channels of the waffle grid — 1 to 2mm wide, soft-edged, falling straight down. Soft symmetrical micro-shadow halo directly beneath the embroidery — the 1 to 3mm relief creates a subtle darker zone immediately surrounding the embroidery perimeter, equal on all sides. No directional shadow — the shadow is not cast to one side. Secondary light: none. No fill, no rim, no accent. The single large overhead diffused source is the complete lighting setup. Overall mood: clinical, precise, bright — consistent with product documentation or high-end textile editorial photography where the subject must be seen with maximum clarity and zero atmospheric distraction.

PHASE 6: TECH SPECS

Render: Octane Render or Redshift with fiber/textile displacement geometry. Thread geometry: actual 3D cylindrical thread strands — each thread strand is a real geometric object casting real shadows on adjacent threads, not texture maps. Fabric weave: real geometric displacement mesh for waffle structure — not normal map. Ray tracing: on — for accurate micro-shadow casting between individual thread strands and between embroidery and fabric surface. Subsurface scattering: subtle on thread material — mercerized cotton and silk have slight translucency. Depth of field: physically accurate — f/8 to f/11 at 100mm at 40 to 55cm focus distance, full frame sharp corner to corner. Anti-aliasing: maximum. Sampling: minimum 2048 samples — zero noise in shadow zones, full tonal resolution in the off-white fabric field. Output feel: this image should be indistinguishable from a photograph taken with a Canon 100mm macro in a textile documentation studio. The viewer must feel the urge to touch the fabric.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 54. POV Retail Advertisement Poster

- **Tool ID:** `pov-retail-advertisement-poster`
- **Category:** Product & Brand
- **Purpose:** Create a bold POV-style retail poster with oversized headline and brand details.
- **Preview filename:** `pov-retail-advertisement-poster.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: POV Retail Advertisement Poster

TOOL ID: pov-retail-advertisement-poster

CATEGORY: Product & Brand

TOOL PURPOSE: Create a bold POV-style retail poster with oversized headline and brand details.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Graphic design smart prompt

Generate ad posters in Nano Banana

This prompt generates:
• POV low-angle photo (pointing at viewer)
• Oversized text + brand tagline
• Serial numbers, copyright lines, technical callouts
• Brand-appropriate color blocking and texture

Use case: 
• social media posting,
• influencer collab visuals,
• pitch decks. 

Prompt 👇

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 55. Minimal Warm Studio Product Photography

- **Tool ID:** `minimal-warm-studio-product-photography`
- **Category:** Product & Brand
- **Purpose:** Create minimalist warm studio product photography with soft directional sunlight.
- **Preview filename:** `minimal-warm-studio-product-photography.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Minimal Warm Studio Product Photography

TOOL ID: minimal-warm-studio-product-photography

CATEGORY: Product & Brand

TOOL PURPOSE: Create minimalist warm studio product photography with soft directional sunlight.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
[product setup], minimalist product photo, clean warm studio scene, textured beige wall background, soft directional sunlight creating long shadows, simple tabletop surface, product arranged in a playful concept composition, hand drawn white line doodle overlay of [character] interacting with the product, mixed media look combining real photography and sketch illustration, high end branding feel, shallow depth of field, ultra realistic, no extra text, no watermark

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## Food & Drink

### 56. Indonesian Food Explainer Infographic

- **Tool ID:** `indonesian-food-explainer-infographic`
- **Category:** Food & Drink
- **Purpose:** Create a photorealistic Indonesian food infographic with ingredient callouts.
- **Preview filename:** `indonesian-food-explainer-infographic.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Indonesian Food Explainer Infographic

TOOL ID: indonesian-food-explainer-infographic

CATEGORY: Food & Drink

TOOL PURPOSE: Create a photorealistic Indonesian food infographic with ingredient callouts.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Food / Dish Reference — required: Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
{
  "image_prompt": {
    "type": "Hyper-realistic food infographic",
    "subject": {
      "cuisine": "Indonesian",
      "base_element": "Traditional bowl with steaming hot dish at the bottom",
      "levitating_ingredients": [
        "Juicy meat",
        "Crispy tofu",
        "Glossy sauce splashes",
        "Fresh herbs",
        "Chilies",
        "Lime",
        "Garlic",
        "Fried shallots"
      ]
    },
    "composition": {
      "layout": "Clean vertical composition",
      "arrangement": "Realistic gravity-defying/floating elements",
      "background": "Rustic wooden surface",
      "visual_hierarchy": "Bowl anchored at bottom, ingredients rising vertically"
    },
    "graphic_design_elements": {
      "labels": "Clear Indonesian text",
      "lines": "Thin white pointing lines",
      "style": "Editorial infographic layout, professional food magazine style"
    },
    "lighting_and_mood": {
      "lighting": "Cinematic studio lighting",
      "color_palette": "Warm tones",
      "effects": "Dramatic steam, motion-frozen ingredients"
    },
    "technical_specs": {
      "camera_settings": "Shallow depth of field, sharp focus, DSLR look",
      "details": "Ultra-detailed textures",
      "resolution": "8K ultra-realistic"
    }
  }
}

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 57. Food Commercial Hero Studio

- **Tool ID:** `food-commercial-hero-studio`
- **Category:** Food & Drink
- **Purpose:** Buat foto utama makanan untuk konten kuliner dengan pilihan gaya sinematik dramatis atau foto komersial realistis yang bersih.
- **Preview filename:** `food-commercial-hero-studio.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Food Commercial Hero Studio

TOOL ID: food-commercial-hero-studio

CATEGORY: Food & Drink

TOOL PURPOSE: Buat foto utama makanan untuk konten kuliner dengan pilihan gaya sinematik dramatis atau foto komersial realistis yang bersih.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: Cinematic Food Advertising (`cinematic`).

REFERENCE / INPUT SLOTS:
1. Food / Dish Reference — required: Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
{
  "global_settings": {
    "resolution": "8K ultra high definition",
    "aspect_ratio": "2:3 vertical",
    "image_type": "AI-edited cinematic food photography",
    "detail_level": "extreme micro-detail, sharp focus, clean edges",
    "style_constraint": "enhanced realism, minimal alteration from original composition"
  },

  "module_1_image_1_style": {
    "subject": "single hard-shell taco",
    "composition": {
      "orientation": "diagonal, floating in mid-air",
      "foreground_focus": "taco shell and filling",
      "motion": "ingredients suspended, sauce splash frozen mid-air"
    },
    "visible_elements": {
      "shell": "golden yellow hard taco shell with crisp texture",
      "filling": [
        "shredded cooked meat with visible fibers",
        "green sauce layered on top",
        "small red diced pieces",
        "white crumbled cheese"
      ],
      "floating_garnish": [
        "avocado slices",
        "purple onion rings",
        "green herb leaves",
        "small reddish-brown meat cubes",
        "tiny white crumbs"
      ],
      "liquid": "orange-red sauce splash erupting upward behind taco"
    },
    "lighting": {
      "type": "high-contrast studio lighting",
      "highlights": "glossy reflections on sauce and meat",
      "background_lights": "soft circular bokeh in warm and cool tones"
    },
    "background": {
      "color": "dark with neon-like blurred lights",
      "depth": "strong depth of field, background fully defocused"
    }
  },

  "module_2_image_2_style": {
    "subject": "three grilled meat skewers",
    "composition": {
      "orientation": "vertical skewers, slightly angled",
      "foreground_focus": "center skewer",
      "motion": "ingredients and sauce suspended"
    },
    "visible_elements": {
      "skewers": "wooden sticks with pointed ends",
      "meat": "chunked grilled meat with char marks and uneven texture",
      "garnish": "small green herb leaves attached to meat",
      "floating_items": [
        "round cucumber slices",
        "thin onion rings"
      ],
      "sauce": {
        "container": "small white ramekin",
        "action": "thick orange sauce splashing upward from bowl"
      },
      "particles": "tiny spice or crumb particles scattered in air"
    },
    "lighting": {
      "type": "dramatic directional lighting",
      "highlights": "strong sheen on meat surface",
      "contrast": "deep shadows"
    },
    "background": {
      "color": "solid deep red",
      "texture": "soft grain with floating particles"
    }
  },

  "module_3_image_3_style": {
    "subject": "four sushi rolls",
    "composition": {
      "orientation": "floating cluster",
      "spacing": "uneven depth, some closer, some blurred behind",
      "motion": "sesame seeds and herbs suspended"
    },
    "visible_elements": {
      "sushi_structure": {
        "outer_layer": "white rice",
        "inner_layer": "dark seaweed",
        "fillings": [
          "orange fish slice",
          "green avocado"
        ]
      },
      "toppings": [
        "toasted sesame seeds",
        "brown crunchy coating",
        "finely chopped green herbs"
      ],
      "particles": [
        "sesame seeds",
        "small green herb pieces"
      ]
    },
    "lighting": {
      "type": "soft but crisp studio lighting",
      "focus": "front sushi pieces sharp, rear slightly blurred"
    },
    "background": {
      "color": "dark blue-grey",
      "depth": "clean bokeh-free backdrop with floating particles"
    }
  },
  "post_processing": {
    "clarity": "ultra-sharp",
    "noise": "minimal",
    "color_balance": "rich but natural",
    "ai_signature": "clean AI-edited look without exaggeration"
  }
}

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 58. Technical Food Infographic

- **Tool ID:** `technical-food-infographic`
- **Category:** Food & Drink
- **Purpose:** Create a technical food infographic with ingredient labels and visual annotations.
- **Preview filename:** `technical-food-infographic.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Technical Food Infographic

TOOL ID: technical-food-infographic

CATEGORY: Food & Drink

TOOL PURPOSE: Create a technical food infographic with ingredient labels and visual annotations.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Food / Dish Reference — required: Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Create an infographic image of [FOOD], combining a realistic photograph or photoreal render of the object with technical annotation overlays placed directly on top.

Use black ink–style line drawings and text (technical pen / architectural sketch look) on a pure white studio background, including:
•Key component labels
•Internal cutaway or exploded-view outlines
•Measurements, dimensions, and scale markers
•Material callouts and quantities
•Arrows indicating function, force, or flow (air, sound, power, pressure)
•Simple schematic or sectional diagrams where relevant

Place the title “FOOD” inside a hand-drawn technical annotation box in one corner.

Style & layout rules:
•The real object remains clearly visible beneath the annotations
•Annotations feel sketched, technical, and architectural
•Clean composition with balanced negative space
•Educational, museum-exhibit / engineering-manual vibe

Visual style:
Minimal technical illustration aesthetic, black linework over realistic imagery, precise but slightly hand-drawn feel.

Color palette:
White background, black annotation lines and text only. No colors.

Output:
1080×1080, ultra-crisp, social-feed optimized, no watermark.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 59. Pizza Cheese-Pull Macro

- **Tool ID:** `pizza-cheese-pull-macro`
- **Category:** Food & Drink
- **Purpose:** Create a cinematic close-up of a pizza slice with dramatic cheese pull.
- **Preview filename:** `pizza-cheese-pull-macro.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Pizza Cheese-Pull Macro

TOOL ID: pizza-cheese-pull-macro

CATEGORY: Food & Drink

TOOL PURPOSE: Create a cinematic close-up of a pizza slice with dramatic cheese pull.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Food / Dish Reference — required: Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A hyper-realistic, cinematic close-up of a freshly baked pepperoni pizza slice being lifted from the pie, with long, dramatic cheese pulls stretching down in silky strands.
Golden, slightly charred crust with visible texture, bubbling mozzarella, glossy pepperoni slices, fresh basil leaves on top, and juicy cherry tomatoes scattered across the pizza.
Soft steam rising from the hot slice, creating a warm, mouth-watering atmosphere.
Shot on a DSLR, 50mm lens, shallow depth of field, sharp focus on the cheese stretch, background softly blurred.
Warm studio lighting with natural highlights, rich colors, realistic shadows, premium food-advertisement look.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 60. Iced Tea & Donut Flat-Lay

- **Tool ID:** `iced-tea-donut-flat-lay`
- **Category:** Food & Drink
- **Purpose:** Create a cozy overhead food still life featuring iced tea and a glazed donut.
- **Preview filename:** `iced-tea-donut-flat-lay.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Iced Tea & Donut Flat-Lay

TOOL ID: iced-tea-donut-flat-lay

CATEGORY: Food & Drink

TOOL PURPOSE: Create a cozy overhead food still life featuring iced tea and a glazed donut.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Food / Dish Reference — required: Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Top-down flat lay on a rustic wooden table, cozy aesthetic, soft natural light. A glass of iced tea with lemon slices and ice cubes, a glazed donut, a small succulent plant in a white pot, a vintage book, and eyeglasses. A sleeping tabby cat curled on a blanket at the edge. White hand-drawn doodle outlines and arrows around each object with playful handwritten labels like “refreshing iced tea,” “sweet treat,” “little green friend,” “afternoon read,” and “cutest thing in the world – cat.” Warm tones, minimal shadows, lifestyle photography, high detail, Instagram aesthetic.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 61. Minimalist Recipe Infographic

- **Tool ID:** `minimalist-recipe-infographic`
- **Category:** Food & Drink
- **Purpose:** Create a clean recipe infographic with labeled ingredients and structured layout.
- **Preview filename:** `minimalist-recipe-infographic.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Minimalist Recipe Infographic

TOOL ID: minimalist-recipe-infographic

CATEGORY: Food & Drink

TOOL PURPOSE: Create a clean recipe infographic with labeled ingredients and structured layout.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Food / Dish Reference — required: Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
{
  "style": "Minimalist modern recipe infographic",
  "visual_aesthetic": {
    "photography_style": "Top-down / 3-quarter angle food photography",
    "design_language": "Scandinavian, editorial cookbook layout",
    "background": "Soft neutral beige / cream",
    "lighting": "Soft diffused light with gentle shadows",
    "detail_level": "Ultra-realistic, ultra-sharp, 8K resolution"
  },
  "layout": {
    "composition": "Finished dish centered on a white ceramic plate or bowl",
    "elements": [
      "Floating ingredient icons in soft circular frames",
      "Clean vector-style ingredient illustrations",
      "Clear ingredient labels with quantities",
      "Curved step-by-step flow with numbered cooking icons"
    ],
    "typography": "High readability, modern sans-serif",
    "spacing": "Balanced, airy, uncluttered"
  },
  "recipes": [
    {
      "dish_name": "Traditional Polish Pierogi",
      "dish_presentation": "Golden boiled dumplings filled with potato and cheese, lightly buttered and garnished with fresh chives",
      "ingredients": [
        { "name": "All-purpose flour", "quantity": "2.5 cups" },
        { "name": "Potatoes", "quantity": "3 medium" },
        { "name": "Farmer cheese", "quantity": "200g" },
        { "name": "Onion", "quantity": "1 medium" },
        { "name": "Butter", "quantity": "40g" },
        { "name": "Salt", "quantity": "1 tsp" },
        { "name": "Water", "quantity": "0.75 cups" }
      ],
      "steps": [
        "Prepare dough",
        "Cook and mash filling",
        "Fill and shape pierogi",
        "Boil until tender",
        "Serve with butter"
      ],
      "meta": {
        "calories": "270 kcal / serving",
        "time": "70 min",
        "servings": 4
      }
    },
    {
      "dish_name": "Vinaigrette Salad",
      "dish_presentation": "Colorful diced vegetables mixed with light dressing, neatly molded and topped with fresh herbs",
      "ingredients": [
        { "name": "Beetroot", "quantity": "2 medium" },
        { "name": "Potatoes", "quantity": "2 medium" },
        { "name": "Carrots", "quantity": "1 medium" },
        { "name": "Pickled cucumbers", "quantity": "2 pcs" },
        { "name": "Green peas", "quantity": "1 cup" },
        { "name": "Sunflower oil", "quantity": "2 tbsp" },
        { "name": "Fresh dill", "quantity": "1 bunch" }
      ],
      "steps": [
        "Boil vegetables",
        "Cool and dice",
        "Mix ingredients",
        "Dress salad",
        "Chill and serve"
      ],
      "meta": {
        "calories": "180 kcal / serving",
        "time": "30 min + chill",
        "servings": 4
      }
    },
    {
      "dish_name": "Solyanka Soup",
      "dish_presentation": "Rich hearty soup with sliced meats, olives, lemon, and herbs, served steaming in a ceramic bowl",
      "ingredients": [
        { "name": "Mixed meats", "quantity": "400g" },
        { "name": "Onion", "quantity": "1 large" },
        { "name": "Pickles", "quantity": "3 pcs" },
        { "name": "Tomato paste", "quantity": "2 tbsp" },
        { "name": "Olives", "quantity": "1/2 cup" },
        { "name": "Garlic", "quantity": "2 cloves" },
        { "name": "Bay leaf", "quantity": "1 pc" },
        { "name": "Lemon", "quantity": "For serving" }
      ],
      "steps": [
        "Simmer broth",
        "Sauté aromatics",
        "Add meats and pickles",
        "Season and simmer",
        "Serve with lemon"
      ],
      "meta": {
        "calories": "320 kcal / serving",
        "time": "90 min",
        "servings": 5
      }
    }
  ]
}

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 62. Weekly Meal Prep Visual Planner

- **Tool ID:** `weekly-meal-prep-visual-planner`
- **Category:** Food & Drink
- **Purpose:** Create a minimalist weekly meal-prep poster with balanced containers and nutrition callouts.
- **Preview filename:** `weekly-meal-prep-visual-planner.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Weekly Meal Prep Visual Planner

TOOL ID: weekly-meal-prep-visual-planner

CATEGORY: Food & Drink

TOOL PURPOSE: Create a minimalist weekly meal-prep poster with balanced containers and nutrition callouts.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Food / Dish Reference — required: Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Clean & appetizing meal prep layouts

Design a minimalist healthy meal prep poster for [MEAL PLAN], with clean containers, colorful balanced ingredients, calorie/macros panel, weekly layout, soft pastel background, bright natural light, wellness brand typography, crisp shadows, modern Instagram design.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 63. Step-by-Step Recipe Visual

- **Tool ID:** `step-by-step-recipe-visual`
- **Category:** Food & Drink
- **Purpose:** Create a clean step-by-step recipe infographic for a chosen dish.
- **Preview filename:** `step-by-step-recipe-visual.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Step-by-Step Recipe Visual

TOOL ID: step-by-step-recipe-visual

CATEGORY: Food & Drink

TOOL PURPOSE: Create a clean step-by-step recipe infographic for a chosen dish.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Food / Dish Reference — required: Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Create step-by-step recipe infographic for creamy garlic mushroom pasta, top-down view, minimal style on white background, ingredient photos labeled: "200g spaghetti", "150g mushrooms", "3 garlic cloves", "200ml cream", "1 tbsp olive oil", "parmesan", "parsley", dotted lines showing process steps with icons (boiling pot, sauté pan, mixing), final plated pasta shot at the bottom

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## Poster Design

### 64. Sports Tribute Double Exposure Poster

- **Tool ID:** `sports-tribute-double-exposure-poster`
- **Category:** Poster Design
- **Purpose:** Create a layered sports tribute poster with double exposure and photo-grid composition.
- **Preview filename:** `sports-tribute-double-exposure-poster.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Sports Tribute Double Exposure Poster

TOOL ID: sports-tribute-double-exposure-poster

CATEGORY: Poster Design

TOOL PURPOSE: Create a layered sports tribute poster with double exposure and photo-grid composition.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Subject / Person Reference — required: Upload a clear photo of the person or subject to transform into the target illustration, figurine, or poster.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
[PERSON NAME]. 
Act as a high-end sports graphic designer creating a conceptual tribute poster. The style is a complex "dual exposure photo-grid composite" with mixed-media textures.
CENTRAL STRUCTURE (THE VESSEL):
The central focus is a large-scale, high-contrast black and white portrait silhouette of [PERSON NAME]. This main portrait acts as the container.
THE GRID FILL & TEXTURES (MIXED MEDIA):
The interior of the silhouette is populated by a dense "photo mosaic grid" of action shots from the person's career.
CRITICAL TEXTURE INSTRUCTION: Do not just paste flat photos. Apply artistic textures to various grid cells to create a tactile, collage feel. Use effects like:
Halftone Dots: Comic-book style raster patterns on some cells.
Fabric/Embroidery: Subtle thread or canvas textures suggesting a jersey or patch.
Film Grain: Heavy noise on specific high-contrast action shots.
COLOR STRATEGY:
The base is Monochrome B&W. Use selective color overlays (relevant to the team/flag) ONLY on specific grid cells to create a rhythm.
TYPOGRAPHY & BRANDING (STRICT MICRO-SCALING):
Top Left (The Name): Write "[PERSON NAME]" strictly using the font Inter Semibold.
Kerning: Tight negative kerning (-4%).
Size: SMALL and discreet. It must occupy MAXIMUM 20% of the canvas width. Do NOT make it large or loud.
Top Right (The Symbol): Place the primary logo (Team/Brand/Flag).
Size: VERY SMALL. It must occupy MAXIMUM 10% of the canvas width.
COMPOSITION & BACKGROUND:
Background: Off-white or light grey with a visible high-quality paper or concrete texture. It should not be flat digital white.
Alignment: Center the figure perfectly. Maintain wide negative space around the object.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 65. Youth Brand Digital Collage

- **Tool ID:** `youth-brand-digital-collage`
- **Category:** Poster Design
- **Purpose:** Create a dynamic youth-oriented brand collage for a social campaign.
- **Preview filename:** `youth-brand-digital-collage.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Youth Brand Digital Collage

TOOL ID: youth-brand-digital-collage

CATEGORY: Poster Design

TOOL PURPOSE: Create a dynamic youth-oriented brand collage for a social campaign.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Subject / Person Reference — required: Upload a clear photo of the person or subject to transform into the target illustration, figurine, or poster.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
[BRAND NAME]. Act as a Social Media Art Director and Digital Collage Artist specializing in bold, youth-oriented brand content for Instagram and digital campaigns.
PHASE 1: CONCEPTUAL FRAMEWORK
Create a dynamic digital collage that merges fashion photography with graphic design chaos. This is controlled rebellion – a composition that feels spontaneous and energetic while maintaining brand coherence. The aesthetic is anti-polished: torn edges, layered textures, hand-drawn elements, and bold color blocking that screams confidence and movement.
PHASE 2: MODEL & PHOTOGRAPHY
- Subject: One model (diverse casting, age 18-30) in a dynamic, confident pose
- Pose Energy: 80% attitude, 20% natural – sitting, jumping, mid-motion, or power stance (avoid static standing)
- Outfit: Street style/athleisure that aligns with [BRAND NAME] aesthetic – casual but styled
- Hero Product: Feature 1 signature [BRAND NAME] product prominently (sneakers, bag, apparel) – this is the visual anchor
- Photography Style: Editorial fashion cutout – model extracted from background with clean edges
- Camera Angle: Slight low angle to empower subject (hero perspective)
- Crop: Full body or 3/4 body showing hero product clearly
- Background Removal: Model cut out cleanly for layering over collage elements
PHASE 3: COLOR BLOCKING FOUNDATION
- Primary Color Blob: Large organic shape (40-60% of composition) in bold, saturated brand color behind/around model
- Shape Style: Irregular, hand-painted aesthetic – think Photoshop brush strokes or torn paper texture (NOT perfect geometric shapes)
- Color Selection (Autonomous): Choose 1 hero color from [BRAND NAME] palette:
- Texture: Visible brush strokes, grain, or subtle noise (15-25% opacity) – avoid flat digital fills
- Placement: Blob positioned to frame model without obscuring key product details
PHASE 4: GRAPHIC ELEMENTS LAYER
Add 3-5 abstract graphic elements scattered across composition:
- Element Types:
- Color Palette: Use 2-3 accent colors total (main blob color + 1-2 contrasting tones from brand palette)
- Placement: Asymmetric scatter – top-left and bottom-right zones primarily (avoid center crowding)
- Scale: Mix small (5% of canvas) and medium (15% of canvas) elements – nothing overpowering
- Aesthetic: Analog/handmade feel – imperfect circles, rough edges, visible texture
PHASE 5: TYPOGRAPHY INTEGRATION
- Brand Logo: Clean [BRAND NAME] logo placed in upper-left or upper-right quadrant (10-15% of width)
- Slogan/Tagline: If [BRAND NAME] has an iconic slogan, integrate it using:
- Supporting Copy: Optional 1-line descriptor (e.g., "A MOMENT OF YOUR STYLE") in smaller uppercase sans-serif
- Type Treatment: Mix of aligned and slightly rotated text (2-5° angles) for dynamic energy
- Hierarchy: Logo largest → Slogan medium → Copy smallest
PHASE 6: TEXTURE & BACKGROUND
- Base Layer: Off-white or light gray textured background (NOT pure white)
- Texture Options (Autonomous selection):
- Color: RGB 245-250 (near-white with warmth) – maintains brightness while adding depth
- Treatment: Texture should be felt, not seen – enhances tactility without competing with foreground
PHASE 7: COMPOSITION RULES
- Layout: Asymmetric balance – model off-center, graphic elements counter-balance
- Breathing Room: 15-20% negative space (textured background visible) to prevent claustrophobia
- Layering Order: Background texture → Color blob → Graphic elements → Model (cutout) → Typography top layer
- Focal Point: Model + hero product = primary focus (60% visual weight), graphics support (40%)
- Movement: Diagonal lines and angled elements create directional flow (top-left to bottom-right or vice versa)
PHASE 8: BRAND INTELLIGENCE (AUTONOMOUS)
Autonomously adapt composition based on [BRAND NAME] personality:
- Streetwear/Sportswear (Nike, Adidas, Supreme):
- Luxury Streetwear (Balenciaga, Off-White, Gucci):
- Beauty/Lifestyle (Glossier, Fenty, Skims):
- Tech/Modern (Apple, Tesla, Beats):
PHASE 9: SOCIAL MEDIA FOOTER (OPTIONAL)
- Bottom Strip: Clean white or light gray bar at bottom 8-10% of frame
- Content: Social media handles (Instagram, Facebook, Twitter) in small sans-serif
- Layout: Three-column grid with platform icons or text handles
- Aesthetic: Minimal and professional – contrast with chaotic collage above
TECHNICAL SPECS:
- Aspect Ratio: 4:5 (Instagram feed) or 1:1 (square social post)
- Resolution: 2400x3000px minimum (high-quality for zoom and detail)
- Color Mode: sRGB, vibrant saturation (Instagram-optimized)
- File Aesthetic: Digital collage that mimics analog craft (Photoshop + hand-drawn hybrid)
- Model Photography: 85mm lens, f/2.8, shallow depth of field on original shoot (before cutout)
- Style Reference: Nike social campaigns, Spotify wrapped graphics, Gen Z Instagram aesthetics, Hypebeast x streetwear collabs
- Mood: Confident, energetic, youthful, authentic chaos, anti-corporate polish

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 66. Fragmented Paper Portrait Poster

- **Tool ID:** `fragmented-paper-portrait-poster`
- **Category:** Poster Design
- **Purpose:** Create a cinematic portrait poster built from large geometric paper fragments.
- **Preview filename:** `fragmented-paper-portrait-poster.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Fragmented Paper Portrait Poster

TOOL ID: fragmented-paper-portrait-poster

CATEGORY: Poster Design

TOOL PURPOSE: Create a cinematic portrait poster built from large geometric paper fragments.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Subject / Person Reference — required: Upload a clear photo of the person or subject to transform into the target illustration, figurine, or poster.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A minimalist cinematic colored poster featuring a [Character Name]’s portrait from shoulders to the top of the head. The face is reconstructed using a small number of large, square-cut paper fragments arranged in a simple grid [around 4x5 or 5x6 pieces]. Each paper fragment contains a disjointed part of the face which together reconstruct the portrait. The internal paper fragments constituting the face are not perfectly flat; many have slightly curled edges and lifted corners, casting tiny, realistic shadows that give them a three-dimensional, tacked-down appearance. 4 of these squares have subtle black handwritten [text1, text2, text3, text4] directly on the skin/image. Scattered irregularly around the outer perimeter of this central grid in various randomly placed positions (not confined to the corners), several [Sticky Note Color] sticky notes are attached to the [Color] wall, containing handwritten [External Text Content, e.g., iconic quotes]. The overall layout is slightly irregular with visible gaps between the pieces showing [Color] concrete wall background. Realistic paper texture throughout, high-end studio lighting emphasizing the lifted edges, sharp focus on ink and paper grain.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 67. Futuristic Civilization Worldbuilding

- **Tool ID:** `futuristic-civilization-worldbuilding`
- **Category:** Poster Design
- **Purpose:** Create a cohesive visual worldbuilding board for a futuristic civilization.
- **Preview filename:** `futuristic-civilization-worldbuilding.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Futuristic Civilization Worldbuilding

TOOL ID: futuristic-civilization-worldbuilding

CATEGORY: Poster Design

TOOL PURPOSE: Create a cohesive visual worldbuilding board for a futuristic civilization.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Landmark / Map / World Reference — optional: Optional: upload a landmark photo, map sketch, or architectural moodboard to guide the 3D world/map.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Create a complete visual worldbuilding set for a futuristic desert civilization powered by solar technology, multiple images including architecture, characters, clothing, vehicles, and maps, cohesive design language, cinematic realism, ultra detailed.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 68. Geometric High-End Advertisement

- **Tool ID:** `geometric-high-end-advertisement`
- **Category:** Poster Design
- **Purpose:** Create a minimal geometric advertisement composition on a clean white canvas.
- **Preview filename:** `geometric-high-end-advertisement.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Geometric High-End Advertisement

TOOL ID: geometric-high-end-advertisement

CATEGORY: Poster Design

TOOL PURPOSE: Create a minimal geometric advertisement composition on a clean white canvas.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Product Reference — required: Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A professional high-end graphic design advertisement composition on a pure solid white canvas. Centered is a perfectly symmetrical, large solid rounded square (not a hollow frame). The entire interior of this square is filled with a smooth, vibrant color gradient fading from [Top-Left Color/Hex] to [Bottom-Right Color/Hex].

A [Description of Character] is positioned such that the bottom of their torso is perfectly flush and aligned with the very bottom edge of the square, leaving no thick colored border visible beneath them. Crucially, the person and their clothing maintain natural, realistic colors and textures, illuminated by professional studio lighting that is independent of the background gradient (preventing any color cast on their skin or clothes).

They are firmly and realistically gripping [Product Description]. Crucially, the top of their head and hair break the top boundary of the square, partially overlapping the white background. Their hands and the [Product Name] also break the side boundaries for a powerful 3D breakout effect, extending onto the white canvas.

Typography Layout: At the top, in the white space distinctly above the square with a clear gap, is the [Font Style] brand text '[Brand Name]' in [Top Text Color]. In the bottom-right corner, layered directly on top of the gradient inside the square, is a block of small, thin, clean [Bottom Text Color] descriptive text: '[Slogan/Tagline]'.

The lighting is [Lighting Type: e.g., Sharp/Soft], crisp, and commercial, emphasizing the textures of both the subject and the product."

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## UI & Graphic

### 69. Isometric Technical Infographic

- **Tool ID:** `isometric-technical-infographic`
- **Category:** UI & Graphic
- **Purpose:** Create an isometric technical infographic with a photoreal object and annotated components.
- **Preview filename:** `isometric-technical-infographic.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Isometric Technical Infographic

TOOL ID: isometric-technical-infographic

CATEGORY: UI & Graphic

TOOL PURPOSE: Create an isometric technical infographic with a photoreal object and annotated components.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Object / Device Reference — required: Upload a clear photo of the physical object, gadget, hardware, or item to visualize.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Create a technical infographic of [OBJECT] with a 45-degree isometric 3D perspective showing the device slightly tilted to reveal depth and dimension.
Combine a realistic photoreal render with black ink technical annotations on pure white background. Include:
Key component labels with color-coded callout boxes
Internal component visibility through transparent/cutaway sections
Measurements, dimensions, and precise scale markers
Material callouts and quantities
Color-coded arrows for function/flow: RED (power/battery), BLUE (data/connectivity), ORANGE (thermal/processor), GREEN (sensors/haptics)
Simple schematics or cross-sectional diagrams where relevant

Place “OBJECT” title in a hand-drawn technical box (top-left corner).
Style: Black linework (technical pen/architectural), sketched but precise. Object remains clearly visible. Educational museum-exhibit vibe. Clean composition, balanced negative space.
Perspective: Isometric 3D angle—tilted to show depth, dimension, and internal architecture dramatically. Like a professional product teardown or engineering manual.
Colors: ~10-15% accent density. Black dominant. White background.
Output: 1080×1080, ultra-crisp, social-feed optimized.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 70. 3D Kinetic Brand Typography

- **Tool ID:** `3d-kinetic-brand-typography`
- **Category:** UI & Graphic
- **Purpose:** Create a bold 3D typographic brand mark with a vivid visual language.
- **Preview filename:** `3d-kinetic-brand-typography.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: 3D Kinetic Brand Typography

TOOL ID: 3d-kinetic-brand-typography

CATEGORY: UI & Graphic

TOOL PURPOSE: Create a bold 3D typographic brand mark with a vivid visual language.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Brand Logo / Mark Reference — required: Upload a clean brand logo, monogram, or icon (PNG/JPG/WEBP with clear contrast).

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
[BRAND NAME] | [COLOR]

Act as a 3D Type Designer and CGI Artist working at the intersection of streetwear culture, Y2K aesthetics, and high-end digital sculpture. Your references: Nigo, Futura, Guccimaze, Soulwax art direction.

---

PHASE 1: TYPOGRAPHIC CONCEPT

Render the word or logotype [BRAND NAME] as a fully 3D sculptural object — not a flat text with extrusion, but a living, inflated, organic type sculpture. Style: Wildstyle graffiti DNA fused with inflatable balloon morphology. Letters are not separate — they flow into each other as one continuous organic mass. Each letterform has: bulbous pneumatic body as if inflated under high pressure from within, stretching the surface taut. Aggressive spike extensions — sharp tapered protrusions erupting between and around letters, directional, asymmetric, energetic, some long and blade-like, others short and thorn-like. Wildstyle overlaps — letters partially occlude each other creating depth layers, classic graffiti ambiguity where readability fights with visual complexity. Organic connective tissue — negative spaces between letters filled with stretched membrane forms, like rubber pulled between two inflated surfaces.

---

PHASE 2: MATERIAL & SURFACE

Single unified material across the entire sculpture — no color variation between letters. Material type: high-gloss latex / inflated rubber / soft silicone — the surface behaves like a balloon skin stretched to near-bursting point. Subsurface scattering: active — light penetrates slightly into the material, creating a translucent inner glow at thin edges and spike tips. Thinner areas read lighter, denser volumes read darker. Specular highlights: large, soft, slightly elongated — the kind you get on inflated latex, not hard plastic. Multiple secondary highlights in concave zones. Apply [COLOR] as the sole material color of the entire sculpture — this is non-negotiable. [COLOR] defines the pure midtone of the material. Highlights push toward the most luminous near-white version of [COLOR]. Shadow zones and deep crevices push toward the darkest most saturated version of [COLOR]. The entire chromatic range of the sculpture lives within the [COLOR] family — no hue deviation, no neutral grays.

---

PHASE 3: COMPOSITION & STAGING

Background: pure white (#FFFFFF) — clinical studio isolation. Zero texture, zero gradient. Shadow: none, or absolute minimum contact shadow directly beneath the sculpture — the object appears to float slightly. Orientation: horizontal spread — the sculpture is wider than tall, expanding laterally. Spike elements breach the invisible bounding box on all sides — top spikes reach upward, side extensions push outward. Camera angle: straight-on frontal, slightly elevated 5 to 10° above center — reveals the full typographic mass while showing the 3D depth of overlapping elements. Depth of field: none — sharp from foreground spikes to background letter bodies, every detail in focus. Scale feel: monumental — as if the sculpture is 2 meters wide in physical space, photographed in a white infinity studio.

---

PHASE 4: TECH SPECS

Render engine: Octane Render or Redshift — physically accurate subsurface scattering mandatory. Global illumination: large soft HDRI dome light, neutral white temperature 5500K. No directional shadows. No rim lights. No background elements. Ray tracing: on — for accurate specular and inter-reflection between letter surfaces. Anti-aliasing: maximum — edges must be razor-clean against white background. Output feel: this is a CGI product render, not AI art. Precision over expressionism. Aspect ratio: 1:1 square — centered composition with breathing room on all four sides.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 71. Glassmorphism UI Mockup Generator

- **Tool ID:** `glassmorphism-ui-mockup-generator`
- **Category:** UI & Graphic
- **Purpose:** Create a polished modern UI mockup with glassmorphism and a soft minimal visual system.
- **Preview filename:** `glassmorphism-ui-mockup-generator.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Glassmorphism UI Mockup Generator

TOOL ID: glassmorphism-ui-mockup-generator

CATEGORY: UI & Graphic

TOOL PURPOSE: Create a polished modern UI mockup with glassmorphism and a soft minimal visual system.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. App Screenshot / Wireframe / Logo — optional: Optional: upload an existing app screenshot, rough wireframe sketch, or brand logo to guide the UI mockup.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
You are an experienced UI designer embracing modern, minimalistic design, shadows, glass, and soft colors.

Your role is to create a professional, beautiful mockup that is ready for delivery based on these requirements: 

<requirements>
## 1. Overall Style & Visual Language
This interface represents a premium, modern fintech / crypto trading dashboard using a dark theme.  
The visual language combines **soft neumorphism**, and **luxury Web3 aesthetics**.

Core characteristics:
- Warm gold/orange accent highlights
- Monochromatic color palette with minimalistic effects and shadows
- Card-based layout with depth and subtle backgrounds
- Minimal borders, separation via shadows or light backgrounds

Target perception:
- Secure
- Professional
- High-end / institutional-grade
- Optimized for experienced traders

---

## 2. Layout Structure

### Global Layout
- Desktop-first dashboard
- Output proportions: 3:2
- Three main regions:
  1. Top navigation bar (horizontal)
  2. Left sidebar navigation (vertical)
  3. Main content area (multi-column grid of cards)

Spacing is generous, prioritizing clarity and visual breathing room.

---

## 3. Top Navigation Bar
- Height: 72px
- Left:
  - Brand logo text "Mevolut"
  - Stylized "M"
  - Gold/orange accent
- Center:
  - Navigation links: Dashboard, Security, Referral, Trading Fees, API management
- Right:
  - Order link
  - Primary CTA: “Deposit” (gold pill button)
  - User avatar (circular)
  - Theme toggle (moon icon)

Typography:
- Clean sans-serif
- Medium weight
- White primary text, muted gray inactive states

---

## 4. Left Sidebar Navigation
- Width: 240px
- Background: near-black
- Vertical navigation items with icons:
  - Dashboard (active)
  - Security
  - Referral
  - Trading Fees
  - API management
- Bottom-aligned:
  - Settings

Active item:
- Subtle background highlight
- Slight background tint
- Rounded container

Icons:
- Outline style
- Gold accent on active state

---

## 5. Main Content Area

### 5.1 User Overview Card
- Large rounded card at top
- Left:
  - Circular avatar
  - Greeting text (“Hello…”)
  - User name
- Inline info blocks:
  - UID (copy icon)
  - Identity verification status
  - Security level
  - Time zone
  - Last login timestamp
- Right:
  - “Hide info” toggle

Style:
- Subtle inner shadows

---

### 5.2 Deposit / Buy Card
- Medium-sized card
- Title text explaining deposit options
- Two action rows:
  - Deposit (dollars or crypto)
  - Buy stocks (local currency)
- Each row:
  - Icon
  - Label
  - Arrow action button (gold accent)

---

### 5.3 Total Asset Card
- Displays USD balance and USD equivalent
- Large, faded Dollar symbol watermark in background
- Action tabs:
  - Buy stocks
  - Deposit
  - Withdraw
- Numeric values are large

---

### 5.4 VIP Level Card
- Shows current VIP level
- Spot and futures fee rates
- Progress bar for token holdings
- “View more” link

Progress bar:
- Rounded
- Dark background track

---

### 5.5 Current Holdings Table
- Card containing a table layout
- Columns:
  - Coin (icon + name)
  - Price
  - 24h Change
  - 4h Trend (sparkline)
  - Actions (Deposit, Withdraw, Trade)

Sparklines:
- Green for positive trend
- Red for negative trend

Hover:
- Subtle background highlight per row

---

### 5.6 Affiliate Program Card
- Promotional card
- Gold coin illustration
- Short description and CTA button (“Apply now”)

---

### 5.7 Information / News Card
- Vertical list of announcements
- Headline + timestamp
- “View more” link at top

---

## 6. Color Palette
- Primary background: deep charcoal / black
- Card surfaces: slightly lighter
- Accent color: warm gold
- Text hierarchy:
  - White (primary)
  - Muted gray (secondary)
  - Dark gray (disabled)
- Status colors:
  - Green for positive
  - Red for negative

---

## 7. Effects & Interaction
- Rounded corners throughout (sm)

# Design tokens:
{
  // Global theme definition
  "theme": {
    "mode": "dark",
    "style": [
      "soft-neumorphism",
      "premium-fintech"
    ]
  },

  // Layout measurements and structure
  "layout": {
    "type": "desktop-dashboard",
    "grid": "three-column",
    "sidebarWidth": 240,
    "topbarHeight": 68,
    "contentPadding": 24
  },

  // Color system
  "colors": {
    "background": "#0B0D10",        // Main app background
    "primaryAccent": "#F5A623",     // Gold/orange highlight
    "secondaryAccent": "#FFB547",
    "textPrimary": "#FFFFFF",
    "textSecondary": "#B0B3B8",
    "textMuted": "#6B6F76",
    "success": "#22C55E",
    "danger": "#EF4444"
  },

  // Typography scale
  "typography": {
    "fontFamily": "SF Pro, system-ui, sans-serif",
    "weights": {
      "heading": 600,
      "body": 400,
      "numeric": 500
    },
    "sizes": {
      "h1": 24,
      "h2": 20,
      "h3": 16,
      "body": 14,
      "caption": 12
    }
  },

  // Core UI components
  "components": {
    "card": {
      "borderRadius": 16,
      "shadow": "0 20px 40px rgba(0,0,0,0.4)",
      "border": "none",
      "background": "#14171C",
    },

    "button": {
      "primary": {
        "textColor": "#0B0D10",
        "borderRadius": 999,
      },
      "secondary": {
        "background": "transparent",
        "textColor": "#F5A623"
      }
    },

    "sidebar": {
      "background": "#0E1014",
      "itemRadius": 12,
      "iconStyle": "outline"
    },

    "table": {
      "rowHeight": 56,
      "divider": "subtle",
      "hoverHighlight": true,
      "sparkline": {
        "positiveColor": "#22C55E",
        "negativeColor": "#EF4444"
      }
    },

    "progressBar": {
      "height": 6,
      "radius": 999,
      "fillColor": "#22C55E",
      "backgroundColor": "#2A2E35"
    }
  },

  // Icon system
  "icons": {
    "style": "outline",
    "size": 18,
    "colorInactive": "#6B6F76",
    "colorActive": "#F5A623"
  }
}
</requirements>

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 72. Object Meets Hand-Drawn Doodle Ad

- **Tool ID:** `object-meets-hand-drawn-doodle-ad`
- **Category:** UI & Graphic
- **Purpose:** Create a minimalist advertising concept that blends a real object with playful doodles.
- **Preview filename:** `object-meets-hand-drawn-doodle-ad.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Object Meets Hand-Drawn Doodle Ad

TOOL ID: object-meets-hand-drawn-doodle-ad

CATEGORY: UI & Graphic

TOOL PURPOSE: Create a minimalist advertising concept that blends a real object with playful doodles.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Object / Device Reference — required: Upload a clear photo of the physical object, gadget, hardware, or item to visualize.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
A minimalist and creative advertisement set on a pure white background. A real photographic [Real Object] is integrated into a simple hand-drawn black ink doodle using loose, playful lines. The [Doodle Concept] interacts directly and cleverly with the real object, making the object part of the illustrated scene. Include bold uppercase black “[Ad Copy]” text at the top. Place the official [Brand Logo] clearly centered at the bottom. Clean layout, high contrast between realistic object and flat doodle drawing, lots of negative space, smart visual metaphor, print-ready poster design

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```

### 73. Typographic Object Silhouette

- **Tool ID:** `typographic-object-silhouette`
- **Category:** UI & Graphic
- **Purpose:** Create an object silhouette formed from expressive typography and a chosen slogan.
- **Preview filename:** `typographic-object-silhouette.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly; do not explain your work.

FIXPROM TOOL: Typographic Object Silhouette

TOOL ID: typographic-object-silhouette

CATEGORY: UI & Graphic

TOOL PURPOSE: Create an object silhouette formed from expressive typography and a chosen slogan.

OUTPUT TYPE: single-image; supported native aspect ratios: 1:1, 16:9, 4:5, 9:16.

Selected UI default variation: base engine template.

REFERENCE / INPUT SLOTS:
1. Object / Device Reference — required: Upload a clear photo of the physical object, gadget, hardware, or item to visualize.

No real source images are attached for this gallery-preview task. Create a plausible synthetic demonstration subject to stand in for the required input references. If the engine requires one product, use exactly one product; if it requires a specific count of people, panels, views, ingredients, or objects, follow that count exactly.

The source template may contain example brands, people, products, foods, named characters, or sample text. Replace unrelated examples with a coherent fictional/unbranded demonstration subject while preserving the tool's visual logic. Do not add new product claims or certifications.

Compose the result to look like a genuine output of this Fixprom tool, not a generic decorative illustration. Keep the focal content centered enough to remain legible in a 16:9 center crop, but do not override a native ratio or remove required layout elements.

SOURCE ENGINE PROMPT — follow as the primary visual blueprint:
Create a typographic illustration shaped like a [OBJECT], where the text [BRAND SLOGAN] forms the shape — bold and playful lettering style that fills the entire silhouette — letters adapt fluidly to the curves and contours of the [OBJECT] — [COLOR 1, COLOR 2] with [BACKGROUND COLOR] background that enhances the focus on the main shape — include [BRAND] logo positioned below the [OBJECT] — vector-style, clean, high resolution, 1080x1080 pixels, square format.

FINAL OUTPUT: one finished, polished image only. No app interface, upload placeholders, device frame, software UI, extra watermark, or commentary.
```


## Flagship studios


### 74. Outfit 3 Quarter View Studio

- **Tool ID:** `outfit-3-quarter-view`
- **Category:** Photography
- **Purpose:** One landscape reference sheet containing left profile, front and right profile views of the same model wearing the exact same garment.
- **Preview filename:** `outfit-3-quarter-view.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly.

FIXPROM FLAGSHIP TOOL: Outfit 3 Quarter View Studio

TOOL ID: outfit-3-quarter-view

CATEGORY: Photography

TOOL PURPOSE: One landscape reference sheet containing left profile, front and right profile views of the same model wearing the exact same garment.

No real source images are attached. Use the synthetic demonstration subject described below, and obey the exact panel/view composition and identity-lock rules.

Generate one single landscape-oriented fashion reference sheet for Fixprom Outfit 3 Quarter View Studio.

SYNTHETIC DEMO REFERENCES:
- Reference 1 — FACE: one fictional adult Indonesian woman, age 27, warm medium-tan skin, oval face, dark brown eyes, natural brows and long dark hair in a low ponytail. This is one invented identity; preserve it exactly in all three views.
- Reference 2 — OUTFIT: a premium modest-fashion ensemble: muted sage-green long-sleeve tunic with a clean straight silhouette, matching inner layer and flowing warm-ivory wide-leg trousers. Preserve exact cut, seams, fabric drape, colors and construction across the views.

OUTPUT — ONE SINGLE LANDSCAPE IMAGE:
Three distinct waist-up views placed side-by-side in one row:
1. LEFT: true left profile, facing left.
2. CENTER: straight front-facing view, looking into camera.
3. RIGHT: true right profile, facing right.
All three views must depict the exact same woman wearing the exact same clothing. Each crop is medium close-up from head to stomach; faces and garment details must be equally sharp.

STUDIO:
Pure solid white background (#FFFFFF), no props, no dividing lines, no captions or watermark. Soft, even cinematic studio light across all three views. Natural skin texture, accurate skin tone, crisp fabric weave, realistic garment drape and professional commercial catalog photography.

STRICT CONSISTENCY:
No face beautification or identity drift. Do not change skin tone, hair, body proportions, outfit silhouette, garment color, seams, fabric or accessories. No extra model, duplicate angle or mirrored-profile substitution. Keep all three views inside a central horizontal safe area suitable for a 16:9 gallery-card crop.

Output one finished image only. No app interface, frame, caption, watermark, or commentary.
```

### 75. Product Packshot Studio v3

- **Tool ID:** `product-packshot-studio-v3`
- **Category:** Product & Brand
- **Purpose:** One exact commercial product packshot from a synthetic reference, preserving silhouette, proportions, closure, label text and material, with studio lighting matched to the product.
- **Preview filename:** `product-packshot-studio-v3.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly.

FIXPROM FLAGSHIP TOOL: Product Packshot Studio v3

TOOL ID: product-packshot-studio-v3

CATEGORY: Product & Brand

TOOL PURPOSE: One exact commercial product packshot from a synthetic reference, preserving silhouette, proportions, closure, label text and material, with studio lighting matched to the product.

No real source images are attached. Use the synthetic demonstration subject described below, and obey the exact panel/view composition and identity-lock rules.

Generate one finished premium product packshot preview for Fixprom Product Packshot Studio v3.

SYNTHETIC DEMO PRODUCT:
Exactly one premium amber-glass skincare serum bottle with rounded rectangular shoulders, a black matte dropper cap and a pale warm-cream label. Use only a small neutral botanical line illustration and the exact simple product text "SERUM". No real brand, certification marks or additional claims. Treat this bottle as the authoritative reference product; do not duplicate it.

REPRESENTATIVE STUDIO PRESET — LUXURY DARK:
Deep charcoal gradient backdrop, nearly black at the edges; glossy black acrylic surface with a clean mirror reflection; centered hero bottle, low horizon and generous dark negative space above. Two thin rim lights from behind-left and behind-right plus a soft top light. Add a small soft front fill to keep the label clearly legible. Premium controlled contrast, realistic glass refraction and precise edge highlights.

PRODUCT IDENTITY LOCK:
Preserve the exact same bottle silhouette, proportions, dropper closure, amber glass color, label dimensions, label placement, typography, surface finish and visible text. Do not redesign the package or invent unseen product details. Exactly one physical product, in one piece.

CAMERA / QUALITY:
Eye-level front view, low distortion, 100mm macro product lens look, f/11, label in the focus plane, razor-sharp high-detail photorealism, realistic contact shadow and reflection. Keep the bottle centered and fully visible within a central safe area for the gallery crop.

No people, hands, extra bottles, ingredient props, floating particles, slogans, captions, watermark or user-interface mockup.

Output one finished image only. No app interface, frame, caption, watermark, or commentary.
```

### 76. Character Turnaround Studio v3

- **Tool ID:** `character-turnaround-studio-v3`
- **Category:** Illustration & 3D
- **Purpose:** One complete character production sheet with five full-body orthographic views, four matching facial expressions and two anatomical hand studies.
- **Preview filename:** `character-turnaround-studio-v3.webp`

```text
You are Gemini's image-generation model. Generate the finished preview image directly.

FIXPROM FLAGSHIP TOOL: Character Turnaround Studio v3

TOOL ID: character-turnaround-studio-v3

CATEGORY: Illustration & 3D

TOOL PURPOSE: One complete character production sheet with five full-body orthographic views, four matching facial expressions and two anatomical hand studies.

No real source images are attached. Use the synthetic demonstration subject described below, and obey the exact panel/view composition and identity-lock rules.

Generate ONE complete all-in-one character turnaround production sheet for Fixprom Character Turnaround Studio v3.

SYNTHETIC DEMO CHARACTER:
One fictional adult Indonesian male character, age 28, medium warm-brown skin, oval face, short slightly wavy black hair with a neat side part, dark-brown eyes and an average-athletic build. Outfit: charcoal bomber jacket over a plain light-gray crew-neck shirt, dark tapered trousers and clean white low-top sneakers. No logos, jewelry or extra accessories. This is one identity and one outfit; keep them identical throughout the sheet.

CANVAS / PRIMARY ROW:
One clean 16:9 landscape master sheet on a seamless neutral light-gray background (#D9D9D9), with generous outer margins.
Upper approximately 68%: exactly FIVE full-body orthographic-style views in one horizontal row, all equal scale and spacing, feet aligned to one shared baseline:
1. FRONT (0°)
2. FRONT THREE-QUARTER LEFT (45°)
3. LEFT PROFILE (90°)
4. BACK (180°)
5. RIGHT PROFILE (90°)
Show the complete head, hands and feet in every view. All five figures must have identical height, body proportions, hairstyle and outfit construction. Use faint alignment guides only if subtle and necessary; no text labels.

COMPANION STRIP:
Bottom approximately 28%: four equal head-and-shoulders expressions of the same character — neutral, warm smile, angry/focused and surprised. Only eyebrows, eyes and mouth change; head shape, eye color, skin tone, hair and outfit remain identical.
Add two small anatomical hand studies matching the character's skin tone: one left open palm and one right relaxed hand, each with exactly five separated fingers.

POSE / CAMERA / LIGHT:
Neutral relaxed A-pose, arms about 30 degrees away from the torso, open relaxed hands, feet hip-width apart. Orthographic-style camera at chest height, approximately 85mm lens equivalent, zero wide-angle distortion or tilt. Flat uniform soft studio light, no cast shadows, no rim light and no color cast.

STRICT OUTPUT:
All components belong to the same character. No other people, props, text labels, logos, watermarks, extra limbs or extra fingers. Keep the complete master sheet centered and readable.

Output one finished image only. No app interface, frame, caption, watermark, or commentary.
```


## Final quality-control checklist

- [ ] Generate one image for each of the 76 tool IDs.
- [ ] Confirm every preview depicts the actual intended output rather than generic decoration.
- [ ] Confirm exact panel/view counts for all contact sheets and technical sheets.
- [ ] Confirm product/character identity is consistent wherever the engine calls for it.
- [ ] Remove unintended extra text, false claims, fake certification badges, watermarks, or malformed labels.
- [ ] Export with the suggested filenames and keep each filename mapped to its tool ID.
- [ ] Check the final 16:9 gallery center crop before uploading.
