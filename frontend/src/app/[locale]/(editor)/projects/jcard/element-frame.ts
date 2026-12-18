// Un nombre positif, au centième près comme en base (numeric(6,2)) : « 12 », « 12,5 », « 12.25 ».
const DECIMAL_PATTERN = /^(\d+)(?:[.,](\d{1,2}))?$/;

function parseDecimal(text: string): number | null {
  const match = DECIMAL_PATTERN.exec(text);
  if (match === null) {
    return null;
  }
  return Number(`${match[1]}.${match[2] ?? '0'}`);
}

// Une cote saisie, en millimètres : « 12,5 », « 12,5 mm » ou « 12.5mm ». L'unité et les espaces,
// que le champ affiche et que la saisie peut garder, ne comptent pas. null si elle ne se lit pas.
export function parseMillimetres(text: string): number | null {
  return parseDecimal(text.replace(/\s/g, '').replace(/mm$/i, ''));
}

// Un angle saisi, en degrés : « 90 » ou « 90° ». null s'il ne se lit pas.
export function parseDegrees(text: string): number | null {
  return parseDecimal(text.replace(/\s/g, '').replace(/°$/, ''));
}

// L'API garde les cotes au centième, comme la base (numeric(6,2)) : une cote calculée s'arrondit
// avant de partir, sinon l'API la refuse (63,4125 + 27,5 donnerait 90,9125 mm).
export function roundToHundredth(value: number): number {
  return Math.round(value * 100) / 100;
}

// Un angle s'écrit d'une seule façon, entre 0 et 360° : un quart de tour depuis 270° donne 0°.
const FULL_TURN_DEGREES = 360;

export function turnedBy(rotationDegrees: number, turnDegrees: number): number {
  return roundToHundredth(
    (rotationDegrees + turnDegrees + FULL_TURN_DEGREES) % FULL_TURN_DEGREES,
  );
}
