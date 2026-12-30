/**
 * popup.js
 * ポップアップ画面が開かれたときの初期化と、
 * 「Another Song」ボタンによる楽曲切り替えを制御します。
 */

// 現在表示中の曲インデックス（同じ曲が連続しないように記録）
let currentSongIndex = -1;
let customSongs = [];
let songChangeTimeout = null;
let pendingSong = null;
let pendingSaveSongs = null;
let pendingOnSaved = null;

function getAvailableSongs() {
  return [...MOON_SONGS, ...customSongs];
}

/**
 * 今日の月の情報を計算して画面に表示します。
 */
function renderTodayMoon() {
  const now = new Date();
  const moonInfo = calculateMoonInfo(now);

  const dateEl = document.getElementById("today-date");
  const visualEl = document.getElementById("moon-visual");
  const phaseNameEl = document.getElementById("moon-phase-name");
  const phaseEnEl = document.getElementById("moon-phase-en");
  const ageEl = document.getElementById("moon-age");
  const illuminationEl = document.getElementById("moon-illumination");
  const descEl = document.getElementById("moon-description");
  const countdownEl = document.getElementById("moon-countdown");

  dateEl.textContent = formatJapaneseDate(now);
  phaseNameEl.textContent = moonInfo.phaseName;
  phaseEnEl.textContent = moonInfo.phaseEnglishName;
  ageEl.textContent = `${moonInfo.age.toFixed(1)} 日`;
  illuminationEl.textContent = `${moonInfo.illumination.toFixed(1)}%`;
  descEl.textContent = moonInfo.description;

  // 次の満月・新月までの目安を表示
  if (moonInfo.phaseIndex === 4) {
    countdownEl.textContent = `今夜は満月です ・ 次の新月まで約 ${Math.round(moonInfo.daysToNewMoon)} 日`;
  } else if (moonInfo.phaseIndex === 0) {
    countdownEl.textContent = `今夜は新月です ・ 次の満月まで約 ${Math.round(moonInfo.daysToFullMoon)} 日`;
  } else {
    countdownEl.textContent = `次の満月まで約 ${Math.round(moonInfo.daysToFullMoon)} 日 ・ 次の新月まで約 ${Math.round(moonInfo.daysToNewMoon)} 日`;
  }

  renderMoonSvg(visualEl, moonInfo);
}

/**
 * 楽曲を画面に反映します。
 *
 * @param {object} song MOON_SONGS内の1曲
 */
function applySong(song) {
  const titleEl = document.getElementById("song-title");
  const artistEl = document.getElementById("song-artist");
  const languageEl = document.getElementById("song-language");
  const genreEl = document.getElementById("song-genre");
  const spotifyLinkEl = document.getElementById("spotify-link");
  const youtubeLinkEl = document.getElementById("youtube-link");

  const links = getSongLinks(song);

  titleEl.textContent = song.title;
  artistEl.textContent = song.artist;
  languageEl.textContent = song.language;
  genreEl.textContent = song.genre;
  spotifyLinkEl.href = links.spotify;
  youtubeLinkEl.href = links.youtube;
}

/**
 * 曲の切り替えアニメーション完了後に新しい曲を表示します。
 */
function finishSongChange() {
  if (pendingSong) {
    applySong(pendingSong);
    pendingSong = null;
  }

  const songInfoEl = document.getElementById("song-info");
  songInfoEl.classList.remove("is-changing");
  songChangeTimeout = null;
}

/**
 * 別の月テーマ楽曲をランダムに選び、アニメーション付きで切り替えます。
 *
 * @param {boolean} animate 切り替えアニメーションを使うかどうか
 */
function showRandomSong(animate = true) {
  if (songChangeTimeout !== null) {
    window.clearTimeout(songChangeTimeout);
    songChangeTimeout = null;
  }
  pendingSong = null;

  const result = pickRandomSong(getAvailableSongs(), currentSongIndex);
  if (!result.song) {
    return;
  }

  currentSongIndex = result.index;
  const songInfoEl = document.getElementById("song-info");

  if (!animate) {
    songInfoEl.classList.remove("is-changing");
    applySong(result.song);
    return;
  }

  pendingSong = result.song;
  songInfoEl.classList.add("is-changing");
  songChangeTimeout = window.setTimeout(finishSongChange, 150);
}

