import { element, replaceChildren } from "../core/dom.js";
import { avatarUrl, formatNumber, gameWinRate } from "../core/format.js";

const categoryOrder = ["天赋", "道具", "容器", "彩蛋", "其他"];

export function renderPlayerDetail(target, player, avatarBaseUrl) {
  const title = document.getElementById("dialog-player-name");
  if (title) title.removeAttribute("id");

  const name = element("h2", {
    text: player.nickname || player.qq,
    attrs: { id: "dialog-player-name" },
  });
  replaceChildren(target, [
    element("header", { className: "detail-header" }, [
      element("img", {
        className: "player-avatar",
        attrs: {
          src: avatarUrl(player.qq, avatarBaseUrl),
          alt: `${player.nickname || player.qq} 的 QQ 头像`,
          referrerpolicy: "no-referrer",
        },
      }),
      element("div", {}, [
        name,
        element("p", { text: `QQ ${player.qq} · 当前称号「${player.jobTitle || "无"}」` }),
        element("div", { className: "badges" }, detailBadges(player)),
      ]),
    ]),
    element("section", { className: "detail-stat-grid", attrs: { "aria-label": "玩家核心数据" } }, [
      detailStat("登神分数", player.scores?.ascension),
      detailStat("觐见分数", player.scores?.audience),
      detailStat("觐见排名", player.scores?.audienceRank > 0 ? `#${player.scores.audienceRank}` : "未上榜", false),
      detailStat("金币", player.scores?.gold),
    ]),
    gameSection(player),
    communitySection(player),
    titlesSection(player.titles || []),
    inventorySection(player.inventory || []),
  ]);
}

function detailBadges(player) {
  const badges = [badge(`信仰 · ${player.faith || "无"}`, "badge-faith")];
  if (player.identities?.truegod) {
    badges.push(badge(`真神·${player.identities.truegod.path}·${player.identities.truegod.godName}`, "badge-truegod"));
  }
  if (player.identities?.subgod) {
    badges.push(badge(`${player.identities.subgod.faith}·${player.identities.subgod.godName}`, "badge-subgod"));
  }
  if (player.class) badges.push(badge(`${player.class.type} · ${player.class.name}`, "badge-class"));
  if (player.club?.isMember) badges.push(badge("俱乐部会员", "badge-club"));
  if (player.support?.totalContribution > 0) badges.push(badge("爱发电支持者", "badge-support"));
  badges.push(badge(`弃誓 ${formatNumber(player.scores?.abandonCount)} 次`, ""));
  return badges;
}

function badge(text, className) {
  return element("span", { className: `badge ${className}`.trim(), text });
}

function detailStat(label, value, numeric = true) {
  return element("div", { className: "detail-stat" }, [
    element("small", { text: label }),
    element("strong", { text: numeric ? formatNumber(value) : value }),
  ]);
}

function gameSection(player) {
  const roulette = player.games?.roulette || {};
  const auction = player.games?.auction || {};
  const labyrinth = player.games?.labyrinth || {};
  const rouletteWins = (roulette.normalWins || 0) + (roulette.gamblerWins || 0) + (roulette.crazyWins || 0);
  return section("玩法履历", "当前核心玩法", [
    element("div", { className: "detail-games" }, [
      detailGame("恶魔轮盘", [
        ["等级 / 荣誉", `LV.${formatNumber(roulette.level)} / ${formatNumber(roulette.honor)}`],
        ["累计对局", formatNumber(roulette.totalPlays)],
        ["累计胜场", formatNumber(rouletteWins)],
        ["综合胜率", percent(gameWinRate(rouletteWins, roulette.totalPlays))],
      ]),
      detailGame("虚空竞标", [
        ["等级 / 荣誉", `LV.${formatNumber(auction.level)} / ${formatNumber(auction.honor)}`],
        ["累计竞标", formatNumber(auction.totalPlays)],
        ["违禁场", formatNumber(auction.forbiddenPlays)],
        ["总盈亏", formatNumber(auction.totalProfit)],
      ]),
      detailGame("愚昧迷宫", [
        ["等级 / 荣誉", `LV.${formatNumber(labyrinth.level)} / ${formatNumber(labyrinth.honor)}`],
        ["累计探索", formatNumber(labyrinth.totalPlays)],
        ["累计通关", formatNumber(labyrinth.wins)],
        ["悖论场", `${formatNumber(labyrinth.paradoxPlays)} / 胜 ${formatNumber(labyrinth.paradoxWins)}`],
      ]),
    ]),
  ]);
}

function detailGame(name, rows) {
  const list = element("dl");
  for (const [label, value] of rows) {
    list.append(element("div", {}, [
      element("dt", { text: label }),
      element("dd", { text: value }),
    ]));
  }
  return element("article", { className: "detail-game" }, [
    element("strong", { text: name }),
    list,
  ]);
}

