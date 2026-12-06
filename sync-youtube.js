// ============================================================================
// SYNC-YOUTUBE.JS
// Busca automaticamente os vídeos reais do canal @ZenOnTheBeat1 no YouTube
// (sem precisar de API Key) e atualiza beats/beats.json e beats-data.js.
// Uso: node sync-youtube.js
// ============================================================================

const fs = require("fs");
const path = require("path");

const CHANNEL_URL = "https://www.youtube.com/@ZenOnTheBeat1/videos";

function parseBeatFromTitle(rawTitle) {
  // Se houver título entre aspas (ex: Offset x Metro Boomin "No Safety" Hard Trap), usa ele como nome do beat
  const quotedMatch = rawTitle.match(/"([^"]+)"/);
  let clean = quotedMatch ? quotedMatch[1].trim() : rawTitle.replace(/\[.*?\]|\(.*?\)/g, " ").trim();

  let bpm = 130;
  const bpmMatch = rawTitle.match(/(\d{2,3})\s*(?:BPM|PM)\b/i);
  if (bpmMatch) {
    bpm = Number(bpmMatch[1]);
  }

  let key = "—";
  const keyMatch = rawTitle.match(/(?:^|[\s\-_|([])([A-G](?:#|b)?m?)(?=$|[\s\-_|)\]]|\d)/);
  if (keyMatch) {
    key = keyMatch[1];
  }

  // Metadados conhecidos dos arquivos originais do produtor
  const knownMeta = {
    "no safety": { bpm: 130, key: "Cm" },
    "no truce": { bpm: 90, key: "Dm" },
    "freak": { bpm: 157, key: "Em" },
    "no price": { bpm: 120, key: "F#m" }
  };
  const known = knownMeta[clean.toLowerCase()];
  if (known) {
    bpm = known.bpm;
    key = known.key;
  }

  const lower = rawTitle.toLowerCase();
  let genre = "Trap";
  if (lower.includes("drill")) genre = "Drill";
  else if (lower.includes("r&b") || lower.includes("rnb")) genre = "R&B Trap";
  else if (lower.includes("pop")) genre = "Pop";
  else if (lower.includes("guitar")) genre = "Guitar Trap";
  else if (lower.includes("hard")) genre = "Hard Trap";

  const moodText = rawTitle
    .replace(/\[.*?\]/g, "")
    .replace(/"[^"]+"/g, "")
    .replace(/\b(?:free|type beat|2026|2025)\b/gi, "")
    .replace(/[|–\-]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();

  return {
    title: clean || rawTitle.slice(0, 40),
    bpm,
    key,
    genre,
    mood: moodText || "YouTube Release"
  };
}

function findVideoRenderers(obj, results = []) {
  if (!obj || typeof obj !== "object") return results;
  if (obj.videoRenderer && obj.videoRenderer.videoId) {
    results.push(obj.videoRenderer);
  }
  if (Array.isArray(obj)) {
    for (const item of obj) findVideoRenderers(item, results);
  } else {
    for (const key of Object.keys(obj)) {
      findVideoRenderers(obj[key], results);
    }
  }
  return results;
}

async function main() {
  console.log(`Fetching ${CHANNEL_URL}...`);
  const res = await fetch(CHANNEL_URL, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
      "Accept-Language": "en-US,en;q=0.9"
    }
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching channel page`);
  }

  const html = await res.text();
  const channelIdMatch =
    html.match(/"externalId":"(UC[a-zA-Z0-9_-]+)"/) ||
    html.match(/channel_id=(UC[a-zA-Z0-9_-]+)/) ||
    html.match(/"channelId":"(UC[a-zA-Z0-9_-]+)"/);
  const channelId = channelIdMatch ? channelIdMatch[1] : "";

  const beats = [];
  const seen = new Set();
  const gradients = [
    ["#ff5a1f", "#181818"],
    ["#7c5cff", "#1e1b4b"],
    ["#e63946", "#2b0912"],
    ["#06b6d4", "#0c2233"],
    ["#f59e0b", "#291d06"]
  ];

  const dataMatch = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
  if (dataMatch) {
    const ytData = JSON.parse(dataMatch[1]);
    const renderers = findVideoRenderers(ytData);
    for (const vr of renderers) {
      if (seen.has(vr.videoId)) continue;
      seen.add(vr.videoId);

      const rawTitle = vr.title?.runs?.map((r) => r.text).join("") || vr.title?.simpleText || "Untitled Beat";
      const parsed = parseBeatFromTitle(rawTitle);
      const duration = vr.lengthText?.simpleText || "—";
      const thumbs = vr.thumbnail?.thumbnails || [];
      const thumbnail = thumbs.length ? thumbs[thumbs.length - 1].url : `https://i.ytimg.com/vi/${vr.videoId}/hqdefault.jpg`;

      beats.push({
        id: `yt-${vr.videoId}`,
        title: parsed.title,
        rawTitle,
        genre: parsed.genre,
        bpm: parsed.bpm,
        key: parsed.key,
        duration,
        mood: "YouTube Release",
        tags: [parsed.genre, `${parsed.bpm} BPM`, parsed.key !== "—" ? parsed.key : "Beat"],
        coverGradient: gradients[beats.length % gradients.length],
        thumbnail,
        youtubeId: vr.videoId,
        youtubeUrl: `https://www.youtube.com/watch?v=${vr.videoId}`,
        exclusiveSold: false,
        featured: beats.length === 0
      });
    }
  }

  // Fallback via RSS oficial do YouTube (se ytInitialData mudou de formato)
  if (beats.length === 0 && channelId) {
    const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
    console.log(`Trying YouTube RSS feed: ${rssUrl}`);
    const rssRes = await fetch(rssUrl);
    if (rssRes.ok) {
      const xml = await rssRes.text();
      const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
      for (const entry of entries) {
        const vidMatch = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
        const titleMatch = entry.match(/<title>([^<]+)<\/title>/);
        if (!vidMatch || !titleMatch) continue;
        const videoId = vidMatch[1].trim();
        if (seen.has(videoId)) continue;
        seen.add(videoId);

        const rawTitle = titleMatch[1]
          .replace(/&amp;/g, "&")
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">");
        const parsed = parseBeatFromTitle(rawTitle);
        beats.push({
          id: `yt-${videoId}`,
          title: parsed.title,
          rawTitle,
          genre: parsed.genre,
          bpm: parsed.bpm,
          key: parsed.key,
          duration: "—",
          mood: parsed.mood,
          tags: [parsed.genre, `${parsed.bpm} BPM`, parsed.key !== "—" ? parsed.key : "Beat"],
          coverGradient: gradients[beats.length % gradients.length],
          thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          youtubeId: videoId,
          youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
          exclusiveSold: false,
          featured: beats.length === 0
        });
      }
    }
  }

  if (beats.length === 0) {
    throw new Error("No videos found on channel page");
  }

  // Atualiza beats/beats.json
  const beatsJsonPath = path.join(__dirname, "beats", "beats.json");
  fs.writeFileSync(beatsJsonPath, JSON.stringify(beats, null, 2), "utf8");

  // Atualiza channelId em config.json
  if (channelId) {
    const cfgPath = path.join(__dirname, "config.json");
    const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    if (cfg.youtubeSync) cfg.youtubeSync.channelId = channelId;
    fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2), "utf8");
  }

  // Atualiza FALLBACK_BEATS em beats-data.js
  const fallbackPath = path.join(__dirname, "beats-data.js");
  let fallbackContent = fs.readFileSync(fallbackPath, "utf8");
  const idx = fallbackContent.indexOf("const FALLBACK_BEATS =");
  if (idx !== -1) {
    fallbackContent =
      fallbackContent.slice(0, idx) +
      "const FALLBACK_BEATS = " +
      JSON.stringify(beats, null, 2) +
      ";\n";
    fs.writeFileSync(fallbackPath, fallbackContent, "utf8");
  }

  console.log(`Synced ${beats.length} beats from @ZenOnTheBeat1 (channelId: ${channelId || "unknown"})`);
  beats.forEach((b, i) => console.log(`  ${i + 1}. ${b.title} | ${b.bpm} BPM | ${b.key} | ${b.youtubeId}`));
}

main().catch((err) => {
  console.error("Sync failed:", err.message);
  process.exit(1);
});
