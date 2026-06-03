# chrome-vibe-using

Chrome 扩展，配合 AI Agent 操作浏览器上的具体业务。Extension 是 Agent 与业务页面之间的适配层，把页面操作封装成业务 API。

## 架构

```
Agent (AI) ←── WebSocket ──→ Chrome Extension ←── DOM ──→ 业务页面
```

- **background.ts** — Service Worker，维护 WebSocket 连接，接收 Agent 指令，分发到 content script
- **content.ts** — 注入业务页面，执行具体 DOM 操作，封装业务接口
- **popup/** — 扩展弹窗 UI（状态展示、连接配置等）

通信链路：Agent → WebSocket → background → chrome.tabs.sendMessage → content script

## 技术栈

- Bun（包管理、构建、运行）
- TypeScript
- Chrome Extension Manifest V3

## 构建

```sh
bun run build    # 输出到 dist/
```

构建产物为 `dist/` 目录，加载到 Chrome 即可使用。

## Bun 用法

- `bun <file>` 代替 `node <file>`
- `bun install` 代替 `npm install`
- `bun test` 代替 `jest`
- `Bun.serve()` 代替 `express`
- `Bun.$` 代替 `execa`
- `Bun.file` 代替 `node:fs` 的 readFile/writeFile
- Bun 自动加载 .env，不需要 dotenv
