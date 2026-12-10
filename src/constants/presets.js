import readmeEn from '../../README.en.md?raw'
import readmeZh from '../../README.md?raw'
import { locale } from '../i18n/index.js'

// 首次启动、IndexedDB 为空时写入的预置文档；按界面语言选用中文 / 英文版 README。
const PRESETS = {
    zh: [{ name: 'README.md', content: readmeZh }],
    en: [{ name: 'README.md', content: readmeEn }]
}

export const getPresetDocuments = (value = locale.value) => PRESETS[value] || PRESETS.zh
