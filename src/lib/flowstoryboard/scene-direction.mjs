const value = v => typeof v === 'string' ? v.trim() : ''

export function cameraFields(input) {
  const camera = value(input)
  if (!camera) return null
  const first = camera.split(/\b(?:then|lalu|kemudian)\b/i)[0]
  const shot = /extreme close[- ]?up|medium close[- ]?up|close[- ]?up|two[- ]shot|medium shot|wide shot|over[- ]the[- ]shoulder|full shot|long shot|macro/i.exec(first)?.[0]
  const high = /dari atas|high angle|overhead|top.down/i.test(first)
  const low = /dari bawah|low angle/i.test(first)
  return { shot: shot || camera, angle: high ? 'High angle' : low ? 'Low angle' : 'As scripted',
    movement: camera, framing: camera, ambiguous: high && low }
}

export function sceneDetails(beat, turns) {
  const props = Array.isArray(beat.props) ? beat.props.map(value).filter(Boolean) : []
  const line = value(turns[0]?.line)
  return {
    camera: cameraFields(beat.camera) || undefined,
    englishKeyObject: value(beat.englishKeyObject) || props[0],
    englishEmotion: value(beat.englishEmotion) || value(beat.emotion) || value(turns[0]?.delivery) || value(beat.reaction),
    dialogueIntent: value(beat.dialogueIntent) || value(turns[0]?.intent) ||
      (line.endsWith('?') ? 'Ask: ' + line : line || value(beat.reaction) || beat.action)
  }
}

export function sheetRatio(ratio, columns, rows) {
  const [w,h] = String(ratio).split(':').map(Number)
  if (![w,h,columns,rows].every(x => Number.isSafeInteger(x) && x > 0 && x < 10000)) return undefined
  let a = w * columns, b = h * rows
  while (b) [a,b] = [b,a%b]
  return (w * columns / a) + ':' + (h * rows / a)
}

export function directionIssues(image) {
  const issues = []
  for (const [i,p] of (Array.isArray(image?.panels) ? image.panels : []).entries()) {
    const c = cameraFields(p?.camera)
    const shot = value(p?.shot_type)
    if (c?.ambiguous || (c?.angle === 'High angle' && /low angle/i.test(shot)) ||
        (c?.angle === 'Low angle' && /high angle/i.test(shot)) ||
        (/close[- ]?up/i.test(c?.shot) && /wide/i.test(shot)) ||
        (/wide shot/i.test(c?.shot) && /close[- ]?up/i.test(shot)) ||
        (/first.person|\bPOV\b/i.test(shot) && /first.person POV/i.test(image.negative_prompt)))
      issues.push('Panel ' + (i+1) + ': periksa sudut dan ukuran shot kamera.')
    if (/^primary focal story element$/i.test(value(p?.key_object)))
      issues.push('Panel ' + (i+1) + ': pilih objek spesifik atau hapus placeholder.')
  }
  return issues
}

export function directionBrief(layout,seconds,ratio,mode) {
  const {total_panels,columns,rows} = layout.gridLayout
  const viewpoint = mode === 'cinematic_third_person' ? 'Third person only. Avoid first-person POV and selfie framing.' : ''
  return [
    total_panels + ' reference frames, ' + seconds + ' seconds. Frame each at ' + ratio + '.',
    'The layout ' + columns + 'x' + rows + ' is only for image references. Video shows one full-screen scene at a time.',
    viewpoint,
    'Plan complete spoken sentences within the time and word budget before writing. Keep each utterance intact. Use delivery cues only when the scene motivates them. Match visible characters, props and required lettering to each frame and check timing before returning.',
    'Choose one initial shot and angle for each frame. Describe later moves in sequence. Use a concrete visible focus and the actual reaction. Check continuity before returning.'
  ].filter(Boolean).join(' ')
}
