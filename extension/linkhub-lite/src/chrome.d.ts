/**
 * Chrome Extension API 类型声明（简化版）
 * 后续可用 @types/chrome 替代
 */

declare namespace chrome {
  namespace runtime {
    const lastError: { message?: string } | undefined;
    function sendMessage(message: unknown): Promise<unknown>;
    function sendMessage(message: unknown, callback: (response: unknown) => void): void;
    function getURL(path: string): string;
    const onMessage: {
      addListener(callback: (message: unknown, sender: unknown, sendResponse: (response?: unknown) => void) => boolean | void): void;
    };
    const onStartup: {
      addListener(callback: () => void): void;
    };
  }

  namespace bookmarks {
    function getTree(): Promise<unknown[]>;
  }

  namespace tabs {
    function create(properties: { url: string }): void;
  }

  namespace action {
    const onClicked: {
      addListener(callback: (tab: unknown) => void): void;
    };
  }

  namespace storage {
    namespace local {
      function get(keys?: string | string[] | null, callback?: (items: Record<string, unknown>) => void): Promise<Record<string, unknown>> | void;
      function set(items: Record<string, unknown>, callback?: () => void): Promise<void> | void;
      function remove(keys: string | string[], callback?: () => void): void;
    }
    const onChanged: {
      addListener(callback: (changes: Record<string, { oldValue?: unknown; newValue?: unknown }>, areaName: string) => void): void;
    };
  }

  namespace sessions {
    function getRecentlyClosed(filter?: { maxResults?: number }): Promise<unknown[]>;
    function restore(sessionId?: string): Promise<unknown>;
  }

  namespace offscreen {
    function createDocument(parameters: {
      url: string;
      reasons: string[];
      justification: string;
    }): Promise<void>;
  }
}

