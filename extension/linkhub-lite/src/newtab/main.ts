/**
 * LinkHub New Tab - 主入口模块 (Vite + TypeScript)
 */

import { debounce, escapeHtml } from './utils';
import { renderSites } from './sites';
import { initCommandPalette } from './command';
import {
  initBookmarks, renderBookmarks, filterBookmarks, refreshBookmarks,
  openAddBookmark, openAddFolder, saveBookmark, saveFolder,
  deleteBookmark, deleteFolder, editBookmark, editFolder,
  selectFolder, toggleFolder, confirmDelete, closeModal, closeConfirm,
  exportBookmarks, importBookmarks, importMerge, importReplace, closeImportModal,
  showContextMenu, hideContextMenu,
  handleTreeDragStart, handleTreeDragOver, handleTreeDragLeave, handleTreeDrop, handleTreeDragEnd
} from './bookmarks';
import {
  initTodo, renderTodo, addTodo, toggleTodo, deleteTodo,
  openEditTodo, saveEditTodo, closeEditTodoModal,
  addTodoGroup, saveTodoGroup, closeTodoGroupModal,
  deleteTodoGroup, selectTodoGroup
} from './todo';
import {
  initClipboard, copyClipItem, deleteClipItem, togglePin, clearClipboard
} from './clipboard';

const VALID_PAGES = ['sites', 'bookmarks', 'todo', 'clipboard'] as const;
type PageName = typeof VALID_PAGES[number];

let currentPage: PageName = 'sites';

// ===== 初始化 =====

document.addEventListener('DOMContentLoaded', () => {
  initTheme();

  // 检查 URL hash 参数
  const hash = window.location.hash.slice(1);
  if (hash && VALID_PAGES.includes(hash as PageName)) {
    currentPage = hash as PageName;
  }

  setupEventListeners();
  initCommandPalette(switchPage);
  initClock();
  initGlobalSearch();
  render();
  updateNavState();
});

// ===== 页面切换 =====

function switchPage(page: string): void {
  if (!VALID_PAGES.includes(page as PageName)) return;
  currentPage = page as PageName;

  updateNavState();
  render();
}

function updateNavState(): void {
  document.querySelectorAll('.nav-item').forEach(item => {
    const el = item as HTMLElement;
    el.classList.toggle('active', el.dataset.page === currentPage);
  });
  document.querySelectorAll('.page').forEach(p => {
    (p as HTMLElement).classList.toggle('active', p.id === `page-${currentPage}`);
  });
}

function render(): void {
  switch (currentPage) {
    case 'sites':
      renderSites();
      loadRecentlyClosed();
      break;
    case 'todo':
      initTodo();
      break;
    case 'clipboard':
      initClipboard();
      break;
    case 'bookmarks':
      initBookmarks();
      renderBookmarks();
      break;
  }
}

// ===== 事件委托 =====

function setupEventListeners(): void {
  // 导航切换
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const page = (item as HTMLElement).dataset.page;
      if (page) switchPage(page);
    });
  });

  // 弹窗遮罩阻止关闭
  const modalIds = ['todoGroupModal', 'todoEditModal'];
  modalIds.forEach(id => {
    document.getElementById(id)?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === id) e.stopPropagation();
    });
  });

  // 全局图片加载失败处理（favicon 回退到首字）
  document.addEventListener('error', (e) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'IMG' && target.classList.contains('favicon-img')) {
      target.style.display = 'none';
      // 检查是否有相邻的 fallback 元素
      const fallback = target.nextElementSibling as HTMLElement | null;
      if (fallback && fallback.classList.contains('favicon-fallback')) {
        fallback.style.display = 'flex';
      } else {
        // 书签模块：用 data-fallback-letter 或父容器内创建首字
        const letter = (target as HTMLImageElement).dataset.fallbackLetter || '🔗';
        const span = document.createElement('span');
        span.className = 'favicon-fallback';
        span.style.display = 'flex';
        span.textContent = letter;
        target.parentElement?.appendChild(span);
      }
    }
  }, true);

  // 全局事件委托
  document.addEventListener('click', handleGlobalClick);

  // 最近关闭刷新按钮
  document.getElementById('recentRefresh')?.addEventListener('click', () => loadRecentlyClosed());
}

