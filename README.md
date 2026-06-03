# BizPlug

AI Agent 业务适配层 — 将业务网页封装为插件，暴露业务接口给 Agent 调用。

不是通用浏览器自动化（如 Playwright），而是针对具体业务页面抽象出业务级 API，让 AI 直接操作业务逻辑而非 DOM 细节。

## 与通用浏览器自动化的区别

| | 通用自动化（Playwright 等） | 本项目 |
|---|---|---|
| 定位 | 通用浏览器操控 | 业务接口封装 |
| 接口粒度 | 打开页面 / 点击元素 / 输入文本 | 查看股票 / 获取自选 / 下单 |
| Content Script | 常驻注入 | 无，按需通过 `chrome.scripting.executeScript` 动态执行 |
| 谁理解页面 | AI 自己看 DOM 猜 | 插件封装好业务逻辑，AI 直接调用 |
| 新增平台 | AI 适配每个新页面 | 写一个 Plugin 即可 |

## 架构

```
AI Agent ←─ HTTP /mcp ─→ MCP Server ←─ WS /ws ─→ Extension ←─ DOM ─→ Browser
```

- **MCP Server** (`mcp/server.ts`) — 暴露业务接口，AI Agent 通过 HTTP 连接
- **Extension** (`src/`) — Chrome 扩展，业务插件载体，连接 MCP Server 并执行业务操作
- **Plugin** — 每个业务平台一个插件（如 `xueqiu`），将页面操作封装为业务 API
- **通信** — MCP → Extension 为主动方向（`sendAction`），Extension 只被动响应（`handleAction`）

## 快速开始

```bash
bun install
```

### 1. 启动 MCP Server

```bash
bun mcp
```

MCP 端点：`http://localhost:3100/mcp`
Extension WebSocket：`ws://localhost:3100/ws`

### 2. 加载扩展

```bash
bun run build
```

打开 `chrome://extensions/`，开启开发者模式，加载 `dist/` 目录。

### 3. 配置 AI 客户端

将以下内容写入 `.mcp.json`：

```json
{
  "mcpServers": {
    "bizplug": {
      "url": "http://localhost:3100/mcp"
    }
  }
}
```

## MCP 工具

### `screenshot`

截取当前浏览器可见页面，返回截图文件路径。

### `xueqiu`

雪球平台操作（渐进式披露，`args=['help']` 查看所有操作）：

| 操作 | 参数 | 说明 |
|------|------|------|
| `stock-info` | 股票页面 URL | 查看股票信息 |
| `watchlist` | — | 获取自选列表 |
| `watchlist-manage` | — | 管理自选股（TODO） |

**示例**

```
args=['stock-info', 'https://xueqiu.com/S/01810']
args=['watchlist']
args=['help']
```

### TODO

- [ ] `xueqiu watchlist-manage` — 自选股增删
- [ ] `xueqiu comment xx.txt` - 写评论
- `....`

## FAQ

**多个 Extension 能连接同一个 MCP Server 吗？**

不支持。MCP Server 仅支持单个 Extension 连接，后连接的会覆盖先前的。
