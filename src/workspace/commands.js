// 命令注册表：命令的 id、标题、行为的单一来源；键位与文案按 id 关联到 composables/shortcuts.js。
// 全局快捷键监听（createWorkspace）与命令面板（CommandPalette）消费同一份列表，
// 新增命令 / 改行为只动这里，改键位只动 shortcuts.js，两侧不会再漏改其一。
// 标题写成函数：折叠态 / 主题等动态标题在展示时求值，命令面板的 computed 顺势收集依赖。
// inPalette 亦可为函数：按能力（如 File System Access 支持与否）动态决定是否进面板。
// 标题 / hint 经 t() 取当前语言文案，切换语言后命令面板随 computed 自动刷新。
import { t, toggleLocale } from '../i18n/index.js'

export const createCommands = ({
    layout,
    actions,
    exporting,
    theme,
    toggleTheme,
    share,
    openImportPicker,
    createNewDocument,
    saveNow,
    saveAs,
    formatDocument,
    insertCodeBlock,
    disk
}) => [
    // createNewDocument 而非 documents.create：新建后顺带把光标聚焦进编辑区（见 createWorkspace）。
    { id: 'new', title: () => t('commands.new'), run: () => createNewDocument() },
    // 「打开」与「导入」是两个并存的入口，不做二选一：
    // 打开 = 保留句柄、Ctrl+S 写回原文件，仅支持 File System Access 时存在（不支持的浏览器
    //        无按钮、不进面板、Ctrl+O 键位归还「导入」，见 shortcuts.js）；
    // 导入 = 拷贝一份进工作区、与磁盘断开，始终可用。
    {
        id: 'open',
        title: () => t('commands.open'),
        hint: () => t('commands.openHint'),
        inPalette: () => disk.isSupported,
        run: () => disk.openFilePicker()
    },
    {
        id: 'import',
        title: () => t('commands.import'),
        hint: () => t('commands.importHint'),
        run: () => openImportPicker()
    },
    // Ctrl+F 的唯一入口（编辑器键位表已剔除 Mod-F）；编辑区折叠时会先展开再唤起面板。
    {
        id: 'find',
        title: () => t('commands.find'),
        hint: () => t('commands.findHint'),
        run: () => actions.openFindPanel()
    },
    // Prettier 整篇格式化（含受支持语言的代码块），一步 Ctrl+Z 可整体撤销；见 createWorkspace。
    {
        id: 'format',
        title: () => t('commands.format'),
        hint: () => t('commands.formatHint'),
        run: () => formatDocument()
    },
    // 插入围栏代码块，光标停在语言标记位；标记决定高亮与格式化能力（如 JSON 内容应标 json 而非 js）。
    {
        id: 'code-block',
        title: () => t('commands.codeBlock'),
        hint: () => t('commands.codeBlockHint'),
        run: () => insertCodeBlock()
    },
    {
        id: 'toggle-editor',
        title: () => (layout.isEditorCollapsed.value ? t('commands.expandEditor') : t('commands.collapseEditor')),
        run: () => actions.setEditorCollapsed(!layout.isEditorCollapsed.value)
    },
    // 窄屏（≤900px）目录本就不展示，收起/展开无意义：不进面板，快捷键也不生效（免得暗中改掉持久化的收起状态）。
    {
        id: 'toggle-toc',
        title: () => (layout.isTocCollapsed.value ? t('commands.expandToc') : t('commands.collapseToc')),
        inPalette: () => layout.isTocVisible.value,
        run: () => {
            if (layout.isTocVisible.value) layout.setTocCollapsed(!layout.isTocCollapsed.value)
        }
    },
    // 不透传调用处的事件对象：share 的入参是锚点，只接受显式字符串。
    { id: 'share', title: () => t('commands.share'), run: () => share() },
    { id: 'clear', title: () => t('commands.clear'), run: () => actions.clearContent() },
    {
        id: 'theme',
        title: () => (theme.value === 'dark' ? t('commands.themeLight') : t('commands.themeDark')),
        run: () => toggleTheme()
    },
    // 标题双语（目标语言在前），不懂当前界面语言的人也能在面板里找到它。
    {
        id: 'locale',
        title: () => t('commands.locale'),
        hint: () => t('commands.localeHint'),
        run: () => toggleLocale()
    },
    // 内容本就自动落盘，Ctrl+S 对普通文档仅作「立即保存 + 提示」；关联本地文件的文档则写回磁盘。
    // 术语约定：「本地」只指磁盘文件；IndexedDB 侧一律说「保存 / 保存在 MarkView 中」，不再用「本地」。
    {
        id: 'save',
        title: () => (disk.activeLink.value ? t('commands.saveToFile') : t('commands.save')),
        inPalette: false,
        run: () => saveNow()
    },
    // 另存为本地文件并打开（Ctrl+Shift+S）；不支持 File System Access 时快捷键降级为下载导出、不进面板。
    {
        id: 'save-as',
        title: () => t('commands.saveAs'),
        hint: () => t('commands.saveAsHint'),
        inPalette: () => disk.isSupported,
        run: () => saveAs()
    },
    { id: 'export-md', title: () => t('commands.exportMd'), run: () => exporting.exportActiveFile() },
    { id: 'export-html', title: () => t('commands.exportHtml'), run: () => exporting.exportHtml() },
    {
        id: 'print',
        title: () => t('commands.print'),
        hint: () => t('commands.printHint'),
        run: () => exporting.print()
    }
]
