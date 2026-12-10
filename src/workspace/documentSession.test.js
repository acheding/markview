import { describe, expect, it } from 'vitest'
import { createDocumentSession } from './documentSession.js'

// node 环境无 indexedDB：hydrate 走纯内存路径（MEMORY_ONLY），正适合直测命名规则。
// isNameLocked 以可变 Set 注入，模拟 fileSession 的「关联即锁名」。
const makeSession = async () => {
    const linked = new Set()
    const session = createDocumentSession({ isNameLocked: (id) => linked.has(id) })
    await session.hydrate()
    return { session, linked }
}

const nameOf = (session, id) => session.files.value.find((file) => file.id === id)?.name

describe('文档命名规则', () => {
    it('普通文档沿用老一套：重名自动加序号', async () => {
        const { session } = await makeSession()
        const first = session.importFile({ content: '# 笔记' })
        const second = session.importFile({ content: '# 笔记' })

        expect(nameOf(session, first)).toBe('笔记.md')
        expect(nameOf(session, second)).toBe('笔记 2.md')
    })

    it('锁定名（关联本地文件）的文档命名不去重，可与普通文档重名', async () => {
        const { session, linked } = await makeSession()
        const plain = session.importFile({ content: '# 笔记' })
        const linkedDoc = session.importFile({ content: '正文' })
        linked.add(linkedDoc)

        session.setDocumentName(linkedDoc, '笔记.md')

        expect(nameOf(session, plain)).toBe('笔记.md')
        expect(nameOf(session, linkedDoc)).toBe('笔记.md')
    })

    it('锁定名的文档不参与内容派生改名；解除锁定后恢复派生', async () => {
        const { session, linked } = await makeSession()
        const id = session.importFile({ content: '# 原始标题' })
        linked.add(id)
        session.setDocumentName(id, '磁盘名.md')

        session.setContent('# 改了标题')
        session.flush()
        expect(nameOf(session, id)).toBe('磁盘名.md')

        // 取消关联（如文件丢失后选择仅保留在浏览器）：回归内容派生命名
        linked.delete(id)
        session.setContent('# 新标题')
        session.flush()
        expect(nameOf(session, id)).toBe('新标题.md')
    })

    it('普通文档的去重集合包含关联文档名：派生撞名时避让加序号', async () => {
        const { session, linked } = await makeSession()
        const linkedDoc = session.importFile({ content: '正文' })
        linked.add(linkedDoc)
        session.setDocumentName(linkedDoc, '周报.md')

        const plain = session.importFile({ content: '# 周报' })

        expect(nameOf(session, plain)).toBe('周报 2.md')
    })
})

const idsOf = (session) => session.files.value.map((file) => file.id)

// 以三篇导入文档打底：importFile 置顶插入，顺序为 c, b, a（再加预置文档垫底）
const makeThree = async () => {
    const { session } = await makeSession()
    const a = session.importFile({ content: '# A' })
    const b = session.importFile({ content: '# B' })
    const c = session.importFile({ content: '# C' })
    return { session, a, b, c }
}

describe('手动排序 move', () => {
    it('把文档挪到指定位置，不改动 updatedAt', async () => {
        const { session, a, b, c } = await makeThree()
        const updatedAt = session.files.value.find((file) => file.id === a).updatedAt

        session.move(a, 0)

        expect(idsOf(session).slice(0, 3)).toEqual([a, c, b])
        expect(session.files.value.find((file) => file.id === a).updatedAt).toBe(updatedAt)
    })

    it('目标越界夹紧，未知 id 忽略，活动文档不变', async () => {
        const { session, c } = await makeThree()
        const before = idsOf(session)

        session.move(c, 999)
        expect(idsOf(session).at(-1)).toBe(c)
        expect(session.activeFileId.value).toBe(c)

        session.move('missing', 0)
        expect(idsOf(session)).toHaveLength(before.length)
    })
})

describe('批量删除 removeMany', () => {
    it('删掉选中的文档，未涉及活动文档时活动文档不变', async () => {
        const { session, a, b, c } = await makeThree()

        session.removeMany([a, b])

        expect(idsOf(session)).not.toContain(a)
        expect(idsOf(session)).not.toContain(b)
        expect(session.activeFileId.value).toBe(c)
    })

    it('活动文档被删：改选原位置之后最近的幸存文档', async () => {
        const { session, a, b, c } = await makeThree()
        // 顺序 c, b, a, …预置；活动为 c，删 c、b → 落到 a
        session.removeMany([c, b])
        expect(session.activeFileId.value).toBe(a)
    })

    it('活动文档之后无幸存：改选之前最近的一篇', async () => {
        const { session, a, b } = await makeThree()
        const tail = idsOf(session).slice(3)
        session.select(b)

        // 顺序 c, b, a, …预置；删掉 b 及其后全部 → 只剩 c
        session.removeMany([b, a, ...tail])
        expect(session.activeFileId.value).toBe(idsOf(session)[0])
        expect(idsOf(session)).toHaveLength(1)
    })

    it('全部删除后保留一篇新的空白文档', async () => {
        const { session } = await makeThree()

        session.removeMany(idsOf(session))

        expect(session.files.value).toHaveLength(1)
        expect(session.content.value).toBe('')
        expect(session.activeFileId.value).toBe(idsOf(session)[0])
    })

    it('ids 全不存在时不做任何事', async () => {
        const { session } = await makeThree()
        const before = idsOf(session)

        session.removeMany(['nope'])

        expect(idsOf(session)).toEqual(before)
    })
})
