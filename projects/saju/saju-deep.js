/*
 * 집단 사주 심화 분석 (브라우저 전용, saju.js 위에서 동작)
 * - saju.js(Python과 결과가 같은 기본 계산)는 건드리지 않고, 그 결과의 네 기둥만 받아 계산한다.
 * - 저장된 옛 분석 기록도 네 기둥만 있으면 다시 계산된다.
 *
 * 내용
 *   1) 사람: 일간 강약(신강·신약), 필요한 기운(용신 근사), 십성 구성, 신살(역마·도화·화개·천을귀인·문창·양인·백호·괴강)
 *   2) 쌍 궁합: 오행 상생·상극 + 서로 필요한 기운을 채워 주는지 + 일간 합·충 + 일지 합·충·원진·형·해
 *      → tanh로 0~100에 펼쳐서 50 근처에 몰리지 않게 함
 *   3) 3인 이상: 여러 사람의 글자가 모여야 완성되는 삼합·방합·삼형, 3인 조합 점수, 그룹 안의 역할
 *   4) 시기: 올해부터 10년 세운(해마다의 간지)이 각 사람에게 맞는지, 그룹이 함께 좋은 해
 *
 * 한계: 월주가 절기 미반영 근사이고, 성별·대운을 쓰지 않는 단순화된 해석이다. 재미로 보는 참고용.
 */
