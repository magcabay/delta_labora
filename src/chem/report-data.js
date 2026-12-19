/** What the lab report says for each experiment. Numbers in the report come only from the student's own table. */
export const REPORTS = {
  'orbit-lab': { subject: 'Fizik · Astronomi', aim: 'Yerden 400 km yüksekte yana fırlatılan bir uydunun Dünya çevresinde dönmesi için gereken hızı bulmak.', tools: 'Fırlatma kulesi, uydu, hız ayarı', controlled: 'Yükseklik (400 km)' },
  'world-lab': { subject: 'Fizik · Astronomi', aim: 'Bir gezegenin sıcaklığını yıldıza uzaklığının ve sera etkisinin nasıl değiştirdiğini bulmak.', tools: 'Gezegen modeli, uzaklık, sera ve su ayarları', graph: { x: 1, y: 3, name: 0 } },
  'chem-lab': { subject: 'Kimya', aim: 'Lityum, sodyum ve potasyumun suyla tepkimelerini karşılaştırmak ve farkın nedenini atomun yapısıyla açıklamak.', tools: 'Su, fenolftalein, üç metal, maşa, gözlük, eldiven, önlük', graph: { x: null, y: 1, name: 0, rows: row => /kJ/.test(row[1]), title: 'Elektronu koparma enerjisi' }, controlled: 'Su miktarı, parça büyüklüğü' },
  'optics-lab': { subject: 'Fizik', aim: 'Işığın sudan ve havadan geçerken nasıl kırıldığını ölçmek ve suyun kırılma indisini bulmak.', tools: 'Lazer, su tankı, açıölçer', graph: { x: 1, y: 2, name: 0 } },
  circuit: { subject: 'Fizik', aim: 'Akımı ampulden önce ve sonra ölçmek, gerilim ile akımın ilişkisini bulmak.', tools: 'Pil, anahtar, ampul, iki ampermetre, kablo', graph: { x: 0, y: 2 }, controlled: 'Ampul' },
  spring: { subject: 'Fizik', aim: 'Yaya asılan kütlenin uzamayı ve salınım periyodunu nasıl değiştirdiğini bulmak.', tools: 'Yay, 100, 200 ve 400 g kütle, cetvel, kronometre', graph: { x: 0, y: 3 }, controlled: 'Yay (k = 20 N/m)' },
  faraday: { subject: 'Fizik', aim: 'Yıldırımda içeridekini neyin koruduğunu, tek bir şeyi değiştirerek sınamak.', tools: 'Yüksek gerilim üreteci, plastik ve metal kabin, alan sensörü', graph: { x: null, y: 1, name: 0 }, controlled: 'Gerilim (1 000 000 V)' },
  'bio-lab': { subject: 'Biyoloji', aim: 'Soğan kökünde hücre bölünmesinin evrelerini saymak ve ilacın hangi evreyi durdurduğunu bulmak.', tools: 'Mikroskop, soğan kökü preparatı, ilaçlı preparat', graph: { x: null, y: 1, name: 0 } },
  'field-lab': { subject: 'Biyoloji', aim: 'Üç bölgenin canlı çeşitliliğini fotokapan sayımıyla karşılaştırmak.', tools: 'Fotokapan, tanı anahtarı', controlled: 'Kapan sayısı ve süresi' },
  'plant-lab': { subject: 'Biyoloji', aim: 'Işık arttıkça su bitkisinin çıkardığı oksijenin nasıl değiştiğini ve artışı neyin sınırladığını bulmak.', tools: 'Su bitkisi, ölçekli bardak, LED lamba, cetvel, karbonat', graph: { x: 1, y: 2 }, controlled: 'Bitki, su miktarı ve sıcaklık' },
  'piano-lab': { subject: 'Fizik · Müzik', aim: 'Notaların frekanslarını ölçüp bir oktavın ve yarım sesin oranını bulmak.', tools: 'Piyano, frekans ölçer', graph: { x: null, y: 1, name: 0 } },
  'guitar-lab': { subject: 'Fizik · Müzik', aim: 'Bir telin sesinin inceliğini neyin belirlediğini bulmak.', tools: 'Gitar, frekans ölçer', graph: { x: 0, y: 3, rows: row => row[1] === '60,0 N' } }
}

/** "−58 °C" → -58, "1.000,5 m" → 1000.5. null without a number. */
export function numberOf(cell) {
  const text = String(cell ?? '').replace(/[−–]/g, '-').match(/-?\d[\d.]*(,\d+)?/)?.[0]
  if (!text) return null
  return Number(text.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'))
}
/** The unit behind the first number: "7,7 km/s" → "km/s". */
export const unitOf = cell => String(cell ?? '').match(/\d\s*([^\d\s.,][^\s]*)\s*$/)?.[1] ?? ''

/** Tick step 1, 2 or 5 times a power of ten, so that the millimetres are easy to count. */
export function scaleOf(values, boxes) {
  const low = Math.min(0, ...values), high = Math.max(0, ...values), raw = (high - low || 1) / boxes, power = 10 ** Math.floor(Math.log10(raw))
  for (const factor of [1, 2, 5, 10, 20]) {
    const step = factor * power, from = Math.floor(low / step + 1e-9) * step
    if (from + step * boxes >= high - 1e-9) return { step, from }
  }
}

/** Points for the graph of a saved page, or null when the table has too few numbers. */
export function graphOf(id, { rows = [], columns = [] }) {
  const plan = REPORTS[id]?.graph
  if (!plan) return null
  const points = rows.filter(plan.rows ?? (() => true)).map((row, i) => ({ x: plan.x === null ? i + 1 : numberOf(row[plan.x]), y: numberOf(row[plan.y]), name: plan.name === undefined ? '' : String(row[plan.name]), row })).filter(({ x, y }) => x !== null && y !== null)
  if (points.length < 2) return null
  const label = i => [columns[i], unitOf(points[0].row[i]) && `(${unitOf(points[0].row[i])})`].filter(Boolean).join(' ')
  return { points, bars: plan.x === null, x: plan.x === null ? columns[plan.name] ?? '' : label(plan.x), y: plan.title ? `${plan.title} (${unitOf(points[0].row[plan.y])})` : label(plan.y) }
}

/** A PDF whose pages are JPEG pictures in A4 size. No library, works offline. */
export function pdfOf(pages) {
  const encoder = new TextEncoder(), parts = [], offsets = []
  let size = 0
  const add = part => { const bytes = typeof part === 'string' ? encoder.encode(part) : part; parts.push(bytes); size += bytes.length }
  const object = (n, ...body) => { offsets[n] = size; add(`${n} 0 obj\n`); body.forEach(add); add('\nendobj\n') }
  add('%PDF-1.4\n')
  object(1, '<< /Type /Catalog /Pages 2 0 R >>')
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`)
  pages.forEach(({ jpeg, width, height }, i) => {
    const n = 3 + i * 3, draw = 'q 595.28 0 0 841.89 0 0 cm /P Do Q'
    object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /P ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`)
    object(n + 1, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`)
    object(n + 2, `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream')
  })
  const start = size, count = pages.length * 3 + 3
  add(`xref\n0 ${count}\n0000000000 65535 f \n${Array.from({ length: count - 1 }, (_, i) => String(offsets[i + 1]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)
  return new Blob(parts, { type: 'application/pdf' })
}
