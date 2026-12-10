import readmeEn from '../../README.en.md?raw'
import readmeZh from '../../README.md?raw'
import { locale } from '../i18n/index.js'

// README 里只给 GitHub 看的区块（徽章、在线体验链接、截图）：用 HTML 注释标记首尾，
// GitHub 渲染时注释不可见；作为应用内预置文档时整块剥掉——相对路径截图在应用里无法显示，
// 外链徽章也违背「无需联网」。
const GITHUB_ONLY_BLOCK = /<!--\s*github-only:start\s*-->[\s\S]*?<!--\s*github-only:end\s*-->[ \t]*(?:\r?\n)*/g

export const stripGithubOnly = (markdown) => markdown.replace(GITHUB_ONLY_BLOCK, '')

// 首次启动、IndexedDB 为空时写入的预置文档；按界面语言选用中文 / 英文版 README。
// 文件名与 README 的一级标题保持一致，否则首次编辑时自动命名会把文件名改掉。
const PRESETS = {
    zh: [{ name: 'MarkView.md', content: stripGithubOnly(readmeZh) }],
    en: [{ name: 'MarkView.md', content: stripGithubOnly(readmeEn) }]
}

export const getPresetDocuments = (value = locale.value) => PRESETS[value] || PRESETS.zh