(function (root) {
  "use strict";
  var S = root.Saju || (typeof require !== "undefined" ? require("./saju.js") : null);
  var CHEONGAN = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  var JIJI = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
  var GO = S.CHEONGAN_OHENG, JO = S.JIJI_OHENG, SAENG = S.SANGSAENG, GEUK = S.SANGGEUK, EL = S.OHENG_LIST;
  var MOTHER = {}; EL.forEach(function (e) { MOTHER[SAENG[e]] = e; });       // 나를 생하는 오행
  var CONTROLLER = {}; EL.forEach(function (e) { CONTROLLER[GEUK[e]] = e; }); // 나를 극하는 오행

  function key2(a, b) { return a < b ? a + b : b + a; }
  function setOf(list) { var o = {}; list.forEach(function (p) { o[key2(p[0], p[1])] = true; }); return o; }

  var STEM_HAP = { 갑기: "토", 을경: "금", 병신: "수", 정임: "목", 무계: "화" };
  var STEM_HAP_K = {}; Object.keys(STEM_HAP).forEach(function (k) { STEM_HAP_K[key2(k[0], k[1])] = STEM_HAP[k]; });
  var STEM_CHUNG = setOf(["갑경", "을신", "병임", "정계"]);
  var YUKHAP = setOf(["자축", "인해", "묘술", "진유", "사신", "오미"]);
  var CHUNG = setOf(["자오", "축미", "인신", "묘유", "진술", "사해"]);
  var WONJIN = setOf(["자미", "축오", "인유", "묘신", "진해", "사술"]);
  var HAE = setOf(["자미", "축오", "인사", "묘진", "신해", "유술"]);
  var HYEONG2 = setOf(["인사", "사신", "인신", "축술", "술미", "축미", "자묘"]);
  var SAMHAP = [
    { set: ["신", "자", "진"], el: "수", name: "신자진 수국(水局)" },
    { set: ["해", "묘", "미"], el: "목", name: "해묘미 목국(木局)" },
    { set: ["인", "오", "술"], el: "화", name: "인오술 화국(火局)" },
    { set: ["사", "유", "축"], el: "금", name: "사유축 금국(金局)" },
  ];
  var BANGHAP = [
    { set: ["인", "묘", "진"], el: "목", name: "인묘진 동방 목(木)" },
    { set: ["사", "오", "미"], el: "화", name: "사오미 남방 화(火)" },
    { set: ["신", "유", "술"], el: "금", name: "신유술 서방 금(金)" },
    { set: ["해", "자", "축"], el: "수", name: "해자축 북방 수(水)" },
  ];
  var SAMHYEONG = [
    { set: ["인", "사", "신"], name: "인사신 삼형(三刑)", text: "서로 밀어붙이는 힘이 커서 속도는 빠르지만 부딪히기 쉬운 조합" },
    { set: ["축", "술", "미"], name: "축술미 삼형(三刑)", text: "각자 고집이 단단해 버티는 힘은 크지만 양보가 어려운 조합" },
  ];
  function samhapOf(b) { for (var i = 0; i < SAMHAP.length; i++) if (SAMHAP[i].set.indexOf(b) >= 0) return SAMHAP[i]; }

  // 신살 기준표
  var SAL_BY_GROUP = { // 삼합 그룹 → 역마, 도화, 화개
    신자진: ["인", "유", "진"], 인오술: ["신", "묘", "술"], 사유축: ["해", "오", "축"], 해묘미: ["사", "자", "미"],
  };
  var CHEONEUL = { 갑: "축미", 무: "축미", 경: "축미", 을: "자신", 기: "자신", 병: "해유", 정: "해유", 신: "인오", 임: "사묘", 계: "사묘" };
  var MUNCHANG = { 갑: "사", 을: "오", 병: "신", 정: "유", 무: "신", 기: "유", 경: "해", 신: "자", 임: "인", 계: "묘" };
  var YANGIN = { 갑: "묘", 병: "오", 무: "오", 경: "유", 임: "자" };
  var BAEKHO = ["갑진", "을미", "병술", "정축", "무진", "임술", "계축"];
  var GOEGANG = ["경진", "경술", "임진", "임술", "무술"];
  var SAL_INFO = {
    역마: { hanja: "驛馬", text: "움직임·이동·변화의 기운. 출장·이사·해외·활동 반경이 넓은 일과 잘 맞습니다." },
    도화: { hanja: "桃花", text: "사람을 끄는 매력·인기의 기운. 무대·대중·관계에서 빛나지만 관계 정리가 중요합니다." },
    화개: { hanja: "華蓋", text: "예술·학문·종교처럼 깊이 파고드는 기운. 혼자 몰입하는 시간이 힘이 됩니다." },
    천을귀인: { hanja: "天乙貴人", text: "어려울 때 도와주는 사람이 나타나는 길신(吉神). 위기를 넘기는 힘입니다." },
    문창: { hanja: "文昌", text: "글·공부·시험·아이디어의 길신. 배우고 정리하는 일에 강합니다." },
    양인: { hanja: "羊刃", text: "칼날처럼 강한 추진력. 승부욕과 결단력이 크지만 과하면 다툼이 생깁니다." },
    백호: { hanja: "白虎", text: "강렬한 에너지와 존재감. 위기에 강하지만 무리하면 다치기 쉬워 조심이 필요합니다." },
    괴강: { hanja: "魁罡", text: "우두머리 기질의 강한 기운. 카리스마와 독립심이 크고 남의 간섭을 싫어합니다." },
  };

  var TEN = { // 일간 기준 오행 관계 → 십성 묶음
    same: { name: "비겁", role: "독립·추진", text: "자기 힘으로 밀고 나가는 기운" },
    out: { name: "식상", role: "표현·아이디어", text: "생각을 밖으로 꺼내 표현하고 만드는 기운" },
    wealth: { name: "재성", role: "실행·현실감각", text: "결과를 손에 쥐고 관리하는 기운" },
    power: { name: "관성", role: "책임·규율", text: "규칙을 세우고 책임지는 기운" },
    support: { name: "인성", role: "배움·보살핌", text: "받아들이고 배우며 감싸 주는 기운" },
  };
  function tenOf(dayEl, e) {
    if (e === dayEl) return "same";
    if (SAENG[dayEl] === e) return "out";
    if (GEUK[dayEl] === e) return "wealth";
    if (GEUK[e] === dayEl) return "power";
    return "support";
  }
  function tanh(x) { var a = Math.exp(2 * x); return (a - 1) / (a + 1); }
  function to100(raw, k) { return Math.round((50 + 50 * tanh(raw / k)) * 10) / 10; }

  // ---------- 1. 사람 ----------
  function person(name, pillars) {
    var stems = pillars.map(function (p) { return p[0]; }), branches = pillars.map(function (p) { return p[1]; });
    var dayGan = stems[2], dayEl = GO[dayGan];
    var counts = S.ohengCounts(pillars);
    // 강약: 월지(계절)에 가중치 3, 일지 1.5, 나머지 1. 일간 자신은 제외.
    var W = [[1, 1], [1, 3], [0, 1.5], [1, 1]], sup = 0, tot = 0;
    pillars.forEach(function (p, i) {
      [GO[p[0]], JO[p[1]]].forEach(function (e, j) {
        var w = W[i][j]; if (!w) return; tot += w;
        if (e === dayEl || e === MOTHER[dayEl]) sup += w;
      });
    });
    var ratio = sup / tot, strong = ratio >= 0.5;
    var fav, unfav;
    if (strong) { fav = [SAENG[dayEl], GEUK[dayEl], CONTROLLER[dayEl]]; unfav = [dayEl, MOTHER[dayEl]]; }
    else { fav = [MOTHER[dayEl], dayEl]; unfav = [SAENG[dayEl], GEUK[dayEl], CONTROLLER[dayEl]]; }
    fav.sort(function (a, b) { return counts[a] - counts[b]; });   // 가장 부족한 것이 1순위
    var primary = fav[0];
    var tens = { same: 0, out: 0, wealth: 0, power: 0, support: 0 };
    pillars.forEach(function (p, i) {
      if (i !== 2) tens[tenOf(dayEl, GO[p[0]])] += 1;
      tens[tenOf(dayEl, JO[p[1]])] += 1;
    });
    var topTen = Object.keys(tens).reduce(function (a, b) { return tens[b] > tens[a] ? b : a; }, "same");
    // 신살
    var sal = [], LABEL = ["연주", "월주", "일주", "시주"];
    function add(k, where) { for (var i = 0; i < sal.length; i++) if (sal[i].key === k) { if (sal[i].where.indexOf(where) < 0) sal[i].where.push(where); return; } sal.push({ key: k, where: [where] }); }
    var targets = {}; // 이 사람의 역마/도화/화개 지지 (연지·일지 기준)
    [0, 2].forEach(function (bi) {
      var g = samhapOf(branches[bi]), t = SAL_BY_GROUP[g.set.join("")];
      ["역마", "도화", "화개"].forEach(function (k, ki) {
        targets[k] = targets[k] || {}; targets[k][t[ki]] = true;
        branches.forEach(function (b, i) { if (i !== bi && b === t[ki]) add(k, LABEL[i]); });
      });
    });
    branches.forEach(function (b, i) {
      if (CHEONEUL[dayGan].indexOf(b) >= 0) add("천을귀인", LABEL[i]);
      if (MUNCHANG[dayGan] === b) add("문창", LABEL[i]);
      if (YANGIN[dayGan] === b) add("양인", LABEL[i]);
    });
    pillars.forEach(function (p, i) { if (BAEKHO.indexOf(p) >= 0) add("백호", LABEL[i]); });
    if (GOEGANG.indexOf(pillars[2]) >= 0) add("괴강", "일주");
    return {
      name: name, pillars: pillars, stems: stems, branches: branches, counts: counts,
      dom: EL.reduce(function (d, o) { return counts[o] > counts[d] ? o : d; }, EL[0]),
      dayGan: dayGan, dayEl: dayEl, ratio: ratio, strong: strong, fav: fav, unfav: unfav, primary: primary,
      tens: tens, topTen: topTen, sal: sal, salTargets: targets,
    };
  }
  function favWeight(p, e) { return e === p.primary ? 1 : p.fav.indexOf(e) >= 0 ? 0.55 : -0.6; }

  // ---------- 2. 쌍 궁합 ----------
  function rel(a, b, table) { return a !== b && table[key2(a, b)]; }
  function pair(A, B) {
    var parts = [];
    // (1) 오행 상생·상극 균형 (기존 궁합도와 같은 재료)
    var s = 0, g = 0;
    EL.forEach(function (o1) { EL.forEach(function (o2) {
      var w = A.counts[o1] * B.counts[o2]; if (!w) return;
      if (SAENG[o1] === o2 || SAENG[o2] === o1) s += w; else if (GEUK[o1] === o2 || GEUK[o2] === o1) g += w;
    }); });
    var bal = s + g ? (s - g) / (s + g) : 0;
    parts.push({ k: "오행 흐름", v: 0.9 * bal, t: "상생 " + s + " · 상극 " + g });
    // (2) 서로에게 필요한 기운을 갖고 있는가
    var ab = 0, ba = 0;
    EL.forEach(function (e) { ab += B.counts[e] * favWeight(A, e); ba += A.counts[e] * favWeight(B, e); });
    ab /= 8; ba /= 8;
    parts.push({ k: "서로 채워 줌", v: 1.1 * (ab + ba) / 2, t: B.name + "→" + A.name + " " + ab.toFixed(2) + ", " + A.name + "→" + B.name + " " + ba.toFixed(2) });
    // (3) 일간(나 자신) 관계
    var dg = 0, dt = "";
    if (STEM_HAP_K[key2(A.dayGan, B.dayGan)] && A.dayGan !== B.dayGan) { dg = 0.9; dt = "일간 " + A.dayGan + B.dayGan + "합 — 서로 끌리는 관계"; }
    else if (rel(A.dayGan, B.dayGan, STEM_CHUNG)) { dg = -0.7; dt = "일간 " + A.dayGan + B.dayGan + "충 — 생각의 방향이 정면으로 다름"; }
    else if (SAENG[A.dayEl] === B.dayEl || SAENG[B.dayEl] === A.dayEl) { dg = 0.35; dt = "일간이 서로 생(生)하는 사이"; }
    else if (GEUK[A.dayEl] === B.dayEl || GEUK[B.dayEl] === A.dayEl) { dg = -0.35; dt = "일간이 서로 극(剋)하는 사이"; }
    else { dg = 0.1; dt = "일간이 같은 오행 — 비슷한 성향"; }
    parts.push({ k: "일간 관계", v: dg, t: dt });
    // (4) 일지(배우자궁·가까운 관계) + (5) 나머지 지지 사이 합·충
    var da = A.branches[2], db = B.branches[2], dj = 0, djt = "일지 사이 특별한 작용 없음";
    if (rel(da, db, YUKHAP)) { dj = 0.8; djt = "일지 " + da + db + " 육합 — 가까이 있을수록 편한 사이"; }
    else if (da !== db && samhapOf(da) === samhapOf(db)) { dj = 0.45; djt = "일지 " + da + db + " 반합(" + samhapOf(da).name.split(" ")[0] + ") — 함께 같은 목표를 향함"; }
    else if (rel(da, db, CHUNG)) { dj = -0.8; djt = "일지 " + da + db + " 충 — 가까울수록 부딪힘"; }
    else if (rel(da, db, WONJIN)) { dj = -0.55; djt = "일지 " + da + db + " 원진 — 이유 없이 서운함이 쌓이기 쉬움"; }
    else if (rel(da, db, HYEONG2) || (da === db && "진오유해".indexOf(da) >= 0)) { dj = -0.45; djt = "일지 " + da + db + " 형 — 서로를 다그치기 쉬움"; }
    else if (rel(da, db, HAE)) { dj = -0.35; djt = "일지 " + da + db + " 해 — 작은 오해가 생기기 쉬움"; }
    parts.push({ k: "일지 관계", v: dj, t: djt });
    var hap = 0, ch = 0;
    A.branches.forEach(function (x, i) { B.branches.forEach(function (y, j) {
      if (i === 2 && j === 2) return;
      if (rel(x, y, YUKHAP)) hap++; if (rel(x, y, CHUNG)) ch++;
    }); });
    parts.push({ k: "그 밖의 합·충", v: 0.15 * hap - 0.15 * ch, t: "합 " + hap + " · 충 " + ch });
    var raw = parts.reduce(function (a, p) { return a + p.v; }, 0);
    return { a: A, b: B, raw: raw, score: to100(raw, 1.1), s: s, g: g, parts: parts };
  }

  // ---------- 3. 3인 이상 ----------
  function combos(n, k) {
    var out = [];
    (function go(start, acc) { if (acc.length === k) { out.push(acc.slice()); return; } for (var i = start; i < n; i++) { acc.push(i); go(i + 1, acc); acc.pop(); } })(0, []);
    return out;
  }
  // 여러 사람의 지지가 모여 완성되는 국(局). 그 사람을 대표하는 연지(띠)와 일지만 쓰고,
  // 한 사람 혼자서는 안 되며 2명 이상이 나눠 가져야 인정한다.
  var KEYB = [0, 2];
  function formations(people, defs, kind) {
    var res = [];
    defs.forEach(function (d) {
      var who = d.set.map(function (b) { return people.filter(function (p) { return KEYB.some(function (i) { return p.branches[i] === b; }); }); });
      if (who.some(function (w) { return !w.length; })) return;
      // 서로 다른 사람으로 세 글자를 채울 수 있는지, 아니면 최소 2명이 나눠 갖는지
      var names = {}; who.forEach(function (w) { w.forEach(function (p) { names[p.name] = true; }); });
      if (Object.keys(names).length < 2) return;
      res.push({ kind: kind, name: d.name, el: d.el, text: d.text, set: d.set, who: who.map(function (w) { return w.map(function (p) { return p.name; }); }) });
    });
    return res;
  }

  // ---------- 4. 시기 ----------
  function yearGanji(y) { var i = ((y - 4) % 60 + 60) % 60; return CHEONGAN[i % 10] + JIJI[i % 12]; }
  function yearLuck(p, y) {
    var gj = yearGanji(y), st = gj[0], br = gj[1], raw = 0, tags = [];
    raw += 0.8 * favWeight(p, GO[st]) + 1.0 * favWeight(p, JO[br]);
    var dz = p.branches[2];
    if (STEM_HAP_K[key2(st, p.dayGan)] && st !== p.dayGan) { raw += 0.4; tags.push("합(合): 좋은 인연·제안"); }
    if (rel(st, p.dayGan, STEM_CHUNG)) { raw -= 0.3; tags.push("천간충: 생각이 흔들림"); }
    if (rel(br, dz, YUKHAP) || (br !== dz && samhapOf(br) === samhapOf(dz))) { raw += 0.45; tags.push("일지와 합: 주변 도움"); }
    if (rel(br, dz, CHUNG)) { raw -= 0.5; tags.push("일지 충: 큰 변동·이동"); }
    if (p.salTargets.역마[br]) tags.push("역마: 이동·확장");
    if (p.salTargets.도화[br]) { raw += 0.15; tags.push("도화: 인기·주목"); }
    if (p.salTargets.화개[br]) tags.push("화개: 공부·몰입");
    if (CHEONEUL[p.dayGan].indexOf(br) >= 0) { raw += 0.3; tags.push("천을귀인: 도와주는 사람"); }
    return { year: y, ganji: gj, score: to100(raw, 1.5), tags: tags, el: [GO[st], JO[br]] };
  }

  // ---------- 전체 ----------
  function analyze(result, opt) {
    opt = opt || {};
    var people = result.members.map(function (n) { return person(n, result.pillars[n]); });
    var pairs = [];
    for (var i = 0; i < people.length; i++) for (var j = i + 1; j < people.length; j++) pairs.push(pair(people[i], people[j]));
    var pairOf = function (a, b) { for (var k = 0; k < pairs.length; k++) { var p = pairs[k]; if ((p.a === a && p.b === b) || (p.a === b && p.b === a)) return p; } };
    var forms = formations(people, SAMHAP, "삼합").concat(formations(people, BANGHAP, "방합"), formations(people, SAMHYEONG, "삼형"));
    var group = { counts: {} };
    EL.forEach(function (e) { group.counts[e] = people.reduce(function (a, p) { return a + p.counts[e]; }, 0); });
    // 그룹 점수: 쌍 점수 평균은 사람이 많을수록 50 근처로 모이므로, 인원수에 따른 흩어짐(0.8/√쌍 수)으로 나눠 표준화한다.
    // 그 위에 '사람이 모여서 생긴 구조'(삼합·방합은 +, 삼형은 −)를 인원수에 따른 기대 개수와 비교해 더한다.
    var n = people.length, P = pairs.length;
    var meanRaw = pairs.reduce(function (a, p) { return a + p.raw; }, 0) / P;
    var pos = forms.filter(function (f) { return f.kind !== "삼형"; }).length, neg = forms.length - pos;
    group.pairPart = (meanRaw - 0.12) / (0.8 / Math.sqrt(P));
    group.structPart = 0.45 * (pos - 0.55 * (n - 2.3)) - 0.45 * (neg - 0.15 * (n - 2.5));
    group.raw = group.pairPart + group.structPart;
    group.score = to100(group.raw, 1.8);
    // 3인 조합
    var trios = combos(people.length, 3).map(function (c) {
      var ps = c.map(function (k) { return people[k]; });
      var rs = [pairOf(ps[0], ps[1]), pairOf(ps[0], ps[2]), pairOf(ps[1], ps[2])];
      var f = formations(ps, SAMHAP, "삼합").concat(formations(ps, BANGHAP, "방합"), formations(ps, SAMHYEONG, "삼형"));
      var cover = EL.filter(function (e) { return ps.some(function (p) { return p.counts[e] > 0; }); }).length;
      var raw = (rs.reduce(function (a, r) { return a + r.raw; }, 0) / 3 - 0.12) / 0.46 + f.reduce(function (a, x) { return a + (x.kind === "삼형" ? -0.6 : 0.6); }, 0) + (cover === 5 ? 0.3 : 0) - 0.3;
      return { names: ps.map(function (p) { return p.name; }), raw: raw, score: to100(raw, 1.8), forms: f, cover: cover, pairs: rs };
    }).sort(function (a, b) { return b.score - a.score; });
    // 그룹 안의 역할
    var gdom = EL.reduce(function (d, o) { return group.counts[o] > group.counts[d] ? o : d; }, EL[0]);
    var weakest = EL.reduce(function (d, o) { return group.counts[o] < group.counts[d] ? o : d; }, EL[0]);
    var mean = {}; people.forEach(function (p) {
      var rs = pairs.filter(function (x) { return x.a === p || x.b === p; });
      mean[p.name] = rs.reduce(function (a, r) { return a + r.score; }, 0) / rs.length;
    });
    var hub = people.reduce(function (a, p) { return mean[p.name] > mean[a.name] ? p : a; }, people[0]);
    var keeper = people.reduce(function (a, p) { return p.counts[weakest] > a.counts[weakest] ? p : a; }, people[0]);
    var roles = {};
    people.forEach(function (p) {
      var r = [];
      if (p.dom === gdom) r.push({ k: "중심축", t: "그룹의 주된 기운(" + gdom + ")을 함께 이루는 사람" });
      else if (SAENG[p.dom] === gdom) r.push({ k: "에너지 공급", t: p.dom + "생" + gdom + " — 그룹의 중심 기운에 힘을 불어넣는 사람" });
      else if (SAENG[gdom] === p.dom) r.push({ k: "결과를 내는 사람", t: gdom + "생" + p.dom + " — 그룹의 힘을 받아 밖으로 결과를 내는 사람" });
      else if (GEUK[p.dom] === gdom) r.push({ k: "브레이크·조율", t: p.dom + "극" + gdom + " — 그룹이 한쪽으로 쏠릴 때 잡아 주는 사람" });
      else r.push({ k: "압박받는 자리", t: gdom + "극" + p.dom + " — 그룹의 주된 흐름에 눌리기 쉬워 배려가 필요한 사람" });
      if (p === hub) r.push({ k: "연결 고리", t: "다른 사람들과의 평균 궁합이 가장 높음 (" + mean[p.name].toFixed(1) + "점)" });
      if (p === keeper && p.counts[weakest] > 0) r.push({ k: weakest + " 보완", t: "그룹에서 가장 부족한 " + weakest + " 기운을 가장 많이 가진 사람" });
      r.push({ k: TEN[p.topTen].role, t: "십성 중 " + TEN[p.topTen].name + "이(가) 가장 많음 — " + TEN[p.topTen].text });
      roles[p.name] = r;
    });
    // 시기
    var start = opt.startYear || new Date().getFullYear(), N = opt.years || 10, years = [];
    for (var y = start; y < start + N; y++) years.push(y);
    var luck = {}; people.forEach(function (p) { luck[p.name] = years.map(function (y) { return yearLuck(p, y); }); });
    var groupLuck = years.map(function (y, k) {
      var sc = people.map(function (p) { return luck[p.name][k].score; });
      return { year: y, ganji: yearGanji(y), avg: Math.round(sc.reduce(function (a, v) { return a + v; }, 0) / sc.length * 10) / 10, good: sc.filter(function (v) { return v >= 65; }).length, bad: sc.filter(function (v) { return v < 35; }).length };
    });
    var salCount = {}; people.forEach(function (p) { p.sal.forEach(function (s) { (salCount[s.key] = salCount[s.key] || []).push(p.name); }); });
    return {
      people: people, pairs: pairs, forms: forms, group: group, gdom: gdom, weakest: weakest, trios: trios,
      roles: roles, mean: mean, hub: hub, years: years, luck: luck, groupLuck: groupLuck, salCount: salCount,
    };
  }

  var api = { analyze: analyze, SAL_INFO: SAL_INFO, TEN: TEN, yearGanji: yearGanji };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SajuDeep = api;
})(typeof self !== "undefined" ? self : this);
