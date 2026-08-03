import { SITE_CONFIG } from "./config.js";
import { loadPublicData } from "./core/api.js";
import { formatDateTime, formatNumber } from "./core/format.js";
import { getState, setFilters, setState, subscribe } from "./core/state.js";
import { renderOverview } from "./components/overview.js";
import { renderRanking } from "./components/rankings.js";
import {
  filterAndSortPlayers,
  populateFaithFilter,
  renderPlayers,
} from "./components/players.js";
import { renderPlayerDetail } from "./components/player-detail.js";

const PLAYER_PAGE_SIZE = 20;
const HISTORY_VERSION_PATTERN = /^\d{17}$/;
let visiblePlayerLimit = PLAYER_PAGE_SIZE;
let activeManifestUrl = SITE_CONFIG.manifestUrl;
let activeHistoryVersion = null;

const refs = {
  refreshButton: document.getElementById("refresh-button"),
  connectionDot: document.getElementById("connection-dot"),
  connectionLabel: document.getElementById("connection-label"),
  dataVersion: document.getElementById("data-version"),
  dataVersionLabel: document.getElementById("data-version-label"),
  generatedAt: document.getElementById("generated-at"),
  playerTotal: document.getElementById("player-total"),
  sourceName: document.getElementById("source-name"),
  notice: document.getElementById("site-notice"),
  summaryGrid: document.getElementById("summary-grid"),
  gameGrid: document.getElementById("game-grid"),
  rankingTabs: document.getElementById("ranking-tabs"),
  rankingContent: document.getElementById("ranking-content"),
  search: document.getElementById("player-search"),
  faithFilter: document.getElementById("faith-filter"),
  sort: document.getElementById("player-sort"),
  playerGrid: document.getElementById("player-grid"),
  playerLoadMore: document.getElementById("player-load-more"),
  playerResultCount: document.getElementById("player-result-count"),
  emptyState: document.getElementById("empty-state"),
  dialog: document.getElementById("player-dialog"),
  dialogClose: document.getElementById("dialog-close"),
  playerDetail: document.getElementById("player-detail"),
  manifestLink: document.getElementById("manifest-link"),
  versionForm: document.getElementById("version-form"),
  historyVersion: document.getElementById("history-version"),
  versionHelp: document.getElementById("version-help"),
  latestVersion: document.getElementById("latest-version"),
};

setFilters({ ranking: SITE_CONFIG.defaultRanking, sort: SITE_CONFIG.defaultSort });
refs.sort.value = SITE_CONFIG.defaultSort;

refs.refreshButton.addEventListener("click", () => loadData(true, activeManifestUrl, activeHistoryVersion));
refs.search.addEventListener("input", () => updatePlayerFilters({ query: refs.search.value }));
refs.faithFilter.addEventListener("change", () => updatePlayerFilters({ faith: refs.faithFilter.value }));
refs.sort.addEventListener("change", () => updatePlayerFilters({ sort: refs.sort.value }));
refs.playerLoadMore.addEventListener("click", () => {
  visiblePlayerLimit += PLAYER_PAGE_SIZE;
  render(getState());
});
refs.rankingTabs.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-ranking]");
  if (!button) return;
  setFilters({ ranking: button.dataset.ranking });
});
refs.versionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const version = refs.historyVersion.value.trim();
  if (!HISTORY_VERSION_PATTERN.test(version)) {
    setVersionHelp("请输入完整的 17 位数字版本号。", true);
    refs.historyVersion.focus();
    return;
  }
  setVersionHelp("正在读取历史版本……", false);
  loadData(true, `${SITE_CONFIG.historicalManifestBaseUrl}manifest.${version}.json`, version);
});
refs.latestVersion.addEventListener("click", () => {
  refs.historyVersion.value = "";
  setVersionHelp("正在返回最新公开数据……", false);
  loadData(true, SITE_CONFIG.manifestUrl, null);
});
refs.dialogClose.addEventListener("click", () => refs.dialog.close());
refs.dialog.addEventListener("click", (event) => {
  if (event.target === refs.dialog) refs.dialog.close();
});

subscribe(render);
loadData(false);

