# AI Image Tools — Audit & Curation

> Status: implemented on `feat/ai-image-tools-curation`; Preview and CI verification pending. No changes have been merged to `main` or released to production.

## Inventory

| Inventory | Before | Curated |
|---|---:|---:|
| Nano Banana templates | 80 | 73 |
| Dedicated studio workspaces | 3 | 3 |
| Total menu tools | 83 | 76 |

Curated Nano Banana input modes: 68 required-reference templates and 5 optional-reference templates. The 3 dedicated studios remain separate: Outfit 3 Quarter View, Product Packshot Studio v3, and Character Turnaround Studio v3.

## Consolidated tool families

| New tool | Preserved selectable variations | Original entries consolidated |
|---|---|---|
| `product-9-panel-campaign-storyboard` | `campaign`, `storyboard` | `9-panel-product-campaign-generator`, `product-reference-9-panel-storyboard` |
| `product-flat-lay-studio` | `clean-flatlay`, `ingredient-flatlay` | `ai-product-flat-lay-generator`, `product-ingredient-flat-lay` |
| `brand-logo-sculpture-studio` | `ice`, `cloud`, `soap`, `monument` | `brand-logo-ice-sculpture`, `cloud-shaped-brand-logo`, `logo-to-soap-sculpture-generator`, `monumental-3d-brand-sculpture` |
| `food-commercial-hero-studio` | `cinematic`, `commercial` | `cinematic-food-advertising`, `hyper-realistic-commercial-food-photography` |
| `fashion-editorial-poster` | `high-fashion`, `social-editorial` | `personal-high-fashion-poster`, `fashion-social-editorial-poster` |

Every variation keeps its original prompt template and its original CC BY 4.0 source record. The UI selector passes `variantId` through the frontend, API, Nano Banana engine and prompt compiler.

## Redundant entries removed

- `product-reference-9-panel-storyboard`
- `product-ingredient-flat-lay`
- `cloud-shaped-brand-logo`
- `logo-to-soap-sculpture-generator`
- `monumental-3d-brand-sculpture`
- `hyper-realistic-commercial-food-photography`
- `fashion-social-editorial-poster`

Removal means the entry, display metadata, output description, input assistance, preview-registry key, and redundant preview asset were removed from the active catalog/code. The five consolidated primary preview assets remain in use by their merged tools.

## Dedicated studios kept independent

| Studio | Main recommended Fixprom categories |
|---|---|
| Outfit 3 Quarter View Studio | Product Story, Affiliate Marketing |
| Product Packshot Studio v3 | Product Story, Affiliate Marketing |
| Character Turnaround Studio v3 | Microdrama, Relatable Animated, AI Transformation, Kids Animation, Fantasy & Mythology, Social Relationship, Mystery & Horror |

## Fixprom content-category mapping

All 31 main categories have three hand-curated primary recommendations. Up to four additional tools may appear when their primary/related category metadata supports the category. Special studios are displayed separately from Nano Banana templates.

