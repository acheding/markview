// 全项目唯一的搜索词归一化与子串匹配实现。
// 搜索框、编辑器高亮、预览高亮都必须经由这里，保证三处命中语义一致。

export const normalizeQuery = (raw) =>
    String(raw || '')
        .trim()
        .toLowerCase()

// 全部命中区间（从左到右）。预览高亮需要在块内多处命中中挑选与
// 搜索结果对应的那一处，故不能只取第一个。
// 默认不重叠（结果条目、行内第几处命中都按此计数）；overlap: true 时逐字符推进，
// 返回所有可能相互重叠的命中——供摘要高亮求并集，"哈哈" 搜 "哈哈哈" 时三个字都要标出。
export const findAllTextMatches = (text, query, { overlap = false } = {}) => {
    const term = normalizeQuery(query)
    if (!term) return []

    const haystack = String(text || '').toLowerCase()
    const matches = []
    const step = overlap ? 1 : term.length
    let from = haystack.indexOf(term)

    while (from >= 0) {
        matches.push({ from, to: from + term.length })
        from = haystack.indexOf(term, from + step)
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
