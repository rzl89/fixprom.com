// Canvas presets apply to the entire sheet. The project ratio applies to each cell.
export function dramaGrid(count, ratio) {
  const [w,h] = ratio.split(':').map(Number);
  const columns = count === 8 ? (w > h ? 2 : 4)
    : count === 6 ? (w > h ? 2 : 3)
    : count === 2 ? (w > h ? 1 : 2)
    : Math.sqrt(count);
  const rows = count / columns;
  const sheet = columns * w / (rows * h);
  const size = sheet > 1.25 ? '1536x1024' : sheet < .8 ? '1024x1536' : '1024x1024';
  const order = Array.from({length:rows}, (_,r) =>
    Array.from({length:columns}, (_,c) => r*columns+c+1).join(' ')).join(' / ');
  const task = count === 1 ? 'Single full-frame image.' :
    `Exactly ${count} equal panels in ${columns} columns by ${rows} rows. Left to right, top to bottom (${order}). Thin white gutters. No visible numbers, badges or headers.`;
  const orientation = w === h ? 'square' : w < h ? 'vertical portrait' : 'horizontal landscape';
  return {columns, rows, size, task: task + ` Compose EACH panel for ${ratio} ${orientation}. Keep faces, gestures and essential props inside its safe area. Fill each cell without stretching.`};
}
