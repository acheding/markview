import { computed, ref } from 'vue'
import {
    createDocument,
    createInitialState,
    createUniqueName,
    deriveDocumentName,
    normalizeImportedFileName,
    normalizeLineEndings,
    normalizeState,
    snapshotState
} from '../core/documents/documentModel.js'
import { isIndexedDbSupported, loadDocumentState, saveDocumentState } from '../core/documents/documentStore.js'
import { SAVE_STATUS, createPersistenceScheduler } from '../core/documents/persistenceScheduler.js'
import { reconcileDocumentState } from '../core/documents/reconcile.js'
import { countImages, countWords, stripImageData } from '../core/text.js'
import { getPresetDocuments } from '../constants/presets.js'
import { t } from '../i18n/index.js'

const NAME_DEBOUNCE_MS = 300

// 跨标签页广播频道；本页标识用于忽略自身消息（BroadcastChannel 本不回送自身，此处为双保险）。
const SYNC_CHANNEL_NAME = 'markview-docs-sync'
const TAB_ID =
    (typeof crypto !== 'undefined' && crypto.randomUUID && crypto.randomUUID()) ||
    `${Date.now()}-${Math.random().toString(36).slice(2)}`

const SAVE_STATUS_KEY = {
    [SAVE_STATUS.SAVED]: 'saveStatus.saved',
    [SAVE_STATUS.UNSAVED]: 'saveStatus.unsaved',
    [SAVE_STATUS.SAVING]: 'saveStatus.saving',
    [SAVE_STATUS.FAILED]: 'saveStatus.failed',
    [SAVE_STATUS.MEMORY_ONLY]: 'saveStatus.memoryOnly'
}

