import type { SimilarityTier } from './types.ts';

export interface LabColor {
  l: number;
  a: number;
  b: number;
}

/**
 * Konvertiert sRGB Hex (#RRGGBB) in D65/2° CIELAB.
 * Wird ausschließlich für verifizierte RAL-Referenzwerte oder explizit
 * als Referenz gekennzeichnete Farbmesswerte genutzt.
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToLab(r: number, g: number, b: number): LabColor {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };

  const rl = toLinear(r);
  const gl = toLinear(g);
  const bl = toLinear(b);

  // sRGB -> XYZ (D65)
  const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
  const y = (rl * 0.2126729 + gl * 0.7151522 + bl * 0.0721750) / 1.00000;
  const z = (rl * 0.0193339 + gl * 0.1191920 + bl * 0.9503041) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    l: Number((116 * fy - 16).toFixed(2)),
    a: Number((500 * (fx - fy)).toFixed(2)),
    b: Number((200 * (fy - fz)).toFixed(2)),
  };
}

export function hexToLab(hex: string): LabColor | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  return rgbToLab(rgb.r, rgb.g, rgb.b);
}

/**
 * Exakte Berechnung der Farbdifferenz nach CIEDE2000 (Delta E 2000).
 * Parameter kL = kC = kH = 1 (Standard-Referenzbedingungen).
 */
export function calculateDeltaE2000(lab1: LabColor, lab2: LabColor): number {
  const deg2rad = (deg: number) => (deg * Math.PI) / 180;
  const rad2deg = (rad: number) => (rad * 180) / Math.PI;

  const c1 = Math.sqrt(lab1.a * lab1.a + lab1.b * lab1.b);
  const c2 = Math.sqrt(lab2.a * lab2.a + lab2.b * lab2.b);
  const cBar = (c1 + c2) / 2;

  const cBar7 = Math.pow(cBar, 7);
  const g = 0.5 * (1 - Math.sqrt(cBar7 / (cBar7 + Math.pow(25, 7))));

  const a1Prime = (1 + g) * lab1.a;
  const a2Prime = (1 + g) * lab2.a;

  const c1Prime = Math.sqrt(a1Prime * a1Prime + lab1.b * lab1.b);
  const c2Prime = Math.sqrt(a2Prime * a2Prime + lab2.b * lab2.b);

  const getHuePrime = (bVal: number, aPrime: number) => {
    if (bVal === 0 && aPrime === 0) return 0;
    const h = rad2deg(Math.atan2(bVal, aPrime));
    return h >= 0 ? h : h + 360;
  };

  const h1Prime = getHuePrime(lab1.b, a1Prime);
  const h2Prime = getHuePrime(lab2.b, a2Prime);

  const deltaLPrime = lab2.l - lab1.l;
  const deltaCPrime = c2Prime - c1Prime;

  let deltahPrime = 0;
  if (c1Prime * c2Prime !== 0) {
    const diff = h2Prime - h1Prime;
    if (Math.abs(diff) <= 180) {
      deltahPrime = diff;
    } else if (diff > 180) {
      deltahPrime = diff - 360;
    } else {
      deltahPrime = diff + 360;
    }
  }

  const deltaHPrime = 2 * Math.sqrt(c1Prime * c2Prime) * Math.sin(deg2rad(deltahPrime / 2));

  const lBarPrime = (lab1.l + lab2.l) / 2;
  const cBarPrime = (c1Prime + c2Prime) / 2;

  let hBarPrime = h1Prime + h2Prime;
  if (c1Prime * c2Prime !== 0) {
    if (Math.abs(h1Prime - h2Prime) <= 180) {
      hBarPrime = (h1Prime + h2Prime) / 2;
    } else if (h1Prime + h2Prime < 360) {
      hBarPrime = (h1Prime + h2Prime + 360) / 2;
    } else {
      hBarPrime = (h1Prime + h2Prime - 360) / 2;
    }
  }

  const t =
    1 -
    0.17 * Math.cos(deg2rad(hBarPrime - 30)) +
    0.24 * Math.cos(deg2rad(2 * hBarPrime)) +
    0.32 * Math.cos(deg2rad(3 * hBarPrime + 6)) -
    0.20 * Math.cos(deg2rad(4 * hBarPrime - 63));

  const deltaTheta = 30 * Math.exp(-Math.pow((hBarPrime - 275) / 25, 2));
  const cBarPrime7 = Math.pow(cBarPrime, 7);
  const rc = 2 * Math.sqrt(cBarPrime7 / (cBarPrime7 + Math.pow(25, 7)));

  const lBarMinus50Sq = Math.pow(lBarPrime - 50, 2);
  const sl = 1 + (0.015 * lBarMinus50Sq) / Math.sqrt(20 + lBarMinus50Sq);
  const sc = 1 + 0.045 * cBarPrime;
  const sh = 1 + 0.015 * cBarPrime * t;
  const rt = -Math.sin(deg2rad(2 * deltaTheta)) * rc;

  const dE = Math.sqrt(
    Math.pow(deltaLPrime / sl, 2) +
      Math.pow(deltaCPrime / sc, 2) +
      Math.pow(deltaHPrime / sh, 2) +
      rt * (deltaCPrime / sc) * (deltaHPrime / sh)
  );

  return Number(dE.toFixed(2));
}

export function classifySimilarityTier(deltaE: number | null | undefined): SimilarityTier {
  if (deltaE === null || deltaE === undefined || Number.isNaN(deltaE)) {
    return 'Mittlere Ähnlichkeit';
  }
  if (deltaE <= 2.5) return 'Sehr hohe Ähnlichkeit';
  if (deltaE <= 5.5) return 'Hohe Ähnlichkeit';
  if (deltaE <= 10.5) return 'Mittlere Ähnlichkeit';
  return 'Geringe Ähnlichkeit';
}

export function describeColorComparison(lab1: LabColor, lab2: LabColor): {
  lightnessText: string;
  chromaText: string;
  hueAngle1: number;
  hueAngle2: number;
} {
  const dL = lab2.l - lab1.l;
  const c1 = Math.sqrt(lab1.a ** 2 + lab1.b ** 2);
  const c2 = Math.sqrt(lab2.a ** 2 + lab2.b ** 2);
  const dC = c2 - c1;

  const lightnessText =
    Math.abs(dL) < 1.5
      ? 'Gleiche Helligkeit'
      : dL > 0
      ? `Heller (+${dL.toFixed(1)} L*)`
      : `Dunkler (${dL.toFixed(1)} L*)`;

  const chromaText =
    Math.abs(dC) < 1.5
      ? 'Gleiche Sättigung'
      : dC > 0
      ? `Gesättigter (+${dC.toFixed(1)} C*)`
      : `Gedeckter (${dC.toFixed(1)} C*)`;

  const hueAngle1 = Math.round((Math.atan2(lab1.b, lab1.a) * 180) / Math.PI + 360) % 360;
  const hueAngle2 = Math.round((Math.atan2(lab2.b, lab2.a) * 180) / Math.PI + 360) % 360;

  return { lightnessText, chromaText, hueAngle1, hueAngle2 };
}
