/**
 * moon.js
 * 日付から月齢・輝面比（照明率）・月相名・月の形（SVG）を
 * JavaScriptだけで計算・描画するモジュールです。
 * 外部APIは一切使用せず、オフラインで動作します。
 */

// 朔望月（新月から次の新月までの平均日数）
const SYNODIC_MONTH = 29.530588853;

// 天文計算の基準時刻（J2000.0：2000年1月1日 12:00 UTC）
const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);

// 8つの月相情報（references/sample.html の表記に合わせています）
const MOON_PHASES = [
  {
    name: "新月",
    englishName: "New Moon",
    description:
      "月周期の第1段階です。太陽と地球の間に月が位置し、地球からは暗い面が向いているため見えにくくなります。星空観察に最適な夜です。"
  },
  {
    name: "三日月",
    englishName: "Waxing Crescent",
    description:
      "月周期の第2段階です。新月のあと、夕方から宵の西の空に細く光る弓のような姿を見せます。これから徐々に満ちていきます。"
  },
  {
    name: "上弦の月",
    englishName: "First Quarter",
    description:
      "月周期の第3段階です。月の右半分が明るく照らされる半月です。昼頃に昇り、夜半ごろ西の空へ沈みます。"
  },
  {
    name: "十三夜の月",
    englishName: "Waxing Gibbous",
    description:
      "月周期の第4段階です。上弦の月と満月の間に起こり、照らされる範囲が半分以上へと広がっていきます。満月まであと少しです。"
  },
  {
    name: "満月",
    englishName: "Full Moon",
    description:
      "月周期の第5段階です。地球から見て太陽の反対側に月があり、丸い円盤全体が明るく輝きます。一晩中夜空で見られます。"
  },
  {
    name: "更待月",
    englishName: "Waning Gibbous",
    description:
      "月周期の第6段階です。満月と下弦の月の間に起こり、徐々に照度が低くなっていきます。下弦の月まで照らされる範囲が少しずつ狭まります。"
  },
  {
    name: "下弦の月",
    englishName: "Last Quarter",
    description:
      "月周期の第7段階です。月の左半分が明るく照らされる半月です。真夜中ごろに昇り、明け方の空に美しく浮かびます。"
  },
  {
    name: "有明月",
    englishName: "Waning Crescent",
    description:
      "月周期の第8段階です。明け方の東の空に細く光る月です。新月へと向かい、もうすぐ新しい月の周期が始まります。"
  }
];

/**
 * 角度（度）をラジアンに変換します。
 */
function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * 0以上1未満の範囲に正規化します。
 */
function normalizeFraction(value) {
  return ((value % 1) + 1) % 1;
}

/**
 * 指定された日時から月齢・月相・輝面比などを計算します。
 * J2000.0を基準とした太陽と月の平均離角に楕円軌道の主要補正項を加えることで、
 * 実用上とても高い精度で月の満ち欠けを求めます（Jean Meeus の近似式に基づく）。
 *
 * @param {Date} date 計算対象の日時
 * @returns {object} 月の情報オブジェクト
 */
