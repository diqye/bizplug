import type { WsStatus, ExtBroadcast, WsRequest } from "../const";
import { state } from "./state";
import * as xueqiu from "./xueqiu";

function broadcast(status: WsStatus, hint?: string) {
  state.wsStatus = status;
  state.hint = hint;
  const msg: ExtBroadcast = { type: "bg:ws-status", status, hint };
  chrome.runtime.sendMessage(msg).catch(() => {});
}

function wsSend(data: object) {
  if (state.ws?.readyState === WebSocket.OPEN) {
    state.ws.send(JSON.stringify(data));
  }
}

// ── handleAction: 处理 MCP 发来的命令 ──
type Reply = (data: string) => void;

const actionHandlers: Record<string, (msg: WsRequest, reply: Reply) => Promise<void>> = {
  "mcp:xueqiu": async (msg, reply) => {
    if (msg.action === "stock-info") {
      const html = await xueqiu.stockInfo(msg.args[0]);
      reply(html ?? "");
      return;
    }
    if (msg.action === "watchlist") {
      const html = await xueqiu.watchlist();
      reply(html ?? "");
      return;
    }
  },
  "mcp:screenshot": async (_msg, reply) => {
    const dataUrl = await chrome.tabs.captureVisibleTab(chrome.windows.WINDOW_ID_CURRENT, { format: "png" });
    reply(dataUrl);
  },
};

function handleAction(msg: WsRequest) {
  const handler = actionHandlers[msg.type];
  if (!handler) return;

  const reply: Reply = (data) => {
    if (msg.id) wsSend({ id: msg.id, data });
  };

  handler(msg, reply);
}

// ── 连接管理 ──────────────────────────
export async function connect(url?: string) {
  if (url) state.serverUrl = url;

  try {
    new URL(state.serverUrl);
  } catch {
    broadcast("disconnected", `Invalid URL: ${state.serverUrl}`);
    return false;
  }

  if (!state.serverUrl.startsWith("ws://") && !state.serverUrl.startsWith("wss://")) {
    broadcast("disconnected", "URL must start with ws:// or wss://");
    return false;
  }

  if (state.ws) state.ws.close();
  broadcast("connecting");

  try {
    const httpUrl = state.serverUrl.replace(/^ws/, "http");
    const res = await fetch(httpUrl, { method: "HEAD" });
    if (!res.ok && res.status !== 400) {
      broadcast("disconnected", "服务连接不上");
      return false;
    }
  } catch {
    broadcast("disconnected", "服务连接不上");
    return false;
  }

  try {
    state.ws = new WebSocket(state.serverUrl);
  } catch {
    broadcast("disconnected", "服务连接不上");
    return false;
  }

  state.ws.onopen = () => broadcast("connected");
  state.ws.onerror = () => broadcast("disconnected", "服务连接不上");
  state.ws.onclose = () => {
    state.ws = null;
    broadcast("disconnected");
  };
  state.ws.onmessage = (e) => {
    const data = JSON.parse(e.data as string);
    handleAction(data);
  };

  return true;
}

export function disconnect() {
  state.ws?.close();
  state.ws = null;
  broadcast("disconnected");
}

export function getStatus() {
  return { status: state.wsStatus, url: state.serverUrl, hint: state.hint };
}
