import { autocompletion, closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import { indentWithTab } from '@codemirror/commands'
import { markdown } from '@codemirror/lang-markdown'
import { bracketMatching } from '@codemirror/language'
import { search, searchKeymap } from '@codemirror/search'
import { Compartment, EditorState, Prec } from '@codemirror/state'
import {
    EditorView,
    highlightActiveLine,
    highlightActiveLineGutter,
    keymap,
    lineNumbers,
    placeholder
} from '@codemirror/view'
import { minimalSetup } from 'codemirror'
import { t } from '../../i18n/index.js'
import { markdownCodeLanguages } from './codeLanguages.js'
import { editorTheme } from './theme.js'
import { createImagePaste } from './imagePaste.js'
import { imageDataUrlFold, imageDataUrlFoldTheme } from './imageDataUrlFold.js'
import { languageCompletionExtensions } from './languageCompletions.js'
import { createMarkdownCompletionSource } from './markdownCompletion.js'
import { searchHighlightField } from './searchHighlight.js'
import { markviewSearchPanel } from './searchPanel.js'
import { vitePressSyntaxHighlighting } from './syntaxTheme.js'
import { userIntentExtension } from './userIntent.js'

// 随界面语言变化的编辑器文案：占位符、无障碍标签，以及 CodeMirror phrases
// （@codemirror/search 播报、「跳转到行」对话框和自定义查找面板 searchPanel.js 均经 state.phrase 取词，
// 键为英文原文，英文界面 phrases 为空即回退原文）。放进 Compartment，切换语言时整体 reconfigure。
export const createLocaleExtension = () => [
    EditorState.phrases.of(t('editor.phrases')),
    placeholder(t('editor.placeholder')),
    EditorView.contentAttributes.of({ 'aria-label': t('editor.aria') })
]

// 组装编辑器全部扩展。主题放进 Compartment，为将来的暗色主题热切换预留 reconfigure 能力。
export const createEditorExtensions = ({ onDocChanged, onUserIntent, onImageNotify, completion }) => {
    const themeCompartment = new Compartment()
    const localeCompartment = new Compartment()
    const markdownCompletionSource = createMarkdownCompletionSource(completion)
    const markdownSupport = markdown({ codeLanguages: markdownCodeLanguages })

    const extensions = [
        minimalSetup,
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        markdownSupport,
        markdownSupport.language.data.of({ autocomplete: markdownCompletionSource }),
        languageCompletionExtensions,
        autocompletion({ activateOnTyping: true, maxRenderedOptions: 40 }),
        // 括号 / 引号 / 反引号自动配对与匹配高亮，便于写链接 []()、行内代码 `` 等。
        closeBrackets(),
        bracketMatching(),
        // closeBrackets 的 Backspace（成对删除）需盖过 minimalSetup 的默认 Backspace，故提到高优先级。
        Prec.high(keymap.of(closeBracketsKeymap)),
        // Tab 缩进：优先级低于补全键位，补全弹出时 Tab 接受候选，否则缩进当前行 / 选区。
        keymap.of([indentWithTab]),
        // 查找替换：自定义面板（含命中计数 / 出入场动画），悬浮于编辑区右上（placement 见面板与主题）。
        // Mod-F 从键位表剔除，统一走全局快捷键（createWorkspace 监听）：编辑器内外行为一致，
        // 且避免编辑器聚焦时键位与全局监听双重触发；Mod-D 也剔除——minimalSetup 无多选支持，
        // 该键退化为无用且与浏览器加书签冲突。保留 F3 / Mod-G 上下个等。
        search({ createPanel: markviewSearchPanel }),
        keymap.of(searchKeymap.filter((binding) => !['Mod-f', 'Mod-d'].includes(binding.key))),
        vitePressSyntaxHighlighting,
        EditorView.lineWrapping,
        searchHighlightField,
        createImagePaste({ onNotify: onImageNotify }),
        imageDataUrlFold,
        imageDataUrlFoldTheme,
        themeCompartment.of(editorTheme),
        localeCompartment.of(createLocaleExtension()),
        EditorView.contentAttributes.of({ spellcheck: 'false' }),
        userIntentExtension({ onDocChanged, onUserIntent })
    ]

    return { extensions, themeCompartment, localeCompartment }
}
