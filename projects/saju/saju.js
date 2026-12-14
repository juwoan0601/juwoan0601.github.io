/*
 * deploy/saju-app/app/saju.py 의 브라우저용 포팅 (Plan B: 서버 없이 정적 호스팅).
 * 계산 결과는 Python 버전과 동일해야 한다 — deploy/verify/check_saju_parity.py 로 대조 검증.
 * 절기 미반영 간이 계산이라는 한계도 Python 버전과 같다.
 */
(function (root) {
  "use strict";

  var CHEONGAN = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  var JIJI = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
  var CHEONGAN_OHENG = { 갑: "목", 을: "목", 병: "화", 정: "화", 무: "토", 기: "토", 경: "금", 신: "금", 임: "수", 계: "수" };
  var JIJI_OHENG = { 자: "수", 축: "토", 인: "목", 묘: "목", 진: "토", 사: "화", 오: "화", 미: "토", 신: "금", 유: "금", 술: "토", 해: "수" };
  var SANGSAENG = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" };
  var SANGGEUK = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" };
  var OHENG_LIST = ["목", "화", "토", "금", "수"];

  var REF_DAY_UTC = Date.UTC(1900, 0, 31); // 1900-01-31 = 갑진일
  var REF_ILJU_INDEX = 40;
  var MONTH_JIJI_ORDER = ["축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해", "자"];
  var FIRST_MONTH_GAN = { 0: 2, 5: 2, 1: 4, 6: 4, 2: 6, 7: 6, 3: 8, 8: 8, 4: 0, 9: 0 };
  var FIRST_HOUR_GAN = { 0: 0, 5: 0, 1: 2, 6: 2, 2: 4, 7: 4, 3: 6, 8: 6, 4: 8, 9: 8 };

  // Python의 % 는 음수에서도 양수를 돌려준다 — JS에서 같은 동작
  function mod(a, n) { return ((a % n) + n) % n; }

  // Python round(x, 1) 과 같은 결과 (정확히 .x5 인 경우 짝수 쪽으로 반올림)
  // toFixed는 정확한 이진값 기준으로 반올림하되 동점이면 큰 쪽을 고른다. 소수 첫째 자리에서의 정확한 동점은
  // x = n + 0.25 / 0.75 뿐이고(x*4가 홀수 정수), 그때만 Python처럼 짝수 쪽을 고른다. x*4는 오차 없이 계산된다.
  function round1(x) {
    var q = x * 4;
    if (Number.isInteger(q) && mod(q, 2) === 1) {
      var lo = Math.floor(x * 10) / 10, hi = Math.ceil(x * 10) / 10;
      return Math.round(lo * 10) % 2 === 0 ? lo : hi;
    }
    return Number(x.toFixed(1));
  }

  function sixtyGanji(i) { i = mod(i, 60); return CHEONGAN[i % 10] + JIJI[i % 12]; }
  function yearGanju(year) { return sixtyGanji(mod(year - 4, 60)); }

  function dayGanju(y, m, d) {
    var delta = Math.round((Date.UTC(y, m - 1, d) - REF_DAY_UTC) / 86400000);
    return sixtyGanji(REF_ILJU_INDEX + delta);
  }

  function monthGanju(year, month) {
    var jiji = MONTH_JIJI_ORDER[mod(month - 1, 12)];
    var firstGan = FIRST_MONTH_GAN[mod(year - 4, 10)];
    var ganIndex = mod(firstGan + (month - 1) - 1, 10);
    return CHEONGAN[ganIndex] + jiji;
  }

  function hourGanju(dayGan, hour) {
    var jijiIndex = Math.floor((hour + 1) / 2) % 12;
    var firstGan = FIRST_HOUR_GAN[CHEONGAN.indexOf(dayGan)];
    return CHEONGAN[(firstGan + jijiIndex) % 10] + JIJI[jijiIndex];
  }

  function ohengCounts(pillars) {
    var c = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    pillars.forEach(function (p) { c[CHEONGAN_OHENG[p[0]]] += 1; c[JIJI_OHENG[p[1]]] += 1; });
    return c;
  }

  /** birthDate: "YYYY-MM-DD", birthTime: "HH:MM" (input[type=date/time] 값 그대로) */
  function computeSaju(name, birthDate, birthTime) {
    var dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate || "");
    var tm = /^(\d{2}):(\d{2})$/.exec(birthTime || "");
    if (!dm || !tm) throw new Error("생년월일 또는 시각 형식이 올바르지 않습니다: " + name);
    var y = +dm[1], m = +dm[2], d = +dm[3], h = +tm[1], mi = +tm[2];
    var check = new Date(Date.UTC(y, m - 1, d));
    if (check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d || h > 23 || mi > 59) {
      throw new Error("존재하지 않는 날짜/시각입니다: " + name);
    }
    var dayP = dayGanju(y, m, d);
    var pillars = [yearGanju(y), monthGanju(y, m), dayP, hourGanju(dayP[0], h)];
    return { name: name, pillars: pillars, ohengCounts: ohengCounts(pillars) };
  }

  function pairCompatibility(a, b) {
    var saeng = 0, geuk = 0;
    OHENG_LIST.forEach(function (o1) {
      OHENG_LIST.forEach(function (o2) {
        var w = a.ohengCounts[o1] * b.ohengCounts[o2];
        if (w === 0) return;
        if (SANGSAENG[o1] === o2 || SANGSAENG[o2] === o1) saeng += w;
        else if (SANGGEUK[o1] === o2 || SANGGEUK[o2] === o1) geuk += w;
      });
    });
    var total = saeng + geuk;
    var harmony = total === 0 ? 50.0 : round1(50 + 50 * (saeng - geuk) / total);
    return { pair: [a.name, b.name], saeng_score: saeng, geuk_score: geuk, harmony: harmony };
  }

  function analyzeGroup(sajus) {
    if (sajus.length < 3) throw new Error("집단 궁합 분석은 최소 3명이 필요합니다.");
    var pairs = [];
    for (var i = 0; i < sajus.length; i++) {
      for (var j = i + 1; j < sajus.length; j++) pairs.push(pairCompatibility(sajus[i], sajus[j]));
    }
    var group = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    sajus.forEach(function (s) { OHENG_LIST.forEach(function (o) { group[o] += s.ohengCounts[o]; }); });
    var sum = pairs.reduce(function (acc, p) { return acc + p.harmony; }, 0);
    var dominant = OHENG_LIST[0];
    OHENG_LIST.forEach(function (o) { if (group[o] > group[dominant]) dominant = o; });
    var pillarsByName = {};
    sajus.forEach(function (s) { pillarsByName[s.name] = s.pillars; });
    return {
      members: sajus.map(function (s) { return s.name; }),
      pillars: pillarsByName,
      pair_results: pairs,
      group_oheng: group,
      average_harmony: round1(sum / pairs.length),
      missing_oheng: OHENG_LIST.filter(function (o) { return group[o] === 0; }),
      dominant_oheng: dominant,
    };
  }

  var api = {
    computeSaju: computeSaju, analyzeGroup: analyzeGroup, OHENG_LIST: OHENG_LIST,
    // 화면의 그래프/설명용 (계산 결과에는 영향 없음)
    CHEONGAN_OHENG: CHEONGAN_OHENG, JIJI_OHENG: JIJI_OHENG, SANGSAENG: SANGSAENG, SANGGEUK: SANGGEUK,
    ohengCounts: ohengCounts,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Saju = api;
})(typeof self !== "undefined" ? self : this);
