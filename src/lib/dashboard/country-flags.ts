/**
 * Converts an ISO 3166-1 alpha-2 country code to its corresponding flag emoji.
 *
 * The conversion uses Unicode Regional Indicator Symbols where each letter A-Z
 * maps to Unicode characters U+1F1E6 to U+1F1FF. For example:
 * - "US" → U+1F1FA U+1F1F8 → 🇺🇸
 * - "GB" → U+1F1EC U+1F1E7 → 🇬🇧
 *
 * @param countryCode - ISO 3166-1 alpha-2 country code (e.g., "US", "GB", "DE")
 * @returns The flag emoji for the country, or empty string if invalid/missing
 *
 * @example
 * getCountryFlag("US") // Returns "🇺🇸"
 * getCountryFlag("GB") // Returns "🇬🇧"
 * getCountryFlag("") // Returns ""
 */
export function getCountryFlag(countryCode: string): string {
  if (!countryCode || countryCode.length !== 2) {
    return "";
  }

  // Convert each character to a regional indicator symbol
  // A (65) maps to U+1F1E6, B (66) maps to U+1F1E7, etc.
  const codePoints = countryCode
    .toUpperCase()
    .split("")
    .map((char) => {
      const charCode = char.charCodeAt(0);
      // Verify it's a valid A-Z character
      if (charCode < 65 || charCode > 90) {
        return null;
      }
      return 0x1f1e6 + charCode - 65;
    });

  // If any character was invalid, return empty string
  if (codePoints.some((cp) => cp === null)) {
    return "";
  }

  return String.fromCodePoint(...(codePoints as number[]));
}
