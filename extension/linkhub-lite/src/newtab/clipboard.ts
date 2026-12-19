/**
 * LinkHub - 剪贴板历史模块
 * 数据由 background service worker + offscreen document 轮询写入 chrome.storage.local。
 * 本模块只负责读取、展示，以及增删改固定状态。
 */

import { escapeHtml } from './utils';

// ===== 类型定义 =====

interface ClipboardItem {
  id: string;
  text: string;
  source: string;
  createdAt: number;
  pinned: boolean;
}

// ===== 常量 =====

const STORAGE_KEY = 'linkhub-clipboard';

// ===== 状态 =====

let items: ClipboardItem[] = [];
let searchQuery = '';
let initialized = false;

// ===== 数据持久化（chrome.storage.local） =====

function loadData(): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEY, (result) => {
      items = ((result && result[STORAGE_KEY]) as ClipboardItem[]) || [];
      resolve();
    });
  });
}

function saveData(): Promise<void> | void {
  return chrome.storage.local.set({ [STORAGE_KEY]: items });
}

// ===== 初始化 =====

export async function initClipboard(): Promise<void> {
  if (!initialized) {
    await loadData();
    setupEvents();
    // 监听 background 写入（offscreen 轮询到新剪贴板时实时更新列表）
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[STORAGE_KEY]) {
        items = (changes[STORAGE_KEY].newValue as ClipboardItem[]) || [];
        renderList();
      }
    });
    initialized = true;
  }
  renderClipboard();
}

function setupEvents(): void {
  const searchInput = document.getElementById('clipSearch') as HTMLInputElement | null;
  searchInput?.addEventListener('input', () => {
    searchQuery = searchInput.value.trim();
    renderList();
  });
}

// ===== 操作 =====

export async function togglePin(id: string): Promise<void> {
  const item = items.find(i => i.id === id);
  if (!item) return;
  item.pinned = !item.pinned;
  items = items.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.createdAt - a.createdAt;
  });
  await saveData();
  renderList();
}

export async function deleteClipItem(id: string): Promise<void> {
  items = items.filter(i => i.id !== id);
  await saveData();
  renderList();
}

export async function clearClipboard(): Promise<void> {
  if (!confirm('确定清空全部剪贴板历史？（固定项不会被删除）')) return;
  items = items.filter(i => i.pinned);
  await saveData();
  renderList();
}

export function copyClipItem(id: string): void {
  const item = items.find(i => i.id === id);
  if (!item) return;
  navigator.clipboard.writeText(item.text).then(() => {
    showToast('✓ 已复制');
  }).catch(() => {
    showToast('✗ 复制失败');
  });
}

// ===== 渲染 =====

function renderClipboard(): void {
  renderList();
}

function renderList(): void {
  const container = document.getElementById('clipList');
  if (!container) return;

  let list = items;

  if (searchQuery) {
    const lower = searchQuery.toLowerCase();
    list = list.filter(i => i.text.toLowerCase().includes(lower));
  }

  if (list.length === 0) {
    container.innerHTML = `<div class="clip-empty">${searchQuery ? '没有匹配的记录' : '剪贴板历史为空，复制任意文本后会自动出现在这里'}</div>`;
    return;
  }

  container.innerHTML = list.map(i => renderCard(i)).join('');
}

function renderCard(item: ClipboardItem): string {
  const time = new Date(item.createdAt);
  const timeStr = `${time.getMonth() + 1}/${time.getDate()} ${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;
  const lines = item.text.split('\n');
  const preview = lines.slice(0, 3).join('\n');
  const hasMore = lines.length > 3;
  const previewHtml = escapeHtml(preview).replace(/\n/g, '<br>');

  return `
    <div class="clip-card ${item.pinned ? 'pinned' : ''}" data-id="${item.id}">
      <div class="clip-card-header">
        <span class="clip-card-time">${timeStr}</span>
        <div class="clip-card-tags">
          ${item.pinned ? '<span class="clip-tag pinned-tag">📌 固定</span>' : ''}
        </div>
      </div>
      <pre class="clip-card-text"><code>${previewHtml}${hasMore ? '<br>...' : ''}</code></pre>
      <div class="clip-card-actions">
        <button class="clip-action-btn" data-action="copy-clip" data-id="${item.id}" title="复制">📋 复制</button>
        <button class="clip-action-btn" data-action="pin-clip" data-id="${item.id}" title="${item.pinned ? '取消固定' : '固定'}">${item.pinned ? '📌 取消固定' : '📌 固定'}</button>
        <button class="clip-action-btn clip-action-del" data-action="delete-clip" data-id="${item.id}" title="删除">🗑️</button>
      </div>
    </div>
  `;
}

// ===== 工具 =====

function showToast(msg: string): void {
  const existing = document.querySelector('.copy-toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.className = 'copy-toast';
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 1500);
}

// ===== 供命令面板搜索 =====

export function getClipboardForSearch(): Array<{ title: string; content: string; id: string }> {
  return items.slice(0, 50).map(i => ({
    title: i.text.slice(0, 40).replace(/\n/g, ' '),
    content: i.text,
    id: i.id
  }));
}
