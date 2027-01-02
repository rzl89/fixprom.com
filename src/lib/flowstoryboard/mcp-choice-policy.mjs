// The host owns native controls. MCP supplies choices, never a custom widget.
export const nativeChoiceGuide =
  'WAJIB untuk ChatGPT, Gemini, dan Claude: pada SETIAP parameter yang perlu dipilih dan SETIAP tindakan berikutnya, ' +
  'gunakan pemilih interaktif bawaan aplikasi jika tersedia. Gunakan label dan ID asli dari questions/choices; ' +
  'untuk pilihan jamak pertahankan semua pilihan yang disetujui. Bila pemilih hanya mendukung satu pilihan, ' +
  'tanyakan parameter yang belum dijawab secara bertahap. Jangan meminta pengguna mengetik ulang nomor, ID, atau perintah bila bisa diklik. ' +
  'Jika kontrol bawaan tidak tersedia, tampilkan label pilihan singkat dalam teks dan terima nama opsi atau jawaban alami; nomor opsional. ' +
  'Jangan mengarang tombol, tautan, widget, atau HTML sebagai pengganti pemilih. ' +
  'Jangan tanyakan ulang nilai yang sudah diberikan. Ikuti next/resume dengan answers yang sama dan nilai pilihan yang tepat. ' +
  'Kolom teks bebas tetap boleh diketik. Pilihan ide bukan persetujuan produksi; tunggu persetujuan eksplisit untuk ringkasan terbaru.';

// Repeat the host guidance at each interactive tool result, not only at initialization.
export function withInteractiveChoicePolicy(result) {
  if (!result || result.isError || !result.structuredContent) return result;
  const data = result.structuredContent;
  const interactive = Array.isArray(data.questions) || Array.isArray(data.choices) ||
    data.view === 'host_generation' || Boolean(data.resume) || data.view === 'styles' || data.view === 'categories';
  if (!interactive) return result;
  const content = Array.isArray(result.content) ? [...result.content] : [];
  if (!content.some(block => block.type === 'text' && block.text?.includes(nativeChoiceGuide))) {
    content.push({ type: 'text', text: nativeChoiceGuide });
  }
  return {
    ...result,
    content,
    structuredContent: {
      ...data,
      interactionPolicy: {
        controls: 'host_native_when_available',
        fallback: 'short_labels_natural_reply',
        customWidgets: false,
      },
    },
  };
}
