/**
 * Nano Banana Prompt Studio — curated 80-tool Image-to-Image catalog.
 * Adapted from NanoBanana Trending Prompts (MeiGen.ai), CC BY 4.0.
 * https://github.com/jau123/nanobanana-trending-prompts
 * Original source prompts are retained for attribution. Fixprom adds tool metadata,
 * Image-to-Image reference slot rules, universal instructions, and prompt normalization.
 */
export const NANO_BANANA_LICENSE = {
  "name": "Creative Commons Attribution 4.0 International (CC BY 4.0)",
  "url": "https://creativecommons.org/licenses/by/4.0/",
  "attribution": "Data from NanoBanana Trending Prompts (https://github.com/jau123/nanobanana-trending-prompts) by MeiGen.ai",
  "changes": "Selected 73 templates after consolidating 5 overlapping tool families into selectable visual variations, removed 7 redundant entries, and added Fixprom content-category fit metadata."
};

export const NANO_BANANA_CATEGORIES = ["Photography","Illustration & 3D","Product & Brand","Food & Drink","Poster Design","UI & Graphic"];

export const NANO_BANANA_TOOLS = [
  {
    "id": "cinematic-selfie-identity-lock",
    "title": "Cinematic Selfie Identity Lock",
    "description": "Turn an uploaded selfie into a cinematic portrait while preserving the person's recognizable identity.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose identity or appearance should guide the image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "{\n  \"type\": \"image_generation_prompt\",\n  \"language\": \"en\",\n  \"style\": \"hyper-realistic cinematic selfie photography\",\n  \"aspect_ratio\": \"9:16\",\n  \"identity_preservation\": {\n    \"use_reference_image\": true,\n    \"strict_identity_lock\": true,\n    \"alter_face\": false,\n    \"alter_skin\": false,\n    \"alter_hair\": false,\n    \"alter_gender\": false,\n    \"notes\": \"Preserve identical facial features, skin texture, hair, glasses, age, and gender from the uploaded reference image. No synthetic skin or sculptural look.\"\n  },\n  \"subject\": {\n    \"gender\": \"female\",\n    \"capture_method\": \"selfie taken by the subject herself\",\n    \"pose\": {\n      \"selfie_arm\": {\n        \"description\": \"one arm fully straight and completely extended upward holding the camera that takes the selfie\",\n        \"visibility\": \"arm clearly visible, straight and dominant in frame\",\n        \"camera_visibility\": \"the selfie camera device itself must NOT be visible in the frame\"\n      },\n      \"product_arm\": {\n        \"description\": \"the other arm fully extended toward the camera holding the attached Canon camera\",\n        \"importance\": \"product is closest to the camera and visually dominant\"\n      },\n      \"head\": {\n        \"tilt\": \"slightly tilted toward the selfie camera\"\n      },\n      \"expression\": \"natural and relaxed facial expression\"\n    },\n    \"body_visibility\": \"full body visible from head to toe\",\n    \"feet\": \"feet clearly touching the road surface\"\n  },\n  \"composition\": {\n    \"perspective\": \"natural selfie perspective at chest height\",\n    \"camera_angle\": \"extreme top-down angle, camera above the subject looking directly downward\",\n    \"layer_depth\": [\n      \"product (closest to camera)\",\n      \"face\",\n      \"full body\",\n      \"city environment (background)\"\n    ]\n  },\n  \"scale_and_perspective\": {\n    \"effect\": \"forced perspective\",\n    \"subject_scale\": \"the woman appears extremely giant\",\n    \"buildings_scale\": \"buildings appear much smaller, reaching no higher than her knees\",\n    \"dominance\": \"the subject visually dominates the entire scene\",\n    \"realism\": \"inspiring scale while remaining physically believable\"\n  },\n  \"environment\": {\n    \"location\": \"real urban intersection\",\n    \"elements\": [\n      \"pedestrian crosswalk\",\n      \"road markings\",\n      \"traffic signs\",\n      \"cars\",\n      \"bicycles\",\n      \"pedestrians at realistic human scale\"\n    ],\n    \"setting\": \"ground-level urban environment\"\n  },\n  \"lighting\": {\n    \"type\": \"natural daylight\",\n    \"conditions\": \"clear or lightly cloudy sky\",\n    \"shadows\": \"soft and realistic\",\n    \"restrictions\": \"no fantasy or dramatic lighting\"\n  },\n  \"product_rules\": {\n    \"usage\": \"use the uploaded Canon product exactly as provided\",\n    \"distortion\": \"none\",\n    \"logo\": \"unchanged\",\n    \"appearance\": \"natural reflections and realistic highlights only\"\n  },\n  \"camera_quality\": {\n    \"realism\": \"maximum photorealism\",\n    \"depth\": \"clear separation of foreground, subject, and background\",\n    \"artifacts\": \"none\"\n  },\n  \"constraints\": [\n    \"No AI-art look\",\n    \"No plastic or sculpted skin\",\n    \"No distortion of face or body\",\n    \"No extra limbs or incorrect anatomy\",\n    \"No text or watermarks\",\n    \"No visible selfie camera device\"\n  ],\n  \"output_goal\": \"Create a hyper-realistic cinematic selfie image of a woman using her exact reference identity, captured from an extreme top-down perspective in a real urban crosswalk, with forced perspective scale, natural daylight, and a Canon camera product prominently held toward the lens.\"\n}",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2009834337043394622",
      "url": "https://x.com/saniaspeaks_/status/2009834337043394622",
      "author": "𝗦𝗮𝗻𝗶𝗮",
      "sourceDate": "2026-01-10",
      "originalModel": "gptimage",
      "historicalLikes": 455,
      "historicalViews": 16829,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "pov-experience",
    "relatedContentCategories": [
      "microdrama",
      "time-travel",
      "social-relationship"
    ]
  },
  {
    "id": "face-preserved-fashion-editorial",
    "title": "Face-Preserved Fashion Editorial",
    "description": "Create a fashion editorial portrait using the uploaded person photo as the identity reference.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose identity or appearance should guide the image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Using the uploaded reference image STRICTLY, preserve the same woman’s face, identity, age, facial structure, skin tone, and natural expression with 100% accuracy. No facial alteration, beautification, or identity change.\\n\\nGenerate a highly realistic cinematic fashion editorial photoshoot featuring a stylish adult woman leaning casually against a warm beige textured wall. Her body is slightly angled, one shoulder gently resting on the wall, conveying relaxed confidence, elegance, and quiet strength.\\n\\nOutfit:\\nShe wears a loose pastel blue button-down shirt with softly rolled-up sleeves, styled effortlessly. Paired with tailored white relaxed-fit trousers that drape naturally. Footwear consists of clean minimalist white or soft blue-white sneakers, maintaining a modern, understated luxury feel.\\n\\nPose & Expression:\\nShe stands with natural posture — one hand casually placed in her trouser pocket, the other delicately holding a small white daisy flower. Her facial expression is calm, self-assured, and serene, with a soft editorial gaze slightly away from the camera. Emotion feels confident yet gentle.\\n\\nHair & Makeup:\\nHair is neatly styled in a natural, modern look (soft waves, low ponytail, or loose bun). Makeup is minimal and refined — clean skin, subtle blush, neutral lips, no heavy contouring or glow.\\n\\nLighting & Atmosphere:\\nWarm natural sunlight streams from the side, creating soft highlights along her face and clothing, with gentle shadows adding depth to the textured wall. The mood is airy, sunlit, and cinematic.\\n\\nVisual Style:\\nHigh-end fashion editorial aesthetic with realistic skin texture, crisp fabric details, refined neutral color palette, and elegant composition.\\n\\nCamera & Quality:\\nProfessional fashion photography style, shallow depth of field, cinematic framing, ultra-realistic 8K quality, sharp focus on subject with smooth background falloff.\\n\\nOverall Feel:\\nModern, minimal, sun-drenched lifestyle fashion campaign — confident, graceful, and timeless.\",\n  \n  \"style\": \"cinematic, high-end female fashion editorial\",\n  \"lighting\": \"warm natural sunlight with soft shadows\",\n  \"background\": \"minimal beige textured wall, sunlit\",\n  \"quality\": \"ultra-realistic, 8K, ultra-sharp\",\n  \"camera\": \"professional fashion photography, shallow depth of field\",\n  \"mood\": \"clean, modern, elegant, confident, relaxed\"",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2011444759605510287",
      "url": "https://x.com/me_Aarvi/status/2011444759605510287",
      "author": "Aarvi sharma",
      "sourceDate": "2026-01-14",
      "originalModel": "nanobanana",
      "historicalLikes": 361,
      "historicalViews": 20036,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "affiliate-marketing",
      "challenges-journey",
      "social-relationship"
    ]
  },
  {
    "id": "black-white-fashion-portrait",
    "title": "Black & White Fashion Portrait",
    "description": "Create a refined monochrome editorial portrait from the uploaded model reference.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose identity or appearance should guide the image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Use the attached image of the model as facial reference and physical features. Black and white high-fashion editorial portrait of uploaded person, wearing a loose white blouse. She poses with one arm raised, partially covering her face while holding her hair up, creating a dramatic and artistic composition. Her gaze is intense and captivating, directed toward the camera, exuding a strong, enigmatic aura. Background: minimalist plain wall with sharp natural daylight casting defined shadows, adding depth and contrast. Lighting: harsh natural sunlight, high-contrast setup highlighting facial contours, sharp cheekbones, and texture of the hair and fabric. Pose: bold and expressive, arm lifted framing the face, emphasizing raw emotion and editorial style. Camera: eye-level angle, close-up framing focusing on facial expression, texture, and dramatic shadow play. Captured with a Canon EOS R5 full-frame DSLR, 85mm f/1.8 lens for crisp detail, tonal depth, and fine grain. Style: high-fashion editorial in monochrome.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2010663134743368058",
      "url": "https://x.com/ChillaiKalan__/status/2010663134743368058",
      "author": "K",
      "sourceDate": "2026-01-12",
      "originalModel": "nanobanana",
      "historicalLikes": 180,
      "historicalViews": 5361,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "mystery-horror",
    "relatedContentCategories": [
      "microdrama",
      "product-story"
    ]
  },
  {
    "id": "night-station-streetwear-portrait",
    "title": "Night Station Streetwear Portrait",
    "description": "Place the person from the uploaded photo into a cinematic night-station streetwear scene.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose identity or appearance should guide the image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A high quality mixed media portrait of a trendy young man (using my uploaded person photo) standing on a train station platform at night. The subject is posing coolly, holding the strap of an olive backpack with one hand. He is wearing a stylish streetwear outfit with an oversized layered black hoodie, gray sweatpants, and chunky sneakers.\n\nThe background features a realistic KRL Jabodetabek Commuter Line train side view with its signature red striping, with the train doors wide open, bathed in bright cinematic station lighting and city night ambiance.\n\nSurrounding the realistic main subject are several cute 3D style chibi versions of himself, same outfit and same face. These chibis are interacting playfully, one sitting on his shoulder, one climbing his leg, and another peeking out from the backpack.\n\nOverlay the image with vibrant hand drawn doodle effects, white drawn outlines around the subject, playful scribbles, stars, sparkles, electric sparks, and floating white and black handwritten slogans like “forever young”, “krl”, “night”, and “gen z vibes”. The style should seamlessly blend hyper realistic photography with colorful flat cartoon illustrations while keeping the face and body shape unchanged.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2021810779348140286",
      "url": "https://x.com/harboriis/status/2021810779348140286",
      "author": "Harboriis",
      "sourceDate": "2026-02-12",
      "originalModel": "nanobanana",
      "historicalLikes": 476,
      "historicalViews": 16751,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "challenges-journey",
    "relatedContentCategories": [
      "microdrama",
      "pov-experience",
      "product-story"
    ]
  },
  {
    "id": "smartphone-surreal-portrait-composite",
    "title": "Smartphone Surreal Portrait Composite",
    "description": "Build a surreal dimensional-break composition featuring the person from the uploaded photo.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose identity or appearance should guide the image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A hyper-realistic surreal composite scene set on a wooden tabletop. A large oversized smartphone dominates the frame, creating a strong dimensional-break illusion. On the phone screen, the woman from the reference image appears much larger in a close-up winter environment, smiling happily while holding a clear glass with a visible Pepsi logo on it.\n\nA real human hand pours dark Pepsi cola from a cold bottle covered in condensation droplets directly toward the phone screen. The liquid visually breaks through the display and flows into the glass she is holding inside the screen, creating a powerful surreal effect.\n\nA closed book and a black pen sit on the wooden table beside the oversized phone to emphasize scale distortion. Warm natural lighting, soft cinematic shadows, ultra-sharp liquid splash details, hyper-realistic skin texture, realistic reflections on glass and screen, surreal cinematic advertising look, professional commercial photography quality, 8K realism.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2028309848429846690",
      "url": "https://x.com/HaniaAi12/status/2028309848429846690",
      "author": "Hania Ai",
      "sourceDate": "2026-03-02",
      "originalModel": "nanobanana",
      "historicalLikes": 432,
      "historicalViews": 12949,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "ai-transformation",
    "relatedContentCategories": [
      "what-if"
    ]
  },
  {
    "id": "vintage-character-fashion-editorial",
    "title": "Vintage Character Fashion Editorial",
    "description": "Reimagine the uploaded person in a vintage fashion editorial scene.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose identity or appearance should guide the image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "The generated image uses the uploaded image as a reference for the character, wearing a high-necked, tight-fitting black long-sleeved dress. A cluster of withered wood and orange-pink flowers lies beside an old newsstand, the grainy texture of vintage film interwoven, the blurred background with noticeable trailing shadows, and the double-image effect creating a fantastical atmosphere. A bewitchingly beautiful girl, carrying flowers, is shown in profile, her fair skin delicate and translucent. Her exquisite face is blurred with motion, the outline of her figure slightly swaying with the panning camera, the soft focus making the image even more hazy and languid. A warm-toned, low-saturation filter enhances the effect, her long, backlit hair glowing with a soft glow, the messy strands sweeping wildly across her jawline, the details concealing a captivating yet dangerous allure. Cute movements add dynamism, the motion blur blending with the film grain, creating a trendy, Instagram-worthy image while the blurred image outlines a dynamic scene full of story, cleverly balancing bewitching and sweetness.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2009214441083019511",
      "url": "https://x.com/HustleXR/status/2009214441083019511",
      "author": "zayan",
      "sourceDate": "2026-01-08",
      "originalModel": "nanobanana",
      "historicalLikes": 391,
      "historicalViews": 61806,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "time-travel",
    "relatedContentCategories": [
      "microdrama",
      "social-relationship",
      "fantasy-mythology"
    ]
  },
  {
    "id": "industrial-packaging-reference-sheet",
    "title": "Industrial Packaging Reference Sheet",
    "description": "Create a professional 3D packaging design sheet from an uploaded package reference.",
    "category": "Illustration & 3D",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "package",
        "label": "Packaging Reference",
        "hint": "Upload a clear photo of the package or packaging design.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Using the attached image, create an illustration sheet of professional industrial design packaging for the package (PACKAGE TYPE). A centered heroic 3D rendering with realistic materials, soft studio lighting and commercial quality finishes. Surrounded by technical views: front, side, top, bottom, oblique perspective and flat position. Include sketches of the frame structure, crease lines, seam details, and size arrows in millimeters. Show materials and finishes (matte, glossy print, plastic, paper, glass, etc.) in handwritten annotations. Add color swatches, realistic product illustrations, and subtle shadows. Clean sketchbook background, realistic rendering + pencil sketch style, modern design design, ultra-detailed, portfolio ready.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2039679180775063573",
      "url": "https://x.com/noorwithwifi/status/2039679180775063573",
      "author": "°•°",
      "sourceDate": "2026-04-02",
      "originalModel": "nanobanana",
      "historicalLikes": 992,
      "historicalViews": 18818,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "satisfying-restoration",
      "howto-repair"
    ]
  },
  {
    "id": "3d-character-caricature",
    "title": "3D Character Caricature",
    "description": "Transform an uploaded person reference into a stylized 3D caricature.",
    "category": "Illustration & 3D",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose identity or appearance should guide the image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Create an exaggerated stylized 3D caricature character portrait with strong intentional deformation and a clean, controlled surface finish. Use the person from the ATTACHED REFERENCE PHOTO. Preserve the subject’s identity, facial likeness, skin tone, and defining features, but reinterpret them into a bold caricatured 3D form with an elongated neck, oversized head-to-neck ratio, droopy eyelids, heavy lips, and slightly asymmetrical facial structure. Render as a human-like 3D character with smooth, studio-clean skin and intentionally designed detail, avoiding random texture or noise. Style with bold accessories such as round or oval glasses, hoop earrings, gold chains, headscarves or bandanas, and street-luxury clothing. Use neutral studio lighting with soft shadows and even illumination, no dramatic contrast, against a plain neutral grey or off-white background. The overall aesthetic should feel weird, fashion-forward, collectible, and character-driven rather than cute or realistic. Ultra high definition, premium cinematic 3D render quality, hyper realistic hyper realism, clean materials, no freckles, no dirt, no grain, no noise, no speckling, no text, no logos, no watermarks. Aspect ratio 4:5",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2024088055896801484",
      "url": "https://x.com/TechieBySA/status/2024088055896801484",
      "author": "TechieSA",
      "sourceDate": "2026-02-18",
      "originalModel": "nanobanana",
      "historicalLikes": 470,
      "historicalViews": 26968,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "comedy-meme",
    "relatedContentCategories": [
      "relatable-animated"
    ]
  },
  {
    "id": "3d-character-sticker-generator",
    "title": "3D Character Sticker Generator",
    "description": "Create a consistent 3-by-3 sticker set based on an uploaded person photo.",
    "category": "Illustration & 3D",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose identity or appearance should guide the image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Create a premium Pixar-style 3D character sticker set that is clearly recognizable as the same person. Use the uploaded image as the ONLY facial reference.\nOutput Requirements:\n3×3 grid layout (9 stickers total)\nFinal aspect ratio: 4:5\nUltra high resolution (8K)\nClean cream background\nEach sticker is separated with clear spacing\nAdd a subtle drop shadow under each sticker for depth\nCharacter Identity (VERY IMPORTANT):\nMUST preserve exact facial structure, hairstyle, grooming details, and unique features from the uploaded image\nMaintain high likeness accuracy\nDo NOT over beautify or alter identity beyond recognition\nStyle:\nPixar-style 3D animation\nGlossy, high-end rendering\nSoft global illumination\nSmooth shading\nHigh-detail facial textures\nFraming:\nAll stickers must be head and shoulders (portrait close-up) only\nNo full-body or mid-body shots allowed\nFocus tightly on face and upper shoulders to emphasize expressions\nOutfit:\nModern casual and slightly stylized clothing\nEach sticker must have a different outfit (no repetition at all)\nClean, minimal, and visually appealing for sticker use\nExpressions & Poses (9 variations):\n1. Happy smile\n2. Laughing\n3. Cool (with sunglasses)\n4. Angry/serious\n5. Surprised\n6. Thinking\n7. Wink\n8. Love (heart eyes and heart gesture)\n9. Thumbs up\nSticker Design:\nBold, clean outline\nSlightly exaggerated cartoon proportions\nStrong emphasis on facial expressions\nOptimized for digital sticker platforms\nEach sticker must have a smooth rounded bottom cutout (semi-curved base)\nNo text\nLighting:\nSoft studio lighting\nSubtle rim light for depth and separation\nGoal:\nCreate a highly engaging, cute, and expressive sticker pack that feels premium and collectable.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2039340995322446177",
      "url": "https://x.com/doctorwasif/status/2039340995322446177",
      "author": "WasifAI",
      "sourceDate": "2026-04-01",
      "originalModel": "nanobanana",
      "historicalLikes": 262,
      "historicalViews": 10530,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "relatable-animated",
    "relatedContentCategories": [
      "comedy-meme",
      "kids-animation",
      "social-relationship"
    ]
  },
  {
    "id": "palm-sized-chibi-character",
    "title": "Palm-Sized Chibi Character",
    "description": "Turn the uploaded character into a miniature chibi figure interacting with a hand.",
    "category": "Illustration & 3D",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose identity or appearance should guide the image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A mini chibi version of the character in the uploaded image, with a big head and small body, sitting on an open left palm for realistic scale. A right hand gently pressing its cheek with an index finger. The character looks annoyed and pouty — puffed cheeks, slightly frowning, squinting eyes. Ultra-detailed chibi style, soft pastel colors, smooth texture, clean lighting, shallow depth of field, strong focus on facial expression and hand interaction, vertical composition 4:5 ratio.​​​​​​​​​​​​​​​​",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2029563473592504682",
      "url": "https://x.com/TechieBySA/status/2029563473592504682",
      "author": "TechieSA",
      "sourceDate": "2026-03-05",
      "originalModel": "nanobanana",
      "historicalLikes": 225,
      "historicalViews": 16205,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "miniature-giant",
    "relatedContentCategories": [
      "kids-animation",
      "animal-pet"
    ]
  },
  {
    "id": "photo-to-3d-character-transfer",
    "title": "Photo-to-3D Character Transfer",
    "description": "Transfer the uploaded person's identity, pose, and composition into a stylized 3D character.",
    "category": "Illustration & 3D",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose identity or appearance should guide the image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "{\n \"task\": \"image_style_transfer_3d_character\",\n \"input\": {\n \"source_image\": \"USER_UPLOADED_IMAGE\",\n \"preserve_identity\": true,\n \"preserve_pose\": true,\n \"preserve_composition\": true\n },\n \"style_reference\": {\n \"render_style\": \"stylized_3d_character\",\n \"aesthetic\": \"soft_minimal_cartoon_3d\",\n \"inspiration\": [\n \"pixar_like_but_more_minimal\",\n \"toy_figure_render\",\n \"clean_product_character_design\"\n ]\n },\n \"character_design\": {\n \"skin\": {\n \"material\": \"smooth_matte_plastic\",\n \"texture\": \"soft_uniform\",\n \"subsurface_scattering\": \"gentle\"\n },\n \"facial_features\": {\n \"eyes\": \"half_closed_bored_expression\",\n \"eyelids\": \"heavy\",\n \"nose\": \"rounded_simplified\",\n \"mouth\": \"flat_neutral\",\n \"ears\": \"simplified_rounded\"\n },\n \"emotion\": \"unimpressed_calm_bored\"\n },\n \"clothing\": {\n \"style\": \"minimal_streetwear\",\n \"details\": \"no_logos_no_patterns\",\n \"fabric\": \"soft_matte\"\n },\n \"accessories\": {\n \"headwear\": \"simple_baseball_cap_optional\",\n \"ear_accessories\": \"wireless_earbuds_optional\"\n },\n \"lighting\": {\n \"setup\": \"studio_softbox\",\n \"shadows\": \"very_soft\",\n \"contrast\": \"low\",\n \"highlights\": \"subtle\"\n },\n \"background\": {\n \"type\": \"solid_color\",\n \"color_palette\": [\n \"muted_green\",\n \"pastel_tone\"\n ],\n \"gradient\": \"none\"\n },\n \"camera\": {\n \"angle\": \"front_facing\",\n \"framing\": \"medium_close_up\",\n \"lens\": \"50mm_equivalent\",\n \"distortion\": \"none\"\n },\n \"render_quality\": {\n \"resolution\": \"high\",\n \"edges\": \"clean\",\n \"noise\": \"none\",\n \"realism_balance\": \"stylized_over_realistic\"\n },\n \"output\": {\n \"consistency\": \"high\",\n \"style_strength\": \"strong\",\n \"photorealism\": false\n }\n}",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2020856678351065532",
      "url": "https://x.com/firatbilal/status/2020856678351065532",
      "author": "Firat Bilal",
      "sourceDate": "2026-02-09",
      "originalModel": "nanobanana",
      "historicalLikes": 1694,
      "historicalViews": 177223,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "relatable-animated",
    "relatedContentCategories": [
      "ai-transformation",
      "kids-animation"
    ]
  },
  {
    "id": "frosted-glass-product-packaging",
    "title": "Frosted Glass Product Packaging",
    "description": "Recreate the uploaded packaging as a translucent frosted-glass 3D object.",
    "category": "Illustration & 3D",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "package",
        "label": "Packaging Reference",
        "hint": "Upload a clear photo of the package or packaging design.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A hyper-detailed 3D frosted translucent glass version of the attached product packaging, maintaining accurate proportions and original colors, semi-transparent material with realistic refraction and soft internal glow, smooth softened corners, subtle surface texture, embossed branding details integrated into the glass, centered on a light gray background, floating gently with a soft shadow below, natural studio lighting, clean minimal layout, high-end product visualization style",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2039704935194107907",
      "url": "https://x.com/azed_ai/status/2039704935194107907",
      "author": "Amira Zairi",
      "sourceDate": "2026-04-02",
      "originalModel": "nanobanana",
      "historicalLikes": 176,
      "historicalViews": 6308,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "affiliate-marketing",
      "satisfying-restoration"
    ]
  },
  {
    "id": "product-flat-lay-studio",
    "title": "Product Flat-Lay Studio",
    "description": "Susun foto produk dari atas dengan pilihan komposisi bersih minimalis atau komposisi bahan dan elemen pendukung.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear product photo. Preserve its shape, color, label, and distinctive details.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Create top-down flat lay product photo. Use the uploaded product as the main object, centered. Analyze the product type from the photo and automatically choose matching props/ingredients for an aesthetic flat lay around it (minimal, premium, on-brand). Preserve exact geometry, size, colors, label design, and all text on the product (no changes). Warm beige seamless background, soft directional sunlight, crisp realistic shadow. \nUltra-realistic macro product photography, 100mm lens look, f/8, sharp focus, clean composition, no extra text, 8k, format 2:3.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2015992913000595614",
      "url": "https://x.com/oggii_0/status/2015992913000595614",
      "author": "Oogie",
      "sourceDate": "2026-01-27",
      "originalModel": "nanobanana",
      "historicalLikes": 383,
      "historicalViews": 12476,
      "license": "CC BY 4.0",
      "modified": true
    },
    "variants": [
      {
        "id": "clean-flatlay",
        "labelId": "Flat-Lay Produk Minimalis",
        "labelEn": "Clean Product Flat-Lay",
        "promptTemplate": "Create top-down flat lay product photo. Use the uploaded product as the main object, centered. Analyze the product type from the photo and automatically choose matching props/ingredients for an aesthetic flat lay around it (minimal, premium, on-brand). Preserve exact geometry, size, colors, label design, and all text on the product (no changes). Warm beige seamless background, soft directional sunlight, crisp realistic shadow. \nUltra-realistic macro product photography, 100mm lens look, f/8, sharp focus, clean composition, no extra text, 8k, format 2:3.",
        "source": {
          "repository": "https://github.com/jau123/nanobanana-trending-prompts",
          "sourceFile": "prompts/prompts.json",
          "sourceId": "2015992913000595614",
          "url": "https://x.com/oggii_0/status/2015992913000595614",
          "author": "Oogie",
          "sourceDate": "2026-01-27",
          "originalModel": "nanobanana",
          "historicalLikes": 383,
          "historicalViews": 12476,
          "license": "CC BY 4.0",
          "modified": true
        }
      },
      {
        "id": "ingredient-flatlay",
        "labelId": "Flat-Lay Produk dengan Bahan",
        "labelEn": "Ingredient & Detail Flat-Lay",
        "promptTemplate": "[product], centered top down flat lay, surrounded by [ingredients], fresh slices and whole pieces, glossy wet look, water splash frozen mid motion around the product, dewy droplets on label and surface, warm beige seamless background, soft directional sunlight, crisp realistic shadow, high end skincare advertising, ultra realistic macro product photography, 100mm lens look, f/8 sharp focus, clean composition, no extra text, 8k, 1:1",
        "source": {
          "repository": "https://github.com/jau123/nanobanana-trending-prompts",
          "sourceFile": "prompts/prompts.json",
          "sourceId": "2015423674061643925",
          "url": "https://x.com/azed_ai/status/2015423674061643925",
          "author": "Amira Zairi",
          "sourceDate": "2026-01-25",
          "originalModel": "nanobanana",
          "historicalLikes": 924,
          "historicalViews": 41660,
          "license": "CC BY 4.0",
          "modified": true
        }
      }
    ],
    "sources": [
      {
        "repository": "https://github.com/jau123/nanobanana-trending-prompts",
        "sourceFile": "prompts/prompts.json",
        "sourceId": "2015992913000595614",
        "url": "https://x.com/oggii_0/status/2015992913000595614",
        "author": "Oogie",
        "sourceDate": "2026-01-27",
        "originalModel": "nanobanana",
        "historicalLikes": 383,
        "historicalViews": 12476,
        "license": "CC BY 4.0",
        "modified": true
      },
      {
        "repository": "https://github.com/jau123/nanobanana-trending-prompts",
        "sourceFile": "prompts/prompts.json",
        "sourceId": "2015423674061643925",
        "url": "https://x.com/azed_ai/status/2015423674061643925",
        "author": "Amira Zairi",
        "sourceDate": "2026-01-25",
        "originalModel": "nanobanana",
        "historicalLikes": 924,
        "historicalViews": 41660,
        "license": "CC BY 4.0",
        "modified": true
      }
    ],
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "howto-home-hacks",
      "howto-gardening"
    ]
  },
  {
    "id": "product-9-panel-campaign-storyboard",
    "title": "Product Advertising Storyboard",
    "description": "Mesin fotografi komersial 8K hiper-realistis (Dynamic Splash Module 1, Hero Moody Splash Module 2, atau Storyboard 9-Panel) dari tepat 1 foto produk.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Single Product Reference (1 Product Only)",
        "hint": "Upload ONLY 1 clear product photo. Keep its exact shape, color, branding, and label intact across the generated commercial visual.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "3:4",
        "4:5",
        "9:16",
        "1:1",
        "16:9"
      ]
    },
    "promptTemplate": "MASTER PROMPT ENGINE — HYPER-REALISTIC 8K COMMERCIAL PRODUCT ADVERTISING STUDIO (SINGLE PRODUCT ONLY):\n\n{\n  \"global_settings\": {\n    \"resolution\": \"8K ultra-high-definition\",\n    \"aspect_ratio\": \"3:4 vertical (or exact requested studio ratio)\",\n    \"style\": \"hyper-realistic AI-edited commercial product photography\",\n    \"sharpness\": \"extreme clarity, micro-detail visibility\",\n    \"lighting_quality\": \"cinematic studio lighting with controlled highlights and shadows\",\n    \"motion_freeze\": \"high-speed capture, frozen splashes and particles\",\n    \"noise\": \"none\",\n    \"artifacts\": \"none\"\n  },\n  \"single_product_grounding\": {\n    \"subject\": \"ONLY the exact single product uploaded in Reference Image 1 (never invent, duplicate, or substitute a second product; do NOT copy sample text such as NESCAFÉ or milk & yogurt unless actually printed on the uploaded photo)\",\n    \"surface_details\": \"crisp condensation droplets and micro-texture faithful to the uploaded container/bottle/packaging\",\n    \"label_fidelity\": \"preserve every exact brand name, logo, typography, material, cap/lid, and color of the uploaded product\"\n  },\n  \"module_1_dynamic_splash_style\": {\n    \"pose_and_orientation\": {\n      \"position\": \"slightly tilted to the right\",\n      \"angle\": \"three-quarter view\",\n      \"motion_feel\": \"dynamic, leaning into splash\"\n    },\n    \"liquid_and_motion\": {\n      \"liquid_color\": \"matching creamy liquid, essence swirl, or sparkling fluid aligned harmoniously with the uploaded product category\",\n      \"texture\": \"smooth, fluid, optically crisp\",\n      \"motion\": \"swirling splash rising around the uploaded product base and sides\"\n    },\n    \"floating_elements\": {\n      \"natural_botanicals_and_ingredients\": \"fresh whole/halved ingredients, crisp green leaves with visible veins, or signature accents belonging to the uploaded product suspended at different depths\",\n      \"droplets\": \"fine droplets and glossy spheres suspended mid-air\"\n    },\n    \"background\": {\n      \"color_gradient\": \"dark deep blue to warm amber commercial studio gradient (harmonized with product palette)\",\n      \"bokeh\": \"soft circular light particles scattered throughout\"\n    },\n    \"surface_and_reflection\": {\n      \"base\": \"matte ground with light liquid pooling\",\n      \"shadow_style\": \"soft separated shadow under the product\"\n    }\n  }\n}\n\nSTRICT RULES:\n- Render ONLY the 1 uploaded product cleanly framed for commercial advertising.\n- Zero unrelated text, zero watermarks, zero distorted labels, zero extra products.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2015634929066070042",
      "url": "https://x.com/Naiknelofar788/status/2015634929066070042",
      "author": "Fixprom 8K Master Ad Engine",
      "sourceDate": "2026-12-13",
      "originalModel": "nanobanana",
      "historicalLikes": 283,
      "historicalViews": 8620,
      "license": "CC BY 4.0",
      "modified": true
    },
    "variants": [
      {
        "id": "dynamic_splash",
        "labelId": "Module 1 · Dynamic 3/4 Splash Studio (8K)",
        "labelEn": "Module 1 · Dynamic 3/4 Splash Studio (8K)",
        "promptTemplate": "MASTER PROMPT ENGINE — MODULE 1: DYNAMIC 3/4 HIGH-SPEED SPLASH COMMERCIAL PHOTOGRAPHY (SINGLE UPLOADED PRODUCT):\n{\n  \"global_settings\": {\n    \"resolution\": \"8K ultra-high-definition\",\n    \"aspect_ratio\": \"3:4 vertical (or exact requested ratio)\",\n    \"style\": \"hyper-realistic AI-edited commercial product photography\",\n    \"sharpness\": \"extreme clarity, micro-detail visibility\",\n    \"lighting_quality\": \"cinematic studio lighting with controlled highlights and shadows\",\n    \"motion_freeze\": \"high-speed capture, frozen splashes and particles\",\n    \"noise\": \"none\",\n    \"artifacts\": \"none\"\n  },\n  \"subject\": {\n    \"source\": \"Reference Image 1 ONLY — preserve 100% original product shape, material, color, cap/packaging, and printed branding/label verbatim (do NOT invent sample coffee/protein labels)\",\n    \"surface_details\": \"micro-condensation droplets across body where natural to the product\"\n  },\n  \"pose_and_orientation\": {\n    \"position\": \"slightly tilted to the right\",\n    \"angle\": \"three-quarter view\",\n    \"motion_feel\": \"dynamic, leaning into splash\"\n  },\n  \"liquid_and_motion\": {\n    \"liquid_color\": \"harmonized creamy swirl, translucent serum/elixir, or sparkling fluid matched naturally to Reference Image 1\",\n    \"texture\": \"smooth, silky, fluid\",\n    \"motion\": \"swirling high-speed splash rising around product base and sides\"\n  },\n  \"floating_elements\": {\n    \"ingredients\": \"fresh natural fruits, botanicals, or core ingredients true to Reference Image 1 at multiple depths\",\n    \"foliage\": \"crisp small green leaves with visible veins\",\n    \"droplets\": \"frozen spherical droplets and mist suspended mid-air\"\n  },\n  \"background\": {\n    \"color_gradient\": \"dark blue to warm amber atmospheric studio gradient\",\n    \"bokeh\": \"soft circular light particles scattered throughout\"\n  },\n  \"surface_and_reflection\": {\n    \"base\": \"matte studio ground with subtle liquid pooling\",\n    \"shadow_style\": \"soft separated shadow under the single hero product\"\n  }\n}\nRender ONE 8K commercial hero photograph starring ONLY the uploaded product in Reference Image 1. No second product, no fabricated logos, no noise or artifacts.",
        "source": {
          "repository": "https://github.com/jau123/nanobanana-trending-prompts",
          "sourceFile": "prompts/prompts.json",
          "sourceId": "2015634929066070042",
          "url": "https://x.com/Naiknelofar788/status/2015634929066070042",
          "author": "Fixprom 8K Master Ad Engine",
          "sourceDate": "2026-12-13",
          "originalModel": "nanobanana",
          "historicalLikes": 283,
          "historicalViews": 8620,
          "license": "CC BY 4.0",
          "modified": true
        }
      },
      {
        "id": "hero_moody_splash",
        "labelId": "Module 2 · Hero Upright Moody Amber & Splash (8K)",
        "labelEn": "Module 2 · Hero Upright Moody Amber & Splash (8K)",
        "promptTemplate": "MASTER PROMPT ENGINE — MODULE 2: HERO UPRIGHT MOODY AMBER & CROWN SPLASH PHOTOGRAPHY (SINGLE UPLOADED PRODUCT):\n{\n  \"global_settings\": {\n    \"resolution\": \"8K ultra-high-definition\",\n    \"aspect_ratio\": \"3:4 vertical (or exact requested ratio)\",\n    \"style\": \"hyper-realistic AI-edited commercial product photography\",\n    \"sharpness\": \"extreme clarity, micro-detail visibility\",\n    \"lighting_quality\": \"cinematic studio lighting with controlled highlights and shadows\",\n    \"motion_freeze\": \"high-speed capture, frozen splashes and particles\",\n    \"noise\": \"none\",\n    \"artifacts\": \"none\"\n  },\n  \"subject\": {\n    \"source\": \"Reference Image 1 ONLY — preserve 100% original product shape, finish, metallic/glass/matte surface, exact colors, and printed branding/label verbatim (never substitute sample labels)\",\n    \"surface_details\": \"heavy realistic condensation with crisp visible droplets\"\n  },\n  \"pose_and_orientation\": {\n    \"position\": \"upright, centered\",\n    \"angle\": \"front-facing\",\n    \"presence\": \"commanding hero product stance\"\n  },\n  \"liquid_and_motion\": {\n    \"liquid_color\": \"rich natural liquid blend or dramatic splash liquid matched authentically to Reference Image 1\",\n    \"motion\": \"dramatic splash crown erupting from wet base\",\n    \"droplet_behavior\": \"fine glistening droplets scattered outward frozen at peak shutter speed\"\n  },\n  \"floating_elements\": {\n    \"natural_elements\": \"roasted beans, natural herbs, fruits, or signature particles matched to the uploaded product floating dynamically around it\",\n    \"steam_or_mist\": \"thick swirling steam or luminous aroma mist rising upward\",\n    \"embers\": \"tiny warm glowing particles in deep studio background\"\n  },\n  \"background\": {\n    \"color_palette\": \"deep brown, rich amber, and warm gold\",\n    \"atmosphere\": \"warm, smoky, intense luxury studio ambiance\"\n  },\n  \"surface_and_reflection\": {\n    \"base\": \"dark wet studio surface with dramatic liquid splash crown\",\n    \"reflection_quality\": \"subtle mirror-clean reflective highlights\"\n  }\n}\nRender ONE 8K upright hero commercial photograph starring ONLY the uploaded product in Reference Image 1. Strictly zero second product and zero fabricated text.",
        "source": {
          "repository": "https://github.com/jau123/nanobanana-trending-prompts",
          "sourceFile": "prompts/prompts.json",
          "sourceId": "2015634929066070042",
          "url": "https://x.com/Naiknelofar788/status/2015634929066070042",
          "author": "Fixprom 8K Master Ad Engine",
          "sourceDate": "2026-12-13",
          "originalModel": "nanobanana",
          "historicalLikes": 283,
          "historicalViews": 8620,
          "license": "CC BY 4.0",
          "modified": true
        }
      },
      {
        "id": "storyboard_sequence",
        "labelId": "Storyboard Iklan 9-Panel (High-Speed 8K Engine)",
        "labelEn": "9-Panel Product Advertising Storyboard (8K Engine)",
        "promptTemplate": "MASTER PROMPT ENGINE — 9-PANEL (3x3) HYPER-REALISTIC 8K PRODUCT ADVERTISING STORYBOARD (SINGLE UPLOADED PRODUCT):\nCreate ONE cohesive 3x3 storyboard grid (9 equal frames, clean hair-thin gutters, zero extra captions or watermarks) starring ONLY Reference Image 1 across every panel using 8K ultra-high-definition, extreme micro-detail clarity, high-speed motion freeze, and cinematic studio lighting with controlled highlights and shadows:\n1. Upright centered front-facing hero product stance in deep warm studio ambiance.\n2. Three-quarter tilted dynamic view leaning into a swirling high-speed liquid or texture splash.\n3. Macro surface close-up showcasing condensation droplets, material grain, and razor-sharp verbatim product label.\n4. Base splash crown erupting on a wet reflective dark surface with fine suspended droplets.\n5. Floating natural botanicals, ingredients, or essence particles matched to Reference Image 1 suspended at varied depths with shallow bokeh.\n6. Moody amber-to-blue gradient studio profile with subtle separated ground shadow and swirling mist or steam.\n7. Controlled isometric studio showcase highlighting product silhouette and premium rim lighting.\n8. Sensory lifestyle/usage interaction frame showing scale and tactile appeal without obscuring label.\n9. Dramatic hero finale combining rising mist, glowing bokeh embers, and crystal-sharp label readability.\nStrictly keep ONLY the 1 uploaded product identical in shape, colors, proportions, and branding across all 9 panels.",
        "source": {
          "repository": "https://github.com/jau123/nanobanana-trending-prompts",
          "sourceFile": "prompts/prompts.json",
          "sourceId": "2013268963266904438",
          "url": "https://x.com/Dari_Designs/status/2013268963266904438",
          "author": "Fixprom 8K Master Ad Engine",
          "sourceDate": "2026-12-13",
          "originalModel": "nanobanana",
          "historicalLikes": 5072,
          "historicalViews": 445226,
          "license": "CC BY 4.0",
          "modified": true
        }
      }
    ],
    "sources": [
      {
        "repository": "https://github.com/jau123/nanobanana-trending-prompts",
        "sourceFile": "prompts/prompts.json",
        "sourceId": "2015634929066070042",
        "url": "https://x.com/Naiknelofar788/status/2015634929066070042",
        "author": "Fixprom 8K Master Ad Engine",
        "sourceDate": "2026-12-13",
        "originalModel": "nanobanana",
        "historicalLikes": 283,
        "historicalViews": 8620,
        "license": "CC BY 4.0",
        "modified": true
      }
    ],
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "affiliate-marketing",
      "food-imagination",
      "ai-transformation"
    ]
  },
  {
    "id": "product-identity-protection-ad",
    "title": "Product Identity Protection Ad",
    "description": "Generate a commercial product visual while protecting the original shape, label, and identity.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear product photo. Preserve its shape, color, label, and distinctive details.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "{\n \"task\": \"photorealistic_product_visual\",\n \"input\": {\n \"reference_image\": \"USER_UPLOADED_IMAGE\",\n \"preserve_product_identity\": true,\n \"preserve_label_text\": true,\n \"preserve_object_shape\": true,\n \"preserve_centered_composition\": true\n },\n \"scene\": {\n \"environment\": \"high-key studio\",\n \"background\": \"pure white seamless\",\n \"negative_space\": \"very high\",\n \"depth_of_field\": \"layered depth with strong subject isolation\"\n },\n \"subject\": {\n \"primary_object\": \"single product object\",\n \"position\": \"perfectly centered, floating\",\n \"orientation\": \"upright\",\n \"scale\": \"natural product scale\",\n \"clarity\": \"ultra-sharp, high micro-contrast\"\n },\n \"human_elements\": {\n \"hands\": {\n \"count\": 2,\n \"layering\": \"positioned behind a frosted glass surface\",\n \"visual_effect\": \"frosted glass diffusion, milky blur, softened edges\",\n \"transparency\": \"semi-opaque\",\n \"focus\": \"intentionally out of focus\",\n \"gesture\": \"slow, delicate, abstract reach\",\n \"interaction\": \"no contact with the product\"\n }\n },\n \"optical_effects\": {\n \"frosted_glass\": {\n \"applied_to\": \"hands only\",\n \"blur_type\": \"diffusion blur\",\n \"edge_softness\": \"high\",\n \"light_scatter\": \"subtle bloom\"\n }\n },\n \"lighting\": {\n \"style\": \"soft diffused studio lighting\",\n \"direction\": \"frontal with gentle top wash\",\n \"shadows\": \"extremely soft and minimal\",\n \"highlights\": \"clean, controlled highlights on the product only\",\n \"contrast\": \"low overall, high on product\"\n },\n \"materials_rendering\": {\n \"product_surface\": \"premium, realistic, tactile\",\n \"reflections\": \"clean and intentional\",\n \"imperfections\": \"none\"\n },\n \"aesthetic\": {\n \"mood\": \"ethereal, calm, refined\",\n \"style\": \"high-end editorial product photography\",\n \"visual_language\": \"minimal, airy, modern, poetic\",\n \"emotion\": \"care, purity, precision\"\n },\n \"camera\": {\n \"lens\": \"85mm\",\n \"aperture\": \"f/2.0\",\n \"angle\": \"eye-level\",\n \"camera_motion\": \"none\"\n },\n \"post_processing\": {\n \"retouching\": \"luxury commercial polish\",\n \"grain\": \"none\",\n \"color_grading\": \"clean whites with subtle warmth on the product\"\n },\n \"output\": {\n \"resolution\": \"ultra_high_resolution\",\n \"focus_priority\": \"product only\",\n \"clarity_separation\": \"product razor sharp, background and hands diffused\",\n \"artifacts\": \"none\"\n }\n}",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2021462365146116101",
      "url": "https://x.com/Strength04_X/status/2021462365146116101",
      "author": "𝐌",
      "sourceDate": "2026-02-11",
      "originalModel": "nanobanana",
      "historicalLikes": 280,
      "historicalViews": 3771,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "affiliate-marketing",
      "food-imagination"
    ]
  },
  {
    "id": "multi-view-product-reference-sheet",
    "title": "Multi-View Product Reference Sheet",
    "description": "Create a product presentation sheet from an uploaded product photo.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear product photo. Preserve its shape, color, label, and distinctive details.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "{\n \"reference_images\": {\n \"product_image\": \"UPLOADED_IMAGE\",\n \"usage_rule\": \"Use the uploaded image as the exact visual reference for the product’s form, proportions, materials, and overall identity. Do not redesign or reinterpret the product.\"\n },\n\n \"layout\": {\n \"canvas\": {\n \"orientation\": \"vertical\",\n \"aspect_ratio\": \"3:4\",\n \"background\": \"warm neutral paper-like surface\"\n },\n \"structure\": {\n \"top_section\": \"lifestyle_hero\",\n \"bottom_section\": \"technical_specification\"\n }\n },\n\n \"top_section\": {\n \"type\": \"lifestyle_product_image\",\n \"composition\": {\n \"placement\": \"top_center\",\n \"scale\": \"dominant\",\n \"margin\": \"generous whitespace around product\"\n },\n \"environment\": {\n \"setting\": \"minimal architectural interior\",\n \"lighting\": {\n \"type\": \"natural sunlight\",\n \"direction\": \"angled side light\",\n \"quality\": \"soft but high-contrast shadows\"\n },\n \"floor\": \"subtle concrete or stone surface\",\n \"background\": \"textured plaster wall\"\n },\n \"rendering\": {\n \"style\": \"editorial lifestyle photography\",\n \"detail\": \"high realism\",\n \"color_grading\": \"warm, muted, premium\"\n }\n },\n\n \"bottom_section\": {\n \"type\": \"technical_specification_panel\",\n \"layout\": {\n \"grid\": \"modular\",\n \"alignment\": \"clean, architectural\"\n },\n\n \"technical_drawings\": {\n \"placement\": \"bottom_left_and_center\",\n \"style\": \"architectural line drawings\",\n \"views\": [\n \"front view\",\n \"side view\",\n \"three-quarter cutaway or profile view\"\n ],\n \"projection\": \"orthographic\",\n \"line_style\": {\n \"color\": \"muted red or sepia\",\n \"weight\": \"fine technical lines\"\n },\n \"annotations\": {\n \"type\": \"measurement and construction callouts\",\n \"language\": \"neutral technical labels\",\n \"density\": \"minimal, editorial\"\n }\n },\n\n \"materials_panel\": {\n \"placement\": \"bottom_right\",\n \"content\": {\n \"type\": \"material_swatches\",\n \"count\": \"3-4 depending on product\",\n \"format\": \"square or rectangular samples\"\n },\n \"textures\": {\n \"source\": \"derived from the product materials\",\n \"examples\": [\n \"fabric\",\n \"leather\",\n \"metal\",\n \"wood\",\n \"plastic\"\n ]\n },\n \"labels\": {\n \"style\": \"small editorial captions\",\n \"tone\": \"technical but refined\"\n }\n }\n },\n\n \"typography\": {\n \"style\": \"minimal editorial\",\n \"usage\": \"subtle captions, no large headlines\",\n \"color\": \"soft black or dark brown\"\n },\n\n \"overall_style\": {\n \"mood\": \"design catalog / product design journal\",\n \"aesthetic\": \"architectural, premium, calm\",\n \"avoid\": [\n \"clutter\",\n \"bold colors\",\n \"heavy branding\",\n \"overly decorative graphics\"\n ]\n },\n\n \"constraints\": {\n \"do_not\": [\n \"change product design\",\n \"invent new materials\",\n \"add logos unless present in reference\",\n \"use perspective distortion in drawings\"\n ]\n }\n}",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2017550187363750190",
      "url": "https://x.com/TechieBySA/status/2017550187363750190",
      "author": "TechieSA",
      "sourceDate": "2026-01-31",
      "originalModel": "nanobanana",
      "historicalLikes": 127,
      "historicalViews": 6778,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "howto-repair"
    ]
  },
  {
    "id": "product-jar-hero-advertisement",
    "title": "Product Jar Hero Advertisement",
    "description": "Create a premium hero advertisement while preserving the uploaded jar, label, and details.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear product photo. Preserve its shape, color, label, and distinctive details.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Use the uploaded image as the exact visual reference for jar design, label, strawberries, raspberries, flowers, leaves, condensation droplets, red gradient background, and reflective surface.\n\nCamera:\nLocked front-facing camera.\nNo zoom.\nNo rotation.\nNo angle change.\nStudio composition remains centered.\n\nStyle:\nPremium beauty commercial.\nSmooth assembling sequence.\nUltra realistic.\nSlow motion but not dramatic.\n\nScene – Start (Empty Setup):\nStart with an empty red gradient background and glossy reflective surface.\nNo jar.\nNo fruits.\nNo flowers.\nNo water droplets.\n\nAssembling Sequence:\n\n1. The glass jar base smoothly slides into frame from below and settles perfectly centered.\n2. The lid gently lowers from above and aligns perfectly on the jar.\n3. Condensation droplets subtly appear on the glass surface as if forming naturally.\n4. Raspberries roll in softly from left and right, stopping naturally around the base.\n5. Strawberry halves slide into position at the front.\n6. Whole strawberries gently drop from above into the open jar top and settle naturally.\n7. Small white flowers softly fall into place between the strawberries.\n8. Green leaves slide in behind the jar to frame it.\n9. Final micro water droplets appear on fruits for freshness effect.\n\nAll movements smooth and controlled.\nNo bouncing.\nNo exaggerated motion.\nNo dramatic lighting changes.\n\nLighting:\nKeep original studio lighting.\nDeep red background glow remains consistent.\nSoft reflections on the glossy surface.\n\nSound (if supported):\nSoft subtle assembling sound design.\nGentle fruit placement sounds.\nLight glass contact sound.\nNo music or very subtle premium ambient tone.\n\nEnd Frame:\nFully assembled composition exactly matching the reference image.\nEverything perfectly arranged.\nHold for 1–2 seconds.\nUltra clean luxury skincare commercial finish.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2029019321364824452",
      "url": "https://x.com/ChillaiKalan__/status/2029019321364824452",
      "author": "K",
      "sourceDate": "2026-03-04",
      "originalModel": "nanobanana",
      "historicalLikes": 601,
      "historicalViews": 27768,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "affiliate-marketing",
      "howto-home-hacks"
    ]
  },
  {
    "id": "luxury-skincare-campaign",
    "title": "Luxury Skincare Campaign",
    "description": "Create a luxury skincare commercial using the uploaded product as the identity reference.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear product photo. Preserve its shape, color, label, and distinctive details.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Luxury skincare commercial, ultra-premium aesthetic. Use the provided product image as the exact reference for bottle shape, label design, liquid tone, reflections, and overall styling.\n\nThe bottle stands perfectly upright at the center of the frame, surrounded by a glossy liquid surface with smooth, elegant ripples. Soft fluid splashes form a graceful crown around the base, catching light like crystal. Background is a dreamy pastel aqua-to-soft lavender gradient with a silky, creamy atmosphere and subtle mist particles floating in the air.\n\nCamera motion:\nSlow, continuous 360-degree cinematic orbit around the product. Movement is smooth, controlled, and hypnotic. Constant speed throughout. No shaking, no zooming, no speed changes. The product remains perfectly centered and stable at all times.\n\nFraming:\nMid close-up beauty shot. Bottle remains vertical and motionless, hero focus.\n\nLighting:\nHigh-end studio lighting, soft diffused glow with gentle highlights and glossy reflections. Subtle rim light to outline the bottle. Liquid and glass look luminous, hydrated, and silky.\n\nMood & style:\nSensual, elegant, and premium beauty campaign. Smooth motion, glossy textures, soft reflections, cinematic depth of field, slow-motion feel, luxury skincare advertisement, 4K photorealistic, polished commercial look.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2027645181538025847",
      "url": "https://x.com/Sheldon056/status/2027645181538025847",
      "author": "Duet | AI",
      "sourceDate": "2026-02-28",
      "originalModel": "nanobanana",
      "historicalLikes": 255,
      "historicalViews": 10326,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "affiliate-marketing",
    "relatedContentCategories": [
      "product-story",
      "ai-transformation"
    ]
  },
  {
    "id": "food-identity-preservation-ad",
    "title": "Food Identity Preservation Ad",
    "description": "Create a food advertisement while preserving the uploaded dish and its ingredients.",
    "category": "Food & Drink",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "food",
        "label": "Food Reference",
        "hint": "Upload a clear photo of the exact dish or food item to preserve.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Use uploaded photo as absolute main reference. Preserve Seblak kuah identity, ingredients, textures, and proportions; do not add anything not present.\nIntact ceramic bowl rises in a smooth swirling twirl motion; slight controlled tilt, stable anchor.\nDestroy ONLY the FOOD: crackers/kerupuk tear and split revealing bubbly porous texture; toppings (as in reference) separate naturally; spicy broth stretches",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2015383108452057585",
      "url": "https://x.com/ChillaiKalan__/status/2015383108452057585",
      "author": "K",
      "sourceDate": "2026-01-25",
      "originalModel": "nanobanana",
      "historicalLikes": 250,
      "historicalViews": 6769,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "food-imagination",
    "relatedContentCategories": [
      "product-story",
      "affiliate-marketing",
      "howto-cooking"
    ]
  },
  {
    "id": "taco-commercial-recomposition",
    "title": "Taco Commercial Recomposition",
    "description": "Create a premium commercial food photo based on the uploaded taco reference.",
    "category": "Food & Drink",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "food",
        "label": "Food Reference",
        "hint": "Upload a clear photo of the exact dish or food item to preserve.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A high-end commercial food photograph of the same two tacos from the reference image, preserving their exact structure, fillings, proportions, and arrangement. The camera angle is slightly adjusted to a more flattering three-quarter close-up, enhancing depth and appetite appeal without altering the tacos themselves. Soft cinematic lighting highlights the textures of the tortillas and fillings, with subtle steam and natural sheen to emphasize freshness. The background is replaced with a clean, modern, out-of-focus setting in warm complementary tones that enhance the food without distracting from it. Shallow depth of field, crisp focus on the tacos, rich contrast, natural colors, and premium restaurant advertising quality. No added or removed ingredients, refined composition, lighting, and environment.\n\nImage 2: Exploded-view commercial visualization of the taco from the image, presented as premium recipe-style breakdown.\n\nThe taco is deconstructed into four visible ingredients, matching the original taco precisely in composition, color, and texture. No additional ingredients.\n\nThe ingredients are separated and arranged in a clean vertical stack, evenly spaced from bottom to top, floating in place with precise alignment and symmetry.\n\nIngredient order (bottom → top):\n\nSoft wheat taco tortilla\n\nShredded red cabbage\n\nGrilled chicken pieces\n\nSauce with garnish (topped with a small mixed garnish of diced onion, tomato, and parsley, approximately 5–6 small cubes total, lightly mixed, placed naturally on top)\n\nEach ingredient is visually distinct and clearly readable in shape and texture.\n\nAnnotation design requirements:\n\n– Large, bold sans-serif font, high legibility at feed scale\n\n– Each annotation placed inside a solid or softly rounded rectangular color block\n\n– Background color of each block corresponds subtly to the ingredient color (tomato red, lettuce green, meat warm brown, sauce white/cream, pita beige)\n\n– High contrast text (dark on light, light on dark)\n\n– Thick, clean connector lines pointing clearly to each ingredient\n\n– No transparency that reduces readability\n\n– Annotations must visually dominate over background without covering ingredients\n\nBackground is soft, neutral, and atmospheric, with subtle depth and gentle gradients, inspired by premium food advertising.\n\nOverall style is clean, modern, and appetizing, commercial-ready without technical or schematic feel.\n\nNo extra elements, no substitutions, no reinterpretation of ingredients.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2011770206839062641",
      "url": "https://x.com/Strength04_X/status/2011770206839062641",
      "author": "𝐌",
      "sourceDate": "2026-01-15",
      "originalModel": "nanobanana",
      "historicalLikes": 361,
      "historicalViews": 80352,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "food-imagination",
    "relatedContentCategories": [
      "product-story",
      "affiliate-marketing",
      "howto-cooking"
    ]
  },
  {
    "id": "chocolate-bar-hero-advertisement",
    "title": "Chocolate Bar Hero Advertisement",
    "description": "Create an indulgent commercial chocolate visual using the uploaded product photo.",
    "category": "Food & Drink",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear product photo. Preserve its shape, color, label, and distinctive details.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Use the uploaded product image as reference. Create an ultra-realistic commercial image of a Garoto chocolate bar. Show a broken bar with melted chocolate texture, visible cocoa details and rich gloss. Add subtle chocolate splashes and floating crumbs. Clean studio setup, vibrant colored background, bold advertising style for social media. 8K ultra realistic, high sharpness, high contrast, professional lighting with realistic shadows and highlights, no text, no watermark, no blur, no distortion, no low quality, no cartoonish style",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2013579683686961503",
      "url": "https://x.com/Strength04_X/status/2013579683686961503",
      "author": "𝐌",
      "sourceDate": "2026-01-20",
      "originalModel": "nanobanana",
      "historicalLikes": 114,
      "historicalViews": 10524,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "food-imagination",
    "relatedContentCategories": [
      "product-story",
      "affiliate-marketing"
    ]
  },
  {
    "id": "food-photo-to-poster-generator",
    "title": "Food Photo-to-Poster Generator",
    "description": "Transform the uploaded food photo into a polished advertising poster.",
    "category": "Food & Drink",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "food",
        "label": "Food Reference",
        "hint": "Upload a clear photo of the exact dish or food item to preserve.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Generate a '2:3' hyper-realistic, high-resolution poster featuring the attached taco image. Adjust its perspective if needed to match the scene’s perspective and blend naturally into the composition.\n\nCOMPOSITION:\nCapture a dynamic freeze-frame moment of a taco mid-flip during a street-side catch, shot from a Dutch tilted low three-quarter angle that exaggerates motion and urgency. The camera is positioned slightly below the taco, angled upward, with the taco large and dominant dead-center in the frame, sharply in focus, suspended just above a scarred stainless-steel street cart counter. A single harsh overhead streetlamp mounted top left casts a focused cone of warm light, carving crisp highlights and deep shadows that emphasize motion blur in the background while keeping the taco tack-sharp. The atmosphere is alive with subtle steam rising from the cart grill at bottom left, faint oil smoke drifting upward, and tiny airborne crumbs frozen mid-air. The tone is clean, appetizing, cinematic, and urban. The food-signature prop is a custom round taco press stamped with geometric chili patterns, resting closed on the counter in the lower right foreground beneath the airborne taco, its metal edges catching the lamp’s glare. The story-signature prop is a battered transit-station flip-clock timer mounted on the back wall at top right, showing '19 03' on split flip panels, implying split-second timing and street rhythm. Wet pavement reflections shimmer in the blurred background, grounding the scene in a late-night street setting. Keep visible wiring and cables subtly running along the wall toward the neon and props, with a faint magenta/purple spill mixing into the neon glow on the wall and paper.\n\nHEADER: 'STREET FLIGHT'\nThe header is physically formed from bent single neon tubing (no double tubes). Neon tubes are made of reflective glass with neon gas inside, mounted on a chipped concrete wall in the upper center background behind the taco. The neon tubes glow 'warm amber', with uneven brightness, faint buzzing, and soot-darkened mounting brackets. The header is stacked on two lines: 'STREET' above 'FLIGHT'. The letters cast soft neon spill and distorted shadows across the wall’s cracked surface, with minimal grime dulling parts of the glow, and thin black power cables feeding into the neon from the right.\n\nTAGLINE: 'Caught in Motion'\nThe tagline is printed in bold condensed sans-serif on a narrow strip of grease-stained receipt paper taped directly beneath the neon header using four translucent yellow tape pieces. The paper sags slightly at the center, edges curled and darkened by oil, catching a softer secondary glow from the neon above with a faint magenta/purple tint in the spill.\n\nCALL TO ACTION: 'ORDER NOW'\nThe cta is integrated into the taco press hardware in the foreground as on an angled metal bar/handle element, reading as bold, worn black lettering with slight chipping and grease settled into the letter edges, plus a hard specular highlight running along the metal.\n\nSTICKER: 'HOT'\nA small circular red vinyl sticker is physically adhered directly to the taco shell, perfectly centered, with slight white highlights. The sticker conforms to the taco curvature, shows tiny wrinkles under the adhesive, and tiny air pockets are trapped beneath the adhesive to reflect realism.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2015332757862514985",
      "url": "https://x.com/Strength04_X/status/2015332757862514985",
      "author": "𝐌",
      "sourceDate": "2026-01-25",
      "originalModel": "nanobanana",
      "historicalLikes": 207,
      "historicalViews": 52089,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "food-imagination",
    "relatedContentCategories": [
      "product-story",
      "affiliate-marketing",
      "howto-cooking"
    ]
  },
  {
    "id": "fashion-editorial-poster",
    "title": "Fashion Editorial Poster Studio",
    "description": "Buat poster fashion dari foto referensi dengan pilihan gaya editorial high-fashion atau poster sosial bergaya feed.",
    "category": "Poster Design",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose identity or appearance should guide the image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "[INPUT IMAGE: USER_PHOTO] Use the person in the input image as the ONLY subject. Preserve their identity and facial features clearly.\n\nCreate a hyper-realistic high-fashion editorial photo inside a surreal 3D geometric “color box” room (a hollow cube / tilted cube set). Each render MUST randomly choose:\n1) a bold single-color box (monochrome environment, vivid and saturated),\n2) a dynamic “cool” fashion pose (gravity-defying or extreme stretch / leap / sideways bracing against the walls),\n3) a dramatic camera angle (wide-angle 24–35mm equivalent, tilted horizon, strong perspective).\n\nThe subject appears full-body and sharp, wearing an avant-garde fashion styling that feels modern and editorial (clean silhouette, stylish layering, premium fabric texture). Keep clothing tasteful and fashion-forward. The subject’s pose should feel athletic, stylish, and unusual—like a magazine campaign shot.\n\nLighting: studio quality, crisp and cinematic; strong key light with controlled soft shadows, subtle rim light; realistic reflections and bounce light from the colored walls. Ultra-detailed skin texture, natural pores, realistic fabric weave, clean edges, high dynamic range. \nComposition: subject centered with plenty of negative space and strong geometric lines; the box perspective frames the subject. \nColor: the box color is a SINGLE bold color and MUST be different each run (random vivid hue). The subject’s outfit contrasts well with the box color.\n\nOutput: hyper-real, photorealistic, 8k detail, editorial campaign quality, sharp focus on subject, no motion blur, no distortion of face, natural proportions.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2017598696678895882",
      "url": "https://x.com/Samann_ai/status/2017598696678895882",
      "author": "Saman | AI",
      "sourceDate": "2026-01-31",
      "originalModel": "gptimage",
      "historicalLikes": 894,
      "historicalViews": 125092,
      "license": "CC BY 4.0",
      "modified": true
    },
    "variants": [
      {
        "id": "high-fashion",
        "labelId": "Poster High-Fashion Editorial",
        "labelEn": "High-Fashion Editorial Poster",
        "promptTemplate": "[INPUT IMAGE: USER_PHOTO] Use the person in the input image as the ONLY subject. Preserve their identity and facial features clearly.\n\nCreate a hyper-realistic high-fashion editorial photo inside a surreal 3D geometric “color box” room (a hollow cube / tilted cube set). Each render MUST randomly choose:\n1) a bold single-color box (monochrome environment, vivid and saturated),\n2) a dynamic “cool” fashion pose (gravity-defying or extreme stretch / leap / sideways bracing against the walls),\n3) a dramatic camera angle (wide-angle 24–35mm equivalent, tilted horizon, strong perspective).\n\nThe subject appears full-body and sharp, wearing an avant-garde fashion styling that feels modern and editorial (clean silhouette, stylish layering, premium fabric texture). Keep clothing tasteful and fashion-forward. The subject’s pose should feel athletic, stylish, and unusual—like a magazine campaign shot.\n\nLighting: studio quality, crisp and cinematic; strong key light with controlled soft shadows, subtle rim light; realistic reflections and bounce light from the colored walls. Ultra-detailed skin texture, natural pores, realistic fabric weave, clean edges, high dynamic range. \nComposition: subject centered with plenty of negative space and strong geometric lines; the box perspective frames the subject. \nColor: the box color is a SINGLE bold color and MUST be different each run (random vivid hue). The subject’s outfit contrasts well with the box color.\n\nOutput: hyper-real, photorealistic, 8k detail, editorial campaign quality, sharp focus on subject, no motion blur, no distortion of face, natural proportions.",
        "source": {
          "repository": "https://github.com/jau123/nanobanana-trending-prompts",
          "sourceFile": "prompts/prompts.json",
          "sourceId": "2017598696678895882",
          "url": "https://x.com/Samann_ai/status/2017598696678895882",
          "author": "Saman | AI",
          "sourceDate": "2026-01-31",
          "originalModel": "gptimage",
          "historicalLikes": 894,
          "historicalViews": 125092,
          "license": "CC BY 4.0",
          "modified": true
        }
      },
      {
        "id": "social-editorial",
        "labelId": "Poster Editorial Media Sosial",
        "labelEn": "Social Editorial Poster",
        "promptTemplate": "A photorealistic fashion upper body shot of [Character Description and expression] wearing [Detailed Outfit Description]. The subject is framed inside a central white Instagram-style post border.\n\nComposition & Spacing: The white frame is perfectly centered in the middle of the image, leaving balanced empty [Soft Background Color matching the outfit] space above and below the frame to match the theme.\n\nFrame Details: The top, left, and right white borders are very thin. The bottom white section is thicker to include UI elements. The bottom section features a red heart icon, comment bubble, share icon, and bookmark icon.\n\nText Details: Clearly visible text on the bottom panel: \"[Number] likes\", username \"[Username]\", caption \"[Caption text]... more\", and below that, \"View all comments\".\n\n3D Pop-Out Effect & Hand Pose:\n[CHOOSE ONE OF THE FOLLOWING ACTIONS OR DESCRIBE YOUR OWN ACTION:]\n 1. (Grip): head and arms are physically popping out OVER the top and side thin borders. hands are realistically gripping the outer edges of the thin side borders, appearing to hold the frame firmly.\n2. (Kiss): Her body is leaning forward towards the camera, creating a strong sense of depth. Her head remains securely framed WITHIN the top thin white border. Only her right hand, raised near her mouth in a blowing-kiss gesture, physically extends forward and breaks OUT of the thin side frame boundary. Her left hand realistically grips the side edge.\n3. (Resting): She is looking directly at the camera with a gentle smile. Her head and shoulders physically pop out OVER the top thin white border. Crucially, her hands are realistically resting comfortably on top of the thicker bottom white UI panel, appearing to lean casually on the frame edge.\n4. (Dynamic Frame): Her upper body and head remain secure WITHIN the boundaries of the white frame. However, both of her arms are fully extended outward dynamically, breaking past the thin borders up to her elbows, reaching straight toward the camera lens. She forms a distinct “L” shape with both hands, as if framing a scene. Due to perspective, her hands are positioned significantly closer to the camera than her face, showing strong spatial depth.\n\nSubject Dimensionality & Texture: The subject must look like a solid, three-dimensional figure, not flat. Emphasize the detailed texture of the [Specific Fabric Name from outfit description], the contours of the face, and realistic hair details. She should have distinct depth separating her from the flat [Background Color] background.\n\nLighting & Shadows: Professional studio lighting creating soft, realistic drop shadows cast by the physical frame and, crucially, by the [popping-out elements, e.g., hands/head/arms] onto the solid flat [Background Color] background, enhancing the dramatic depth and illusion. High definition, commercial photography.",
        "source": {
          "repository": "https://github.com/jau123/nanobanana-trending-prompts",
          "sourceFile": "prompts/prompts.json",
          "sourceId": "2016237325639155913",
          "url": "https://x.com/Arminn_Ai/status/2016237325639155913",
          "author": "ΛRMIN | AI",
          "sourceDate": "2026-01-27",
          "originalModel": "nanobanana",
          "historicalLikes": 1003,
          "historicalViews": 37456,
          "license": "CC BY 4.0",
          "modified": true
        }
      }
    ],
    "sources": [
      {
        "repository": "https://github.com/jau123/nanobanana-trending-prompts",
        "sourceFile": "prompts/prompts.json",
        "sourceId": "2017598696678895882",
        "url": "https://x.com/Samann_ai/status/2017598696678895882",
        "author": "Saman | AI",
        "sourceDate": "2026-01-31",
        "originalModel": "gptimage",
        "historicalLikes": 894,
        "historicalViews": 125092,
        "license": "CC BY 4.0",
        "modified": true
      },
      {
        "repository": "https://github.com/jau123/nanobanana-trending-prompts",
        "sourceFile": "prompts/prompts.json",
        "sourceId": "2016237325639155913",
        "url": "https://x.com/Arminn_Ai/status/2016237325639155913",
        "author": "ΛRMIN | AI",
        "sourceDate": "2026-01-27",
        "originalModel": "nanobanana",
        "historicalLikes": 1003,
        "historicalViews": 37456,
        "license": "CC BY 4.0",
        "modified": true
      }
    ],
    "primaryContentCategory": "affiliate-marketing",
    "relatedContentCategories": [
      "product-story",
      "social-relationship"
    ]
  },
  {
    "id": "oversized-product-fashion-poster",
    "title": "Oversized Product Fashion Poster",
    "description": "Create a fashion editorial poster using the uploaded product as an oversized hero prop.",
    "category": "Poster Design",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear product photo. Preserve its shape, color, label, and distinctive details.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "[person], [pose], oversized product in the attached image as the main hero prop, playful fun energy, fashion editorial styling, clean minimal background, high key studio lighting, crisp soft shadow, ultra realistic commercial photography, wide angle low perspective, sharp focus, 8k, 1:1",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2015152385207984348",
      "url": "https://x.com/azed_ai/status/2015152385207984348",
      "author": "Amira Zairi",
      "sourceDate": "2026-01-24",
      "originalModel": "nanobanana",
      "historicalLikes": 683,
      "historicalViews": 45171,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "affiliate-marketing",
    "relatedContentCategories": [
      "product-story",
      "miniature-giant"
    ]
  },
  {
    "id": "model-reference-fashion-campaign",
    "title": "Model Reference Fashion Campaign",
    "description": "Create a commercial fashion campaign featuring the uploaded model reference.",
    "category": "Poster Design",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose identity or appearance should guide the image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A professional commercial fashion advertisement featuring [a young male model] in the uploaded image, sitting on a minimalist white matte cube. He has a neutral, confident expression and is looking directly at the camera.\n\nAttire & Styling:\nHoodie: A high-quality, [heavyweight forest green (British Racing Green) hoodie]. It features a relaxed fit, a spacious kangaroo pocket, and metal-tipped drawstrings.\nBottoms: Clean, slim-fit white trousers with visible seams.\nFootwear: Stylish low-top sneakers in a color-blocked design of forest green, navy blue, and white, with off-white midsoles and white laces.\nAccessories: Simple silver bands/rings on his fingers.\n\nGraphic Design & Layout:\nTypography: The word [HOODIE] is written in a massive, elegant high-contrast serif font across the top. A small, four-pointed yellow spark icon is centered inside the \"O\". Above this, [K A I R O  P R E M I U M] is printed in a wide-spaced sans-serif font.\nBranding Elements: A dark green diagonal \"caution tape\" style ribbon crosses the bottom third of the frame, with the words [PREMIUM HOODIE] repeating in white uppercase text.\nUI Accents: * A yellow pill-shaped size selector labeled \"S M L XL\" on the left.\nA small thumbnail of the hoodie floating on the mid-left.\nThree circular color swatches (Green, Yellow, Black) on the right side.\nTwo blocks of justified serif body text describing the product's comfort and eco-friendly materials.\nThe URL [www.meigen.ai] in the bottom left corner.\n\nEnvironment & Lighting:\nSetting: A clean, bright, white-on-white minimalist studio cove.\nLighting: Soft, diffused studio lighting creates gentle shadows under the model and the cube, emphasizing the rich texture of the green fabric and the crispness of the white pants.\nColor Palette: Deep forest green, bright white, and golden yellow accents.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2029599397483532714",
      "url": "https://x.com/rovvmut_/status/2029599397483532714",
      "author": "Heisenberg",
      "sourceDate": "2026-03-05",
      "originalModel": "nanobanana",
      "historicalLikes": 194,
      "historicalViews": 5912,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "affiliate-marketing",
      "social-relationship"
    ]
  },
  {
    "id": "vehicle-reference-social-poster",
    "title": "Vehicle Reference Social Poster",
    "description": "Create a social poster using the uploaded vehicle as the principal subject.",
    "category": "Poster Design",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "vehicle",
        "label": "Vehicle Reference",
        "hint": "Upload a clear photo of the vehicle to feature.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Create a 4:5 vertical social poster in ultra high resolution, 8K print quality sharpness. Use the BMW car from the reference image as the main subject and use the background structure/composition from the reference image, but transform it into a BMW themed design. Replace all black tones with a flat high-saturation BMW blue background. Keep the same layout, spacing, visual balance, and poster composition from the reference image.\n\nBackground should use a smooth gradient from slightly lighter electric blue at the top to deep navy blue at the bottom. Add subtle grain texture (2 to 3%) and faint rectangular overlays (2 to 4% opacity). Keep it clean, graphic, premium, and non-realistic. Add a soft contact shadow under the car.\n\nUse the same BMW from the reference image, changing only the paint color to matte frozen blue or deep metallic navy. Keep the original body shape, wheels, stance, and design details from the reference image.\n\nShow the car in a rear 3/4 perspective matching the reference image angle exactly. Use a slightly elevated camera angle. Position the car slightly right of center.\n\nInclude visible carbon roof, aggressive rear diffuser, sharp controlled reflections, and subtle brake details.\n\nKeep composition identical to the reference image:\nTop: branding\nMiddle: giant type\nCenter: car overlapping text\nBottom: editorial block and specs\n\nTypography:\n\nPrimary text: “BMW”\nUltra condensed bold sans serif, tall vertical scaling like the reference poster. Color deep navy or near black. Static text with no distortion. Acts as structural backdrop.\n\nSecondary header: “BMW M4 G82”\nThin font with wide tracking.\n\nLogo area: BMW roundel centered above.\n\nEditorial block:\n\nHeadline: “BMW — Where Driving Becomes Instinct”\n\nBody copy focused on:\n\ndriver connection\n\ncontrol\n\nperformance precision\n\nUse the same boxed editorial layout as the reference image.\n\nBackground faded text: “M4” large scale with 3 to 5% opacity behind the box.\n\nBottom left:\n“ M4 G82”\n\nBottom right specs:\n\n405 kW / 550 PS\n3.4 s\n307 km/h\n\nLighting should be clean studio lighting with sharp but controlled highlights.\n\nColor grading should use deep blues, high contrast, clean blacks.\n\nCamera lens: 50mm, slightly elevated rear 3/4 angle.\n\nMood:\nPerformance.\nPrecision.\nDriver focus.\n\nAdd Bottom-right watermark: harboriis , with small x and Instagram logo",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2048063332624843046",
      "url": "https://x.com/harboriis/status/2048063332624843046",
      "author": "Harboris",
      "sourceDate": "2026-04-25",
      "originalModel": "gptimage",
      "historicalLikes": 70,
      "historicalViews": 1765,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "challenges-journey",
    "relatedContentCategories": [
      "pov-experience",
      "product-story"
    ]
  },
  {
    "id": "character-and-background-composite",
    "title": "Character and Background Composite",
    "description": "Composite an uploaded character over an uploaded background with clear foreground/background control.",
    "category": "Poster Design",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "character",
        "label": "Character Reference",
        "hint": "Upload the character/person image to place in the foreground.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      },
      {
        "id": "background",
        "label": "Background Reference",
        "hint": "Upload the background or scene image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "{\n  \"edit_type\": \"creative_composite_layering\",\n\n  \"source\": {\n    \"_hint\": \"Base logic: Character (Ref 1) superimposed ON TOP OF the Background Image (Ref 2).\",\n    \"mode\": \"EDIT\",\n    \"reference_images\": {\n      \"first\": \"foreground_character_person\",\n      \"second\": \"background_scenery_or_pattern\"\n    },\n    \"preserve_from_first\": {\n      \"same_person_or_group\": true,\n      \"same_faces\": true,\n      \"same_hairstyles\": true,\n      \"same_outfits\": true\n    }\n  },\n\n  \"identity\": {\n    \"keep_identity_consistent\": true,\n    \"expression\": \"bright_engaging_smile_at_camera\"\n  },\n\n  \"camera_effect\": {\n    \"_hint\": \"High-angle selfie style, creating a sense of depth between the hand and face.\",\n    \"perspective\": \"high_angle_shot_looking_down\",\n    \"style\": \"social_media_call_to_action\",\n    \"depth_of_field\": \"focus_on_face_and_pointing_finger\",\n    \"framing\": \"character_centered_with_space_at_top_right\"\n  },\n\n  \"pose\": {\n    \"_hint\": \"Key action: Lying down but actively pointing to the 'Follow' button area (Top Right).\",\n    \"pose_style\": \"lying_down_or_reclining_on_back\",\n    \"face_direction\": \"looking_directly_up_into_lens\",\n    \"hand_gestures\": {\n      \"right_hand_action\": \"pointing_index_finger\",\n      \"target_direction\": \"upper_right_corner_45_degrees\",\n      \"purpose\": \"mimicking_pressing_subscribe_button\",\n      \"arm_position\": \"extended_towards_camera_top_right\"\n    },\n    \"body_language\": \"inviting_and_energetic\",\n    \"style_tags\": [\n      \"kpop_idol_fan_service\",\n      \"influencer_promo_style\",\n      \"dynamic_perspective\"\n    ]\n  },\n\n  \"background_integration\": {\n    \"_hint\": \"The second reference image is the background/floor.\",\n    \"method\": \"full_background_replacement\",\n    \"target_area\": \"entire_canvas_behind_character\",\n    \"content_source\": \"reference_image_second\",\n    \"perspective_match\": \"flat_lay_style\",\n    \"rules\": {\n      \"character_must_be_top_layer\": true,\n      \"leave_space_in_upper_right_for_ui\": true\n    }\n  },\n\n  \"composition\": {\n    \"_hint\": \"Ensure the pointing finger leads the viewer's eye to the top right corner.\",\n    \"visual_flow\": \"diagonal_line_from_face_to_top_right_corner\",\n    \"focal_points\": [\n      \"character_eyes\",\n      \"pointing_finger_tip\"\n    ],\n    \"negative_space\": \"clear_area_at_top_right_45_degrees\"\n  },\n\n  \"constraints\": {\n    \"no_holding_phone_device\": true,\n    \"finger_must_not_be_cropped_out\": true,\n    \"ensure_arm_is_natural_length\": true\n\"3:4\"\n  }\n}",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2013490554466939282",
      "url": "https://x.com/BeautyVerse_Lab/status/2013490554466939282",
      "author": "BeautyVerse",
      "sourceDate": "2026-01-20",
      "originalModel": "nanobanana",
      "historicalLikes": 259,
      "historicalViews": 24239,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "scenic-aesthetic",
    "relatedContentCategories": [
      "howto-outdoor"
    ]
  },
  {
    "id": "typographic-portrait-from-user-photo",
    "title": "Typographic Portrait from User Photo",
    "description": "Build a typographic portrait using the person's uploaded photo as reference.",
    "category": "UI & Graphic",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose identity or appearance should guide the image.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Create a typographic art portrait using the uploaded photo of a person as reference. Display a left-facing side profile portrait. The entire image--including the face. hair. and facial features--must be formed exclusively from repeated white calligraphic text using the words: \"[PUT WHATEVER WORDS YOU WANT HERE]\" The text should follow the natural contours of the face and hair, clearly shaping the person's profile silhouette. Use a deep navy blue background with high contrast The stvle should be clean vector art with sharp edges. Output in high-resolution 8K quality. Do not alter the person's facial identity. No additional colors. no textures. and no watermark. Dimension 4:5",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2022996169698545867",
      "url": "https://x.com/TechieBySA/status/2022996169698545867",
      "author": "TechieSA",
      "sourceDate": "2026-02-15",
      "originalModel": "nanobanana",
      "historicalLikes": 1012,
      "historicalViews": 117790,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-art",
    "relatedContentCategories": [
      "challenges-journey",
      "ai-transformation"
    ]
  },
  {
    "id": "motion-blur-silhouette-photography",
    "title": "Motion Blur Silhouette Photography",
    "description": "Create a dramatic panning photograph with a blurred silhouette, film grain, and glowing atmosphere.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "panning shot of a blurry female silhouette, soft motion blur trailing behind her, gentle film grain, diffused edge lighting, deep red gradient background with glowing haze, soft-focus facial features, smooth atmospheric glow,\n\nslow-shutter cinematic effect",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2026308234420666586",
      "url": "https://x.com/nextstepst/status/2026308234420666586",
      "author": "Next Step ©",
      "sourceDate": "2026-02-24",
      "originalModel": "nanobanana",
      "historicalLikes": 750,
      "historicalViews": 22363,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "mystery-horror",
    "relatedContentCategories": [
      "microdrama",
      "scenic-aesthetic"
    ]
  },
  {
    "id": "transparent-floor-perspective-shot",
    "title": "Transparent Floor Perspective Shot",
    "description": "Create an unusual upward perspective through a transparent floor with people walking above.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "View from under a plane of completely transparent plexiglass. We are looking straight up. Many people are walking on the plexiglass. In the background is a pure blue sky. No buildings visible. No edges or separations in the plexiglass. It’s as if the plexiglass isn’t even there. We are very close to the people. The people are in the process of walking. The people are walking generally from left to right. The soles of their shoes are very close to the foreground.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2008198858405462492",
      "url": "https://x.com/cfryant/status/2008198858405462492",
      "author": "Christopher Fryant",
      "sourceDate": "2026-01-05",
      "originalModel": "nanobanana",
      "historicalLikes": 490,
      "historicalViews": 50575,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "pov-experience",
    "relatedContentCategories": [
      "challenges-journey",
      "scenic-aesthetic"
    ]
  },
  {
    "id": "9-panel-consistent-photoshoot",
    "title": "9-Panel Consistent Photoshoot",
    "description": "Generate a coordinated nine-frame photoshoot with consistent subject, outfit, and lighting.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "9:16 vertical — a 3x3 grid collage (nine images) forming a Korean idol portrait photoshoot series. Each frame features the same young Korean female idol, maintaining 100% consistency in facial features, proportions, hairstyle, and identity across all nine shots.   Natural, ultra-realistic skin texture, no retouching, no smoothing. Clean idol-style minimal makeup, soft glow, subtle imperfections.   Hair: long, voluminous dark hair, slightly tousled, consistent across all frames (natural loose flow, slight movement).  Outfit: cohesive Korean idol photoshoot styling — white shirt + short bottoms (or simple neutral-toned outfit), youthful, clean, slightly casual but styled. Same outfit across all frames.  Setting: minimal studio or simple indoor environment (plain wall, soft window light, clean background). Focus on subject, not environment.  Lighting: soft diffused natural light, gentle highlights, low contrast, slightly airy tones, subtle film-like softness.  Camera style: intimate portrait photography, slightly handheld feel, subtle imperfections (minor grain, slight blur in motion frames, imperfect framing).  Frame breakdown (3x3 grid):  Top row: - Top left: standing naturally, looking slightly away, relaxed expression - Top center: facing camera, casual mid-motion (hair or body slight movement) - Top right: slight side angle, soft gaze, natural candid feel  Middle row: - Center left: looking slightly upward, soft thoughtful expression - Center: close-up portrait, direct eye contact, gentle idol smile - Center right: turning body slightly, mid-motion candid frame  Bottom row: - Bottom left: seated or leaning casually, relaxed posture - Bottom center: back partially turned, looking over shoulder toward camera - Bottom right: standing close to frame, slightly playful or soft expression  Mood: Korean idol photobook / photocard aesthetic, intimate, soft, natural, everyday charm.  Quality: ultra-realistic, 8K detail, subtle analog film grain, natural imperfections, soft dreamy tone",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2046151898621993364",
      "url": "https://x.com/BubbleBrain/status/2046151898621993364",
      "author": "BubbleBrain",
      "sourceDate": "2026-04-20",
      "originalModel": "gptimage",
      "historicalLikes": 441,
      "historicalViews": 38139,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "microdrama",
    "relatedContentCategories": [
      "social-relationship"
    ]
  },
  {
    "id": "gen-z-photo-collage-generator",
    "title": "Gen Z Photo Collage Generator",
    "description": "Create a nine-panel home-party editorial collage with a coherent visual identity.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "3x3 Photo Collage / 9-Panel Grid.\",\n      \"layout\": \"Nine vertical portrait images arranged in a square grid.\",\n      \"consistency\": \"Same subject, same outfit, and same lighting across all 9 panels.\"\n    },\n    \"aesthetic_style\": {\n      \"theme\": \"Gen Z Home Party / 'Maiden Pavilion' Photoshoot.\",\n      \"lighting_technique\": \"Direct On-Camera Flash (Hard Light).\",\n      \"visuals\": \"High contrast, sharp shadows, chaotic fun, vibrant colors against a white background.\"\n    },\n    \"subject_details\": {\n      \"appearance\": \"Young Asian woman, fair skin, long dark wavy hair with volume.\",\n      \"outfit\": \"White floral camisole top, blue denim shorts.\",\n      \"makeup\": \"Heavy pink blush (Igari style), red lips, glitter on cheeks.\"\n    },\n    \"environment_and_props\": {\n      \"background\": \"White wall with taped photos, white bed sheets.\",\n      \"decor\": \"Silver disco balls (various sizes), colorful metallic confetti scattered everywhere, brown teddy bear, pink retro corded phone.\"\n    },\n    \"panel_pose_breakdown\": {\n      \"1_top_left\": \"Lying on stomach (prone), resting chin on crossed arms, looking at camera. Confetti in hair.\",\n      \"2_top_center\": \"Top-down view lying on back, winking one eye, making a peace sign near face. Hair fanned out.\",\n      \"3_top_right\": \"Sitting sideways, knees bent, laughing candidly while throwing a handful of confetti in the air.\",\n      \"4_middle_left\": \"Leaning upper body over a large silver disco ball, looking intensely at the camera.\",\n      \"5_middle_center\": \"Close-up portrait. Hands touching cheeks in a 'surprised' or 'shy' gesture. Confetti stuck to cheeks.\",\n      \"6_middle_right\": \"Lying on back amongst the disco balls, one arm reaching up towards the ceiling/camera.\",\n      \"7_bottom_left\": \"Upside-down perspective (head at bottom of frame), playful expression, hair cascading down.\",\n      \"8_bottom_center\": \"Sitting cross-legged (Lotus position), hugging the brown teddy bear tight, pouting slightly.\",\n      \"9_bottom_right\": \"Sitting up, holding the pink retro telephone receiver to ear, looking sideways as if listening to gossip.\"\n    },\n    \"camera_technical_values\": {\n      \"focal_length\": \"35mm (Versatile environmental portrait lens).\",\n      \"aperture\": \"f/5.6 (Ensures subject and props are in focus).\",\n      \"shutter_speed\": \"1/200s (Flash sync to freeze confetti motion).\",\n      \"iso\": \"ISO 200.\",\n      \"lighting\": \"Hard flash creates a distinct drop shadow behind the subject on the white wall and specular highlights on the disco balls.\"\n    }\n  },\n  \"midjourney_string\": \"3x3 photo grid collage of a cute Asian girl at a home party, wearing white floral top and",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2010083845761314964",
      "url": "https://x.com/IqraSaifiii/status/2010083845761314964",
      "author": "Iqra Saifi",
      "sourceDate": "2026-01-10",
      "originalModel": "nanobanana",
      "historicalLikes": 409,
      "historicalViews": 16262,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "social-relationship",
    "relatedContentCategories": [
      "comedy-meme",
      "relatable-animated",
      "challenges-journey"
    ]
  },
  {
    "id": "fashion-magazine-portrait",
    "title": "Fashion Magazine Portrait",
    "description": "Create a high-fashion magazine pictorial portrait with editorial composition.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A high fashion magazine pictorial of an Alpine-looking woman in her early 20s who stands still, looking at the camera, turning her head in the center, surrounded by a blurry silhouette of people passing by. She has a calm, stoic look on her face and is wearing a black minimalist outfit. The background is clean, bright and slightly abstract, and emphasizes the contrast between motion blur and static appearance. Editing style, film composition, pure art photography, soft magazine texture, high resolution. --ar 4:5",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2020715808939549011",
      "url": "https://x.com/ChillaiKalan__/status/2020715808939549011",
      "author": "K",
      "sourceDate": "2026-02-09",
      "originalModel": "nanobanana",
      "historicalLikes": 391,
      "historicalViews": 13879,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "affiliate-marketing",
      "social-relationship"
    ]
  },
  {
    "id": "monochrome-studio-headshot",
    "title": "Monochrome Studio Headshot",
    "description": "Generate a refined black-and-white studio headshot with natural skin detail.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Ultra-realistic studio portrait of a man, close-up headshot, centered composition, neutral expression, sharp facial details, textured skin, clean grooming, wearing a black turtleneck and dark tailored coat, modern minimalist fashion, monochrome black and white photography style, only the glasses in color (Translucent amber-orange frame and lenses\n), high contrast lighting, soft studio light, cinematic shadows, editorial fashion photography, plain light background, 85mm lens, shallow depth of field, ultra detailed, photorealistic, magazine quality, 8K.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2026214554083242053",
      "url": "https://x.com/Sheldon056/status/2026214554083242053",
      "author": "Duet | AI",
      "sourceDate": "2026-02-24",
      "originalModel": "nanobanana",
      "historicalLikes": 367,
      "historicalViews": 16236,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "social-relationship",
    "relatedContentCategories": [
      "challenges-journey",
      "microdrama"
    ]
  },
  {
    "id": "minimalist-tailored-editorial-portrait",
    "title": "Minimalist Tailored Editorial Portrait",
    "description": "Create a close-up studio portrait with tailored fashion styling and natural skin texture.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A studio-style close-up editorial portrait of a person with strong, well-defined facial features and slightly imperfect, natural skin texture. The subject wears a black tailored turtleneck with sharp, clean lines, layered under a high-collared black jacket in a minimalist contemporary fashion style.The subject wears semi-transparent orange acetate sunglasses — rectangular frames with softly rounded edges, glossy finish, and amber gradient lenses — serving as the only colored element in the image.Color concept: selective color photography — monochrome black-and-white image with only the sunglasses in vivid orange.\nMood is calm and confident, serious expression, direct gaze into the camera.\nLighting is soft frontal studio light with gentle shadows, even skin tones, cinematic contrast, and visible natural skin texture. Shot on a professional portrait camera, f/2.0, ISO 100, 1/125s. High resolution, ultra-sharp focus on the face.\n\nStyle: editorial luxury fashion portrait, photorealistic, professional studio photography, no illustration, no painterly effects.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2018707915008618763",
      "url": "https://x.com/weiinberg/status/2018707915008618763",
      "author": "Weinberg",
      "sourceDate": "2026-02-03",
      "originalModel": "nanobanana",
      "historicalLikes": 247,
      "historicalViews": 12322,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "affiliate-marketing",
      "microdrama"
    ]
  },
  {
    "id": "multi-expression-portrait-grid",
    "title": "Multi-Expression Portrait Grid",
    "description": "Create a polished multi-expression portrait grid with consistent panel spacing and styling.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Panels are NOT edge-to-edge\nVisible thin white spacing between panels Subtle outer white margin around the entire grid clean modern UI-style layout\nSlight rounded corners on each tile\nPanel 1 — Joyful / Celebratory (Yellow) Bright yellow gradient background\nArms raised\nEyes closed\nBig open laugh\nEnergetic posture\nPanel 2 — Shocked (Blue)\nBlue gradient background\nHands on cheeks\nWide eyes\nOpen mouth\nRaised brows\nPanel 3 — Serious / Stern (Red)\nRed background\nArms crossed\nFurrowed brows\nNeutral tight lips\nWearing dark hoodie\nPanel 4 — Affectionate (Pink)\nSoft pink gradient\nHolding small brown puppy\nGentle smile\nCozy knit sweater\nPanel 5 — Confident / Sassy (Purple)\nPurple gradient background\nOne hand on hip\nSlight smirk\nGraphic t-shirt\nRelaxed stance\nPanel 6 — Friendly / Casual Approval (Green)\nGreen gradient background\nWearing cap + denim jacket\nThumbs-up\nRelaxed smile\nPanel 7 — Sad / Emotional (Gray)\nGray gradient background\nSlight downward gaze\nEyebrows slightly raised in center\nLips slightly curved downward",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2029370003485802945",
      "url": "https://x.com/Kashberg_0/status/2029370003485802945",
      "author": "Kashberg",
      "sourceDate": "2026-03-05",
      "originalModel": "nanobanana",
      "historicalLikes": 240,
      "historicalViews": 9371,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "comedy-meme",
    "relatedContentCategories": [
      "microdrama",
      "social-relationship"
    ]
  },
  {
    "id": "extreme-wide-angle-portrait",
    "title": "Extreme Wide-Angle Portrait",
    "description": "Create an expressive low-angle ultra-wide portrait with strong foreground perspective.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Ultra wide-angle low-angle portrait shot from ground perspective, young woman leaning over camera, hands reaching toward lens creating foreground distortion, bright midday sun with strong lens flare, clear blue sky background, wind-blown messy hair glowing in backlight, soft freckles and natural skin texture, wearing cozy cream knit sweater and mustard wide-leg pants, cinematic lighting, shallow depth of field, high detail, 35mm fisheye look, vibrant colors, fashion editorial style",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2044411171433075106",
      "url": "https://x.com/Sairah_0/status/2044411171433075106",
      "author": "Sairah",
      "sourceDate": "2026-04-15",
      "originalModel": "nanobanana",
      "historicalLikes": 195,
      "historicalViews": 5728,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "challenges-journey",
    "relatedContentCategories": [
      "pov-experience",
      "howto-survival",
      "howto-outdoor"
    ]
  },
  {
    "id": "rainy-window-cinematic-photography",
    "title": "Rainy Window Cinematic Photography",
    "description": "Create a moody cinematic café portrait through a rain-covered window.",
    "category": "Photography",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Person / Face Reference",
        "hint": "Upload a clear photo of the person whose face, identity, or styling should anchor the generated photograph.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A cinematic, moody photograph of a young woman sitting inside a café at night, seen through a rain-covered window. Raindrops and condensation blur the glass, creating a dreamy, nostalgic atmosphere. She has soft features, dark hair with bangs, and is holding a small white ceramic mug close to her face, sipping a warm drink. Warm interior light contrasts with cool teal and blue city lights outside. Shallow depth of field, soft focus, film grain, muted colors, melancholic mood, intimate composition, reflective glass, bokeh lights in the background, realistic photography, 35mm film look, low light, cinematic color grading.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2015378809508503595",
      "url": "https://x.com/oggii_0/status/2015378809508503595",
      "author": "Oogie",
      "sourceDate": "2026-01-25",
      "originalModel": "nanobanana",
      "historicalLikes": 191,
      "historicalViews": 6186,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "scenic-aesthetic",
    "relatedContentCategories": [
      "microdrama",
      "mystery-horror"
    ]
  },
  {
    "id": "3d-country-travel-guide",
    "title": "3D Country Travel Guide",
    "description": "Create a raised 3D terrain map travel-guide infographic for a chosen country.",
    "category": "Illustration & 3D",
    "inputMode": "image_optional",
    "inputSlots": [
      {
        "id": "scene",
        "label": "Landmark / Map / World Reference",
        "hint": "Optional: upload a landmark photo, map sketch, or architectural moodboard to guide the 3D world/map.",
        "required": false,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A hyper-realistic 3D travel guide infographic poster for [COUNTRY]. The country shape is rendered as a raised, textured terrain map floating on a clean light gray surface. Iconic landmarks are placed as miniature 3D sculpted models at their correct geographic locations across the map — each one highly detailed and photorealistic. Roads or railway lines connect key cities as white paths across the terrain. Around the map, floating 3D decorative props related to travel are scattered: a vintage leather suitcase with travel stickers, a compass rose, crystal heart charms, and a postage stamp seal reading “Travel to COUNTRY.” The national flag of [COUNTRY] is shown as a small realistic folded flag in the upper right corner. Each major city has a bold black label on the map, and beside the map, each city has a neat checklist of its top attractions in clean sans-serif typography. A large bold title at the top reads: “TRAVEL GUIDE TO “COUNTRY”” in black uppercase typography with the word [COUNTRY] in heavy bold. The overall aesthetic is premium editorial travel content — soft studio lighting, photorealistic 3D render, white/light gray background, clean layout.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2043047413770809708",
      "url": "https://x.com/TechieBySA/status/2043047413770809708",
      "author": "TechieSA",
      "sourceDate": "2026-04-11",
      "originalModel": "nanobanana",
      "historicalLikes": 3725,
      "historicalViews": 297076,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-outdoor",
    "relatedContentCategories": [
      "time-travel",
      "scenic-aesthetic",
      "challenges-journey",
      "howto-survival"
    ]
  },
  {
    "id": "minimalist-black-white-illustration",
    "title": "Minimalist Black & White Illustration",
    "description": "Generate a clean monochrome editorial illustration of a chosen subject and action.",
    "category": "Illustration & 3D",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Subject / Person Reference",
        "hint": "Upload a clear photo of the person or subject to transform into the target illustration, figurine, or poster.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A simple black-and-white illustration of a [subject] in [outfit], [doing action], with a [facial expression] expression, in a Notion-style minimalist editorial aesthetic, clean line art, flat monochrome design, simple shapes, subtle hand-drawn feel, minimal detail, expressive posture, clean white background, neat modern layout, soft playful character style",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2043284009116160473",
      "url": "https://x.com/azed_ai/status/2043284009116160473",
      "author": "Amira Zairi",
      "sourceDate": "2026-04-12",
      "originalModel": "nanobanana",
      "historicalLikes": 1353,
      "historicalViews": 204361,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-art",
    "relatedContentCategories": [
      "stickman",
      "educational-facts",
      "howto-science"
    ]
  },
  {
    "id": "fictional-world-3d-map-generator",
    "title": "Fictional World 3D Map Generator",
    "description": "Create a 3D world-guide infographic for a fictional universe or show.",
    "category": "Illustration & 3D",
    "inputMode": "image_optional",
    "inputSlots": [
      {
        "id": "scene",
        "label": "Landmark / Map / World Reference",
        "hint": "Optional: upload a landmark photo, map sketch, or architectural moodboard to guide the 3D world/map.",
        "required": false,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A hyper-realistic 3D world guide infographic poster for [SHOW]. The fictional world of [SHOW] is rendered as a raised, textured terrain map floating on a clean light gray surface — the map shape and landscape must reflect the actual geography and visual aesthetic of [SHOW] (fantasy kingdoms, post-apocalyptic cities, island archipelagos, ninja villages etc). Iconic locations from [SHOW] are placed as miniature 3D sculpted models at their correct canonical positions across the map — each one highly detailed, photorealistic and instantly recognizable to fans. Roads or paths connect key locations as white lines across the terrain. Around the map, floating 3D decorative props and iconic items from [SHOW] are scattered on the light gray surface. The official logo of [SHOW] is shown in the upper right corner. Each major location has a bold black label on the map, and beside the map, each location has a neat checklist of its most iconic characters or moments associated with that place, in clean sans-serif typography. A large bold title at the top reads: “THE WORLD OF SHOW” in black uppercase typography with [SHOW] in heavy bold. The overall aesthetic is premium editorial — soft studio lighting, photorealistic 3D render, white/light gray background, clean layout, 4:5 aspect ratio.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2045107949639455223",
      "url": "https://x.com/TechieBySA/status/2045107949639455223",
      "author": "TechieSA",
      "sourceDate": "2026-04-17",
      "originalModel": "nanobanana",
      "historicalLikes": 1180,
      "historicalViews": 76877,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "fantasy-mythology",
    "relatedContentCategories": [
      "what-if"
    ]
  },
  {
    "id": "giant-fountain-pen-fantasy-artwork",
    "title": "Giant Fountain Pen Fantasy Artwork",
    "description": "Create a surreal giant fountain-pen artwork with an imaginative scene emerging from ink.",
    "category": "Illustration & 3D",
    "inputMode": "image_optional",
    "inputSlots": [
      {
        "id": "scene",
        "label": "Landmark / Map / World Reference",
        "hint": "Optional: upload a landmark photo, map sketch, or architectural moodboard to guide the 3D world/map.",
        "required": false,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A colossal hand gripping an enormous vintage fountain pen, captured in vertical portrait format (9:16), writing on endless textured paper that fills the frame. Where the ink flows, the story of [BOOK_NAME] bursts into vivid life — [iconic characters, key objects, and signature scenes from [BOOK_NAME] emerging as tiny miniature figures on the paper, each no larger than a fingernail, ultra-miniature scale]. The miniature world cascades downward across the page as the pen moves, characters frozen mid-story, ink still wet at the edges where they emerge. Extreme close-up of the enormous pen nib touching paper, ink bleeding into fiber, fingertips with visible skin texture. Warm amber and soft golden light raking across the paper surface, deep shadows, cinematic depth of field, magical realism, hyper-detailed, photorealistic, 8K, --ar 9:16",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2028390369902174550",
      "url": "https://x.com/0x00_Krypt/status/2028390369902174550",
      "author": "两斤",
      "sourceDate": "2026-03-02",
      "originalModel": "nanobanana",
      "historicalLikes": 861,
      "historicalViews": 31057,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "miniature-giant",
    "relatedContentCategories": [
      "fantasy-mythology"
    ]
  },
  {
    "id": "3d-plush-character-generator",
    "title": "3D Plush Character Generator",
    "description": "Create a detailed soft-toy character with expressive proportions and plush materials.",
    "category": "Illustration & 3D",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "character",
        "label": "Character / Subject Reference",
        "hint": "Upload a photo of the person, character, or creature to convert into a 3D plush toy.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Ultra-detailed 3D plush cartoon character, inspired by classic animated TV style, standing in center frame, full body visible. Character designed as a soft toy with realistic fluffy fur texture, smooth rounded shapes, vibrant saturated colors, big expressive eyes, cute proportions, Using the image of [Doraemon's] character, [Nobita carries Doraemon on his back].\n\nHigh-resolution Pixar-style 3D rendering, soft studio lighting, subtle rim light, clean gradient background (blue tone), cinematic lighting, depth of field, highly detailed fur strands, soft shadows under feet, glossy nose, toy-like material, ultra sharp 8K render.\n\nCentered composition, minimal background, character facing camera, symmetrical pose, adorable expression.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2029730855908954544",
      "url": "https://x.com/ChillaiKalan__/status/2029730855908954544",
      "author": "K",
      "sourceDate": "2026-03-06",
      "originalModel": "nanobanana",
      "historicalLikes": 540,
      "historicalViews": 22926,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "kids-animation",
    "relatedContentCategories": [
      "fantasy-mythology",
      "animal-pet"
    ]
  },
  {
    "id": "anthropomorphic-streetwear-pet",
    "title": "Anthropomorphic Streetwear Pet",
    "description": "Create a full-body 3D animal character in contemporary streetwear.",
    "category": "Illustration & 3D",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "pet",
        "label": "Pet / Animal Reference",
        "hint": "Upload a clear photo of your pet or animal (dog, cat, rabbit, etc.) to style in 3D streetwear.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Full-body 3D stylized anthropomorphic cartoon dog character wearing modern streetwear, oversized neon green hoodie, cargo pants, chunky sneakers, reflective sunglasses, silver chain necklace. Confident relaxed pose with hands in pockets. Minimal studio background in solid lime green. Soft studio lighting, smooth shadows, high detail fabric texture, Pixar-quality 3D render, ultra-clean composition, centered framing, fashion editorial character design, 8K resolution.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2022179786580537521",
      "url": "https://x.com/Taaruk_/status/2022179786580537521",
      "author": "Taaruk",
      "sourceDate": "2026-02-13",
      "originalModel": "nanobanana",
      "historicalLikes": 517,
      "historicalViews": 64831,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "animal-pet",
    "relatedContentCategories": [
      "comedy-meme",
      "relatable-animated",
      "kids-animation"
    ]
  },
  {
    "id": "notebook-breakout-3d-illusion",
    "title": "Notebook Breakout 3D Illusion",
    "description": "Create a playful 3D illusion of a character emerging from a notebook page.",
    "category": "Illustration & 3D",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Subject / Person Reference",
        "hint": "Upload a clear photo of the person or subject to transform into the target illustration, figurine, or poster.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A creative 3D illusion artwork of a cute young girl stepping out of a spiral notebook page placed on a wooden desk. The notebook has lined paper with handwritten text at the top. The girl looks semi-realistic 3D cartoon style, soft wavy brown hair, natural makeup, sweet smile, wearing a pastel crop top and high-waisted light grey jeans with white sneakers. Her lower body appears sketched in pencil on the notebook while the upper body looks realistic and popping out of the page.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2028389324677611935",
      "url": "https://x.com/oggii_0/status/2028389324677611935",
      "author": "Oogie",
      "sourceDate": "2026-03-02",
      "originalModel": "nanobanana",
      "historicalLikes": 443,
      "historicalViews": 15343,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-art",
    "relatedContentCategories": [
      "stickman",
      "ai-transformation",
      "miniature-giant",
      "howto-diy"
    ]
  },
  {
    "id": "brand-logo-sculpture-studio",
    "title": "Brand Logo Sculpture Studio",
    "description": "Ubah logo menjadi visual tiga dimensi dengan pilihan material es, awan, busa sabun, atau monumen patung.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "logo",
        "label": "Brand Logo / Mark Reference",
        "hint": "Upload a clean brand logo, monogram, or icon (PNG/JPG/WEBP with clear contrast).",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "[BRAND NAME]: Enter the brand name here.\nGoal: Generate a hyper-realistic studio photograph where the stylized logo icon of [BRAND NAME] is a physical 3D ice sculpture lying directly on a snowy surface.\nConstraint: NO TEXT inside or immediately near the central ice icon. Only the bottom signature. Light, airy background.\n\n1. THE CENTRAL ICE ARTIFACT\n- Main Subject: A large, 3D volumetric sculpture in the exact shape of the [BRAND NAME] logo icon.\n- Material: Crafted from high-purity crystalline ice with intricate internal textures, frost needles, and frozen air bubbles.\n- Details: The surface of the ice logo is covered with small, realistic water droplets and light condensation.\n- Perspective: The logo is positioned at a 3/4 angle, lying horizontally on the snow to show its depth and thickness.\n\n2. ENVIRONMENT & LAYOUT\n- View: Eye-level macro perspective, 3/4 view.\n- Surface: The logo is resting on a field of crisp, detailed, white powdery snow.\n- Background: A flawless, uniform, very light pale blue and white gradient background (much lighter than the original).\n- Shadow: A soft, realistic shadow is cast on the snow directly beneath the ice icon to ground it.\n\n3. BOTTOM BRAND SIGNATURE (CRITICAL)\n- Placement: A clean horizontal signature block centered at the bottom of the frame, far below the ice artifact.\n- Elements: A tiny, flat, minimalist black version of the [BRAND NAME] logo icon on the left.\n- Text: The word \"[BRAND NAME]\" in a clean, bold, black sans-serif typeface immediately to the right of the tiny logo.\n- Scale: The signature is very small and subtle compared to the main ice sculpture.\n\n4. AESTHETIC\n- Premium product photography, cold and crisp atmosphere, hyper-realistic 8k resolution, cinematic lighting, ultra-detailed textures.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2033619671522345426",
      "url": "https://x.com/AmirMushich/status/2033619671522345426",
      "author": "AmirMušić",
      "sourceDate": "2026-03-16",
      "originalModel": "nanobanana",
      "historicalLikes": 432,
      "historicalViews": 20734,
      "license": "CC BY 4.0",
      "modified": true
    },
    "variants": [
      {
        "id": "ice",
        "labelId": "Patung Logo dari Es",
        "labelEn": "Ice Logo Sculpture",
        "promptTemplate": "[BRAND NAME]: Enter the brand name here.\nGoal: Generate a hyper-realistic studio photograph where the stylized logo icon of [BRAND NAME] is a physical 3D ice sculpture lying directly on a snowy surface.\nConstraint: NO TEXT inside or immediately near the central ice icon. Only the bottom signature. Light, airy background.\n\n1. THE CENTRAL ICE ARTIFACT\n- Main Subject: A large, 3D volumetric sculpture in the exact shape of the [BRAND NAME] logo icon.\n- Material: Crafted from high-purity crystalline ice with intricate internal textures, frost needles, and frozen air bubbles.\n- Details: The surface of the ice logo is covered with small, realistic water droplets and light condensation.\n- Perspective: The logo is positioned at a 3/4 angle, lying horizontally on the snow to show its depth and thickness.\n\n2. ENVIRONMENT & LAYOUT\n- View: Eye-level macro perspective, 3/4 view.\n- Surface: The logo is resting on a field of crisp, detailed, white powdery snow.\n- Background: A flawless, uniform, very light pale blue and white gradient background (much lighter than the original).\n- Shadow: A soft, realistic shadow is cast on the snow directly beneath the ice icon to ground it.\n\n3. BOTTOM BRAND SIGNATURE (CRITICAL)\n- Placement: A clean horizontal signature block centered at the bottom of the frame, far below the ice artifact.\n- Elements: A tiny, flat, minimalist black version of the [BRAND NAME] logo icon on the left.\n- Text: The word \"[BRAND NAME]\" in a clean, bold, black sans-serif typeface immediately to the right of the tiny logo.\n- Scale: The signature is very small and subtle compared to the main ice sculpture.\n\n4. AESTHETIC\n- Premium product photography, cold and crisp atmosphere, hyper-realistic 8k resolution, cinematic lighting, ultra-detailed textures.",
        "source": {
          "repository": "https://github.com/jau123/nanobanana-trending-prompts",
          "sourceFile": "prompts/prompts.json",
          "sourceId": "2033619671522345426",
          "url": "https://x.com/AmirMushich/status/2033619671522345426",
          "author": "AmirMušić",
          "sourceDate": "2026-03-16",
          "originalModel": "nanobanana",
          "historicalLikes": 432,
          "historicalViews": 20734,
          "license": "CC BY 4.0",
          "modified": true
        }
      },
      {
        "id": "cloud",
        "labelId": "Logo Berbentuk Awan",
        "labelEn": "Cloud-Shaped Logo",
        "promptTemplate": "[BRAND NAME]: The name of the brand.\nGoal: Generate a single, minimalist, and surreal image where a cloud is shaped like the brand's logo.\n\n1. THE LOGO CLOUD\n- **Subject**: A massive, photorealistic cumulus cloud in the exact geometric shape of the [BRAND NAME] logo.\n- **Texture**: Puffy, soft, and voluminous with natural sunlight illuminating the edges.\n- **Volume**: 3D sculptural appearance with realistic shadows within the cloud folds to show depth.\n\n2. ENVIRONMENT & BACKGROUND\n- **Sky**: A vast, clear, vibrant blue summer sky.\n- **Secondary Elements**: A few small, wispy, natural clouds scattered far in the background to enhance the sense of scale and realism.\n- **Lighting**: Bright, direct daylight coming from the side to create high-contrast highlights and shadows.\n\n3. INTEGRATED BRANDING\n- **Text**: The word \"[BRAND NAME]\" written in a clean, bold white sans-serif font.\n- **Icon**: A small, flat white version of the brand's logo placed next to the text.\n- **Positioning**: The branding (text + logo) is centered at the bottom of the frame, acting as a subtle anchor to the giant cloud above.\n\n4. STYLE\n- Surrealist photography, ultra-minimalist composition, high resolution, 8k, cinematic look, clean and airy vibe.",
        "source": {
          "repository": "https://github.com/jau123/nanobanana-trending-prompts",
          "sourceFile": "prompts/prompts.json",
          "sourceId": "2032908105994961090",
          "url": "https://x.com/AmirMushich/status/2032908105994961090",
          "author": "AmirMušić",
          "sourceDate": "2026-03-14",
          "originalModel": "nanobanana",
          "historicalLikes": 3347,
          "historicalViews": 151470,
          "license": "CC BY 4.0",
          "modified": true
        }
      },
      {
        "id": "soap",
        "labelId": "Patung Logo Busa Sabun",
        "labelEn": "Soap-Foam Logo Sculpture",
        "promptTemplate": "Create a soap foam sculpture in the exact shape of the uploaded logo, made entirely of white soap bubbles and foam with realistic bubble textures. Place it on wet bathroom tiles in the brand’s signature color (match the color from the uploaded logo). Top-down view, centered composition. The tiles should be glossy and wet with water droplets scattered across the surface. Add smaller foam bubbles and soap suds around the main logo shape. Grout lines visible between tiles. Additional small foam shapes in corners. Product photography style, clean and vibrant lighting.",
        "source": {
          "repository": "https://github.com/jau123/nanobanana-trending-prompts",
          "sourceFile": "prompts/prompts.json",
          "sourceId": "2009722852010852444",
          "url": "https://x.com/TechieBySA/status/2009722852010852444",
          "author": "TechieSA",
          "sourceDate": "2026-01-09",
          "originalModel": "nanobanana",
          "historicalLikes": 191,
          "historicalViews": 8615,
          "license": "CC BY 4.0",
          "modified": true
        }
      },
      {
        "id": "monument",
        "labelId": "Patung Logo Monumental",
        "labelEn": "Monumental Logo Sculpture",
        "promptTemplate": "Act as a High-End Product Photographer and CGI Artist.\n\nPHASE 1: SUBJECT & LOGIC\nGenerate a massive, perfectly centered, three-dimensional physical sculpture of the official, unaltered corporate logo for [BRAND NAME]. The sculpture must strictly adhere to the brand’s precise logo geometry and proportions (1:1 from brandbook). The sculpture is suspended in mid-air. Autonomously identify the exact official shape and structure of the [BRAND NAME] logo and render it as a single, flawless glass object without any modifications.\nPHASE 2: MATERIALITY (GLASS)\nThe entire logo is made of hyper-realistic, optical-grade crystal glass (not water, not gel). The material is solid, colorless, and boasts high clarity with a high refractive index. It must look heavy and монолитное (monolithic). The glass structure contains subtle, photorealistic microscopic flaws: fine polished scratches on the surface and minor internal inclusions (dust particles/seed bubbles, very few) to avoid “CGI plastic.” The edges must be precision-beveled and fire-polished.\n\nPHASE 3: ENVIRONMENT & CAUSTICS\nThe logo is suspended against a strictly clean, bright blue sky with sparse, naturally defined white cumulus clouds. NO land, NO trees, NO palms. The background is purely atmospheric. The focus is entirely on the glass logo. Critically render hyper-realistic, complex glass caustics: intense, sharp patterns of focused light and color (refractions of the blue sky) cast inside and onto the surface of the glass form due to the sunlight passing through it.\n\nTECH SPECS\nRendered with Arnold or Octane. Phase One XF, 120mm Macro lens. Aperture f/5.6 for sharp depth across the entire glass sculpture. Intense, direct sunlight (hard lighting) to maximize caustics. Global illumination, ray-traced refractions (double-sided geometry), and chromatic aberration emulation (subtle) for optical realism. Fine grain film emulation (Fujifilm Velvia 50).",
        "source": {
          "repository": "https://github.com/jau123/nanobanana-trending-prompts",
          "sourceFile": "prompts/prompts.json",
          "sourceId": "2043027627640799569",
          "url": "https://x.com/AmirMushich/status/2043027627640799569",
          "author": "AmirMušić",
          "sourceDate": "2026-04-11",
          "originalModel": "nanobanana",
          "historicalLikes": 3214,
          "historicalViews": 166409,
          "license": "CC BY 4.0",
          "modified": true
        }
      }
    ],
    "sources": [
      {
        "repository": "https://github.com/jau123/nanobanana-trending-prompts",
        "sourceFile": "prompts/prompts.json",
        "sourceId": "2033619671522345426",
        "url": "https://x.com/AmirMushich/status/2033619671522345426",
        "author": "AmirMušić",
        "sourceDate": "2026-03-16",
        "originalModel": "nanobanana",
        "historicalLikes": 432,
        "historicalViews": 20734,
        "license": "CC BY 4.0",
        "modified": true
      },
      {
        "repository": "https://github.com/jau123/nanobanana-trending-prompts",
        "sourceFile": "prompts/prompts.json",
        "sourceId": "2032908105994961090",
        "url": "https://x.com/AmirMushich/status/2032908105994961090",
        "author": "AmirMušić",
        "sourceDate": "2026-03-14",
        "originalModel": "nanobanana",
        "historicalLikes": 3347,
        "historicalViews": 151470,
        "license": "CC BY 4.0",
        "modified": true
      },
      {
        "repository": "https://github.com/jau123/nanobanana-trending-prompts",
        "sourceFile": "prompts/prompts.json",
        "sourceId": "2009722852010852444",
        "url": "https://x.com/TechieBySA/status/2009722852010852444",
        "author": "TechieSA",
        "sourceDate": "2026-01-09",
        "originalModel": "nanobanana",
        "historicalLikes": 191,
        "historicalViews": 8615,
        "license": "CC BY 4.0",
        "modified": true
      },
      {
        "repository": "https://github.com/jau123/nanobanana-trending-prompts",
        "sourceFile": "prompts/prompts.json",
        "sourceId": "2043027627640799569",
        "url": "https://x.com/AmirMushich/status/2043027627640799569",
        "author": "AmirMušić",
        "sourceDate": "2026-04-11",
        "originalModel": "nanobanana",
        "historicalLikes": 3214,
        "historicalViews": 166409,
        "license": "CC BY 4.0",
        "modified": true
      }
    ],
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "affiliate-marketing",
      "ai-transformation",
      "satisfying-restoration"
    ]
  },
  {
    "id": "3d-translucent-anatomy-visualization",
    "title": "3D Translucent Anatomy Visualization",
    "description": "Create a conceptual translucent 3D anatomical object with clean studio lighting.",
    "category": "Illustration & 3D",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "object",
        "label": "Object / Device Reference",
        "hint": "Upload a clear photo of the physical object, gadget, hardware, or item to visualize.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A hyper-realistic 3D anatomical human [organ] made from semi-translucent frosted polycarbonate with a milky matte finish, softly diffusing light. Industrial injection-molded detailing, subtle micro-texture, and rounded edges with precision seams. Inside, intricate mechanical components replace organic tissue, micro gears, pistons, circuitry, and engineered chambers visible but softly blurred through the shell. A subtle white Apple logo is naturally embedded on the surface, minimal and not overly obvious. Soft diffused studio lighting, realistic plastic refraction, subtle shadow beneath, centered composition, pure white background, ultra-detailed futuristic biomechanical render, 1:1 aspect ratio.\n\n",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2033543326444720272",
      "url": "https://x.com/azed_ai/status/2033543326444720272",
      "author": "Amira Zairi",
      "sourceDate": "2026-03-16",
      "originalModel": "nanobanana",
      "historicalLikes": 329,
      "historicalViews": 24946,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-science",
    "relatedContentCategories": [
      "educational-facts"
    ]
  },
  {
    "id": "bobblehead-collectible-character",
    "title": "Bobblehead Collectible Character",
    "description": "Create a detailed bobblehead collectible figurine from a user-described subject.",
    "category": "Illustration & 3D",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Subject / Person Reference",
        "hint": "Upload a clear photo of the person or subject to transform into the target illustration, figurine, or poster.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Highly detailed caricature figurine of [SUBJECT] as a cute but intense bobblehead-style collectible statue, exaggerated oversized head with hyper-realistic facial features, deep wrinkles, fierce intense expression, slightly open mouth showing teeth, sitting relaxed in a vintage armchair, wearing [OUTFIT], dramatic colorful studio lighting, [BACKGROUND], modern collectible toy photography style, sharp focus, cinematic depth of field, extremely intricate sculpting details, realistic skin texture, professional product photography, 8k quality",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2021519254151942239",
      "url": "https://x.com/ShamsAmin56/status/2021519254151942239",
      "author": "Shams",
      "sourceDate": "2026-02-11",
      "originalModel": "nanobanana",
      "historicalLikes": 280,
      "historicalViews": 8666,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "comedy-meme",
    "relatedContentCategories": [
      "relatable-animated",
      "kids-animation",
      "miniature-giant"
    ]
  },
  {
    "id": "brand-semantic-editorial-campaign",
    "title": "Brand Semantic Editorial Campaign",
    "description": "Create a brand-led editorial visual using semantic motifs and deliberate layering.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "[BRAND NAME]. Act as a World-Class Editorial Designer.\n\nPHASE 1: DYNAMIC SUBJECT LOGIC.\n\n- Subject Selection: Autonomously analyze [BRAND NAME].\n\n- Layering (The Sandwich Effect): Interweave the subject with background shapes. Some parts of the car/person must be hidden behind geometric blocks, while other parts (wheels, limbs, props) must overlap them to create 3D depth.\n\nPHASE 2: GRID & GEOMETRY.\n\n- Layout: A clean 2x2 grid composition. \n\n- Overlays: Superimpose large, bold geometric arcs and circles over the grid. \n\n- Visual Balance: Place one iconic product prop (e.g., a floating key fob for cars or a ball for sports) in a separate quadrant to balance the subject.\n\nPHASE 3: SOPHISTICATED MUTED PALETTE.\n\n- Color Direction: DO NOT use aggressive neon or oversaturated colors.\n\n- Palette: Identify the core colors of [BRAND NAME] and shift them to a \"Sophisticated Muted\" spectrum. \n\n- Tones: Use desaturated, earthy, or \"dusty\" versions of the brand colors (e.g., instead of hot pink, use dusty rose; instead of bright mint, use sage green; instead of royal blue, use slate blue). \n\n- Finish: Matte, flat color blocks with zero gradients.\n\nPHASE 4: PHOTOGRAPHY & LIGHTING.\n\n- Subject Style: High-end commercial studio photography.\n\n- Lighting: Soft, diffused studio lighting with gentle highlights. No harsh shadows.\n\n- Integration: The subject must feel physically embedded into the graphic grid.\n\nPHASE 5: MINIMALIST BRANDING.\n\n- Logo: Place a clean, single-color [BRAND NAME] logo in the center of one background block. No taglines, just the iconic symbol.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2028115571724660920",
      "url": "https://x.com/AmirMushich/status/2028115571724660920",
      "author": "AmirMušić",
      "sourceDate": "2026-03-01",
      "originalModel": "nanobanana",
      "historicalLikes": 2597,
      "historicalViews": 151515,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "affiliate-marketing",
      "educational-facts"
    ]
  },
  {
    "id": "integrated-brand-campaign-visual",
    "title": "Integrated Brand Campaign Visual",
    "description": "Create an integrated 2D-and-3D brand campaign visual with clear messaging hierarchy.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "[BRAND NAME] | [HEADLINE] | [SUB-TEXT] | [CTA]. Act as a Senior Art Director.\n\nPHASE 1: INTEGRATED COMPOSITION & OVERLAP.\n- Layout: Seamless fusion of 2D graphics and 3D photography.\n- Overlap Logic: The subject and their primary \"Product Prop\" (e.g., a car, a device) must physically overlap the graphic panel to break the \"wall\" between design and photo.\n- Unity: Geometric shapes from the graphic side must bleed into the photographic sky area.\n\nPHASE 2: BRAND & CATEGORY SIMULATION.\nAutonomously analyze the [BRAND NAME] and its industry category:\n- INDUSTRY CONTEXT: \n  * If Automotive: Include the vehicle and a person interacting with it.\n  * If Tech: Include flagship devices/gadgets.\n  * If Fashion/Lifestyle: Focus on editorial poses and premium accessories.\n- SHAPE SIMULATION: Match shapes to brand identity (e.g., Sharp/Speed for Auto, Minimalist/Grid for Tech).\n- COLOR SIMULATION: Use the brand's primary signature hue for both the graphic pattern and the subject's outfit/accents.\n\nPHASE 3: TYPOGRAPHY & CUSTOM CONTENT.\n- Headline: Display \"[HEADLINE]\" in a bold, modern Sans-Serif font. (If [HEADLINE] is empty, generate a high-energy slogan for [BRAND NAME]).\n- Sub-headline: Display \"[SUB-TEXT]\" below the headline.\n- Button: Create a minimalist pill-shaped CTA button with the text: \"[CTA]\".\n- Interaction: Text layers should have 3D depth, sitting partially behind the subject or product prop.\n\nPHASE 4: PHOTOGRAPHY & SUBJECT.\n- Perspective: Extreme low-angle (worm’s eye view) looking up.\n- Subject: A diverse persona reflecting the brand's audience.\n- Environment: Massive, clear blue sky as the backdrop.\n- Visual Link: Subject's styling must incorporate the Brand's primary color.\n\nPHASE 5: FINAL VISUAL STYLE.\nHigh-end commercial aesthetic. Crisp, saturated, professional fusion of flat vector art and realistic photography.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2026316195977146728",
      "url": "https://x.com/AmirMushich/status/2026316195977146728",
      "author": "AmirMušić",
      "sourceDate": "2026-02-24",
      "originalModel": "nanobanana",
      "historicalLikes": 2319,
      "historicalViews": 180061,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "affiliate-marketing",
      "ai-transformation"
    ]
  },
  {
    "id": "low-angle-hero-product-campaign",
    "title": "Low-Angle Hero Product Campaign",
    "description": "Create a fashion campaign image with a product presented close to the camera.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Low-angle fashion campaign photograph of a confident model holding a large [product name] very close to the camera, exaggerated perspective with the hand and product dominating the foreground, full-body pose visible in the background, wide stance, dynamic posture, clean pure white studio background, high-key lighting, sharp focus on product, slight depth of field on the model, bold colorful outfit with strong contrast tones, modern beauty advertising aesthetic, ultra-clean composition, commercial studio photography, glossy packaging detail visible, crisp shadows",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2048748266293190833",
      "url": "https://x.com/azed_ai/status/2048748266293190833",
      "author": "Amira Zairi",
      "sourceDate": "2026-04-27",
      "originalModel": "gptimage",
      "historicalLikes": 1730,
      "historicalViews": 66346,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "affiliate-marketing",
    "relatedContentCategories": [
      "product-story",
      "challenges-journey"
    ]
  },
  {
    "id": "typography-mask-brand-poster",
    "title": "Typography Mask Brand Poster",
    "description": "Create a bold typographic brand poster using the brand name as a visual mask.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "[BRAND NAME]. Act as a Senior Editorial Designer and Typographer.\n\nPHASE 1: TYPOGRAPHIC MASK (THE \"WINDOW\" EFFECT).\n\n- Core Element: Use the most iconic slogan or the name of [BRAND NAME] as a massive, ultra-bold, heavy sans-serif typographic mask.\n\n- Layout: The letters must be giant, filling the entire vertical frame from edge to edge with tight kerning.\n\n- Concept: The text acts as a \"cut-out\" window. The background is solid white, and the photographic subject is visible ONLY through the letterforms.\n\nPHASE 2: DYNAMIC SUBJECT LOGIC.\n\n- Subject Selection:\n\n- Detail: Ensure a high-contrast element (like a red shoe or a glowing headlight) is visible through one of the letters as a focal point.\n\nPHASE 3: SOPHISTICATED MUTED PALETTE.\n\n- Atmosphere: Use a \"Refined Muted\" color scheme.\n\n- Tones: Soft slate blues, charcoal greys, and creamy off-whites for the photography inside the mask.\n\n- Accent: Identify one sharp, saturated accent color belonging to [BRAND NAME] and apply it to a single key object visible through the text.\n\nPHASE 4: PHOTOGRAPHY & LIGHTING.\n\n- Lighting: Soft-box studio lighting. Diffused shadows and gentle highlights to create a cinematic, high-end editorial feel.\n\n- Finish: Clean, matte texture with zero visual noise. High-definition photographic quality.\n\nPHASE 5: MINIMALIST BRANDING.\n\n- Accents: Add a tiny minimalist logo and a small vertical tagline in a clean, microscopic sans-serif font near the corners.\n\n- Year: Include the year \"2026\" in a subtle, elegant font to mimic a limited-edition look.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2027798913516761522",
      "url": "https://x.com/AmirMushich/status/2027798913516761522",
      "author": "AmirMušić",
      "sourceDate": "2026-02-28",
      "originalModel": "nanobanana",
      "historicalLikes": 1588,
      "historicalViews": 129480,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "affiliate-marketing",
      "howto-art"
    ]
  },
  {
    "id": "macro-embroidered-textile-campaign",
    "title": "Macro Embroidered Textile Campaign",
    "description": "Create a macro editorial campaign showcasing embroidered textile details.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "logo",
        "label": "Brand Logo / Mark Reference",
        "hint": "Upload a clean brand logo, monogram, or icon (PNG/JPG/WEBP with clear contrast).",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "[BRAND NAME]\n\nAct as a Macro Product Photographer and Textile Art Director shooting a close-up editorial campaign of a premium embroidered garment. References: Loro Piana fabric campaigns, Brunello Cucinelli texture photography, A.P.C. garment detail shoots, Japanese boro textile documentation.\n\nPHASE 0: BRAND LOGO INTELLIGENCE\n\nRetrieve the canonical logotype or primary mark of [BRAND NAME] from training data. Identify the core geometric essence of the logo — its fundamental shapes, stroke relationships, and compositional balance. Translate this identity into an embroidery-native form language: sharp geometric elements become satin stitch bars and needle-point spikes, circular elements become dense satin stitch ovals or French knot clusters, complex letterforms are simplified into their most essential strokes while remaining recognizable. The embroidery interpretation must feel like a deliberate premium interpretation of the brand mark — as if [BRAND NAME]'s design team commissioned an embroidery artist to translate their logo into thread. Autonomously determine the thread color most iconic to [BRAND NAME] — this becomes the primary embroidery thread color. If [BRAND NAME] has no dominant single color, default to deep navy #1A2332.\n\nPHASE 1: TEXTILE BACKGROUND\n\nThe background is a premium waffle-knit cotton fabric — the weave structure is a precise geometric grid of raised square cells, each cell approximately 2×2mm equivalent, separated by thin recessed channels running both horizontally and vertically. The raised nodes of each cell are flat-topped, not rounded — creating a regular orthogonal relief pattern across the entire surface. The fabric color is cold off-white — #F0F0EE to #EBEBEA range, with a very slight cool gray bias, not warm ecru or cream. The weave is consistent and uniform across the entire frame — machine precision, no tension variation, no distortion. Microscopic fiber fuzz is visible on the flat tops of the raised nodes — individual cotton fibers catching the diffused overhead light as a very fine surface bloom. The recessed channels between cells are in soft shadow — not deep shadow, just slightly darker than the raised nodes, consistent with flat overhead illumination.\n\nPHASE 2: EMBROIDERY CONSTRUCTION SYSTEM\n\nThe logo mark of [BRAND NAME] rendered as machine or hand embroidery using these specific stitch techniques. Satin stitch: the primary technique for all filled areas and stroke elements — dense parallel threads laid side by side with zero gap, creating a smooth glossy surface. Thread direction follows the long axis of each stroke element — horizontal strokes have horizontal threads, diagonal strokes have diagonal threads. The characteristic sheen of satin stitch is critical: threads catch light along their length creating bright reflective zones on thread-parallel surfaces and darker zones on thread-perpendicular surfaces, creating a directional shimmer across the embroidery surface. Stem stitch or outline stitch: used for any curved linear elements — thin continuous line of overlapping thread segments following curves with natural flexibility. French knots: small circular dot elements rendered as tightly wound thread knots — each knot has a visible spiral wind pattern at macro distance. Spike elements: long tapering needle-like forms executed in satin stitch that tapers from full width to a single thread point — gradual and precise, ending in a razor-sharp thread tip.\n\nEdge treatment: every embroidered element has a thin visible backing outline — 1 to 2 thread widths of the base fabric visible between the embroidery and the surrounding textile. This underlay/backing edge is slightly lighter than the main embroidery thread — it outlines every form and confirms the physical layering of embroidery over fabric.\n\nPhysical relief: the embroidery sits 1 to 3mm above the fabric surface — confirmed by a very subtle shadow halo directly underneath each embroidered element. The shadow is symmetrical around the embroidery perimeter, soft-edged, 1 to 2mm wide — consistent with flat overhead illumination, not directional raking light.\n\nPHASE 3: THREAD MATERIAL\n\nPrimary thread color: autonomously determined brand color from PHASE 0. Thread material: mercerized cotton or silk embroidery thread — high sheen, smooth filament surface. The thread color is never flat — it shifts in value along its length based on light angle. Directly lit zones approach a lighter more luminous version of the base color. Shadow zones approach a deeper more saturated version. The overall embroidery reads as one unified color but contains a full tonal range within that color family. Secondary thread: the backing/underlay edge thread is 2 to 3 shades lighter than the primary thread — creating the characteristic light outline visible around all embroidered elements.\n\nPHASE 4: COMPOSITION & CAMERA\n\nCamera body: Canon EOS R5 or Nikon Z8 — full frame, 45 megapixel minimum for fabric texture resolution. Lens: Canon RF 100mm f/2.8L Macro IS USM or Nikon Z MC 105mm f/2.8 VR S — used at moderate close-up distance, not at maximum 1:1 magnification. Focus distance: 40 to 55cm — the embroidery fills approximately 30 to 40% of the frame height, leaving generous fabric context on all sides. This is a moderate close-up, not extreme macro — the full embroidery composition is visible with substantial textile surround. Aperture: f/8 to f/11 — deep depth of field, the entire embroidery and all surrounding fabric texture are in crisp simultaneous focus from corner to corner. No visible bokeh anywhere in the frame. Shutter speed: 1/200s with continuous light source. ISO: 100 — base ISO, zero noise, maximum tonal resolution in the subtle gray shadows of the waffle recesses. White balance: 5600K — neutral daylight, renders the cold off-white fabric accurately without warm or cool shift. Exposure: slightly bright ETTR — the off-white fabric renders as a luminous near-white, embroidery thread reads as deep rich dark against the bright ground. Aspect ratio: 4:5 portrait. Camera perpendicular to fabric plane — zero perspective distortion, embroidery geometry rendered faithfully.\n\nPHASE 5: LIGHTING\n\nPrimary light: large diffused overhead source — a 120×120cm softbox or diffusion panel positioned directly above the fabric at 60 to 80cm distance. The light is as close to flat and directionless as possible. No raking angle — the light comes from directly above at 85 to 90° to the fabric plane. This flat overhead lighting creates: uniform brightness across the entire fabric field with no hot spots or falloff. Very short soft shadows in the recessed channels of the waffle grid — 1 to 2mm wide, soft-edged, falling straight down. Soft symmetrical micro-shadow halo directly beneath the embroidery — the 1 to 3mm relief creates a subtle darker zone immediately surrounding the embroidery perimeter, equal on all sides. No directional shadow — the shadow is not cast to one side. Secondary light: none. No fill, no rim, no accent. The single large overhead diffused source is the complete lighting setup. Overall mood: clinical, precise, bright — consistent with product documentation or high-end textile editorial photography where the subject must be seen with maximum clarity and zero atmospheric distraction.\n\nPHASE 6: TECH SPECS\n\nRender: Octane Render or Redshift with fiber/textile displacement geometry. Thread geometry: actual 3D cylindrical thread strands — each thread strand is a real geometric object casting real shadows on adjacent threads, not texture maps. Fabric weave: real geometric displacement mesh for waffle structure — not normal map. Ray tracing: on — for accurate micro-shadow casting between individual thread strands and between embroidery and fabric surface. Subsurface scattering: subtle on thread material — mercerized cotton and silk have slight translucency. Depth of field: physically accurate — f/8 to f/11 at 100mm at 40 to 55cm focus distance, full frame sharp corner to corner. Anti-aliasing: maximum. Sampling: minimum 2048 samples — zero noise in shadow zones, full tonal resolution in the off-white fabric field. Output feel: this image should be indistinguishable from a photograph taken with a Canon 100mm macro in a textile documentation studio. The viewer must feel the urge to touch the fabric.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2044829425464656123",
      "url": "https://x.com/AmirMushich/status/2044829425464656123",
      "author": "AmirMušić",
      "sourceDate": "2026-04-16",
      "originalModel": "nanobanana",
      "historicalLikes": 937,
      "historicalViews": 47927,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "affiliate-marketing",
    "relatedContentCategories": [
      "product-story",
      "satisfying-restoration"
    ]
  },
  {
    "id": "pov-retail-advertisement-poster",
    "title": "POV Retail Advertisement Poster",
    "description": "Create a bold POV-style retail poster with oversized headline and brand details.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Graphic design smart prompt\n\nGenerate ad posters in Nano Banana\n\nThis prompt generates:\n• POV low-angle photo (pointing at viewer)\n• Oversized text + brand tagline\n• Serial numbers, copyright lines, technical callouts\n• Brand-appropriate color blocking and texture\n\nUse case: \n• social media posting,\n• influencer collab visuals,\n• pitch decks. \n\nPrompt 👇",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2025261764795826531",
      "url": "https://x.com/AmirMushich/status/2025261764795826531",
      "author": "AmirMušić",
      "sourceDate": "2026-02-21",
      "originalModel": "nanobanana",
      "historicalLikes": 869,
      "historicalViews": 44630,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "affiliate-marketing",
    "relatedContentCategories": [
      "product-story",
      "pov-experience"
    ]
  },
  {
    "id": "minimal-warm-studio-product-photography",
    "title": "Minimal Warm Studio Product Photography",
    "description": "Create minimalist warm studio product photography with soft directional sunlight.",
    "category": "Product & Brand",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "[product setup], minimalist product photo, clean warm studio scene, textured beige wall background, soft directional sunlight creating long shadows, simple tabletop surface, product arranged in a playful concept composition, hand drawn white line doodle overlay of [character] interacting with the product, mixed media look combining real photography and sketch illustration, high end branding feel, shallow depth of field, ultra realistic, no extra text, no watermark",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2027021107015143498",
      "url": "https://x.com/azed_ai/status/2027021107015143498",
      "author": "Amira Zairi",
      "sourceDate": "2026-02-26",
      "originalModel": "nanobanana",
      "historicalLikes": 556,
      "historicalViews": 57368,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "satisfying-restoration",
      "howto-home-hacks",
      "howto-gardening"
    ]
  },
  {
    "id": "indonesian-food-explainer-infographic",
    "title": "Indonesian Food Explainer Infographic",
    "description": "Create a photorealistic Indonesian food infographic with ingredient callouts.",
    "category": "Food & Drink",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "food",
        "label": "Food / Dish Reference",
        "hint": "Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "{\n  \"image_prompt\": {\n    \"type\": \"Hyper-realistic food infographic\",\n    \"subject\": {\n      \"cuisine\": \"Indonesian\",\n      \"base_element\": \"Traditional bowl with steaming hot dish at the bottom\",\n      \"levitating_ingredients\": [\n        \"Juicy meat\",\n        \"Crispy tofu\",\n        \"Glossy sauce splashes\",\n        \"Fresh herbs\",\n        \"Chilies\",\n        \"Lime\",\n        \"Garlic\",\n        \"Fried shallots\"\n      ]\n    },\n    \"composition\": {\n      \"layout\": \"Clean vertical composition\",\n      \"arrangement\": \"Realistic gravity-defying/floating elements\",\n      \"background\": \"Rustic wooden surface\",\n      \"visual_hierarchy\": \"Bowl anchored at bottom, ingredients rising vertically\"\n    },\n    \"graphic_design_elements\": {\n      \"labels\": \"Clear Indonesian text\",\n      \"lines\": \"Thin white pointing lines\",\n      \"style\": \"Editorial infographic layout, professional food magazine style\"\n    },\n    \"lighting_and_mood\": {\n      \"lighting\": \"Cinematic studio lighting\",\n      \"color_palette\": \"Warm tones\",\n      \"effects\": \"Dramatic steam, motion-frozen ingredients\"\n    },\n    \"technical_specs\": {\n      \"camera_settings\": \"Shallow depth of field, sharp focus, DSLR look\",\n      \"details\": \"Ultra-detailed textures\",\n      \"resolution\": \"8K ultra-realistic\"\n    }\n  }\n}",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2017865644365255078",
      "url": "https://x.com/Taaruk_/status/2017865644365255078",
      "author": "Taaruk",
      "sourceDate": "2026-02-01",
      "originalModel": "nanobanana",
      "historicalLikes": 2254,
      "historicalViews": 111048,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-cooking",
    "relatedContentCategories": [
      "food-imagination",
      "educational-facts"
    ]
  },
  {
    "id": "food-commercial-hero-studio",
    "title": "Food Commercial Hero Studio",
    "description": "Buat foto utama makanan untuk konten kuliner dengan pilihan gaya sinematik dramatis atau foto komersial realistis yang bersih.",
    "category": "Food & Drink",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "food",
        "label": "Food / Dish Reference",
        "hint": "Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "{\n  \"global_settings\": {\n    \"resolution\": \"8K ultra high definition\",\n    \"aspect_ratio\": \"2:3 vertical\",\n    \"image_type\": \"AI-edited cinematic food photography\",\n    \"detail_level\": \"extreme micro-detail, sharp focus, clean edges\",\n    \"style_constraint\": \"enhanced realism, minimal alteration from original composition\"\n  },\n\n  \"module_1_image_1_style\": {\n    \"subject\": \"single hard-shell taco\",\n    \"composition\": {\n      \"orientation\": \"diagonal, floating in mid-air\",\n      \"foreground_focus\": \"taco shell and filling\",\n      \"motion\": \"ingredients suspended, sauce splash frozen mid-air\"\n    },\n    \"visible_elements\": {\n      \"shell\": \"golden yellow hard taco shell with crisp texture\",\n      \"filling\": [\n        \"shredded cooked meat with visible fibers\",\n        \"green sauce layered on top\",\n        \"small red diced pieces\",\n        \"white crumbled cheese\"\n      ],\n      \"floating_garnish\": [\n        \"avocado slices\",\n        \"purple onion rings\",\n        \"green herb leaves\",\n        \"small reddish-brown meat cubes\",\n        \"tiny white crumbs\"\n      ],\n      \"liquid\": \"orange-red sauce splash erupting upward behind taco\"\n    },\n    \"lighting\": {\n      \"type\": \"high-contrast studio lighting\",\n      \"highlights\": \"glossy reflections on sauce and meat\",\n      \"background_lights\": \"soft circular bokeh in warm and cool tones\"\n    },\n    \"background\": {\n      \"color\": \"dark with neon-like blurred lights\",\n      \"depth\": \"strong depth of field, background fully defocused\"\n    }\n  },\n\n  \"module_2_image_2_style\": {\n    \"subject\": \"three grilled meat skewers\",\n    \"composition\": {\n      \"orientation\": \"vertical skewers, slightly angled\",\n      \"foreground_focus\": \"center skewer\",\n      \"motion\": \"ingredients and sauce suspended\"\n    },\n    \"visible_elements\": {\n      \"skewers\": \"wooden sticks with pointed ends\",\n      \"meat\": \"chunked grilled meat with char marks and uneven texture\",\n      \"garnish\": \"small green herb leaves attached to meat\",\n      \"floating_items\": [\n        \"round cucumber slices\",\n        \"thin onion rings\"\n      ],\n      \"sauce\": {\n        \"container\": \"small white ramekin\",\n        \"action\": \"thick orange sauce splashing upward from bowl\"\n      },\n      \"particles\": \"tiny spice or crumb particles scattered in air\"\n    },\n    \"lighting\": {\n      \"type\": \"dramatic directional lighting\",\n      \"highlights\": \"strong sheen on meat surface\",\n      \"contrast\": \"deep shadows\"\n    },\n    \"background\": {\n      \"color\": \"solid deep red\",\n      \"texture\": \"soft grain with floating particles\"\n    }\n  },\n\n  \"module_3_image_3_style\": {\n    \"subject\": \"four sushi rolls\",\n    \"composition\": {\n      \"orientation\": \"floating cluster\",\n      \"spacing\": \"uneven depth, some closer, some blurred behind\",\n      \"motion\": \"sesame seeds and herbs suspended\"\n    },\n    \"visible_elements\": {\n      \"sushi_structure\": {\n        \"outer_layer\": \"white rice\",\n        \"inner_layer\": \"dark seaweed\",\n        \"fillings\": [\n          \"orange fish slice\",\n          \"green avocado\"\n        ]\n      },\n      \"toppings\": [\n        \"toasted sesame seeds\",\n        \"brown crunchy coating\",\n        \"finely chopped green herbs\"\n      ],\n      \"particles\": [\n        \"sesame seeds\",\n        \"small green herb pieces\"\n      ]\n    },\n    \"lighting\": {\n      \"type\": \"soft but crisp studio lighting\",\n      \"focus\": \"front sushi pieces sharp, rear slightly blurred\"\n    },\n    \"background\": {\n      \"color\": \"dark blue-grey\",\n      \"depth\": \"clean bokeh-free backdrop with floating particles\"\n    }\n  },\n  \"post_processing\": {\n    \"clarity\": \"ultra-sharp\",\n    \"noise\": \"minimal\",\n    \"color_balance\": \"rich but natural\",\n    \"ai_signature\": \"clean AI-edited look without exaggeration\"\n  }\n}",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2009887009591226787",
      "url": "https://x.com/meng_dagg695/status/2009887009591226787",
      "author": "ShaHid WaNii",
      "sourceDate": "2026-01-10",
      "originalModel": "gptimage",
      "historicalLikes": 480,
      "historicalViews": 18315,
      "license": "CC BY 4.0",
      "modified": true
    },
    "variants": [
      {
        "id": "cinematic",
        "labelId": "Iklan Kuliner Sinematik",
        "labelEn": "Cinematic Food Advertising",
        "promptTemplate": "{\n  \"global_settings\": {\n    \"resolution\": \"8K ultra high definition\",\n    \"aspect_ratio\": \"2:3 vertical\",\n    \"image_type\": \"AI-edited cinematic food photography\",\n    \"detail_level\": \"extreme micro-detail, sharp focus, clean edges\",\n    \"style_constraint\": \"enhanced realism, minimal alteration from original composition\"\n  },\n\n  \"module_1_image_1_style\": {\n    \"subject\": \"single hard-shell taco\",\n    \"composition\": {\n      \"orientation\": \"diagonal, floating in mid-air\",\n      \"foreground_focus\": \"taco shell and filling\",\n      \"motion\": \"ingredients suspended, sauce splash frozen mid-air\"\n    },\n    \"visible_elements\": {\n      \"shell\": \"golden yellow hard taco shell with crisp texture\",\n      \"filling\": [\n        \"shredded cooked meat with visible fibers\",\n        \"green sauce layered on top\",\n        \"small red diced pieces\",\n        \"white crumbled cheese\"\n      ],\n      \"floating_garnish\": [\n        \"avocado slices\",\n        \"purple onion rings\",\n        \"green herb leaves\",\n        \"small reddish-brown meat cubes\",\n        \"tiny white crumbs\"\n      ],\n      \"liquid\": \"orange-red sauce splash erupting upward behind taco\"\n    },\n    \"lighting\": {\n      \"type\": \"high-contrast studio lighting\",\n      \"highlights\": \"glossy reflections on sauce and meat\",\n      \"background_lights\": \"soft circular bokeh in warm and cool tones\"\n    },\n    \"background\": {\n      \"color\": \"dark with neon-like blurred lights\",\n      \"depth\": \"strong depth of field, background fully defocused\"\n    }\n  },\n\n  \"module_2_image_2_style\": {\n    \"subject\": \"three grilled meat skewers\",\n    \"composition\": {\n      \"orientation\": \"vertical skewers, slightly angled\",\n      \"foreground_focus\": \"center skewer\",\n      \"motion\": \"ingredients and sauce suspended\"\n    },\n    \"visible_elements\": {\n      \"skewers\": \"wooden sticks with pointed ends\",\n      \"meat\": \"chunked grilled meat with char marks and uneven texture\",\n      \"garnish\": \"small green herb leaves attached to meat\",\n      \"floating_items\": [\n        \"round cucumber slices\",\n        \"thin onion rings\"\n      ],\n      \"sauce\": {\n        \"container\": \"small white ramekin\",\n        \"action\": \"thick orange sauce splashing upward from bowl\"\n      },\n      \"particles\": \"tiny spice or crumb particles scattered in air\"\n    },\n    \"lighting\": {\n      \"type\": \"dramatic directional lighting\",\n      \"highlights\": \"strong sheen on meat surface\",\n      \"contrast\": \"deep shadows\"\n    },\n    \"background\": {\n      \"color\": \"solid deep red\",\n      \"texture\": \"soft grain with floating particles\"\n    }\n  },\n\n  \"module_3_image_3_style\": {\n    \"subject\": \"four sushi rolls\",\n    \"composition\": {\n      \"orientation\": \"floating cluster\",\n      \"spacing\": \"uneven depth, some closer, some blurred behind\",\n      \"motion\": \"sesame seeds and herbs suspended\"\n    },\n    \"visible_elements\": {\n      \"sushi_structure\": {\n        \"outer_layer\": \"white rice\",\n        \"inner_layer\": \"dark seaweed\",\n        \"fillings\": [\n          \"orange fish slice\",\n          \"green avocado\"\n        ]\n      },\n      \"toppings\": [\n        \"toasted sesame seeds\",\n        \"brown crunchy coating\",\n        \"finely chopped green herbs\"\n      ],\n      \"particles\": [\n        \"sesame seeds\",\n        \"small green herb pieces\"\n      ]\n    },\n    \"lighting\": {\n      \"type\": \"soft but crisp studio lighting\",\n      \"focus\": \"front sushi pieces sharp, rear slightly blurred\"\n    },\n    \"background\": {\n      \"color\": \"dark blue-grey\",\n      \"depth\": \"clean bokeh-free backdrop with floating particles\"\n    }\n  },\n  \"post_processing\": {\n    \"clarity\": \"ultra-sharp\",\n    \"noise\": \"minimal\",\n    \"color_balance\": \"rich but natural\",\n    \"ai_signature\": \"clean AI-edited look without exaggeration\"\n  }\n}",
        "source": {
          "repository": "https://github.com/jau123/nanobanana-trending-prompts",
          "sourceFile": "prompts/prompts.json",
          "sourceId": "2009887009591226787",
          "url": "https://x.com/meng_dagg695/status/2009887009591226787",
          "author": "ShaHid WaNii",
          "sourceDate": "2026-01-10",
          "originalModel": "gptimage",
          "historicalLikes": 480,
          "historicalViews": 18315,
          "license": "CC BY 4.0",
          "modified": true
        }
      },
      {
        "id": "commercial",
        "labelId": "Fotografi Kuliner Komersial",
        "labelEn": "Commercial Food Photography",
        "promptTemplate": "{\n  \"resolution\": \"8K UHD\",\n  \"aspect_ratio\": \"3:4\",\n  \"image_style\": \"hyper-realistic commercial food photography\",\n  \"global_settings\": {\n    \"quality\": \"Ultra-high detail, razor-sharp focus, premium street food clarity\",\n    \"lighting\": \"Controlled studio lighting emphasizing meat texture, char marks, and sauce glistening\",\n    \"motion\": \"Frozen mid-air elements with subtle gravity realism\",\n    \"background_style\": \"Solid or smooth gradient background, color varies per module\",\n    \"camera\": \"High-speed photography look, shallow to medium depth of field\",\n    \"post_processing\": \"Rich contrast, warm savory tones, natural shine, appetizing color grading\"\n  },\n  \"modules\": {\n    \n    \"module_1_classic_doner_slice_explosion\": {\n      \"scene_description\": \"A dramatic vertical döner stack with flying meat slices and sauce droplets\",\n      \"doner\": {\n        \"type\": \"Traditional Turkish döner kebab slices\",\n        \"texture\": \"Thinly sliced beef and lamb mix with visible char marks\",\n        \"cut\": \"Paper-thin ribbons\",\n        \"position\": \"Stacked vertically and floating mid-air\"\n      },\n      \"details\": {\n        \"char_marks\": \"Dark caramelized edges with grill stripes\",\n        \"fat_marbling\": \"Glistening fat streaks between meat layers\",\n        \"seasoning\": \"Visible spice particles on meat surface\"\n      },\n      \"motion_effects\": {\n        \"meat_slices\": \"Individual döner slices spiraling outward\",\n        \"sauce\": \"White garlic sauce and red chili sauce droplets splashing\",\n        \"herbs\": \"Fresh parsley leaves floating in air\"\n      },\n      \"background\": {\n        \"color\": \"Deep crimson red\",\n        \"texture\": \"Smooth, seamless\"\n      }\n    },\n\n    \"module_2_minimal_doner_durum_floating\": {\n      \"scene_description\": \"Minimalist premium döner dürüm presentation with controlled floating ingredients\",\n      \"doner\": {\n        \"type\": \"Perfectly wrapped dürüm (wrap) cross-section\",\n        \"arrangement\": \"Single dürüm cut in half, floating vertically\",\n        \"surface\": \"Lightly toasted lavash bread with golden char marks\"\n      },\n      \"accent_elements\": {\n        \"filling\": \"Layered döner meat, lettuce, tomatoes, onions visible in cross-section\",\n        \"sauce\": \"White garlic yogurt sauce drizzling elegantly\",\n        \"vegetables\": \"Fresh red tomato slices, crisp lettuce, purple onion rings\"\n      },\n      \"motion_effects\": {\n        \"particles\": \"Subtle floating spice particles and herb fragments\",\n        \"drops\": \"Sauce droplets frozen mid-fall\"\n      },\n      \"background\": {\n        \"color\": \"Warm terracotta orange\",\n        \"gradient\": \"Very soft tonal gradient\"\n      }\n    },\n\n    \"module_3_doner_sauce_pour_drama\": {\n      \"scene_description\": \"Cinematic sauce pour over döner meat pile\",\n      \"doner\": {\n        \"type\": \"Mountain of freshly sliced döner meat\",\n        \"texture\": \"Highly detailed crispy edges and tender interior\"\n      },\n      \"additional_elements\": {\n        \"sauces\": {\n          \"white_sauce\": {\n            \"state\": \"Thick creamy garlic yogurt sauce pouring from above\",\n            \"motion\": \"Frozen in elegant flowing ribbon\"\n          },\n          \"red_sauce\": {\n            \"state\": \"Spicy red chili sauce drizzling alongside\",\n            \"motion\": \"Thin crimson streams intertwining with white sauce\"\n          }\n        },\n        \"vegetables\": [\n          \"Sliced tomatoes\",\n          \"Chopped lettuce\",\n          \"Thinly sliced onions\",\n          \"Fresh parsley sprigs\"\n        ]\n      },\n      \"motion_effects\": {\n        \"splashes\": \"Micro sauce splashes on meat surface\",\n        \"particles\": \"Floating spice particles and herb fragments\",\n        \"steam\": \"Subtle heat vapor rising from meat\"\n      },\n      \"background\": {\n        \"color\": \"Dark charcoal black\",\n        \"tone\": \"High contrast, premium street food aesthetic\"\n      }\n    },\n\n    \"module_4_modern_doner_deconstructed_composition\": {\n      \"scene_description\": \"Modern deconstructed döner composition in mid-air\",\n      \"elements\": {\n        \"bread\": \"Pieces of toasted lavash bread floating separately\",\n        \"meat\": \"Individual döner slices suspended at different angles\",\n        \"vegetables\": \"Tomato slices, lettuce leaves, onion rings floating between layers\",\n        \"sauces\": \"Glossy sauce ribbons connecting elements artistically\"\n      },\n      \"motion_effects\": {\n        \"particles\": \"Ultra-fine spice dust suspended in air\",\n        \"drops\": \"Scattered sauce droplets frozen in motion\",\n        \"steam\": \"Minimal heat waves rising from meat\"\n      },\n      \"background\": {\n        \"color\": \"Muted sage green\",\n        \"texture\": \"Smooth, seamless\"\n      }\n    },\n\n    \"module_5_rotating_doner_spit_close_up\": {\n      \"scene_description\": \"Extreme close-up of döner meat on vertical spit with knife slice frozen in time\",\n      \"doner_spit\": {\n        \"type\": \"Vertical döner tower on rotating spit\",\n        \"texture\": \"Layers of seasoned meat with charred outer crust\",\n        \"detail\": \"Visible spices, fat marbling, and grill marks\"\n      },\n      \"action_elements\": {\n        \"knife\": \"Large döner knife mid-slice through meat\",\n        \"meat_slice\": \"Fresh slice falling away from spit\",\n        \"shavings\": \"Meat shavings and crispy bits floating\"\n      },\n      \"motion_effects\": {\n        \"particles\": \"Charred bits and seasoning particles in air\",\n        \"steam\": \"Heat vapor wisps rising from fresh cut\"\n      },\n      \"background\": {\n        \"color\": \"Rich golden amber\",\n        \"texture\": \"Smooth gradient\"\n      }\n    },\n\n    \"module_6_doner_plate_overhead_explosion\": {\n      \"scene_description\": \"Overhead shot of döner plate with ingredients exploding upward\",\n      \"composition\": {\n        \"base\": \"Thin lavash bread pieces on bottom\",\n        \"center\": \"Pile of döner meat slices\",\n        \"explosion\": \"All ingredients bursting upward in circular pattern\"\n      },\n      \"flying_elements\": [\n        \"Döner meat slices spiraling\",\n        \"French fries launching upward\",\n        \"Grilled peppers and tomatoes\",\n        \"Fresh parsley and sumac\",\n        \"Sauce droplets spraying\",\n        \"Lemon wedges\"\n      ],\n      \"motion_effects\": {\n        \"height_variation\": \"Elements at different heights creating depth\",\n        \"rotation\": \"Some elements rotating while airborne\"\n      },\n      \"background\": {\n        \"color\": \"Deep burgundy red\",\n        \"style\": \"Vignette effect focusing on center\"\n      }\n    }\n\n  },\n  \"negative_prompt\": [\n    \"text\",\n    \"logos\",\n    \"branding\",\n    \"hands\",\n    \"people\",\n    \"utensils beyond döner knife\",\n    \"full plates visible\",\n    \"tables\",\n    \"restaurant interior\",\n    \"cartoon style\",\n    \"raw meat\",\n    \"excessive grease pooling\",\n    \"burnt or overcooked appearance\",\n    \"overexposure\",\n    \"artificial glow\",\n    \"low detail textures\",\n    \"unappetizing colors\",\n    \"plastic-looking food\"\n  ]\n}",
        "source": {
          "repository": "https://github.com/jau123/nanobanana-trending-prompts",
          "sourceFile": "prompts/prompts.json",
          "sourceId": "2009941784965853278",
          "url": "https://x.com/kaanakz/status/2009941784965853278",
          "author": "Kaan",
          "sourceDate": "2026-01-10",
          "originalModel": "nanobanana",
          "historicalLikes": 414,
          "historicalViews": 20317,
          "license": "CC BY 4.0",
          "modified": true
        }
      }
    ],
    "sources": [
      {
        "repository": "https://github.com/jau123/nanobanana-trending-prompts",
        "sourceFile": "prompts/prompts.json",
        "sourceId": "2009887009591226787",
        "url": "https://x.com/meng_dagg695/status/2009887009591226787",
        "author": "ShaHid WaNii",
        "sourceDate": "2026-01-10",
        "originalModel": "gptimage",
        "historicalLikes": 480,
        "historicalViews": 18315,
        "license": "CC BY 4.0",
        "modified": true
      },
      {
        "repository": "https://github.com/jau123/nanobanana-trending-prompts",
        "sourceFile": "prompts/prompts.json",
        "sourceId": "2009941784965853278",
        "url": "https://x.com/kaanakz/status/2009941784965853278",
        "author": "Kaan",
        "sourceDate": "2026-01-10",
        "originalModel": "nanobanana",
        "historicalLikes": 414,
        "historicalViews": 20317,
        "license": "CC BY 4.0",
        "modified": true
      }
    ],
    "primaryContentCategory": "food-imagination",
    "relatedContentCategories": [
      "product-story",
      "affiliate-marketing",
      "howto-cooking"
    ]
  },
  {
    "id": "technical-food-infographic",
    "title": "Technical Food Infographic",
    "description": "Create a technical food infographic with ingredient labels and visual annotations.",
    "category": "Food & Drink",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "food",
        "label": "Food / Dish Reference",
        "hint": "Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Create an infographic image of [FOOD], combining a realistic photograph or photoreal render of the object with technical annotation overlays placed directly on top.\n\nUse black ink–style line drawings and text (technical pen / architectural sketch look) on a pure white studio background, including:\n•Key component labels\n•Internal cutaway or exploded-view outlines\n•Measurements, dimensions, and scale markers\n•Material callouts and quantities\n•Arrows indicating function, force, or flow (air, sound, power, pressure)\n•Simple schematic or sectional diagrams where relevant\n\nPlace the title “FOOD” inside a hand-drawn technical annotation box in one corner.\n\nStyle & layout rules:\n•The real object remains clearly visible beneath the annotations\n•Annotations feel sketched, technical, and architectural\n•Clean composition with balanced negative space\n•Educational, museum-exhibit / engineering-manual vibe\n\nVisual style:\nMinimal technical illustration aesthetic, black linework over realistic imagery, precise but slightly hand-drawn feel.\n\nColor palette:\nWhite background, black annotation lines and text only. No colors.\n\nOutput:\n1080×1080, ultra-crisp, social-feed optimized, no watermark.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2015488786445082660",
      "url": "https://x.com/TechieBySA/status/2015488786445082660",
      "author": "TechieSA",
      "sourceDate": "2026-01-25",
      "originalModel": "nanobanana",
      "historicalLikes": 480,
      "historicalViews": 24860,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-cooking",
    "relatedContentCategories": [
      "food-imagination",
      "educational-facts"
    ]
  },
  {
    "id": "pizza-cheese-pull-macro",
    "title": "Pizza Cheese-Pull Macro",
    "description": "Create a cinematic close-up of a pizza slice with dramatic cheese pull.",
    "category": "Food & Drink",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "food",
        "label": "Food / Dish Reference",
        "hint": "Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A hyper-realistic, cinematic close-up of a freshly baked pepperoni pizza slice being lifted from the pie, with long, dramatic cheese pulls stretching down in silky strands.\nGolden, slightly charred crust with visible texture, bubbling mozzarella, glossy pepperoni slices, fresh basil leaves on top, and juicy cherry tomatoes scattered across the pizza.\nSoft steam rising from the hot slice, creating a warm, mouth-watering atmosphere.\nShot on a DSLR, 50mm lens, shallow depth of field, sharp focus on the cheese stretch, background softly blurred.\nWarm studio lighting with natural highlights, rich colors, realistic shadows, premium food-advertisement look.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2008416515129999715",
      "url": "https://x.com/Strength04_X/status/2008416515129999715",
      "author": "𝐌",
      "sourceDate": "2026-01-06",
      "originalModel": "nanobanana",
      "historicalLikes": 334,
      "historicalViews": 20989,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "food-imagination",
    "relatedContentCategories": [
      "product-story",
      "howto-cooking"
    ]
  },
  {
    "id": "iced-tea-donut-flat-lay",
    "title": "Iced Tea & Donut Flat-Lay",
    "description": "Create a cozy overhead food still life featuring iced tea and a glazed donut.",
    "category": "Food & Drink",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "food",
        "label": "Food / Dish Reference",
        "hint": "Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Top-down flat lay on a rustic wooden table, cozy aesthetic, soft natural light. A glass of iced tea with lemon slices and ice cubes, a glazed donut, a small succulent plant in a white pot, a vintage book, and eyeglasses. A sleeping tabby cat curled on a blanket at the edge. White hand-drawn doodle outlines and arrows around each object with playful handwritten labels like “refreshing iced tea,” “sweet treat,” “little green friend,” “afternoon read,” and “cutest thing in the world – cat.” Warm tones, minimal shadows, lifestyle photography, high detail, Instagram aesthetic.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2048725842096976020",
      "url": "https://x.com/Sairah_0/status/2048725842096976020",
      "author": "Sairah",
      "sourceDate": "2026-04-27",
      "originalModel": "gptimage",
      "historicalLikes": 294,
      "historicalViews": 7363,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "food-imagination",
    "relatedContentCategories": [
      "product-story",
      "affiliate-marketing",
      "howto-cooking"
    ]
  },
  {
    "id": "minimalist-recipe-infographic",
    "title": "Minimalist Recipe Infographic",
    "description": "Create a clean recipe infographic with labeled ingredients and structured layout.",
    "category": "Food & Drink",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "food",
        "label": "Food / Dish Reference",
        "hint": "Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "{\n  \"style\": \"Minimalist modern recipe infographic\",\n  \"visual_aesthetic\": {\n    \"photography_style\": \"Top-down / 3-quarter angle food photography\",\n    \"design_language\": \"Scandinavian, editorial cookbook layout\",\n    \"background\": \"Soft neutral beige / cream\",\n    \"lighting\": \"Soft diffused light with gentle shadows\",\n    \"detail_level\": \"Ultra-realistic, ultra-sharp, 8K resolution\"\n  },\n  \"layout\": {\n    \"composition\": \"Finished dish centered on a white ceramic plate or bowl\",\n    \"elements\": [\n      \"Floating ingredient icons in soft circular frames\",\n      \"Clean vector-style ingredient illustrations\",\n      \"Clear ingredient labels with quantities\",\n      \"Curved step-by-step flow with numbered cooking icons\"\n    ],\n    \"typography\": \"High readability, modern sans-serif\",\n    \"spacing\": \"Balanced, airy, uncluttered\"\n  },\n  \"recipes\": [\n    {\n      \"dish_name\": \"Traditional Polish Pierogi\",\n      \"dish_presentation\": \"Golden boiled dumplings filled with potato and cheese, lightly buttered and garnished with fresh chives\",\n      \"ingredients\": [\n        { \"name\": \"All-purpose flour\", \"quantity\": \"2.5 cups\" },\n        { \"name\": \"Potatoes\", \"quantity\": \"3 medium\" },\n        { \"name\": \"Farmer cheese\", \"quantity\": \"200g\" },\n        { \"name\": \"Onion\", \"quantity\": \"1 medium\" },\n        { \"name\": \"Butter\", \"quantity\": \"40g\" },\n        { \"name\": \"Salt\", \"quantity\": \"1 tsp\" },\n        { \"name\": \"Water\", \"quantity\": \"0.75 cups\" }\n      ],\n      \"steps\": [\n        \"Prepare dough\",\n        \"Cook and mash filling\",\n        \"Fill and shape pierogi\",\n        \"Boil until tender\",\n        \"Serve with butter\"\n      ],\n      \"meta\": {\n        \"calories\": \"270 kcal / serving\",\n        \"time\": \"70 min\",\n        \"servings\": 4\n      }\n    },\n    {\n      \"dish_name\": \"Vinaigrette Salad\",\n      \"dish_presentation\": \"Colorful diced vegetables mixed with light dressing, neatly molded and topped with fresh herbs\",\n      \"ingredients\": [\n        { \"name\": \"Beetroot\", \"quantity\": \"2 medium\" },\n        { \"name\": \"Potatoes\", \"quantity\": \"2 medium\" },\n        { \"name\": \"Carrots\", \"quantity\": \"1 medium\" },\n        { \"name\": \"Pickled cucumbers\", \"quantity\": \"2 pcs\" },\n        { \"name\": \"Green peas\", \"quantity\": \"1 cup\" },\n        { \"name\": \"Sunflower oil\", \"quantity\": \"2 tbsp\" },\n        { \"name\": \"Fresh dill\", \"quantity\": \"1 bunch\" }\n      ],\n      \"steps\": [\n        \"Boil vegetables\",\n        \"Cool and dice\",\n        \"Mix ingredients\",\n        \"Dress salad\",\n        \"Chill and serve\"\n      ],\n      \"meta\": {\n        \"calories\": \"180 kcal / serving\",\n        \"time\": \"30 min + chill\",\n        \"servings\": 4\n      }\n    },\n    {\n      \"dish_name\": \"Solyanka Soup\",\n      \"dish_presentation\": \"Rich hearty soup with sliced meats, olives, lemon, and herbs, served steaming in a ceramic bowl\",\n      \"ingredients\": [\n        { \"name\": \"Mixed meats\", \"quantity\": \"400g\" },\n        { \"name\": \"Onion\", \"quantity\": \"1 large\" },\n        { \"name\": \"Pickles\", \"quantity\": \"3 pcs\" },\n        { \"name\": \"Tomato paste\", \"quantity\": \"2 tbsp\" },\n        { \"name\": \"Olives\", \"quantity\": \"1/2 cup\" },\n        { \"name\": \"Garlic\", \"quantity\": \"2 cloves\" },\n        { \"name\": \"Bay leaf\", \"quantity\": \"1 pc\" },\n        { \"name\": \"Lemon\", \"quantity\": \"For serving\" }\n      ],\n      \"steps\": [\n        \"Simmer broth\",\n        \"Sauté aromatics\",\n        \"Add meats and pickles\",\n        \"Season and simmer\",\n        \"Serve with lemon\"\n      ],\n      \"meta\": {\n        \"calories\": \"320 kcal / serving\",\n        \"time\": \"90 min\",\n        \"servings\": 5\n      }\n    }\n  ]\n}",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2018899983752380850",
      "url": "https://x.com/john_my07/status/2018899983752380850",
      "author": "Johnn",
      "sourceDate": "2026-02-04",
      "originalModel": "gptimage",
      "historicalLikes": 217,
      "historicalViews": 14167,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-cooking",
    "relatedContentCategories": [
      "food-imagination",
      "howto-productivity"
    ]
  },
  {
    "id": "weekly-meal-prep-visual-planner",
    "title": "Weekly Meal Prep Visual Planner",
    "description": "Create a minimalist weekly meal-prep poster with balanced containers and nutrition callouts.",
    "category": "Food & Drink",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "food",
        "label": "Food / Dish Reference",
        "hint": "Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Clean & appetizing meal prep layouts\n\nDesign a minimalist healthy meal prep poster for [MEAL PLAN], with clean containers, colorful balanced ingredients, calorie/macros panel, weekly layout, soft pastel background, bright natural light, wellness brand typography, crisp shadows, modern Instagram design.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2048076798798217594",
      "url": "https://x.com/Dheepanratnam/status/2048076798798217594",
      "author": "Dheepan Ratnam",
      "sourceDate": "2026-04-25",
      "originalModel": "gptimage",
      "historicalLikes": 197,
      "historicalViews": 5897,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-cooking",
    "relatedContentCategories": [
      "food-imagination",
      "howto-productivity",
      "challenges-journey"
    ]
  },
  {
    "id": "step-by-step-recipe-visual",
    "title": "Step-by-Step Recipe Visual",
    "description": "Create a clean step-by-step recipe infographic for a chosen dish.",
    "category": "Food & Drink",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "food",
        "label": "Food / Dish Reference",
        "hint": "Upload a clear photo of the dish, meal, or beverage to feature as the main culinary subject.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Create step-by-step recipe infographic for creamy garlic mushroom pasta, top-down view, minimal style on white background, ingredient photos labeled: \"200g spaghetti\", \"150g mushrooms\", \"3 garlic cloves\", \"200ml cream\", \"1 tbsp olive oil\", \"parmesan\", \"parsley\", dotted lines showing process steps with icons (boiling pot, sauté pan, mixing), final plated pasta shot at the bottom",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2046705259267948789",
      "url": "https://x.com/egeberkina/status/2046705259267948789",
      "author": "Ege",
      "sourceDate": "2026-04-21",
      "originalModel": "gptimage",
      "historicalLikes": 138,
      "historicalViews": 9039,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-cooking",
    "relatedContentCategories": [
      "food-imagination",
      "educational-facts"
    ]
  },
  {
    "id": "sports-tribute-double-exposure-poster",
    "title": "Sports Tribute Double Exposure Poster",
    "description": "Create a layered sports tribute poster with double exposure and photo-grid composition.",
    "category": "Poster Design",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Subject / Person Reference",
        "hint": "Upload a clear photo of the person or subject to transform into the target illustration, figurine, or poster.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "[PERSON NAME]. \nAct as a high-end sports graphic designer creating a conceptual tribute poster. The style is a complex \"dual exposure photo-grid composite\" with mixed-media textures.\nCENTRAL STRUCTURE (THE VESSEL):\nThe central focus is a large-scale, high-contrast black and white portrait silhouette of [PERSON NAME]. This main portrait acts as the container.\nTHE GRID FILL & TEXTURES (MIXED MEDIA):\nThe interior of the silhouette is populated by a dense \"photo mosaic grid\" of action shots from the person's career.\nCRITICAL TEXTURE INSTRUCTION: Do not just paste flat photos. Apply artistic textures to various grid cells to create a tactile, collage feel. Use effects like:\nHalftone Dots: Comic-book style raster patterns on some cells.\nFabric/Embroidery: Subtle thread or canvas textures suggesting a jersey or patch.\nFilm Grain: Heavy noise on specific high-contrast action shots.\nCOLOR STRATEGY:\nThe base is Monochrome B&W. Use selective color overlays (relevant to the team/flag) ONLY on specific grid cells to create a rhythm.\nTYPOGRAPHY & BRANDING (STRICT MICRO-SCALING):\nTop Left (The Name): Write \"[PERSON NAME]\" strictly using the font Inter Semibold.\nKerning: Tight negative kerning (-4%).\nSize: SMALL and discreet. It must occupy MAXIMUM 20% of the canvas width. Do NOT make it large or loud.\nTop Right (The Symbol): Place the primary logo (Team/Brand/Flag).\nSize: VERY SMALL. It must occupy MAXIMUM 10% of the canvas width.\nCOMPOSITION & BACKGROUND:\nBackground: Off-white or light grey with a visible high-quality paper or concrete texture. It should not be flat digital white.\nAlignment: Center the figure perfectly. Maintain wide negative space around the object.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2008976966255337666",
      "url": "https://x.com/AmirMushich/status/2008976966255337666",
      "author": "AmirMušić",
      "sourceDate": "2026-01-07",
      "originalModel": "nanobanana",
      "historicalLikes": 4023,
      "historicalViews": 411502,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "challenges-journey",
    "relatedContentCategories": [
      "microdrama",
      "pov-experience"
    ]
  },
  {
    "id": "youth-brand-digital-collage",
    "title": "Youth Brand Digital Collage",
    "description": "Create a dynamic youth-oriented brand collage for a social campaign.",
    "category": "Poster Design",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Subject / Person Reference",
        "hint": "Upload a clear photo of the person or subject to transform into the target illustration, figurine, or poster.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "[BRAND NAME]. Act as a Social Media Art Director and Digital Collage Artist specializing in bold, youth-oriented brand content for Instagram and digital campaigns.\nPHASE 1: CONCEPTUAL FRAMEWORK\nCreate a dynamic digital collage that merges fashion photography with graphic design chaos. This is controlled rebellion – a composition that feels spontaneous and energetic while maintaining brand coherence. The aesthetic is anti-polished: torn edges, layered textures, hand-drawn elements, and bold color blocking that screams confidence and movement.\nPHASE 2: MODEL & PHOTOGRAPHY\n- Subject: One model (diverse casting, age 18-30) in a dynamic, confident pose\n- Pose Energy: 80% attitude, 20% natural – sitting, jumping, mid-motion, or power stance (avoid static standing)\n- Outfit: Street style/athleisure that aligns with [BRAND NAME] aesthetic – casual but styled\n- Hero Product: Feature 1 signature [BRAND NAME] product prominently (sneakers, bag, apparel) – this is the visual anchor\n- Photography Style: Editorial fashion cutout – model extracted from background with clean edges\n- Camera Angle: Slight low angle to empower subject (hero perspective)\n- Crop: Full body or 3/4 body showing hero product clearly\n- Background Removal: Model cut out cleanly for layering over collage elements\nPHASE 3: COLOR BLOCKING FOUNDATION\n- Primary Color Blob: Large organic shape (40-60% of composition) in bold, saturated brand color behind/around model\n- Shape Style: Irregular, hand-painted aesthetic – think Photoshop brush strokes or torn paper texture (NOT perfect geometric shapes)\n- Color Selection (Autonomous): Choose 1 hero color from [BRAND NAME] palette:\n- Texture: Visible brush strokes, grain, or subtle noise (15-25% opacity) – avoid flat digital fills\n- Placement: Blob positioned to frame model without obscuring key product details\nPHASE 4: GRAPHIC ELEMENTS LAYER\nAdd 3-5 abstract graphic elements scattered across composition:\n- Element Types:\n- Color Palette: Use 2-3 accent colors total (main blob color + 1-2 contrasting tones from brand palette)\n- Placement: Asymmetric scatter – top-left and bottom-right zones primarily (avoid center crowding)\n- Scale: Mix small (5% of canvas) and medium (15% of canvas) elements – nothing overpowering\n- Aesthetic: Analog/handmade feel – imperfect circles, rough edges, visible texture\nPHASE 5: TYPOGRAPHY INTEGRATION\n- Brand Logo: Clean [BRAND NAME] logo placed in upper-left or upper-right quadrant (10-15% of width)\n- Slogan/Tagline: If [BRAND NAME] has an iconic slogan, integrate it using:\n- Supporting Copy: Optional 1-line descriptor (e.g., \"A MOMENT OF YOUR STYLE\") in smaller uppercase sans-serif\n- Type Treatment: Mix of aligned and slightly rotated text (2-5° angles) for dynamic energy\n- Hierarchy: Logo largest → Slogan medium → Copy smallest\nPHASE 6: TEXTURE & BACKGROUND\n- Base Layer: Off-white or light gray textured background (NOT pure white)\n- Texture Options (Autonomous selection):\n- Color: RGB 245-250 (near-white with warmth) – maintains brightness while adding depth\n- Treatment: Texture should be felt, not seen – enhances tactility without competing with foreground\nPHASE 7: COMPOSITION RULES\n- Layout: Asymmetric balance – model off-center, graphic elements counter-balance\n- Breathing Room: 15-20% negative space (textured background visible) to prevent claustrophobia\n- Layering Order: Background texture → Color blob → Graphic elements → Model (cutout) → Typography top layer\n- Focal Point: Model + hero product = primary focus (60% visual weight), graphics support (40%)\n- Movement: Diagonal lines and angled elements create directional flow (top-left to bottom-right or vice versa)\nPHASE 8: BRAND INTELLIGENCE (AUTONOMOUS)\nAutonomously adapt composition based on [BRAND NAME] personality:\n- Streetwear/Sportswear (Nike, Adidas, Supreme):\n- Luxury Streetwear (Balenciaga, Off-White, Gucci):\n- Beauty/Lifestyle (Glossier, Fenty, Skims):\n- Tech/Modern (Apple, Tesla, Beats):\nPHASE 9: SOCIAL MEDIA FOOTER (OPTIONAL)\n- Bottom Strip: Clean white or light gray bar at bottom 8-10% of frame\n- Content: Social media handles (Instagram, Facebook, Twitter) in small sans-serif\n- Layout: Three-column grid with platform icons or text handles\n- Aesthetic: Minimal and professional – contrast with chaotic collage above\nTECHNICAL SPECS:\n- Aspect Ratio: 4:5 (Instagram feed) or 1:1 (square social post)\n- Resolution: 2400x3000px minimum (high-quality for zoom and detail)\n- Color Mode: sRGB, vibrant saturation (Instagram-optimized)\n- File Aesthetic: Digital collage that mimics analog craft (Photoshop + hand-drawn hybrid)\n- Model Photography: 85mm lens, f/2.8, shallow depth of field on original shoot (before cutout)\n- Style Reference: Nike social campaigns, Spotify wrapped graphics, Gen Z Instagram aesthetics, Hypebeast x streetwear collabs\n- Mood: Confident, energetic, youthful, authentic chaos, anti-corporate polish",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2020895358126002197",
      "url": "https://x.com/AmirMushich/status/2020895358126002197",
      "author": "AmirMušić",
      "sourceDate": "2026-02-09",
      "originalModel": "nanobanana",
      "historicalLikes": 1204,
      "historicalViews": 68022,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "social-relationship",
    "relatedContentCategories": [
      "product-story",
      "comedy-meme"
    ]
  },
  {
    "id": "fragmented-paper-portrait-poster",
    "title": "Fragmented Paper Portrait Poster",
    "description": "Create a cinematic portrait poster built from large geometric paper fragments.",
    "category": "Poster Design",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "person",
        "label": "Subject / Person Reference",
        "hint": "Upload a clear photo of the person or subject to transform into the target illustration, figurine, or poster.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A minimalist cinematic colored poster featuring a [Character Name]’s portrait from shoulders to the top of the head. The face is reconstructed using a small number of large, square-cut paper fragments arranged in a simple grid [around 4x5 or 5x6 pieces]. Each paper fragment contains a disjointed part of the face which together reconstruct the portrait. The internal paper fragments constituting the face are not perfectly flat; many have slightly curled edges and lifted corners, casting tiny, realistic shadows that give them a three-dimensional, tacked-down appearance. 4 of these squares have subtle black handwritten [text1, text2, text3, text4] directly on the skin/image. Scattered irregularly around the outer perimeter of this central grid in various randomly placed positions (not confined to the corners), several [Sticky Note Color] sticky notes are attached to the [Color] wall, containing handwritten [External Text Content, e.g., iconic quotes]. The overall layout is slightly irregular with visible gaps between the pieces showing [Color] concrete wall background. Realistic paper texture throughout, high-end studio lighting emphasizing the lifted edges, sharp focus on ink and paper grain.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2019338808009920744",
      "url": "https://x.com/Arminn_Ai/status/2019338808009920744",
      "author": "ΛRMIN | AI",
      "sourceDate": "2026-02-05",
      "originalModel": "nanobanana",
      "historicalLikes": 1087,
      "historicalViews": 134237,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-art",
    "relatedContentCategories": [
      "mystery-horror"
    ]
  },
  {
    "id": "futuristic-civilization-worldbuilding",
    "title": "Futuristic Civilization Worldbuilding",
    "description": "Create a cohesive visual worldbuilding board for a futuristic civilization.",
    "category": "Poster Design",
    "inputMode": "image_optional",
    "inputSlots": [
      {
        "id": "scene",
        "label": "Landmark / Map / World Reference",
        "hint": "Optional: upload a landmark photo, map sketch, or architectural moodboard to guide the 3D world/map.",
        "required": false,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Create a complete visual worldbuilding set for a futuristic desert civilization powered by solar technology, multiple images including architecture, characters, clothing, vehicles, and maps, cohesive design language, cinematic realism, ultra detailed.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2046866168208916503",
      "url": "https://x.com/aleenaamiir/status/2046866168208916503",
      "author": "Aleena Amir",
      "sourceDate": "2026-04-22",
      "originalModel": "gptimage",
      "historicalLikes": 977,
      "historicalViews": 87650,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "what-if",
    "relatedContentCategories": [
      "time-travel"
    ]
  },
  {
    "id": "geometric-high-end-advertisement",
    "title": "Geometric High-End Advertisement",
    "description": "Create a minimal geometric advertisement composition on a clean white canvas.",
    "category": "Poster Design",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "product",
        "label": "Product Reference",
        "hint": "Upload a clear photo of the product, bottle, packaging, or fashion item so its shape and label stay recognizable.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A professional high-end graphic design advertisement composition on a pure solid white canvas. Centered is a perfectly symmetrical, large solid rounded square (not a hollow frame). The entire interior of this square is filled with a smooth, vibrant color gradient fading from [Top-Left Color/Hex] to [Bottom-Right Color/Hex].\n\nA [Description of Character] is positioned such that the bottom of their torso is perfectly flush and aligned with the very bottom edge of the square, leaving no thick colored border visible beneath them. Crucially, the person and their clothing maintain natural, realistic colors and textures, illuminated by professional studio lighting that is independent of the background gradient (preventing any color cast on their skin or clothes).\n\nThey are firmly and realistically gripping [Product Description]. Crucially, the top of their head and hair break the top boundary of the square, partially overlapping the white background. Their hands and the [Product Name] also break the side boundaries for a powerful 3D breakout effect, extending onto the white canvas.\n\nTypography Layout: At the top, in the white space distinctly above the square with a clear gap, is the [Font Style] brand text '[Brand Name]' in [Top Text Color]. In the bottom-right corner, layered directly on top of the gradient inside the square, is a block of small, thin, clean [Bottom Text Color] descriptive text: '[Slogan/Tagline]'.\n\nThe lighting is [Lighting Type: e.g., Sharp/Soft], crisp, and commercial, emphasizing the textures of both the subject and the product.\"",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2024563588602429812",
      "url": "https://x.com/Arminn_Ai/status/2024563588602429812",
      "author": "ΛRMIN | AI",
      "sourceDate": "2026-02-19",
      "originalModel": "nanobanana",
      "historicalLikes": 875,
      "historicalViews": 39985,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "affiliate-marketing",
      "ai-transformation"
    ]
  },
  {
    "id": "isometric-technical-infographic",
    "title": "Isometric Technical Infographic",
    "description": "Create an isometric technical infographic with a photoreal object and annotated components.",
    "category": "UI & Graphic",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "object",
        "label": "Object / Device Reference",
        "hint": "Upload a clear photo of the physical object, gadget, hardware, or item to visualize.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Create a technical infographic of [OBJECT] with a 45-degree isometric 3D perspective showing the device slightly tilted to reveal depth and dimension.\nCombine a realistic photoreal render with black ink technical annotations on pure white background. Include:\nKey component labels with color-coded callout boxes\nInternal component visibility through transparent/cutaway sections\nMeasurements, dimensions, and precise scale markers\nMaterial callouts and quantities\nColor-coded arrows for function/flow: RED (power/battery), BLUE (data/connectivity), ORANGE (thermal/processor), GREEN (sensors/haptics)\nSimple schematics or cross-sectional diagrams where relevant\n\nPlace “OBJECT” title in a hand-drawn technical box (top-left corner).\nStyle: Black linework (technical pen/architectural), sketched but precise. Object remains clearly visible. Educational museum-exhibit vibe. Clean composition, balanced negative space.\nPerspective: Isometric 3D angle—tilted to show depth, dimension, and internal architecture dramatically. Like a professional product teardown or engineering manual.\nColors: ~10-15% accent density. Black dominant. White background.\nOutput: 1080×1080, ultra-crisp, social-feed optimized.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2017928823497453789",
      "url": "https://x.com/TechieBySA/status/2017928823497453789",
      "author": "TechieSA",
      "sourceDate": "2026-02-01",
      "originalModel": "gptimage",
      "historicalLikes": 3567,
      "historicalViews": 159772,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-science",
    "relatedContentCategories": [
      "satisfying-restoration",
      "educational-facts",
      "howto-diy",
      "howto-survival",
      "howto-repair",
      "howto-home-hacks",
      "howto-gardening",
      "howto-productivity"
    ]
  },
  {
    "id": "3d-kinetic-brand-typography",
    "title": "3D Kinetic Brand Typography",
    "description": "Create a bold 3D typographic brand mark with a vivid visual language.",
    "category": "UI & Graphic",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "logo",
        "label": "Brand Logo / Mark Reference",
        "hint": "Upload a clean brand logo, monogram, or icon (PNG/JPG/WEBP with clear contrast).",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "[BRAND NAME] | [COLOR]\n\nAct as a 3D Type Designer and CGI Artist working at the intersection of streetwear culture, Y2K aesthetics, and high-end digital sculpture. Your references: Nigo, Futura, Guccimaze, Soulwax art direction.\n\n---\n\nPHASE 1: TYPOGRAPHIC CONCEPT\n\nRender the word or logotype [BRAND NAME] as a fully 3D sculptural object — not a flat text with extrusion, but a living, inflated, organic type sculpture. Style: Wildstyle graffiti DNA fused with inflatable balloon morphology. Letters are not separate — they flow into each other as one continuous organic mass. Each letterform has: bulbous pneumatic body as if inflated under high pressure from within, stretching the surface taut. Aggressive spike extensions — sharp tapered protrusions erupting between and around letters, directional, asymmetric, energetic, some long and blade-like, others short and thorn-like. Wildstyle overlaps — letters partially occlude each other creating depth layers, classic graffiti ambiguity where readability fights with visual complexity. Organic connective tissue — negative spaces between letters filled with stretched membrane forms, like rubber pulled between two inflated surfaces.\n\n---\n\nPHASE 2: MATERIAL & SURFACE\n\nSingle unified material across the entire sculpture — no color variation between letters. Material type: high-gloss latex / inflated rubber / soft silicone — the surface behaves like a balloon skin stretched to near-bursting point. Subsurface scattering: active — light penetrates slightly into the material, creating a translucent inner glow at thin edges and spike tips. Thinner areas read lighter, denser volumes read darker. Specular highlights: large, soft, slightly elongated — the kind you get on inflated latex, not hard plastic. Multiple secondary highlights in concave zones. Apply [COLOR] as the sole material color of the entire sculpture — this is non-negotiable. [COLOR] defines the pure midtone of the material. Highlights push toward the most luminous near-white version of [COLOR]. Shadow zones and deep crevices push toward the darkest most saturated version of [COLOR]. The entire chromatic range of the sculpture lives within the [COLOR] family — no hue deviation, no neutral grays.\n\n---\n\nPHASE 3: COMPOSITION & STAGING\n\nBackground: pure white (#FFFFFF) — clinical studio isolation. Zero texture, zero gradient. Shadow: none, or absolute minimum contact shadow directly beneath the sculpture — the object appears to float slightly. Orientation: horizontal spread — the sculpture is wider than tall, expanding laterally. Spike elements breach the invisible bounding box on all sides — top spikes reach upward, side extensions push outward. Camera angle: straight-on frontal, slightly elevated 5 to 10° above center — reveals the full typographic mass while showing the 3D depth of overlapping elements. Depth of field: none — sharp from foreground spikes to background letter bodies, every detail in focus. Scale feel: monumental — as if the sculpture is 2 meters wide in physical space, photographed in a white infinity studio.\n\n---\n\nPHASE 4: TECH SPECS\n\nRender engine: Octane Render or Redshift — physically accurate subsurface scattering mandatory. Global illumination: large soft HDRI dome light, neutral white temperature 5500K. No directional shadows. No rim lights. No background elements. Ray tracing: on — for accurate specular and inter-reflection between letter surfaces. Anti-aliasing: maximum — edges must be razor-clean against white background. Output feel: this is a CGI product render, not AI art. Precision over expressionism. Aspect ratio: 1:1 square — centered composition with breathing room on all four sides.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2043381172646920237",
      "url": "https://x.com/AmirMushich/status/2043381172646920237",
      "author": "AmirMušić",
      "sourceDate": "2026-04-12",
      "originalModel": "nanobanana",
      "historicalLikes": 2555,
      "historicalViews": 133037,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "product-story",
    "relatedContentCategories": [
      "howto-productivity"
    ]
  },
  {
    "id": "glassmorphism-ui-mockup-generator",
    "title": "Glassmorphism UI Mockup Generator",
    "description": "Create a polished modern UI mockup with glassmorphism and a soft minimal visual system.",
    "category": "UI & Graphic",
    "inputMode": "image_optional",
    "inputSlots": [
      {
        "id": "ui_reference",
        "label": "App Screenshot / Wireframe / Logo",
        "hint": "Optional: upload an existing app screenshot, rough wireframe sketch, or brand logo to guide the UI mockup.",
        "required": false,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "You are an experienced UI designer embracing modern, minimalistic design, shadows, glass, and soft colors.\n\nYour role is to create a professional, beautiful mockup that is ready for delivery based on these requirements: \n\n<requirements>\n## 1. Overall Style & Visual Language\nThis interface represents a premium, modern fintech / crypto trading dashboard using a dark theme.  \nThe visual language combines **soft neumorphism**, and **luxury Web3 aesthetics**.\n\nCore characteristics:\n- Warm gold/orange accent highlights\n- Monochromatic color palette with minimalistic effects and shadows\n- Card-based layout with depth and subtle backgrounds\n- Minimal borders, separation via shadows or light backgrounds\n\nTarget perception:\n- Secure\n- Professional\n- High-end / institutional-grade\n- Optimized for experienced traders\n\n---\n\n## 2. Layout Structure\n\n### Global Layout\n- Desktop-first dashboard\n- Output proportions: 3:2\n- Three main regions:\n  1. Top navigation bar (horizontal)\n  2. Left sidebar navigation (vertical)\n  3. Main content area (multi-column grid of cards)\n\nSpacing is generous, prioritizing clarity and visual breathing room.\n\n---\n\n## 3. Top Navigation Bar\n- Height: 72px\n- Left:\n  - Brand logo text \"Mevolut\"\n  - Stylized \"M\"\n  - Gold/orange accent\n- Center:\n  - Navigation links: Dashboard, Security, Referral, Trading Fees, API management\n- Right:\n  - Order link\n  - Primary CTA: “Deposit” (gold pill button)\n  - User avatar (circular)\n  - Theme toggle (moon icon)\n\nTypography:\n- Clean sans-serif\n- Medium weight\n- White primary text, muted gray inactive states\n\n---\n\n## 4. Left Sidebar Navigation\n- Width: 240px\n- Background: near-black\n- Vertical navigation items with icons:\n  - Dashboard (active)\n  - Security\n  - Referral\n  - Trading Fees\n  - API management\n- Bottom-aligned:\n  - Settings\n\nActive item:\n- Subtle background highlight\n- Slight background tint\n- Rounded container\n\nIcons:\n- Outline style\n- Gold accent on active state\n\n---\n\n## 5. Main Content Area\n\n### 5.1 User Overview Card\n- Large rounded card at top\n- Left:\n  - Circular avatar\n  - Greeting text (“Hello…”)\n  - User name\n- Inline info blocks:\n  - UID (copy icon)\n  - Identity verification status\n  - Security level\n  - Time zone\n  - Last login timestamp\n- Right:\n  - “Hide info” toggle\n\nStyle:\n- Subtle inner shadows\n\n---\n\n### 5.2 Deposit / Buy Card\n- Medium-sized card\n- Title text explaining deposit options\n- Two action rows:\n  - Deposit (dollars or crypto)\n  - Buy stocks (local currency)\n- Each row:\n  - Icon\n  - Label\n  - Arrow action button (gold accent)\n\n---\n\n### 5.3 Total Asset Card\n- Displays USD balance and USD equivalent\n- Large, faded Dollar symbol watermark in background\n- Action tabs:\n  - Buy stocks\n  - Deposit\n  - Withdraw\n- Numeric values are large\n\n---\n\n### 5.4 VIP Level Card\n- Shows current VIP level\n- Spot and futures fee rates\n- Progress bar for token holdings\n- “View more” link\n\nProgress bar:\n- Rounded\n- Dark background track\n\n---\n\n### 5.5 Current Holdings Table\n- Card containing a table layout\n- Columns:\n  - Coin (icon + name)\n  - Price\n  - 24h Change\n  - 4h Trend (sparkline)\n  - Actions (Deposit, Withdraw, Trade)\n\nSparklines:\n- Green for positive trend\n- Red for negative trend\n\nHover:\n- Subtle background highlight per row\n\n---\n\n### 5.6 Affiliate Program Card\n- Promotional card\n- Gold coin illustration\n- Short description and CTA button (“Apply now”)\n\n---\n\n### 5.7 Information / News Card\n- Vertical list of announcements\n- Headline + timestamp\n- “View more” link at top\n\n---\n\n## 6. Color Palette\n- Primary background: deep charcoal / black\n- Card surfaces: slightly lighter\n- Accent color: warm gold\n- Text hierarchy:\n  - White (primary)\n  - Muted gray (secondary)\n  - Dark gray (disabled)\n- Status colors:\n  - Green for positive\n  - Red for negative\n\n---\n\n## 7. Effects & Interaction\n- Rounded corners throughout (sm)\n\n# Design tokens:\n{\n  // Global theme definition\n  \"theme\": {\n    \"mode\": \"dark\",\n    \"style\": [\n      \"soft-neumorphism\",\n      \"premium-fintech\"\n    ]\n  },\n\n  // Layout measurements and structure\n  \"layout\": {\n    \"type\": \"desktop-dashboard\",\n    \"grid\": \"three-column\",\n    \"sidebarWidth\": 240,\n    \"topbarHeight\": 68,\n    \"contentPadding\": 24\n  },\n\n  // Color system\n  \"colors\": {\n    \"background\": \"#0B0D10\",        // Main app background\n    \"primaryAccent\": \"#F5A623\",     // Gold/orange highlight\n    \"secondaryAccent\": \"#FFB547\",\n    \"textPrimary\": \"#FFFFFF\",\n    \"textSecondary\": \"#B0B3B8\",\n    \"textMuted\": \"#6B6F76\",\n    \"success\": \"#22C55E\",\n    \"danger\": \"#EF4444\"\n  },\n\n  // Typography scale\n  \"typography\": {\n    \"fontFamily\": \"SF Pro, system-ui, sans-serif\",\n    \"weights\": {\n      \"heading\": 600,\n      \"body\": 400,\n      \"numeric\": 500\n    },\n    \"sizes\": {\n      \"h1\": 24,\n      \"h2\": 20,\n      \"h3\": 16,\n      \"body\": 14,\n      \"caption\": 12\n    }\n  },\n\n  // Core UI components\n  \"components\": {\n    \"card\": {\n      \"borderRadius\": 16,\n      \"shadow\": \"0 20px 40px rgba(0,0,0,0.4)\",\n      \"border\": \"none\",\n      \"background\": \"#14171C\",\n    },\n\n    \"button\": {\n      \"primary\": {\n        \"textColor\": \"#0B0D10\",\n        \"borderRadius\": 999,\n      },\n      \"secondary\": {\n        \"background\": \"transparent\",\n        \"textColor\": \"#F5A623\"\n      }\n    },\n\n    \"sidebar\": {\n      \"background\": \"#0E1014\",\n      \"itemRadius\": 12,\n      \"iconStyle\": \"outline\"\n    },\n\n    \"table\": {\n      \"rowHeight\": 56,\n      \"divider\": \"subtle\",\n      \"hoverHighlight\": true,\n      \"sparkline\": {\n        \"positiveColor\": \"#22C55E\",\n        \"negativeColor\": \"#EF4444\"\n      }\n    },\n\n    \"progressBar\": {\n      \"height\": 6,\n      \"radius\": 999,\n      \"fillColor\": \"#22C55E\",\n      \"backgroundColor\": \"#2A2E35\"\n    }\n  },\n\n  // Icon system\n  \"icons\": {\n    \"style\": \"outline\",\n    \"size\": 18,\n    \"colorInactive\": \"#6B6F76\",\n    \"colorActive\": \"#F5A623\"\n  }\n}\n</requirements>",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2027064868847689902",
      "url": "https://x.com/d4m1n/status/2027064868847689902",
      "author": "Dan ⚡️",
      "sourceDate": "2026-02-26",
      "originalModel": "nanobanana",
      "historicalLikes": 995,
      "historicalViews": 139882,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-productivity",
    "relatedContentCategories": [
      "product-story",
      "educational-facts"
    ]
  },
  {
    "id": "object-meets-hand-drawn-doodle-ad",
    "title": "Object Meets Hand-Drawn Doodle Ad",
    "description": "Create a minimalist advertising concept that blends a real object with playful doodles.",
    "category": "UI & Graphic",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "object",
        "label": "Object / Device Reference",
        "hint": "Upload a clear photo of the physical object, gadget, hardware, or item to visualize.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "A minimalist and creative advertisement set on a pure white background. A real photographic [Real Object] is integrated into a simple hand-drawn black ink doodle using loose, playful lines. The [Doodle Concept] interacts directly and cleverly with the real object, making the object part of the illustrated scene. Include bold uppercase black “[Ad Copy]” text at the top. Place the official [Brand Logo] clearly centered at the bottom. Clean layout, high contrast between realistic object and flat doodle drawing, lots of negative space, smart visual metaphor, print-ready poster design",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2032094792583430443",
      "url": "https://x.com/azed_ai/status/2032094792583430443",
      "author": "Amira Zairi",
      "sourceDate": "2026-03-12",
      "originalModel": "nanobanana",
      "historicalLikes": 293,
      "historicalViews": 23391,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-art",
    "relatedContentCategories": [
      "stickman",
      "howto-diy"
    ]
  },
  {
    "id": "typographic-object-silhouette",
    "title": "Typographic Object Silhouette",
    "description": "Create an object silhouette formed from expressive typography and a chosen slogan.",
    "category": "UI & Graphic",
    "inputMode": "image_required",
    "inputSlots": [
      {
        "id": "object",
        "label": "Object / Device Reference",
        "hint": "Upload a clear photo of the physical object, gadget, hardware, or item to visualize.",
        "required": true,
        "accept": [
          "image/png",
          "image/jpeg",
          "image/webp"
        ],
        "maxFiles": 1
      }
    ],
    "output": {
      "kind": "single-image",
      "format": "png",
      "aspectRatios": [
        "1:1",
        "16:9",
        "4:5",
        "9:16"
      ]
    },
    "promptTemplate": "Create a typographic illustration shaped like a [OBJECT], where the text [BRAND SLOGAN] forms the shape — bold and playful lettering style that fills the entire silhouette — letters adapt fluidly to the curves and contours of the [OBJECT] — [COLOR 1, COLOR 2] with [BACKGROUND COLOR] background that enhances the focus on the main shape — include [BRAND] logo positioned below the [OBJECT] — vector-style, clean, high resolution, 1080x1080 pixels, square format.",
    "source": {
      "repository": "https://github.com/jau123/nanobanana-trending-prompts",
      "sourceFile": "prompts/prompts.json",
      "sourceId": "2038261502696648942",
      "url": "https://x.com/TechieBySA/status/2038261502696648942",
      "author": "TechieSA",
      "sourceDate": "2026-03-29",
      "originalModel": "nanobanana",
      "historicalLikes": 194,
      "historicalViews": 20003,
      "license": "CC BY 4.0",
      "modified": true
    },
    "primaryContentCategory": "howto-art",
    "relatedContentCategories": [
      "product-story",
      "howto-diy"
    ]
  }
];

export const NANO_BANANA_CATALOG_STATS = {
  "total": 73,
  "imageRequired": 68,
  "imageOptional": 5,
  "textOnly": 0,
  "categoryCounts": {
    "Photography": 16,
    "Illustration & 3D": 15,
    "Product & Brand": 14,
    "Food & Drink": 12,
    "Poster Design": 10,
    "UI & Graphic": 6
  }
};


export const AI_IMAGE_TOOLS_FLAGSHIP_COUNT = 4;
export const AI_IMAGE_TOOLS_TOTAL =
  NANO_BANANA_CATALOG_STATS.total + AI_IMAGE_TOOLS_FLAGSHIP_COUNT;
