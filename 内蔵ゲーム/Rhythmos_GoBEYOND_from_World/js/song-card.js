const formatDuration = (seconds) => {
  if (typeof seconds === "string" && /^\d{1,2}:\d{2}$/.test(seconds.trim())) return "TIME " + seconds.trim();
  if (!Number.isFinite(Number(seconds)) || Number(seconds) <= 0) return "TIME --:--";
  const total = Math.floor(Number(seconds));
  return "TIME " + String(Math.floor(total / 60)).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0");
};

const getLevelLabel = (difficulties = {}) => {
  const values = Object.values(difficulties || {}).filter(value => Number.isFinite(Number(value)));
  if (!values.length) return "LEVEL --";
  return "LEVEL " + values.join(" / ");
};

export function renderSongCards(songs = []) {
  const list = document.getElementById("song-list");
  const template = document.getElementById("song-card-template");
  const empty = document.getElementById("song-empty");
  const count = document.getElementById("song-count");

  if (!list || !template || !empty || !count) {
    throw new Error("Song selection elements are missing.");
  }

  list.querySelectorAll(".song-card:not(#song-card-template)").forEach(card => card.remove());
  count.textContent = String(songs.length);
  empty.hidden = songs.length > 0;
  empty.style.display = songs.length > 0 ? "none" : "";

  songs.forEach(song => {
    if (!song || !song.id || !song.title) return;

    const card = template.cloneNode(true);
    card.removeAttribute("id");
    card.removeAttribute("hidden");
    card.dataset.songId = String(song.id);
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", song.audio ? "0" : "-1");
    card.setAttribute("aria-label", song.title + " / " + (song.artist || "Unknown Artist"));

    const jacket = card.querySelector(".song-jacket");
    const title = card.querySelector(".song-title");
    const artist = card.querySelector(".song-artist");
    const bpm = card.querySelector(".song-bpm");
    const duration = card.querySelector(".song-duration");
    const level = card.querySelector(".song-level");

    title.textContent = song.title;
    artist.textContent = song.artist || "Unknown Artist";
    bpm.textContent = Number.isFinite(Number(song.bpm)) && Number(song.bpm) > 0 ? "BPM " + song.bpm : "BPM --";
    duration.textContent = formatDuration(song.duration);
    level.textContent = getLevelLabel(song.difficulty || song.difficulties);

    if (song.jacket) {
      jacket.src = song.jacket;
      jacket.alt = song.title + " jacket";
      jacket.onerror = () => {
        jacket.removeAttribute("src");
        jacket.style.visibility = "hidden";
      };
    } else {
      jacket.removeAttribute("src");
      jacket.style.visibility = "hidden";
    }

    const launch = () => {
      if (!song.audio) {
        console.warn("Audio source is not set for:", song.id);
        return;
      }
      if (typeof window.initGame === "function") {
        window.initGame(song.audio, song.title, song.background || "");
      } else {
        console.error("Game start function is not available yet.");
      }
    };

    if (song.audio) {
      card.addEventListener("click", launch);
      card.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          launch();
        }
      });
    } else {
      card.style.cursor = "default";
      card.title = "この楽曲には音源がまだ登録されていません";
    }

    list.appendChild(card);
  });
}
