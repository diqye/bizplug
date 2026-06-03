import type { MsgHandlers } from "./const";
import * as ws from "./bg/ws";
import * as tabs from "./bg/tabs";

const handlers: MsgHandlers = {
  "popup:connect": (msg, sendResponse) => {
    ws.connect(msg.url).then((ok) => {
      sendResponse({ type: "bg:connect", ok });
    });
  },
  "popup:disconnect": (_msg, sendResponse) => {
    ws.disconnect();
    sendResponse({ type: "bg:disconnect", ok: true });
  },
  "popup:get-status": (_msg, sendResponse) => {
    const { status, url, hint } = ws.getStatus();
    sendResponse({ type: "bg:get-status", status, url, hint });
  },
  "popup:screenshot": (_msg, sendResponse) => {
    chrome.tabs.captureVisibleTab(chrome.windows.WINDOW_ID_CURRENT, { format: "png" })
      .then(() => sendResponse({ type: "bg:screenshot", ok: true }))
      .catch(() => sendResponse({ type: "bg:screenshot", ok: false }));
  },
  "popup:test": (_msg, sendResponse) => {
    sendResponse({ type: "bg:test", ok: true });
  },
};

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  const handler = handlers[msg.type as keyof MsgHandlers];
  if (!handler) return;
  handler(msg as never, sendResponse as never);
  return true;
});

// 初始化 tab 管理
tabs.initTabListeners();

// 启动时自动连接
ws.connect();
