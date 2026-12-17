// Accents and vowel signs, once they are apart from their letters. Spelled out
// because not every phone knows \p{M}.
const MARKS = /[\u0300-\u036f\u0591-\u05c7\u064b-\u065f\u0670]/g;

/** For searching in any language: "cafe" also finds "Café". */
export const simpleText = (text: string): string =>
  text.normalize('NFKD').replace(MARKS, '').toLowerCase().trim();
