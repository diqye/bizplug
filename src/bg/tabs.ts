const MAX_TABS = 15;
const GROUP_TITLE = "Qin";

async function findVibeGroup() {
  const groups = await chrome.tabGroups.query({ title: GROUP_TITLE });
  return groups[0]?.id ?? null;
}

async function addToGroup(tabId: number) {
  const groupId = await findVibeGroup();
  try {
    if (groupId != null) {
      await chrome.tabs.group({ tabIds: [tabId], groupId });
    } else {
      const newGroupId = await chrome.tabs.group({ tabIds: [tabId] });
      await chrome.tabGroups.update(newGroupId, { title: GROUP_TITLE, color: "orange" });
    }
  } catch {
    // 分组失败（如跨窗口），忽略
  }
}

async function closeOldestTab() {
  const allTabs = await chrome.tabs.query({});
  const sorted = allTabs
    .filter((t) => t.id != null)
    .sort((a, b) => (a.lastAccessed ?? 0) - (b.lastAccessed ?? 0));
  if (sorted.length > 0 && sorted[0]!.id != null) {
    try {
      await chrome.tabs.remove(sorted[0]!.id);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

async function ensureTabSlot() {
  const allTabs = await chrome.tabs.query({});
  while (allTabs.length >= MAX_TABS) {
    const closed = await closeOldestTab();
    if (!closed) break;
  }
}

export async function openTab(url: string, refresh = false) {
  // 查找已打开的 tab（按分组查找）
  const bizGroupId = await findVibeGroup();
  if (bizGroupId != null) {
    const bizTabs = await chrome.tabs.query({ url: `${url}/*`, groupId: bizGroupId });
    for (const t of bizTabs) {
      if (t.id != null) {
        await chrome.tabs.update(t.id, { active: true });
        await chrome.windows.update(t.windowId!, { focused: true });
        if (refresh) await chrome.tabs.reload(t.id);
        return { tabId: t.id };
      }
    }
  }

  await ensureTabSlot();

  const tab = await chrome.tabs.create({ url, active: true });
  const tabId = tab.id!;
  await addToGroup(tabId);
  return { tabId };
}

export async function getInnerHTML(tabId: number, selector: string, delayMs = 0) {
  if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: (sel: string) => document.querySelector(sel)?.innerHTML ?? null,
    args: [selector],
  });
  return results[0]?.result as string | null;
}

export async function clickElement(tabId: number, selector: string, delayMs = 0) {
  if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
  return chrome.scripting.executeScript({
    target: { tabId },
    func: (sel: string) => {
      const el = document.querySelector<HTMLElement>(sel);
      el?.click();
    },
    args: [selector],
  });
}

export function initTabListeners() {}
