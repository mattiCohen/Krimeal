// שיפור תמונה בדפדפן, לפני ההעלאה: תאורה, ניגודיות, צבעים חמים, הבלטת המרכז וחדות.
// התמונה נשארת אותה תמונה, רק נראית "מוגשת" יותר. בנוסף היא מוקטנת לגודל סביר לאתר.

const MAX_SIDE = 2400;

function percentile(hist, total, p) {
  const target = total * p;
  let acc = 0;
  for (let i = 0; i < 256; i += 1) {
    acc += hist[i];
    if (acc >= target) return i / 255;
  }
  return 1;
}

async function loadBitmap(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    // דפדפנים ישנים: טעינה דרך <img>
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/**
 * @param {File} file
 * @param {{ warm?: boolean }} options  warm=true לאוכל (גוונים חמים יותר), false לחדרים
 * @returns {Promise<File>} קובץ JPEG משופר
 */
export async function enhancePhoto(file, { warm = true } = {}) {
  const bmp = await loadBitmap(file);
  const srcW = bmp.width;
  const srcH = bmp.height;
  const scale = Math.min(1, MAX_SIDE / Math.max(srcW, srcH));
  const w = Math.round(srcW * scale);
  const h = Math.round(srcH * scale);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  if (bmp.close) bmp.close();

  const image = ctx.getImageData(0, 0, w, h);
  const d = image.data;
  const n = w * h;

  // 1. היסטוגרמה של הבהירות
  const hist = new Uint32Array(256);
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) {
    const l = (299 * d[i] + 587 * d[i + 1] + 114 * d[i + 2]) / 1000;
    hist[l | 0] += 1;
    sum += l;
  }
  const lo = Math.min(percentile(hist, n, 0.005), 0.12);
  const hi = Math.max(percentile(hist, n, 0.995), 0.8);
  const mean = Math.min(0.95, Math.max(0.05, (sum / n / 255 - lo) / (hi - lo)));
  const gamma = Math.min(1.1, Math.max(0.75, Math.log(0.52) / Math.log(mean)));

  // 2. טבלת המרה: פריסת טווח הבהירות, הבהרה עדינה וניגודיות רכה
  const lut = new Float32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let v = Math.min(1, Math.max(0, (i / 255 - lo) / (hi - lo)));
    v **= gamma;
    const s = v * v * (3 - 2 * v);
    lut[i] = v + (s - v) * 0.35;
  }

  // 3. רוויה, חום ותאורה ממוקדת במרכז (וינייטה)
  const sat = 1.18;
  const [wr, wg, wb] = warm ? [1.03, 1.01, 0.96] : [1.015, 1, 0.985];
  const cx = w / 2;
  const cy = h / 2;
  for (let y = 0, p = 0; y < h; y += 1) {
    const dy = (y - cy) / cy;
    for (let x = 0; x < w; x += 1, p += 4) {
      const dx = (x - cx) / cx;
      const dist = Math.min(1, (dx * dx + dy * dy) / 2);
      const vig = 1 - 0.32 * dist ** 1.2;
      let r = lut[d[p]];
      let g = lut[d[p + 1]];
      let b = lut[d[p + 2]];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      r = (l + (r - l) * sat) * wr * vig;
      g = (l + (g - l) * sat) * wg * vig;
      b = (l + (b - l) * sat) * wb * vig;
      d[p] = r * 255;
      d[p + 1] = g * 255;
      d[p + 2] = b * 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  // 4. חדות (unsharp mask): מוסיפים את ההפרש בין התמונה לגרסה מטושטשת שלה
  const blurCanvas = document.createElement('canvas');
  blurCanvas.width = w;
  blurCanvas.height = h;
  const bctx = blurCanvas.getContext('2d', { willReadFrequently: true });
  bctx.filter = 'blur(2px)';
  bctx.drawImage(canvas, 0, 0);
  const blurred = bctx.getImageData(0, 0, w, h).data;
  const sharp = ctx.getImageData(0, 0, w, h);
  const s = sharp.data;
  for (let i = 0; i < s.length; i += 4) {
    for (let c = 0; c < 3; c += 1) {
      const diff = s[i + c] - blurred[i + c];
      if (diff > 2 || diff < -2) s[i + c] += diff * 0.6;
    }
  }
  ctx.putImageData(sharp, 0, 0);

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('שיפור התמונה נכשל'))), 'image/jpeg', 0.9);
  });
  const name = file.name.replace(/\.[^.]+$/, '') || 'photo';
  return new File([blob], `${name}.jpg`, { type: 'image/jpeg' });
}

// בלי שיפור: רק מקטינים תמונות ענקיות (למשל 5472×3648 ממצלמה) כדי שיעלו מהר
export async function shrinkPhoto(file) {
  if (file.size < 2.5 * 1024 * 1024 && file.type !== 'image/png') return file;
  const bmp = await loadBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  if (bmp.close) bmp.close();
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('הקטנת התמונה נכשלה'))), 'image/jpeg', 0.9);
  });
  const name = file.name.replace(/\.[^.]+$/, '') || 'photo';
  return new File([blob], `${name}.jpg`, { type: 'image/jpeg' });
}