function handleGlobalClick(e: MouseEvent): void {
  const actionTarget = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
  if (!actionTarget) return;

  const action = actionTarget.dataset.action;
  if (!action) return;

  switch (action) {
    // 书签
    case 'open-add':
      openAddBookmark();
      break;
    case 'open-add-folder':
      openAddFolder();
      break;
    case 'export-bookmarks':
      exportBookmarks();
      break;
    case 'import-bookmarks':
      importBookmarks();
      break;
    case 'import-merge':
      importMerge();
      break;
    case 'import-replace':
      importReplace();
      break;
    case 'close-import':
      closeImportModal();
      break;
    case 'refresh':
      refreshBookmarks();
      break;
    case 'close-modal':
      closeModal();
      break;
    case 'save-bookmark':
      saveBookmark();
      break;
    case 'save-folder':
      saveFolder();
      break;
    case 'edit-bookmark':
      editBookmark(actionTarget.dataset.id!);
      break;
    case 'delete-bookmark':
      deleteBookmark(actionTarget.dataset.id!);
      break;
    case 'edit-folder':
      editFolder(actionTarget.dataset.id!);
      break;
    case 'delete-folder':
      deleteFolder(actionTarget.dataset.id!);
      break;
    case 'add-in-folder':
      openAddBookmark(actionTarget.dataset.parent as any);
      break;
    case 'close-confirm':
      closeConfirm();
      break;
    case 'confirm-delete':
      confirmDelete();
      break;
    case 'select-folder':
      selectFolder(actionTarget.dataset.id!);
      break;
    // 待办
    case 'toggle-todo':
      toggleTodo(actionTarget.dataset.id!);
      break;
    case 'edit-todo':
      openEditTodo(actionTarget.dataset.id!);
      break;
    case 'delete-todo':
      deleteTodo(actionTarget.dataset.id!);
      break;
    case 'select-todo-group':
      selectTodoGroup(actionTarget.dataset.group!);
      break;
    case 'add-todo-group':
      addTodoGroup();
      break;
    case 'delete-todo-group':
      e.stopPropagation();
      deleteTodoGroup(actionTarget.dataset.group!);
      break;
    case 'save-todo-group':
      saveTodoGroup();
      break;
    case 'close-todo-group-modal':
      closeTodoGroupModal();
      break;
    case 'save-todo-edit':
      saveEditTodo();
      break;
    case 'close-todo-edit-modal':
      closeEditTodoModal();
      break;
    // 剪贴板
    case 'copy-clip':
      copyClipItem(actionTarget.dataset.id!);
      break;
    case 'pin-clip':
      togglePin(actionTarget.dataset.id!);
      break;
    case 'delete-clip':
      deleteClipItem(actionTarget.dataset.id!);
      break;
    case 'clear-clipboard':
      clearClipboard();
      break;
    case 'restore-session': {
      const sessionId = actionTarget.dataset.session;
      if (sessionId) {
        chrome.runtime.sendMessage({ action: 'restoreSession', data: sessionId }).catch(() => {});
      }
      break;
    }
  }
}

// ===== 主题 =====

function initTheme(): void {
  const saved = localStorage.getItem('linkhub-theme') || 'light';
  applyTheme(saved);

  document.getElementById('themeToggle')?.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('linkhub-theme', next);
  });
}

function applyTheme(theme: string): void {
  document.documentElement.setAttribute('data-theme', theme);
  const icon = document.getElementById('themeIcon');
  const text = document.getElementById('themeText');
  if (icon && text) {
    if (theme === 'dark') {
      icon.textContent = '☀️';
      text.textContent = '浅色模式';
    } else {
      icon.textContent = '🌙';
      text.textContent = '深色模式';
    }
  }
}

// ===== 时钟 =====

