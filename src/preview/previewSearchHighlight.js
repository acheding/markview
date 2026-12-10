import { findAllTextMatches } from '../core/search/match.js'

const HIGHLIGHT_NAME = 'markview-search'
const FALLBACK_CLASS = 'is-search-highlight'

const supportsCustomHighlight = () => Boolean(window.CSS?.highlights && window.Highlight)

// 判断文本节点是否参与搜索/高亮。排除两类：
// 1) 标题锚点 #（.heading-anchor）。
// 2) SVG 内的非 HTML 文本（<style> 的 CSS、<text>/<tspan> 等）：这些既画不了 Highlight，
//    也不是图里的可见文字；尤其 mermaid 会把含 "mermaid" 字样的 <style> 排在最前面，
//    混进匹配文本会让“第一个命中”错位到画不了的节点，导致整块只剩 outline。
//    mermaid 的标签是 <foreignObject> 内的 HTML（默认 htmlLabels=true），Highlight API 能画，需保留。
const isSearchableTextNode = (node) => {
    const el = node.parentElement
    if (!el || el.closest('.heading-anchor')) return false
    if (el.closest('svg') && !el.closest('foreignObject')) return false
    return true
}

// 块内多处同词命中时，按锚点挑选与搜索结果对应的那一处：
//   relativeLine = 命中行在渲染文本中的行下标；column = 源码行内列偏移；
//   occurrence = 命中是源码行内第几处；verbatim = 渲染文本与源码逐字一致（代码类块）。
// 行下标由生产端的 data-source-content-line 契约保证精确（围栏行不进渲染文本，由渲染器
// 声明内容起始行）；表格每个 body 行自带 data-source-line，块内只有一行，同样成立。
// 在锚点行内：
//   - verbatim 块列能对上的最准；对不上（如首行前拼了含搜索词的语言角标）再按 occurrence。
//   - 其他块（表格行、段落等）的反引号、竖线等标记已被渲染掉，列会整体偏移，甚至可能碰巧
//     对上别的命中，故只按 occurrence 取该行第 n 个命中——标记不改变命中的先后次序。
//   - 该行命中不足 n 个（如某处命中落在不渲染的链接 URL 里）取该行首个命中。
// 行对不上（无换行的多行段落等）退回首个命中，即原有行为。
const pickAnchoredMatch = (matches, text, anchor) => {
    if (matches.length < 2) return matches[0] ?? null
    if (!Number.isFinite(anchor?.relativeLine) || anchor.relativeLine < 0) return matches[0]

    const lineStarts = [0]
    for (let index = 0; index < text.length; index += 1) {
        if (text[index] === '\n') lineStarts.push(index + 1)
    }

    // matches 按 from 升序，行指针单调前进一次归并即可标注行/列。
    let line = 0
    const located = matches.map((match) => {
        while (line + 1 < lineStarts.length && lineStarts[line + 1] <= match.from) line += 1
        return { match, line, column: match.from - lineStarts[line] }
    })

    const onLine = located.filter((item) => item.line === anchor.relativeLine)
    const occurrence = Number.isInteger(anchor.occurrence) && anchor.occurrence >= 0 ? anchor.occurrence : 0
    const byColumn = anchor.verbatim ? onLine.find((item) => item.column === anchor.column) : null
    const picked = byColumn ?? onLine[occurrence] ?? onLine[0]
    return picked?.match ?? matches[0]
}

// 遍历目标块内可搜索的文本节点，拼成整段文本后用统一匹配算法定位命中，
// 再把命中区间映射回若干 DOM Range。
const createTextRanges = (target, query, anchor) => {
    const textNodes = []
    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT)
    let text = ''
    let node = walker.nextNode()

    while (node) {
        if (isSearchableTextNode(node)) {
            textNodes.push({ node, start: text.length, end: text.length + node.data.length })
            text += node.data
        }
        node = walker.nextNode()
    }

    const match = pickAnchoredMatch(findAllTextMatches(text, query), text, anchor)
    if (!match) return []

    return textNodes
        .filter((item) => item.start < match.to && item.end > match.from)
        .map((item) => {
            const range = document.createRange()
            range.setStart(item.node, Math.max(0, match.from - item.start))
            range.setEnd(item.node, Math.min(item.node.data.length, match.to - item.start))
            return range
        })
}

export const clearPreviewHighlight = (contentEl) => {
    if (!contentEl) return

    window.CSS?.highlights?.delete(HIGHLIGHT_NAME)
    contentEl.querySelectorAll(`.${FALLBACK_CLASS}`).forEach((element) => {
        element.classList.remove(FALLBACK_CLASS)
    })
}

// 在指定块内高亮匹配文本。优先用 CSS Custom Highlight（不改 DOM），否则降级为 outline class。
// anchor（可选）：{ relativeLine, column, occurrence, verbatim }，用于块内多处同词命中时选中搜索结果对应的那处。
export const applyPreviewHighlight = (contentEl, target, query, anchor) => {
    clearPreviewHighlight(contentEl)
    if (!target) return false

    // createTextRanges 已在收集阶段排除画不了的节点，剩下的 Range 都可绘制。
    // 没有命中时（如纯 SVG <text> 图，或命中只落在被排除的节点）降级为整块 outline。
    const ranges = createTextRanges(target, query, anchor)

    if (ranges.length && supportsCustomHighlight()) {
        window.CSS.highlights.set(HIGHLIGHT_NAME, new window.Highlight(...ranges))
    } else {
        // 同一块内跳转时，上方 clear 与这里的 add 在同一帧内完成，脉冲动画不会重启；
        // 中间强制一次 reflow 让浏览器确认「类确实被移除过」。降级路径低频，代价可忽略。
        void target.offsetWidth
        target.classList.add(FALLBACK_CLASS)
    }

    return true
}
