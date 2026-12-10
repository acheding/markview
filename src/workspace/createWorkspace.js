import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { buildAnchorTable } from '../core/sync/anchorMap.js'
import { createScrollMaster } from '../core/sync/scrollMaster.js'
import { createEditorController } from '../editor/EditorController.js'
import { createPreviewController } from '../preview/PreviewController.js'
import { exportHtml, exportMarkdown, printDocument } from '../services/exporter.js'
import { formatMarkdown } from '../services/formatter.js'
import { SAVE_STATUS } from '../core/documents/persistenceScheduler.js'
import { createCommands } from './commands.js'
import { createDocumentSession } from './documentSession.js'
import { createSearchSession } from './searchSession.js'
import { createLayoutSession } from './layoutSession.js'
import { createHeadingNavigation } from './headingNavigation.js'
import { createFileSession } from './fileSession.js'
import { createImportSession } from './importSession.js'
import { createOrchestrations } from './orchestrations.js'
import { createShareSession } from './shareSession.js'
import { createToastSession } from './toastSession.js'
import { createConfirmSession } from './confirmSession.js'
import { createPreviewRenderSession } from './previewRenderSession.js'
import { matchesShortcut } from '../composables/shortcuts.js'
import { useTheme } from '../composables/useTheme.js'
import { locale, t } from '../i18n/index.js'
import { waitForAnimationFrame } from '../composables/useTransitionSettled.js'

const getElementTop = (container, element) => {
    const containerRect = container.getBoundingClientRect()
    const elementRect = element.getBoundingClientRect()
    return container.scrollTop + elementRect.top - containerRect.top
}

