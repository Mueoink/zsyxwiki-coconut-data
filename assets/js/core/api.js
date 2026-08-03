function assertObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label}格式无效`);
  }
  return value;
}

function assertDescriptor(value, label) {
  const descriptor = assertObject(value, label);
  if (typeof descriptor.url !== "string" || !descriptor.url.startsWith("/data/")) {
    throw new Error(`${label}缺少有效 URL`);
  }
  return descriptor;
}

function descriptorUrl(manifestUrl, manifest, descriptor) {
  const dataOrigin = manifest.source?.dataDomain || new URL(manifestUrl).origin;
  return new URL(descriptor.url, `${dataOrigin.replace(/\/+$/, "")}/`).toString();
}

async function fetchJson(url, signal) {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-cache",
    signal,
  });
  if (!response.ok) throw new Error(`读取数据失败（HTTP ${response.status}）`);
  try {
    return await response.json();
  } catch {
    throw new Error("数据源返回了无效 JSON");
  }
}

function assertMatchingVersion(document, manifest, label) {
  if (document?.dataVersion !== manifest.dataVersion) {
    throw new Error(`${label}与索引版本不一致，请稍后刷新`);
  }
  return document;
}

export async function loadPublicData(manifestUrl, timeoutMs) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const cacheBustedManifestUrl = new URL(manifestUrl);
    cacheBustedManifestUrl.searchParams.set("_", Date.now().toString());
    const manifest = assertObject(
      await fetchJson(cacheBustedManifestUrl.toString(), controller.signal),
      "数据索引",
    );
    if (typeof manifest.dataVersion !== "string" || !manifest.files) {
      throw new Error("数据索引缺少版本或文件清单");
    }

    const descriptors = {
      players: assertDescriptor(manifest.files.players, "玩家数据"),
      summary: assertDescriptor(manifest.files.statistics?.summary, "汇总统计"),
      games: assertDescriptor(manifest.files.statistics?.games, "玩法统计"),
      coins: assertDescriptor(manifest.files.rankings?.coins, "金币榜"),
      ascension: assertDescriptor(manifest.files.rankings?.ascension, "登神分榜"),
      ladder: assertDescriptor(manifest.files.rankings?.ladder, "觐见之梯榜"),
    };

    const entries = await Promise.all(
      Object.entries(descriptors).map(async ([key, descriptor]) => {
        const document = await fetchJson(
          descriptorUrl(manifestUrl, manifest, descriptor),
          controller.signal,
        );
        return [key, assertMatchingVersion(document, manifest, descriptorLabel(key))];
      }),
    );
    const documents = Object.fromEntries(entries);
    if (!Array.isArray(documents.players.players)) throw new Error("玩家数据缺少玩家列表");

    return {
      manifest,
      players: documents.players.players,
      summary: documents.summary,
      games: documents.games.games,
      rankings: {
        coins: documents.coins,
        ascension: documents.ascension,
        ladder: documents.ladder,
      },
    };
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("连接数据源超时，请稍后重试");
    if (error instanceof TypeError) {
      throw new Error("浏览器无法读取数据源，请检查网络或 CDN 跨域（CORS）设置");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

function descriptorLabel(key) {
  return {
    players: "玩家数据",
    summary: "汇总统计",
    games: "玩法统计",
    coins: "金币榜",
    ascension: "登神分榜",
    ladder: "觐见之梯榜",
  }[key] || key;
}
