import en from './locales/en.js'
import zh from './locales/zh.js'

// 纯翻译函数（不依赖 Vue）：渲染 Worker 等非响应式环境直接按显式 locale 取文案。
// 应用内其余位置用 i18n/index.js 的 t()，它在此之上绑定当前语言并收集响应式依赖。

export const LOCALES = ['zh', 'en']
export const DEFAULT_LOCALE = 'zh'

const MESSAGES = { zh, en }

export const isSupportedLocale = (value) => LOCALES.includes(value)

const lookup = (messages, key) =>
    key.split('.').reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), messages)

const interpolate = (template, params) =>
    template.replace(/\{(\w+)\}/g, (match, name) => (params[name] == null ? match : String(params[name])))

// 取文案：当前语言缺失时回退默认语言，再缺失返回键名本身（便于发现漏翻）。
// 值为函数时以 params 调用（英文复数等按参数变形的场景）。
export const translate = (locale, key, params = {}) => {
    let message = lookup(MESSAGES[locale], key)
    if (message === undefined) message = lookup(MESSAGES[DEFAULT_LOCALE], key)
    if (message === undefined) return key
    if (typeof message === 'function') return message(params)
    if (typeof message === 'string') return interpolate(message, params)
    return message
}
