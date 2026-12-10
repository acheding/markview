import { t } from '../../i18n/index.js'
import { findAllTextMatches, mergeMatchRanges, normalizeQuery } from './match.js'

// 摘要按 2 行截断（-webkit-line-clamp: 2）显示，命中词必须落在可视的前 2 行内。
// 前置上下文保持较小，使命中词稳定出现在第 1 行——窄搜索框（如 400px）也不会把高亮挤出可视区。
const SNIPPET_CONTEXT_BEFORE = 12
const SNIPPET_CONTEXT_AFTER = 72
const SNIPPET_FALLBACK_LENGTH = 128

const truncateEnd = (text, maxLength) => {
    if (text.length <= maxLength) return text
    return `${text.slice(0, maxLength)}...`
}

// 围绕命中词裁剪上下文摘要，供搜索结果列表展示。
// occurrence：围绕本行第几处命中裁剪（同一行多处命中各自一条结果）。空白折叠后
// 找不到该序号的命中（极少见，如搜索词含连续空白）时退回首个命中。
export const buildSnippet = (line, rawTerm, occurrence = 0) => {
    const text = String(line || '')
        .trim()
        .replace(/\s+/g, ' ')
    const term = normalizeQuery(rawTerm)
    if (!text) return t('search.emptyLine')
    if (!term) return truncateEnd(text, SNIPPET_FALLBACK_LENGTH)

    const matches = findAllTextMatches(text, term)
    const match = matches[occurrence] ?? matches[0]
    if (!match) return truncateEnd(text, SNIPPET_FALLBACK_LENGTH)

    // 命中词固定落在摘要开头附近（前置约 SNIPPET_CONTEXT_BEFORE 字）。
    // 命中词靠近行尾时不把窗口往前拉去补齐长度——否则会把高亮推到摘要末尾、被 2 行 clamp 裁掉。
    // 命中词靠近行首时向后延伸补齐上下文即可。
    let start = Math.max(0, match.from - SNIPPET_CONTEXT_BEFORE)
    const minEnd = start === 0 ? Math.min(text.length, SNIPPET_CONTEXT_BEFORE + term.length + SNIPPET_CONTEXT_AFTER) : 0
    let end = Math.min(text.length, Math.max(match.to + SNIPPET_CONTEXT_AFTER, minEnd))

    // 窗口边界落在别处命中中间时向内收，不留被切掉一半、因此无法高亮的残词（如结尾 "目..."）。
    // 只向内收不向外扩：摘要长度有界，且绝不越过目标命中本身。
    // 用含重叠的命中判断，与 splitMatchParts 的高亮范围一致；按升序 / 降序遍历以处理连锁重叠。
    const covered = findAllTextMatches(text, term, { overlap: true })
    for (const item of covered) {
        if (item.from < start && item.to > start) start = Math.min(item.to, match.from)
    }
    for (const item of [...covered].reverse()) {
        if (item.from < end && item.to > end) end = Math.max(item.from, match.to)
    }

    const prefix = start > 0 ? '...' : ''
    const suffix = end < text.length ? '...' : ''

    return `${prefix}${text.slice(start, end)}${suffix}`
}

// 把摘要按命中词切成 match / 非 match 片段，供 <mark> 渲染。
// 高亮的是所有命中（含相互重叠的）的并集：连续重复字不会因不重叠计数而漏标尾部。
export const splitMatchParts = (text, rawTerm) => {
    const matches = mergeMatchRanges(findAllTextMatches(text, rawTerm, { overlap: true }))
    if (!matches.length) return [{ text, match: false }]

    const parts = []
    let cursor = 0

    for (const { from, to } of matches) {
        if (from > cursor) parts.push({ text: text.slice(cursor, from), match: false })
        parts.push({ text: text.slice(from, to), match: true })
        cursor = to
    }

    if (cursor < text.length) {
        parts.push({ text: text.slice(cursor), match: false })
    }

    return parts
}
