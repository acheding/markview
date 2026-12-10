export const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

export const escapeHtml = (value = '') =>
    String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')

export const stripHtml = (value = '') =>
    String(value)
        .replace(/<[^>]*>/g, '')
        .trim()

// 还原 marked / escapeHtml 产出的 HTML 实体，供目录等纯文本展示（Worker 中无 DOM 可借用）。
const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

export const decodeHtmlEntities = (value = '') =>
    String(value).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
        if (entity[0] === '#') {
            const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10)
            return Number.isFinite(code) && code <= 0x10ffff ? String.fromCodePoint(code) : match
        }
        return NAMED_ENTITIES[entity.toLowerCase()] ?? match
    })

export const countWords = (value = '') => {
    const words = value.match(/[一-龥]|[a-zA-Z]+(?:['’][a-zA-Z]+)?/g)
    return words ? words.length : 0
}

// 阅读速度：中文约 400 字/分钟，英文约 200 词/分钟（常见默读速度的保守取值）。
const CJK_CHARS_PER_MINUTE = 400
const LATIN_WORDS_PER_MINUTE = 200

// 估算阅读分钟数（向上取整）；无可读文字时返回 0。与 countWords 同一套切分口径，只是中英文分开计速。
export const estimateReadingMinutes = (value = '') => {
    const text = String(value)
    const cjk = (text.match(/[一-龥]/g) || []).length
    const latin = (text.match(/[a-zA-Z]+(?:['’][a-zA-Z]+)?/g) || []).length
    if (!cjk && !latin) return 0
    return Math.ceil(cjk / CJK_CHARS_PER_MINUTE + latin / LATIN_WORDS_PER_MINUTE)
}

// 内联图片的 base64 数据不是可读正文，统计字数 / 字符前应剔除，
// 否则单张图能顶几百万字符，让统计彻底失真。仅去掉数据段，其余 Markdown 语法照常计入。
const IMAGE_DATA_URL_RE = /data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+/g

export const stripImageData = (value = '') => String(value).replace(IMAGE_DATA_URL_RE, '')

// 统计 Markdown 图片数量（![alt](url)），内联 base64 与普通链接图片都算。
// base64 字符集不含 ')'，故 [^)]* 不会误吞后续内容。
const IMAGE_SYNTAX_RE = /!\[[^\]]*\]\([^)]*\)/g

export const countImages = (value = '') => (String(value).match(IMAGE_SYNTAX_RE) || []).length