function setCustomizerStatus(message, isError = false) {
  const statusEl = document.getElementById("customizer-status");
  statusEl.textContent = message;
  statusEl.classList.toggle("is-error", isError);
}

function setCustomizerControlsDisabled(disabled) {
  const controls = document.querySelectorAll(
    "#custom-song-form input, #custom-song-form select, #custom-song-form button, #custom-song-list button"
  );

  for (const control of controls) {
    control.disabled = disabled;
  }
}

/**
 * 楽曲削除完了時の処理です。
 */
function handleCustomSongRemoved() {
  currentSongIndex = -1;
  showRandomSong(false);
  setCustomizerStatus("楽曲を削除しました。");
}

/**
 * 「削除」ボタンが押されたときに該当のカスタム楽曲を削除します。
 *
 * @param {MouseEvent} event クリックイベント
 */
function handleRemoveCustomSongClick(event) {
  const targetIndex = Number(event.currentTarget.dataset.index);
  const updatedSongs = [];

  for (let i = 0; i < customSongs.length; i += 1) {
    if (i !== targetIndex) {
      updatedSongs.push(customSongs[i]);
    }
  }

  saveCustomSongs(updatedSongs, handleCustomSongRemoved);
}

/**
 * カスタム楽曲1件分のリスト要素（li）を作成します。
 *
 * @param {object} song 楽曲データ
 * @param {number} index 配列内のインデックス
 * @returns {HTMLLIElement}
 */
function createCustomSongItem(song, index) {
  const item = document.createElement("li");
  item.className = "custom-song-item";

  const description = document.createElement("span");
  description.className = "custom-song-description";
  description.textContent = `${song.title} — ${song.artist}`;

  const removeButton = document.createElement("button");
  removeButton.className = "remove-song-btn";
  removeButton.type = "button";
  removeButton.textContent = "削除";
  removeButton.dataset.index = String(index);
  removeButton.setAttribute("aria-label", `${song.title}を削除`);
  removeButton.addEventListener("click", handleRemoveCustomSongClick);

  item.append(description, removeButton);
  return item;
}

function renderCustomSongList() {
  const listEl = document.getElementById("custom-song-list");
  listEl.replaceChildren();

  for (let i = 0; i < customSongs.length; i += 1) {
    const item = createCustomSongItem(customSongs[i], i);
    listEl.append(item);
  }
}

/**
 * 1件の楽曲オブジェクトが必要なプロパティを持っているか判定します。
 *
 * @param {unknown} song 確認対象のデータ
 * @returns {boolean}
 */
function isValidCustomSong(song) {
  return Boolean(
    song &&
    typeof song.title === "string" &&
    typeof song.artist === "string" &&
    typeof song.language === "string" &&
    typeof song.genre === "string"
  );
}

function isCustomSongList(value) {
  return Array.isArray(value) && value.every(isValidCustomSong);
}

/**
 * chrome.storage.local が利用可能かどうかを確認します。
 *
 * @returns {boolean}
 */
function isStorageAvailable() {
  return Boolean(
    typeof chrome !== "undefined" &&
    chrome.storage &&
    chrome.storage.local
  );
}

/**
 * chrome.storage.local から読み込んだ楽曲データを反映します。
 *
 * @param {{ customSongs?: unknown }} result 読み込み結果
 */
function handleCustomSongsLoaded(result) {
  if (chrome.runtime && chrome.runtime.lastError) {
    setCustomizerStatus(`楽曲データを読み込めませんでした: ${chrome.runtime.lastError.message}`, true);
    showRandomSong(false);
    return;
  }

  if (!result || !isCustomSongList(result.customSongs)) {
    setCustomizerStatus("保存された楽曲データが正しくありません。", true);
    showRandomSong(false);
    return;
  }

  customSongs = result.customSongs;
  renderCustomSongList();
  setCustomizerControlsDisabled(false);
  setCustomizerStatus("");
  showRandomSong(false);
}

function loadCustomSongs() {
  setCustomizerControlsDisabled(true);
  setCustomizerStatus("保存した楽曲を読み込み中…");

  if (!isStorageAvailable()) {
    setCustomizerStatus("保存機能を利用できません。Chromeで拡張機能を再読み込みしてください。", true);
    showRandomSong(false);
    return;
  }

  chrome.storage.local.get({ customSongs: [] }, handleCustomSongsLoaded);
}