function communitySection(player) {
  const support = player.support;
  const club = player.club || {};
  const collection = player.collection || {};
  const collectionTotal = (collection.normalTotal || 0) + (collection.limitedTotal || 0);
  const collectionRate = collectionTotal > 0 ? (collection.totalCollected || 0) / collectionTotal : 0;
  const highlightGroups = ["SP/SSS", "限定", "彩蛋"].map((group) => {
    const items = (collection.highlights || []).filter((item) => item.group === group);
    const collected = items.filter((item) => item.collected).length;
    return element("article", { className: "collection-highlight-group" }, [
      element("div", { className: "collection-highlight-head" }, [
        element("strong", { text: group }),
        element("span", { text: `${formatNumber(collected)}/${formatNumber(items.length)} 已点亮` }),
      ]),
      element("div", { className: "collection-highlight-items" }, items.length
        ? items.map((item) => element("span", {
          className: item.collected ? "is-collected" : "is-locked",
          text: `${item.collected ? "✓" : "×"} ${item.name}`,
        }))
        : [element("small", { text: "暂无此类图鉴" })]),
    ]);
  });

  return section("社区与收藏", "公开贡献记录", [
    element("div", { className: "detail-community-grid" }, [
      detailCommunityCard("爱发电支持", support ? [
        ["累计贡献", `¥ ${formatNumber(support.totalContribution)}`],
        ["确认订单", `${formatNumber(support.orderCount)} 笔`],
        ["椰子水股份", support.coconutRewardClaimed ? "股东" : "未持有"],
      ] : [["支持记录", "暂无公开记录"]]),
      detailCommunityCard("椰子水俱乐部", [
        ["当前状态", club.isMember ? "会员" : "非会员"],
        ["累计续费", `${formatNumber(club.renewalCount)} 次`],
        ["贡献金币", formatNumber(club.goldContributed)],
        ["贡献登神分", formatNumber(club.scoreContributed)],
      ]),
      detailCommunityCard("图鉴进度", [
        ["综合进度", percent(collectionRate)],
        ["常规图鉴", `${formatNumber(collection.normalCollected)}/${formatNumber(collection.normalTotal)}`],
        ["限定图鉴", `${formatNumber(collection.limitedCollected)}/${formatNumber(collection.limitedTotal)}`],
        ["累计点亮", `${formatNumber(collection.totalCollected)} 项`],
      ]),
    ]),
    element("div", { className: "collection-progress", attrs: { "aria-label": `图鉴完成度 ${percent(collectionRate)}` } }, [
      element("span", { attrs: { style: `width:${Math.max(0, Math.min(100, collectionRate * 100))}%` } }),
    ]),
    element("div", { className: "collection-highlight-grid" }, highlightGroups),
  ]);
}

function detailCommunityCard(name, rows) {
  return element("article", { className: "detail-community-card" }, [
    element("strong", { text: name }),
    element("dl", {}, rows.map(([label, value]) => element("div", {}, [
      element("dt", { text: label }),
      element("dd", { text: value }),
    ]))),
  ]);
}

function titlesSection(titles) {
  return section("称号陈列", `${formatNumber(titles.length)} 项`, [
    element("div", { className: "title-wrap" }, titles.length
      ? titles.map((title) => element("span", { className: "title-chip", text: `✦ ${title}` }))
      : [element("span", { className: "badge", text: "尚未获得公开称号" })]),
  ]);
}

function inventorySection(inventory) {
  const groups = new Map();
  for (const item of inventory) {
    const category = item.category || "其他";
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(item);
  }
  const categories = [
    ...categoryOrder.filter((category) => groups.has(category)),
    ...[...groups.keys()].filter((category) => !categoryOrder.includes(category)).sort(),
  ];
  const contents = categories.map((category) => {
    const items = groups.get(category).slice().sort((left, right) =>
      String(left.name).localeCompare(String(right.name), "zh-CN"));
    return element("div", { className: "inventory-group" }, [
      element("div", { className: "inventory-group-title", text: `${category} · ${formatNumber(items.length)} 类` }),
      element("div", { className: "inventory-chips" }, items.map((item) =>
        element("span", { className: "inventory-chip" }, [
          element("span", { className: `item-level level-tag ${levelClass(item.level)}`, text: item.level || "??" }),
          element("span", { text: item.name }),
          element("strong", { text: `×${formatNumber(item.count)}` }),
        ]))),
    ]);
  });
  return section("公开藏品", `${formatNumber(inventory.length)} 类物品`, contents.length
    ? contents
    : [element("span", { className: "badge", text: "暂无公开藏品" })]);
}

function section(title, note, children) {
  return element("section", { className: "detail-section" }, [
    element("div", { className: "detail-section-head" }, [
      element("h3", { text: title }),
      element("span", { text: note }),
    ]),
    ...children,
  ]);
}

function levelClass(level) {
  const suffixes = {
    "??": "0",
    D: "1",
    C: "2",
    B: "3",
    A: "4",
    S: "5",
    SS: "6",
    SSS: "7",
    SP: "8",
    EX: "ex",
    LT: "lt",
  };
  return `tag-${suffixes[level] || "unknown"}`;
}

function percent(value) {
  return `${Number((value * 100).toFixed(1))}%`;
}