// 在 App 根部组装整个工作区：会话（响应式状态）+ 控制器（命令式门面）+ 编排 + 生命周期。
// 通过 provide 下发，任何组件 useWorkspace() 直接消费。
export const createWorkspace = () => {
    // disk（磁盘文件会话）在 documents 之后创建，此处用闭包引用打破相互依赖：
    // documents 需要「文档名是否锁定」（关联本地文件的文档跟随磁盘文件名），disk 需要 documents。
    let disk = null

    // 另一标签页写入被协调后：丢弃过期文档的编辑器缓存态，并把外部更新推回当前编辑视图。
    const documents = createDocumentSession({
        onExternalUpdate: ({ activeContent, forgetIds }) => {
            forgetIds?.forEach((id) => editorController?.forgetDocument(id))
            // setDoc 内容与内存态一致，其触发的 onDocChanged 会因内容相同而空转，不产生保存回环。
            if (activeContent != null) editorController?.setDoc(activeContent)
        },
        isNameLocked: (id) => Boolean(disk?.isLinked(id))
    })
    const search = createSearchSession({ files: documents.files, activeFileId: documents.activeFileId })
    const layout = createLayoutSession()
    const toast = createToastSession()
    const confirm = createConfirmSession()
    const { theme, toggleTheme } = useTheme()

    // 渲染在 Web Worker 中进行，结果异步写回 html/toc。
    const html = ref('')
    const toc = ref([])
    // 首屏 hydrate 完成（isReady）后编辑器立即出内容，但预览需等 Worker 渲染 + 后处理，
    // 用该标记让预览区在初次发布前保留骨架屏，避免右侧长时间空白。
    const isPreviewReady = ref(false)
    let latestRenderSequence = 0
    let editorController = null
    let previewController = null
    let scrollMaster = null
    let previewCommitUpdating = false
    let renderRevision = 0

    const containsMermaid = (value) => String(value || '').includes('class="mermaid-block"')

    const publishPreview = async (result) => {
        const preserveViewport = Boolean(
            previewController && (containsMermaid(html.value) || containsMermaid(result.html))
        )
        const viewportSnapshot = preserveViewport ? previewController.captureViewport() : null
        previewCommitUpdating = preserveViewport

        try {
            html.value = result.html
            toc.value = result.toc
            isPreviewReady.value = true
            renderRevision += 1
            await nextTick()

            previewController?.invalidate()
            editorController?.setSearchHighlight(search.activeMatch.value)
            previewController?.setSearchHighlight(search.activeMatch.value)
            if (preserveViewport) previewController?.restoreViewport(viewportSnapshot)
            headings.updateActiveHeading()

            if (preserveViewport) await waitForAnimationFrame()
        } finally {
            scrollMaster?.reset()
            previewCommitUpdating = false
        }
    }

    // 首屏抢先绘制：预览尚未首次发布（骨架屏仍在）时，先用带 Mermaid 占位块的原始 HTML
    // 撤掉骨架屏、让文本立即可读；待 mermaid SVG 就位后由 publishPreview 原子替换整份 HTML。
    // 仅在首次发布前触发（isPreviewReady 为 false），故不影响后续输入/切换/主题刷新的原子发布；
    // 也不影响定位精度——所有定位消费方走 whenPublished，仍等 SVG 就位后的最终版面。
    const paintPreview = (result) => {
        if (isPreviewReady.value) return
        html.value = result.html
        toc.value = result.toc
        isPreviewReady.value = true
    }

    const previewRenderer = createPreviewRenderSession({
        onResult: publishPreview,
        onEarlyPaint: paintPreview,
        getTheme: () => theme.value
    })
    // 渲染结果里的少量界面文案（空文档提示、复制按钮等）由 Worker 按语言产出，语言变化即重渲染。
    watch(
        [() => documents.content.value, locale],
        ([source, currentLocale]) => {
            latestRenderSequence = previewRenderer.render(source ?? '', currentLocale)
        },
        { immediate: true }
    )

    const waitForPreviewReady = async () => {
        return previewRenderer.whenPublished(latestRenderSequence)
    }

    // —— 命令式控制器（挂载时创建） ——
    let anchorCache = { signature: '', anchors: null }

    const getEditor = () => editorController
    const getPreview = () => previewController
    const getScrollMaster = () => scrollMaster

    const headings = createHeadingNavigation({ toc, getPreviewController: getPreview })

    const buildAnchors = () => {
        if (!editorController || !previewController) return []
        const editorEl = editorController.scrollDOM
        const previewEl = previewController.scrollDOM

        const signature = [
            renderRevision,
            editorController.docLength(),
            editorEl.scrollHeight,
            editorEl.clientWidth,
            editorEl.clientHeight,
            previewEl.scrollHeight,
            previewEl.clientWidth,
            previewEl.clientHeight
        ].join('|')

        if (anchorCache.signature === signature && anchorCache.anchors) return anchorCache.anchors

        const pairs = previewController.sourceBlocks().map((block) => ({
            editor: editorController.lineTop(block.line),
            preview: getElementTop(previewEl, block.element)
        }))

        anchorCache = {
            signature,
            anchors: buildAnchorTable({
                pairs,
                editorMax: Math.max(0, editorEl.scrollHeight - editorEl.clientHeight),
                previewMax: Math.max(0, previewEl.scrollHeight - previewEl.clientHeight)
            })
        }
        return anchorCache.anchors
    }

    const ensureScrollMaster = () => {
        if (scrollMaster || !editorController || !previewController) return
        const scrollAdapter = (getController) => ({
            getScrollTop: () => getController().scrollDOM.scrollTop,
            getMaxScrollTop: () => {
                const el = getController().scrollDOM
                return Math.max(0, el.scrollHeight - el.clientHeight)
            },
            getClientHeight: () => getController().scrollDOM.clientHeight,
            setScrollTop: (top) => getController().scrollDOM.scrollTo({ top, behavior: 'auto' })
        })
        scrollMaster = createScrollMaster({
            editor: scrollAdapter(getEditor),
            preview: scrollAdapter(getPreview),
            getAnchors: buildAnchors,
            isEnabled: () => layout.isScrollSyncEnabled.value
        })
    }

    // 导航滚动锁：TOC/锚点/回顶触发的是预览区「平滑」滚动，会逐帧驱动编辑器跟随；
    // 但编辑器跟随时产生的 scroll 事件不得反向回弹到预览区，否则会用瞬时跳转打断平滑动画
    // （表现为「滚到一半卡住」）。导航期间锁定滚动源为预览区，滚动结束（scrollend）即释放。
    let syncOwner = null
    let navReleaseTimer = null
    let navScrollEndTarget = null
    let navScrollEndHandler = null

    const releaseNavLock = () => {
        if (!syncOwner) return
        syncOwner = null
        headings.endNavigation()
        scrollMaster?.reset()
        clearTimeout(navReleaseTimer)
        navReleaseTimer = null
        if (navScrollEndTarget && navScrollEndHandler) {
            navScrollEndTarget.removeEventListener('scrollend', navScrollEndHandler)
        }
        navScrollEndTarget = null
        navScrollEndHandler = null
    }

    // 组件在发起预览区平滑导航滚动「之前」调用。
    const beginPreviewNavigation = () => {
        if (!previewController) return
        releaseNavLock()
        syncOwner = 'preview'
        scrollMaster?.reset()
        navScrollEndTarget = previewController.scrollDOM
        navScrollEndHandler = releaseNavLock
        navScrollEndTarget.addEventListener('scrollend', navScrollEndHandler, { once: true })
        // 安全兜底：scrollend 不支持/未触发时也释放，避免锁死联动。
        navReleaseTimer = setTimeout(releaseNavLock, 1200)
    }

    const handleEditorScroll = () => {
        if (previewCommitUpdating) return
        if (syncOwner && syncOwner !== 'editor') return
        scrollMaster?.handleScroll('editor')
    }
    const handlePreviewScroll = () => {
        if (previewCommitUpdating) return
        if (syncOwner && syncOwner !== 'preview') {
            headings.updateActiveHeading()
            return
        }
        scrollMaster?.handleScroll('preview')
        headings.updateActiveHeading()
    }

    // —— 挂载/卸载控制器 ——
    const attachEditor = (hostEl) => {
        editorController = createEditorController({
            parent: hostEl,
            docId: documents.activeFileId.value,
            doc: documents.content.value,
            onDocChanged: (text) => documents.setContent(text),
            onUserIntent: () => search.clearActiveMatch(),
            onScroll: handleEditorScroll,
            onImageNotify: (message) => toast.show(message, { tone: 'warning', duration: 3000 }),
            completion: {
                getHeadings: () => toc.value,
                getDocuments: () => documents.files.value
            }
        })
        editorController.setSearchHighlight(search.activeMatch.value)
        ensureScrollMaster()
        if (!layout.isEditorCollapsed.value) editorController.focus()
    }
    const detachEditor = () => {
        editorController?.destroy()
        editorController = null
        scrollMaster = null
    }
    const attachPreview = (contentEl) => {
        previewController = createPreviewController({ contentEl })
        previewController.setSearchHighlight(search.activeMatch.value)
        ensureScrollMaster()
    }
    const detachPreview = () => {
        previewController = null
        scrollMaster = null
    }

    const orchestrations = createOrchestrations({
        documents,
        search,
        layout,
        headings,
        confirm,
        getEditor,
        getPreview,
        getScrollMaster,
        waitForPreviewReady
    })

    // —— 导出 ——
    // PDF 走浏览器原生打印（printDocument）：原生支持 color-mix 等现代 CSS、文字可选、体积小，
    // 取代了对 html2canvas 的依赖（其无法解析本项目的 color-mix，会渲染即抛错）。
    const exporting = {
        exportActiveFile: () => exportMarkdown(documents.activeFile.value),
        exportHtml: () => {
            if (!previewController) return
            exportHtml(previewController.scrollDOM, documents.activeFile.value?.name, { theme: theme.value })
        },
        print: () => printDocument(documents.activeFile.value?.name)
    }

    // —— 响应式联动 ——
    // 切换文档：编辑器切到该文档的独立 EditorState（各自 undo 历史），再做副作用（清搜索命中、
    // 双侧置顶、清 hash、复位标题）。用 setActiveDocument 而非整段替换，避免跨文档撤销栈污染。
    watch(
        () => documents.activeFileId.value,
        async (id, prevId) => {
            // prevId 为空 = 首屏 hydrate 的 ''→初始文档 激活，不是用户切换文档，
            // 不能清 hash/置顶（否则刷新带 #标题 的链接会被重置为裸 URL）。
            if (!documents.isReady.value || !prevId) return
            editorController?.setActiveDocument(id, documents.content.value)
            search.clearActiveMatch()
            headings.activeHeadingId.value = ''
            editorController?.scrollDOM.scrollTo({ top: 0, behavior: 'auto' })
            previewController?.scrollDOM.scrollTo({ top: 0, behavior: 'auto' })
            headings.clearHash()
            // 切入关联了本地文件的文档：核对磁盘是否有外部修改。
            disk.checkActiveExternal()
            await nextTick()
            headings.updateActiveHeading()
        }
    )

    // 文档被删除 → 丢弃编辑器中保存的对应 EditorState。
    watch(
        () => documents.files.value,
        (files, prevFiles) => {
            if (!editorController || !prevFiles) return
            const ids = new Set(files.map((file) => file.id))
            prevFiles.forEach((file) => {
                if (!ids.has(file.id)) editorController.forgetDocument(file.id)
            })
        }
    )

    // 搜索命中本身变化时只更新两侧高亮；HTML 原子发布后会显式恢复一次高亮。
    watch(
        () => search.activeMatch.value,
        () => {
            editorController?.setSearchHighlight(search.activeMatch.value)
            previewController?.setSearchHighlight(search.activeMatch.value)
            headings.updateActiveHeading()
        },
        { flush: 'post' }
    )

    // 用最新 Worker 原始结果离屏重建主题对应的 Mermaid SVG，再原子发布。
    watch(theme, () => previewRenderer.refresh())

    // 切换界面语言：编辑器占位符 / 查找面板等文案热更新；未改动过的预置 README 换成新语言版本。
    watch(locale, (next, prev) => {
        editorController?.setLocale()
        documents.relocalizePresets(prev, next).forEach(({ id, content }) => {
            if (id === documents.activeFileId.value) editorController?.setDoc(content)
            else editorController?.forgetDocument(id)
        })
    })

    // —— 分享 / 磁盘文件 / 导入会话 ——
    // 分享：生成 #share= 链接 + 启动时消费分享链接（见 shareSession.js）。
    const { shareActiveDocument } = createShareSession({ documents, toast, headings, waitForPreviewReady })

    // 磁盘文件：句柄关联、Ctrl+S 写回、另存为、权限恢复、外部修改检测（见 fileSession.js）。
    disk = createFileSession({ documents, toast, confirm, getEditor })

    // 导入：按钮 / 拖拽 / PWA 双击打开三条入口（见 importSession.js）；「导入」始终是副本，
    // 与「打开」（disk.openFilePicker，仅支持时存在）并存；仅双击打开在支持写回时经 disk 句柄化。
    const { importFiles, openImportPicker, importDroppedFiles, setupFileHandling } = createImportSession({
        documents,
        toast,
        getEditor,
        disk
    })

    // —— 生命周期 ——
    const flushOnLeave = () => documents.flush()
    const handleVisibilityChange = () => {
        // 退后台先落盘；回前台核对活动文档关联的磁盘文件是否被外部修改。
        if (document.visibilityState === 'hidden') documents.flush()
        else disk.checkActiveExternal()
    }
    const checkDiskOnFocus = () => disk.checkActiveExternal()

    // Ctrl/Cmd + S：拦截浏览器「保存网页」。活动文档关联了本地文件则写回磁盘（fileSession 自带提示）；
    // 否则维持原语义——立即落盘 IndexedDB 并提示（内容本就自动保存）。
    const saveNow = async () => {
        if (disk.activeLink.value) {
            await documents.flush()
            await disk.saveActiveToFile()
            return
        }
        if (documents.saveStatus.value === SAVE_STATUS.MEMORY_ONLY) {
            toast.show(t('workspace.memoryOnly'), { tone: 'warning', duration: 3000 })
            return
        }
        await documents.flush()
        toast.show(
            documents.saveStatus.value === SAVE_STATUS.FAILED ? t('workspace.saveFailed') : t('workspace.saved'),
            {
                tone: documents.saveStatus.value === SAVE_STATUS.FAILED ? 'error' : 'success'
            }
        )
    }

    // Ctrl/Cmd + Shift + S：另存为本地文件并建立关联；不支持 File System Access 时降级为下载导出。
    const saveAs = () => {
        if (!disk.isSupported) {
            exporting.exportActiveFile()
            return
        }
        return disk.saveActiveAs()
    }

    // Ctrl/Cmd + Alt + F：整篇 Prettier 格式化（Markdown 结构 + 受支持语言的代码块），
    // 光标经 formatWithCursor 映射保持原位。格式化是异步的（首次还要加载引擎 chunk），
    // 期间用户可能继续输入或切换文档，应用前核对文档未变，变了则静默放弃、绝不覆盖新输入。
    let isFormatting = false
    const formatDocument = async () => {
        const editor = editorController
        if (!editor || isFormatting) return
        isFormatting = true
        try {
            const source = editor.getDoc()
            const { formatted, cursorOffset } = await formatMarkdown(source, editor.getCursorOffset())
            if (editorController !== editor || editor.getDoc() !== source) return
            if (formatted === source) {
                toast.show(t('workspace.alreadyFormatted'))
                return
            }
            editor.applyFormatted(formatted, cursorOffset)
            toast.show(t('workspace.formatted'), { tone: 'success' })
        } catch {
            toast.show(t('workspace.formatFailed'), { tone: 'error', duration: 3000 })
        } finally {
            isFormatting = false
        }
    }

    // Ctrl/Cmd + Alt + K：在光标处插入围栏代码块，光标停在语言标记位；有选区则把选区包进围栏。
    // 编辑区折叠时先展开，否则插入发生在不可见区域。
    const insertCodeBlock = async () => {
        if (layout.isEditorCollapsed.value) await orchestrations.setEditorCollapsed(false)
        editorController?.insertCodeBlock()
    }

    // 新建文档后光标直接落进编辑区，即刻可输入；等一帧让编辑器先切到新文档的 EditorState。
    // 编辑区折叠时保持折叠，不聚焦不可见区域。
    const createNewDocument = async () => {
        documents.create()
        await nextTick()
        if (!layout.isEditorCollapsed.value) editorController?.focus()
    }

    // —— 命令注册表 + 全局快捷键 ——
    // 命令的标题/行为见 workspace/commands.js，键位与展示文案见 composables/shortcuts.js：
    // 命令面板与此处的全局监听消费同一份注册表，tooltip 文案与按键判定同源，改动不会漏其一。
    const commands = createCommands({
        layout,
        actions: orchestrations,
        exporting,
        theme,
        toggleTheme,
        share: shareActiveDocument,
        openImportPicker,
        createNewDocument,
        saveNow,
        saveAs,
        formatDocument,
        insertCodeBlock,
        disk
    })

    const handleKeydown = (event) => {
        const command = commands.find((cmd) => matchesShortcut(event, cmd.id))
        if (!command) return
        event.preventDefault()
        command.run()
    }

    onMounted(() => {
        headings.init()
        setupFileHandling()
        window.addEventListener('pagehide', flushOnLeave)
        window.addEventListener('beforeunload', flushOnLeave)
        // 窗口重获焦点：核对活动文档的磁盘文件是否被其他程序修改。
        window.addEventListener('focus', checkDiskOnFocus)
        document.addEventListener('visibilitychange', handleVisibilityChange)
        document.addEventListener('keydown', handleKeydown)
    })

    onBeforeUnmount(() => {
        releaseNavLock()
        toast.dispose()
        confirm.dispose()
        previewRenderer.dispose()
        documents.dispose()
        headings.dispose()
        detachEditor()
        detachPreview()
        window.removeEventListener('pagehide', flushOnLeave)
        window.removeEventListener('beforeunload', flushOnLeave)
        window.removeEventListener('focus', checkDiskOnFocus)
        document.removeEventListener('visibilitychange', handleVisibilityChange)
        document.removeEventListener('keydown', handleKeydown)
    })

    // 句柄恢复依赖文档列表就绪，串在 hydrate 之后。
    documents.hydrate().then(() => disk.init())

    return {
        documents,
        disk,
        search,
        layout,
        headings,
        toast,
        confirm,
        html,
        toc,
        isPreviewReady,
        exporting,
        actions: orchestrations,
        commands,
        importFiles,
        openImportPicker,
        createNewDocument,
        importDroppedFiles,
        share: shareActiveDocument,
        attachEditor,
        detachEditor,
        attachPreview,
        detachPreview,
        getPreview,
        handlePreviewScroll,
        beginPreviewNavigation
    }
}
