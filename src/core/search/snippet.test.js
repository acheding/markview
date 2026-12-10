import { describe, expect, it } from 'vitest'
import { buildSnippet, splitMatchParts } from './snippet.js'

describe('buildSnippet', () => {
    it('labels empty lines and collapses whitespace', () => {
        expect(buildSnippet('   ', 'x')).toBe('空行')
        expect(buildSnippet('a\t\tb', '')).toBe('a b')
    })

    it('centers the excerpt around the match with ellipses', () => {
        const long = `${'前'.repeat(60)}目标${'后'.repeat(120)}`
        const snippet = buildSnippet(long, '目标')

        expect(snippet).toContain('目标')
        expect(snippet.startsWith('...')).toBe(true)
        expect(snippet.endsWith('...')).toBe(true)
    })
})

describe('buildSnippet occurrence', () => {
    it('centers the excerpt around the requested occurrence', () => {
        const line = `目标${'中'.repeat(120)}目标${'尾'.repeat(10)}`

        expect(buildSnippet(line, '目标', 0).startsWith('目标中')).toBe(true)
        // 第二处命中前置 12 字上下文。
        expect(buildSnippet(line, '目标', 1)).toBe(`...${'中'.repeat(12)}目标${'尾'.repeat(10)}`)
    })

    it('falls back to the first match when the occurrence does not exist', () => {
        expect(buildSnippet('only 目标 here', '目标', 5)).toBe('only 目标 here')
    })
})

describe('splitMatchParts', () => {
    it('splits text into matched and unmatched parts', () => {
        expect(splitMatchParts('Hello world hello', 'hello')).toEqual([
            { text: 'Hello', match: true },
            { text: ' world ', match: false },
            { text: 'hello', match: true }
        ])
    })

    it('highlights the union of overlapping matches for repeated characters', () => {
        expect(splitMatchParts('哈哈哈哈哈！', '哈哈')).toEqual([
            { text: '哈哈哈哈哈', match: true },
            { text: '！', match: false }
        ])
    })

    it('returns the whole text unmatched for an empty query', () => {
        expect(splitMatchParts('text', '')).toEqual([{ text: 'text', match: false }])
    })
})
