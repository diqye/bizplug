import type { WsStatus, ExtBroadcast, MsgTypeMap } from "../const";

const statusEl = document.getElementById("status")!;
const hintEl = document.getElementById("hint")!;
const urlEl = document.getElementById("url") as HTMLInputElement;
const connectBtn = document.getElementById("connect") as HTMLButtonElement;
const disconnectBtn = document.getElementById("disconnect") as HTMLButtonElement;

function render(status: WsStatus, hint?: string) {
  statusEl.textContent = status;
  statusEl.style.color =
    status === "connected" ? "#4CAF50" :
    status === "connecting" ? "#FF9800" :
    "#666";

  hintEl.textContent = hint ?? "";
  hintEl.style.display = hint ? "block" : "none";

  connectBtn.disabled = status === "connected" || status === "connecting";
  disconnectBtn.disabled = status !== "connected";
  urlEl.disabled = status === "connected" || status === "connecting";
}

async function refreshStatus() {
  const res: MsgTypeMap["popup:get-status"]["res"] = await chrome.runtime.sendMessage({ type: "popup:get-status" });
  if (res.type === "bg:get-status") {
    render(res.status, res.hint);
    urlEl.value = res.url;
  }
}

connectBtn.addEventListener("click", async () => {
  const url = urlEl.value.trim();
  await chrome.runtime.sendMessage({ type: "popup:connect", url });
});

disconnectBtn.addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "popup:disconnect" });
});

// 监听 background 广播
chrome.runtime.onMessage.addListener((msg: ExtBroadcast) => {
  if (msg.type === "bg:ws-status") render(msg.status, msg.hint);
});

refreshStatus();
