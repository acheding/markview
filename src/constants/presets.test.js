import { describe, expect, it } from 'vitest'
import { getPresetDocuments, stripGithubOnly } from './presets.js'

describe('stripGithubOnly', () => {
    it('剥掉 GitHub 专属区块，保留前后正文', () => {
        const input = '# MarkView\n\n<!-- github-only:start -->\n![badge](x.svg)\n<!-- github-only:end -->\n\n正文'
        expect(stripGithubOnly(input)).toBe('# MarkView\n\n正文')
    })

    it('兼容 CRLF 与多个区块', () => {
        const input =
            'a\r\n<!-- github-only:start -->\r\nx\r\n<!-- github-only:end -->\r\nb\r\n<!--github-only:start-->y<!--github-only:end-->\r\nc'
        expect(stripGithubOnly(input)).toBe('a\r\nb\r\nc')
    })

    it('没有标记时原样返回', () => {
        expect(stripGithubOnly('# Hi\n\n<!-- 普通注释 -->')).toBe('# Hi\n\n<!-- 普通注释 -->')
    })
})

describe('getPresetDocuments', () => {
    it.each(['zh', 'en'])('%s 预置文档不含 GitHub 专属内容，文件名与一级标题一致', (lang) => {
        const [doc] = getPresetDocuments(lang)
        expect(doc.content).not.toMatch(/github-only/)
        expect(doc.content).not.toMatch(/docs\/screenshots/)
        expect(doc.content).toMatch(/^# MarkView\r?$/m)
        expect(doc.name).toBe('MarkView.md')
    })
})
