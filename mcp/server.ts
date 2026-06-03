import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Action } from "../src/const";

const PORT = 3100;
const TMP_DIR = join(tmpdir(), "bizplug-screenshots");
mkdirSync(TMP_DIR, { recursive: true });
const pendingRequests = new Map<string, { resolve: (data: unknown) => void; reject: (err: Error) => void }>();
let extWs: any = null;

// ── MCP Server ─────────────────────────
const mcp = new McpServer({ name: "bizplug", version: "0.1.0" });
const mcpTransport = new WebStandardStreamableHTTPServerTransport({
  sessionIdGenerator: () => crypto.randomUUID(),
});

function sendAction(action: Action, timeoutMs = 300_000): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!extWs || extWs.readyState !== 1) {
      reject(new Error("Extension not connected"));
      return;
    }
    const id = crypto.randomUUID();
    const timeout = setTimeout(() => {
      pendingRequests.delete(id);
      reject(new Error("Timeout"));
    }, timeoutMs);
    pendingRequests.set(id, {
      resolve: (data) => { clearTimeout(timeout); pendingRequests.delete(id); resolve(data as string); },
      reject: (err) => { clearTimeout(timeout); pendingRequests.delete(id); reject(err); },
    });
    extWs!.send(JSON.stringify({ id, ...action }));
  });
}

// ── Tools ──────────────────────────────
mcp.registerTool("xueqiu", {
  description: "雪球平台操作（渐进式披露）：args=['help'] 查看所有操作；args=['action','help'] 查看参数；args=['action',...params] 执行",
  inputSchema: { args: z.array(z.string()).describe("CLI 风格参数") },
}, async ({ args }) => {
  const [action, ...rest] = args;

  if (!action || action === "help") {
    return { content: [{ type: "text" as const, text: "可用操作:\n- stock-info: stock-info 雪球url 查看股票信息\n- watchlist: 获取自选列表\n- watchlist-manage: 管理自选股" }] };
  }

  if (action === "stock-info") {
    if (rest[0] === "help" || rest.length === 0) {
      return { content: [{ type: "text" as const, text: "stock-info: 查看股票信息\n参数: args[1] — 股票页面URL\n示例: args=['stock-info', 'https://xueqiu.com/S/01810']" }] };
    }
    const result = await sendAction({ type: "mcp:xueqiu", action: "stock-info", args: rest as [string] });
    return { content: [{ type: "text" as const, text: result }] };
  }

  if (action === "watchlist") {
    if (rest[0] === "help") {
      return { content: [{ type: "text" as const, text: "watchlist: 获取自选列表\n无需参数\n示例: args=['watchlist']" }] };
    }
    const result = await sendAction({ type: "mcp:xueqiu", action: "watchlist", args: [] });
    return { content: [{ type: "text" as const, text: result }] };
  }

  if (action === "watchlist-manage") {
    return { content: [{ type: "text" as const, text: "请在手机雪球App中操作自选股" }] };
  }

  return { content: [{ type: "text" as const, text: `未知操作: ${action}\n使用 args=['help'] 查看所有操作` }] };
});

mcp.registerTool("screenshot", {
  description: "截取当前浏览器可见页面，返回截图文件路径",
  inputSchema: {},
}, async () => {
  const dataUrl = await sendAction({ type: "mcp:screenshot", action: "capture", args: [] });
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
  const filename = `screenshot-${Date.now()}.png`;
  const filepath = join(TMP_DIR, filename);
  await Bun.write(filepath, Buffer.from(base64, "base64"));
  return { content: [{ type: "text" as const, text: filepath }] };
});

// ---- Register capabilities after connecting to transport
await mcp.connect(mcpTransport);

// ── HTTP + WebSocket Server ────────────
const server = Bun.serve({
  port: PORT,
  async fetch(req, server) {
    const url = new URL(req.url);

    // MCP endpoint
    if (url.pathname === "/mcp") {
      return mcpTransport.handleRequest(req);
    }

    // WebSocket (Extension)
    if (url.pathname === "/ws") {
      if (req.method === "HEAD") return new Response(null, { status: 200 });
      if (server.upgrade(req)) return;
      return new Response("Upgrade failed", { status: 500 });
    }

    return new Response("Not found", { status: 404 });
  },
  websocket: {
    open(ws) {
      extWs = ws;
      console.error("[ext connected]");
    },
    message(ws, raw) {
      const data = JSON.parse(raw as string);
      if (data.id && pendingRequests.has(data.id)) {
        pendingRequests.get(data.id)!.resolve(data.data);
        return;
      }
      console.error("[ext push]", data);
    },
    close(ws) {
      extWs = null;
      console.error("[ext disconnected]");
    },
  },
});

console.log(`BizPlug MCP server running at http://localhost:${server.port}/mcp`);