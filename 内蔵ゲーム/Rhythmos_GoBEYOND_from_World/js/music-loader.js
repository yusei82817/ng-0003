import { renderSongCards } from "./song-card.js";

// Resolve from this module file, not the document URL (also works inside Handows iframe).
const MUSIC_MAP_URL = new URL("../music_map.json", import.meta.url);
let lastMapSignature = "";

function showLoadError(error) {
  const list = document.getElementById("song-list");
  const empty = document.getElementById("song-empty");
  if (!list || !empty) return;

  list.querySelectorAll(".song-card:not(#song-card-template)").forEach(card => card.remove());
  empty.hidden = false;
  empty.className = "song-error";
  empty.innerHTML = "<strong>MUSIC DATA ERROR</strong><p>music_map.json を読み込めませんでした。<br>ファイルの配置とJSON形式を確認してください。</p>";
  console.error("[RhythmosGW] Music map load failed:", error);
}

export async function loadMusicMap() {
  try {
    const response = await fetch(MUSIC_MAP_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("HTTP " + response.status + " (" + response.url + ")");

    const musicMap = await response.json();
    if (!musicMap || !Array.isArray(musicMap.songs)) {
      throw new TypeError("music_map.json must contain a songs array.");
    }

    const signature = JSON.stringify(musicMap.songs);
    if (signature !== lastMapSignature) {
      renderSongCards(musicMap.songs);
      lastMapSignature = signature;
    }
    const empty = document.getElementById("song-empty");
    if (empty) {
      empty.className = "song-empty";
      empty.innerHTML = "<strong>NO MUSIC DATA</strong><p>music_map.json に楽曲情報が登録されると、<br>ここにソングカードが自動生成されます。</p>";
    }
    return musicMap;
  } catch (error) {
    showLoadError(error);
    return null;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadMusicMap();
  document.getElementById("refresh-songs")?.addEventListener("click", loadMusicMap);
  // Keep the catalogue synchronized while the selection screen remains open.
  window.setInterval(loadMusicMap, 30000);
});
