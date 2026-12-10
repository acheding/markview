import { ref, watch } from 'vue'
import { DEFAULT_LOCALE, isSupportedLocale, translate } from './translate.js'

export { LOCALES } from './translate.js'

const STORAGE_KEY = 'markview:locale'

const readStored = () => {
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY)
        if (isSupportedLocale(stored)) return stored
    } catch {
        // localStorage 不可用则忽略，走浏览器语言
    }
    return null
}

// 首次访问按浏览器语言：中文环境用中文，其余一律英文。
const detectBrowserLocale = () => {
    if (typeof navigator === 'undefined') return DEFAULT_LOCALE
    const languages = navigator.languages?.length ? navigator.languages : [navigator.language]
    const first = String(languages.find(Boolean) || '')
    if (!first) return DEFAULT_LOCALE
    return /^zh\b/i.test(first) ? 'zh' : 'en'
}

const HTML_LANG = { zh: 'zh-CN', en: 'en' }

const applyLocale = (value) => {
    if (typeof document !== 'undefined') document.documentElement.lang = HTML_LANG[value] || value
}

// 当前语言：模块级单例（与主题同一模式），任意模块 import 即共享。
export const locale = ref(readStored() || detectBrowserLocale())

applyLocale(locale.value)

watch(locale, (value) => {
    applyLocale(value)
    try {
        window.localStorage.setItem(STORAGE_KEY, value)
    } catch {
        // 写入失败则忽略，仅当次会话生效
    }
})

// 按当前语言取文案。在模板 / computed 中调用会追踪 locale，切换语言后自动刷新。
export const t = (key, params) => translate(locale.value, key, params)

export const setLocale = (value) => {
    if (isSupportedLocale(value)) locale.value = value
}

export const toggleLocale = () => setLocale(locale.value === 'zh' ? 'en' : 'zh')

export const useI18n = () => ({ locale, t, setLocale, toggleLocale })
