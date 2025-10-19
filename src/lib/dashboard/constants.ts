/**
 * Dashboard Constants
 *
 * Centralized constants for the dashboard application including
 * countries, languages, industries, and niches.
 */

export interface CountryOption {
  code: string;
  label: string;
}

export interface LanguageOption {
  code: string;
  label: string;
}

/**
 * List of countries with ISO 3166-1 alpha-2 codes
 */
export const COUNTRIES: CountryOption[] = [
  { code: "US", label: "United States" },
  { code: "GB", label: "United Kingdom" },
  { code: "CA", label: "Canada" },
  { code: "AU", label: "Australia" },
  { code: "DE", label: "Germany" },
  { code: "FR", label: "France" },
  { code: "ES", label: "Spain" },
  { code: "IT", label: "Italy" },
  { code: "NL", label: "Netherlands" },
  { code: "SE", label: "Sweden" },
  { code: "NO", label: "Norway" },
  { code: "DK", label: "Denmark" },
  { code: "FI", label: "Finland" },
  { code: "PL", label: "Poland" },
  { code: "BE", label: "Belgium" },
  { code: "CH", label: "Switzerland" },
  { code: "AT", label: "Austria" },
  { code: "IE", label: "Ireland" },
  { code: "PT", label: "Portugal" },
  { code: "GR", label: "Greece" },
  { code: "CZ", label: "Czech Republic" },
  { code: "HU", label: "Hungary" },
  { code: "RO", label: "Romania" },
  { code: "JP", label: "Japan" },
  { code: "KR", label: "South Korea" },
  { code: "CN", label: "China" },
  { code: "IN", label: "India" },
  { code: "SG", label: "Singapore" },
  { code: "HK", label: "Hong Kong" },
  { code: "MY", label: "Malaysia" },
  { code: "TH", label: "Thailand" },
  { code: "ID", label: "Indonesia" },
  { code: "PH", label: "Philippines" },
  { code: "VN", label: "Vietnam" },
  { code: "BR", label: "Brazil" },
  { code: "MX", label: "Mexico" },
  { code: "AR", label: "Argentina" },
  { code: "CL", label: "Chile" },
  { code: "CO", label: "Colombia" },
  { code: "ZA", label: "South Africa" },
  { code: "AE", label: "United Arab Emirates" },
  { code: "SA", label: "Saudi Arabia" },
  { code: "IL", label: "Israel" },
  { code: "TR", label: "Turkey" },
  { code: "NZ", label: "New Zealand" },
];

/**
 * List of languages with ISO 639-1 codes
 */
export const LANGUAGES: LanguageOption[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "it", label: "Italian" },
  { code: "pt", label: "Portuguese" },
  { code: "nl", label: "Dutch" },
  { code: "sv", label: "Swedish" },
  { code: "no", label: "Norwegian" },
  { code: "da", label: "Danish" },
  { code: "fi", label: "Finnish" },
  { code: "pl", label: "Polish" },
  { code: "cs", label: "Czech" },
  { code: "hu", label: "Hungarian" },
  { code: "ro", label: "Romanian" },
  { code: "el", label: "Greek" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "zh", label: "Chinese (Simplified)" },
  { code: "zh-TW", label: "Chinese (Traditional)" },
  { code: "hi", label: "Hindi" },
  { code: "ar", label: "Arabic" },
  { code: "he", label: "Hebrew" },
  { code: "tr", label: "Turkish" },
  { code: "ru", label: "Russian" },
  { code: "uk", label: "Ukrainian" },
  { code: "th", label: "Thai" },
  { code: "vi", label: "Vietnamese" },
  { code: "id", label: "Indonesian" },
  { code: "ms", label: "Malay" },
  { code: "tl", label: "Tagalog" },
];

/**
 * List of common industries
 */
export const INDUSTRIES: string[] = [
  "Technology",
  "E-commerce",
  "Finance",
  "Healthcare",
  "Education",
  "Real Estate",
  "Travel & Hospitality",
  "Food & Beverage",
  "Fashion & Apparel",
  "Sports & Fitness",
  "Entertainment & Media",
  "Automotive",
  "Home & Garden",
  "Beauty & Cosmetics",
  "Professional Services",
  "Manufacturing",
  "Retail",
  "Telecommunications",
  "Energy & Utilities",
  "Agriculture",
  "Construction",
  "Transportation & Logistics",
  "Gaming",
  "Insurance",
  "Legal Services",
  "Marketing & Advertising",
  "Non-Profit",
  "Pharmaceuticals",
  "Consumer Electronics",
  "Software & SaaS",
  "Other",
];

/**
 * List of common niches
 */
export const NICHES: string[] = [
  "B2B SaaS",
  "B2C E-commerce",
  "Marketplace",
  "Mobile Apps",
  "Cloud Services",
  "AI & Machine Learning",
  "Cybersecurity",
  "FinTech",
  "HealthTech",
  "EdTech",
  "PropTech",
  "FoodTech",
  "Fashion Tech",
  "Beauty & Wellness",
  "Fitness & Health",
  "Streaming Services",
  "Social Media",
  "Gaming & Esports",
  "Blockchain & Crypto",
  "IoT & Smart Devices",
  "Sustainable Products",
  "Luxury Goods",
  "Pet Care",
  "Baby & Parenting",
  "Senior Care",
  "Home Services",
  "Event Planning",
  "Photography & Video",
  "Freelance Services",
  "Consulting",
  "Other",
];
