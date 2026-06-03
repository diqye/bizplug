import type { WsStatus } from "../const";
import { DEFAULT_WS_URL } from "../const";

export const state = {
  ws: null as WebSocket | null,
  wsStatus: "disconnected" as WsStatus,
  serverUrl: DEFAULT_WS_URL,
  hint: undefined as string | undefined,
  tabReadyMap: new Map<number, boolean>(),
};
