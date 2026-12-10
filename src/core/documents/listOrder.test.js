import { describe, expect, it } from 'vitest'
import { dropIndexFor, moveId } from './listOrder.js'

describe('moveId', () => {
    const ids = ['a', 'b', 'c', 'd']

    it('按移除自身后的下标插入', () => {
        expect(moveId(ids, 'a', 2)).toEqual(['b', 'c', 'a', 'd'])
        expect(moveId(ids, 'd', 0)).toEqual(['d', 'a', 'b', 'c'])
        expect(moveId(ids, 'b', 3)).toEqual(['a', 'c', 'd', 'b'])
    })

    it('越界夹紧到首尾', () => {
        expect(moveId(ids, 'c', -5)).toEqual(['c', 'a', 'b', 'd'])
        expect(moveId(ids, 'a', 99)).toEqual(['b', 'c', 'd', 'a'])
    })

    it('位置不变或 id 不存在时返回原数组引用', () => {
        expect(moveId(ids, 'b', 1)).toBe(ids)
        expect(moveId(ids, 'x', 0)).toBe(ids)
    })
})

describe('dropIndexFor', () => {
    // 其余三行中线分别在 16 / 48 / 80
    const midpoints = [16, 48, 80]

    it('统计指针上方的中线条数作为插入位', () => {
        expect(dropIndexFor(midpoints, 0)).toBe(0)
        expect(dropIndexFor(midpoints, 30)).toBe(1)
        expect(dropIndexFor(midpoints, 60)).toBe(2)
        expect(dropIndexFor(midpoints, 200)).toBe(3)
    })

    it('恰在中线上不越过该行', () => {
        expect(dropIndexFor(midpoints, 48)).toBe(1)
    })
})
