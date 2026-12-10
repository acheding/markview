import { setLocale } from './index.js'

// 单测断言沿用中文文案；Node 的 navigator.language 随系统而变，这里固定为中文，避免结果依赖运行环境。
setLocale('zh')
