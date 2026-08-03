import { element, replaceChildren } from "../core/dom.js";
import { formatCompactNumber, formatNumber, formatPercent } from "../core/format.js";

const summaryDefinitions = [
  { key: "players", label: "公开玩家", tone: "is-blue" },
  { key: "gold", label: "流通金币", tone: "is-gold" },
  { key: "ascension", label: "登神分总计", tone: "is-violet" },
  { key: "identities", label: "公开神位", tone: "is-green" },
];

export function renderOverview(summaryTarget, gamesTarget, data) {
  const { summary, games } = data;
  const values = {
    players: {
      value: formatNumber(summary.totalPlayers),
      note: `当前版本共 ${formatNumber(summary.totalPlayers)} 份授权档案`,
    },
    gold: {
      value: formatCompactNumber(summary.totalGold),
      note: `人均 ${formatCompactNumber(summary.averages?.gold)}`,
    },
    ascension: {
      value: formatCompactNumber(summary.totalAscensionScore),
      note: `人均 ${formatNumber(summary.averages?.ascensionScore)}`,
    },
    identities: {
      value: formatNumber((summary.identities?.subgods || 0) + (summary.identities?.truegods || 0)),
      note: `从神 ${formatNumber(summary.identities?.subgods)} · 真神 ${formatNumber(summary.identities?.truegods)}`,
    },
  };

  replaceChildren(summaryTarget, summaryDefinitions.map((definition) => {
    const value = values[definition.key];
    return element("article", { className: `summary-card ${definition.tone}` }, [
      element("small", { text: definition.label }),
      element("strong", { text: value.value }),
      element("p", { text: value.note }),
    ]);
  }));

  replaceChildren(gamesTarget, [
    gameCard({
      key: "roulette",
      name: "恶魔轮盘",
      badge: `${formatNumber(games.roulette?.participants)} 位参与者`,
      primary: formatNumber(games.roulette?.totalPlays),
      primaryLabel: "累计对局",
      progress: games.roulette?.winRate || 0,
      left: `胜场 ${formatNumber(games.roulette?.totalWins)}`,
      right: `胜率 ${formatPercent(games.roulette?.winRate)}`,
    }),
    gameCard({
      key: "auction",
      name: "虚空竞标",
      badge: `${formatNumber(games.auction?.participants)} 位参与者`,
      primary: formatNumber(games.auction?.totalPlays),
      primaryLabel: "累计竞标",
      progress: Math.min(1, (games.auction?.participants || 0) / Math.max(1, summary.totalPlayers)),
      left: "全服盈亏",
      right: formatNumber(games.auction?.totalProfit),
    }),
    gameCard({
      key: "labyrinth",
      name: "愚昧迷宫",
      badge: `${formatNumber(games.labyrinth?.participants)} 位参与者`,
      primary: formatNumber(games.labyrinth?.totalPlays),
      primaryLabel: "累计探索",
      progress: games.labyrinth?.winRate || 0,
      left: `通关 ${formatNumber(games.labyrinth?.totalWins)}`,
      right: `胜率 ${formatPercent(games.labyrinth?.winRate)}`,
    }),
  ]);
}

function gameCard(game) {
  return element("article", { className: `game-stat-card game-${game.key}` }, [
    element("div", { className: "game-card-head" }, [
      element("strong", { text: game.name }),
      element("span", { text: game.badge }),
    ]),
    element("div", { className: "game-stat-main" }, [
      element("strong", { text: game.primary }),
      element("span", { text: game.primaryLabel }),
    ]),
    element("div", { className: "metric-track", attrs: { "aria-hidden": "true" } }, [
      element("span", { attrs: { style: `width:${Math.max(0, Math.min(100, game.progress * 100))}%` } }),
    ]),
    element("div", { className: "game-stat-foot" }, [
      element("span", { text: game.left }),
      element("span", { text: game.right }),
    ]),
  ]);
}
