// ラフ×ラフ 8人タイプ診断 本体（data.js の内容を使って、決まった計算だけで判定します）
(() => {
  const PER_PAGE = 6;
  const answers = new Array(QUESTIONS.length).fill(null); // 1〜5
  let page = 0;
  const pages = Math.ceil(QUESTIONS.length / PER_PAGE);

  const $ = (id) => document.getElementById(id);
  const show = (id) => {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    $(id).classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ---------- 質問画面 ----------
  function renderPage() {
    const list = $("question-list");
    list.innerHTML = "";
    const start = page * PER_PAGE;
    QUESTIONS.slice(start, start + PER_PAGE).forEach((q, i) => {
      const idx = start + i;
      const box = document.createElement("div");
      box.className = "question";
      box.innerHTML = `<p>Q${idx + 1}. ${q.text}</p>`;
      const scale = document.createElement("div");
      scale.className = "scale";
      scale.innerHTML = '<span class="scale-label">当てはまらない</span>';
      for (let v = 1; v <= 5; v++) {
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", `${v}`);
        if (answers[idx] === v) b.classList.add("selected");
        b.addEventListener("click", () => {
          answers[idx] = v;
          scale.querySelectorAll("button").forEach((x) => x.classList.remove("selected"));
          b.classList.add("selected");
          updateNav();
        });
        scale.appendChild(b);
      }
      scale.insertAdjacentHTML("beforeend", '<span class="scale-label">当てはまる</span>');
      box.appendChild(scale);
      list.appendChild(box);
    });
    updateNav();
  }

  function updateNav() {
    const start = page * PER_PAGE;
    const pageDone = answers.slice(start, start + PER_PAGE).every((a) => a !== null);
    const total = answers.filter((a) => a !== null).length;
    $("btn-next").disabled = !pageDone;
    $("btn-next").textContent = page === pages - 1 ? "結果を見る" : "つぎへ";
    $("btn-prev").style.visibility = page === 0 ? "hidden" : "visible";
    $("progress-bar").style.width = `${(total / QUESTIONS.length) * 100}%`;
    $("progress-text").textContent = `${page + 1} / ${pages} ページ`;
  }

  // ---------- 判定 ----------
  // 各軸：6問の合計（逆向きの問いは 6−点）から 18 を引いて 6 で割り、−2〜＋2 にする
  function axisScores() {
    return AXES.map((ax) => {
      let sum = 0;
      QUESTIONS.forEach((q, i) => {
        if (q.axis !== ax.id) return;
        sum += q.plus ? answers[i] : 6 - answers[i];
      });
      return (sum - 18) / 6;
    });
  }

  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const norm = (a) => Math.sqrt(dot(a, a));

  // 向きの近さ（コサイン類似度）。全問「どちらでもない」など回答が0ベクトルのときは距離で代用
  function rank(you) {
    const ny = norm(you);
    return MEMBERS.map((m) => {
      let score;
      if (ny === 0) {
        const d = Math.sqrt(m.profile.reduce((s, x, i) => s + (x - you[i]) ** 2, 0));
        score = 1 - d / 10;
      } else {
        score = dot(you, m.profile) / (ny * norm(m.profile));
      }
      return { member: m, score };
    }).sort((a, b) => b.score - a.score || MEMBERS.indexOf(a.member) - MEMBERS.indexOf(b.member));
  }

  const toPct = (s) => Math.round(((s + 1) / 2) * 100); // −1〜1 を 0〜100% に

  function comboText(a, b) {
    const ids = MEMBERS.map((m) => m.id);
    const key = [a.id, b.id].sort((x, y) => ids.indexOf(x) - ids.indexOf(y)).join("-");
    return COMBOS[key] || "";
  }

  // ---------- 結果画面 ----------
  function imageHTML(m) {
    return `<div class="result-image" style="border-color:${m.color};background:${m.color}">
      <img src="${m.image}" alt="${m.nick}" onerror="var p=this.parentNode;p.removeChild(this);p.textContent='${m.nick.charAt(0)}';">
    </div>`;
  }

  function showResult() {
    const you = axisScores();
    const ranking = rank(you);
    const main = ranking[0].member;
    const sub = ranking[1].member;
    const tie = Math.abs(ranking[0].score - ranking[1].score) < 1e-9;

    $("result-main").innerHTML = `
      <p class="eyebrow">YOUR TYPE</p>
      <div class="result-title">あなたは<br><span class="nick" style="color:${main.color}">${main.nick}</span><br>タイプかも？！</div>
      ${imageHTML(main)}
      <div class="result-label" style="background:${main.color}">${main.label}</div>
      <p class="match">${main.name}との一致度 ${toPct(ranking[0].score)}%</p>
      <p class="result-catch">${main.catch}</p>
      <div class="result-body">
        <p>${main.body}</p>
        <h3>あなたの強み</h3>
        <ul>${main.strengths.map((s) => `<li>${s}</li>`).join("")}</ul>
        <h3>もっと輝くためのヒント</h3>
        <ul>${main.hints.map((s) => `<li>${s}</li>`).join("")}</ul>
      </div>
      ${tie ? `<p class="tie-note">${main.nick}タイプと${sub.nick}タイプが同じくらいの近さでした。どちらの要素もバランスよく持っています。</p>` : ""}
    `;

    $("result-sub").innerHTML = `
      <h2>サブタイプ：<span style="color:${sub.color}">${sub.nick}</span>タイプ</h2>
      <p class="match">${sub.label}・一致度 ${toPct(ranking[1].score)}%</p>
      <p>${sub.catch}</p>
      <h3>${main.nick} × ${sub.nick} のあなたは…</h3>
      <p>${comboText(main, sub)}</p>
    `;

    const legend = `<div class="legend"><span><i style="background:var(--pink)"></i>あなた</span><span><i style="background:${main.color}"></i>${main.nick}</span></div>`;
    const rows = AXES.map((ax, i) => {
      const pos = (v) => `${((2 - v) / 4) * 100}%`; // 左がプラス側
      return `<div class="axis-row">
        <div class="axis-names"><span>${ax.left}</span><span>${ax.right}</span></div>
        <div class="axis-track">
          <div class="axis-dot" style="left:${pos(main.profile[i])};background:${main.color}"></div>
          <div class="axis-dot you" style="left:${pos(you[i])}"></div>
        </div>
      </div>`;
    }).join("");
    $("result-chart").innerHTML = `<h2>あなたの性格バランス</h2>${legend}${rows}`;

    $("result-ranking").innerHTML = `<h2>メンバーとの近さ</h2>` + ranking.map((r) => `
      <div class="rank-row">
        <span class="rank-name">${r.member.nick}</span>
        <div class="rank-bar"><div style="width:${toPct(r.score)}%;background:${r.member.color}"></div></div>
        <span class="rank-val">${toPct(r.score)}%</span>
      </div>`).join("");

    const text = [
      `ラフ×ラフ 8人タイプ診断の結果は「${main.nick}タイプ」でした！`,
      `【${main.label}】${main.catch}`,
      `サブタイプは「${sub.nick}タイプ」（${sub.label}）。`,
      "",
      "#ラフラフ性格診断",
    ].join("\n");
    const url = location.href.split("#")[0].split("?")[0];
    const share = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    $("btn-share").href = share;
    $("btn-share-top").href = share;

    show("screen-result");
  }

  // ---------- ボタン ----------
  $("btn-start").addEventListener("click", () => { page = 0; renderPage(); show("screen-quiz"); });
  $("btn-next").addEventListener("click", () => {
    if (page < pages - 1) { page++; renderPage(); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else showResult();
  });
  $("btn-prev").addEventListener("click", () => { if (page > 0) { page--; renderPage(); window.scrollTo({ top: 0, behavior: "smooth" }); } });
  $("btn-retry").addEventListener("click", () => { answers.fill(null); page = 0; show("screen-start"); });

  // テスト用に判定関数を公開
  window.__diagnosis = { axisScores, rank, answers, showResult };
})();
