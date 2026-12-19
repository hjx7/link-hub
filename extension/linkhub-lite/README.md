# LinkHub Lite

Chrome 扩展（Manifest V3）：把新标签页换成「常用网站 + 书签 + 稍后读 + 剪贴板历史」四合一效率面板。基于 TypeScript + Vite 构建。

## 快速开始

环境要求：Node.js 12.22.0 或更高版本。

```bash
npm install
npm run build
```

构建产物输出到 `dist/`，在 Chrome `chrome://extensions/` 开启开发者模式后「加载已解压的扩展程序」选择该目录。

## 功能

| 模块 | 文件 | 功能 |
|------|------|------|
| 常用网站 | `sites.ts` + `data.ts` | 分类卡片，favicon 自动加载 |
| 聚合搜索 | `main.ts` | 一个搜索框支持多引擎：回车百度，`/g` Google、`/zh` 知乎、`/gh` GitHub、`/b` 必应等，输入 URL 直接打开 |
| 最近关闭 | `main.ts` + `background.ts` | 调用 `chrome.sessions` 列出最近关闭的标签页/窗口，点击恢复 |
| 书签 | `bookmarks.ts` | 直接读写 Chrome 原生书签，双栏布局，文件夹树，拖拽排序，JSON 导入导出（合并/覆盖） |
| 稍后读 | `todo.ts` | 待办/已完成双栏，优先级，分组，**每条可挂 URL 稍后读，标题一键跳转** |
| 剪贴板历史 | `clipboard.ts` + `content-clipboard.ts` | 通过 content script 在所有网页监听 copy/cut 事件，**在普通页面复制也能记录**；支持固定、删除、搜索、一键复制，最多保留 200 条 |

入口：`chrome_url_overrides.newtab` 接管新标签页；页面内按 `Alt+K` 唤起命令面板（搜索页面、网站、书签）；侧栏底部切换深/浅色主题。

## 权限说明

| 权限 | 用途 |
|------|------|
| `bookmarks` | 读写 Chrome 原生书签 |
| `sessions` | 获取最近关闭的标签页/窗口 |
| `clipboardRead` | 在网页中读取复制的文本 |
| `storage` / `unlimitedStorage` | 本地持久化待办、剪贴板历史等数据 |

## 代码结构

```
src/
├── background.ts               # Service Worker：书签 API 代理、最近关闭会话、剪贴板持久化
├── content-clipboard.ts        # Content Script：在所有网页监听 copy/cut 事件
├── chrome.d.ts                 # Chrome API 类型声明
├── shared/
│   ├── command-core.ts         #   命令面板 UI 核心（显示/过滤/渲染/键盘导航）
│   └── command-items.ts        #   命令列表构建（页面/网站/书签）
└── newtab/
    ├── index.html              #   页面模板
    ├── styles.css              #   全局样式（CSS 变量主题，深色/浅色）
    ├── main.ts                 #   入口：路由、事件委托、主题、时钟、聚合搜索、最近关闭
    ├── utils.ts                #   工具函数
    ├── data.ts                 #   预定义网站分类数据
    ├── sites.ts                #   常用网站
    ├── bookmarks.ts            #   书签管理
    ├── todo.ts                 #   稍后读/待办
    ├── clipboard.ts            #   剪贴板历史
    └── command.ts              #   页面内命令面板
```

## 构建流程

`npm run build` 执行 `scripts/build.js`：

1. TypeScript 类型检查（`tsc --noEmit`）
2. Vite 构建 newtab → `dist/newtab/`
3. esbuild 编译 `background.ts` → `dist/background.js`（IIFE）
4. 复制 `manifest.json`、`assets/`

产物：

```
dist/
├── manifest.json
├── background.js
├── assets/
└── newtab/
    ├── index.html
    ├── styles.css
    └── js/main.js
```

## 开发说明

- 修改 `src/` 后执行 `npm run build`，在扩展页点 🔄 刷新
- `npm run dev` 仅用于 newtab 页面热更新（Chrome API 不可用）
- 新增页面：在 `main.ts` 的 `VALID_PAGES`、`render()` 与事件委托中添加，并在 `index.html` 增加 `nav-item` 与 `page-*` 容器
- 新增搜索引擎：在 `main.ts` 的 `SEARCH_ENGINES` 字典中追加前缀与 URL 生成函数
