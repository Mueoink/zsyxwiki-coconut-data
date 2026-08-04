import { element, replaceChildren } from "../core/dom.js";
import { formatCompactNumber, formatNumber, formatPercent } from "../core/format.js";

export function renderCommunity(target, players, aggregate) {
  const supporters = players.filter((player) => player.support && (
    player.support.totalContribution > 0 || player.support.orderCount > 0
  ));
  const totalContribution = supporters.reduce(
    (sum, player) => sum + (player.support?.totalContribution || 0),
    0,
  );
  const clubMembers = players.filter((player) => player.club?.isMember).length;
  const renewals = players.reduce((sum, player) => sum + (player.club?.renewalCount || 0), 0);
  const goldContributed = players.reduce((sum, player) => sum + (player.club?.goldContributed || 0), 0);
  const scoreContributed = players.reduce((sum, player) => sum + (player.club?.scoreContributed || 0), 0);
  const collectionRates = players
    .map((player) => {
      const collection = player.collection;
      const total = (collection?.normalTotal || 0) + (collection?.limitedTotal || 0);
      return total > 0 ? (collection.totalCollected || 0) / total : null;
    })
    .filter((rate) => rate !== null);
  const averageCollectionRate = collectionRates.length
    ? collectionRates.reduce((sum, rate) => sum + rate, 0) / collectionRates.length
    : 0;
  const collectedEntries = players.reduce(
    (sum, player) => sum + (player.collection?.totalCollected || 0),
    0,
  );
  const supportStats = aggregate?.support || {
    supporters: supporters.length,
    totalContribution,
    orderCount: supporters.reduce((sum, player) => sum + player.support.orderCount, 0),
  };
  const clubStats = aggregate?.club || {
    members: clubMembers,
    renewalCount: renewals,
    goldContributed,
    scoreContributed,
  };

  replaceChildren(target, [
    communityCard("爱发电支持", "is-support", formatNumber(supportStats.supporters), "位累计支持者", [
      ["累计贡献", `¥ ${formatNumber(supportStats.totalContribution)}`],
      ["已确认订单", formatNumber(supportStats.orderCount)],
    ]),
    communityCard("椰子水俱乐部", "is-club", formatNumber(clubStats.members), "位当前会员", [
      ["累计续费", `${formatNumber(clubStats.renewalCount)} 次`],
      ["贡献金币", formatCompactNumber(clubStats.goldContributed)],
      ["贡献登神分", formatCompactNumber(clubStats.scoreContributed)],
    ]),
    communityCard("玩家图鉴", "is-collection", formatPercent(averageCollectionRate), "平均点亮进度", [
      ["累计点亮记录", formatNumber(collectedEntries)],
      ["公开图鉴玩家", formatNumber(players.filter((player) => player.collection?.totalCollected > 0).length)],
    ]),
  ]);
}

function communityCard(title, tone, primary, label, rows) {
  return element("article", { className: `community-card ${tone}` }, [
    element("div", { className: "community-card-head" }, [
      element("span", { className: "community-card-mark", attrs: { "aria-hidden": "true" } }),
      element("strong", { text: title }),
    ]),
    element("div", { className: "community-card-primary" }, [
      element("strong", { text: primary }),
      element("span", { text: label }),
    ]),
    element("dl", { className: "community-card-meta" }, rows.map(([name, value]) =>
      element("div", {}, [element("dt", { text: name }), element("dd", { text: value })]))),
  ]);
}
