export type WsStatus = "disconnected" | "connecting" | "connected";

// ── MCP ↔ Extension 共享类型 ──────────
// 平台 Actions
type XueqiuAction =
  | { type: "mcp:xueqiu"; action: "stock-info"; args: [url: string] }
  | { type: "mcp:xueqiu"; action: "watchlist"; args: [] }
  | { type: "mcp:xueqiu"; action: "watchlist-manage"; args: [] };

// 通用 Actions
type ScreenshotAction = { type: "mcp:screenshot"; action: "capture"; args: [] };

export type Action = XueqiuAction | ScreenshotAction;

export type WsRequest = Action & { id: string };
export type WsResponse = { id: string; data: string };

// background → popup
export type ExtBroadcast =
  | { type: "bg:ws-status"; status: WsStatus; hint?: string }
  | { type: "bg:ws-message"; data: unknown };

// 消息 → 响应 类型映射
export type MsgTypeMap = {
  "popup:connect": {
    msg: { type: "popup:connect"; url: string };
    res: { type: "bg:connect"; ok: boolean };
  };
  "popup:disconnect": {
    msg: { type: "popup:disconnect" };
    res: { type: "bg:disconnect"; ok: boolean };
  };
  "popup:get-status": {
    msg: { type: "popup:get-status" };
    res: { type: "bg:get-status"; status: WsStatus; url: string; hint?: string };
  };
  "popup:screenshot": {
    msg: { type: "popup:screenshot" };
    res: { type: "bg:screenshot"; ok: boolean };
  };
  "popup:test": {
    msg: { type: "popup:test" };
    res: { type: "bg:test"; ok: boolean; hint?: string };
  };
};

export type MsgType = keyof MsgTypeMap;

export type MsgHandlers = {
  [T in MsgType]: (msg: MsgTypeMap[T]["msg"], sendResponse: (res: MsgTypeMap[T]["res"]) => void) => void;
};

export const DEFAULT_WS_URL = "ws://localhost:3100/ws";
