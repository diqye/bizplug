import * as tabs from "./tabs";

export async function stockInfo(url: string) {
  const { tabId } = await tabs.openTab(url, true);
  return await tabs.getInnerHTML(tabId, ".quote-container", 2000);
}

export async function watchlist() {
  const { tabId } = await tabs.openTab("https://xueqiu.com/", true);
  return await tabs.getInnerHTML(tabId, "#optional .optional_stocks", 3000);
}
