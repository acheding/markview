// 全项目唯一的搜索词归一化与子串匹配实现。
// 搜索框、编辑器高亮、预览高亮都必须经由这里，保证三处命中语义一致。

// 文本折叠 = Unicode NFKC 兼容归一化 + 小写，让「看起来一样」的字互相命中：
//   - 康熙部首 / CJK 部首补充（从 PDF 复制常见，如 "⽅" U+2F45 → "方"）
//   - CJK 兼容汉字（如 U+F90A → "金"）
//   - 全角字母数字（"ＡＢＣ" → "abc"）、连字（"ﬁ" → "fi"）
//   - 组合字符序列（"e" + U+0301 → "é"）
// 折叠可能改变长度（"㎡" → "m2"），命中在折叠串上查找，再经逐码元映射还原为原文区间，
// 调用方拿到的 from / to 始终是原文偏移（编辑器、预览 Range 直接可用）。

// 一个「字形簇」：基字符 + 其后的组合标记（孤立的组合标记自成一簇）。按簇归一化才能
// 把组合序列合成预组字符，又不会跨簇改变别处文本。
const CLUSTER_PATTERN = /\P{M}\p{M}*|\p{M}+/gu
// 任一 ≥ U+0080 的码元（代理项也在其中）即非纯 ASCII；不写成 [^\x00-\x7f]，避免 no-control-regex。
const NON_ASCII_PATTERN = /[\u0080-￿]/
// 可能在 NFKC 中与前一字符合成（使文本变短）的字符：组合标记、Hangul 字母（含兼容 / 半角）、
// 半角浊点 / 半浊点。文本不含这些时折叠不会缩短，整串折叠后长度不变即说明也没有扩展，
// 逐码元一一对应，可跳过逐簇映射（中文正文绝大多数走这条路径：全角标点 → 半角也是一对一）。
const MAY_CONTRACT_PATTERN = /[\p{M}ᄀ-ᇿㄱ-ㆎﾠ-ￜﾞﾟ]/u
const FOLD_CACHE_LIMIT = 20000
const foldCache = new Map()

const foldCluster = (cluster) => {
    let folded = foldCache.get(cluster)
    if (folded === undefined) {
        folded = cluster.normalize('NFKC').toLowerCase()
        if (foldCache.size >= FOLD_CACHE_LIMIT) foldCache.clear()
        foldCache.set(cluster, folded)
    }
    return folded
}

// 返回 { folded, starts, ends }：folded 的第 i 个码元来自原文 [starts[i], ends[i]) 这一簇。
// starts / ends 为 null 表示逐码元一一对应（快速路径）：纯 ASCII 只需小写；
// 不含可合成字符且整串折叠后长度不变的文本同理。其余逐簇折叠并记录映射。
const foldText = (text) => {
    if (!NON_ASCII_PATTERN.test(text)) return { folded: text.toLowerCase(), starts: null, ends: null }
    if (!MAY_CONTRACT_PATTERN.test(text)) {
        const folded = text.normalize('NFKC').toLowerCase()
        if (folded.length === text.length) return { folded, starts: null, ends: null }
    }

    let folded = ''
    const starts = []
    const ends = []
    for (const { 0: cluster, index } of text.matchAll(CLUSTER_PATTERN)) {
        const piece = foldCluster(cluster)
        folded += piece
        for (let offset = 0; offset < piece.length; offset += 1) {
            starts.push(index)
            ends.push(index + cluster.length)
        }
    }
    return { folded, starts, ends }
}

export const normalizeQuery = (raw) => foldText(String(raw || '').trim()).folded.trim()

// 全部命中区间（从左到右，原文偏移）。预览高亮需要在块内多处命中中挑选与
// 搜索结果对应的那一处，故不能只取第一个。
// 默认不重叠（结果条目、行内第几处命中都按此计数）；overlap: true 时逐字符推进，
// 返回所有可能相互重叠的命中——供摘要高亮求并集，"哈哈" 搜 "哈哈哈" 时三个字都要标出。
export const findAllTextMatches = (text, query, { overlap = false } = {}) => {
    const term = normalizeQuery(query)
    if (!term) return []

    const { folded, starts, ends } = foldText(String(text || ''))
    const matches = []
    const step = overlap ? 1 : term.length
    let from = folded.indexOf(term)

    while (from >= 0) {
        const last = from + term.length - 1
        const match = starts ? { from: starts[from], to: ends[last] } : { from, to: last + 1 }
        // 命中起止落在同一个会展开的簇里（如 "ﬃ" 里搜 "f"）时，多处折叠命中会还原成同一段原文：
        // 不重叠模式下丢弃与上一处原文区间重叠的命中，保持「原文中互不重叠」的计数语义。
        const previous = matches.at(-1)
        if (overlap || !previous || match.from >= previous.to) matches.push(match)
        from = folded.indexOf(term, from + step)
    }

    return matches
}

// 把（可能重叠的）命中区间合并成互不相交的覆盖区间，供高亮渲染。matches 须按 from 升序。
export const mergeMatchRanges = (matches) => {
    const merged = []
    for (const { from, to } of matches) {
        const last = merged.at(-1)
        if (last && from <= last.to) last.to = Math.max(last.to, to)
        else merged.push({ from, to })
    }
    return merged
}

export const findTextMatch = (text, query) => findAllTextMatches(text, query)[0] ?? null
