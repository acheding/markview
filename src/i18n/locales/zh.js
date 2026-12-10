// 简体中文文案。键按功能区分组；值为字符串（{name} 占位插值）或函数（需按参数变形时使用）。
export default {
    app: {
        subtitle: '本地 Markdown 实时预览工具',
        githubTooltip: '在 GitHub 上查看源码',
        githubAria: '在 GitHub 上查看 MarkView 源码',
        loading: '加载中'
    },
    locale: {
        // 切换按钮展示「目标语言」，便于不懂当前语言的用户也能认出来
        toggleLabel: 'EN',
        toggleTooltip: 'Switch to English',
        toggleAria: 'Switch to English（切换到英文）'
    },
    theme: {
        toLight: '切换到浅色',
        toDark: '切换到暗色',
        toLightAria: '切换到浅色模式',
        toDarkAria: '切换到暗色模式'
    },
    search: {
        placeholder: '{shortcut} 搜索文档',
        aria: '搜索文档',
        clear: '清空搜索',
        results: '搜索结果',
        line: '第 {n} 行',
        fileName: '文档名',
        empty: '没有找到匹配的文档',
        emptyLine: '空行'
    },
    palette: {
        aria: '命令面板',
        placeholder: '输入命令或文档名…（新建 / 导入 / 导出 / 分享 / 切换文档）',
        empty: '没有匹配的命令',
        switchTo: '切换到 {name}',
        docHint: '文档'
    },
    drop: {
        title: '松开以导入',
        hint: '支持 .md / .markdown / .txt 文本文件'
    },
    fileSwitcher: {
        switch: '切换文档',
        untitled: '未命名.md',
        linked: '已关联本地文件',
        delete: '删除文档',
        remove: '移除文档',
        selectAll: '全选',
        deselectAll: '取消全选',
        cancel: '取消',
        deleteSelected: ({ n }) => (n ? `删除 ${n} 篇` : '删除'),
        reorderKeyboardHint: '也可聚焦文档后按 Alt + ↑ / ↓ 调整顺序',
        dragHint: '拖动可调整顺序',
        longPressHint: '长按拖动可调整顺序',
        batchDelete: '批量删除',
        confirmRemoveLinked:
            '确定要移除「{name}」吗？只会移除 MarkView 中的文档，本地文件不会被删除；尚未写回的编辑将会丢失。',
        confirmDelete: '确定要删除「{name}」吗？删除后无法恢复。',
        removeLabel: '移除',
        deleteLabel: '删除',
        batchConfirm: '确定要删除选中的 {n} 篇文档吗？删除后无法恢复。',
        batchLinkedNote:
            '其中 {n} 篇关联了本地文件，只会从 MarkView 中移除，本地文件不会被删除；尚未写回的编辑将会丢失。',
        batchAllNote: '全部删除后会自动新建一篇空白文档。',
        batchTitle: '批量删除文档',
        batchConfirmLabel: '删除 {n} 篇',
        batchDeleted: '已删除 {n} 篇文档',
        // 两段提示之间的分隔：中文句末已带句号，直接拼接
        noteSeparator: ''
    },
    toolbar: {
        new: '新建文档',
        clear: '清空内容',
        open: '打开本地文件',
        import: '导入文件',
        share: '复制分享链接',
        collapseEditor: '折叠编辑区',
        expandEditor: '展开编辑区',
        export: '导出',
        exportMd: '导出 Markdown',
        exportHtml: '导出 HTML',
        exportPdf: '导出 PDF / 打印'
    },
    preview: {
        statsAria: '文档统计',
        lines: '行数',
        words: '字数',
        chars: '字符',
        images: '图片',
        readingTime: '约 {n} 分钟读完',
        aria: 'Markdown 预览',
        backToTop: '回到顶部',
        copy: '复制',
        copied: '已复制',
        copyFailed: '复制失败',
        copyCode: '复制代码',
        empty: '在左侧编辑区输入 Markdown，右侧将实时预览',
        parseError: '解析出错：{message}',
        mermaidWaiting: '等待图表内容…',
        mermaidError: 'Mermaid 渲染失败：{message}'
    },
    saveStatus: {
        saved: '已自动保存',
        unsaved: '未保存',
        saving: '保存中',
        failed: '保存失败',
        memoryOnly: '仅内存保存',
        dirtyHint: '{label}，{shortcut} 写回'
    },
    toc: {
        aria: '文档目录',
        expandSection: '展开小节',
        collapseSection: '折叠小节',
        empty: '暂无目录',
        expand: '展开目录',
        collapse: '收起目录'
    },
    document: {
        untitledTitle: '未命名文档',
        defaultName: '新文档.md',
        sharedName: '分享文档.md',
        untitledShareName: '未命名文档.md'
    },
    editor: {
        placeholder: '在此输入 Markdown 内容...',
        aria: 'Markdown 编辑器',
        imageData: '⋯ 图片数据 {label} ⋯',
        imageTooLarge: '{n} 张图片超过 {mb}MB',
        imageCannotInline: '{n} 张图片过大且无法压缩',
        imageFailed: '{n} 张图片读取失败',
        imageNotInserted: '{reasons}，未插入',
        imageReasonSeparator: '，',
        completionDocument: '工作区文档',
        // CodeMirror phrases：键为库内 / 自定义面板的英文原文，值为译文（英文界面留空即回退原文）。
        phrases: {
            'current match': '当前匹配',
            'on line': '所在行',
            'replaced $ matches': '已替换 $ 处匹配',
            'replaced match on line $': '已替换第 $ 行的匹配',
            'Go to line': '跳转到行',
            go: '跳转',
            Find: '查找',
            'Replace with': '替换为',
            'Match case': '区分大小写',
            'Whole word': '全字匹配',
            'Regular expression': '正则表达式',
            Previous: '上一个',
            Next: '下一个',
            Replace: '替换',
            'Replace all': '全部替换',
            Close: '关闭',
            'Invalid expression': '表达式无效'
        }
    },
    commands: {
        new: '新建文档',
        open: '打开本地文件',
        openHint: 'Markdown，可写回原文件',
        import: '导入文件',
        importHint: 'Markdown / 文本，导入副本',
        find: '查找替换',
        findHint: '当前文档',
        format: '格式化文档',
        formatHint: '规范 Markdown 与代码块',
        codeBlock: '插入代码块',
        codeBlockHint: '光标停在语言标记位',
        expandEditor: '展开编辑区',
        collapseEditor: '折叠编辑区',
        expandToc: '展开目录',
        collapseToc: '收起目录',
        share: '复制分享链接',
        clear: '清空当前内容',
        themeLight: '切换到浅色主题',
        themeDark: '切换到暗色主题',
        locale: 'Switch to English（切换到英文）',
        localeHint: 'Language / 语言',
        saveToFile: '写回本地文件',
        save: '立即保存',
        saveAs: '另存为本地文件',
        saveAsHint: '另存为本地文件并打开',
        exportMd: '导出 Markdown',
        exportHtml: '导出 HTML',
        print: '导出 PDF / 打印',
        printHint: '浏览器打印，可另存 PDF'
    },
    confirm: {
        ok: '确定',
        cancel: '取消'
    },
    workspace: {
        memoryOnly: '浏览器存储不可用，内容仅在本次会话有效',
        saveFailed: '保存失败，请重试',
        saved: '已保存',
        alreadyFormatted: '内容已符合格式',
        formatted: '已格式化，Ctrl+Z 可整体撤销',
        formatFailed: '格式化失败，内容未做改动',
        clearTitle: '清空内容',
        clearMessage: '确定要清空当前文档的所有内容吗？此操作可撤销（Ctrl + Z）。',
        clearLabel: '清空'
    },
    file: {
        status: {
            synced: '已写回文件',
            dirty: '未写回文件',
            writing: '正在写入文件',
            permission: '重新授权文件访问',
            missing: '本地文件已丢失'
        },
        missingTitle: '本地文件已丢失',
        missingMessage:
            '无法访问「{name}」。文件可能已被移动、重命名或删除，当前编辑仍保存在 MarkView 中，可另存到新的位置。',
        missingSaveAs: '另存为本地文件',
        missingKeep: '仅保留在 MarkView',
        detached: '已取消与「{name}」的关联，文档将继续保存在 MarkView 中',
        reloaded: '已加载文件的最新内容',
        conflictTitle: '文件已被外部修改',
        conflictMessage:
            '「{name}」本地文件的内容与当前文档不一致。加载文件版本将丢弃当前未写回的编辑；保留当前内容则可稍后用 Ctrl+S 写回覆盖。',
        conflictLoad: '加载文件版本',
        conflictKeep: '保留当前内容',
        noWritePermission: '未获得文件写入权限，可用「另存为本地文件」保存',
        overwriteTitle: '本地文件已更新',
        overwriteMessage: '「{name}」已被其他程序修改，写回将覆盖这些修改。',
        overwriteConfirm: '仍然写回',
        written: '已写回 {name}',
        writeFailed: '写回文件失败，请重试或使用「另存为本地文件」',
        saveAsFailed: '另存为失败，请重试',
        savedTo: '已保存到 {name}',
        writeFileFailed: '写入文件失败，请重试',
        openedPartial: '已打开 {ok} 个文件，{failed} 个失败',
        openFailedCount: '{n} 个文件打开失败',
        switchedToOpen: '文件已打开，已切换到对应文档',
        opened: ({ n }) => (n > 1 ? `已打开 ${n} 个文件` : '已打开文件'),
        openFailed: '打开文件失败，请重试',
        permissionRestored: '已恢复文件访问',
        permissionDenied: '未获得文件访问权限'
    },
    import: {
        partial: '已导入 {ok} 个文件，{failed} 个失败',
        failedCount: '{n} 个文件导入失败',
        imported: '已导入 {n} 个文件',
        unsupported: '不支持的文件格式，仅支持 .md / .markdown / 文本文件'
    },
    share: {
        opened: '已打开分享的文档',
        anchorLink: '定位分享链接',
        link: '分享链接',
        copiedLong: '{label}已复制（较长，可能被截断）',
        copied: '{label}已复制到剪贴板',
        manualCopy: '已生成链接，请从地址栏手动复制'
    }
}
