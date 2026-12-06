/* IRON: original schematic muscle map. No third-party illustration assets. */
(function (root) {
  'use strict';

  const labels = Object.freeze({
    chest: 'Грудные мышцы',
    lats: 'Широчайшие мышцы спины',
    upperBack: 'Ромбовидные мышцы',
    traps: 'Трапециевидные мышцы',
    frontDelts: 'Передняя часть дельтовидных мышц',
    sideDelts: 'Средняя часть дельтовидных мышц',
    rearDelts: 'Задняя часть дельтовидных мышц',
    biceps: 'Бицепсы',
    triceps: 'Трицепсы',
    forearms: 'Мышцы предплечий',
    abs: 'Прямая мышца живота',
    obliques: 'Косые мышцы живота',
    quads: 'Квадрицепсы',
    adductors: 'Приводящие мышцы бедра',
    hamstrings: 'Задняя поверхность бедра',
    glutes: 'Ягодичные мышцы',
    calves: 'Икроножные мышцы',
    spinalErectors: 'Разгибатели позвоночника'
  });
  const muscleKeys = Object.freeze(Object.keys(labels));
  const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let sequence = 0;

  // Paths use a right half-body coordinate system. Left and right are mirrored.
  // The map indicates approximate regions only; it is not a force or activation scale.
  const front = [
    ['traps', 'M12 73 Q21 76 36 82 L47 90 Q28 86 16 89 Z'],
    ['frontDelts', 'M47 91 Q62 88 68 100 Q66 116 57 125 Q51 118 46 115 Q51 103 47 91 Z'],
    ['sideDelts', 'M69 100 Q77 108 80 123 L76 136 Q69 132 63 128 Q70 118 69 100 Z'],
    ['chest', 'M4 95 Q24 88 45 93 Q52 105 47 123 Q36 139 7 141 L3 126 Z'],
    ['biceps', 'M59 130 Q70 133 75 143 Q76 162 68 177 Q61 180 59 171 Q58 155 55 143 Z'],
    ['triceps', 'M77 137 Q83 151 81 169 L76 180 L72 174 Q78 156 74 143 Z'],
    ['forearms', 'M69 184 Q77 180 81 185 Q86 199 89 220 L85 234 L78 232 Q75 213 69 202 Z'],
    ['forearms', 'M82 184 Q88 199 94 220 L91 233 L88 229 Q90 215 82 197 Z'],
    ['abs', 'M4 148 Q10 145 19 148 L18 161 Q11 165 3 162 Z'],
    ['abs', 'M3 166 Q11 167 18 165 L17 179 Q10 183 3 179 Z'],
    ['abs', 'M3 184 Q10 186 17 182 L17 197 Q10 201 3 198 Z'],
    ['abs', 'M3 202 Q11 205 17 201 L18 215 Q11 222 4 224 Z'],
    ['obliques', 'M26 146 Q38 144 45 136 Q43 164 36 177 L24 171 Z'],
    ['obliques', 'M24 176 L35 181 L33 199 L21 211 Z'],
    ['adductors', 'M7 247 Q12 243 16 248 L13 272 L8 294 L5 278 L3 260 Z'],
    ['quads', 'M22 246 Q35 247 38 259 L32 291 Q29 314 25 329 Q18 331 15 317 Q16 287 18 266 Z'],
    ['quads', 'M39 253 Q47 271 44 295 Q41 316 33 329 L29 323 Q34 300 39 281 Z'],
    ['quads', 'M14 285 L20 314 Q25 330 17 341 L9 332 Q10 308 14 285 Z'],
    ['quads', 'M17 247 L14 273 L8 304 Q7 273 12 255 Z']
  ];
  const back = [
    ['traps', 'M4 74 L13 74 Q25 79 46 87 L37 101 L20 114 L4 145 Z'],
    ['upperBack', 'M23 116 Q31 107 39 105 L43 123 Q35 139 17 151 L7 157 Z'],
    ['rearDelts', 'M48 92 Q62 88 69 102 Q71 119 59 130 L45 119 Q51 105 48 92 Z'],
    ['sideDelts', 'M71 104 Q78 112 80 127 L77 137 L67 132 Q73 121 71 104 Z'],
    ['lats', 'M45 130 Q48 152 41 172 L30 203 L17 213 L16 171 Q29 155 45 130 Z'],
    ['triceps', 'M60 134 Q72 133 77 144 L78 163 L70 180 Q61 178 60 164 L56 147 Z'],
    ['triceps', 'M78 144 L81 169 L76 181 L72 176 Q78 162 78 144 Z'],
    ['forearms', 'M69 185 Q77 181 82 187 L91 220 L88 235 L80 232 Q78 211 71 201 Z'],
    ['forearms', 'M84 188 L95 221 L92 234 L90 229 Q91 213 84 188 Z'],
    ['spinalErectors', 'M5 158 L12 156 L15 189 L13 212 L5 221 Z'],
    ['glutes', 'M6 217 Q25 207 37 216 Q46 226 44 241 Q34 258 8 254 L4 240 Z'],
    ['hamstrings', 'M12 258 Q24 262 28 257 L27 292 L21 329 L14 337 L10 321 Z'],
    ['hamstrings', 'M32 257 L42 249 Q46 269 42 293 L33 331 L27 335 Q31 307 32 288 Z'],
    ['calves', 'M16 348 Q26 342 28 354 Q29 372 23 393 L18 402 L14 387 L11 371 Z'],
    ['calves', 'M31 347 Q40 356 38 372 L33 393 L26 400 Q30 381 31 366 Z']
  ];

  const body = 'M0 72 L12 72 L16 79 Q34 82 49 88 Q68 85 76 101 Q86 120 85 142 L85 166 Q87 181 93 200 L100 227 L100 244 L95 252 L91 245 L89 257 L84 257 L80 250 L79 239 Q76 220 69 204 L63 186 L57 166 L52 148 Q46 163 42 180 L39 207 Q46 221 47 238 L48 260 Q50 286 43 310 L38 337 Q44 352 41 376 L33 409 L32 426 L40 440 Q39 447 29 447 L17 444 L16 436 L18 414 L17 396 L11 373 Q7 355 10 341 L8 324 L4 290 L1 267 L0 260 L-1 267 L-4 290 L-8 324 L-10 341 Q-7 355 -11 373 L-17 396 L-18 414 L-16 436 L-17 444 L-29 447 Q-39 447 -40 440 L-32 426 L-33 409 L-41 376 Q-44 352 -38 337 L-43 310 Q-50 286 -48 260 L-47 238 Q-46 221 -39 207 L-42 180 Q-46 163 -52 148 L-57 166 L-63 186 L-69 204 Q-76 220 -79 239 L-80 250 L-84 257 L-89 257 L-91 245 L-95 252 L-100 244 L-100 227 L-93 200 Q-87 181 -85 166 L-85 142 Q-86 120 -76 101 Q-68 85 -49 88 Q-34 82 -16 79 L-12 72 Z';

  const definitions = `
    <linearGradient id="BODY_ID" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#28323b"/><stop offset="1" stop-color="#1b232b"/></linearGradient>
    <linearGradient id="PRIMARY_ID" x1="0" y1="0" x2="0.8" y2="1"><stop stop-color="#d6ff7e"/><stop offset="1" stop-color="#a7dc47"/></linearGradient>
    <linearGradient id="SECONDARY_ID" x1="0" y1="0" x2="0.8" y2="1"><stop stop-color="#9ec8da"/><stop offset="1" stop-color="#6d9cb0"/></linearGradient>`;

  function label(key) { return labels[key] || String(key == null ? '' : key); }
  function render(primary = [], secondary = [], options = {}) {
    const main = new Set((Array.isArray(primary) ? primary : [primary]).filter(k => labels[k]));
    const assist = new Set((Array.isArray(secondary) ? secondary : [secondary]).filter(k => labels[k] && !main.has(k)));
    const compact = !!options.compact;
    const uid = 'iron-anatomy-' + (++sequence);
    const ids = { body: uid + '-body', primary: uid + '-primary', secondary: uid + '-secondary' };
    const paint = key => main.has(key) ? `url(#${ids.primary})` : assist.has(key) ? `url(#${ids.secondary})` : '#35424d';
    const stroke = key => main.has(key) ? '#80ad35' : assist.has(key) ? '#587f91' : '#53616d';
    const outline = (rear) => `
      <path d="${body}" fill="url(#${ids.body})" stroke="#5b6873" stroke-width="1.2"/>
      <path d="M-12 73 L-12 64 M12 73 L12 64" stroke="#5b6873" fill="none" stroke-width="1.2"/>
      <path d="M-23 31 Q-25 13 0 10 Q25 13 23 31 L21 49 Q15 66 0 69 Q-15 66 -21 49 Z" fill="#29343e" stroke="#687580" stroke-width="1.2"/>
      ${rear ? '<path d="M0 77 L0 217" stroke="#4e5d68" stroke-width="1" stroke-dasharray="1 5"/>' : '<path d="M-12 81 L0 87 L12 81 M0 96 L0 139" fill="none" stroke="#5b6873" stroke-width="1.1"/>'}
      <path d="M-30 344 Q-22 350 -14 343 M14 343 Q22 350 30 344" fill="none" stroke="#5b6873" stroke-width="1.1"/>
      ${rear ? '<path d="M0 220 L0 252 M-19 401 L-23 424 M19 401 L23 424" fill="none" stroke="#56646f" stroke-width="1.2"/>' : '<path d="M-36 216 Q-26 234 -7 244 M36 216 Q26 234 7 244 M-24 350 L-22 405 M24 350 L22 405" fill="none" stroke="#56646f" stroke-width="1.2"/>'}`;
    const group = (paths, x, rear) => `<g transform="translate(${x} 8)">${outline(rear)}${paths.map(([key, d]) => `<g data-muscle="${key}" fill="${paint(key)}" stroke="${stroke(key)}" stroke-width="0.8" stroke-linejoin="round"><path d="${d}"/><path d="${d}" transform="scale(-1 1)"/></g>`).join('')}</g>`;
    const mainNames = [...main].map(label);
    const secondaryNames = [...assist].map(label);
    const description = `Спереди и сзади. Основные мышцы: ${mainNames.join(', ') || 'не указаны'}. Дополнительные мышцы: ${secondaryNames.join(', ') || 'не указаны'}. Схема показывает приблизительные области мышц, а не величину нагрузки.`;
    const defs = definitions.replaceAll('BODY_ID', ids.body).replaceAll('PRIMARY_ID', ids.primary).replaceAll('SECONDARY_ID', ids.secondary);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 500" role="img" aria-labelledby="${uid}-title ${uid}-desc" class="muscle-map" style="width:100%;height:auto;display:block;max-height:${compact ? '180px' : '380px'}"><title id="${uid}-title">${escape(options.title || 'Работающие мышцы')}</title><desc id="${uid}-desc">${escape(description)}</desc><defs>${defs}</defs><ellipse cx="140" cy="459" rx="49" ry="5" fill="#12181f"/><ellipse cx="400" cy="459" rx="49" ry="5" fill="#12181f"/>${group(front,140,false)}${group(back,400,true)}<g fill="#a8b4bf" font-family="system-ui,-apple-system,BlinkMacSystemFont,sans-serif" font-size="16" font-weight="500" text-anchor="middle"><text x="140" y="487">Спереди</text><text x="400" y="487">Сзади</text></g></svg>`;
    if (compact) return svg;
    return `<figure class="anatomy-figure" style="margin:0">${svg}<figcaption class="anatomy-legend" style="font-size:14px;line-height:1.5"><p style="margin:10px 0 5px"><span aria-hidden="true" style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#c9fa55;margin-right:7px"></span><strong style="color:#d6f89b">Основные</strong><br>${escape(mainNames.join(', ') || 'Не указаны')}</p>${secondaryNames.length ? `<p style="margin:8px 0"><span aria-hidden="true" style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#87b5ca;margin-right:7px"></span><strong style="color:#9dc9db">Дополнительные</strong><br>${escape(secondaryNames.join(', '))}</p>` : ''}<p style="color:#8f9ba7;font-size:12px;margin:10px 0 0">Схема мышечных групп. Цвет обозначает роль мышц, а не силу нагрузки.</p></figcaption></figure>`;
  }

  root.IRON_ANATOMY = Object.freeze({ render, label, muscleKeys });
  if (typeof module !== 'undefined' && module.exports) module.exports = root.IRON_ANATOMY;
})(typeof window !== 'undefined' ? window : globalThis);
