<template>
    <div class="panel-toolbar">
        <!-- 文件名 + 保存状态：状态描述的是这份文档，紧跟文件名，折叠/展开两态都可见 -->
        <div class="panel-toolbar__identity">
            <FileSwitcher class="panel-toolbar__switcher" />
            <SaveStatus />
        </div>

        <div class="panel-toolbar__actions">
            <!-- 编辑区专属：新建、清空 -->
            <template v-if="context === 'editor'">
                <button
                    class="toolbar-action-button"
                    type="button"
                    v-tooltip="{ text: t('toolbar.new'), keys: shortcutLabel('new') }"
                    :aria-label="t('toolbar.new')"
                    @click="createNewDocument"
                >
                    <span
                        class="toolbar-action-icon"
                        :style="{ '--icon-url': `url(${newFileIcon})` }"
                        aria-hidden="true"
                    />
                </button>
                <button
                    class="toolbar-action-button"
                    type="button"
                    v-tooltip="{ text: t('toolbar.clear'), keys: shortcutLabel('clear') }"
                    :aria-label="t('toolbar.clear')"
                    @click="actions.clearContent()"
                >
                    <span
                        class="toolbar-action-icon"
                        :style="{ '--icon-url': `url(${clearContentIcon})` }"
                        aria-hidden="true"
                    />
                </button>
            </template>

            <!-- 共用：打开与导入并存——打开保留句柄可写回（仅支持 File System Access 时展示）；
                 导入始终展示，拷贝副本进工作区、不关联磁盘 -->
            <button
                v-if="disk.isSupported"
                class="toolbar-action-button"
                type="button"
                v-tooltip="{ text: t('toolbar.open'), keys: shortcutLabel('open') }"
                :aria-label="t('toolbar.open')"
                @click="disk.openFilePicker()"
            >
                <span
                    class="toolbar-action-icon"
                    :style="{ '--icon-url': `url(${openLocalFileIcon})` }"
                    aria-hidden="true"
                />
            </button>
            <button
                class="toolbar-action-button"
                type="button"
                v-tooltip="{ text: t('toolbar.import'), keys: shortcutLabel('import') }"
                :aria-label="t('toolbar.import')"
                @click="openImportPicker"
            >
                <span
                    class="toolbar-action-icon"
                    :style="{ '--icon-url': `url(${importFileIcon})` }"
                    aria-hidden="true"
                />
            </button>

            <!-- 共用：导出 / 打印收进「更多」菜单，避免小屏挤压文件名 -->
            <PanelToolbarMenu />

            <!-- 共用：复制分享链接（压缩进 URL，无需后端） -->
            <button
                class="toolbar-action-button"
                type="button"
                v-tooltip="{ text: t('toolbar.share'), keys: shortcutLabel('share') }"
                :aria-label="t('toolbar.share')"
                @click="share"
            >
                <span class="toolbar-action-icon" :style="{ '--icon-url': `url(${shareIcon})` }" aria-hidden="true" />
            </button>

            <!-- 编辑区专属：折叠(<) -->
            <button
                v-if="context === 'editor'"
                class="toolbar-action-button"
                type="button"
                v-tooltip="{ text: t('toolbar.collapseEditor'), keys: shortcutLabel('toggle-editor') }"
                :aria-label="t('toolbar.collapseEditor')"
                @click="actions.setEditorCollapsed(true)"
            >
                <span
                    class="toolbar-action-icon panel-toolbar__collapse-icon"
                    :style="{ '--icon-url': `url(${collapseEditorIcon})` }"
                    aria-hidden="true"
                />
            </button>

            <!-- 预览区专属：展开(>) -->
            <button
                v-if="context === 'preview'"
                class="toolbar-action-button"
                type="button"
                v-tooltip="{ text: t('toolbar.expandEditor'), keys: shortcutLabel('toggle-editor') }"
                :aria-label="t('toolbar.expandEditor')"
                @click="actions.setEditorCollapsed(false)"
            >
                <span
                    class="toolbar-action-icon panel-toolbar__collapse-icon"
                    :style="{ '--icon-url': `url(${expandEditorIcon})` }"
                    aria-hidden="true"
                />
            </button>

            <!-- 预览区专属：目录开关，放最右侧，与下方目录列对齐 -->
            <TocToggle v-if="context === 'preview'" />
        </div>
    </div>
</template>

<script setup>
import clearContentIcon from '../assets/clear-content.svg'
import collapseEditorIcon from '../assets/collapse-editor.svg'
import expandEditorIcon from '../assets/expand-editor.svg'
import importFileIcon from '../assets/import-file.svg'
import newFileIcon from '../assets/new-file.svg'
import openLocalFileIcon from '../assets/open-file.svg'
import shareIcon from '../assets/share.svg'
import { shortcutLabel } from '../composables/shortcuts.js'
import { t } from '../i18n/index.js'
import { useWorkspace } from '../workspace/workspaceKey.js'
import FileSwitcher from './FileSwitcher.vue'
import PanelToolbarMenu from './PanelToolbarMenu.vue'
import SaveStatus from './SaveStatus.vue'
import TocToggle from './TocToggle.vue'

defineProps({
    context: {
        type: String,
        default: 'editor',
        validator: (v) => ['editor', 'preview'].includes(v)
    }
})

const { disk, actions, share, openImportPicker, createNewDocument } = useWorkspace()
</script>

<style scoped>
.panel-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    min-width: 0;
}

/* 下拉菜单改以整块区域为定位容器：文件名收缩后，菜单宽度仍按原先的可用宽度计算 */
.panel-toolbar__identity {
    position: relative;
    display: flex;
    align-items: center;
    gap: 6px;
    flex: 1;
    min-width: 0;
}

/* 文件名按内容收缩，让保存状态紧贴其后；空间不足时由文件名省略让位。
   双类选择器压过 FileSwitcher 自身的 flex: 1 / 移动端定宽，不依赖样式表加载顺序 */
.panel-toolbar__identity .panel-toolbar__switcher {
    position: static;
    flex: 0 1 auto;
    width: auto;
    min-width: 0;
}

.panel-toolbar__actions {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
}

@media (max-width: 768px) {
    /* 移动端为上下布局，折叠/展开箭头旋转 90° 指向上下方向 */
    .panel-toolbar__collapse-icon {
        transform: rotate(90deg);
    }
}
</style>
