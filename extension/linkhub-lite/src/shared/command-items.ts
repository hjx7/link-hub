/**
 * 命令面板数据构建（共享）
 * 构建统一的命令列表，供 newtab 和 iframe 命令面板使用
 */
// @ts-nocheck

import type { CommandItem } from './command-core';

export interface CommandItemsOptions {
  /** 切换页面的回调 */
  switchPage?: (page: string) => void;
  /** 打开 URL 的回调 */
  openUrl?: (url: string) => void;
  /** 网站分类数据 */
  siteCategories?: Array<{ sites: Array<{ name: string; url: string }> }>;
  /** 获取书签树 */
  getBookmarks?: () => any[] | null;
}

export function buildCommandItems(opts: CommandItemsOptions): CommandItem[] {
  const { switchPage, openUrl, siteCategories, getBookmarks } = opts;
  const doOpen = openUrl || ((url) => window.open(url, '_blank'));
  const doSwitch = switchPage || (() => {});

  const items: CommandItem[] = [];

  // 内置页面命令
  items.push(
    { type: 'page', icon: '🌐', title: '常用网站', desc: '切换到常用网站页面', action: () => doSwitch('sites') },
    { type: 'page', icon: '📁', title: '我的书签', desc: '切换到书签管理页面', action: () => doSwitch('bookmarks') },
    { type: 'page', icon: '⏰', title: '稍后读', desc: '切换到稍后读/待办页面', action: () => doSwitch('todo') },
    { type: 'page', icon: '📋', title: '剪贴板', desc: '切换到剪贴板历史页面', action: () => doSwitch('clipboard') },
  );

  // 常用网站
  if (siteCategories) {
    for (const cat of siteCategories) {
      for (const site of cat.sites) {
        items.push({ type: 'site', icon: '🌐', title: site.name, desc: site.url, action: () => doOpen(site.url) });
      }
    }
  }

  // 书签
  if (getBookmarks) {
    const tree = getBookmarks();
    if (tree) {
      function collectBookmarks(nodes) {
        if (!nodes) return;
        for (const node of nodes) {
          if (node.url) {
            items.push({ type: 'bookmark', icon: '📄', title: node.title || node.url, desc: node.url, action: () => doOpen(node.url) });
          }
          if (node.children) collectBookmarks(node.children);
        }
      }
      collectBookmarks(tree);
    }
  }

  return items;
}