function initClock(): void {
  const el = document.getElementById('sidebarClock');
  if (!el) return;
  const update = () => {
    const d = new Date();
    el.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  update();
  setInterval(update, 1000 * 30);
}

// ===== 聚合搜索框 =====

const SEARCH_ENGINES: Record<string, (q: string) => string> = {
  g: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
  google: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
  b: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
  bing: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
  bd: (q) => `https://www.baidu.com/s?wd=${encodeURIComponent(q)}`,
  baidu: (q) => `https://www.baidu.com/s?wd=${encodeURIComponent(q)}`,
  zh: (q) => `https://www.zhihu.com/search?type=content&q=${encodeURIComponent(q)}`,
  zhihu: (q) => `https://www.zhihu.com/search?type=content&q=${encodeURIComponent(q)}`,
  gh: (q) => `https://github.com/search?q=${encodeURIComponent(q)}`,
  github: (q) => `https://github.com/search?q=${encodeURIComponent(q)}`,
  yt: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
  youtube: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
  bilibili: (q) => `https://search.bilibili.com/all?keyword=${encodeURIComponent(q)}`,
  bili: (q) => `https://search.bilibili.com/all?keyword=${encodeURIComponent(q)}`,
  npm: (q) => `https://www.npmjs.com/search?q=${encodeURIComponent(q)}`,
  mdn: (q) => `https://developer.mozilla.org/zh-CN/search?q=${encodeURIComponent(q)}`,
};

const DEFAULT_ENGINE = 'baidu';

function initGlobalSearch(): void {
  const input = document.getElementById('globalSearch') as HTMLInputElement | null;
  if (!input) return;
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const raw = input.value.trim();
      if (!raw) return;
      const url = resolveSearchUrl(raw);
      window.open(url, '_blank');
      input.value = '';
    }
  });
}

function resolveSearchUrl(raw: string): string {
  // 形如 "/g keyword" 或 "gh:keyword"
  const match = raw.match(/^\/(\w+)\s+(.+)$/) || raw.match(/^(\w+):\s*(.+)$/);
  if (match) {
    const prefix = match[1].toLowerCase();
    const keyword = match[2].trim();
    const engine = SEARCH_ENGINES[prefix];
    if (engine && keyword) return engine(keyword);
    // 未知前缀，当普通关键词走默认引擎
  }
  // 如果是完整 URL，直接打开
  if (/^https?:\/\//i.test(raw)) return raw;
  return SEARCH_ENGINES[DEFAULT_ENGINE](raw);
}

// ===== 最近关闭的标签页 =====

interface RecentTab {
  type: 'tab' | 'window';
  title: string;
  url: string;
  favIconUrl?: string;
  sessionId?: string;
  tabs?: Array<{ title: string; url: string; favIconUrl?: string; sessionId?: string }>;
}

async function loadRecentlyClosed(): Promise<void> {
  const listEl = document.getElementById('recentList');
  if (!listEl) return;
  try {
    const resp = (await chrome.runtime.sendMessage({ action: 'getRecentlyClosed', data: { maxResults: 12 } })) as { success: boolean; data?: RecentTab[] } | undefined;
    if (!resp || !resp.success) {
      listEl.innerHTML = '<div class="recent-empty">无法获取最近关闭的标签页</div>';
      return;
    }
    const sessions: RecentTab[] = resp.data || [];
    if (sessions.length === 0) {
      listEl.innerHTML = '<div class="recent-empty">暂无最近关闭的标签页</div>';
      return;
    }
    listEl.innerHTML = sessions.map(s => {
      if (s.type === 'window') {
        const tabs = s.tabs || [];
        const titles = tabs.slice(0, 3).map(t => escapeHtml(t.title || t.url)).join('、');
        const more = tabs.length > 3 ? ` 等 ${tabs.length} 个` : '';
        return `<div class="recent-item" data-action="restore-session" data-session="${s.sessionId}">
          <span class="recent-icon">🪟</span>
          <span class="recent-title-text" title="${titles}">窗口：${titles}${more}</span>
        </div>`;
      }
      const favicon = s.favIconUrl
        ? `<img src="${s.favIconUrl}" class="recent-favicon" onerror="this.style.display='none'">`
        : '';
      return `<div class="recent-item" data-action="restore-session" data-session="${s.sessionId}" title="${escapeHtml(s.url)}">
        <span class="recent-icon">${favicon || '📄'}</span>
        <span class="recent-title-text">${escapeHtml(s.title || s.url)}</span>
      </div>`;
    }).join('');
  } catch (e) {
    listEl.innerHTML = '<div class="recent-empty">无法获取最近关闭的标签页</div>';
  }
}

// 恢复最近关闭的会话（在全局点击委托中处理 'restore-session'）
// 刷新按钮绑定在 setupEventListeners 中

// 暴露给全局
(window as unknown as Record<string, unknown>).switchPage = switchPage;