function calculateMoonInfo(date) {
  // J2000.0 からの経過日数とユリウス世紀
  const diffDays = (date.getTime() - J2000_MS) / 86400000;
  const julianCenturies = diffDays / 36525;

  // 平均離角 D、太陽の平均近点角 M、月の平均近点角 M'（度）
  const meanElongDeg = 297.8501921 + 445267.1114034 * julianCenturies;
  const sunAnomalyDeg = 357.5291092 + 35999.0502909 * julianCenturies;
  const moonAnomalyDeg = 134.9633964 + 477198.8675055 * julianCenturies;

  const meanElong = degToRad(meanElongDeg);
  const sunAnomaly = degToRad(sunAnomalyDeg);
  const moonAnomaly = degToRad(moonAnomalyDeg);

  // 真の離角（太陽と月の黄経差）の近似計算（度）
  const trueElongDeg =
    meanElongDeg +
    6.2886 * Math.sin(moonAnomaly) -
    2.1 * Math.sin(sunAnomaly) -
    1.274 * Math.sin(moonAnomaly - 2 * meanElong) +
    0.6583 * Math.sin(2 * meanElong);

  // 0（新月）〜 0.5（満月）〜 1（次の新月）に正規化した位相
  const phase = normalizeFraction(trueElongDeg / 360);

  // 月齢（0 〜 29.53日）
  const age = phase * SYNODIC_MONTH;

  // 輝面比（0〜100%）：新月0%、半月50%、満月100%
  const illumination = ((1 - Math.cos(2 * Math.PI * phase)) / 2) * 100;

  // 次の満月・次の新月までの概算日数
  const daysToFullMoon = normalizeFraction(0.5 - phase) * SYNODIC_MONTH;
  const daysToNewMoon = normalizeFraction(1 - phase) * SYNODIC_MONTH;

  // 月相インデックス（主要4相の前後を境に8区分）
  const phaseIndex = getPhaseIndex(phase);
  const phaseData = MOON_PHASES[phaseIndex];

  return {
    date,
    age,
    phase,
    illumination,
    daysToFullMoon,
    daysToNewMoon,
    phaseIndex,
    phaseName: phaseData.name,
    phaseEnglishName: phaseData.englishName,
    description: phaseData.description,
    isWaxing: phase < 0.5
  };
}

/**
 * 位相（0〜1）から8つの月相インデックス（0〜7）を返します。
 *
 * @param {number} phase 0〜1の位相
 * @returns {number} 0〜7のインデックス
 */
function getPhaseIndex(phase) {
  // 主要4相（新月・上弦・満月・下弦）はそれぞれの前後約0.9日（位相 ±0.03）を基準にする
  const margin = 0.03;

  if (phase < margin || phase >= 1 - margin) return 0; // 新月
  if (phase < 0.25 - margin) return 1; // 三日月
  if (phase < 0.25 + margin) return 2; // 上弦の月
  if (phase < 0.5 - margin) return 3; // 十三夜の月
  if (phase < 0.5 + margin) return 4; // 満月
  if (phase < 0.75 - margin) return 5; // 更待月
  if (phase < 0.75 + margin) return 6; // 下弦の月
  return 7; // 有明月
}

/**
 * 日付を「2026年12月29日（火）」形式に整形します。
 *
 * @param {Date} date
 * @returns {string}
 */
function formatJapaneseDate(date) {
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const weekday = weekdays[date.getDay()];
  return `${year}年${month}月${day}日（${weekday}）`;
}

/**
 * 位相（0〜1）に応じた「影の部分」のSVGパス文字列を作ります。
 * 北半球での見え方に合わせて、満ちていく時期（上弦側）は右側が明るく、
 * 欠けていく時期（下弦側）は左側が明るくなります。
 *
 * @param {number} phase 0〜1の位相
 * @param {number} cx 中心X座標
 * @param {number} cy 中心Y座標
 * @param {number} r 円の半径
 * @returns {string} SVG pathのd属性
 */
function buildShadowPath(phase, cx, cy, r) {
  const illuminationRatio = (1 - Math.cos(2 * Math.PI * phase)) / 2;

  // 満月付近は影なし
  if (illuminationRatio > 0.996) {
    return "";
  }

  // 新月付近は円全体を影にする
  if (illuminationRatio < 0.004) {
    return [
      `M ${cx} ${cy - r}`,
      `A ${r} ${r} 0 1 1 ${cx} ${cy + r}`,
      `A ${r} ${r} 0 1 1 ${cx} ${cy - r}`,
      "Z"
    ].join(" ");
  }

  // 明暗境界線（ターミネーター）の楕円横半径
  const terminatorX = Math.max(0.01, r * Math.abs(Math.cos(2 * Math.PI * phase)));
  const topY = cy - r;
  const bottomY = cy + r;

  if (phase < 0.5) {
    // 満ちていく月：右側が光り、左側に影が残る
    // 外側の左半円（上から下へ反時計回り）
    const outerArc = `M ${cx} ${topY} A ${r} ${r} 0 0 0 ${cx} ${bottomY}`;
    // 境界線（下から上へ）：三日月期は右に膨らみ(sweep=0)、十三夜期は左に膨らむ(sweep=1)
    const innerSweep = phase < 0.25 ? 0 : 1;
    const innerArc = `A ${terminatorX.toFixed(2)} ${r} 0 0 ${innerSweep} ${cx} ${topY} Z`;
    return `${outerArc} ${innerArc}`;
  }

  // 欠けていく月：左側が光り、右側に影がかかる
  // 外側の右半円（上から下へ時計回り）
  const outerArc = `M ${cx} ${topY} A ${r} ${r} 0 0 1 ${cx} ${bottomY}`;
  // 境界線（下から上へ）：更待月期は右に膨らみ(sweep=0)、有明月期は左に膨らむ(sweep=1)
  const innerSweep = phase < 0.75 ? 0 : 1;
  const innerArc = `A ${terminatorX.toFixed(2)} ${r} 0 0 ${innerSweep} ${cx} ${topY} Z`;
  return `${outerArc} ${innerArc}`;
}

