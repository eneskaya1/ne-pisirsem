/**
 * Search-friendly form of a string: Turkish-aware lowercase, then Turkish letters folded to ASCII,
 * so "Salça", "salca" and "SALÇA" all match.
 */
export function normalizeText(s: string): string {
  return s
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/i̇/g, 'i') // dotted capital İ lowercased by non-Turkish runtimes
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/\s+/g, ' ')
    .trim();
}
