/**
 * LinkHub - 剪贴板监听 Content Script
 * 注入到所有 http/https 页面，监听 copy/cut 事件，
 * 将复制的文本发送给 background，由 background 持久化。
 *
 * 注意：只能捕获在浏览器网页内发生的复制（Ctrl+C、右键复制、剪切），
 * 无法捕获从其他应用（如记事本、Word）复制到剪贴板的内容。
 */

function getSelectedText(): string {
  try {
    return window.getSelection()?.toString() || '';
  } catch (e) {
    return '';
  }
}

async function handleCopy(): Promise<void> {
  // 延迟读取，确保 copy 事件已写入剪贴板
  setTimeout(async () => {
    let text = '';

    // 优先尝试直接读取剪贴板（需要用户手势，copy 事件算）
    try {
      text = await navigator.clipboard.readText();
    } catch (e) {
      // 读不到则用当前选中文本
      text = getSelectedText();
    }

    text = (text || '').trim();
    if (!text) return;

    try {
      await chrome.runtime.sendMessage({ action: 'clipboardUpdate', data: text });
    } catch (e) {
      // background 未就绪时忽略
    }
  }, 50);
}

document.addEventListener('copy', handleCopy);
document.addEventListener('cut', handleCopy);
