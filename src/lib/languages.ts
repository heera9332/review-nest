export interface SupportedLanguage {
  code: string
  label: string
  nativeName?: string
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: 'en', label: 'English', nativeName: 'English' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'gu', label: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'mr', label: 'Marathi', nativeName: 'मराठी' },
  { code: 'bn', label: 'Bengali', nativeName: 'বাংলা' },
  { code: 'ta', label: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te', label: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'kn', label: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'pa', label: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'ml', label: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'es', label: 'Spanish', nativeName: 'Español' },
  { code: 'fr', label: 'French', nativeName: 'Français' },
  { code: 'de', label: 'German', nativeName: 'Deutsch' },
  { code: 'ar', label: 'Arabic', nativeName: 'العربية' },
]

export const SUPPORTED_LOCALE_CODES = new Set(
  SUPPORTED_LANGUAGES.map((l) => l.code.toLowerCase()),
)

export function getLanguageLabel(code?: string | null): string {
  if (!code) return 'Unknown'
  const match = SUPPORTED_LANGUAGES.find((l) => l.code.toLowerCase() === code.toLowerCase().trim())
  if (!match) return code
  return match.nativeName && match.nativeName !== match.label
    ? `${match.label} (${match.nativeName})`
    : match.label
}

export function isValidLocale(code?: string | null): boolean {
  if (!code) return false
  return SUPPORTED_LOCALE_CODES.has(code.toLowerCase().trim())
}