| Fixprom content category | Primary visual recommendations |
|---|---|
| Perjalanan Waktu & POV Sejarah (`time-travel`) | `vintage-character-fashion-editorial`, `3d-country-travel-guide`, `futuristic-civilization-worldbuilding` |
| Animasi Stickman (`stickman`) | `minimalist-black-white-illustration`, `object-meets-hand-drawn-doodle-ad`, `notebook-breakout-3d-illusion` |
| Pengalaman POV (`pov-experience`) | `cinematic-selfie-identity-lock`, `extreme-wide-angle-portrait`, `transparent-floor-perspective-shot` |
| Cerita Animasi Relatable (`relatable-animated`) | `3d-character-caricature`, `3d-character-sticker-generator`, `photo-to-3d-character-transfer` |
| Microdrama & Mini Seri (`microdrama`) | `9-panel-consistent-photoshoot`, `multi-expression-portrait-grid`, `rainy-window-cinematic-photography` |
| Bagaimana Jika & Realitas Alternatif (`what-if`) | `futuristic-civilization-worldbuilding`, `fictional-world-3d-map-generator`, `smartphone-surreal-portrait-composite` |
| Transformasi AI & Before-After (`ai-transformation`) | `photo-to-3d-character-transfer`, `smartphone-surreal-portrait-composite`, `notebook-breakout-3d-illusion` |
| Dunia Miniatur & Raksasa (`miniature-giant`) | `palm-sized-chibi-character`, `giant-fountain-pen-fantasy-artwork`, `notebook-breakout-3d-illusion` |
| Fantasi & Mitologi (`fantasy-mythology`) | `fictional-world-3d-map-generator`, `giant-fountain-pen-fantasy-artwork`, `3d-plush-character-generator` |
| Video Satisfying & Restorasi (`satisfying-restoration`) | `industrial-packaging-reference-sheet`, `isometric-technical-infographic`, `minimal-warm-studio-product-photography` |
| Visual Scenic & Estetik (`scenic-aesthetic`) | `rainy-window-cinematic-photography`, `3d-country-travel-guide`, `character-and-background-composite` |
| Animasi Edukasi & Cerita Anak (`kids-animation`) | `photo-to-3d-character-transfer`, `3d-plush-character-generator`, `palm-sized-chibi-character` |
| Fakta Edukatif & Rasa Ingin Tahu (`educational-facts`) | `isometric-technical-infographic`, `3d-translucent-anatomy-visualization`, `minimalist-black-white-illustration` |
| Misteri, Horor & Tak Terjelaskan (`mystery-horror`) | `motion-blur-silhouette-photography`, `rainy-window-cinematic-photography`, `fragmented-paper-portrait-poster` |
| Hewan & POV Peliharaan (`animal-pet`) | `anthropomorphic-streetwear-pet`, `3d-plush-character-generator`, `palm-sized-chibi-character` |
| Komedi, Meme & Reaksi (`comedy-meme`) | `3d-character-caricature`, `multi-expression-portrait-grid`, `bobblehead-collectible-character` |
| Kehidupan Sosial & Hubungan (`social-relationship`) | `multi-expression-portrait-grid`, `gen-z-photo-collage-generator`, `9-panel-consistent-photoshoot` |
| Tantangan & Perjalanan Pribadi (`challenges-journey`) | `sports-tribute-double-exposure-poster`, `extreme-wide-angle-portrait`, `3d-country-travel-guide` |
| Makanan & Imajinasi (`food-imagination`) | `food-identity-preservation-ad`, `food-commercial-hero-studio`, `pizza-cheese-pull-macro` |
| Cerita Produk & Iklan AI (`product-story`) | `product-9-panel-campaign-storyboard`, `product-identity-protection-ad`, `brand-semantic-editorial-campaign` |
| Affiliate & Review Produk TikTok/Shopee (`affiliate-marketing`) | `pov-retail-advertisement-poster`, `luxury-skincare-campaign`, `low-angle-hero-product-campaign` |
| Memasak & Resep Viral (`howto-cooking`) | `step-by-step-recipe-visual`, `indonesian-food-explainer-infographic`, `technical-food-infographic` |
| DIY & Kerajinan Kreatif (`howto-diy`) | `isometric-technical-infographic`, `notebook-breakout-3d-illusion`, `object-meets-hand-drawn-doodle-ad` |
| Survival & Alam Terbuka (`howto-survival`) | `3d-country-travel-guide`, `extreme-wide-angle-portrait`, `isometric-technical-infographic` |
| Reparasi & Perawatan Mandiri (`howto-repair`) | `isometric-technical-infographic`, `multi-view-product-reference-sheet`, `industrial-packaging-reference-sheet` |
| Home Hacks & Trik Rumah Tangga (`howto-home-hacks`) | `product-flat-lay-studio`, `minimal-warm-studio-product-photography`, `isometric-technical-infographic` |
| Berkebun & Tanaman Hijau (`howto-gardening`) | `product-flat-lay-studio`, `isometric-technical-infographic`, `minimal-warm-studio-product-photography` |
| Keterampilan Outdoor & Petualangan (`howto-outdoor`) | `3d-country-travel-guide`, `character-and-background-composite`, `extreme-wide-angle-portrait` |
| Sains & Eksperimen Visual (`howto-science`) | `3d-translucent-anatomy-visualization`, `isometric-technical-infographic`, `minimalist-black-white-illustration` |
| Seni, Ilustrasi & Gambar Kreatif (`howto-art`) | `notebook-breakout-3d-illusion`, `fragmented-paper-portrait-poster`, `object-meets-hand-drawn-doodle-ad` |
| Produktivitas & Alur Kerja Efisien (`howto-productivity`) | `glassmorphism-ui-mockup-generator`, `isometric-technical-infographic`, `3d-kinetic-brand-typography` |

