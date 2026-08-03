import { element, replaceChildren } from "../core/dom.js";
import { avatarUrl, formatNumber } from "../core/format.js";

const rankingLabels = {
  coins: "金币",
  ascension: "登神分",
  ladder: "觐见分",
};
const RANKING_DISPLAY_LIMIT = 15;

export function renderRanking(target, ranking, avatarBaseUrl, openPlayer) {
  if (!ranking?.items?.length) {
    replaceChildren(target, [element("div", { className: "empty-state" }, [
      element("strong", { text: "当前榜单暂无公开记录" }),
    ])]);
    return;
  }

  const list = element("ol", { className: "ranking-list" });
  for (const item of ranking.items.slice(0, RANKING_DISPLAY_LIMIT)) {
    const avatar = element("img", {
      className: "mini-avatar",
      attrs: {
        src: avatarUrl(item.qq, avatarBaseUrl),
        alt: "",
        loading: "lazy",
        referrerpolicy: "no-referrer",
      },
    });
    const player = element("div", { className: "ranking-player" }, [
      element("strong", { text: item.nickname || item.qq }),
      element("small", { text: `QQ ${item.qq}` }),
      element("div", {
        className: "ranking-value",
        text: `${formatNumber(item.value)} ${rankingLabels[ranking.type] || ""}`.trim(),
      }),
    ]);
    const row = element("li", {
      className: `ranking-item${item.rank <= 3 ? " is-top" : ""}`,
    }, [
      element("span", { className: "rank-number", text: item.rank }),
      avatar,
      player,
    ]);
    row.tabIndex = 0;
    row.setAttribute("role", "button");
    row.setAttribute("aria-label", `查看 ${item.nickname || item.qq} 的玩家档案`);
    row.addEventListener("click", () => openPlayer(item.qq));
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openPlayer(item.qq);
      }
    });
    list.append(row);
  }
  replaceChildren(target, [list]);
}