async function loadData(manualRefresh, manifestUrl = activeManifestUrl, historyVersion = activeHistoryVersion) {
  visiblePlayerLimit = PLAYER_PAGE_SIZE;
  const previousData = getState().data;
  setState({ status: "loading", error: null });
  const snapshot = getEmbeddedSnapshot();
  if (window.location.protocol === "file:" && !historyVersion) {
    if (!snapshot) {
      setState({ status: "error", data: null, dataMode: null, error: "本地数据快照不存在" });
      showNotice("本地数据快照不存在，请重新生成静态发布文件。", true);
      return;
    }
    populateFaithFilter(refs.faithFilter, snapshot.players);
    setState({ status: "ready", data: snapshot, dataMode: "snapshot", error: null });
    if (manualRefresh) showNotice("本地版展示随网站附带的数据快照；重新生成静态文件即可更新。", false);
    return;
  }
  try {
    const data = await loadPublicData(manifestUrl, SITE_CONFIG.requestTimeoutMs);
    activeManifestUrl = manifestUrl;
    activeHistoryVersion = historyVersion;
    refs.manifestLink.href = manifestUrl;
    refs.historyVersion.value = historyVersion || "";
    populateFaithFilter(refs.faithFilter, data.players);
    setState({ status: "ready", data, dataMode: "live", error: null });
    setVersionHelp(historyVersion
      ? `正在展示历史版本 ${historyVersion}。`
      : "当前正在展示最新公开数据。", false);
    if (manualRefresh) showNotice(historyVersion
      ? `已切换至历史版本 ${historyVersion}。`
      : "已读取最新公开数据。", false);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const fallback = previousData || snapshot;
    if (fallback) {
      populateFaithFilter(refs.faithFilter, fallback.players);
      setState({ status: "ready", data: fallback, dataMode: previousData ? getState().dataMode : "snapshot", error: message });
      setVersionHelp(historyVersion
        ? `无法读取历史版本 ${historyVersion}，页面仍保留原有数据。`
        : "实时数据暂不可用，页面正在展示可用的备用数据。", true);
      showNotice(previousData
        ? `目标数据读取失败，已保留当前页面：${message}`
        : `实时数据暂不可用，已自动切换到随网站发布的数据快照：${message}`, true);
    } else {
      setState({ status: "error", data: null, dataMode: null, error: message });
      showNotice(`暂时无法读取公开数据：${message}`, true);
    }
  }
}

function render(state) {
  renderConnectionState(state);
  if (!state.data) return;

  const { manifest, players } = state.data;
  refs.dataVersion.textContent = manifest.dataVersion;
  refs.dataVersionLabel.textContent = activeHistoryVersion ? "历史数据版本" : "当前数据版本";
  refs.generatedAt.textContent = formatDateTime(manifest.generatedAt);
  refs.playerTotal.textContent = formatNumber(players.length);
  refs.sourceName.textContent = manifest.source?.name || "椰子水Bot数据";

  renderOverview(refs.summaryGrid, refs.gameGrid, state.data);
  updateRankingTabs(state.filters.ranking);
  renderRanking(
    refs.rankingContent,
    state.data.rankings[state.filters.ranking],
    SITE_CONFIG.qqAvatarBaseUrl,
    openPlayer,
  );

  const matchedPlayers = filterAndSortPlayers(players.slice(), state.filters);
  const visiblePlayers = matchedPlayers.slice(0, visiblePlayerLimit);
  renderPlayers(refs.playerGrid, visiblePlayers, SITE_CONFIG.qqAvatarBaseUrl, openPlayer);
  refs.playerResultCount.textContent = `显示 ${formatNumber(visiblePlayers.length)} / ${formatNumber(matchedPlayers.length)} 份匹配档案（共 ${formatNumber(players.length)} 份）`;
  refs.emptyState.hidden = matchedPlayers.length > 0;
  const remaining = Math.max(0, matchedPlayers.length - visiblePlayers.length);
  refs.playerLoadMore.hidden = remaining === 0;
  refs.playerLoadMore.textContent = remaining > 0
    ? `再加载 ${formatNumber(Math.min(PLAYER_PAGE_SIZE, remaining))} 个玩家（剩余 ${formatNumber(remaining)} 个）`
    : "已加载全部玩家";
}

function updatePlayerFilters(patch) {
  visiblePlayerLimit = PLAYER_PAGE_SIZE;
  setFilters(patch);
}

function renderConnectionState(state) {
  refs.refreshButton.disabled = state.status === "loading";
  refs.refreshButton.lastChild.textContent = state.status === "loading" ? " 正在同步" : " 刷新数据";
  refs.connectionDot.className = `status-dot is-${state.status === "idle" ? "loading" : state.status}`;
  refs.connectionLabel.textContent = state.status === "ready" && state.dataMode === "snapshot"
    ? "正在展示本地数据快照"
    : state.status === "ready" && activeHistoryVersion
      ? `正在展示历史版本 ${activeHistoryVersion}`
    : ({
    idle: "等待连接数据源",
    loading: "正在同步公开数据",
    ready: "数据源连接正常",
    error: "数据源连接异常",
  }[state.status]);
}

function setVersionHelp(message, isError) {
  refs.versionHelp.textContent = message;
  refs.versionHelp.classList.toggle("is-error", isError);
}

function updateRankingTabs(activeRanking) {
  for (const button of refs.rankingTabs.querySelectorAll("button[data-ranking]")) {
    button.setAttribute("aria-selected", String(button.dataset.ranking === activeRanking));
  }
}

function openPlayer(qq) {
  const player = getState().data?.players.find((candidate) => candidate.qq === qq);
  if (!player) return;
  renderPlayerDetail(refs.playerDetail, player, SITE_CONFIG.qqAvatarBaseUrl);
  if (!refs.dialog.open) refs.dialog.showModal();
}

function showNotice(message, isError) {
  refs.notice.textContent = message;
  refs.notice.className = `site-notice${isError ? " is-error" : ""}`;
  refs.notice.hidden = false;
  window.clearTimeout(showNotice.timeoutId);
  if (!isError) {
    showNotice.timeoutId = window.setTimeout(() => {
      refs.notice.hidden = true;
    }, 4_000);
  }
}

function getEmbeddedSnapshot() {
  const snapshot = window.__COCODATA_SNAPSHOT__;
  if (!snapshot?.manifest || !Array.isArray(snapshot.players) || !snapshot.rankings) return null;
  return snapshot;
}