/**
 * chrome.storage.local への保存完了時の処理です。
 */
function handleCustomSongsSaved() {
  const savedSongs = pendingSaveSongs;
  const onSaved = pendingOnSaved;
  pendingSaveSongs = null;
  pendingOnSaved = null;

  if (chrome.runtime && chrome.runtime.lastError) {
    setCustomizerControlsDisabled(false);
    setCustomizerStatus(`楽曲を保存できませんでした: ${chrome.runtime.lastError.message}`, true);
    return;
  }

  if (Array.isArray(savedSongs)) {
    customSongs = savedSongs;
  }
  renderCustomSongList();
  setCustomizerControlsDisabled(false);

  if (typeof onSaved === "function") {
    onSaved();
  }
}

function saveCustomSongs(songs, onSaved) {
  if (!isStorageAvailable()) {
    setCustomizerStatus("保存機能を利用できません。Chromeで拡張機能を再読み込みしてください。", true);
    return;
  }

  pendingSaveSongs = songs;
  pendingOnSaved = onSaved;
  setCustomizerControlsDisabled(true);
  chrome.storage.local.set({ customSongs: songs }, handleCustomSongsSaved);
}

/**
 * カスタム楽曲の追加完了時の処理です。
 */
function handleCustomSongAdded() {
  document.getElementById("custom-song-form").reset();
  setCustomizerStatus("楽曲を追加しました。");
}

function handleCustomSongSubmit(event) {
  event.preventDefault();

  const titleEl = document.getElementById("custom-song-title");
  const artistEl = document.getElementById("custom-song-artist");
  const languageEl = document.getElementById("custom-song-language");
  const genreEl = document.getElementById("custom-song-genre");
  const title = titleEl.value.trim();
  const artist = artistEl.value.trim();

  if (!title || !artist) {
    setCustomizerStatus("曲名とアーティスト名を入力してください。", true);
    return;
  }

  const song = {
    title,
    artist,
    language: languageEl.value,
    genre: genreEl.value.trim() || "未分類"
  };

  saveCustomSongs([...customSongs, song], handleCustomSongAdded);
}

/**
 * ネットワーク接続状態に応じて、オンライン必要バッジと案内を更新します。
 */
function updateNetworkStatus() {
  const statusEl = document.getElementById("network-status");
  const offlineNoteEl = document.getElementById("offline-note");
  const isOnline = navigator.onLine;

  if (isOnline) {
    statusEl.textContent = "要ネット接続";
    statusEl.classList.remove("is-offline");
    offlineNoteEl.hidden = true;
  } else {
    statusEl.textContent = "オフライン中";
    statusEl.classList.add("is-offline");
    offlineNoteEl.hidden = false;
  }
}

/**
 * 「Another Song」ボタンが押されたときに別の曲を表示します。
 */
function handleAnotherSongClick() {
  showRandomSong(true);
}

/**
 * 「楽曲をカスタマイズ」ボタンでフォームの表示・非表示を切り替えます。
 */
function handleCustomizeToggleClick() {
  const customizeToggle = document.getElementById("customize-songs-toggle");
  const customizer = document.getElementById("song-customizer");
  const isExpanded = customizeToggle.getAttribute("aria-expanded") === "true";

  customizeToggle.setAttribute("aria-expanded", String(!isExpanded));
  customizer.hidden = isExpanded;
}

/**
 * 画面全体の初期化処理
 */
function initPopup() {
  renderTodayMoon();
  updateNetworkStatus();

  const anotherBtn = document.getElementById("another-song-btn");
  anotherBtn.addEventListener("click", handleAnotherSongClick);

  const customizeToggle = document.getElementById("customize-songs-toggle");
  customizeToggle.addEventListener("click", handleCustomizeToggleClick);

  document.getElementById("custom-song-form").addEventListener("submit", handleCustomSongSubmit);
  loadCustomSongs();

  window.addEventListener("online", updateNetworkStatus);
  window.addEventListener("offline", updateNetworkStatus);
}

document.addEventListener("DOMContentLoaded", initPopup);
