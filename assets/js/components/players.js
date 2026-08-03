import { element, replaceChildren, textList } from "../core/dom.js";
import { avatarUrl, formatNumber } from "../core/format.js";

export function playerSearchText(player) {
  return textList([
    player.qq,
    player.nickname,
    player.faith,
    player.jobTitle,
    player.class?.type,
    player.class?.name,
    player.identities?.subgod?.faith,
    player.identities?.subgod?.godName,
    player.identities?.truegod?.path,
    player.identities?.truegod?.godName,
    ...(player.titles || []),
  ]).toLocaleLowerCase("zh-CN");
}

export function filterAndSortPlayers(players, filters) {
  const query = filters.query.trim().toLocaleLowerCase("zh-CN");
  const filtered = players.filter((player) => {
    if (filters.faith && player.faith !== filters.faith) return false;
    return !query || playerSearchText(player).includes(query);
  });

  const score = {
    gold: (player) => player.scores?.gold || 0,
    ascension: (player) => player.scores?.ascension || 0,
    audience: (player) => player.scores?.audience || 0,
  }[filters.sort];
  return filtered.sort((left, right) => {
    if (score) return score(right) - score(left) || compareName(left, right);
    return compareName(left, right);
  });
}

export function renderPlayers(target, players, avatarBaseUrl, openPlayer) {
  replaceChildren(target, players.map((player) => playerCard(player, avatarBaseUrl, openPlayer)));
}

export function populateFaithFilter(select, players) {
  const selected = select.value;
  const faiths = [...new Set(players.map((player) => player.faith).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right, "zh-CN"));
  replaceChildren(select, [
    element("option", { text: "全部信仰", attrs: { value: "" } }),
    ...faiths.map((faith) => element("option", { text: faith, attrs: { value: faith } })),
  ]);
  if (faiths.includes(selected)) select.value = selected;
}

function playerCard(player, avatarBaseUrl, openPlayer) {
  const button = element("button", {
    className: "player-card",
    attrs: {
      type: "button",
      "aria-label": `查看 ${player.nickname || player.qq} 的完整档案`,
    },
  }, [
    element("div", { className: "player-card-head" }, [
      element("img", {
        className: "player-avatar",
        attrs: {
          src: avatarUrl(player.qq, avatarBaseUrl),
          alt: `${player.nickname || player.qq} 的 QQ 头像`,
          loading: "lazy",
          referrerpolicy: "no-referrer",
        },
      }),
      element("div", { className: "player-card-title" }, [
        element("h3", { text: player.nickname || player.qq }),
        element("p", { text: `QQ ${player.qq} · ${player.jobTitle || "暂无称号"}` }),
      ]),
    ]),
    element("div", { className: "badges" }, identityBadges(player)),
    element("div", { className: "player-stats" }, [
      miniStat("金币", player.scores?.gold),
      miniStat("登神分", player.scores?.ascension),
      miniStat("觐见分", player.scores?.audience),
    ]),
    element("div", { className: "player-card-foot" }, [
      element("span", { text: `${formatNumber(player.inventory?.length)} 类藏品` }),
      element("span", { text: `${formatNumber(player.titles?.length)} 项称号 · 查看详情 →` }),
    ]),
  ]);
  button.addEventListener("click", () => openPlayer(player.qq));
  return button;
}

function miniStat(label, value) {
  return element("div", {}, [
    element("small", { text: label }),
    element("strong", { text: formatNumber(value) }),
  ]);
}

function identityBadges(player) {
  const badges = [badge(player.faith || "无信仰", "badge-faith")];
  if (player.identities?.truegod) {
    badges.push(badge(`真神·${player.identities.truegod.path}·${player.identities.truegod.godName}`, "badge-truegod"));
  } else if (player.identities?.subgod) {
    badges.push(badge(`${player.identities.subgod.faith}·${player.identities.subgod.godName}`, "badge-subgod"));
  }
  if (player.class) badges.push(badge(`${player.class.type} · ${player.class.name}`, "badge-class"));
  if (player.club?.isMember) badges.push(badge("椰子水俱乐部会员", "badge-club"));
  if (player.support?.totalContribution > 0) badges.push(badge("爱发电支持者", "badge-support"));
  return badges;
}

function badge(text, className) {
  return element("span", { className: `badge ${className}`, text });
}

function compareName(left, right) {
  return String(left.nickname || left.qq).localeCompare(String(right.nickname || right.qq), "zh-CN", {
    numeric: true,
  });
}
