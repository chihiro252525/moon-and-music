/**
 * songs.js
 * 月をテーマにしたローカル楽曲データ（日本語・英語）です。
 * 曲を追加・編集したいときは、この配列に要素を追加するだけで反映されます。
 *
 * ※ spotifyUrl / youtubeUrl は各サービスの検索ページを開くURLを自動生成しているため、
 *   リンク切れを起こさずに楽曲を探して再生できます。
 *   特定の楽曲ページを直接開きたい場合は、各曲に spotifyUrl や youtubeUrl を直接指定できます。
 */

const MOON_SONGS = [
  // ===== 日本語の楽曲 =====
  {
    title: "今宵の月のように",
    artist: "エレファントカシマシ",
    language: "日本語",
    genre: "ロック"
  },
  {
    title: "三日月",
    artist: "絢香",
    language: "日本語",
    genre: "ポップ / バラード"
  },
  {
    title: "月光",
    artist: "鬼束ちひろ",
    language: "日本語",
    genre: "オルタナティブ"
  },
  {
    title: "満月の夕",
    artist: "ソウル・フラワー・ユニオン",
    language: "日本語",
    genre: "フォークロック"
  },
  {
    title: "ルナルナ",
    artist: "スピッツ",
    language: "日本語",
    genre: "ロック"
  },
  {
    title: "月光花",
    artist: "Janne Da Arc",
    language: "日本語",
    genre: "ロック"
  },
  {
    title: "月に吠える",
    artist: "ヨルシカ",
    language: "日本語",
    genre: "インディーロック"
  },
  {
    title: "月を見ていた",
    artist: "米津玄師",
    language: "日本語",
    genre: "ポップ / ロック"
  },
  {
    title: "ムーンソング",
    artist: "[Alexandros]",
    language: "日本語",
    genre: "ロック"
  },
  {
    title: "月のしずく",
    artist: "RUI",
    language: "日本語",
    genre: "バラード"
  },
  {
    title: "月のワルツ",
    artist: "諫山実生",
    language: "日本語",
    genre: "ポップ / フォーク"
  },
  {
    title: "MOON",
    artist: "レベッカ",
    language: "日本語",
    genre: "80s ロック"
  },
  {
    title: "ムーンライト伝説",
    artist: "DALI",
    language: "日本語",
    genre: "ポップ"
  },

  // ===== 英語の楽曲 =====
  {
    title: "Fly Me to the Moon",
    artist: "Frank Sinatra",
    language: "English",
    genre: "Jazz"
  },
  {
    title: "Talking to the Moon",
    artist: "Bruno Mars",
    language: "English",
    genre: "Pop / R&B"
  },
  {
    title: "Moonage Daydream",
    artist: "David Bowie",
    language: "English",
    genre: "Glam Rock"
  },
  {
    title: "Harvest Moon",
    artist: "Neil Young",
    language: "English",
    genre: "Folk Rock"
  },
  {
    title: "Moondance",
    artist: "Van Morrison",
    language: "English",
    genre: "Jazz Rock / Soul"
  },
  {
    title: "Walking on the Moon",
    artist: "The Police",
    language: "English",
    genre: "Rock / New Wave"
  },
  {
    title: "Dancing in the Moonlight",
    artist: "King Harvest",
    language: "English",
    genre: "Soft Rock"
  },
  {
    title: "Pink Moon",
    artist: "Nick Drake",
    language: "English",
    genre: "Indie Folk"
  },
  {
    title: "Man on the Moon",
    artist: "R.E.M.",
    language: "English",
    genre: "Alternative Rock"
  },
  {
    title: "Bad Moon Rising",
    artist: "Creedence Clearwater Revival",
    language: "English",
    genre: "Roots Rock"
  },
  {
    title: "Moonlight Shadow",
    artist: "Mike Oldfield",
    language: "English",
    genre: "Pop Rock"
  },
  {
    title: "Moon Song",
    artist: "Phoebe Bridgers",
    language: "English",
    genre: "Indie Folk"
  },
  {
    title: "Moon River",
    artist: "Audrey Hepburn",
    language: "English",
    genre: "Classic"
  }
];

/**
 * 楽曲データからSpotifyとYouTubeのリンクURLを生成します。
 *
 * @param {object} song MOON_SONGS内の1曲
 * @returns {{ spotify: string, youtube: string }}
 */
function getSongLinks(song) {
  const query = encodeURIComponent(`${song.artist} ${song.title}`);
  return {
    spotify: song.spotifyUrl || `https://open.spotify.com/search/${query}`,
    youtube: song.youtubeUrl || `https://www.youtube.com/results?search_query=${query}`
  };
}

/**
 * 現在の曲と重複しないように、指定された楽曲一覧からランダムで1曲を選びます。
 *
 * @param {Array<object>} songs 選択対象の楽曲一覧
 * @param {number} excludeIndex 前回表示した曲のインデックス（初回は -1）
 * @returns {{ song: object|null, index: number }}
 */
function pickRandomSong(songs, excludeIndex = -1) {
  if (songs.length === 0) {
    return { song: null, index: -1 };
  }

  if (songs.length === 1) {
    return { song: songs[0], index: 0 };
  }

  let nextIndex = excludeIndex;
  while (nextIndex === excludeIndex) {
    nextIndex = Math.floor(Math.random() * songs.length);
  }

  return {
    song: songs[nextIndex],
    index: nextIndex
  };
}
