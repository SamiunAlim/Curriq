import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'

const KEY = 'estudios.lang'
const stored = () => { try { return localStorage.getItem(KEY) } catch { return null } }

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en } }, lng: 'en', fallbackLng: 'en', interpolation: { escapeValue: false }, returnNull: false,
})
/** Bangla loads on first use, which keeps the first visit small on a weak connection. */
export async function setLanguage(lang: 'en' | 'bn') {
  if (lang === 'bn' && !i18n.hasResourceBundle('bn', 'translation')) i18n.addResourceBundle('bn', 'translation', (await import('./bn.json')).default)
  await i18n.changeLanguage(lang)
  if (typeof document !== 'undefined') document.documentElement.lang = lang
  try { localStorage.setItem(KEY, lang) } catch { /* private window */ }
}
export async function initLanguage() { if (stored() === 'bn') await setLanguage('bn') }
export default i18n