// 文档响应式会话：多文档 CRUD、活动文档、自动派生文件名、持久化编排。
// 纯逻辑（模型/存储/调度）已下沉到 core，这里只做响应式状态与时序编排。
// onExternalUpdate：另一标签页写入被本页协调后回调，让上层把变更推回编辑器。
// isNameLocked：文档名是否被上层锁定（关联本地文件的文档跟随磁盘文件名，不参与内容派生改名）。
export const createDocumentSession = ({ onExternalUpdate, isNameLocked } = {}) => {
    let canPersist = isIndexedDbSupported()
    const state = ref({ activeId: '', files: [] })
    const isReady = ref(false)
    const saveStatus = ref(canPersist ? SAVE_STATUS.SAVED : SAVE_STATUS.MEMORY_ONLY)

    let nameTimer = null
    let syncChannel = null
    let reconciling = false
    let pendingReconcile = false

    const files = computed(() => state.value.files)
    const activeFileId = computed(() => state.value.activeId)
    const activeFile = computed(() => files.value.find((file) => file.id === activeFileId.value) || files.value[0])
    const content = computed(() => activeFile.value?.content || '')
    const saveStatusLabel = computed(() =>
        SAVE_STATUS_KEY[saveStatus.value] ? t(SAVE_STATUS_KEY[saveStatus.value]) : saveStatus.value
    )
    const stats = computed(() => {
        // 行数按原文算（base64 是单行，剔除不影响行数）；字数 / 字符基于剔除图片数据后的可读文本。
        const readable = stripImageData(content.value)
        return {
            lines: content.value ? content.value.split('\n').length : 0,
            words: countWords(readable),
            chars: readable.length,
            images: countImages(content.value)
        }
    })

    const scheduler = createPersistenceScheduler({
        getSnapshot: () => snapshotState(state.value),
        save: saveDocumentState,
        canPersist,
        onStatus: (status) => {
            saveStatus.value = status
            // 落盘成功即通知其他标签页协调（自身不接收此消息）。
            if (status === SAVE_STATUS.SAVED) notifyOtherTabs()
        }
    })

    // —— 多标签页同步 ——
    const notifyOtherTabs = () => {
        if (syncChannel) syncChannel.postMessage({ tabId: TAB_ID })
    }

    // 从 IndexedDB 重载并与本页内存状态协调；loadDocumentState 同时把 lastPersisted 校准到 DB 真相。
    const reconcileFromStore = async () => {
        if (!canPersist || reconciling) return
        reconciling = true
        try {
            const incoming = await loadDocumentState()
            if (!incoming) return // DB 被清空：保留本页内存，不覆盖
            const normalized = normalizeState(incoming, getPresetDocuments())
            const {
                state: nextState,
                activeContent,
                forgetIds
            } = reconcileDocumentState({
                current: state.value,
                incoming: normalized,
                hasLocalPending: scheduler.hasPending()
            })
            state.value = nextState
            onExternalUpdate?.({ activeContent, forgetIds })
        } catch (error) {
            console.warn('多标签页状态协调失败:', error)
        } finally {
            reconciling = false
        }
    }

    const handleVisibilityForSync = () => {
        if (document.visibilityState === 'visible' && pendingReconcile) {
            pendingReconcile = false
            reconcileFromStore()
        }
    }

    const startSync = () => {
        if (!canPersist || typeof BroadcastChannel === 'undefined' || typeof document === 'undefined') return
        syncChannel = new BroadcastChannel(SYNC_CHANNEL_NAME)
        syncChannel.onmessage = (event) => {
            if (event.data?.tabId === TAB_ID) return
            // 可见时立即协调；后台标签页先标记，回到前台再协调，避免隐藏页无谓渲染。
            if (document.visibilityState === 'visible') reconcileFromStore()
            else pendingReconcile = true
        }
        document.addEventListener('visibilitychange', handleVisibilityForSync)
    }

    const stopSync = () => {
        if (syncChannel) {
            syncChannel.close()
            syncChannel = null
        }
        if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', handleVisibilityForSync)
    }

    // —— 文件名派生 ——
    const applyDerivedName = (fileId) => {
        const file = files.value.find((item) => item.id === fileId)
        if (!file || isNameLocked?.(fileId)) return false

        const nextName = createUniqueName(
            files.value.filter((item) => item.id !== file.id),
            deriveDocumentName(file.content)
        )
        if (file.name === nextName) return false

        file.name = nextName
        file.updatedAt = Date.now()
        return true
    }

    const flushDocumentName = (fileId = activeFileId.value) => {
        clearTimeout(nameTimer)
        nameTimer = null
        return applyDerivedName(fileId)
    }

    const scheduleDocumentNameUpdate = (fileId) => {
        clearTimeout(nameTimer)
        nameTimer = setTimeout(() => {
            nameTimer = null
            if (applyDerivedName(fileId)) scheduler.schedule()
        }, NAME_DEBOUNCE_MS)
    }

    // 切换/新建/删除前：先落盘当前文档，再执行操作并立即保存新状态。
    const commitBeforeSwitch = () => {
        flushDocumentName()
        scheduler.flush({ markDirty: false })
    }

    // —— 对外动作 ——
    const setContent = (text) => {
        const file = activeFile.value
        if (!file || file.content === text) return

        file.content = text
        file.updatedAt = Date.now()
        scheduleDocumentNameUpdate(file.id)
        scheduler.schedule()
    }

    const select = (id) => {
        if (!files.value.some((file) => file.id === id) || state.value.activeId === id) return

        commitBeforeSwitch()
        state.value.activeId = id
        scheduler.schedule({ delay: 0 })
    }

    const create = () => {
        commitBeforeSwitch()

        const file = createDocument('')
        file.name = createUniqueName(files.value, file.name)
        state.value.files.unshift(file) // 新建文档排在最前
        state.value.activeId = file.id
        scheduler.schedule({ delay: 0 })
        return file.id
    }

    const importFile = ({ content: fileContent = '' } = {}) => {
        commitBeforeSwitch()

        const file = createDocument(String(fileContent || ''))
        file.name = createUniqueName(files.value, file.name)
        state.value.files.unshift(file)
        state.value.activeId = file.id
        scheduler.schedule({ delay: 0 })
        return file.id
    }

    // 以磁盘文件名等外部名称显式命名文档；配合 isNameLocked 阻断后续内容派生改名。
    // 名字被锁定（关联本地文件）的文档与磁盘文件名保持一致：只清洗、不去重，
    // 允许与普通文档重名（重复打开同一文件已由句柄 isSameEntry 去重兜底）；
    // 普通文档沿用老一套：清洗后与全部现存名字去重加序号。
    const setDocumentName = (fileId, rawName) => {
        const file = files.value.find((item) => item.id === fileId)
        if (!file) return

        clearTimeout(nameTimer)
        nameTimer = null

        const cleanName = normalizeImportedFileName(rawName, file.content)
        const nextName = isNameLocked?.(fileId)
            ? cleanName
            : createUniqueName(
                  files.value.filter((item) => item.id !== file.id),
                  cleanName
              )
        if (file.name === nextName) return

        file.name = nextName
        file.updatedAt = Date.now()
        scheduler.schedule({ delay: 0 })
    }

    // 用磁盘上的最新内容整体替换文档（外部修改重载）；编辑器视图的刷新由调用方负责。
    const replaceContent = (fileId, nextContent) => {
        const file = files.value.find((item) => item.id === fileId)
        if (!file) return

        const normalized = normalizeLineEndings(nextContent)
        if (file.content === normalized) return

        file.content = normalized
        file.updatedAt = Date.now()
        if (!isNameLocked?.(fileId)) scheduleDocumentNameUpdate(fileId)
        scheduler.schedule({ delay: 0 })
    }

    // 批量删除：一次提交、一次落盘。活动文档被删时，改选到原位置之后最近的幸存文档，
    // 其后无幸存则取之前最近的一篇（与单删「删哪篇就落到它下一篇」的手感一致）。
    const removeMany = (ids) => {
        const doomed = new Set(ids)
        const currentFiles = state.value.files
        if (!currentFiles.some((file) => doomed.has(file.id))) return

        commitBeforeSwitch()

        const activeIndex = currentFiles.findIndex((file) => file.id === state.value.activeId)
        const survivors = currentFiles.filter((file) => !doomed.has(file.id))

        if (!survivors.length) {
            const file = createDocument('')
            state.value.files = [file]
            state.value.activeId = file.id
            scheduler.schedule({ delay: 0 })
            return
        }

        if (doomed.has(state.value.activeId)) {
            const after = currentFiles.slice(activeIndex + 1).find((file) => !doomed.has(file.id))
            const before = currentFiles
                .slice(0, Math.max(activeIndex, 0))
                .reverse()
                .find((file) => !doomed.has(file.id))
            state.value.activeId = (after || before).id
        }
        state.value.files = survivors
        scheduler.schedule({ delay: 0 })
    }

    const remove = (id) => removeMany([id])

    // 手动排序：把文档挪到 toIndex（按移除自身后的列表计）。顺序随 meta.order 落盘，
    // 别的标签页经 reconcile 采纳 incoming 顺序。不改 updatedAt——排序不是内容变更。
    const move = (id, toIndex) => {
        const list = state.value.files
        const fromIndex = list.findIndex((file) => file.id === id)
        if (fromIndex === -1) return

        const target = Math.max(0, Math.min(Math.trunc(toIndex), list.length - 1))
        if (target === fromIndex) return

        const [file] = list.splice(fromIndex, 1)
        list.splice(target, 0, file)
        scheduler.schedule({ delay: 0 })
    }

    const clearContent = () => setContent('')

    // 切换界面语言时，把「未被改动过」的预置文档换成新语言版本（如中文 README → 英文 README）。
    // 只认内容与旧语言预置逐字一致的同名文档：用户动过一个字就视为自己的文档，绝不覆盖。
    // 返回被替换的文档 id 与新内容，编辑器视图由调用方刷新（与 replaceContent 同约定）。
    const relocalizePresets = (fromLocale, toLocale) => {
        const previous = getPresetDocuments(fromLocale)
        const next = getPresetDocuments(toLocale)
        const replaced = []

        previous.forEach((preset, index) => {
            const target = next[index]
            if (!target || target.name !== preset.name) return
            const oldContent = normalizeLineEndings(preset.content)
            const newContent = normalizeLineEndings(target.content)
            if (oldContent === newContent) return

            files.value
                .filter((file) => file.name === preset.name && file.content === oldContent)
                .forEach((file) => {
                    replaceContent(file.id, newContent)
                    replaced.push({ id: file.id, content: newContent })
                })
        })

        return replaced
    }

    // —— 生命周期 ——
    const hydrate = async () => {
        let nextState
        let needsInitialWrite = false

        if (canPersist) {
            try {
                const savedState = await loadDocumentState()
                if (savedState) {
                    nextState = normalizeState(savedState, getPresetDocuments())
                } else {
                    nextState = createInitialState(getPresetDocuments())
                    needsInitialWrite = true
                }
            } catch (error) {
                console.warn('IndexedDB 加载失败，改用内存数据:', error)
                nextState = createInitialState(getPresetDocuments())
                canPersist = false
                scheduler.setCanPersist(false)
                saveStatus.value = SAVE_STATUS.MEMORY_ONLY
            }
        } else {
            nextState = createInitialState(getPresetDocuments())
            saveStatus.value = SAVE_STATUS.MEMORY_ONLY
        }

        state.value = nextState

        if (needsInitialWrite) {
            try {
                await saveDocumentState(snapshotState(nextState))
                saveStatus.value = SAVE_STATUS.SAVED
            } catch (error) {
                console.warn('IndexedDB 初始化写入失败:', error)
                saveStatus.value = SAVE_STATUS.FAILED
            }
        }

        scheduler.setEnabled(true)
        startSync()
        isReady.value = true
    }

    const flush = () => {
        flushDocumentName()
        return scheduler.flush({ markDirty: false })
    }

    const dispose = () => {
        flush()
        clearTimeout(nameTimer)
        scheduler.dispose()
        stopSync()
    }

    return {
        files,
        activeFile,
        activeFileId,
        content,
        saveStatus,
        saveStatusLabel,
        stats,
        isReady,
        select,
        create,
        importFile,
        setDocumentName,
        replaceContent,
        relocalizePresets,
        remove,
        removeMany,
        move,
        setContent,
        clearContent,
        hydrate,
        flush,
        dispose
    }
}