/**
 * 指定されたコンテナ要素の中に月のSVGイラストを描画します。
 *
 * @param {HTMLElement} container 描画先の要素
 * @param {object} moonInfo calculateMoonInfo の戻り値
 */
function renderMoonSvg(container, moonInfo) {
  const size = 128;
  const cx = 64;
  const cy = 64;
  const r = 48;
  const shadowPath = buildShadowPath(moonInfo.phase, cx, cy, r);

  // 月の光彩とクレーター模様を組み合わせたSVG
  container.innerHTML = `
    <svg
      class="moon-svg"
      viewBox="0 0 ${size} ${size}"
      width="${size}"
      height="${size}"
      role="img"
      aria-label="今日の月の形：${moonInfo.phaseName}（月齢${moonInfo.age.toFixed(1)}日）"
    >
      <defs>
        <radialGradient id="moon-surface" cx="42%" cy="38%" r="65%">
          <stop offset="0%" stop-color="#fbfcff" />
          <stop offset="60%" stop-color="#e3e9f7" />
          <stop offset="100%" stop-color="#b9c6e0" />
        </radialGradient>
        <radialGradient id="moon-halo" cx="50%" cy="50%" r="50%">
          <stop offset="62%" stop-color="#aab7ff" stop-opacity="0.28" />
          <stop offset="82%" stop-color="#7c96e8" stop-opacity="0.09" />
          <stop offset="100%" stop-color="#090920" stop-opacity="0" />
        </radialGradient>
        <clipPath id="moon-clip">
          <circle cx="${cx}" cy="${cy}" r="${r}" />
        </clipPath>
      </defs>

      <!-- やわらかい月光のハロー -->
      <circle cx="${cx}" cy="${cy}" r="63" fill="url(#moon-halo)" />

      <!-- 月の本体 -->
      <g clip-path="url(#moon-clip)">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#moon-surface)" />

        <!-- 控えめな月の海・クレーター模様 -->
        <ellipse cx="48" cy="46" rx="14" ry="11" fill="#a8b4cd" opacity="0.28" />
        <ellipse cx="78" cy="52" rx="11" ry="14" fill="#9da9c4" opacity="0.24" />
        <ellipse cx="56" cy="75" rx="17" ry="10" fill="#a3afc9" opacity="0.2" />
        <circle cx="80" cy="78" r="8" fill="#9ba7c2" opacity="0.2" />
        <circle cx="42" cy="64" r="5" fill="#94a0bc" opacity="0.22" />
        <circle cx="67" cy="36" r="6" fill="#9eaac6" opacity="0.18" />

        <!-- 月の満ち欠けによる影（地球照をイメージして薄く月面を残す） -->
        ${shadowPath ? `<path d="${shadowPath}" fill="#0a0d26" fill-opacity="0.88" />` : ""}
      </g>

      <!-- 輪郭が夜空になじむ細いリムライト -->
      <circle
        cx="${cx}"
        cy="${cy}"
        r="${r}"
        fill="none"
        stroke="#aac8ff"
        stroke-opacity="0.25"
        stroke-width="1"
      />
    </svg>
  `;
}
