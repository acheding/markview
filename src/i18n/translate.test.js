import { describe, expect, it } from 'vitest'
import en from './locales/en.js'
import zh from './locales/zh.js'
import { translate } from './translate.js'

// 收集叶子键路径；editor.phrases 是 CodeMirror 词表（英文界面留空回退原文），不要求两边对齐。
const leafKeys = (node, prefix = '') =>
    Object.entries(node).flatMap(([key, value]) => {
        const path = prefix ? `${prefix}.${key}` : key
        if (path === 'editor.phrases') return [path]
        return value && typeof value === 'object' ? leafKeys(value, path) : [path]
    })

describe('translate', () => {
    it('中英文案键完全一致，避免漏翻', () => {
        expect(leafKeys(en).sort()).toEqual(leafKeys(zh).sort())
    })

    it('按占位符插值', () => {
        expect(translate('zh', 'search.line', { n: 12 })).toBe('第 12 行')
        expect(translate('en', 'search.line', { n: 12 })).toBe('Line 12')
    })

    it('函数文案按参数处理英文单复数', () => {
        expect(translate('en', 'import.imported', { n: 1 })).toBe('Imported 1 file')
        expect(translate('en', 'import.imported', { n: 3 })).toBe('Imported 3 files')
        expect(translate('zh', 'import.imported', { n: 3 })).toBe('已导入 3 个文件')
    })

    it('未知语言回退中文，未知键返回键名', () => {
        expect(translate('fr', 'confirm.ok')).toBe('确定')
        expect(translate('en', 'no.such.key')).toBe('no.such.key')
    })

    it('缺参数时保留占位符', () => {
        expect(translate('en', 'share.copied')).toBe('{label} copied to clipboard')
    })
})
