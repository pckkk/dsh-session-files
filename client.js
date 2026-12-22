window.__ModuleLoader__.load({
  id: '@local/dsh-session-files',
  factory(require) {
    const React = require('react');
    const { MarkdownText } = require('@deepseek-ai/dsh-client-ui-primitives/client');
    const h = React.createElement;
    const { useEffect, useMemo, useRef, useState } = React;
    const NS = 'dsh-session-files';
    const API = 'api/dsh-session-files';
    const PANEL_ID = 'dsh-session-files';
    const PREVIEW_GRID_MIN_WIDTH = 1140;
    const HIDDEN_RULES_STORAGE_KEY = 'dsh-session-files:hidden-patterns:v1';
    const REFRESH_INTERVAL_STORAGE_KEY = 'dsh-session-files:refresh-interval:v2';
    const LEGACY_REFRESH_INTERVAL_STORAGE_KEY = 'dsh-session-files:refresh-interval:v1';
    const AUTO_RULE_STORAGE_KEY = 'dsh-session-files:auto-archive:v1';
    const REFRESH_UNITS = {
      minutes: { ms: 60_000, min: 1, max: 1440 },
      hours: { ms: 3_600_000, min: 1, max: 168 },
      days: { ms: 86_400_000, min: 1, max: 30 },
    };
    const REFRESH_UNIT_ORDER = ['minutes', 'hours', 'days'];
    const DEFAULT_REFRESH_INTERVAL = { value: 30, unit: 'minutes' };

    const TEXT = {
      zh: {
        navLabel: '会话文件',
        title: '会话文件',
        subtitle: '收拢所有 DSH 会话写出的文件，按工作区查找；点击文件名在本页侧边栏预览，行尾的对话按钮可跳到来源对话，选中的文件可整理成一份归档副本。',
        refresh: '刷新',
        refreshHint: '重新读取全部会话的最新记录',
        refreshing: '扫描中…',
        scanList: '正在收集会话列表…',
        scanProgress: '正在读取会话 {done} / {total}…',
        scanningLabel: '正在扫描会话文件',
        staleScanning: '正在刷新；下面先显示上一次的扫描结果。',
        scanFailed: '扫描没有完成',
        statsFiles: '文件',
        statsSessions: '出过文件的会话',
        statsWorkspaces: '工作区',
        statsSize: '总大小',
        workspaceAll: '全部工作区',
        workspaceLabel: '工作区',
        workspaceUnknown: '未指定工作区',
        untitledSession: '会话 {id}',
        typeAll: '全部',
        typeDoc: '文档',
        typeSheet: '表格',
        typeImage: '图片',
        typeCode: '代码',
        typeOther: '其他',
        typeLabel: '类型',
        searchPlaceholder: '搜索文件名、路径或会话…',
        searchLabel: '搜索会话文件',
        clearSearch: '清空搜索',
        sortLabel: '排序',
        sortRecent: '最近修改',
        sortName: '按文件名',
        sortSize: '按文件大小',
        sortAscending: '当前升序，激活可切换为降序',
        sortDescending: '当前降序，激活可切换为升序',
        extensionLabel: '文件后缀',
        allExtensions: '全部后缀',
        noExtension: '无后缀',
        hiddenRules: '隐藏规则',
        hiddenRulesTitle: '隐藏文件规则',
        hiddenRulesDescription: '每行一个 glob 模式，隐藏匹配到的文件。语法参考 VS Code 的 files.exclude；规则会同时匹配工作区相对路径和完整路径，保存后立即生效。',
        hiddenRulesPlaceholder: '**/*.tmp\n**/node_modules/**\n**/.DS_Store',
        hiddenRulesExamples: '示例：**/*.tmp 隐藏临时文件；**/node_modules/** 隐藏目录内容；dist/** 隐藏工作区根目录的 dist；**/.DS_Store 隐藏系统文件。',
        hiddenRulesTooMany: '最多支持 100 条隐藏规则，请精简后再保存。',
        hiddenRulesClear: '清空规则',
        hiddenRulesSave: '保存规则',
        editHiddenRules: '编辑隐藏规则',
        hiddenRulesStorageFailed: '规则已应用到当前页面，但无法保存到本机浏览器存储；重新打开页面后可能丢失。请检查浏览器存储权限或空间。',
        allHiddenTitle: '所有文件都被隐藏规则过滤了',
        allHiddenBody: '当前 {count} 个文件被 {rules} 条隐藏规则隐藏。编辑规则，或清空规则后恢复显示。',
        hiddenNote: '已隐藏 {count} 个文件（{rules} 条规则）。',
        settingsButton: '设置',
        settingsTitle: '设置',
        settingsRefreshLabel: '自动刷新间隔',
        settingsRefreshUnitLabel: '时间单位',
        settingsRefreshHint: '页面打开时，每隔这段时间检查一次是否有新文件。默认 30 分钟；可选单位：分钟（1–1440）、小时（1–168）、天（1–30）。',
        settingsRefreshInvalid: '当前单位下，刷新间隔必须是 {min}–{max} 之间的整数。',
        unitMinutes: '分钟',
        unitHours: '小时',
        unitDays: '天',
        settingsStorageFailed: '设置已应用，但无法保存到本机浏览器存储；重新加载或重启 DSH 后可能丢失。请检查浏览器存储权限或空间。',
        saveSettings: '保存设置',
        autoArchiveSection: '自动归档规则',
        autoArchiveEnabled: '启用自动归档',
        autoArchivePatterns: '匹配模式（每行一个 glob）',
        autoArchivePatternsPlaceholder: '**/*.tmp\n**/dist/**',
        autoArchiveDestination: '自动归档位置',
        autoArchiveMove: '自动归档时移动原文件（可撤销）',
        autoArchiveHint: '页面打开并刷新文件列表后，会自动归档匹配且尚未整理、未被忽略或隐藏的文件；每次执行仍可在提示条或右上角“撤销整理”中撤销。',
        autoArchivePreview: '预览匹配',
        autoArchivePreviewLoading: '正在预览…',
        autoArchivePreviewResult: '当前会匹配 {count} 个未整理文件：{names}',
        autoArchiveNoMatches: '当前没有匹配的未整理文件。',
        autoArchiveNeedsPattern: '启用自动归档时至少需要一条匹配规则。',
        autoArchiveNeedsDestination: '启用自动归档时需要填写归档位置。',
        autoArchiveBadDestination: '自动归档位置必须是绝对路径。',
        autoArchiveSuccess: '已按规则自动归档 {count} 个文件到 {destination}',
        autoArchiveFailed: '自动归档失败：{error}',
        autoArchiveDisabledAfterUndo: '自动归档规则已停用，避免撤销后的文件再次被自动归档；如需继续，请在设置中重新启用。',
        colFile: '文件',
        colSession: '来源会话',
        colType: '类型',
        colModified: '修改时间',
        colSize: '大小',
        colActions: '操作',
        tableCaption: 'DSH 会话生成的文件清单',
        selectAll: '选择当前列表中的全部文件',
        selectFile: '选择文件 {name}',
        openFile: '打开 {name}',
        previewFile: '在侧边栏预览 {name}',
        openExternal: '用默认应用打开 {name}',
        openDefaultApp: '用默认应用打开',
        revealInFinder: '在访达中显示',
        jumpToConversation: '跳转到来源对话：{name}',
        previewPaneTitle: '文件预览',
        previewClose: '关闭预览',
        previewLoading: '正在读取文件…',
        previewUnsupported: '这种文件暂不支持内嵌预览，可以用默认应用打开。',
        previewTooLarge: '文件太大，无法内嵌预览（{size}）。',
        previewMissing: '文件已不存在，可能已被移动或删除。',
        previewTruncated: '文件较大，仅显示前 512 KB。',
        copyCode: '复制代码',
        copiedCode: '已复制',
        markdownFootnotes: '脚注',
        previewImageFailed: '图片无法显示，文件可能已损坏或格式不受支持。',
        pdfSummaryTitle: 'PDF 摘要',
        pdfPages: '共 {count} 页',
        pdfPagesEstimated: '约 {count} 页',
        pdfPagesUnknown: '页数未知',
        pdfSummaryNote: '这里只展示文件信息和首页缩略图，不提取 PDF 正文。',
        pdfThumbnailUnavailable: '首页缩略图暂时无法生成，可以先用默认应用打开查看。',
        pdfFirstPageAlt: 'PDF 首页缩略图：{name}',
        sourceSessionLabel: '来源会话',
        jumpFailed: '无法跳到来源对话；该对话可能已被删除，或当前无法打开。',
        revealFile: '在访达中显示 {name}',
        copyPath: '复制完整路径：{name}',
        noDescription: '未记录说明',
        showingCount: '显示 {shown} / {total} 个文件',
        emptyTitle: '还没有找到会话文件',
        emptyBody: '在任意会话中让助手写出、修改或呈现文件，然后再回来刷新。',
        noMatchTitle: '没有符合条件的文件',
        noMatchBody: '换一个关键词，或清除筛选条件后再试。',
        clearFilters: '清除筛选',
        retry: '重试',
        errorTitle: '出错了',
        error_forbidden: '请求没有通过来源检查，请从 DSH 页面重试。',
        error_unauthorized: '请求未通过 DSH 连接鉴权。',
        'error_method-not-allowed': '不支持的请求方式。',
        'error_bad-json': '请求内容无效，请重试。',
        'error_not-scanned': '尚未完成扫描，请点击刷新。',
        'error_empty-selection': '请先选择要整理的文件。',
        'error_too-many-files': '一次最多处理 500 个文件，请减少选择后重试。',
        'error_too-large': '所选文件总大小超过 2 GB，请分批整理。',
        'error_bad-destination': '无法使用这个归档位置，请选择一个可写入的文件夹。',
        'error_name-conflict': '目标位置的重名文件太多，请换一个文件夹。',
        'error_copy-failed': '没有文件被复制，请检查文件是否仍然存在且可读。',
        'error_bad-path': '这个路径不在本次会话文件清单或归档目录中。',
        'error_desktop-unavailable': '当前运行环境不支持打开文件。',
        'error_open-failed': '系统没有打开这个位置，请稍后重试。',
        'error_not-found': '找不到对应的操作。',
        'error_internal-error': '插件内部处理失败，请重试。',
        'error_read-failed': '无法读取文件内容，请检查文件权限或是否已被删除。',
        error_network: '无法连接到 DSH 后端，请确认应用仍在运行后重试。',
        copiedPath: '已复制完整路径',
        copyFailed: '复制失败，请手动选择路径',
        selectionCount: '已选 {count} 个文件',
        clearSelection: '清除选择',
        organizeSelected: '整理所选文件',
        statusLabel: '状态',
        statusActive: '活跃（未忽略）',
        statusUnorganized: '未整理',
        statusOrganized: '已整理',
        statusIgnored: '已忽略',
        statusAll: '全部',
        ignoreSelected: '忽略所选',
        unignoreSelected: '取消忽略',
        undoOrganize: '撤销整理',
        undoing: '正在撤销…',
        modeCopy: '复制',
        modeMove: '移动',
        undoLastTitle: '撤销上次整理：{mode} {count} 个文件 → {destination}',
        undoSuccess: '已撤销整理：恢复 {restored} 个文件，移除 {removed} 个副本。',
        undoPartial: '{count} 项未能撤销，请检查文件是否仍可用。',
        nothingToUndo: '没有可撤销的整理操作。',
        organizeMoveLabel: '移动原文件（可撤销）',
        organizeMoveHint: '勾选后会把原文件移到归档位置，并可从“撤销整理”恢复；默认只复制副本。',
        organizeUndoHint: '整理完成后可使用“撤销整理”恢复被移动的文件，或移除这次生成的副本。',
        statePersistFailed: '状态已更新，但无法写入本机状态文件，重启后可能丢失。',
        favoriteAdd: '收藏 {name}',
        favoriteRemove: '取消收藏 {name}',
        favoriteAddSelected: '收藏所选',
        favoriteRemoveSelected: '移出收藏',
        favoriteBusy: '正在更新收藏…',
        favoriteLabel: '收藏',
        favoriteAllFiles: '全部文件',
        favoriteAll: '全部收藏',
        favoriteUnfiled: '未分类',
        favoriteFoldersLabel: '收藏夹',
        favoriteFolderFor: '将 {name} 移至收藏夹',
        newFavoriteFolder: '新建收藏夹',
        renameFavoriteFolder: '重命名',
        deleteFavoriteFolder: '删除',
        favoriteEmptyTitle: '这里还没有收藏文件',
        favoriteEmptyBody: '点击文件行上的星标即可收藏；收藏后可以为它选择收藏夹。',
        viewAllFiles: '查看全部文件',
        folderDialogCreateTitle: '新建收藏夹',
        folderDialogRenameTitle: '重命名收藏夹',
        folderDialogDeleteTitle: '删除收藏夹',
        folderDialogDeleteText: '删除收藏夹「{name}」不会删除任何文件，也不会取消收藏；其中的收藏会移到“未分类”。',
        folderNameLabel: '收藏夹名称',
        folderNamePlaceholder: '输入收藏夹名称',
        folderNameHint: '最多 40 个字符。收藏夹只用于给收藏分组，不会移动或复制原文件。',
        folderNameRequired: '请输入不超过 {max} 个字符的收藏夹名称。',
        folderCreate: '创建',
        folderRename: '保存名称',
        folderDeleteConfirm: '删除收藏夹',
        deletingFolder: '正在删除…',
        folderCreated: '已创建收藏夹「{name}」',
        folderRenamed: '已重命名为「{name}」',
        folderDeleted: '已删除收藏夹，原有收藏已移到“未分类”。',
        favoriteAdded: '已收藏 {count} 个文件',
        favoriteRemoved: '已取消收藏 {count} 个文件',
        favoriteMoved: '已更新 {count} 个文件的收藏夹',
        favoriteUnchanged: '所选文件已经收藏在目标收藏夹中，没有需要更改的收藏。',
        'error_empty-favorite-selection': '请先选择要收藏的文件。',
        'error_bad-favorite-folder-name': '收藏夹名称需为 1–40 个字符。',
        'error_favorite-folder-exists': '已有同名的收藏夹。',
        'error_favorite-folder-not-found': '收藏夹不存在，请刷新后重试。',
        'error_favorite-folder-limit': '最多创建 100 个收藏夹。',
        presentOnly: '仅交付物',
        presentOnlyHint: '只显示通过 present 呈现或交付的文件',
        exportBySession: '按会话导出 ZIP',
        exportTitle: '按会话打包导出',
        exportDescription: '将所选的 {count} 个文件（{size}）按顶层来源对话分组为 ZIP。每个 ZIP 内保留“工作区 / 会话 / 原相对路径”，并附带 export-manifest.json；原文件不会被改变。',
        exportDestinationLabel: '导出位置',
        defaultExportDestination: '~/Documents/DSH 会话导出',
        exportConfirm: '开始导出',
        exporting: '正在打包…',
        exportSuccess: '已导出 {sessions} 个会话包（共 {files} 个文件）到 {destination}',
        exportPartial: '{count} 个文件未能加入 ZIP，详见各包的 export-manifest.json。',
        revealExports: '在访达中显示导出目录',
        'error_export-too-large': '所选文件总大小超过 512 MB，请分批导出。',
        'error_export-failed': '没有文件被导出，请检查文件是否仍可读取。',
        footnote: '只收录 write、edit、apply_patch、present 和文档转换记录中仍存在的文件；纯 shell 命令写出的文件不会被发现。整理默认只复制；只有勾选“移动原文件（可撤销）”时才会移走原文件，并可通过“撤销整理”恢复。',
        missingNote: '另有 {count} 个失效或已删除的文件没有列出。',
        scanErrors: '有 {count} 个会话读取失败，其余结果已正常显示。',
        organizeTitle: '整理所选文件',
        organizeDescription: '把 {count} 个文件（共 {size}）归档到目标文件夹。默认复制并保留原文件；勾选移动时会移走原文件，并可在之后撤销。重名文件会自动加上序号，不会覆盖已有文件。',
        destinationLabel: '归档位置',
        defaultDestination: '~/Documents/DSH 会话文件',
        destinationPlaceholder: '输入文件夹的绝对路径，或点击选择文件夹',
        chooseFolder: '选择文件夹…',
        choosingFolder: '正在选择…',
        pickerUnavailable: '当前环境无法打开文件夹选择器，请直接输入绝对路径。',
        archiveLayout: '归档结构',
        archiveLayoutValue: '归档位置 / 工作区 / 会话 / 原相对路径',
        archiveNoManifestNote: '每次整理还会在归档位置写入一份 JSON 清单，记录来源和副本位置。',
        cancel: '取消',
        confirmOrganize: '开始整理',
        organizing: '正在复制…',
        close: '关闭',
        organizeSuccess: '已复制 {count} 个文件到 {destination}',
        organizePartial: '另有 {count} 个文件未能复制，已保留选择供重试。',
        manifestFailed: '归档清单未能写入：{error}',
        manifestSaved: '清单：{path}',
        allSessionsFailed: '有 {count} 个会话读取失败，暂时没有完整的可显示结果。请重新刷新。',
        selectionHidden: '其中 {count} 个不在当前筛选结果中',
        revealArchive: '在访达中显示归档',
        toastClose: '关闭提示',
        sessionCountExtra: '也被另外 {count} 个会话修改过',
        subagentNote: '子会话 · {title}',
        outsideWorkspace: '工作区外',
      },
      en: {
        navLabel: 'Session files',
        title: 'Session files',
        subtitle: 'Gather files written by all DSH sessions, find them by workspace, click a file name to preview it in this page’s side panel, use the conversation button to jump to its source session, and archive a copy of the ones you select.',
        refresh: 'Refresh',
        refreshHint: 'Read the latest records from every session again',
        refreshing: 'Scanning…',
        scanList: 'Collecting the session list…',
        scanProgress: 'Reading sessions {done} / {total}…',
        scanningLabel: 'Scanning session files',
        staleScanning: 'Refreshing. The previous scan stays visible below.',
        scanFailed: 'The scan did not finish',
        statsFiles: 'Files',
        statsSessions: 'Sessions with files',
        statsWorkspaces: 'Workspaces',
        statsSize: 'Total size',
        workspaceAll: 'All workspaces',
        workspaceLabel: 'Workspace',
        workspaceUnknown: 'No workspace',
        untitledSession: 'Untitled session {id}',
        typeAll: 'All',
        typeDoc: 'Documents',
        typeSheet: 'Spreadsheets',
        typeImage: 'Images',
        typeCode: 'Code',
        typeOther: 'Other',
        typeLabel: 'Type',
        searchPlaceholder: 'Search file name, path, or session…',
        searchLabel: 'Search session files',
        clearSearch: 'Clear search',
        sortLabel: 'Sort',
        sortRecent: 'Recently modified',
        sortName: 'File name',
        sortSize: 'File size',
        sortAscending: 'Currently ascending; activate to switch to descending',
        sortDescending: 'Currently descending; activate to switch to ascending',
        extensionLabel: 'File extension',
        allExtensions: 'All extensions',
        noExtension: 'No extension',
        hiddenRules: 'Hidden rules',
        hiddenRulesTitle: 'Hidden file rules',
        hiddenRulesDescription: 'One glob pattern per line hides matching files. The syntax follows VS Code files.exclude; patterns are matched against both the workspace-relative path and the full path, and take effect when saved.',
        hiddenRulesPlaceholder: '**/*.tmp\n**/node_modules/**\n**/.DS_Store',
        hiddenRulesExamples: 'Examples: **/*.tmp hides temporary files; **/node_modules/** hides folder contents; dist/** hides the workspace-root dist folder; **/.DS_Store hides system files.',
        hiddenRulesTooMany: 'At most 100 hidden rules are supported. Shorten the list and save again.',
        hiddenRulesClear: 'Clear rules',
        hiddenRulesSave: 'Save rules',
        editHiddenRules: 'Edit hidden rules',
        hiddenRulesStorageFailed: 'The rules were applied to this page but could not be saved to local browser storage; they may be lost after reopening. Check browser storage permissions or space.',
        allHiddenTitle: 'All files are hidden by your rules',
        allHiddenBody: '{count} files are hidden by {rules} rules. Edit or clear the rules to show them again.',
        hiddenNote: '{count} files are hidden by {rules} rules.',
        settingsButton: 'Settings',
        settingsTitle: 'Settings',
        settingsRefreshLabel: 'Automatic refresh interval',
        settingsRefreshUnitLabel: 'Time unit',
        settingsRefreshHint: 'While this page is open, it checks for new files at this interval. Default 30 minutes; units: minutes (1–1440), hours (1–168), or days (1–30).',
        settingsRefreshInvalid: 'With this unit, the refresh interval must be a whole number between {min} and {max}.',
        unitMinutes: 'Minutes',
        unitHours: 'Hours',
        unitDays: 'Days',
        settingsStorageFailed: 'The settings were applied but could not be saved to local browser storage; they may be lost after reloading or restarting DSH. Check browser storage permissions or space.',
        saveSettings: 'Save settings',
        autoArchiveSection: 'Auto-archive rule',
        autoArchiveEnabled: 'Enable auto-archive',
        autoArchivePatterns: 'Match patterns (one glob per line)',
        autoArchivePatternsPlaceholder: '**/*.tmp\n**/dist/**',
        autoArchiveDestination: 'Auto-archive destination',
        autoArchiveMove: 'Move source files when auto-archiving (undoable)',
        autoArchiveHint: 'When this page is open and the file list refreshes, matching files that are unorganized and neither ignored nor hidden are archived automatically. Each run can still be undone from the toast or the Undo organize button.',
        autoArchivePreview: 'Preview matches',
        autoArchivePreviewLoading: 'Previewing…',
        autoArchivePreviewResult: 'Would archive {count} unorganized files: {names}',
        autoArchiveNoMatches: 'There are no matching unorganized files right now.',
        autoArchiveNeedsPattern: 'Enabling auto-archive requires at least one match pattern.',
        autoArchiveNeedsDestination: 'Enabling auto-archive requires a destination.',
        autoArchiveBadDestination: 'The auto-archive destination must be an absolute path.',
        autoArchiveSuccess: 'Auto-archived {count} files to {destination}',
        autoArchiveFailed: 'Auto-archive failed: {error}',
        autoArchiveDisabledAfterUndo: 'Auto-archive was turned off so the undone files are not archived again; re-enable it in Settings if you want to continue.',
        colFile: 'File',
        colSession: 'Source session',
        colType: 'Type',
        colModified: 'Modified',
        colSize: 'Size',
        colActions: 'Actions',
        tableCaption: 'Files generated by DSH sessions',
        selectAll: 'Select all files in the current list',
        selectFile: 'Select file {name}',
        openFile: 'Open {name}',
        previewFile: 'Preview {name} in the side panel',
        openExternal: 'Open {name} in the default app',
        openDefaultApp: 'Open in default app',
        revealInFinder: 'Reveal in file manager',
        jumpToConversation: 'Go to the source conversation for {name}',
        previewPaneTitle: 'File preview',
        previewClose: 'Close preview',
        previewLoading: 'Reading file…',
        previewUnsupported: 'This file type cannot be previewed here. Open it in the default app instead.',
        previewTooLarge: 'This file is too large to preview here ({size}).',
        previewMissing: 'The file no longer exists; it may have been moved or deleted.',
        previewTruncated: 'This file is large; only the first 512 KB is shown.',
        copyCode: 'Copy code',
        copiedCode: 'Copied',
        markdownFootnotes: 'Footnotes',
        previewImageFailed: 'This image could not be displayed; the file may be corrupt or unsupported.',
        pdfSummaryTitle: 'PDF summary',
        pdfPages: '{count} pages',
        pdfPagesEstimated: 'About {count} pages',
        pdfPagesUnknown: 'Page count unavailable',
        pdfSummaryNote: 'This shows file details and a first-page thumbnail only; PDF text is not extracted.',
        pdfThumbnailUnavailable: 'The first-page thumbnail could not be generated. Open the file in the default app to view it.',
        pdfFirstPageAlt: 'First page of {name}',
        sourceSessionLabel: 'Source session',
        jumpFailed: 'Could not jump to the source conversation; it may have been deleted or is unavailable.',
        revealFile: 'Reveal {name} in the file manager',
        copyPath: 'Copy full path: {name}',
        noDescription: 'No description recorded',
        showingCount: 'Showing {shown} of {total} files',
        emptyTitle: 'No session files yet',
        emptyBody: 'Ask an assistant to write, edit, or present a file in any session, then come back and refresh.',
        noMatchTitle: 'No files match',
        noMatchBody: 'Try a different keyword, or clear the filters and look again.',
        clearFilters: 'Clear filters',
        retry: 'Retry',
        errorTitle: 'Something went wrong',
        error_forbidden: 'The request did not pass the origin check. Retry from the DSH page.',
        error_unauthorized: 'The request did not pass DSH connection admission.',
        'error_method-not-allowed': 'That request method is not supported.',
        'error_bad-json': 'The request body was invalid. Please try again.',
        'error_not-scanned': 'The scan has not finished yet. Click Refresh.',
        'error_empty-selection': 'Select the files you want to organize first.',
        'error_too-many-files': 'At most 500 files can be processed at once. Select fewer and try again.',
        'error_too-large': 'The selected files total more than 2 GB. Organize them in smaller batches.',
        'error_bad-destination': 'That archive destination cannot be used. Choose a writable folder.',
        'error_name-conflict': 'There are too many name conflicts in the destination. Choose another folder.',
        'error_copy-failed': 'No files were copied. Check that the files still exist and are readable.',
        'error_bad-path': 'That path is not part of the current session-file list or an archive folder.',
        'error_desktop-unavailable': 'This environment cannot open files.',
        'error_open-failed': 'The system could not open that location. Please try again.',
        'error_not-found': 'That operation does not exist.',
        'error_internal-error': 'The plugin failed internally. Please try again.',
        'error_read-failed': 'Could not read the file. Check its permissions or whether it was removed.',
        error_network: 'Could not reach the DSH host. Check that the app is still running and try again.',
        copiedPath: 'Full path copied',
        copyFailed: 'Could not copy the path. Select it manually instead.',
        selectionCount: '{count} selected',
        clearSelection: 'Clear selection',
        organizeSelected: 'Organize selected',
        statusLabel: 'Status',
        statusActive: 'Active (not ignored)',
        statusUnorganized: 'Unorganized',
        statusOrganized: 'Organized',
        statusIgnored: 'Ignored',
        statusAll: 'All',
        ignoreSelected: 'Ignore selected',
        unignoreSelected: 'Unignore selected',
        undoOrganize: 'Undo organize',
        undoing: 'Undoing…',
        modeCopy: 'Copy',
        modeMove: 'Move',
        undoLastTitle: 'Undo last organize: {mode} {count} files → {destination}',
        undoSuccess: 'Organize undone: restored {restored} files and removed {removed} copies.',
        undoPartial: '{count} items could not be undone; check that the files are still available.',
        nothingToUndo: 'There is no organize action to undo.',
        organizeMoveLabel: 'Move source files (undoable)',
        organizeMoveHint: 'When checked, source files are moved into the archive and can be restored with Undo organize. By default only copies are made.',
        organizeUndoHint: 'After organizing, use Undo organize to restore moved files or remove the copies from this run.',
        statePersistFailed: 'The status was updated but could not be saved to local state; it may be lost after restart.',
        favoriteAdd: 'Favorite {name}',
        favoriteRemove: 'Remove {name} from favorites',
        favoriteAddSelected: 'Favorite selected',
        favoriteRemoveSelected: 'Remove from favorites',
        favoriteBusy: 'Updating favorites…',
        favoriteLabel: 'Favorites',
        favoriteAllFiles: 'All files',
        favoriteAll: 'All favorites',
        favoriteUnfiled: 'Unfiled',
        favoriteFoldersLabel: 'Favorite folders',
        favoriteFolderFor: 'Move {name} to a favorite folder',
        newFavoriteFolder: 'New folder',
        renameFavoriteFolder: 'Rename',
        deleteFavoriteFolder: 'Delete',
        favoriteEmptyTitle: 'No favorite files here yet',
        favoriteEmptyBody: 'Use the star on a file row to favorite it; then choose a favorite folder for it.',
        viewAllFiles: 'View all files',
        folderDialogCreateTitle: 'New favorite folder',
        folderDialogRenameTitle: 'Rename favorite folder',
        folderDialogDeleteTitle: 'Delete favorite folder',
        folderDialogDeleteText: 'Deleting “{name}” does not delete any file or remove any favorite. Its favorites move to Unfiled.',
        folderNameLabel: 'Folder name',
        folderNamePlaceholder: 'Enter a folder name',
        folderNameHint: 'Up to 40 characters. A favorite folder only groups favorites; it does not move or copy the original file.',
        folderNameRequired: 'Enter a folder name of no more than {max} characters.',
        folderCreate: 'Create',
        folderRename: 'Save name',
        folderDeleteConfirm: 'Delete folder',
        deletingFolder: 'Deleting…',
        folderCreated: 'Created favorite folder “{name}”',
        folderRenamed: 'Renamed to “{name}”',
        folderDeleted: 'Favorite folder deleted. Its favorites moved to Unfiled.',
        favoriteAdded: 'Favorited {count} files',
        favoriteRemoved: 'Removed {count} files from favorites',
        favoriteMoved: 'Updated the favorite folder for {count} files',
        favoriteUnchanged: 'The selected files are already favorited in the target folder; nothing changed.',
        'error_empty-favorite-selection': 'Select the files you want to favorite first.',
        'error_bad-favorite-folder-name': 'A favorite folder name must be 1–40 characters.',
        'error_favorite-folder-exists': 'A favorite folder with that name already exists.',
        'error_favorite-folder-not-found': 'That favorite folder does not exist. Refresh and try again.',
        'error_favorite-folder-limit': 'At most 100 favorite folders can be created.',
        presentOnly: 'Deliverables only',
        presentOnlyHint: 'Show only files presented or delivered with present',
        exportBySession: 'Export ZIPs by session',
        exportTitle: 'Export by session',
        exportDescription: 'Group the selected {count} files ({size}) into ZIPs by top-level source conversation. Each ZIP keeps workspace / session / original relative path and includes export-manifest.json; source files are unchanged.',
        exportDestinationLabel: 'Export destination',
        defaultExportDestination: '~/Documents/DSH Session Exports',
        exportConfirm: 'Export ZIPs',
        exporting: 'Packaging…',
        exportSuccess: 'Exported {sessions} session packages ({files} files) to {destination}',
        exportPartial: '{count} files could not be added to a ZIP; see export-manifest.json in each package.',
        revealExports: 'Reveal export folder',
        'error_export-too-large': 'The selected files total more than 512 MB. Export them in smaller batches.',
        'error_export-failed': 'No files were exported. Check that the selected files are still readable.',
        footnote: 'Includes only existing files recorded by write, edit, apply_patch, present, and document conversion. Files created by shell commands alone are not discovered. Organizing copies by default; files are moved only when “Move source files (undoable)” is checked, and can be restored with Undo organize.',
        missingNote: '{count} missing or deleted files are not listed.',
        scanErrors: '{count} sessions could not be read; the remaining results are shown.',
        organizeTitle: 'Organize selected files',
        organizeDescription: 'Archive {count} files ({size}) into a target folder. Copies keep originals by default; moving removes originals and can be undone afterward. Name conflicts get a numeric suffix without overwriting anything.',
        destinationLabel: 'Archive destination',
        defaultDestination: '~/Documents/DSH Session Files',
        destinationPlaceholder: 'Enter an absolute folder path, or choose a folder',
        chooseFolder: 'Choose folder…',
        choosingFolder: 'Choosing…',
        pickerUnavailable: 'The folder picker is unavailable here. Enter an absolute path instead.',
        archiveLayout: 'Archive layout',
        archiveLayoutValue: 'Destination / Workspace / Session / original relative path',
        archiveNoManifestNote: 'Each run also writes a JSON manifest in the destination, recording sources and copies.',
        cancel: 'Cancel',
        confirmOrganize: 'Start copying',
        organizing: 'Copying…',
        close: 'Close',
        organizeSuccess: 'Copied {count} files to {destination}',
        organizePartial: '{count} files could not be copied and stay selected for a retry.',
        manifestFailed: 'The archive manifest could not be written: {error}',
        manifestSaved: 'Manifest: {path}',
        allSessionsFailed: '{count} sessions could not be read, so there is no complete result to show. Refresh to try again.',
        selectionHidden: '{count} selected files are outside the current filters',
        revealArchive: 'Reveal archive',
        toastClose: 'Dismiss notice',
        sessionCountExtra: 'Also changed in {count} other sessions',
        subagentNote: 'Subagent · {title}',
        outsideWorkspace: 'Outside workspace',
      },
    };

    const CSS = [
      '.dsf-page{box-sizing:border-box;width:100%;height:100%;overflow:auto;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:inherit;font-size:14px;line-height:1.5}',
      '.dsf-page *{box-sizing:border-box}',
      '.dsf-inner{width:100%;max-width:1160px;margin:0 auto;padding:calc(28px + var(--dsh-frame-top-clearance,0px)) 28px 42px}',
      '.dsf-inner.has-preview{max-width:1540px}',
      '.dsf-inner.has-preview.is-overlay{max-width:1160px}',
      '.dsf-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:20px}',
      '.dsf-headMain{display:flex;align-items:flex-start;gap:14px;min-width:0}',
      '.dsf-titleIcon{width:44px;height:44px;border-radius:13px;border:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%,var(--dsw-alias-bg-layer-1));display:flex;align-items:center;justify-content:center;color:var(--dsw-alias-brand-primary);flex:none}',
      '.dsf-title{margin:0;font-size:24px;line-height:1.25;font-weight:650;letter-spacing:-.01em}',
      '.dsf-sub{margin:5px 0 0;color:var(--dsw-alias-label-secondary);font-size:13px;max-width:720px;line-height:1.55}',
      '.dsf-headActions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.dsf-workspace{min-width:0}',
      '.dsf-workspace.has-preview{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,360px);gap:18px;align-items:start}',
      '.dsf-workspace.has-preview.is-overlay{display:block}',
      '.dsf-previewScrim{position:fixed;inset:0;z-index:65;background:color-mix(in srgb,var(--dsw-alias-label-primary) 32%,transparent)}',
      '.dsf-main{min-width:0}',
      '.dsf-previewPane{position:sticky;top:calc(var(--dsh-frame-top-clearance,0px) + 20px);display:flex;flex-direction:column;gap:9px;min-width:0;max-height:calc(100vh - var(--dsh-frame-top-clearance,0px) - 44px);padding:14px;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}',
      '.dsf-workspace.has-preview.is-overlay .dsf-previewPane{position:fixed;top:calc(var(--dsh-frame-top-clearance,0px) + 12px);right:12px;bottom:12px;width:min(430px,calc(100vw - 24px));max-height:none;z-index:70;box-shadow:0 12px 36px color-mix(in srgb,var(--dsw-alias-label-primary) 20%,transparent)}',
      '.dsf-previewHead{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}',
      '.dsf-previewTitleWrap{min-width:0}',
      '.dsf-previewEyebrow{display:block;margin-bottom:2px;font-size:11px;line-height:1.4;letter-spacing:.04em;color:var(--dsw-alias-label-secondary)}',
      '.dsf-previewTitle{margin:0;font-size:15px;line-height:1.4;font-weight:650;overflow-wrap:anywhere}',
      '.dsf-previewHeadActions{display:flex;align-items:center;gap:2px;flex:none}',
      '.dsf-previewMeta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11.5px;line-height:1.4;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}',
      '.dsf-previewPath,.dsf-previewSession{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}',
      '.dsf-previewContent{flex:1;min-height:140px;overflow:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base)}',
      '.dsf-previewContent>.dsf-banner{margin:10px}',
      '.dsf-previewText{margin:0;padding:12px 14px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;line-height:1.6;color:var(--dsw-alias-label-primary);white-space:pre;tab-size:2}',
      '.dsf-markdown{min-width:0;padding:12px 14px}',
      '.dsf-previewImage{display:block;max-width:100%;height:auto;margin:0 auto;background:var(--dsw-alias-bg-layer-2)}',
      '.dsf-pdfSummary{display:flex;flex-direction:column;gap:10px;padding:12px}',
      '.dsf-pdfCover{display:block;width:100%;max-height:320px;object-fit:contain;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsf-pdfCoverPlaceholder{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:170px;border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.5}',
      '.dsf-pdfInfo{display:flex;flex-direction:column;gap:6px;min-width:0}',
      '.dsf-pdfInfoHead{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
      '.dsf-pdfInfoTitle{font-size:13.5px;font-weight:600;line-height:1.4}',
      '.dsf-pdfNote{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;overflow-wrap:anywhere}',
      '.dsf-previewNotice{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:160px;padding:22px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.6}',
      '.dsf-previewNoticeIcon{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:10px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-brand-primary)}',
      '.dsf-previewTruncated{display:block;padding:7px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.5}',
      '.dsf-previewFoot{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
      '.dsf-btn{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-radius:9px;height:34px;padding:0 12px;font:inherit;font-size:13px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;white-space:nowrap}',
      '.dsf-btn:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,var(--dsw-alias-bg-layer-1))}',
      '.dsf-btn:disabled{opacity:.55;cursor:default}',
      '.dsf-btnPrimary{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);font-weight:600}',
      '.dsf-btnPrimary:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-brand-primary) 88%,var(--dsw-alias-label-primary))}',
      '.dsf-btnDanger{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 38%,var(--dsw-alias-border-l1))}',
      '.dsf-page button:focus-visible,.dsf-page input:focus-visible,.dsf-page select:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.dsf-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:16px}',
      '.dsf-stat{min-width:0;padding:12px 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsf-statLabel{display:block;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsf-statValue{display:block;margin-top:3px;font-size:22px;line-height:1.25;font-weight:650;letter-spacing:-.01em;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsf-banner{display:flex;flex-direction:column;gap:4px;padding:11px 14px;margin-bottom:14px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsf-scanHead{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--dsw-alias-label-secondary);min-width:0}',
      '.dsf-scanHead span{overflow-wrap:anywhere}',
      '.dsf-progress{height:3px;border-radius:2px;overflow:hidden;background:color-mix(in srgb,var(--dsw-alias-label-primary) 11%,transparent)}',
      '.dsf-progress>span{display:block;height:100%;border-radius:inherit;background:var(--dsw-alias-brand-primary);transition:width .2s ease}',
      '.dsf-error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 38%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,var(--dsw-alias-bg-layer-1))}',
      '.dsf-errorRow{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap}',
      '.dsf-errorText{display:flex;align-items:flex-start;gap:8px;min-width:0;font-size:13px;line-height:1.5}',
      '.dsf-errorText svg{flex:none;margin-top:2px;color:var(--dsw-alias-state-error-primary)}',
      '.dsf-errorText span{overflow-wrap:anywhere}',
      '.dsf-controls{display:flex;flex-direction:column;gap:11px;margin-bottom:14px}',
      '.dsf-chipRow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}',
      '.dsf-rowLabel{font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap}',
      '.dsf-chip{appearance:none;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);border-radius:999px;min-height:29px;padding:0 11px;font:inherit;font-size:12.5px;display:inline-flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap;max-width:100%}',
      '.dsf-chip:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent);color:var(--dsw-alias-label-primary)}',
      '.dsf-chip.is-active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,var(--dsw-alias-bg-layer-1));border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,var(--dsw-alias-border-l1));color:var(--dsw-alias-label-primary);font-weight:550}',
      '.dsf-chipLabel{overflow:hidden;text-overflow:ellipsis}',
      '.dsf-chipCount{font-size:11px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}',
      '.dsf-favoriteBar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 5%,var(--dsw-alias-bg-layer-1))}',
      '.dsf-favoriteBar .dsf-btn{height:30px;padding:0 10px;font-size:12.5px}',
      '.dsf-favoriteBarActions{display:flex;align-items:center;gap:4px;flex-wrap:wrap}',
      '.dsf-searchRow{display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
      '.dsf-search{position:relative;flex:1;min-width:220px;display:flex;align-items:center}',
      '.dsf-searchIcon{position:absolute;left:11px;display:flex;color:var(--dsw-alias-label-secondary);pointer-events:none}',
      '.dsf-input{width:100%;height:36px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.4}',
      '.dsf-input::placeholder{color:var(--dsw-alias-label-secondary);opacity:.85}',
      '.dsf-input:focus{outline:none;border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-brand-primary) 20%,transparent)}',
      '.dsf-search .dsf-input{padding-left:34px;padding-right:34px}',
      '.dsf-search .dsf-input::-webkit-search-cancel-button,.dsf-search .dsf-input::-webkit-search-decoration,.dsf-search .dsf-input::-webkit-search-results-button,.dsf-search .dsf-input::-webkit-search-results-decoration{display:none;-webkit-appearance:none;appearance:none}',
      '.dsf-search .dsf-input::-ms-clear{display:none;width:0;height:0}',
      '.dsf-clearSearch{position:absolute;right:5px;width:27px;height:27px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0}',
      '.dsf-clearSearch:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);color:var(--dsw-alias-label-primary)}',
      '.dsf-sort{height:36px;max-width:180px;padding:0 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;color-scheme:inherit;cursor:pointer}',
      '.dsf-extSelect{max-width:190px}',
      '.dsf-statusSelect{max-width:176px}',
      '.dsf-count{margin-left:auto;font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.dsf-tableWrap{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);overflow-x:auto}',
      '.dsf-table{width:100%;min-width:760px;border-collapse:collapse;table-layout:fixed}',
      '.dsf-table th{text-align:left;vertical-align:middle;padding:10px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);font-size:11.5px;font-weight:550;line-height:1.35;letter-spacing:.02em;color:var(--dsw-alias-label-secondary);background:color-mix(in srgb,var(--dsw-alias-label-primary) 3%,var(--dsw-alias-bg-layer-1));white-space:nowrap}',
      '.dsf-table th.dsf-thSort{padding:0}',
      '.dsf-sortHeader{appearance:none;display:flex;align-items:center;gap:4px;width:100%;min-height:34px;padding:10px;margin:0;border:0;background:transparent;color:inherit;font:inherit;font-weight:inherit;letter-spacing:inherit;line-height:inherit;text-align:left;white-space:nowrap;cursor:pointer}',
      '.dsf-sortHeader:hover,.dsf-sortHeader.is-active{color:var(--dsw-alias-label-primary)}',
      '.dsf-sortArrow{font-size:11px;line-height:1;opacity:.75}',
      '.dsf-table td{padding:10px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);vertical-align:middle;overflow:hidden}',
      '.dsf-table tbody tr:last-child td{border-bottom:0}',
      '.dsf-table tbody tr:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 4%,transparent)}',
      '.dsf-table tbody tr.is-selected{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1))}',
      '.dsf-colCheck{width:38px}',
      '.dsf-colSession{width:23%}',
      '.dsf-colType{width:68px}',
      '.dsf-colModified{width:112px}',
      '.dsf-colSize{width:74px}',
      '.dsf-colActions{width:140px}',
      '.dsf-check{width:15px;height:15px;margin:0;padding:0;accent-color:var(--dsw-alias-brand-primary);cursor:pointer;vertical-align:middle}',
      '.dsf-fileMain{display:flex;align-items:center;gap:9px;min-width:0}',
      '.dsf-fileText{min-width:0;flex:1}',
      '.dsf-fileNameBtn{appearance:none;display:block;max-width:100%;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-weight:560;line-height:1.4;text-align:left;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsf-fileNameRow{display:flex;align-items:center;gap:6px;min-width:0}',
      '.dsf-fileNameRow .dsf-fileNameBtn{flex:0 1 auto;min-width:0}',
      '.dsf-statusTag{flex:none;display:inline-flex;align-items:center;padding:1px 6px;border-radius:999px;border:1px solid transparent;font-size:10.5px;line-height:1.5;white-space:nowrap;font-weight:500}',
      '.dsf-statusTag.is-organized{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 10%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,transparent)}',
      '.dsf-statusTag.is-ignored{color:var(--dsw-alias-label-secondary);background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent);border-color:var(--dsw-alias-border-l1)}',
      '.dsf-fileNameBtn:hover{color:var(--dsw-alias-brand-primary);text-decoration:underline}',
      '.dsf-fileNameBtn:disabled{opacity:.55;cursor:default}',
      '.dsf-filePath{margin-top:2px;font-size:11.5px;line-height:1.4;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;direction:ltr;text-align:left}',
      '.dsf-fileIcon{flex:none;width:29px;height:29px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary)}',
      '.dsf-fileIcon.is-doc{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-brand-primary)}',
      '.dsf-fileIcon.is-sheet{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 13%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-success-primary)}',
      '.dsf-fileIcon.is-image{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 15%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-warn-primary)}',
      '.dsf-fileIcon.is-code{background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-label-primary)}',
      '.dsf-sessionTitle{display:block;font-size:12.5px;line-height:1.45;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsf-sessionExtra{display:block;margin-top:2px;font-size:11.5px;line-height:1.4;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsf-badge{display:inline-flex;align-items:center;max-width:100%;padding:2px 7px;border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.5;white-space:nowrap}',
      '.dsf-meta{font-size:12.5px;line-height:1.4;color:var(--dsw-alias-label-secondary);white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.dsf-rowActions{display:flex;align-items:center;justify-content:flex-end;gap:2px}',
      '.dsf-iconBtn{appearance:none;width:28px;height:28px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer}',
      '.dsf-iconBtn:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 9%,transparent);color:var(--dsw-alias-label-primary)}',
      '.dsf-iconBtn:disabled{opacity:.45;cursor:default}',
      '.dsf-favoriteStar.is-active{color:var(--dsw-alias-state-warn-primary)}',
      '.dsf-favoriteFolderSelect{flex:none;height:23px;max-width:116px;padding:0 4px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:10.5px;line-height:1.2;color-scheme:inherit;cursor:pointer}',
      '.dsf-empty{padding:46px 22px;text-align:center;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}',
      '.dsf-emptyIcon{width:44px;height:44px;margin:0 auto 12px;border-radius:13px;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-brand-primary)}',
      '.dsf-emptyTitle{margin:0 0 5px;font-size:15px;line-height:1.4;font-weight:600}',
      '.dsf-emptyText{max-width:460px;margin:0 auto;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.6}',
      '.dsf-emptyActions{margin-top:14px;display:flex;justify-content:center;gap:8px;flex-wrap:wrap}',
      '.dsf-footnote{display:flex;gap:8px;align-items:flex-start;margin-top:14px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6}',
      '.dsf-footnote svg{flex:none;margin-top:2px}',
      '.dsf-footnoteText{min-width:0;overflow-wrap:anywhere}',
      '.dsf-footnoteText span{display:block}',
      '.dsf-selectionBar{position:sticky;bottom:14px;z-index:10;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:16px;padding:10px 10px 10px 16px;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);font-size:13px}',
      '.dsf-selectionCount{font-weight:600;font-variant-numeric:tabular-nums;margin-right:4px}',
      '.dsf-selectionExtra{font-size:12px;color:var(--dsw-alias-label-secondary)}',
      '.dsf-selectionSpacer{flex:1 1 20px}',
      '.dsf-linkBtn{appearance:none;border:0;background:transparent;padding:4px 5px;border-radius:6px;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;cursor:pointer;text-decoration:underline;text-underline-offset:2px}',
      '.dsf-linkBtn:hover{color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent)}',
      '.dsf-linkBtn:disabled{opacity:.5;cursor:default}',
      '.dsf-backdrop{position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;padding:20px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 32%,transparent)}',
      '.dsf-dialog{width:min(560px,100%);max-height:calc(100vh - 40px);overflow:auto;padding:22px;border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary)}',
      '.dsf-dialogWide{width:min(620px,100%)}',
      '.dsf-dialogTitle{margin:0 0 6px;font-size:18px;line-height:1.35;font-weight:650}',
      '.dsf-dialogText{margin:0 0 16px;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.6;overflow-wrap:anywhere}',
      '.dsf-fieldLabel{display:block;margin:0 0 6px;font-size:12px;line-height:1.4;font-weight:550}',
      '.dsf-checkRow{display:flex;align-items:flex-start;gap:8px;margin:14px 0 0;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-primary);cursor:pointer}',
      '.dsf-checkRow input{flex:none;width:15px;height:15px;margin:2px 0 0;accent-color:var(--dsw-alias-brand-primary);cursor:pointer}',
      '.dsf-fieldGap{margin-top:16px}',
      '.dsf-destRow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.dsf-destRow .dsf-input{flex:1;min-width:200px}',
      '.dsf-refreshInput{width:140px;max-width:100%}',
      '.dsf-refreshRow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.dsf-refreshUnit{width:128px;max-width:150px}',
      '.dsf-preview{margin-top:14px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-2)}',
      '.dsf-previewLabel{display:block;margin-bottom:4px;font-size:11.5px;color:var(--dsw-alias-label-secondary)}',
      '.dsf-previewValue{font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}',
      '.dsf-dialogNote{margin:10px 0 0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.55}',
      '.dsf-textarea{display:block;width:100%;min-height:150px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;line-height:1.6;resize:vertical;tab-size:2}',
      '.dsf-textarea::placeholder{color:var(--dsw-alias-label-secondary);opacity:.75}',
      '.dsf-textarea:focus{outline:none;border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-brand-primary) 20%,transparent)}',
      '.dsf-dialogError{margin-top:12px}',
      '.dsf-dialogActions{display:flex;justify-content:flex-end;align-items:center;gap:8px;flex-wrap:wrap;margin-top:18px}',
      '.dsf-toast{position:fixed;right:24px;bottom:84px;z-index:110;pointer-events:auto;display:flex;align-items:flex-start;gap:9px;width:max-content;max-width:min(440px,calc(100vw - 32px));padding:11px 10px 11px 13px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5}',
      '.dsf-toast.is-error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 50%,var(--dsw-alias-border-l2))}',
      '.dsf-toastIcon{flex:none;display:flex;margin-top:2px;color:var(--dsw-alias-state-success-primary)}',
      '.dsf-toast.is-error .dsf-toastIcon{color:var(--dsw-alias-state-error-primary)}',
      '.dsf-toastText{min-width:0;overflow-wrap:anywhere}',
      '.dsf-toastActions{display:flex;align-items:center;gap:5px;flex:none;margin-left:2px}',
      '.dsf-sr{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}',
      '.dsf-spin{display:inline-flex;animation:dsf-spin .9s linear infinite}',
      '.dsf-loadingCard{display:flex;align-items:center;justify-content:center;gap:10px;min-height:220px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:13px}',
      '@keyframes dsf-spin{to{transform:rotate(360deg)}}',
      '@keyframes dsf-pulse{0%,100%{opacity:.35}50%{opacity:1}}',
      '@media (max-width:720px){.dsf-inner{padding:calc(18px + var(--dsh-frame-top-clearance,0px)) 16px 34px}.dsf-title{font-size:21px}.dsf-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.dsf-table{min-width:700px}.dsf-colType{display:none}.dsf-colSession{width:22%}.dsf-colActions{width:132px}.dsf-toast{right:16px;bottom:76px}}',
      '@media (prefers-reduced-motion:reduce){.dsf-spin{animation:none}.dsf-progress>span{transition:none}}',
    ].join('\n');

    const ICON_NODES = {
      refresh: [['path', { d: 'M20.5 11a8.5 8.5 0 1 0 .2 4.3' }], ['path', { d: 'M20.5 4.5v6.5h-6.5' }]],
      search: [['circle', { cx: 11, cy: 11, r: 7 }], ['path', { d: 'm20 20-4.2-4.2' }]],
      x: [['path', { d: 'M6 6l12 12M18 6 6 18' }]],
      copy: [['rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }], ['path', { d: 'M5 15V5a2 2 0 0 1 2-2h10' }]],
      folder: [['path', { d: 'M3.5 7.5A2.5 2.5 0 0 1 6 5h4l2 2.5h6A2.5 2.5 0 0 1 20.5 10v7A2.5 2.5 0 0 1 18 19.5H6A2.5 2.5 0 0 1 3.5 17z' }]],
      external: [['path', { d: 'M14 4h6v6' }], ['path', { d: 'M20 4 10.5 13.5' }], ['path', { d: 'M18 13.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4.5' }]],
      chat: [['path', { d: 'M20 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-3.9-.9L3 21l1.6-4.1A8.5 8.5 0 1 1 20 11.5z' }], ['path', { d: 'M8 10.5h8M8 14h5' }]],
      eyeOff: [['path', { d: 'M3 3l18 18' }], ['path', { d: 'M10.6 10.7a2 2 0 0 0 2.7 2.7' }], ['path', { d: 'M9.9 5.2A10.6 10.6 0 0 1 12 5c5.2 0 8.6 4.3 9.7 7a11.8 11.8 0 0 1-2.2 3.4' }], ['path', { d: 'M6.3 6.7A12.1 12.1 0 0 0 2.3 12c1.1 2.7 4.5 7 9.7 7 1.5 0 2.9-.4 4.2-1' }]],
      settings: [['circle', { cx: 12, cy: 12, r: 3 }], ['path', { d: 'M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.3a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.53 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.7 8.9a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.53a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.1 4.7a1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.47 9c.07.63.6 1.1 1.24 1.1H21a2 2 0 1 1 0 4h-.09c-.64 0-1.17.47-1.24 1.1z' }]],
      undo: [['path', { d: 'M9 14 4 9l5-5' }], ['path', { d: 'M4 9h10a6 6 0 0 1 0 12h-3' }]],
      check: [['path', { d: 'm5 12.5 4.5 4.5L19 6.5' }]],
      info: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 11v5.5' }], ['path', { d: 'M12 7.5h.01', strokeWidth: 2.4 }]],
      alert: [['path', { d: 'M12 3.8 21 19H3z' }], ['path', { d: 'M12 9v4.5' }], ['path', { d: 'M12 16.7h.01', strokeWidth: 2.4 }]],
      star: [['path', { d: 'm12 3.5 2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9z' }]],
      starFilled: [['path', { d: 'm12 3.5 2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9z' }]],
      archive: [['path', { d: 'M7 7.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 20V9a1.5 1.5 0 0 1 1.5-1.5z' }], ['path', { d: 'M14 7.5v4h4' }], ['path', { d: 'M7.5 21.5h-3A1.5 1.5 0 0 1 3 20V9.5' }]],
    };

    function Icon({ name, size = 16, strokeWidth = 1.7, className }) {
      const nodes = ICON_NODES[name] ?? [];
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: name === 'starFilled' ? 'currentColor' : 'none',
        stroke: 'currentColor',
        strokeWidth,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
        className,
      }, nodes.map((node, index) => h(node[0], { key: index, ...node[1] })));
    }

    function TypeGlyph({ type, size = 16 }) {
      const common = {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      };
      const children = [
        h('path', { key: 'file', d: 'M6.5 3.5h7l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5.5 20V5A1.5 1.5 0 0 1 7 3.5z' }),
        h('path', { key: 'fold', d: 'M13.5 3.5v5h5' }),
      ];
      if (type === 'sheet') {
        children.push(h('path', { key: 'grid1', d: 'M8.5 13h7M8.5 16.5h7' }), h('path', { key: 'grid2', d: 'M12 11.5v7' }));
      } else if (type === 'image') {
        children.push(h('circle', { key: 'sun', cx: 10, cy: 12.5, r: 1.2 }), h('path', { key: 'hill', d: 'm8 19 3-3 2 1.7 2.5-2.7 2 2' }));
      } else if (type === 'code') {
        children.push(h('path', { key: 'left', d: 'm10.5 12.5-2.2 2.2 2.2 2.2' }), h('path', { key: 'right', d: 'm14 12.5 2.2 2.2-2.2 2.2' }), h('path', { key: 'slash', d: 'm13 11.5-1.8 6.4' }));
      } else if (type === 'doc') {
        children.push(h('path', { key: 'line1', d: 'M8.5 13h7M8.5 16h5.5' }));
      } else {
        children.push(h('path', { key: 'dot', d: 'M8.5 15h.01M12 15h.01M15.5 15h.01', strokeWidth: 2 }));
      }
      return h('svg', common, children);
    }

    function Spinner({ size = 14 }) {
      return h('span', { className: 'dsf-spin', 'aria-hidden': 'true' }, h(Icon, { name: 'refresh', size }));
    }

    function formatBytes(bytes) {
      const value = Number(bytes) || 0;
      if (value < 1024) return `${value} B`;
      const units = ['KB', 'MB', 'GB', 'TB'];
      let size = value / 1024;
      let index = 0;
      while (size >= 1024 && index < units.length - 1) {
        size /= 1024;
        index += 1;
      }
      return `${size >= 10 ? size.toFixed(0) : size.toFixed(1)} ${units[index]}`;
    }

    function formatDate(ms, localeTag) {
      const date = new Date(Number(ms) || 0);
      if (Number.isNaN(date.getTime())) return '—';
      const now = new Date();
      const options = date.getFullYear() === now.getFullYear()
        ? { month: 'short', day: 'numeric' }
        : { year: 'numeric', month: 'short', day: 'numeric' };
      try { return new Intl.DateTimeFormat(localeTag, options).format(date); } catch { return date.toLocaleDateString(); }
    }

    function formatNumber(value, localeTag) {
      try { return new Intl.NumberFormat(localeTag).format(Number(value) || 0); } catch { return String(Number(value) || 0); }
    }

    function fileStatusOf(file) {
      return file?.status || (file?.ignored ? 'ignored' : file?.organized ? 'organized' : 'unorganized');
    }

    function favoriteFolderIdOf(file, folders) {
      if (!file?.favorite) return null;
      return Array.isArray(folders) && folders.some((folder) => folder.id === file.favoriteFolderId)
        ? file.favoriteFolderId
        : null;
    }

    function isImeComposing(event) {
      return Boolean(
        event?.isComposing
        || event?.keyCode === 229
        || event?.nativeEvent?.isComposing
        || event?.nativeEvent?.keyCode === 229,
      );
    }

    function parseHiddenRules(text) {
      const seen = new Set();
      const patterns = [];
      for (const line of String(text ?? '').split(/\r?\n/)) {
        const pattern = line.trim();
        if (!pattern || seen.has(pattern)) continue;
        seen.add(pattern);
        patterns.push(pattern);
        if (patterns.length >= 101) break;
      }
      return patterns;
    }

    function readStoredHiddenRules() {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return [];
        const parsed = JSON.parse(window.localStorage.getItem(HIDDEN_RULES_STORAGE_KEY) || '[]');
        if (!Array.isArray(parsed)) return [];
        return parseHiddenRules(parsed.filter((item) => typeof item === 'string').join('\n')).slice(0, 100);
      } catch {
        return [];
      }
    }

    function writeStoredHiddenRules(patterns) {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(HIDDEN_RULES_STORAGE_KEY, JSON.stringify(patterns));
          return true;
        }
      } catch {
        return false;
      }
      return false;
    }

    function normalizeRefreshInterval(candidate) {
      if (!candidate || typeof candidate !== 'object') return null;
      const unit = String(candidate.unit ?? '');
      const range = REFRESH_UNITS[unit];
      const value = Number(candidate.value);
      if (!range || !Number.isInteger(value) || value < range.min || value > range.max) return null;
      return { value, unit };
    }

    function readStoredRefreshInterval() {
      try {
        if (typeof window === 'undefined' || !window.localStorage) return { ...DEFAULT_REFRESH_INTERVAL };
        const raw = window.localStorage.getItem(REFRESH_INTERVAL_STORAGE_KEY);
        if (raw) {
          const normalized = normalizeRefreshInterval(JSON.parse(raw));
          if (normalized) return normalized;
        }
        const legacySeconds = Number(window.localStorage.getItem(LEGACY_REFRESH_INTERVAL_STORAGE_KEY));
        if (Number.isInteger(legacySeconds) && legacySeconds >= 2 && legacySeconds <= 300) {
          // v1 stored seconds. Current valid units start at one minute, so
          // migrate an old value to the nearest whole minute.
          return {
            value: Math.max(REFRESH_UNITS.minutes.min, Math.min(REFRESH_UNITS.minutes.max, Math.round(legacySeconds / 60))),
            unit: 'minutes',
          };
        }
      } catch {}
      return { ...DEFAULT_REFRESH_INTERVAL };
    }

    function writeStoredRefreshInterval(interval) {
      const normalized = normalizeRefreshInterval(interval);
      if (!normalized) return false;
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(REFRESH_INTERVAL_STORAGE_KEY, JSON.stringify(normalized));
          try { window.localStorage.removeItem(LEGACY_REFRESH_INTERVAL_STORAGE_KEY); } catch {}
          return true;
        }
      } catch {
        return false;
      }
      return false;
    }

    function normalizeAutoRule(candidate) {
      if (!candidate || typeof candidate !== 'object') return null;
      return {
        enabled: candidate.enabled === true,
        patterns: parseHiddenRules(Array.isArray(candidate.patterns) ? candidate.patterns.join('\n') : '').slice(0, 100),
        destination: typeof candidate.destination === 'string' ? candidate.destination : '',
        move: candidate.move === true,
      };
    }

    function readStoredAutoRule() {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const raw = window.localStorage.getItem(AUTO_RULE_STORAGE_KEY);
          if (raw) {
            const normalized = normalizeAutoRule(JSON.parse(raw));
            if (normalized) return normalized;
          }
        }
      } catch {}
      return { enabled: false, patterns: [], destination: '', move: false };
    }

    function writeStoredAutoRule(rule) {
      const normalized = normalizeAutoRule(rule);
      if (!normalized) return false;
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(AUTO_RULE_STORAGE_KEY, JSON.stringify(normalized));
          return true;
        }
      } catch {
        return false;
      }
      return false;
    }

    function translateError(t, error) {
      const code = error && typeof error === 'object' ? error.code : undefined;
      if (code) {
        const key = `error_${code}`;
        const translated = t(key);
        if (translated && translated !== key) return translated;
      }
      return error instanceof Error ? error.message : String(error ?? 'Unknown error');
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const getService = (name) => {
          try { return ctx.get(name); } catch { return undefined; }
        };
        const locale = getService('locale');
        const uiWorkspace = getService('uiWorkspace');

        ctx.effect(() => {
          if (typeof document === 'undefined') return undefined;
          const style = document.createElement('style');
          style.dataset.plugin = 'dsh-session-files';
          style.dataset.pluginCss = `${NS}/page`;
          style.textContent = CSS;
          document.head.appendChild(style);
          return () => { style.remove(); };
        }, 'dsh-session-files: page styles');

        ctx.effect(() => {
          if (!locale || typeof locale.register !== 'function') return undefined;
          let disposeZh;
          let disposeEn;
          try {
            disposeZh = locale.register(NS, 'zh', TEXT.zh);
            disposeEn = locale.register(NS, 'en', TEXT.en);
          } catch {
            // A second activation of the same module can collide with its own
            // dictionaries during HMR. The active dictionary is still usable.
          }
          return () => {
            try { disposeZh?.(); } catch {}
            try { disposeEn?.(); } catch {}
          };
        }, 'dsh-session-files: locale dictionaries');

        let boundTranslate = null;
        try {
          if (locale && typeof locale.bind === 'function') boundTranslate = locale.bind(NS);
        } catch {
          boundTranslate = null;
        }

        const t = (key, params) => {
          let result;
          if (boundTranslate) {
            try { result = boundTranslate(key, params ?? {}); } catch {}
          }
          if (typeof result === 'string' && result !== key) return result;
          let active = 'en';
          try { active = String(locale?.getLocale?.().active ?? 'en').toLowerCase(); } catch {}
          const dict = active.startsWith('zh') ? TEXT.zh : TEXT.en;
          let text = dict[key] ?? TEXT.en[key] ?? key;
          if (params && typeof text === 'string') {
            text = text.replace(/\{(\w+)\}/g, (match, name) => (params[name] !== undefined ? String(params[name]) : match));
          }
          return text;
        };

        let previewFeedback = null;
        let previewFeedbackTimer = null;
        const previewFeedbackListeners = new Set();
        const readPreviewFeedback = () => previewFeedback;
        const subscribePreviewFeedback = (listener) => {
          previewFeedbackListeners.add(listener);
          return () => { previewFeedbackListeners.delete(listener); };
        };
        const publishPreviewFeedback = (message) => {
          previewFeedback = message || null;
          if (previewFeedbackTimer) {
            clearTimeout(previewFeedbackTimer);
            previewFeedbackTimer = null;
          }
          if (previewFeedback) {
            previewFeedbackTimer = setTimeout(() => {
              previewFeedback = null;
              previewFeedbackTimer = null;
              for (const listener of [...previewFeedbackListeners]) {
                try { listener(); } catch {}
              }
            }, 8000);
          }
          for (const listener of [...previewFeedbackListeners]) {
            try { listener(); } catch {}
          }
        };
        ctx.effect(() => () => {
          if (previewFeedbackTimer) clearTimeout(previewFeedbackTimer);
          previewFeedbackListeners.clear();
        }, 'dsh-session-files: preview feedback');

        // Snapshot responses use an epoch so a late response from before a
        // mutation cannot overwrite that mutation's just-applied state.
        const STATE_MUTATION_ENDPOINTS = new Set(['favorite', 'favorite-folder', 'mark', 'organize', 'undo']);
        let stateMutationEpoch = 0;
        const call = async (endpoint, body) => {
          const mutating = STATE_MUTATION_ENDPOINTS.has(endpoint);
          if (mutating) stateMutationEpoch += 1;
          try {
            const url = (() => {
              try { return new URL(`${API}/${endpoint}`, document.baseURI).toString(); }
              catch { return `/${API}/${endpoint}`; }
            })();
            let response;
            try {
              response = await fetch(url, {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify(body ?? {}),
              });
            } catch (error) {
              const wrapped = new Error(error instanceof Error ? error.message : String(error));
              wrapped.code = 'network';
              throw wrapped;
            }
            let payload = null;
            try { payload = await response.json(); } catch {}
            if (!response.ok || !payload || payload.ok === false) {
              const error = new Error(payload?.error || `Request failed (${response.status})`);
              error.code = payload?.code || `http-${response.status}`;
              throw error;
            }
            return payload;
          } finally {
            if (mutating) stateMutationEpoch += 1;
          }
        };

        const useLocaleVersion = () => {
          const [, setVersion] = useState(0);
          useEffect(() => {
            if (!locale || typeof locale.subscribe !== 'function') return undefined;
            return locale.subscribe(() => setVersion((value) => value + 1));
          }, []);
        };

        function SessionFilesPanelIcon(props) {
          const size = Number(props?.size) || 18;
          return h(Icon, { name: 'archive', size });
        }

        function ErrorBanner({ message, onRetry }) {
          return h('div', { className: 'dsf-banner dsf-error', role: 'alert' },
            h('div', { className: 'dsf-errorRow' },
              h('div', { className: 'dsf-errorText' }, h(Icon, { name: 'alert', size: 16 }), h('span', null, message)),
              onRetry ? h('button', { type: 'button', className: 'dsf-btn', onClick: onRetry }, t('retry')) : null));
        }

        function ScanBanner({ progress, hasData }) {
          const total = Number(progress.total) || 0;
          const done = Number(progress.done) || 0;
          const percent = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 100;
          const text = total > 0 ? t('scanProgress', { done, total }) : t('scanList');
          return h('div', { className: 'dsf-banner' },
            h('div', { className: 'dsf-scanHead' }, h(Spinner), h('span', null, text), hasData ? h('span', null, `· ${t('staleScanning')}`) : null),
            h('div', { className: 'dsf-progress', role: 'progressbar', 'aria-label': t('scanningLabel'), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': percent, 'aria-valuetext': text },
              h('span', { style: { width: total > 0 ? `${Math.max(3, percent)}%` : '38%', animation: total > 0 ? undefined : 'dsf-pulse 1.2s ease-in-out infinite' } })));
        }

        function EmptyState({ kind, onClear, onRefresh }) {
          const noMatch = kind === 'no-match';
          const favoriteEmpty = kind === 'favorite-empty';
          const title = favoriteEmpty ? t('favoriteEmptyTitle') : t(noMatch ? 'noMatchTitle' : 'emptyTitle');
          const body = favoriteEmpty ? t('favoriteEmptyBody') : t(noMatch ? 'noMatchBody' : 'emptyBody');
          return h('div', { className: 'dsf-empty' },
            h('div', { className: 'dsf-emptyIcon' }, h(Icon, { name: favoriteEmpty ? 'starFilled' : noMatch ? 'search' : 'archive', size: 22 })),
            h('h2', { className: 'dsf-emptyTitle' }, title),
            h('p', { className: 'dsf-emptyText' }, body),
            h('div', { className: 'dsf-emptyActions' },
              noMatch || favoriteEmpty
                ? h('button', { type: 'button', className: 'dsf-btn', onClick: onClear }, t(favoriteEmpty ? 'viewAllFiles' : 'clearFilters'))
                : h('button', { type: 'button', className: 'dsf-btn', onClick: onRefresh }, h(Icon, { name: 'refresh' }), t('refresh'))));
        }

        function FileRow({ file, checked, onToggle, onPreview, onOpen, onReveal, onCopy, onToggleFavorite, onMoveFavorite, favoriteFolders, favoriteActionsDisabled, localeTag, pendingKeys }) {
          const workspaceLabel = file.workspaceName === '未指定工作区' ? t('workspaceUnknown') : file.workspaceName;
          const conversationId = file.conversationSessionId || file.sessionId;
          const rawSessionLabel = file.conversationSessionTitle || file.sessionTitle;
          const sessionLabel = rawSessionLabel === `会话 ${conversationId.slice(-8)}`
            ? t('untitledSession', { id: conversationId.slice(-8) })
            : rawSessionLabel;
          const revealing = pendingKeys.has(`reveal:${file.path}`);
          const favoritePending = pendingKeys.has(`favorite:${file.path}`);
          const favoriteFolderId = file.favorite && favoriteFolders.some((folder) => folder.id === file.favoriteFolderId)
            ? file.favoriteFolderId
            : '';
          const secondaryPath = `${workspaceLabel} / ${file.relativePath}`;
          const subagentNote = conversationId !== file.sessionId ? t('subagentNote', { title: file.sessionTitle }) : '';
          const extra = file.description || subagentNote || (file.sessionCount > 1 ? t('sessionCountExtra', { count: file.sessionCount - 1 }) : '');
          const typeName = t(`type${file.type.charAt(0).toUpperCase()}${file.type.slice(1)}`);
          const status = fileStatusOf(file);
          const statusTag = status === 'ignored'
            ? h('span', { className: 'dsf-statusTag is-ignored' }, t('statusIgnored'))
            : status === 'organized'
              ? h('span', { className: 'dsf-statusTag is-organized' }, t('statusOrganized'))
              : null;
          return h('tr', { className: checked ? 'is-selected' : undefined },
            h('td', { className: 'dsf-colCheck' },
              h('input', {
                type: 'checkbox',
                className: 'dsf-check',
                checked,
                onChange: () => onToggle(file.path),
                'aria-label': t('selectFile', { name: file.name }),
              })),
            h('td', null,
              h('div', { className: 'dsf-fileMain' },
                h('span', { className: `dsf-fileIcon is-${file.type}` }, h(TypeGlyph, { type: file.type, size: 16 })),
                h('div', { className: 'dsf-fileText' },
                  h('div', { className: 'dsf-fileNameRow' },
                    h('button', {
                      type: 'button',
                      className: 'dsf-fileNameBtn',
                      onClick: (event) => onPreview(file, event.currentTarget),
                      title: t('previewFile', { name: file.path }),
                    }, file.name),
                    statusTag,
                    file.favorite ? h('select', {
                      className: 'dsf-favoriteFolderSelect',
                      value: favoriteFolderId,
                      onChange: (event) => onMoveFavorite(file, event.target.value || null),
                      disabled: favoritePending || favoriteActionsDisabled,
                      title: t('favoriteFolderFor', { name: file.name }),
                      'aria-label': t('favoriteFolderFor', { name: file.name }),
                    },
                    h('option', { value: '' }, t('favoriteUnfiled')),
                    ...favoriteFolders.map((folder) => h('option', { key: folder.id, value: folder.id }, folder.name))) : null),
                  h('div', { className: 'dsf-filePath', title: secondaryPath }, secondaryPath)))),
            h('td', { className: 'dsf-colSession' },
              h('span', { className: 'dsf-sessionTitle', title: sessionLabel }, sessionLabel),
              extra ? h('span', { className: 'dsf-sessionExtra', title: extra }, extra) : null),
            h('td', { className: 'dsf-colType' }, h('span', { className: 'dsf-badge' }, typeName)),
            h('td', { className: 'dsf-colModified' }, h('span', { className: 'dsf-meta', title: new Date(file.mtimeMs).toLocaleString(localeTag) }, formatDate(file.mtimeMs, localeTag))),
            h('td', { className: 'dsf-colSize' }, h('span', { className: 'dsf-meta' }, formatBytes(file.size))),
            h('td', { className: 'dsf-colActions' },
              h('div', { className: 'dsf-rowActions' },
                h('button', {
                  type: 'button',
                  className: `dsf-iconBtn dsf-favoriteStar${file.favorite ? ' is-active' : ''}`,
                  onClick: () => onToggleFavorite(file),
                  disabled: favoritePending || favoriteActionsDisabled,
                  title: t(file.favorite ? 'favoriteRemove' : 'favoriteAdd', { name: file.name }),
                  'aria-label': t(file.favorite ? 'favoriteRemove' : 'favoriteAdd', { name: file.name }),
                  'aria-pressed': Boolean(file.favorite),
                }, favoritePending ? h(Spinner, { size: 13 }) : h(Icon, { name: file.favorite ? 'starFilled' : 'star', size: 15 })),
                h('button', { type: 'button', className: 'dsf-iconBtn', onClick: () => onOpen(file), title: t('jumpToConversation', { name: file.name }), 'aria-label': t('jumpToConversation', { name: file.name }) }, h(Icon, { name: 'chat', size: 15 })),
                h('button', { type: 'button', className: 'dsf-iconBtn', onClick: () => onReveal(file), disabled: revealing, title: t('revealFile', { name: file.name }), 'aria-label': t('revealFile', { name: file.name }) }, revealing ? h(Spinner, { size: 13 }) : h(Icon, { name: 'folder', size: 15 })),
                h('button', { type: 'button', className: 'dsf-iconBtn', onClick: () => onCopy(file.path), title: t('copyPath', { name: file.name }), 'aria-label': t('copyPath', { name: file.name }) }, h(Icon, { name: 'copy', size: 15 })))));
        }

        function PreviewPanel({ file, sessionLabel, workspaceLabel, preview, loading, error, onClose, onRetry, onOpenExternal, onReveal, onJump, localeTag, overlay, escapeBlocked }) {
          const panelRef = useRef(null);
          const closeButtonRef = useRef(null);
          const [imageFailed, setImageFailed] = useState(false);
          const markdownLabels = useMemo(() => ({
            code: { copyLabel: t('copyCode'), copiedLabel: t('copiedCode') },
            footnotes: t('markdownFootnotes'),
          }), [localeTag]);
          useEffect(() => {
            setImageFailed(false);
          }, [preview?.dataUrl, preview?.thumbnailDataUrl]);
          useEffect(() => {
            const timer = setTimeout(() => {
              try { closeButtonRef.current?.focus?.(); } catch {}
            }, 20);
            return () => clearTimeout(timer);
          }, []);
          useEffect(() => {
            if (!overlay || escapeBlocked) return undefined;
            const onKeyDown = (event) => {
              if (event.key === 'Escape') {
                onClose();
                return;
              }
              if (event.key !== 'Tab') return;
              const root = panelRef.current;
              if (!root) return;
              const focusable = [...root.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
                .filter((element) => element.offsetParent !== null);
              if (focusable.length === 0) return;
              const first = focusable[0];
              const last = focusable[focusable.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            };
            document.addEventListener('keydown', onKeyDown);
            return () => document.removeEventListener('keydown', onKeyDown);
          }, [overlay, escapeBlocked, onClose]);
          const typeName = file.ext === 'pdf' || preview?.kind === 'pdf-summary'
            ? 'PDF'
            : t(`type${file.type.charAt(0).toUpperCase()}${file.type.slice(1)}`);
          const markdownPreview = preview?.kind === 'text'
            && ['md', 'markdown', 'mdx'].includes(String(preview.ext || file.ext || '').toLowerCase());
          const size = preview?.size ?? file.size;
          const modifiedAt = preview?.mtimeMs ?? file.mtimeMs;
          const notice = (icon, text) => h('div', { className: 'dsf-previewNotice' },
            h('span', { className: 'dsf-previewNoticeIcon' }, h(Icon, { name: icon, size: 18 })),
            h('span', null, text));
          let body;
          if (loading) {
            body = h('div', { className: 'dsf-previewNotice' }, h(Spinner, { size: 18 }), h('span', null, t('previewLoading')));
          } else if (error) {
            body = h(ErrorBanner, { message: error, onRetry });
          } else if (preview?.kind === 'image' && !imageFailed) {
            body = h('img', { className: 'dsf-previewImage', src: preview.dataUrl, alt: file.name, onError: () => setImageFailed(true) });
          } else if (preview?.kind === 'image' && imageFailed) {
            body = notice('alert', t('previewImageFailed'));
          } else if (preview?.kind === 'pdf-summary') {
            const pageLabel = preview.pageCount
              ? (preview.pageCountEstimated
                ? t('pdfPagesEstimated', { count: preview.pageCount })
                : t('pdfPages', { count: preview.pageCount }))
              : t('pdfPagesUnknown');
            const hasThumb = Boolean(preview.thumbnailDataUrl) && !imageFailed;
            body = h('div', { className: 'dsf-pdfSummary' },
              hasThumb
                ? h('img', {
                  className: 'dsf-pdfCover',
                  src: preview.thumbnailDataUrl,
                  alt: t('pdfFirstPageAlt', { name: file.name }),
                  onError: () => setImageFailed(true),
                })
                : h('div', { className: 'dsf-pdfCoverPlaceholder' },
                  h(TypeGlyph, { type: 'doc', size: 36 }),
                  h('span', null, t('pdfSummaryTitle'))),
              h('div', { className: 'dsf-pdfInfo' },
                h('div', { className: 'dsf-pdfInfoHead' },
                  h('strong', { className: 'dsf-pdfInfoTitle' }, t('pdfSummaryTitle')),
                  h('span', { className: 'dsf-badge' }, pageLabel)),
                h('p', { className: 'dsf-pdfNote' }, t('pdfSummaryNote')),
                (!hasThumb || preview.thumbnailError) ? h('p', { className: 'dsf-pdfNote' }, t('pdfThumbnailUnavailable')) : null));
          } else if (preview?.kind === 'text') {
            body = h(React.Fragment, null,
              preview.truncated ? h('span', { className: 'dsf-previewTruncated' }, t('previewTruncated')) : null,
              markdownPreview && MarkdownText
                ? h('div', { className: 'dsf-markdown' },
                  h(MarkdownText, { text: preview.text ?? '', labels: markdownLabels }))
                : h('pre', { className: 'dsf-previewText' }, preview.text ?? ''));
          } else if (preview?.kind === 'missing') {
            body = notice('alert', t('previewMissing'));
          } else if (preview?.kind === 'too-large') {
            body = notice('alert', t('previewTooLarge', { size: formatBytes(preview.size ?? file.size) }));
          } else if (preview) {
            body = notice('archive', t('previewUnsupported'));
          } else {
            body = h('div', { className: 'dsf-previewNotice' }, h(Spinner, { size: 18 }), h('span', null, t('previewLoading')));
          }
          return h('aside', {
            ref: panelRef,
            className: 'dsf-previewPane',
            role: overlay ? 'dialog' : 'complementary',
            'aria-modal': overlay ? 'true' : undefined,
            'aria-labelledby': 'dsf-preview-title',
          },
            h('div', { className: 'dsf-previewHead' },
              h('div', { className: 'dsf-previewTitleWrap' },
                h('span', { className: 'dsf-previewEyebrow' }, t('previewPaneTitle')),
                h('h2', { id: 'dsf-preview-title', className: 'dsf-previewTitle', title: file.name }, file.name)),
              h('div', { className: 'dsf-previewHeadActions' },
                h('button', { type: 'button', className: 'dsf-iconBtn', onClick: onJump, title: t('jumpToConversation', { name: file.name }), 'aria-label': t('jumpToConversation', { name: file.name }) }, h(Icon, { name: 'chat', size: 15 })),
                h('button', { ref: closeButtonRef, type: 'button', className: 'dsf-iconBtn', onClick: onClose, title: t('previewClose'), 'aria-label': t('previewClose') }, h(Icon, { name: 'x', size: 15 })))),
            h('div', { className: 'dsf-previewMeta' },
              h('span', { className: 'dsf-badge' }, typeName),
              h('span', null, formatBytes(size)),
              h('span', null, formatDate(modifiedAt, localeTag))),
            h('div', { className: 'dsf-previewPath', title: `${workspaceLabel} / ${file.relativePath}` }, `${workspaceLabel} / ${file.relativePath}`),
            h('div', { className: 'dsf-previewSession', title: sessionLabel }, `${t('sourceSessionLabel')} · ${sessionLabel}`),
            h('div', { className: 'dsf-previewContent' }, body),
            h('div', { className: 'dsf-previewFoot' },
              h('button', { type: 'button', className: 'dsf-btn', onClick: onOpenExternal }, h(Icon, { name: 'external', size: 14 }), t('openDefaultApp')),
              h('button', { type: 'button', className: 'dsf-btn', onClick: onReveal }, h(Icon, { name: 'folder', size: 14 }), t('revealInFinder'))));
        }

        function OrganizeDialog({ open, count, size, destination, onDestinationChange, onPickFolder, picking, busy, error, onClose, onConfirm, returnFocusRef, move, onMoveChange }) {
          const destinationRef = useRef(null);
          const dialogRef = useRef(null);
          useEffect(() => {
            if (!open) return undefined;
            const previous = returnFocusRef?.current ?? document.activeElement;
            const timer = setTimeout(() => {
              try { destinationRef.current?.focus(); destinationRef.current?.select?.(); } catch {}
            }, 30);
            return () => {
              clearTimeout(timer);
              try {
                if (previous && previous.isConnected && !previous.disabled) previous.focus?.();
                else document.querySelector('.dsf-page .dsf-title')?.focus?.();
              } catch {}
            };
          }, [open]);
          useEffect(() => {
            if (!open) return undefined;
            const onKeyDown = (event) => {
              if (event.key === 'Escape' && !busy) onClose();
              if (event.key === 'Tab') {
                const root = dialogRef.current;
                if (!root) return;
                const focusable = [...root.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
                  .filter((element) => element.offsetParent !== null);
                if (focusable.length === 0) return;
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                  event.preventDefault();
                  last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                  event.preventDefault();
                  first.focus();
                }
              }
            };
            document.addEventListener('keydown', onKeyDown);
            return () => {
              document.removeEventListener('keydown', onKeyDown);
            };
          }, [open, busy, onClose]);
          if (!open) return null;
          return h('div', {
            className: 'dsf-backdrop',
            onMouseDown: (event) => { if (event.target === event.currentTarget && !busy) onClose(); },
          },
          h('div', { ref: dialogRef, className: 'dsf-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-busy': busy, 'aria-labelledby': 'dsf-organize-title' },
            h('h2', { className: 'dsf-dialogTitle', id: 'dsf-organize-title' }, t('organizeTitle')),
            h('p', { className: 'dsf-dialogText' }, t('organizeDescription', { count, size: formatBytes(size) })),
            h('label', { className: 'dsf-checkRow' },
              h('input', { type: 'checkbox', checked: move, onChange: (event) => onMoveChange(event.target.checked), disabled: busy }),
              h('span', null, t('organizeMoveLabel'))),
            h('p', { className: 'dsf-dialogNote', style: { marginTop: '4px' } }, t('organizeMoveHint')),
            h('label', { className: 'dsf-fieldLabel dsf-fieldGap', htmlFor: 'dsf-destination-input' }, t('destinationLabel')),
            h('div', { className: 'dsf-destRow' },
              h('input', {
                id: 'dsf-destination-input',
                ref: destinationRef,
                type: 'text',
                className: 'dsf-input',
                value: destination,
                onChange: (event) => onDestinationChange(event.target.value),
                placeholder: t('destinationPlaceholder'),
                spellCheck: false,
                autoComplete: 'off',
                readOnly: busy,
                onKeyDown: (event) => { if (event.key === 'Enter' && !busy && !picking) onConfirm(); },
              }),
              h('button', { type: 'button', className: 'dsf-btn', onClick: onPickFolder, disabled: busy || picking },
                picking ? h(Spinner) : h(Icon, { name: 'folder' }),
                t(picking ? 'choosingFolder' : 'chooseFolder'))),
            h('div', { className: 'dsf-preview' },
              h('span', { className: 'dsf-previewLabel' }, t('archiveLayout')),
              h('div', { className: 'dsf-previewValue' }, t('archiveLayoutValue'))),
            h('p', { className: 'dsf-dialogNote' }, t('archiveNoManifestNote')),
            h('p', { className: 'dsf-dialogNote' }, t('organizeUndoHint')),
            error ? h('div', { className: 'dsf-dialogError' }, h(ErrorBanner, { message: error })) : null,
            h('div', { className: 'dsf-dialogActions' },
              h('button', { type: 'button', className: 'dsf-btn', onClick: onClose, disabled: busy }, t('cancel')),
              h('button', { type: 'button', className: 'dsf-btn dsf-btnPrimary', onClick: onConfirm, disabled: busy || picking || !destination.trim() },
                busy ? h(Spinner, { size: 13 }) : h(Icon, { name: 'archive', size: 15 }),
                t(busy ? 'organizing' : 'confirmOrganize')))));
        }

        function SettingsDialog({
          open, hiddenValue, refreshValue, refreshUnit, error, onHiddenChange,
          onRefreshValueChange, onRefreshUnitChange, onClose, onSave, returnFocusRef,
          autoEnabled, autoPatterns, autoDestination, autoMove, autoPreview, autoPreviewLoading, autoPicking,
          onAutoEnabledChange, onAutoPatternsChange, onAutoDestinationChange, onAutoMoveChange, onAutoPreview, onPickAutoFolder,
        }) {
          const dialogRef = useRef(null);
          const refreshRef = useRef(null);
          const textareaRef = useRef(null);
          const activeRange = REFRESH_UNITS[refreshUnit] || REFRESH_UNITS.minutes;
          useEffect(() => {
            if (!open) return undefined;
            const previous = returnFocusRef?.current ?? document.activeElement;
            const timer = setTimeout(() => {
              try { refreshRef.current?.focus?.(); refreshRef.current?.select?.(); } catch {}
            }, 30);
            return () => {
              clearTimeout(timer);
              try {
                if (previous && previous.isConnected && !previous.disabled) previous.focus?.();
                else document.querySelector('.dsf-page .dsf-title')?.focus?.();
              } catch {}
            };
          }, [open]);
          useEffect(() => {
            if (!open) return undefined;
            const onKeyDown = (event) => {
              if (event.key === 'Escape') {
                onClose();
                return;
              }
              if (event.key !== 'Tab') return;
              const root = dialogRef.current;
              if (!root) return;
              const focusable = [...root.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
                .filter((element) => element.offsetParent !== null);
              if (focusable.length === 0) return;
              const first = focusable[0];
              const last = focusable[focusable.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            };
            document.addEventListener('keydown', onKeyDown);
            return () => document.removeEventListener('keydown', onKeyDown);
          }, [open, onClose]);
          if (!open) return null;
          return h('div', {
            className: 'dsf-backdrop',
            onMouseDown: (event) => { if (event.target === event.currentTarget) onClose(); },
          },
          h('div', { ref: dialogRef, className: 'dsf-dialog dsf-dialogWide', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dsf-settings-title' },
            h('h2', { className: 'dsf-dialogTitle', id: 'dsf-settings-title' }, t('settingsTitle')),
            h('label', { className: 'dsf-fieldLabel', htmlFor: 'dsf-refresh-input' }, t('settingsRefreshLabel')),
            h('div', { className: 'dsf-refreshRow' },
              h('input', {
                id: 'dsf-refresh-input',
                ref: refreshRef,
                type: 'number',
                min: activeRange.min,
                max: activeRange.max,
                step: 1,
                inputMode: 'numeric',
                className: 'dsf-input dsf-refreshInput',
                value: refreshValue,
                onChange: (event) => onRefreshValueChange(event.target.value),
              }),
              h('select', {
                className: 'dsf-sort dsf-refreshUnit',
                value: refreshUnit,
                onChange: (event) => onRefreshUnitChange(event.target.value),
                'aria-label': t('settingsRefreshUnitLabel'),
                title: t('settingsRefreshUnitLabel'),
              }, REFRESH_UNIT_ORDER.map((unit) => h('option', { key: unit, value: unit }, t(`unit${unit.charAt(0).toUpperCase()}${unit.slice(1)}`))))),
            h('p', { className: 'dsf-dialogNote' }, t('settingsRefreshHint')),
            h('label', { className: 'dsf-fieldLabel dsf-fieldGap', htmlFor: 'dsf-hidden-input' }, t('hiddenRulesTitle')),
            h('p', { className: 'dsf-dialogText', style: { marginBottom: '10px' } }, t('hiddenRulesDescription')),
            h('textarea', {
              id: 'dsf-hidden-input',
              ref: textareaRef,
              className: 'dsf-textarea',
              rows: 6,
              value: hiddenValue,
              onChange: (event) => onHiddenChange(event.target.value),
              placeholder: t('hiddenRulesPlaceholder'),
              spellCheck: false,
              autoComplete: 'off',
              onKeyDown: (event) => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) onSave(); },
            }),
            h('p', { className: 'dsf-dialogNote' }, t('hiddenRulesExamples')),
            h('label', { className: 'dsf-checkRow dsf-fieldGap' },
              h('input', { type: 'checkbox', checked: autoEnabled, onChange: (event) => onAutoEnabledChange(event.target.checked) }),
              h('span', null, t('autoArchiveEnabled'))),
            h('label', { className: 'dsf-fieldLabel dsf-fieldGap', htmlFor: 'dsf-auto-patterns' }, t('autoArchivePatterns')),
            h('textarea', {
              id: 'dsf-auto-patterns',
              className: 'dsf-textarea',
              rows: 3,
              value: autoPatterns,
              onChange: (event) => onAutoPatternsChange(event.target.value),
              placeholder: t('autoArchivePatternsPlaceholder'),
              spellCheck: false,
              autoComplete: 'off',
            }),
            h('label', { className: 'dsf-fieldLabel dsf-fieldGap', htmlFor: 'dsf-auto-destination' }, t('autoArchiveDestination')),
            h('div', { className: 'dsf-destRow' },
              h('input', {
                id: 'dsf-auto-destination',
                type: 'text',
                className: 'dsf-input',
                value: autoDestination,
                onChange: (event) => onAutoDestinationChange(event.target.value),
                placeholder: t('destinationPlaceholder'),
                spellCheck: false,
                autoComplete: 'off',
              }),
              h('button', { type: 'button', className: 'dsf-btn', onClick: onPickAutoFolder, disabled: autoPicking },
                autoPicking ? h(Spinner) : h(Icon, { name: 'folder' }),
                t(autoPicking ? 'choosingFolder' : 'chooseFolder'))),
            h('label', { className: 'dsf-checkRow' },
              h('input', { type: 'checkbox', checked: autoMove, onChange: (event) => onAutoMoveChange(event.target.checked) }),
              h('span', null, t('autoArchiveMove'))),
            h('p', { className: 'dsf-dialogNote' }, t('autoArchiveHint')),
            h('div', { className: 'dsf-destRow', style: { marginTop: '10px', alignItems: 'flex-start' } },
              h('button', { type: 'button', className: 'dsf-btn', onClick: onAutoPreview, disabled: autoPreviewLoading },
                autoPreviewLoading ? h(Spinner, { size: 13 }) : h(Icon, { name: 'eyeOff', size: 14 }),
                t(autoPreviewLoading ? 'autoArchivePreviewLoading' : 'autoArchivePreview')),
              h('span', { className: 'dsf-dialogNote', style: { margin: '4px 0 0', flex: '1 1 200px' } },
                autoPreview
                  ? (autoPreview.count > 0
                    ? t('autoArchivePreviewResult', { count: autoPreview.count, names: autoPreview.names.join(', ') })
                    : t('autoArchiveNoMatches'))
                  : '')),
            error ? h('div', { className: 'dsf-dialogError' }, h(ErrorBanner, { message: error })) : null,
            h('div', { className: 'dsf-dialogActions' },
              h('button', { type: 'button', className: 'dsf-linkBtn', onClick: () => onHiddenChange('') }, t('hiddenRulesClear')),
              h('span', { className: 'dsf-selectionSpacer' }),
              h('button', { type: 'button', className: 'dsf-btn', onClick: onClose }, t('cancel')),
              h('button', { type: 'button', className: 'dsf-btn dsf-btnPrimary', onClick: onSave }, t('saveSettings')))));
        }

        function FavoriteFolderDialog({ dialog, name, error, busy, onNameChange, onClose, onConfirm, returnFocusRef }) {
          const dialogRef = useRef(null);
          const inputRef = useRef(null);
          const primaryRef = useRef(null);
          const open = Boolean(dialog);
          const mode = dialog?.mode;
          const deleting = mode === 'delete';
          useEffect(() => {
            if (!open) return undefined;
            const previous = returnFocusRef?.current ?? document.activeElement;
            const timer = setTimeout(() => {
              try {
                if (deleting) primaryRef.current?.focus?.();
                else { inputRef.current?.focus?.(); inputRef.current?.select?.(); }
              } catch {}
            }, 30);
            return () => {
              clearTimeout(timer);
              try {
                if (previous && previous.isConnected && !previous.disabled) previous.focus?.();
                else document.querySelector('.dsf-page .dsf-title')?.focus?.();
              } catch {}
            };
          }, [open, deleting]);
          useEffect(() => {
            if (!open) return undefined;
            const onKeyDown = (event) => {
              if (isImeComposing(event)) return;
              if (event.key === 'Escape' && !busy) {
                onClose();
                return;
              }
              if (event.key !== 'Tab') return;
              const root = dialogRef.current;
              if (!root) return;
              const focusable = [...root.querySelectorAll('button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])')]
                .filter((element) => element.offsetParent !== null);
              if (focusable.length === 0) return;
              const first = focusable[0];
              const last = focusable[focusable.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            };
            document.addEventListener('keydown', onKeyDown);
            return () => document.removeEventListener('keydown', onKeyDown);
          }, [open, busy, onClose]);
          if (!open) return null;
          const titleKey = mode === 'create'
            ? 'folderDialogCreateTitle'
            : deleting ? 'folderDialogDeleteTitle' : 'folderDialogRenameTitle';
          const confirmKey = mode === 'create' ? 'folderCreate' : deleting ? 'deletingFolder' : 'folderRename';
          return h('div', {
            className: 'dsf-backdrop',
            onMouseDown: (event) => { if (event.target === event.currentTarget && !busy) onClose(); },
          },
          h('div', { ref: dialogRef, className: 'dsf-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-busy': busy, 'aria-labelledby': 'dsf-favorite-folder-title' },
            h('h2', { className: 'dsf-dialogTitle', id: 'dsf-favorite-folder-title' }, t(titleKey)),
            deleting
              ? h('p', { className: 'dsf-dialogText' }, t('folderDialogDeleteText', { name: dialog.folder?.name ?? '' }))
              : h(React.Fragment, null,
                h('label', { className: 'dsf-fieldLabel', htmlFor: 'dsf-favorite-folder-name' }, t('folderNameLabel')),
                h('input', {
                  id: 'dsf-favorite-folder-name',
                  ref: inputRef,
                  type: 'text',
                  className: 'dsf-input',
                  value: name,
                  onChange: (event) => onNameChange(event.target.value),
                  placeholder: t('folderNamePlaceholder'),
                  maxLength: 40,
                  disabled: busy,
                  spellCheck: false,
                  autoComplete: 'off',
                  onKeyDown: (event) => {
                    if (isImeComposing(event)) return;
                    if (event.key === 'Enter' && !busy && name.trim()) onConfirm();
                  },
                }),
                h('p', { className: 'dsf-dialogNote' }, t('folderNameHint'))),
            error ? h('div', { className: 'dsf-dialogError' }, h(ErrorBanner, { message: error })) : null,
            h('div', { className: 'dsf-dialogActions' },
              h('button', { type: 'button', className: 'dsf-btn', onClick: onClose, disabled: busy }, t('cancel')),
              h('button', {
                type: 'button',
                ref: primaryRef,
                className: deleting ? 'dsf-btn dsf-btnDanger' : 'dsf-btn dsf-btnPrimary',
                onClick: onConfirm,
                disabled: busy || (!deleting && !String(name ?? '').trim()),
              }, busy ? h(Spinner, { size: 13 }) : (deleting ? h(Icon, { name: 'x', size: 14 }) : h(Icon, { name: 'folder', size: 14 })),
              t(busy ? confirmKey : deleting ? 'folderDeleteConfirm' : mode === 'create' ? 'folderCreate' : 'folderRename')))));
        }

        function ExportDialog({ open, count, size, destination, onDestinationChange, onPickFolder, picking, busy, error, onClose, onConfirm, returnFocusRef }) {
          const dialogRef = useRef(null);
          const destinationRef = useRef(null);
          useEffect(() => {
            if (!open) return undefined;
            const previous = returnFocusRef?.current ?? document.activeElement;
            const timer = setTimeout(() => {
              try { destinationRef.current?.focus?.(); destinationRef.current?.select?.(); } catch {}
            }, 30);
            return () => {
              clearTimeout(timer);
              try {
                if (previous && previous.isConnected && !previous.disabled) previous.focus?.();
                else document.querySelector('.dsf-page .dsf-title')?.focus?.();
              } catch {}
            };
          }, [open]);
          useEffect(() => {
            if (!open) return undefined;
            const onKeyDown = (event) => {
              if (event.key === 'Escape' && !busy) {
                onClose();
                return;
              }
              if (event.key !== 'Tab') return;
              const root = dialogRef.current;
              if (!root) return;
              const focusable = [...root.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
                .filter((element) => element.offsetParent !== null);
              if (focusable.length === 0) return;
              const first = focusable[0];
              const last = focusable[focusable.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            };
            document.addEventListener('keydown', onKeyDown);
            return () => document.removeEventListener('keydown', onKeyDown);
          }, [open, busy, onClose]);
          if (!open) return null;
          return h('div', {
            className: 'dsf-backdrop',
            onMouseDown: (event) => { if (event.target === event.currentTarget && !busy) onClose(); },
          },
          h('div', { ref: dialogRef, className: 'dsf-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-busy': busy, 'aria-labelledby': 'dsf-export-title' },
            h('h2', { className: 'dsf-dialogTitle', id: 'dsf-export-title' }, t('exportTitle')),
            h('p', { className: 'dsf-dialogText' }, t('exportDescription', { count, size: formatBytes(size) })),
            h('label', { className: 'dsf-fieldLabel', htmlFor: 'dsf-export-destination' }, t('exportDestinationLabel')),
            h('div', { className: 'dsf-destRow' },
              h('input', {
                id: 'dsf-export-destination',
                ref: destinationRef,
                type: 'text',
                className: 'dsf-input',
                value: destination,
                onChange: (event) => onDestinationChange(event.target.value),
                placeholder: t('destinationPlaceholder'),
                spellCheck: false,
                autoComplete: 'off',
                readOnly: busy,
                onKeyDown: (event) => { if (event.key === 'Enter' && !busy && !picking) onConfirm(); },
              }),
              h('button', { type: 'button', className: 'dsf-btn', onClick: onPickFolder, disabled: busy || picking },
                picking ? h(Spinner) : h(Icon, { name: 'folder' }),
                t(picking ? 'choosingFolder' : 'chooseFolder'))),
            error ? h('div', { className: 'dsf-dialogError' }, h(ErrorBanner, { message: error })) : null,
            h('div', { className: 'dsf-dialogActions' },
              h('button', { type: 'button', className: 'dsf-btn', onClick: onClose, disabled: busy }, t('cancel')),
              h('button', { type: 'button', className: 'dsf-btn dsf-btnPrimary', onClick: onConfirm, disabled: busy || picking || !destination.trim() },
                busy ? h(Spinner, { size: 13 }) : h(Icon, { name: 'archive', size: 15 }),
                t(busy ? 'exporting' : 'exportConfirm')))));
        }

        function Toast({ toast, onDismiss }) {
          if (!toast) return null;
          const actions = Array.isArray(toast.action) ? toast.action : toast.action ? [toast.action] : [];
          return h('div', { className: `dsf-toast${toast.kind === 'error' ? ' is-error' : ''}`, role: toast.kind === 'error' ? 'alert' : 'status', 'aria-live': 'polite' },
            h('span', { className: 'dsf-toastIcon' }, h(Icon, { name: toast.kind === 'error' ? 'alert' : 'check', size: 16 })),
            h('div', { className: 'dsf-toastText' }, toast.message),
            h('div', { className: 'dsf-toastActions' },
              ...actions.map((action, index) => h('button', {
                key: index,
                type: 'button',
                className: 'dsf-btn',
                onClick: () => { onDismiss(); action.onClick(); },
              }, action.label)),
              h('button', { type: 'button', className: 'dsf-iconBtn', onClick: onDismiss, title: t('toastClose'), 'aria-label': t('toastClose') }, h(Icon, { name: 'x', size: 15 }))));
        }

        // Sidebar preview failures can arrive after the file page was replaced
        // by the source Conversation. This shell-level notice survives that
        // unmount and keeps the feedback visible wherever the user landed.
        function PreviewFeedbackLayer() {
          useLocaleVersion();
          const [message, setMessage] = useState(() => readPreviewFeedback());
          useEffect(() => subscribePreviewFeedback(() => setMessage(readPreviewFeedback())), []);
          return h(Toast, {
            toast: message ? { kind: 'error', message } : null,
            onDismiss: () => publishPreviewFeedback(null),
          });
        }

        function SortHeader({ label, sortKey, sortBy, sortDir, onSort, title }) {
          const active = sortBy === sortKey;
          const directionLabel = active ? t(sortDir === 'asc' ? 'sortAscending' : 'sortDescending') : '';
          const accessible = directionLabel ? `${title} — ${directionLabel}` : title;
          return h('button', {
            type: 'button',
            className: `dsf-sortHeader${active ? ' is-active' : ''}`,
            onClick: () => onSort(sortKey),
            title: accessible,
            'aria-label': accessible,
          },
          label,
          h('span', { className: 'dsf-sortArrow', 'aria-hidden': 'true' }, active ? (sortDir === 'asc' ? '↑' : '↓') : '↕'));
        }

        // Page-owned state that should survive a preview round-trip: opening a
        // file switches the main panel to its Conversation, unmounting this page.
        // Filters, selection, destination, and scroll therefore live here.
        const pageState = {
          query: '',
          typeFilter: 'all',
          extFilter: 'all',
          statusFilter: 'active',
          onlyPresent: false,
          favoriteFilter: null,
          workspace: null,
          sortBy: 'recent',
          sortDir: null,
          selected: new Set(),
          destination: null,
          destinationTouched: false,
          scrollTop: 0,
          previewPath: null,
          hiddenPaths: new Set(),
          hiddenPatterns: null,
          refreshInterval: null,
          organizeMove: false,
          exportDestination: null,
          autoRule: null,
        };

        function SessionFilesPage() {
          useLocaleVersion();
          const [data, setData] = useState(null);
          const [progress, setProgress] = useState({ running: false, done: 0, total: 0, error: null });
          const [loading, setLoading] = useState(true);
          const [error, setError] = useState('');
          const [query, setQueryState] = useState(() => pageState.query);
          const [typeFilter, setTypeFilterState] = useState(() => pageState.typeFilter);
          const [extFilter, setExtFilterState] = useState(() => pageState.extFilter);
          const [statusFilter, setStatusFilterState] = useState(() => pageState.statusFilter);
          const [onlyPresent, setOnlyPresentState] = useState(() => Boolean(pageState.onlyPresent));
          const [favoriteFilter, setFavoriteFilterState] = useState(() => pageState.favoriteFilter || null);
          const [favoriteFolders, setFavoriteFolders] = useState([]);
          const [favoriting, setFavoriting] = useState(false);
          const [workspace, setWorkspaceState] = useState(() => pageState.workspace);
          const [sortBy, setSortByState] = useState(() => pageState.sortBy);
          const [sortDir, setSortDirState] = useState(() => (
            pageState.sortDir === 'asc' || pageState.sortDir === 'desc'
              ? pageState.sortDir
              : (pageState.sortBy === 'name' ? 'asc' : 'desc')
          ));
          const [selected, setSelectedState] = useState(() => new Set(pageState.selected));
          const [dialogOpen, setDialogOpen] = useState(false);
          const [organizeMove, setOrganizeMoveState] = useState(() => Boolean(pageState.organizeMove));
          const [exportDialogOpen, setExportDialogOpen] = useState(false);
          const [exportDestination, setExportDestinationState] = useState(() => pageState.exportDestination || t('defaultExportDestination'));
          const [exportPicking, setExportPicking] = useState(false);
          const [exporting, setExporting] = useState(false);
          const [exportError, setExportError] = useState('');
          const [folderDialog, setFolderDialog] = useState(null);
          const [folderName, setFolderName] = useState('');
          const [folderError, setFolderError] = useState('');
          const [folderBusy, setFolderBusy] = useState(false);
          const [autoRule, setAutoRuleState] = useState(() => {
            const normalize = (candidate) => {
              if (!candidate || typeof candidate !== 'object') return null;
              if (!Array.isArray(candidate.patterns) || typeof candidate.destination !== 'string') return null;
              return {
                enabled: candidate.enabled === true,
                patterns: candidate.patterns.filter((item) => typeof item === 'string'),
                destination: candidate.destination,
                move: candidate.move === true,
              };
            };
            const current = normalize(pageState.autoRule);
            if (current) return current;
            const loaded = readStoredAutoRule();
            pageState.autoRule = loaded;
            return loaded;
          });
          const [autoEnabled, setAutoEnabled] = useState(false);
          const [autoPatternsDraft, setAutoPatternsDraft] = useState('');
          const [autoDestinationDraft, setAutoDestinationDraft] = useState('');
          const [autoMoveDraft, setAutoMoveDraft] = useState(false);
          const [autoPreview, setAutoPreview] = useState(null);
          const [autoPreviewLoading, setAutoPreviewLoading] = useState(false);
          const [autoPicking, setAutoPicking] = useState(false);
          const [autoRunning, setAutoRunning] = useState(false);
          const [destination, setDestinationState] = useState(() => (
            pageState.destinationTouched && pageState.destination ? pageState.destination : t('defaultDestination')
          ));
          const [destinationTouched, setDestinationTouchedState] = useState(() => pageState.destinationTouched);
          const [picking, setPicking] = useState(false);
          const [organizing, setOrganizing] = useState(false);
          const [organizeError, setOrganizeError] = useState('');
          const [pendingKeys, setPendingKeys] = useState(() => new Set());
          const [previewPath, setPreviewPathState] = useState(() => pageState.previewPath);
          const [previewData, setPreviewData] = useState(null);
          const [previewLoading, setPreviewLoading] = useState(false);
          const [previewError, setPreviewError] = useState('');
          const [previewAttempt, setPreviewAttempt] = useState(0);
          const [narrowWorkspace, setNarrowWorkspace] = useState(false);
          const [hiddenPatterns, setHiddenPatternsState] = useState(() => {
            if (Array.isArray(pageState.hiddenPatterns)) return pageState.hiddenPatterns;
            const stored = readStoredHiddenRules();
            pageState.hiddenPatterns = stored;
            return stored;
          });
          const [hiddenPaths, setHiddenPaths] = useState(() => new Set(pageState.hiddenPaths));
          const [hiddenReady, setHiddenReady] = useState(false);
          const [hiddenResolvedFor, setHiddenResolvedFor] = useState('');
          const [settingsOpen, setSettingsOpen] = useState(false);
          const [hiddenDraft, setHiddenDraft] = useState('');
          const [refreshDraftValue, setRefreshDraftValue] = useState('');
          const [refreshDraftUnit, setRefreshDraftUnit] = useState('minutes');
          const [refreshInterval, setRefreshIntervalState] = useState(() => {
            const current = pageState.refreshInterval;
            if (current && REFRESH_UNITS[current.unit] && Number.isInteger(current.value)) return current;
            const loaded = readStoredRefreshInterval();
            pageState.refreshInterval = loaded;
            return loaded;
          });
          const [settingsError, setSettingsError] = useState('');
          const [lastOperation, setLastOperation] = useState(null);
          const [undoing, setUndoing] = useState(false);
          const [marking, setMarking] = useState(false);
          const [toast, setToast] = useState(null);
          const aliveRef = useRef(true);
          const pollRef = useRef(null);
          const pollBusyRef = useRef(false);
          const pollStatusRef = useRef(null);
          const toastRef = useRef(null);
          const dialogOpenerRef = useRef(null);
          const settingsOpenerRef = useRef(null);
          const exportOpenerRef = useRef(null);
          const folderOpenerRef = useRef(null);
          const favoriteBusyRef = useRef(false);
          const autoBusyRef = useRef(false);
          const autoAttemptRef = useRef(null);
          const pageRef = useRef(null);
          const workspaceRef = useRef(null);
          const scrollRestoredRef = useRef(false);
          const previewOpenerRef = useRef(null);
          const previewWasOpenRef = useRef(false);
          const localeTag = (() => {
            let active = 'en';
            try { active = String(locale?.getLocale?.().active ?? 'en'); } catch {}
            return active.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
          })();

          const setQuery = (value) => { setQueryState(value); pageState.query = value; };
          const setTypeFilter = (value) => { setTypeFilterState(value); pageState.typeFilter = value; };
          const setExtFilter = (value) => { setExtFilterState(value); pageState.extFilter = value; };
          const setStatusFilter = (value) => { setStatusFilterState(value); pageState.statusFilter = value; };
          const setOnlyPresent = (value) => { setOnlyPresentState(value); pageState.onlyPresent = value; };
          const setFavoriteFilter = (value) => { setFavoriteFilterState(value); pageState.favoriteFilter = value; };
          const setWorkspace = (value) => { setWorkspaceState(value); pageState.workspace = value; };
          const setOrganizeMove = (value) => { setOrganizeMoveState(value); pageState.organizeMove = value; };
          const setExportDestination = (value) => { setExportDestinationState(value); pageState.exportDestination = value; };
          const setAutoRule = (value) => { setAutoRuleState(value); pageState.autoRule = value; };
          const setSortBy = (value) => { setSortByState(value); pageState.sortBy = value; };
          const setSortDir = (value) => { setSortDirState(value); pageState.sortDir = value; };
          const setHiddenPatterns = (value) => { setHiddenPatternsState(value); pageState.hiddenPatterns = value; };
          const setRefreshInterval = (value) => { setRefreshIntervalState(value); pageState.refreshInterval = value; };
          const refreshIntervalMs = refreshInterval.value * (REFRESH_UNITS[refreshInterval.unit]?.ms || REFRESH_UNITS.minutes.ms);
          const setPreviewPath = (value) => { setPreviewPathState(value); pageState.previewPath = value; };
          const setDestination = (value) => { setDestinationState(value); pageState.destination = value; };
          const setDestinationTouched = (value) => { setDestinationTouchedState(value); pageState.destinationTouched = value; };
          const setSelected = (valueOrUpdater) => {
            setSelectedState((previous) => {
              const next = typeof valueOrUpdater === 'function' ? valueOrUpdater(previous) : valueOrUpdater;
              const resolved = next instanceof Set ? next : new Set(next ?? []);
              pageState.selected = new Set(resolved);
              return resolved;
            });
          };

          const dismissToast = () => {
            if (toastRef.current) { clearTimeout(toastRef.current); toastRef.current = null; }
            setToast(null);
          };
          const showToast = (kind, message, action, persistent = false) => {
            if (toastRef.current) clearTimeout(toastRef.current);
            setToast({ kind, message, action });
            toastRef.current = null;
            if (persistent) return;
            toastRef.current = setTimeout(() => {
              toastRef.current = null;
              setToast(null);
            }, 8000);
          };

          const applySnapshot = (snapshot, requestEpoch) => {
            setProgress({
              running: Boolean(snapshot.running),
              done: Number(snapshot.done) || 0,
              total: Number(snapshot.total) || 0,
              error: snapshot.error ?? null,
            });
            const stateIsCurrent = requestEpoch === undefined || requestEpoch === stateMutationEpoch;
            if (stateIsCurrent) {
              if (snapshot.data) setData(snapshot.data);
              if (Array.isArray(snapshot.favoriteFolders)) setFavoriteFolders(snapshot.favoriteFolders);
              if (Object.prototype.hasOwnProperty.call(snapshot, 'lastOperation')) setLastOperation(snapshot.lastOperation ?? null);
            }
            if (snapshot.error && !snapshot.running) setError(t('scanFailed') + ': ' + String(snapshot.error));
            else if (!snapshot.running) setError('');
            if (snapshot.running) schedulePoll();
            else {
              setLoading(false);
              if (!stateIsCurrent) schedulePoll();
            }
          };

          const pollStatus = async () => {
            if (pollBusyRef.current) return;
            pollBusyRef.current = true;
            try {
              const requestEpoch = stateMutationEpoch;
              const snapshot = await call('status', {});
              if (!aliveRef.current) return;
              applySnapshot(snapshot, requestEpoch);
              if (!snapshot.running) setLoading(false);
              if (snapshot.dirty && !snapshot.running) void refresh(false);
            } catch (err) {
              if (!aliveRef.current) return;
              setLoading(false);
              setProgress((previous) => ({ ...previous, running: false }));
              setError(translateError(t, err));
            } finally {
              pollBusyRef.current = false;
            }
          };
          pollStatusRef.current = pollStatus;

          const schedulePoll = () => {
            if (!aliveRef.current) return;
            if (pollRef.current) clearTimeout(pollRef.current);
            pollRef.current = setTimeout(() => { pollRef.current = null; void pollStatus(); }, 550);
          };

          const refresh = async (force) => {
            if (pollRef.current) { clearTimeout(pollRef.current); pollRef.current = null; }
            setError('');
            setOrganizeError('');
            if (!data) setLoading(true);
            try {
              const requestEpoch = stateMutationEpoch;
              const snapshot = await call('scan', { refresh: Boolean(force) });
              if (!aliveRef.current) return;
              applySnapshot(snapshot, requestEpoch);
            } catch (err) {
              if (!aliveRef.current) return;
              setLoading(false);
              setProgress((previous) => ({ ...previous, running: false }));
              setError(translateError(t, err));
            }
          };

          useEffect(() => {
            aliveRef.current = true;
            void refresh(false);
            return () => {
              aliveRef.current = false;
              if (pollRef.current) clearTimeout(pollRef.current);
              if (toastRef.current) clearTimeout(toastRef.current);
            };
          }, []);

          useEffect(() => {
            const heartbeat = setInterval(() => {
              if (!aliveRef.current || pollBusyRef.current) return;
              if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
              void pollStatusRef.current?.();
            }, refreshIntervalMs);
            return () => clearInterval(heartbeat);
          }, [refreshIntervalMs]);

          const hiddenSignature = hiddenPatterns.join('\n');
          useEffect(() => {
            if (!data) {
              setHiddenReady(false);
              return undefined;
            }
            if (hiddenPatterns.length === 0) {
              if (pageState.hiddenPaths.size > 0) pageState.hiddenPaths = new Set();
              setHiddenPaths((previous) => (previous.size === 0 ? previous : new Set()));
              setHiddenReady(true);
              setHiddenResolvedFor(hiddenSignature);
              return undefined;
            }
            let cancelled = false;
            setHiddenReady(false);
            call('hidden', { patterns: hiddenPatterns }).then((result) => {
              if (cancelled) return;
              const next = new Set(Array.isArray(result.paths) ? result.paths : []);
              pageState.hiddenPaths = next;
              setHiddenPaths(next);
              setHiddenReady(true);
              setHiddenResolvedFor(hiddenSignature);
            }).catch((err) => {
              if (cancelled) return;
              const next = new Set();
              pageState.hiddenPaths = next;
              setHiddenPaths(next);
              setHiddenReady(true);
              setHiddenResolvedFor(hiddenSignature);
              showToast('error', translateError(t, err));
            });
            return () => { cancelled = true; };
          }, [data, hiddenPatterns]);

          useEffect(() => {
            if (!data || !hiddenReady || hiddenResolvedFor !== hiddenSignature || !autoRule.enabled || autoRule.patterns.length === 0 || autoBusyRef.current) return undefined;
            let cancelled = false;
            call('hidden', { patterns: autoRule.patterns }).then((result) => {
              if (cancelled) return;
              const matched = new Set(Array.isArray(result.paths) ? result.paths : []);
              const candidates = data.files.filter((file) => (
                matched.has(file.path) && !hiddenPaths.has(file.path) && fileStatusOf(file) === 'unorganized'
              ));
              if (candidates.length === 0) return;
              const key = candidates.map((file) => file.path).sort().join('|');
              if (autoAttemptRef.current === key) return;
              autoAttemptRef.current = key;
              void runAutoArchive(candidates);
            }).catch(() => {});
            return () => { cancelled = true; };
          }, [data, hiddenReady, hiddenResolvedFor, hiddenSignature, hiddenPaths, autoRule]);

          useEffect(() => {
            if (!previewPath || !hiddenPaths.has(previewPath)) return;
            setPreviewPath(null);
            setPreviewData(null);
            setPreviewError('');
            setPreviewLoading(false);
          }, [hiddenPaths, previewPath]);

          useEffect(() => {
            const element = workspaceRef.current;
            if (!element) return undefined;
            const update = () => {
              const width = element.getBoundingClientRect().width;
              if (width > 0) setNarrowWorkspace(width < PREVIEW_GRID_MIN_WIDTH);
            };
            update();
            if (typeof ResizeObserver === 'function') {
              const observer = new ResizeObserver(update);
              observer.observe(element);
              return () => observer.disconnect();
            }
            window.addEventListener('resize', update);
            return () => window.removeEventListener('resize', update);
          }, []);

          useEffect(() => {
            if (!destinationTouched) setDestination(t('defaultDestination'));
          }, [localeTag]);

          useEffect(() => {
            if (!data) return;
            const existing = new Set(data.files.map((file) => file.path));
            setSelected((previous) => {
              let changed = false;
              const next = new Set();
              for (const filePath of previous) {
                if (existing.has(filePath)) next.add(filePath);
                else changed = true;
              }
              return changed ? next : previous;
            });
            if (workspace && !data.workspaces.some((item) => item.path === workspace)) setWorkspace(null);
            if (previewPath && !data.files.some((file) => file.path === previewPath)) {
              setPreviewPath(null);
              setPreviewData(null);
              setPreviewError('');
              setPreviewLoading(false);
            }
          }, [data]);

          useEffect(() => {
            if (!data || scrollRestoredRef.current) return;
            scrollRestoredRef.current = true;
            if (pageRef.current && pageState.scrollTop > 0) pageRef.current.scrollTop = pageState.scrollTop;
          }, [data]);

          const previewFile = useMemo(() => {
            if (!data || !previewPath) return null;
            return data.files.find((file) => file.path === previewPath) ?? null;
          }, [data, previewPath]);
          const previewOpen = Boolean(previewFile);
          const previewSignature = previewFile ? `${previewFile.path}\u0000${previewFile.mtimeMs}\u0000${previewFile.size}` : '';

          useEffect(() => {
            if (!previewFile) {
              setPreviewLoading(false);
              setPreviewData(null);
              setPreviewError('');
              return undefined;
            }
            let cancelled = false;
            setPreviewLoading(true);
            setPreviewError('');
            setPreviewData(null);
            call('read', { path: previewFile.path }).then((result) => {
              if (cancelled) return;
              setPreviewData(result);
              setPreviewLoading(false);
            }).catch((err) => {
              if (cancelled) return;
              setPreviewError(translateError(t, err));
              setPreviewLoading(false);
            });
            return () => { cancelled = true; };
          }, [previewSignature, previewAttempt]);

          useEffect(() => {
            if (previewOpen) {
              previewWasOpenRef.current = true;
              return;
            }
            if (!previewWasOpenRef.current) return;
            previewWasOpenRef.current = false;
            const target = previewOpenerRef.current;
            previewOpenerRef.current = null;
            try {
              if (target && target.isConnected && !target.disabled) target.focus?.();
            } catch {}
          }, [previewOpen]);

          const effectiveFiles = useMemo(() => (
            data ? data.files.filter((file) => !hiddenPaths.has(file.path)) : []
          ), [data, hiddenPaths]);
          const hiddenCount = data ? data.files.length - effectiveFiles.length : 0;
          const effectiveStats = useMemo(() => {
            let totalBytes = 0;
            const sessions = new Set();
            const workspaces = new Set();
            for (const file of effectiveFiles) {
              totalBytes += file.size;
              sessions.add(file.sessionId);
              workspaces.add(file.workspace);
            }
            return {
              totalFiles: effectiveFiles.length,
              totalBytes,
              sessions: sessions.size,
              workspaces: workspaces.size,
            };
          }, [effectiveFiles]);
          const workspaceChips = useMemo(() => {
            if (!data) return [];
            const groups = new Map();
            for (const file of effectiveFiles) {
              let entry = groups.get(file.workspace);
              if (!entry) {
                entry = { path: file.workspace, name: file.workspaceName, count: 0 };
                groups.set(file.workspace, entry);
              }
              entry.count += 1;
            }
            return [...groups.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
          }, [data, effectiveFiles]);
          useEffect(() => {
            if (!data || !workspace) return;
            if (!workspaceChips.some((item) => item.path === workspace)) setWorkspace(null);
          }, [workspaceChips, workspace, data]);

          const scopeFiles = useMemo(() => {
            if (!data) return [];
            return workspace ? effectiveFiles.filter((file) => file.workspace === workspace) : effectiveFiles;
          }, [data, effectiveFiles, workspace]);

          const favoriteCounts = useMemo(() => {
            const counts = { all: 0, unfiled: 0 };
            for (const file of scopeFiles) {
              if (!file.favorite) continue;
              counts.all += 1;
              const id = favoriteFolderIdOf(file, favoriteFolders);
              if (id) counts[id] = (counts[id] || 0) + 1;
              else counts.unfiled += 1;
            }
            return counts;
          }, [scopeFiles, favoriteFolders]);
          useEffect(() => {
            if (!data) return;
            if (favoriteFilter && favoriteFilter !== 'all' && favoriteFilter !== 'unfiled'
              && !favoriteFolders.some((folder) => folder.id === favoriteFilter)) {
              setFavoriteFilter(null);
            }
          }, [data, favoriteFolders, favoriteFilter]);

          const typeCounts = useMemo(() => {
            const counts = { all: scopeFiles.length, doc: 0, sheet: 0, image: 0, code: 0, other: 0 };
            for (const file of scopeFiles) counts[file.type] += 1;
            return counts;
          }, [scopeFiles]);

          const statusCounts = useMemo(() => {
            const counts = { active: 0, unorganized: 0, organized: 0, ignored: 0, all: scopeFiles.length };
            for (const file of scopeFiles) {
              const status = fileStatusOf(file);
              if (status === 'ignored') {
                counts.ignored += 1;
              } else {
                counts.active += 1;
                counts[status] += 1;
              }
            }
            return counts;
          }, [scopeFiles]);

          const presentCount = useMemo(() => (
            scopeFiles.filter((file) => Array.isArray(file.ops) && file.ops.includes('present')).length
          ), [scopeFiles]);

          const extCounts = useMemo(() => {
            const counts = new Map();
            for (const file of scopeFiles) {
              const key = String(file.ext || '').toLowerCase() || '__none__';
              counts.set(key, (counts.get(key) || 0) + 1);
            }
            return counts;
          }, [scopeFiles]);
          const extOptions = useMemo(() => (
            [...extCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          ), [extCounts]);
          useEffect(() => {
            if (!data) return;
            if (extFilter !== 'all' && !extCounts.has(extFilter)) setExtFilter('all');
          }, [data, extCounts, extFilter]);

          const visibleFiles = useMemo(() => {
            if (!data) return [];
            const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
            const filtered = scopeFiles.filter((file) => {
              if (favoriteFilter === 'all' && !file.favorite) return false;
              if (favoriteFilter === 'unfiled' && (!file.favorite || favoriteFolderIdOf(file, favoriteFolders))) return false;
              if (favoriteFilter && favoriteFilter !== 'all' && favoriteFilter !== 'unfiled'
                && (!file.favorite || favoriteFolderIdOf(file, favoriteFolders) !== favoriteFilter)) return false;
              if (onlyPresent && !(Array.isArray(file.ops) && file.ops.includes('present'))) return false;
              if (statusFilter !== 'all') {
                const status = fileStatusOf(file);
                if (statusFilter === 'active') {
                  if (status === 'ignored') return false;
                } else if (status !== statusFilter) {
                  return false;
                }
              }
              if (typeFilter !== 'all' && file.type !== typeFilter) return false;
              if (extFilter !== 'all') {
                const extKey = String(file.ext || '').toLowerCase() || '__none__';
                if (extKey !== extFilter) return false;
              }
              if (tokens.length === 0) return true;
              const haystack = [file.name, file.path, file.relativePath, file.workspaceName, file.sessionTitle, file.description].join('\n').toLowerCase();
              return tokens.every((token) => haystack.includes(token));
            });
            const sorted = [...filtered];
            const direction = sortDir === 'asc' ? 1 : -1;
            if (sortBy === 'name') sorted.sort((a, b) => direction * a.name.localeCompare(b.name, localeTag) || b.mtimeMs - a.mtimeMs);
            else if (sortBy === 'size') sorted.sort((a, b) => direction * (a.size - b.size) || b.mtimeMs - a.mtimeMs);
            else sorted.sort((a, b) => direction * (a.mtimeMs - b.mtimeMs) || direction * (a.sourceTime - b.sourceTime));
            return sorted;
          }, [data, scopeFiles, favoriteFilter, favoriteFolders, onlyPresent, statusFilter, typeFilter, extFilter, query, sortBy, sortDir, localeTag]);

          const visiblePaths = useMemo(() => visibleFiles.map((file) => file.path), [visibleFiles]);
          const selectedCount = selected.size;
          const selectedVisibleCount = visiblePaths.reduce((sum, filePath) => sum + (selected.has(filePath) ? 1 : 0), 0);
          const hiddenSelectedCount = selectedCount - selectedVisibleCount;
          const allVisibleSelected = visiblePaths.length > 0 && selectedVisibleCount === visiblePaths.length;
          const someVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;
          const selectedBytes = useMemo(() => {
            if (!data) return 0;
            let total = 0;
            for (const file of data.files) if (selected.has(file.path)) total += file.size;
            return total;
          }, [data, selected]);

          const toggleOne = (filePath) => {
            setSelected((previous) => {
              const next = new Set(previous);
              if (next.has(filePath)) next.delete(filePath);
              else next.add(filePath);
              return next;
            });
          };
          const toggleAllVisible = () => {
            setSelected((previous) => {
              const next = new Set(previous);
              if (allVisibleSelected) for (const filePath of visiblePaths) next.delete(filePath);
              else for (const filePath of visiblePaths) next.add(filePath);
              return next;
            });
          };
          const clearFilters = () => {
            setQuery('');
            setTypeFilter('all');
            setExtFilter('all');
            setStatusFilter('active');
            setOnlyPresent(false);
            setFavoriteFilter(null);
            setWorkspace(null);
          };
          const sortByHeader = (key) => {
            if (sortBy === key) {
              setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
            } else {
              setSortBy(key);
              setSortDir(key === 'name' ? 'asc' : 'desc');
            }
          };
          const openSettings = (opener) => {
            settingsOpenerRef.current = opener ?? (typeof document !== 'undefined' ? document.activeElement : null);
            setHiddenDraft(hiddenPatterns.join('\n'));
            setRefreshDraftValue(String(refreshInterval.value));
            setRefreshDraftUnit(refreshInterval.unit);
            setAutoEnabled(autoRule.enabled);
            setAutoPatternsDraft(autoRule.patterns.join('\n'));
            setAutoDestinationDraft(autoRule.destination || t('defaultDestination'));
            setAutoMoveDraft(autoRule.move);
            setAutoPreview(null);
            setSettingsError('');
            setSettingsOpen(true);
          };
          const closeSettings = () => {
            setSettingsOpen(false);
            setSettingsError('');
          };
          const saveSettings = () => {
            const unit = REFRESH_UNITS[refreshDraftUnit] ? refreshDraftUnit : 'minutes';
            const range = REFRESH_UNITS[unit];
            const value = Number(refreshDraftValue);
            if (!Number.isInteger(value) || value < range.min || value > range.max) {
              setSettingsError(t('settingsRefreshInvalid', { min: range.min, max: range.max }));
              return;
            }
            const interval = { value, unit };
            const patterns = parseHiddenRules(hiddenDraft);
            if (patterns.length > 100) {
              setSettingsError(t('hiddenRulesTooMany'));
              return;
            }
            const autoPatterns = parseHiddenRules(autoPatternsDraft);
            if (autoPatterns.length > 100) {
              setSettingsError(t('hiddenRulesTooMany'));
              return;
            }
            const autoDestination = autoDestinationDraft.trim();
            if (autoEnabled && autoPatterns.length === 0) {
              setSettingsError(t('autoArchiveNeedsPattern'));
              return;
            }
            if (autoEnabled && !autoDestination) {
              setSettingsError(t('autoArchiveNeedsDestination'));
              return;
            }
            const destinationIsAbsolute = autoDestination === '~' || autoDestination.startsWith('~/')
              || autoDestination.startsWith('/') || /^[A-Za-z]:[\\/]/.test(autoDestination);
            if (autoEnabled && !destinationIsAbsolute) {
              setSettingsError(t('autoArchiveBadDestination'));
              return;
            }
            const nextAutoRule = {
              enabled: autoEnabled,
              patterns: autoPatterns,
              destination: autoDestination,
              move: autoMoveDraft,
            };
            const hiddenStored = writeStoredHiddenRules(patterns);
            const intervalStored = writeStoredRefreshInterval(interval);
            const autoStored = writeStoredAutoRule(nextAutoRule);
            setHiddenPatterns(patterns);
            setRefreshInterval(interval);
            setAutoRule(nextAutoRule);
            autoAttemptRef.current = null;
            if (!hiddenStored || !intervalStored || !autoStored) {
              setSettingsError(t('settingsStorageFailed'));
              return;
            }
            closeSettings();
          };

          const openFile = async (file, action) => {
            const operation = action === 'open' ? 'open' : 'reveal';
            const key = `${operation}:${file.path}`;
            setPendingKeys((previous) => new Set(previous).add(key));
            try {
              await call('reveal', { path: file.path, action });
            } catch (err) {
              showToast('error', translateError(t, err));
            } finally {
              setPendingKeys((previous) => {
                if (!previous.has(key)) return previous;
                const next = new Set(previous);
                next.delete(key);
                return next;
              });
            }
          };
          const selectPreview = (file, opener) => {
            if (!previewOpen) {
              previewOpenerRef.current = opener ?? (typeof document !== 'undefined' ? document.activeElement : null);
            }
            setPreviewData(null);
            setPreviewError('');
            if (previewPath !== file.path) setPreviewPath(file.path);
            setPreviewAttempt((value) => value + 1);
          };
          const closePreview = () => {
            setPreviewPath(null);
            setPreviewData(null);
            setPreviewError('');
            setPreviewLoading(false);
          };
          const jumpToConversation = (file) => {
            if (!uiWorkspace || typeof uiWorkspace.openSession !== 'function') {
              publishPreviewFeedback(t('jumpFailed'));
              return;
            }
            const target = file.conversationSessionId || file.sessionId;
            try {
              uiWorkspace.openSession(target);
            } catch {
              // Never fall back to the OS file opener from the conversation
              // action; that made an unavailable conversation look like a
              // successful jump and launched an external app instead.
              publishPreviewFeedback(t('jumpFailed'));
            }
          };
          const copyText = async (text, successKey) => {
            try {
              await navigator.clipboard.writeText(text);
              showToast('success', t(successKey));
            } catch (err) {
              try {
                const area = document.createElement('textarea');
                area.value = text;
                area.setAttribute('readonly', '');
                area.style.position = 'fixed';
                area.style.opacity = '0';
                document.body.appendChild(area);
                area.select();
                const ok = document.execCommand('copy');
                area.remove();
                if (ok) showToast('success', t(successKey));
                else showToast('error', t('copyFailed'));
              } catch {
                showToast('error', t('copyFailed'));
              }
            }
          };
          const pickFolder = async () => {
            if (!uiWorkspace || typeof uiWorkspace.pickDirectory !== 'function') {
              showToast('error', t('pickerUnavailable'));
              return;
            }
            setPicking(true);
            try {
              const picked = await uiWorkspace.pickDirectory();
              if (picked) {
                setDestination(String(picked));
                setDestinationTouched(true);
              }
            } catch (err) {
              showToast('error', t('pickerUnavailable'));
            } finally {
              setPicking(false);
            }
          };
          const openOrganize = (opener) => {
            if (selected.size === 0) return;
            dialogOpenerRef.current = opener ?? document.activeElement;
            setOrganizeError('');
            setDialogOpen(true);
          };
          const applyStatusUpdates = (updates) => {
            if (!Array.isArray(updates) || updates.length === 0) return;
            const byPath = new Map(updates.map((update) => [update.path, update]));
            setData((previous) => {
              if (!previous) return previous;
              let changed = false;
              const files = previous.files.map((file) => {
                const update = byPath.get(file.path);
                if (!update) return file;
                changed = true;
                return {
                  ...file,
                  status: update.status,
                  ignored: Boolean(update.ignored),
                  organized: Boolean(update.organized),
                  organizedAt: update.organizedAt ?? null,
                  archivedPath: update.archivedPath ?? null,
                  favorite: Boolean(update.favorite),
                  favoriteFolderId: update.favoriteFolderId ?? null,
                  favoriteAddedAt: update.favoriteAddedAt ?? null,
                };
              });
              return changed ? { ...previous, files } : previous;
            });
          };
          const applyFavoriteResponse = (result) => {
            if (Array.isArray(result.updates)) applyStatusUpdates(result.updates);
            if (Array.isArray(result.favoriteFolders)) setFavoriteFolders(result.favoriteFolders);
          };
          const activeFavoriteFolderId = favoriteFilter && favoriteFilter !== 'all' && favoriteFilter !== 'unfiled'
            && favoriteFolders.some((folder) => folder.id === favoriteFilter)
            ? favoriteFilter
            : null;
          const beginFavoriteAction = () => {
            if (favoriteBusyRef.current) return false;
            favoriteBusyRef.current = true;
            setFavoriting(true);
            return true;
          };
          const endFavoriteAction = () => {
            favoriteBusyRef.current = false;
            setFavoriting(false);
          };
          const toggleFavoriteFile = async (file) => {
            if (!data || !file || !beginFavoriteAction()) return;
            const key = `favorite:${file.path}`;
            setPendingKeys((previous) => new Set(previous).add(key));
            try {
              const body = { paths: [file.path], favorite: !file.favorite };
              if (!file.favorite && activeFavoriteFolderId) body.folderId = activeFavoriteFolderId;
              const result = await call('favorite', body);
              applyFavoriteResponse(result);
              if (result.statePersisted === false) showToast('error', t('statePersistFailed'));
            } catch (err) {
              showToast('error', translateError(t, err));
            } finally {
              setPendingKeys((previous) => {
                if (!previous.has(key)) return previous;
                const next = new Set(previous);
                next.delete(key);
                return next;
              });
              endFavoriteAction();
            }
          };
          const moveFavoriteFile = async (file, folderId) => {
            if (!data || !file || !file.favorite || !beginFavoriteAction()) return;
            const key = `favorite:${file.path}`;
            setPendingKeys((previous) => new Set(previous).add(key));
            try {
              const result = await call('favorite', { paths: [file.path], favorite: true, folderId: folderId ?? null });
              applyFavoriteResponse(result);
              const message = t('favoriteMoved', { count: 1 });
              showToast(result.statePersisted === false ? 'error' : 'success',
                result.statePersisted === false ? `${message} ${t('statePersistFailed')}` : message);
            } catch (err) {
              showToast('error', translateError(t, err));
            } finally {
              setPendingKeys((previous) => {
                if (!previous.has(key)) return previous;
                const next = new Set(previous);
                next.delete(key);
                return next;
              });
              endFavoriteAction();
            }
          };
          const favoriteSelected = async () => {
            if (!data || selected.size === 0) return;
            const changedCount = data.files.filter((file) => selected.has(file.path) && (
              !file.favorite || Boolean(activeFavoriteFolderId && favoriteFolderIdOf(file, favoriteFolders) !== activeFavoriteFolderId)
            )).length;
            if (changedCount === 0) {
              showToast('success', t('favoriteUnchanged'));
              return;
            }
            if (!beginFavoriteAction()) return;
            try {
              const body = { paths: [...selected], favorite: true };
              if (activeFavoriteFolderId) body.folderId = activeFavoriteFolderId;
              const result = await call('favorite', body);
              applyFavoriteResponse(result);
              const message = t(activeFavoriteFolderId ? 'favoriteMoved' : 'favoriteAdded', { count: changedCount });
              showToast(result.statePersisted === false ? 'error' : 'success',
                result.statePersisted === false ? `${message} ${t('statePersistFailed')}` : message);
            } catch (err) {
              showToast('error', translateError(t, err));
            } finally {
              endFavoriteAction();
            }
          };
          const unfavoriteSelected = async () => {
            if (!data || selected.size === 0) return;
            const count = data.files.filter((file) => selected.has(file.path) && file.favorite).length;
            if (count === 0) return;
            if (!beginFavoriteAction()) return;
            try {
              const result = await call('favorite', { paths: [...selected], favorite: false });
              applyFavoriteResponse(result);
              const message = t('favoriteRemoved', { count });
              showToast(result.statePersisted === false ? 'error' : 'success',
                result.statePersisted === false ? `${message} ${t('statePersistFailed')}` : message);
            } catch (err) {
              showToast('error', translateError(t, err));
            } finally {
              endFavoriteAction();
            }
          };
          const openFolderDialog = (mode, folder, opener) => {
            if (favoriteBusyRef.current) return;
            folderOpenerRef.current = opener ?? (typeof document !== 'undefined' ? document.activeElement : null);
            setFolderName(folder?.name ?? '');
            setFolderError('');
            setFolderDialog({ mode, folder: folder ?? null });
          };
          const closeFolderDialog = () => {
            if (folderBusy) return;
            setFolderDialog(null);
            setFolderName('');
            setFolderError('');
          };
          const submitFolderDialog = async () => {
            if (!folderDialog || folderBusy) return;
            const mode = folderDialog.mode;
            const name = folderName.trim();
            if (mode !== 'delete' && (!name || name.length > 40)) {
              setFolderError(t('folderNameRequired', { max: 40 }));
              return;
            }
            if (!beginFavoriteAction()) return;
            setFolderBusy(true);
            setFolderError('');
            try {
              const body = mode === 'create'
                ? { action: 'create', name }
                : { action: mode, id: folderDialog.folder?.id, ...(mode === 'rename' ? { name } : {}) };
              const result = await call('favorite-folder', body);
              if (Array.isArray(result.favoriteFolders)) setFavoriteFolders(result.favoriteFolders);
              if (Array.isArray(result.updates)) applyStatusUpdates(result.updates);
              if (mode === 'create' && result.folder?.id) setFavoriteFilter(result.folder.id);
              if (mode === 'delete') setFavoriteFilter('unfiled');
              setFolderDialog(null);
              setFolderName('');
              const message = mode === 'create'
                ? t('folderCreated', { name: result.folder?.name ?? name })
                : mode === 'rename'
                  ? t('folderRenamed', { name: result.folder?.name ?? name })
                  : t('folderDeleted');
              showToast(result.statePersisted === false ? 'error' : 'success',
                result.statePersisted === false ? `${message} ${t('statePersistFailed')}` : message);
            } catch (err) {
              setFolderError(translateError(t, err));
            } finally {
              setFolderBusy(false);
              endFavoriteAction();
            }
          };
          const toggleIgnoredSelected = async () => {
            if (!data || selected.size === 0 || marking) return;
            const selectedFiles = data.files.filter((file) => selected.has(file.path));
            if (selectedFiles.length === 0) return;
            const allIgnored = selectedFiles.every((file) => fileStatusOf(file) === 'ignored');
            const ignored = !allIgnored;
            setMarking(true);
            try {
              const result = await call('mark', { paths: [...selected], ignored });
              applyStatusUpdates(result.updates);
              const changed = new Set((result.updates || []).map((update) => update.path));
              setSelected((previous) => {
                if (previous.size === 0) return previous;
                const next = new Set(previous);
                for (const filePath of changed) next.delete(filePath);
                return next.size === previous.size ? previous : next;
              });
              if (result.lastOperation !== undefined) setLastOperation(result.lastOperation ?? null);
              if (result.statePersisted === false) showToast('error', t('statePersistFailed'));
            } catch (err) {
              showToast('error', translateError(t, err));
            } finally {
              setMarking(false);
            }
          };
          const undoOperation = async (operationId) => {
            if (undoing) return;
            setUndoing(true);
            try {
              const result = await call('undo', operationId ? { operationId } : {});
              if (result.lastOperation !== undefined) setLastOperation(result.lastOperation ?? null);
              const restored = Array.isArray(result.restored) ? result.restored.length : 0;
              const removed = Array.isArray(result.removed) ? result.removed.length : 0;
              let message = t('undoSuccess', { restored, removed });
              if (result.failed?.length) message += ' ' + t('undoPartial', { count: result.failed.length });
              if (result.statePersisted === false) message += ' ' + t('statePersistFailed');
              if (result.auto) {
                const disabled = { ...autoRule, enabled: false };
                setAutoRule(disabled);
                autoAttemptRef.current = null;
                if (!writeStoredAutoRule(disabled)) message += ' ' + t('settingsStorageFailed');
                message += ' ' + t('autoArchiveDisabledAfterUndo');
              }
              showToast(result.failed?.length ? 'error' : 'success', message);
              await refresh(true);
            } catch (err) {
              showToast('error', translateError(t, err));
            } finally {
              setUndoing(false);
            }
          };
          const openExport = (opener) => {
            if (selected.size === 0) return;
            exportOpenerRef.current = opener ?? (typeof document !== 'undefined' ? document.activeElement : null);
            setExportError('');
            setExportDialogOpen(true);
          };
          const pickExportFolder = async () => {
            if (!uiWorkspace || typeof uiWorkspace.pickDirectory !== 'function') {
              showToast('error', t('pickerUnavailable'));
              return;
            }
            setExportPicking(true);
            try {
              const picked = await uiWorkspace.pickDirectory();
              if (picked) setExportDestination(String(picked));
            } catch {
              showToast('error', t('pickerUnavailable'));
            } finally {
              setExportPicking(false);
            }
          };
          const confirmExport = async () => {
            if (exporting || selected.size === 0) return;
            setExporting(true);
            setExportError('');
            try {
              const result = await call('export', {
                paths: [...selected],
                destination: exportDestination,
                locale: localeTag.startsWith('zh') ? 'zh' : 'en',
              });
              const parts = [t('exportSuccess', {
                sessions: result.exportCount,
                files: result.fileCount,
                destination: result.destination,
              })];
              if (result.skipped?.length) parts.push(t('exportPartial', { count: result.skipped.length }));
              const actions = [{
                label: t('revealExports'),
                onClick: () => { openFile({ path: result.destination }, 'reveal'); },
              }];
              setExportDialogOpen(false);
              showToast('success', parts.join(' '), actions, Boolean(result.skipped?.length));
            } catch (err) {
              setExportError(translateError(t, err));
            } finally {
              setExporting(false);
            }
          };
          const pickAutoFolder = async () => {
            if (!uiWorkspace || typeof uiWorkspace.pickDirectory !== 'function') {
              showToast('error', t('pickerUnavailable'));
              return;
            }
            setAutoPicking(true);
            try {
              const picked = await uiWorkspace.pickDirectory();
              if (picked) setAutoDestinationDraft(String(picked));
            } catch {
              showToast('error', t('pickerUnavailable'));
            } finally {
              setAutoPicking(false);
            }
          };
          const previewAutoMatches = async () => {
            const patterns = parseHiddenRules(autoPatternsDraft);
            if (!data || patterns.length === 0) {
              setAutoPreview({ count: 0, names: [] });
              return;
            }
            setAutoPreviewLoading(true);
            try {
              const result = await call('hidden', { patterns });
              const matched = new Set(Array.isArray(result.paths) ? result.paths : []);
              const candidates = data.files.filter((file) => (
                matched.has(file.path) && !hiddenPaths.has(file.path) && fileStatusOf(file) === 'unorganized'
              ));
              setAutoPreview({ count: candidates.length, names: candidates.slice(0, 5).map((file) => file.name) });
            } catch (err) {
              showToast('error', translateError(t, err));
              setAutoPreview(null);
            } finally {
              setAutoPreviewLoading(false);
            }
          };
          const runAutoArchive = async (candidates) => {
            if (autoBusyRef.current) return;
            autoBusyRef.current = true;
            setAutoRunning(true);
            try {
              const result = await call('organize', {
                paths: candidates.map((file) => file.path),
                destination: autoRule.destination,
                locale: localeTag.startsWith('zh') ? 'zh' : 'en',
                move: autoRule.move,
                auto: true,
              });
              const parts = [t('autoArchiveSuccess', { count: result.copiedCount, destination: result.destination })];
              if (result.skipped?.length) parts.push(t('organizePartial', { count: result.skipped.length }));
              if (result.manifestError) parts.push(t('manifestFailed', { error: result.manifestError }));
              if (result.statePersisted === false) parts.push(t('statePersistFailed'));
              const actions = [
                { label: t('undoOrganize'), onClick: () => { void undoOperation(result.operationId); } },
                { label: t('revealArchive'), onClick: () => { openFile({ path: result.destination }, 'reveal'); } },
              ];
              if (result.lastOperation !== undefined) setLastOperation(result.lastOperation ?? null);
              showToast('success', parts.join(' '), actions, Boolean(result.skipped?.length || result.manifestError || result.statePersisted === false));
              await refresh(true);
            } catch (err) {
              showToast('error', t('autoArchiveFailed', { error: translateError(t, err) }));
            } finally {
              autoBusyRef.current = false;
              setAutoRunning(false);
            }
          };
          const confirmOrganize = async () => {
            if (organizing || selected.size === 0) return;
            setOrganizing(true);
            setOrganizeError('');
            try {
              const result = await call('organize', {
                paths: [...selected],
                destination,
                locale: localeTag.startsWith('zh') ? 'zh' : 'en',
                move: organizeMove,
              });
              const parts = [t('organizeSuccess', { count: result.copiedCount, destination: result.destination })];
              if (result.skipped?.length) parts.push(t('organizePartial', { count: result.skipped.length }));
              if (result.manifestError) parts.push(t('manifestFailed', { error: result.manifestError }));
              else if (result.manifestPath && result.skipped?.length) parts.push(t('manifestSaved', { path: result.manifestPath }));
              if (result.statePersisted === false) parts.push(t('statePersistFailed'));
              const message = parts.join(' ');
              const actions = [
                { label: t('undoOrganize'), onClick: () => { void undoOperation(result.operationId); } },
                { label: t('revealArchive'), onClick: () => { openFile({ path: result.destination }, 'reveal'); } },
              ];
              setDialogOpen(false);
              const failedPaths = new Set((result.skipped ?? []).map((item) => item.path));
              setSelected(failedPaths);
              if (result.lastOperation !== undefined) setLastOperation(result.lastOperation ?? null);
              showToast('success', message, actions, Boolean(result.skipped?.length || result.manifestError || result.statePersisted === false));
              void refresh(true);
            } catch (err) {
              setOrganizeError(translateError(t, err));
            } finally {
              setOrganizing(false);
            }
          };

          const typeFilters = [
            ['all', t('typeAll')],
            ['doc', t('typeDoc')],
            ['sheet', t('typeSheet')],
            ['image', t('typeImage')],
            ['code', t('typeCode')],
            ['other', t('typeOther')],
          ];
          const statusFilters = [
            ['active', t('statusActive'), statusCounts.active],
            ['unorganized', t('statusUnorganized'), statusCounts.unorganized],
            ['organized', t('statusOrganized'), statusCounts.organized],
            ['ignored', t('statusIgnored'), statusCounts.ignored],
            ['all', t('statusAll'), statusCounts.all],
          ];

          const heading = h('div', { className: 'dsf-head' },
            h('div', { className: 'dsf-headMain' },
              h('span', { className: 'dsf-titleIcon' }, h(Icon, { name: 'archive', size: 22 })),
              h('div', null,
                h('h1', { className: 'dsf-title', tabIndex: -1 }, t('title')),
                h('p', { className: 'dsf-sub' }, t('subtitle')))),
            h('div', { className: 'dsf-headActions' },
              h('button', { type: 'button', className: 'dsf-btn', onClick: (event) => openSettings(event.currentTarget), title: t('settingsButton') },
                h(Icon, { name: 'settings', size: 15 }), t('settingsButton')),
              lastOperation ? h('button', {
                type: 'button',
                className: 'dsf-btn',
                onClick: () => { void undoOperation(); },
                disabled: undoing,
                title: t('undoLastTitle', {
                  mode: t(lastOperation.mode === 'move' ? 'modeMove' : 'modeCopy'),
                  count: lastOperation.count,
                  destination: lastOperation.destination,
                }),
              }, undoing ? h(Spinner) : h(Icon, { name: 'undo', size: 15 }), t(undoing ? 'undoing' : 'undoOrganize')) : null,
              h('button', { type: 'button', className: 'dsf-btn', onClick: () => refresh(true), disabled: progress.running, title: t('refreshHint') },
                progress.running ? h(Spinner) : h(Icon, { name: 'refresh' }),
                t(progress.running ? 'refreshing' : 'refresh'))));

          const stats = data ? h('div', { className: 'dsf-stats' },
            h('div', { className: 'dsf-stat' }, h('span', { className: 'dsf-statLabel' }, t('statsFiles')), h('span', { className: 'dsf-statValue', title: String(effectiveStats.totalFiles) }, formatNumber(effectiveStats.totalFiles, localeTag))),
            h('div', { className: 'dsf-stat' }, h('span', { className: 'dsf-statLabel' }, t('statsSessions')), h('span', { className: 'dsf-statValue', title: String(effectiveStats.sessions) }, formatNumber(effectiveStats.sessions, localeTag))),
            h('div', { className: 'dsf-stat' }, h('span', { className: 'dsf-statLabel' }, t('statsWorkspaces')), h('span', { className: 'dsf-statValue', title: String(effectiveStats.workspaces) }, formatNumber(effectiveStats.workspaces, localeTag))),
            h('div', { className: 'dsf-stat' }, h('span', { className: 'dsf-statLabel' }, t('statsSize')), h('span', { className: 'dsf-statValue', title: `${effectiveStats.totalBytes} B` }, formatBytes(effectiveStats.totalBytes)))) : null;

          const workspaceChipLabel = (item) => {
            const base = item.name === '未指定工作区' ? t('workspaceUnknown') : item.name;
            if (!data || workspaceChips.filter((candidate) => candidate.name === item.name).length < 2) return base;
            const parent = String(item.path).split(/[\\/]/).filter(Boolean).slice(-2, -1)[0];
            return parent ? `${base} · ${parent}` : base;
          };
          const extensionOptionLabel = (key) => (key === '__none__' ? t('noExtension') : `.${key}`);
          const activeFavoriteFolder = favoriteFolders.find((folder) => folder.id === favoriteFilter) ?? null;
          const favoriteScopeCount = favoriteFilter === 'all'
            ? favoriteCounts.all
            : favoriteFilter === 'unfiled'
              ? favoriteCounts.unfiled
              : favoriteFilter ? (favoriteCounts[favoriteFilter] ?? 0) : null;

          let controls = null;
          let content = null;
          if (!data) {
            if (loading || progress.running) {
              content = h(React.Fragment, null, progress.running ? h(ScanBanner, { progress, hasData: false }) : null, h('div', { className: 'dsf-loadingCard' }, h(Spinner, { size: 18 }), t('scanList')));
            } else if (error) {
              content = h(React.Fragment, null, h(ErrorBanner, { message: error, onRetry: () => refresh(true) }));
            }
          } else if (data.totalFiles === 0) {
            content = h(React.Fragment, null,
              data.errors?.length ? h(ErrorBanner, {
                message: t('allSessionsFailed', { count: data.errors.length }),
                onRetry: () => refresh(true),
              }) : null,
              h(EmptyState, { kind: 'empty', onRefresh: () => refresh(true) }));
          } else {
            controls = h('div', { className: 'dsf-controls' },
              h('div', { className: 'dsf-favoriteBar', role: 'group', 'aria-label': t('favoriteFoldersLabel') },
                h('span', { className: 'dsf-rowLabel' }, t('favoriteLabel')),
                h('button', { type: 'button', className: `dsf-chip${favoriteFilter === null ? ' is-active' : ''}`, onClick: () => setFavoriteFilter(null), 'aria-pressed': favoriteFilter === null },
                  h('span', { className: 'dsf-chipLabel' }, t('favoriteAllFiles')), h('span', { className: 'dsf-chipCount' }, formatNumber(scopeFiles.length, localeTag))),
                h('button', { type: 'button', className: `dsf-chip${favoriteFilter === 'all' ? ' is-active' : ''}`, onClick: () => setFavoriteFilter('all'), 'aria-pressed': favoriteFilter === 'all' },
                  h('span', { className: 'dsf-chipLabel' }, t('favoriteAll')), h('span', { className: 'dsf-chipCount' }, formatNumber(favoriteCounts.all, localeTag))),
                h('button', { type: 'button', className: `dsf-chip${favoriteFilter === 'unfiled' ? ' is-active' : ''}`, onClick: () => setFavoriteFilter('unfiled'), 'aria-pressed': favoriteFilter === 'unfiled' },
                  h('span', { className: 'dsf-chipLabel' }, t('favoriteUnfiled')), h('span', { className: 'dsf-chipCount' }, formatNumber(favoriteCounts.unfiled, localeTag))),
                ...favoriteFolders.map((folder) => h('button', {
                  key: folder.id,
                  type: 'button',
                  className: `dsf-chip${favoriteFilter === folder.id ? ' is-active' : ''}`,
                  onClick: () => setFavoriteFilter(folder.id),
                  'aria-pressed': favoriteFilter === folder.id,
                  title: folder.name,
                }, h('span', { className: 'dsf-chipLabel' }, folder.name), h('span', { className: 'dsf-chipCount' }, formatNumber(favoriteCounts[folder.id] ?? 0, localeTag)))),
                h('span', { className: 'dsf-selectionSpacer' }),
                h('div', { className: 'dsf-favoriteBarActions' },
                  activeFavoriteFolder ? h('button', { type: 'button', className: 'dsf-btn', onClick: (event) => openFolderDialog('rename', activeFavoriteFolder, event.currentTarget), disabled: favoriting }, t('renameFavoriteFolder')) : null,
                  activeFavoriteFolder ? h('button', { type: 'button', className: 'dsf-btn', onClick: (event) => openFolderDialog('delete', activeFavoriteFolder, event.currentTarget), disabled: favoriting }, t('deleteFavoriteFolder')) : null,
                  h('button', { type: 'button', className: 'dsf-btn', onClick: (event) => openFolderDialog('create', null, event.currentTarget), disabled: favoriting },
                    h(Icon, { name: 'folder', size: 14 }), t('newFavoriteFolder')))),
              h('div', { className: 'dsf-chipRow', role: 'group', 'aria-label': t('workspaceLabel') },
                h('span', { className: 'dsf-rowLabel' }, t('workspaceLabel')),
                h('button', { type: 'button', className: `dsf-chip${workspace === null ? ' is-active' : ''}`, onClick: () => setWorkspace(null), 'aria-pressed': workspace === null },
                  h('span', { className: 'dsf-chipLabel' }, t('workspaceAll')), h('span', { className: 'dsf-chipCount' }, formatNumber(effectiveStats.totalFiles, localeTag))),
                ...workspaceChips.map((item) => h('button', {
                  key: item.path,
                  type: 'button',
                  className: `dsf-chip${workspace === item.path ? ' is-active' : ''}`,
                  onClick: () => setWorkspace(item.path),
                  title: item.path,
                  'aria-pressed': workspace === item.path,
                }, h('span', { className: 'dsf-chipLabel' }, workspaceChipLabel(item)), h('span', { className: 'dsf-chipCount' }, formatNumber(item.count, localeTag))))),
              h('div', { className: 'dsf-searchRow' },
                h('div', { className: 'dsf-search' },
                  h('span', { className: 'dsf-searchIcon' }, h(Icon, { name: 'search', size: 15 })),
                  h('input', {
                    type: 'search',
                    className: 'dsf-input',
                    value: query,
                    onChange: (event) => setQuery(event.target.value),
                    placeholder: t('searchPlaceholder'),
                    'aria-label': t('searchLabel'),
                    spellCheck: false,
                  }),
                  query ? h('button', { type: 'button', className: 'dsf-clearSearch', onClick: () => setQuery(''), title: t('clearSearch'), 'aria-label': t('clearSearch') }, h(Icon, { name: 'x', size: 14 })) : null)),
              h('div', { className: 'dsf-chipRow', role: 'group', 'aria-label': t('typeLabel') },
                h('span', { className: 'dsf-rowLabel' }, t('extensionLabel')),
                h('select', { className: 'dsf-sort dsf-extSelect', value: extFilter, onChange: (event) => setExtFilter(event.target.value), 'aria-label': t('extensionLabel'), title: t('extensionLabel') },
                  h('option', { value: 'all' }, t('allExtensions')),
                  ...extOptions.map(([key, count]) => h('option', { key, value: key }, `${extensionOptionLabel(key)} (${formatNumber(count, localeTag)})`))),
                h('span', { className: 'dsf-rowLabel' }, t('statusLabel')),
                h('select', { className: 'dsf-sort dsf-statusSelect', value: statusFilter, onChange: (event) => setStatusFilter(event.target.value), 'aria-label': t('statusLabel'), title: t('statusLabel') },
                  ...statusFilters.map(([value, label, count]) => h('option', { key: value, value }, `${label} (${formatNumber(count, localeTag)})`))),
                h('span', { className: 'dsf-rowLabel' }, t('typeLabel')),
                ...typeFilters.map(([value, label]) => h('button', {
                  key: value,
                  type: 'button',
                  className: `dsf-chip${typeFilter === value ? ' is-active' : ''}`,
                  onClick: () => setTypeFilter(value),
                  'aria-pressed': typeFilter === value,
                }, h('span', { className: 'dsf-chipLabel' }, label), h('span', { className: 'dsf-chipCount' }, formatNumber(typeCounts[value] ?? 0, localeTag)))),
                h('button', {
                  type: 'button',
                  className: `dsf-chip${onlyPresent ? ' is-active' : ''}`,
                  onClick: () => setOnlyPresent(!onlyPresent),
                  'aria-pressed': onlyPresent,
                  title: t('presentOnlyHint'),
                }, h('span', { className: 'dsf-chipLabel' }, t('presentOnly')), h('span', { className: 'dsf-chipCount' }, formatNumber(presentCount, localeTag))),
                h('span', { className: 'dsf-count' }, t('showingCount', { shown: visibleFiles.length, total: effectiveStats.totalFiles }))));

            if (data.totalFiles > 0 && hiddenCount > 0 && effectiveFiles.length === 0) {
              content = h('div', { className: 'dsf-empty' },
                h('div', { className: 'dsf-emptyIcon' }, h(Icon, { name: 'eyeOff', size: 22 })),
                h('h2', { className: 'dsf-emptyTitle' }, t('allHiddenTitle')),
                h('p', { className: 'dsf-emptyText' }, t('allHiddenBody', { count: hiddenCount, rules: hiddenPatterns.length })),
                h('div', { className: 'dsf-emptyActions' },
                  h('button', { type: 'button', className: 'dsf-btn dsf-btnPrimary', onClick: (event) => openSettings(event.currentTarget) },
                    h(Icon, { name: 'eyeOff', size: 14 }), t('editHiddenRules'))));
            } else if (visibleFiles.length === 0) {
              content = favoriteScopeCount === 0
                ? h(EmptyState, { kind: 'favorite-empty', onClear: clearFilters })
                : h(EmptyState, { kind: 'no-match', onClear: clearFilters });
            } else {
              content = h('div', { className: 'dsf-tableWrap' },
                h('table', { className: 'dsf-table' },
                  h('caption', { className: 'dsf-sr' }, t('tableCaption')),
                  h('thead', null, h('tr', null,
                    h('th', { className: 'dsf-colCheck', scope: 'col' },
                      h('input', {
                        type: 'checkbox',
                        className: 'dsf-check',
                        checked: allVisibleSelected,
                        ref: (element) => { if (element) element.indeterminate = someVisibleSelected; },
                        onChange: toggleAllVisible,
                        'aria-label': t('selectAll'),
                      })),
                    h('th', { scope: 'col', className: 'dsf-thSort', 'aria-sort': sortBy === 'name' ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined },
                      h(SortHeader, { label: t('colFile'), sortKey: 'name', sortBy, sortDir, onSort: sortByHeader, title: t('sortName') })),
                    h('th', { scope: 'col', className: 'dsf-colSession' }, t('colSession')),
                    h('th', { scope: 'col', className: 'dsf-colType' }, t('colType')),
                    h('th', { scope: 'col', className: 'dsf-colModified dsf-thSort', 'aria-sort': sortBy === 'recent' ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined },
                      h(SortHeader, { label: t('colModified'), sortKey: 'recent', sortBy, sortDir, onSort: sortByHeader, title: t('sortRecent') })),
                    h('th', { scope: 'col', className: 'dsf-colSize dsf-thSort', 'aria-sort': sortBy === 'size' ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined },
                      h(SortHeader, { label: t('colSize'), sortKey: 'size', sortBy, sortDir, onSort: sortByHeader, title: t('sortSize') })),
                    h('th', { scope: 'col', className: 'dsf-colActions' }, h('span', { className: 'dsf-sr' }, t('colActions'))))),
                  h('tbody', null, visibleFiles.map((file) => h(FileRow, {
                    key: file.path,
                    file,
                    checked: selected.has(file.path),
                    onToggle: toggleOne,
                    onPreview: selectPreview,
                    onOpen: jumpToConversation,
                    onReveal: (item) => openFile(item, 'reveal'),
                    onCopy: (text) => copyText(text, 'copiedPath'),
                    onToggleFavorite: toggleFavoriteFile,
                    onMoveFavorite: moveFavoriteFile,
                    favoriteFolders,
                    favoriteActionsDisabled: favoriting,
                    localeTag,
                    pendingKeys,
                  })))));
            }
          }

          const statusBanners = h(React.Fragment, null,
            progress.running && data ? h(ScanBanner, { progress, hasData: true }) : null,
            error && data ? h(ErrorBanner, { message: error, onRetry: () => refresh(true) }) : null);

          const footnote = data ? h('div', { className: 'dsf-footnote' },
            h(Icon, { name: 'info', size: 15 }),
            h('div', { className: 'dsf-footnoteText' },
              h('span', null, t('footnote')),
              hiddenCount > 0 ? h('span', null, t('hiddenNote', { count: hiddenCount, rules: hiddenPatterns.length })) : null,
              data.missingCandidates > 0 ? h('span', null, t('missingNote', { count: data.missingCandidates })) : null,
              data.errors?.length ? h('span', null, t('scanErrors', { count: data.errors.length })) : null)) : null;

          const selectedFilesNow = data ? data.files.filter((file) => selected.has(file.path)) : [];
          const allSelectedIgnored = selectedFilesNow.length > 0 && selectedFilesNow.every((file) => fileStatusOf(file) === 'ignored');
          const selectedFavoriteCount = selectedFilesNow.filter((file) => file.favorite).length;
          const selectionBar = data && selectedCount > 0 ? h('div', { className: 'dsf-selectionBar', role: 'region', 'aria-label': t('selectionCount', { count: selectedCount }) },
            h('span', { className: 'dsf-selectionCount' }, t('selectionCount', { count: selectedCount })),
            h('span', { className: 'dsf-count', style: { marginLeft: 0 } }, formatBytes(selectedBytes)),
            hiddenSelectedCount > 0 ? h('span', { className: 'dsf-selectionExtra' }, t('selectionHidden', { count: hiddenSelectedCount })) : null,
            h('button', { type: 'button', className: 'dsf-linkBtn', onClick: () => setSelected(new Set()) }, t('clearSelection')),
            h('span', { className: 'dsf-selectionSpacer' }),
            h('button', { type: 'button', className: 'dsf-btn', onClick: () => { void toggleIgnoredSelected(); }, disabled: marking || undoing },
              marking ? h(Spinner, { size: 13 }) : h(Icon, { name: 'eyeOff', size: 14 }),
              t(allSelectedIgnored ? 'unignoreSelected' : 'ignoreSelected')),
            h('button', { type: 'button', className: 'dsf-btn', onClick: () => { void favoriteSelected(); }, disabled: favoriting },
              favoriting ? h(Spinner, { size: 13 }) : h(Icon, { name: 'star', size: 14 }), t(favoriting ? 'favoriteBusy' : 'favoriteAddSelected')),
            h('button', { type: 'button', className: 'dsf-btn', onClick: () => { void unfavoriteSelected(); }, disabled: favoriting || selectedFavoriteCount === 0 },
              h(Icon, { name: 'starFilled', size: 14 }), t('favoriteRemoveSelected')),
            h('button', { type: 'button', className: 'dsf-btn', onClick: (event) => openExport(event.currentTarget), disabled: exporting },
              h(Icon, { name: 'folder', size: 14 }), t('exportBySession')),
            h('button', { type: 'button', className: 'dsf-btn dsf-btnPrimary', onClick: (event) => openOrganize(event.currentTarget) }, h(Icon, { name: 'archive', size: 15 }), t('organizeSelected'))) : null;

          const previewWorkspaceLabel = previewFile
            ? (previewFile.workspaceName === '未指定工作区' ? t('workspaceUnknown') : previewFile.workspaceName)
            : '';
          const previewConversationId = previewFile ? (previewFile.conversationSessionId || previewFile.sessionId) : '';
          const previewRawSessionLabel = previewFile ? (previewFile.conversationSessionTitle || previewFile.sessionTitle) : '';
          const previewSessionLabel = previewRawSessionLabel === `会话 ${previewConversationId.slice(-8)}`
            ? t('untitledSession', { id: previewConversationId.slice(-8) })
            : previewRawSessionLabel;
          const overlayPreviewOpen = previewOpen && narrowWorkspace;
          const innerInert = dialogOpen || settingsOpen || exportDialogOpen || Boolean(folderDialog);
          const mainInert = innerInert || overlayPreviewOpen;
          const previewPanel = previewOpen ? h(PreviewPanel, {
            file: previewFile,
            sessionLabel: previewSessionLabel,
            workspaceLabel: previewWorkspaceLabel,
            preview: previewData,
            loading: previewLoading,
            error: previewError,
            onClose: closePreview,
            onRetry: () => setPreviewAttempt((value) => value + 1),
            onOpenExternal: () => openFile(previewFile, 'open'),
            onReveal: () => openFile(previewFile, 'reveal'),
            onJump: () => jumpToConversation(previewFile),
            localeTag,
            overlay: narrowWorkspace,
            escapeBlocked: innerInert,
          }) : null;

          return h('div', {
            ref: pageRef,
            className: 'dsf-page',
            onScroll: (event) => { pageState.scrollTop = event.currentTarget.scrollTop; },
          },
            h('div', { className: `dsf-inner${previewOpen ? ' has-preview' : ''}${overlayPreviewOpen ? ' is-overlay' : ''}`, inert: innerInert, 'aria-hidden': innerInert ? 'true' : undefined },
              h('div', { ref: workspaceRef, className: `dsf-workspace${previewOpen ? ' has-preview' : ''}${narrowWorkspace ? ' is-overlay' : ''}` },
                h('div', { className: 'dsf-main', inert: mainInert, 'aria-hidden': mainInert ? 'true' : undefined },
                  heading,
                  statusBanners,
                  stats,
                  controls,
                  content,
                  footnote,
                  selectionBar),
                overlayPreviewOpen ? h('div', { className: 'dsf-previewScrim', onClick: closePreview, 'aria-hidden': 'true' }) : null,
                previewPanel)),
            h(OrganizeDialog, {
              open: dialogOpen,
              count: selectedCount,
              size: selectedBytes,
              destination,
              onDestinationChange: (value) => { setDestination(value); setDestinationTouched(true); },
              onPickFolder: pickFolder,
              picking,
              busy: organizing,
              error: organizeError,
              onClose: () => { if (!organizing) { setDialogOpen(false); setOrganizeError(''); } },
              onConfirm: confirmOrganize,
              returnFocusRef: dialogOpenerRef,
              move: organizeMove,
              onMoveChange: setOrganizeMove,
            }),
            h(SettingsDialog, {
              open: settingsOpen,
              hiddenValue: hiddenDraft,
              refreshValue: refreshDraftValue,
              refreshUnit: refreshDraftUnit,
              error: settingsError,
              onHiddenChange: setHiddenDraft,
              onRefreshValueChange: setRefreshDraftValue,
              onRefreshUnitChange: setRefreshDraftUnit,
              onClose: closeSettings,
              onSave: saveSettings,
              returnFocusRef: settingsOpenerRef,
              autoEnabled,
              autoPatterns: autoPatternsDraft,
              autoDestination: autoDestinationDraft,
              autoMove: autoMoveDraft,
              autoPreview,
              autoPreviewLoading,
              autoPicking,
              onAutoEnabledChange: setAutoEnabled,
              onAutoPatternsChange: setAutoPatternsDraft,
              onAutoDestinationChange: setAutoDestinationDraft,
              onAutoMoveChange: setAutoMoveDraft,
              onAutoPreview: previewAutoMatches,
              onPickAutoFolder: pickAutoFolder,
            }),
            h(ExportDialog, {
              open: exportDialogOpen,
              count: selectedCount,
              size: selectedBytes,
              destination: exportDestination,
              onDestinationChange: setExportDestination,
              onPickFolder: pickExportFolder,
              picking: exportPicking,
              busy: exporting,
              error: exportError,
              onClose: () => { if (!exporting) { setExportDialogOpen(false); setExportError(''); } },
              onConfirm: confirmExport,
              returnFocusRef: exportOpenerRef,
            }),
            h(FavoriteFolderDialog, {
              dialog: folderDialog,
              name: folderName,
              error: folderError,
              busy: folderBusy,
              onNameChange: setFolderName,
              onClose: closeFolderDialog,
              onConfirm: () => { void submitFolderDialog(); },
              returnFocusRef: folderOpenerRef,
            }),
            h(Toast, { toast, onDismiss: dismissToast }));
        }

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 26,
          label: () => t('navLabel'),
        }, SessionFilesPanelIcon));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
        }, SessionFilesPage));

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'dsh-session-files-preview-feedback',
          order: 80,
        }, PreviewFeedbackLayer));
      },
    };
  },
});
