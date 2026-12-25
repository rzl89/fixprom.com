import { strToU8, zipSync } from 'fflate';
import {
  type Row,
  missing,
  featureName,
  time,
  balanceIssue,
  allocationNote,
  keyName,
  statuses,
  movement,
} from './usage-report';

type Cell = string | number | null | undefined;
export function reportTable(rows: Row[]): Cell[][] {
  const result: Cell[][] = [
    [
      'ID tindakan',
      'Email',
      'ID pengguna',
      'Fitur',
      'ID transaksi',
      'Waktu kredit WIB',
      'Jenis',
      'Transaksi',
      'Kredit ±',
      'Saldo sesudah',
      'Selisih',
      'Model transaksi',
      'Waktu AI WIB',
      'Kategori',
      'Tahap',
      'Sumber kunci',
      'Model diminta',
      'Model aktual',
      'Model gambar diminta',
      'Model gambar aktual',
      'Token input',
      'Cache (bagian input)',
      'Token output',
      'Total token',
      'Gambar',
      'Status API',
      'HTTP',
      'Durasi ms',
      'ID permintaan',
      'Estimasi USD',
      'Estimasi IDR',
      'Berlaku WIB',
      'Input USD/1 jt',
      'Cache USD/1 jt',
      'Output USD/1 jt',
      'Tambahan USD/gambar',
      'Kurs IDR/USD',
    ],
  ];
  for (const row of rows) {
    // Align by action, never multiply a debit by the number of calls.
    for (let i = 0; i < Math.max(row.calls.length, row.credits.length); i++) {
      const c = row.calls[i],
        t = row.credits[i],
        rate = c?.rate;
      result.push([
        row.key,
        row.user?.email,
        row.userId,
        featureName(row.feature),
        t?.id,
        t && time(t.created_at),
        t && movement(t),
        t?.action_type,
        t?.amount,
        t?.balance_after,
        t && [balanceIssue(t), allocationNote(t)].filter(Boolean).join(' · '),
        t?.model,
        c && time(c.created_at),
        c?.category_id || t?.category_id,
        c?.phase,
        c && keyName(c),
        c?.requested_model,
        c?.actual_model,
        c?.requested_image_model,
        c?.image_model,
        c?.input_tokens,
        c?.cached_tokens,
        c?.output_tokens,
        c?.total_tokens,
        c?.images,
        c && statuses[c.status],
        c?.http_status,
        c?.duration_ms,
        c?.request_id,
        c?.usd,
        c?.idr,
        rate?.effective,
        rate?.input_usd,
        rate?.cached_usd,
        rate?.output_usd,
        rate?.image_usd,
        rate?.idr,
      ]);
    }
  }
  return result;
}
export function csv(table: Cell[][]) {
  return (
    '\ufeff' +
    table
      .map((row) =>
        row
          .map((v) => {
            if (typeof v === 'number') return String(v);
            const text = (v ?? missing).replace(/^([\s]*[=+@-]|[\t\r\n])/, "'$1");
            return '"' + text.replaceAll('"', '""') + '"';
          })
          .join(','),
      )
      .join('\r\n')
  );
}

const escapeXml = (value: string) =>
  value
    .replace(/[^\u0020-\uD7FF\uE000-\uFFFD]/gu, ' ')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
export function xlsx(table: Cell[][]) {
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const link = (type: string, path: string) =>
    strToU8(
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' +
        rel +
        '/' +
        type +
        '" Target="' +
        path +
        '"/></Relationships>',
    );
  const rows = table
    .map(
      (row) =>
        '<row>' +
        row
          .map((v) =>
            typeof v === 'number'
              ? '<c><v>' + v + '</v></c>'
              : '<c t="inlineStr"><is><t>' + escapeXml(v ?? missing) + '</t></is></c>',
          )
          .join('') +
        '</row>',
    )
    .join('');
  return zipSync({
    '[Content_Types].xml': strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    ),
    '_rels/.rels': link('officeDocument', 'xl/workbook.xml'),
    'xl/workbook.xml': strToU8(
      '<workbook xmlns="' +
        main +
        '" xmlns:r="' +
        rel +
        '"><sheets><sheet name="Pemakaian" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ),
    'xl/_rels/workbook.xml.rels': link('worksheet', 'worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml': strToU8(
      '<worksheet xmlns="' +
        main +
        '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="37" width="23" customWidth="1"/></cols><sheetData>' +
        rows +
        '</sheetData></worksheet>',
    ),
  });
}
export function download(rows: Row[], format: 'csv' | 'xlsx') {
  const table = reportTable(rows);
  const file =
    format === 'csv'
      ? new Blob([csv(table)], { type: 'text/csv;charset=utf-8' })
      : new Blob([new Uint8Array(xlsx(table))], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = 'fixprom-pemakaian.' + format;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
