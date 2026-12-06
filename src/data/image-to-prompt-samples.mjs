/**
 * Pre-seeded Sample Reference Presets for Fixprom Image-to-Prompt Visual Decoder.
 * Served in 0.05s with 0 Vision API calls and 0 credit deduction.
 */

export const IMAGE_TO_PROMPT_SAMPLES = Object.freeze([
  {
    id: 'sample-commercial-packshot',
    imageHash: '000000000000000000000000000000000000000000000000000000000000c001',
    previewUrl: '/previews/packshot/luxury_dark.jpg',
    labelId: 'Produk Komersial',
    labelEn: 'Commercial Product Shot',
    subtitleId: 'Botol Serum Amber · Dark Luxury Studio',
    subtitleEn: 'Amber Serum Dropper · Dark Luxury Studio',
    aspectRatio: '4:5',
    originalWidth: 1200,
    originalHeight: 1500,
    dominantColors: ['#161412', '#B56924', '#E2C59B', '#4B2E17', '#8B7968'],
    decodedLayers: {
      scene_summary:
        'A luxury amber-glass botanical serum dropper bottle staged upright on matte dark obsidian stone under warm sculpted rim lighting.',
      subject_and_styling:
        'Cylindrical translucent amber apothecary glass bottle with a matte black collar and glass pipette bulb, tactile cream uncoated paper label featuring clean minimalist serif typography, subtle golden oil refraction glowing through the liquid core.',
      camera_and_optics:
        'Hero eye-level tabletop medium close-up, 85mm macro-portrait prime lens at f/4, tack-sharp focus across label typography and glass bevels with creamy falloff into the dark background.',
      lighting_and_atmosphere:
        'Controlled commercial darkroom key light from 45-degree camera-left paired with a warm golden backlight illuminating the amber liquid from behind and crisp vertical specular highlights along both bottle edges.',
      color_and_film_stock:
        'Rich chiaroscuro commercial palette combining deep obsidian blacks, glowing honey-amber midtones, and warm parchment highlights; clean medium-format digital commercial color science (Hasselblad HNCS).',
      composition_and_environment:
        'Centered vertical symmetry following rule-of-thirds label placement, resting on a raw honed basalt plinth with subtle micro-mineral texture and clean negative space above for ad headlines.',
      motion_i2v_blueprint: {
        beat_00_03:
          'Lock exact starting product geometry and label typography; begin a ultra-slow motorized macro dolly push-in toward the amber glass bottle.',
        beat_03_07:
          'A soft warm rim-light sweep glides vertically across the glass shoulder while tiny internal golden micro-bubbles drift gently upward inside the serum.',
        beat_07_10:
          'Camera eases smoothly to a locked hero packshot standstill as specular highlights settle cleanly with zero label warping.',
      },
      negative_constraints:
        'warped label text, misspelled gibberish letters, melted bottle symmetry, harsh blown-out white flash, cluttered props, plastic reflections, watermark, low-resolution blur',
    },
  },
  {
    id: 'sample-cinema-character',
    imageHash: '000000000000000000000000000000000000000000000000000000000000c002',
    previewUrl: '/previews/ai-image-tools/photography.jpg',
    labelId: 'Karakter Sinema Editorial',
    labelEn: 'Cinema Character Frame',
    subtitleId: 'Potret Editorial Linen · Golden Sunlight',
    subtitleEn: 'Tailored Linen Editorial · Golden Sunlight',
    aspectRatio: '16:9',
    originalWidth: 1600,
    originalHeight: 900,
    dominantColors: ['#EAE2D3', '#231E1B', '#C9A987', '#7A5E48', '#B89B7C'],
    decodedLayers: {
      scene_summary:
        'A poised woman in a structured ivory linen blazer standing beside sunlit Mediterranean limestone columns in a quiet-luxury cinema frame.',
      subject_and_styling:
        'Young Southeast Asian female subject with sleek dark hair tucked behind one ear, calm self-assured gaze toward camera, wearing a tailored off-white linen blazer over a minimal silk camisole and delicate gold chain necklace, natural skin pores and subtle warm sheen preserved.',
      camera_and_optics:
        'Medium chest-up cinema portrait, eye-level angle, 50mm Cooke Panchro prime lens at f/2.2, gentle organic bokeh softening the travertine colonnade behind her with subtle natural lens warmth.',
      lighting_and_atmosphere:
        'Directional late-afternoon golden-hour sunlight grazing from camera-right, casting soft architectural shadow geometry on the warm stone wall while open-shade bounce fills facial contours naturally.',
      color_and_film_stock:
        'Warm editorial earth palette of ivory linen, toasted almond skin warmth, sandstone beige, and soft espresso shadows; Kodak Portra 400 / Kodak Vision3 250D daylight film aesthetic with fine organic grain.',
      composition_and_environment:
        'Balanced off-center subject placement on the right third with clean architectural vertical lines on the left creating serene depth and editorial breathing room.',
      motion_i2v_blueprint: {
        beat_00_03:
          'Anchor exact facial identity and ivory blazer texture; subtle stabilized 50mm handheld breathing as warm afternoon breeze stirs loose hair strands.',
        beat_03_07:
          'Camera performs a gentle 15-degree lateral slider drift to the left while the subject makes a calm micro head-turn and soft natural blink.',
        beat_07_10:
          'Dappled sunlight shifts softly across the limestone column behind her as the frame settles into a poised editorial hold.',
      },
      negative_constraints:
        'plastic airbrushed skin, altered facial anatomy, asymmetrical eyes, extra fingers, harsh neon color cast, digital oversharpening, jittery camera shake',
    },
  },
  {
    id: 'sample-historical-architecture',
    imageHash: '000000000000000000000000000000000000000000000000000000000000c003',
    previewUrl: '/previews/categories/01_pov-sejarah.png',
    labelId: 'Arsitektur & Sejarah',
    labelEn: 'Architectural / Historical Scene',
    subtitleId: 'Forum Romawi Kuno · IMAX 65mm Epic',
    subtitleEn: 'Ancient Roman Forum · IMAX 65mm Epic',
    aspectRatio: '16:9',
    originalWidth: 1600,
    originalHeight: 900,
    dominantColors: ['#C9A472', '#6E2B1E', '#3A3530', '#E5D3B3', '#8B6F4E'],
    decodedLayers: {
      scene_summary:
        'An immersive first-person historical street view looking down a bustling classical Roman marble avenue lined with Corinthian temples and crimson legion banners.',
      subject_and_styling:
        'Roman legionaries in polished lorica segmentata steel armor and crimson wool tunics marching alongside citizens in draped off-white linen togas, weathered leather sandals, and hand-forged bronze standards.',
      camera_and_optics:
        'Immersive eye-level wide-angle POV shot, 24mm ARRI Alexa 65 large-format cinema lens at f/5.6, deep architectural focus from foreground cobblestones to monumental temple pediments in the distance.',
      lighting_and_atmosphere:
        'Warm Mediterranean afternoon sun cutting diagonally between marble colonnades, illuminating drifting golden dust motes, hearth smoke, and crisp stone relief shadows.',
      color_and_film_stock:
        'Epic historical cinema grading with sun-baked travertine gold, imperial crimson fabric accents, bronze highlights, and grounded charcoal shadow density; IMAX 65mm Kodak Vision3 500T theatrical film look.',
      composition_and_environment:
        'Strong central one-point perspective guided by worn basalt flagstones and towering twin colonnades leading the eye toward the grand forum temple.',
      motion_i2v_blueprint: {
        beat_00_03:
          'Lock architectural marble colonnades and banner positions; initiate a steady gimbal-stabilized forward walking POV down the stone avenue.',
        beat_03_07:
          'Crimson banners ripple naturally in the warm breeze as armoured soldiers and toga-clad citizens walk past the lens with realistic weight and dust kick-up.',
        beat_07_10:
          'Camera tilts slightly upward to reveal the sunlit temple pediment against warm clouds while ambient crowd motion continues naturally.',
      },
      negative_constraints:
        'modern wristwatches, smartphones, power lines, asphalt roads, neon signs, floating pedestrians, melted marble columns, cartoon shading',
    },
  },
]);

export function findSamplePresetByHashOrId(hashOrId) {
  if (!hashOrId || typeof hashOrId !== 'string') return null;
  const key = hashOrId.trim().toLowerCase();
  return (
    IMAGE_TO_PROMPT_SAMPLES.find(
      (s) => s.id.toLowerCase() === key || s.imageHash.toLowerCase() === key
    ) || null
  );
}