Each retained template also carries `primaryContentCategory` and `relatedContentCategories`, allowing the category page to surface cross-category tools without duplicating their definitions.

## Retained template manifest

| Template ID | Visual family | Primary Fixprom category | Related content categories |
|---|---|---|---|
| `cinematic-selfie-identity-lock` | Photography | `pov-experience` | — |
| `face-preserved-fashion-editorial` | Photography | `product-story` | — |
| `black-white-fashion-portrait` | Photography | `mystery-horror` | — |
| `night-station-streetwear-portrait` | Photography | `challenges-journey` | — |
| `smartphone-surreal-portrait-composite` | Photography | `ai-transformation` | `what-if` |
| `vintage-character-fashion-editorial` | Photography | `time-travel` | — |
| `industrial-packaging-reference-sheet` | Illustration & 3D | `product-story` | `satisfying-restoration`, `howto-repair` |
| `3d-character-caricature` | Illustration & 3D | `comedy-meme` | `relatable-animated` |
| `3d-character-sticker-generator` | Illustration & 3D | `relatable-animated` | — |
| `palm-sized-chibi-character` | Illustration & 3D | `miniature-giant` | `kids-animation`, `animal-pet` |
| `photo-to-3d-character-transfer` | Illustration & 3D | `relatable-animated` | `ai-transformation`, `kids-animation` |
| `frosted-glass-product-packaging` | Illustration & 3D | `product-story` | — |
| `product-flat-lay-studio` | Product & Brand | `product-story` | `howto-home-hacks`, `howto-gardening` |
| `product-9-panel-campaign-storyboard` | Product & Brand | `product-story` | — |
| `product-identity-protection-ad` | Product & Brand | `product-story` | — |
| `multi-view-product-reference-sheet` | Product & Brand | `product-story` | `howto-repair` |
| `product-jar-hero-advertisement` | Product & Brand | `product-story` | — |
| `luxury-skincare-campaign` | Product & Brand | `affiliate-marketing` | — |
| `food-identity-preservation-ad` | Food & Drink | `food-imagination` | — |
| `taco-commercial-recomposition` | Food & Drink | `food-imagination` | — |
| `chocolate-bar-hero-advertisement` | Food & Drink | `food-imagination` | — |
| `food-photo-to-poster-generator` | Food & Drink | `food-imagination` | — |
| `fashion-editorial-poster` | Poster Design | `affiliate-marketing` | — |
| `oversized-product-fashion-poster` | Poster Design | `affiliate-marketing` | — |
| `model-reference-fashion-campaign` | Poster Design | `product-story` | — |
| `vehicle-reference-social-poster` | Poster Design | `challenges-journey` | — |
| `character-and-background-composite` | Poster Design | `scenic-aesthetic` | `howto-outdoor` |
| `typographic-portrait-from-user-photo` | UI & Graphic | `howto-art` | — |
| `motion-blur-silhouette-photography` | Photography | `mystery-horror` | — |
| `transparent-floor-perspective-shot` | Photography | `pov-experience` | — |
| `9-panel-consistent-photoshoot` | Photography | `microdrama` | `social-relationship` |
| `gen-z-photo-collage-generator` | Photography | `social-relationship` | — |
| `fashion-magazine-portrait` | Photography | `product-story` | — |
| `monochrome-studio-headshot` | Photography | `social-relationship` | — |
| `minimalist-tailored-editorial-portrait` | Photography | `product-story` | — |
| `multi-expression-portrait-grid` | Photography | `comedy-meme` | `microdrama`, `social-relationship` |
| `extreme-wide-angle-portrait` | Photography | `challenges-journey` | `pov-experience`, `howto-survival`, `howto-outdoor` |
| `rainy-window-cinematic-photography` | Photography | `scenic-aesthetic` | `microdrama`, `mystery-horror` |
| `3d-country-travel-guide` | Illustration & 3D | `howto-outdoor` | `time-travel`, `scenic-aesthetic`, `challenges-journey`, `howto-survival` |
| `minimalist-black-white-illustration` | Illustration & 3D | `howto-art` | `stickman`, `educational-facts`, `howto-science` |
| `fictional-world-3d-map-generator` | Illustration & 3D | `fantasy-mythology` | `what-if` |
| `giant-fountain-pen-fantasy-artwork` | Illustration & 3D | `miniature-giant` | `fantasy-mythology` |
| `3d-plush-character-generator` | Illustration & 3D | `kids-animation` | `fantasy-mythology`, `animal-pet` |
| `anthropomorphic-streetwear-pet` | Illustration & 3D | `animal-pet` | — |
| `notebook-breakout-3d-illusion` | Illustration & 3D | `howto-art` | `stickman`, `ai-transformation`, `miniature-giant`, `howto-diy` |
| `brand-logo-sculpture-studio` | Product & Brand | `product-story` | — |
| `3d-translucent-anatomy-visualization` | Illustration & 3D | `howto-science` | `educational-facts` |
| `bobblehead-collectible-character` | Illustration & 3D | `comedy-meme` | — |
| `brand-semantic-editorial-campaign` | Product & Brand | `product-story` | — |
| `integrated-brand-campaign-visual` | Product & Brand | `product-story` | — |
| `low-angle-hero-product-campaign` | Product & Brand | `affiliate-marketing` | — |
| `typography-mask-brand-poster` | Product & Brand | `product-story` | — |
| `macro-embroidered-textile-campaign` | Product & Brand | `affiliate-marketing` | — |
| `pov-retail-advertisement-poster` | Product & Brand | `affiliate-marketing` | — |
| `minimal-warm-studio-product-photography` | Product & Brand | `product-story` | `satisfying-restoration`, `howto-home-hacks`, `howto-gardening` |
| `indonesian-food-explainer-infographic` | Food & Drink | `howto-cooking` | — |
| `food-commercial-hero-studio` | Food & Drink | `food-imagination` | — |
| `technical-food-infographic` | Food & Drink | `howto-cooking` | — |
| `pizza-cheese-pull-macro` | Food & Drink | `food-imagination` | — |
| `iced-tea-donut-flat-lay` | Food & Drink | `food-imagination` | — |
| `minimalist-recipe-infographic` | Food & Drink | `howto-cooking` | — |
| `weekly-meal-prep-visual-planner` | Food & Drink | `howto-cooking` | — |
| `step-by-step-recipe-visual` | Food & Drink | `howto-cooking` | — |
| `sports-tribute-double-exposure-poster` | Poster Design | `challenges-journey` | — |
| `youth-brand-digital-collage` | Poster Design | `social-relationship` | — |
| `fragmented-paper-portrait-poster` | Poster Design | `howto-art` | `mystery-horror` |
| `futuristic-civilization-worldbuilding` | Poster Design | `what-if` | `time-travel` |
| `geometric-high-end-advertisement` | Poster Design | `product-story` | — |
| `isometric-technical-infographic` | UI & Graphic | `howto-science` | `satisfying-restoration`, `educational-facts`, `howto-diy`, `howto-survival`, `howto-repair`, `howto-home-hacks`, `howto-gardening`, `howto-productivity` |
| `3d-kinetic-brand-typography` | UI & Graphic | `product-story` | `howto-productivity` |
| `glassmorphism-ui-mockup-generator` | UI & Graphic | `howto-productivity` | — |
| `object-meets-hand-drawn-doodle-ad` | UI & Graphic | `howto-art` | `stickman`, `howto-diy` |
| `typographic-object-silhouette` | UI & Graphic | `howto-art` | — |

## Key implementation files

- `src/data/nano-banana-tools.mjs`
- `src/data/ai-image-tools-meta.ts`
- `src/data/ai-image-tools-outcomes.ts`
- `src/data/ai-image-tools-placeholders.ts`
- `src/data/ai-image-tools-previews.json`
- `src/lib/category-tool-recommendations.ts`
- `src/components/tools/NanoBananaPromptStudio.tsx`
- `src/lib/nano-banana/prompt-compiler.mjs`
- `src/lib/flowstoryboard/nano-banana-engine.mjs`
- `api/generate.js`

## Validation targets before release

- [ ] All 73 template IDs unique; metadata, input assistance, outcome description and preview exist.
- [ ] All 31 content categories have valid mapped recommendations.
- [ ] Five merged tool families expose every original creative variation.
- [ ] The 3 special studio workspaces still open and return assets to Storyboard correctly.
- [ ] Unit tests, TypeScript, Vite build and Vercel Preview deployment pass.
- [ ] User reviews Preview and explicitly approves production release.