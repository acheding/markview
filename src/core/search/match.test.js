import { describe, expect, it } from 'vitest'
import { findAllTextMatches, findTextMatch, mergeMatchRanges, normalizeQuery } from './match.js'

describe('mergeMatchRanges', () => {
    it('merges overlapping and touching ranges, keeps disjoint ones', () => {
        expect(
            mergeMatchRanges([
                { from: 0, to: 2 },
                { from: 1, to: 3 },
                { from: 3, to: 4 },
                { from: 6, to: 8 }
            ])
        ).toEqual([
            { from: 0, to: 4 },
            { from: 6, to: 8 }
        ])
    })
})

describe('normalizeQuery', () => {
    it('trims and lowercases the query', () => {
        expect(normalizeQuery('  Test ')).toBe('test')
        expect(normalizeQuery(null)).toBe('')
    })

    it('folds lookalike and full-width characters', () => {
        expect(normalizeQuery(' ⽅法 ＡＢＣ　')).toBe('方法 abc')
    })
})

describe('findTextMatch', () => {
    it('finds a case-insensitive match and returns its range', () => {
        expect(findTextMatch('Hello Markdown', 'markdown')).toEqual({ from: 6, to: 14 })
    })

    it('trims the query before matching', () => {
        expect(findTextMatch('搜索高亮', ' 高亮 ')).toEqual({ from: 2, to: 4 })
    })

    it('returns null for empty or missing matches', () => {
        expect(findTextMatch('content', '')).toBeNull()
        expect(findTextMatch('content', 'missing')).toBeNull()
    })
})

describe('findAllTextMatches', () => {
    it('returns every non-overlapping match from left to right', () => {
        expect(findAllTextMatches('denied warNIng', 'ni')).toEqual([
            { from: 2, to: 4 },
            { from: 10, to: 12 }
        ])
    })

    it('advances past each match to avoid overlaps', () => {
        expect(findAllTextMatches('aaaa', 'aa')).toEqual([
            { from: 0, to: 2 },
            { from: 2, to: 4 }
        ])
    })

    it('returns overlapping matches when overlap is enabled', () => {
        expect(findAllTextMatches('aaaa', 'aa', { overlap: true })).toEqual([
            { from: 0, to: 2 },
            { from: 1, to: 3 },
            { from: 2, to: 4 }
        ])
    })

    it('matches lookalike characters via NFKC folding and returns original offsets', () => {
        // 康熙部首 "⽅"（U+2F45）与 "方" 互相命中，双向都成立。
        expect(findAllTextMatches('方法 ⽅法', '方法')).toEqual([
            { from: 0, to: 2 },
            { from: 3, to: 5 }
        ])
        expect(findTextMatch('方法', '⽅法')).toEqual({ from: 0, to: 2 })
        // CJK 兼容汉字、全角字母
        expect(findTextMatch('黄金', '金')).toEqual({ from: 1, to: 2 })
        expect(findTextMatch('x ＡＢＣ', 'abc')).toEqual({ from: 2, to: 5 })
    })

    it('maps folded matches back to original offsets when folding changes length', () => {
        // 组合序列 "e" + U+0301 折叠为 1 个码元，原文占 2 个。
        expect(findTextMatch('café ok', 'café')).toEqual({ from: 0, to: 5 })
        expect(findTextMatch('café', 'café')).toEqual({ from: 0, to: 4 })
        // "㎡" 折叠为 "m2"（变长），其后的命中偏移仍按原文计算。
        expect(findTextMatch('㎡ 单价', '单价')).toEqual({ from: 2, to: 4 })
        expect(findTextMatch('100㎡', 'm2')).toEqual({ from: 3, to: 4 })
    })

    it('does not double count matches folded out of a single expanding character', () => {
        // "ﬃ" 折叠为 "ffi"，两处 "f" 都还原到同一个原文字符。
        expect(findAllTextMatches('ﬃ', 'f')).toEqual([{ from: 0, to: 1 }])
    })

    it('returns an empty array for empty or missing matches', () => {
        expect(findAllTextMatches('content', '')).toEqual([])
        expect(findAllTextMatches('content', 'missing')).toEqual([])
    })
})
