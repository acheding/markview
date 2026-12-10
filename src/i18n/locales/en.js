// English strings. Keys mirror zh.js; a function value handles plurals.
const plural = (n, one, many) => (n === 1 ? one : many)

export default {
    app: {
        subtitle: 'Live Markdown previewer',
        githubTooltip: 'View source on GitHub',
        githubAria: 'View MarkView source on GitHub',
        loading: 'Loading'
    },
    locale: {
        toggleLabel: '中',
        toggleTooltip: '切换到中文',
        toggleAria: '切换到中文 (Switch to Chinese)'
    },
    theme: {
        toLight: 'Switch to light',
        toDark: 'Switch to dark',
        toLightAria: 'Switch to light mode',
        toDarkAria: 'Switch to dark mode'
    },
    search: {
        placeholder: '{shortcut} Search',
        aria: 'Search documents',
        clear: 'Clear search',
        results: 'Search results',
        line: 'Line {n}',
        fileName: 'File name',
        empty: 'No matching documents',
        emptyLine: 'Empty line'
    },
    palette: {
        aria: 'Command palette',
        placeholder: 'Type a command or document name… (new / import / export / share / switch)',
        empty: 'No matching commands',
        switchTo: 'Switch to {name}',
        docHint: 'Document'
    },
    drop: {
        title: 'Drop to import',
        hint: 'Supports .md / .markdown / .txt text files'
    },
    fileSwitcher: {
        switch: 'Switch document',
        untitled: 'Untitled.md',
        linked: 'Linked to a local file',
        delete: 'Delete document',
        remove: 'Remove document',
        selectAll: 'Select all',
        deselectAll: 'Deselect all',
        cancel: 'Cancel',
        deleteSelected: ({ n }) => (n ? `Delete ${n}` : 'Delete'),
        reorderKeyboardHint: 'You can also focus a document and press Alt + ↑ / ↓ to reorder',
        dragHint: 'Drag to reorder',
        longPressHint: 'Long-press and drag to reorder',
        batchDelete: 'Delete multiple',
        confirmRemoveLinked:
            'Remove "{name}"? Only the document in MarkView is removed — the local file stays untouched. Edits not yet written back will be lost.',
        confirmDelete: 'Delete "{name}"? This cannot be undone.',
        removeLabel: 'Remove',
        deleteLabel: 'Delete',
        batchConfirm: ({ n }) =>
            `Delete the ${plural(n, 'selected document', `${n} selected documents`)}? This cannot be undone.`,
        batchLinkedNote: ({ n }) =>
            `${plural(n, '1 of them is', `${n} of them are`)} linked to local files and will only be removed from MarkView — the local files stay untouched. Edits not yet written back will be lost.`,
        batchAllNote: 'A new blank document will be created after everything is deleted.',
        batchTitle: 'Delete documents',
        batchConfirmLabel: 'Delete {n}',
        batchDeleted: ({ n }) => `Deleted ${plural(n, '1 document', `${n} documents`)}`,
        noteSeparator: ' '
    },
    toolbar: {
        new: 'New document',
        clear: 'Clear content',
        open: 'Open local file',
        import: 'Import files',
        share: 'Copy share link',
        collapseEditor: 'Collapse editor',
        expandEditor: 'Expand editor',
        export: 'Export',
        exportMd: 'Export Markdown',
        exportHtml: 'Export HTML',
        exportPdf: 'Export PDF / Print'
    },
    preview: {
        statsAria: 'Document statistics',
        lines: 'Lines',
        words: 'Words',
        chars: 'Chars',
        images: 'Images',
        readingTime: ({ n }) => `~${n} min read`,
        aria: 'Markdown preview',
        backToTop: 'Back to top',
        copy: 'Copy',
        copied: 'Copied',
        copyFailed: 'Copy failed',
        copyCode: 'Copy code',
        empty: 'Type Markdown in the editor on the left to see a live preview here',
        parseError: 'Parse error: {message}',
        mermaidWaiting: 'Waiting for diagram content…',
        mermaidError: 'Mermaid render failed: {message}'
    },
    saveStatus: {
        saved: 'Saved automatically',
        unsaved: 'Unsaved',
        saving: 'Saving',
        failed: 'Save failed',
        memoryOnly: 'In memory only',
        dirtyHint: '{label} — {shortcut} to write back'
    },
    toc: {
        aria: 'Table of contents',
        expandSection: 'Expand section',
        collapseSection: 'Collapse section',
        empty: 'No headings yet',
        expand: 'Show outline',
        collapse: 'Hide outline'
    },
    document: {
        untitledTitle: 'Untitled',
        defaultName: 'Untitled.md',
        sharedName: 'Shared document.md',
        untitledShareName: 'Untitled.md'
    },
    editor: {
        placeholder: 'Type your Markdown here...',
        aria: 'Markdown editor',
        imageData: '⋯ image data {label} ⋯',
        imageTooLarge: ({ n, mb }) => `${plural(n, '1 image is', `${n} images are`)} larger than ${mb}MB`,
        imageCannotInline: ({ n }) => `${plural(n, '1 image is', `${n} images are`)} too large to compress`,
        imageFailed: ({ n }) => `${plural(n, '1 image', `${n} images`)} could not be read`,
        imageNotInserted: '{reasons}; not inserted',
        imageReasonSeparator: ', ',
        completionDocument: 'Workspace document',
        // Empty: CodeMirror falls back to the English source phrases.
        phrases: {}
    },
    commands: {
        new: 'New document',
        open: 'Open local file',
        openHint: 'Markdown, can write back to the file',
        import: 'Import files',
        importHint: 'Markdown / text, imported as a copy',
        find: 'Find and replace',
        findHint: 'Current document',
        format: 'Format document',
        formatHint: 'Tidy Markdown and code blocks',
        codeBlock: 'Insert code block',
        codeBlockHint: 'Cursor lands on the language tag',
        expandEditor: 'Expand editor',
        collapseEditor: 'Collapse editor',
        expandToc: 'Show outline',
        collapseToc: 'Hide outline',
        share: 'Copy share link',
        clear: 'Clear current content',
        themeLight: 'Switch to light theme',
        themeDark: 'Switch to dark theme',
        locale: '切换到中文 (Switch to Chinese)',
        localeHint: 'Language / 语言',
        saveToFile: 'Write back to local file',
        save: 'Save now',
        saveAs: 'Save as local file',
        saveAsHint: 'Save as a local file and open it',
        exportMd: 'Export Markdown',
        exportHtml: 'Export HTML',
        print: 'Export PDF / Print',
        printHint: 'Browser print, can save as PDF'
    },
    confirm: {
        ok: 'OK',
        cancel: 'Cancel'
    },
    workspace: {
        memoryOnly: 'Browser storage is unavailable; content only lasts for this session',
        saveFailed: 'Save failed, please try again',
        saved: 'Saved',
        alreadyFormatted: 'Already formatted',
        formatted: 'Formatted — Ctrl+Z undoes it in one step',
        formatFailed: 'Formatting failed; content unchanged',
        clearTitle: 'Clear content',
        clearMessage: 'Clear all content of the current document? You can undo this (Ctrl + Z).',
        clearLabel: 'Clear'
    },
    file: {
        status: {
            synced: 'Written to file',
            dirty: 'Not written to file',
            writing: 'Writing to file',
            permission: 'Re-grant file access',
            missing: 'Local file missing'
        },
        missingTitle: 'Local file missing',
        missingMessage:
            'Cannot access "{name}". It may have been moved, renamed or deleted. Your edits are still saved in MarkView and can be saved to a new location.',
        missingSaveAs: 'Save as local file',
        missingKeep: 'Keep in MarkView only',
        detached: 'Unlinked from "{name}"; the document stays saved in MarkView',
        reloaded: 'Loaded the latest file content',
        conflictTitle: 'File changed outside MarkView',
        conflictMessage:
            'The local file "{name}" differs from the current document. Loading the file version discards edits not yet written back; keeping the current content lets you overwrite the file later with Ctrl+S.',
        conflictLoad: 'Load file version',
        conflictKeep: 'Keep current content',
        noWritePermission: 'No write permission for the file; use "Save as local file" instead',
        overwriteTitle: 'Local file updated',
        overwriteMessage: '"{name}" was modified by another program. Writing back will overwrite those changes.',
        overwriteConfirm: 'Write back anyway',
        written: 'Written to {name}',
        writeFailed: 'Failed to write the file; try again or use "Save as local file"',
        saveAsFailed: 'Save as failed, please try again',
        savedTo: 'Saved to {name}',
        writeFileFailed: 'Failed to write the file, please try again',
        openedPartial: ({ ok, failed }) => `Opened ${plural(ok, '1 file', `${ok} files`)}, ${failed} failed`,
        openFailedCount: ({ n }) => `Failed to open ${plural(n, '1 file', `${n} files`)}`,
        switchedToOpen: 'File already open; switched to its document',
        opened: ({ n }) => (n > 1 ? `Opened ${n} files` : 'File opened'),
        openFailed: 'Failed to open the file, please try again',
        permissionRestored: 'File access restored',
        permissionDenied: 'File access was not granted'
    },
    import: {
        partial: ({ ok, failed }) => `Imported ${plural(ok, '1 file', `${ok} files`)}, ${failed} failed`,
        failedCount: ({ n }) => `Failed to import ${plural(n, '1 file', `${n} files`)}`,
        imported: ({ n }) => `Imported ${plural(n, '1 file', `${n} files`)}`,
        unsupported: 'Unsupported file format; only .md / .markdown / text files are supported'
    },
    share: {
        opened: 'Opened the shared document',
        anchorLink: 'Heading share link',
        link: 'Share link',
        copiedLong: '{label} copied (long, may get truncated)',
        copied: '{label} copied to clipboard',
        manualCopy: 'Link generated — please copy it from the address bar'
    }
}
