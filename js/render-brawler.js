/**
 * キャラ個別ページ共通レンダラー
 * 各ページは自身の ID をもとに data/brawlers/<id>.json を読み込む
 */
(function () {
  const body = document.body;
  const brawlerId = body.dataset.brawlerId || deriveBrawlerIdFromPath() || deriveBrawlerIdFromQuery();
  if (!brawlerId) return;

  const JSON_PATH = body.dataset.jsonPath || `../data/brawlers/${brawlerId}.json`;
  const TODO = "（未記入 — 根拠・出典を記入してください）";

  fetch(JSON_PATH)
    .then((res) => {
      if (!res.ok) throw new Error("データの読み込みに失敗しました");
      return res.json();
    })
    .then((data) => {
      const payload = data && data.brawler ? data.brawler : data;
      const brawler = payload && payload.id ? payload : (data.brawlers || []).find((b) => b.id === brawlerId);
      if (!brawler) throw new Error(`キャラ "${brawlerId}" が見つかりません`);
      renderPage(brawler, data.meta || {});
    })
    .catch((err) => {
      const main = document.querySelector(".brawler-page");
      if (main) main.innerHTML = `<p class="error-msg">⚠️ ${err.message}</p>`;
    });

  function deriveBrawlerIdFromPath() {
    const path = window.location.pathname.split("/").pop() || "";
    const clean = path.replace(/\.html$/i, "");
    return clean && clean !== "index" ? clean : "";
  }

  function deriveBrawlerIdFromQuery() {
    const params = new URLSearchParams(window.location.search);
    return params.get("id") || "";
  }

  function renderPage(b, meta) {
    document.title = `${b.name} 攻略 | ガチバ攻略`;

    setText("brawler-name", b.name);
    setHtml("environment-banner", renderEnvironmentBanner(b, meta));
    setHtml("basic-stats", renderBasicStats(b.basic_stats));
    setHtml("pick-criteria", renderPickCriteria(b));
    setHtml("draft-performance", renderDraftPerformance(b.draft_performance));
    setHtml("build-options", renderBuildOptions(b));
    setHtml("recommended-gears", renderGears(b.recommended_gears));
    setHtml("mode-ratings", renderModeRatings(b.mode_ratings));
    setHtml("maps-strong", renderMaps(b.maps?.strong, "strong"));
    setHtml("maps-weak", renderMaps(b.maps?.weak, "weak"));
    setHtml("matchups-favorable", renderMatchups(b.matchups?.favorable, "favorable"));
    setHtml("matchups-unfavorable", renderMatchups(b.matchups?.unfavorable, "unfavorable"));
    setHtml("compositions", renderCompositions(b.compositions));
    setHtml("tips", renderTips(b.tips_and_combos));

    const heroIcon = document.getElementById("brawler-hero-icon");
    if (heroIcon && b.icon) {
      heroIcon.src = resolvePath(b.icon);
      heroIcon.alt = b.name;
      heroIcon.onerror = () => heroIcon.classList.add("img-fallback");
    }
  }

  function resolvePath(p) {
    if (!p) return "";
    if (/^https?:\/\//i.test(p)) return p;
    if (/^data:/i.test(p)) return p;
    if (/^\/\//.test(p)) return p;
    return p.startsWith("../") || p.startsWith("./") || p.startsWith("/") ? p : "../" + p;
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setHtml(id, html) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }

  function isEmpty(v) {
    return v === null || v === undefined || v === "";
  }

  function display(v, fallback) {
    return isEmpty(v) ? fallback || TODO : esc(v);
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderBasicStats(stats) {
    if (!stats) {
      return `<p class="empty-msg">${TODO}</p>`;
    }
    const items = [
      ["HP", stats.health],
      ["移動速度", stats.movement_speed],
      ["通常攻撃", stats.attack_name],
      ["攻撃ダメージ", stats.attack_damage],
      ["射程", stats.attack_range],
      ["リロード速度", stats.reload_speed],
      ["スーパー", stats.super_name],
      ["スーパー ダメージ", stats.super_damage],
      ["スーパー射程", stats.super_range],
      ["チャージヒット数", stats.super_hits]
    ];
    return `
      <dl class="context-list">${items.map(([label, value]) => `
        <div class="context-list__item">
          <dt>${esc(label)}</dt>
          <dd>${display(value)}</dd>
        </div>`).join("")}</dl>`;
  }

  function renderEnvironmentBanner(b, meta) {
    const env = b.environment || {};
    return `
      <div class="env-banner">
        <div class="env-banner__row">
          <span class="env-banner__label">対象環境</span>
          <span class="env-banner__value">${display(meta.environment_label || env.evaluated_for)}</span>
        </div>
        <div class="env-banner__row">
          <span class="env-banner__label">ゲームバージョン</span>
          <span class="env-banner__value">${display(meta.game_version)}</span>
        </div>
        <div class="env-banner__row">
          <span class="env-banner__label">シーズン</span>
          <span class="env-banner__value">${display(meta.season)}</span>
        </div>
        <div class="env-banner__row">
          <span class="env-banner__label">最終更新</span>
          <span class="env-banner__value">${display(env.last_updated || meta.last_updated)}</span>
        </div>
        ${renderSources(env.sources)}
      </div>`;
  }

  function renderSources(sources) {
    if (!sources || sources.length === 0) {
      return `<p class="env-banner__sources env-banner__sources--empty">出典：（未記入 — 参照した環境データ・大会・配信等を記載）</p>`;
    }
    return `<ul class="env-banner__sources">${sources.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`;
  }

  function renderFirstPickBadge(criteria) {
    if (criteria.is_first_pickable === true) {
      return `<div class="first-pick-badge first-pick-badge--ok">👑 初手ピックOK</div>`;
    }
    if (criteria.is_first_pickable === false) {
      return `<div class="first-pick-badge first-pick-badge--ng">⚠️ 初手ピックNG</div>`;
    }
    return `<div class="first-pick-badge first-pick-badge--unknown">❓ 初手ピック — 未評価</div>`;
  }

  function renderPickCriteria(b) {
    const c = b.pick_criteria || {};
    return `
      ${renderFirstPickBadge(c)}
      ${!isEmpty(c.first_pick_reason) ? `<p class="pick-first-reason">${esc(c.first_pick_reason)}</p>` : ""}
      <h3 class="subsection-title">どんな時にピックするか</h3>
      <p class="pick-when">${display(c.when_to_pick)}</p>
      ${renderRationaleBlock("判断根拠", c.when_to_pick_rationale, c.evidence_source)}`;
  }

  function renderDraftPerformance(d) {
    if (!d) return `<p class="empty-msg">${TODO}</p>`;
    return `
      <div class="draft-scores">
        ${renderScoreBar("初手ピック性能", d.first_pick_score, d.first_pick_rationale, "first")}
        ${renderScoreBar("後出しピック性能", d.late_pick_score, d.late_pick_rationale, "late")}
      </div>
      ${renderEvidence(d.evidence_source)}`;
  }

  function renderScoreBar(label, score, rationale, type) {
    const num = score === null || score === undefined ? null : Number(score);
    const pct = num !== null && !isNaN(num) ? Math.min(100, Math.max(0, num * 10)) : 0;
    const displayScore = num !== null && !isNaN(num) ? `${num} / 10` : "未評価";
    return `
      <div class="score-bar score-bar--${type}">
        <div class="score-bar__header">
          <span class="score-bar__label">${label}</span>
          <span class="score-bar__value">${displayScore}</span>
        </div>
        <div class="score-bar__track" aria-hidden="true">
          <div class="score-bar__fill" style="width:${pct}%"></div>
        </div>
        <p class="score-bar__rationale">${display(rationale)}</p>
      </div>`;
  }

  function renderBuildOptions(b) {
    const builds = (b.build_options || []).filter(hasBuildContent);
    if (builds.length === 0) {
      return `<p class="empty-msg">${TODO}<br><span class="empty-hint">build_options にマップ・編成別のビルドを複数登録してください。</span></p>`;
    }
    return builds.map((opt) => `
      <article class="build-option-card">
        <h3 class="build-option-card__label">${display(opt.label, "ビルド")}</h3>
        <ul class="build-list">
          <li class="build-item"><span class="build-label">ガジェット</span><span class="build-value">${display(opt.gadget)}</span></li>
          <li class="build-item"><span class="build-label">スタパ</span><span class="build-value">${display(opt.star_power)}</span></li>
          ${b.has_hypercharge ? `<li class="build-item"><span class="build-label">ハイチャ</span><span class="build-value">${display(opt.hypercharge)}</span></li>` : ""}
        </ul>
        ${renderContext(opt.context)}
        ${renderRationaleBlock("採用根拠", opt.rationale, opt.evidence_source)}
      </article>`).join("");
  }

  function hasBuildContent(opt) {
    return opt.label || opt.gadget || opt.star_power || opt.rationale;
  }

  function renderContext(ctx) {
    if (!ctx) return "";
    const maps = (ctx.maps || []).filter(Boolean).join("、") || "—";
    const types = (ctx.map_types || []).filter(Boolean).join("、") || "—";
    const comp = ctx.composition_note || "—";
    return `
      <dl class="context-list">
        <div class="context-list__item"><dt>対象マップ</dt><dd>${esc(maps)}</dd></div>
        <div class="context-list__item"><dt>マップ特性</dt><dd>${esc(types)}</dd></div>
        <div class="context-list__item"><dt>編成条件</dt><dd>${esc(comp)}</dd></div>
      </dl>`;
  }

  function renderGears(gears) {
    const list = (gears || []).filter((g) => g.gear || g.rationale);
    if (list.length === 0) {
      return `<p class="empty-msg">${TODO}<br><span class="empty-hint">recommended_gears にスロット・状況別のギアを登録してください。</span></p>`;
    }
    return list.map((g) => `
      <article class="gear-card">
        <div class="gear-card__header">
          <span class="gear-card__slot">スロット ${g.slot || "?"}</span>
          <span class="gear-card__name">${display(g.gear)}</span>
        </div>
        <p class="gear-card__context">${display(g.context, "—")}</p>
        ${renderRationaleBlock("採用根拠", g.rationale, g.evidence_source)}
      </article>`).join("");
  }

  function renderModeRatings(ratings) {
    if (!ratings || ratings.length === 0) {
      return `<p class="empty-msg">${TODO}</p>`;
    }
    return `<div class="mode-rating-grid">${ratings.map((m) => `
      <article class="mode-rating-card mode-rating-card--${ratingClass(m.rating)}">
        <div class="mode-rating-card__header">
          <span class="mode-rating-card__mode">${esc(m.mode_label_ja || m.mode)}</span>
          <span class="mode-rating-card__grade">${display(m.rating, "未評価")}</span>
        </div>
        <p class="mode-rating-card__rationale">${display(m.rationale)}</p>
        ${renderEvidence(m.evidence_source)}
      </article>`).join("")}</div>`;
  }

  function ratingClass(r) {
    if (!r || r === "未評価") return "unknown";
    return String(r).toLowerCase().replace("+", "plus");
  }

  function renderMaps(list, type) {
    const maps = (list || []).filter((m) => m.map_name || m.map_id || m.rationale);
    if (maps.length === 0) {
      return `<p class="empty-msg">${TODO}</p>`;
    }
    return `<ul class="map-list map-list--${type}">${maps.map((m) => `
      <li class="map-list__item">
        <div class="map-list__header">
          <strong class="map-list__name">${display(m.map_name || m.map_id)}</strong>
          ${m.mode ? `<span class="map-list__mode">${esc(m.mode)}</span>` : ""}
        </div>
        <p class="map-list__rationale">${display(m.rationale)}</p>
        ${renderEvidence(m.evidence_source)}
      </li>`).join("")}</ul>`;
  }

  function renderMatchups(list, type) {
    const items = (list || []).filter((m) => m.name || m.reason);
    if (items.length === 0) {
      return `<p class="empty-msg">${TODO}<br><span class="empty-hint">reason（根拠）と reason_tags（射程差・壁利用 等）を必ず記入してください。</span></p>`;
    }
    return `<div class="matchup-list">${items.map((m) => renderMatchupEntry(m, type)).join("")}</div>`;
  }

  function renderMatchupEntry(m, type) {
    const borderClass = type === "favorable" ? "matchup-icon--fav" : "matchup-icon--unfav";
    const link = m.link ? resolvePath(m.link.startsWith("brawlers/") ? m.link : "brawlers/" + m.link.replace(/^brawlers\//, "")) : "#";
    const icon = m.icon ? resolvePath(m.icon) : "";
    const initial = (m.name || "?").charAt(0);
    const tags = (m.reason_tags || []).filter(Boolean);

    return `
      <article class="matchup-entry">
        <a href="${esc(link)}" class="matchup-icon ${borderClass}" title="${esc(m.name)}">
          <img src="${esc(icon)}" alt="${esc(m.name)}" class="matchup-icon__img"
            onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
          <span class="matchup-icon__fallback" style="display:none">${esc(initial)}</span>
          <span class="matchup-icon__name">${display(m.name)}</span>
        </a>
        <div class="matchup-entry__detail">
          <p class="matchup-entry__reason">${display(m.reason)}</p>
          ${tags.length ? `<div class="reason-tags">${tags.map((t) => `<span class="reason-tag">${esc(t)}</span>`).join("")}</div>` : ""}
          ${renderEvidence(m.evidence_source)}
        </div>
      </article>`;
  }

  function renderCompositions(list) {
    const comps = (list || []).filter((c) => c.name || (c.members && c.members.length) || c.rationale);
    if (comps.length === 0) {
      return `<p class="empty-msg">${TODO}<br><span class="empty-hint">verified_in_competitive と evidence_source で実戦性を明示してください。</span></p>`;
    }
    return comps.map((c) => `
      <article class="composition-card">
        <div class="composition-card__header">
          <h3 class="composition-card__title">${display(c.name, "編成")}</h3>
          <span class="verified-badge ${c.verified_in_competitive ? "verified-badge--yes" : "verified-badge--no"}">
            ${c.verified_in_competitive ? "競技確認済" : "未確認"}
          </span>
        </div>
        <div class="composition-card__meta">
          ${c.mode ? `<span class="meta-tag">${esc(c.mode)}</span>` : ""}
          ${c.map_context ? `<span class="meta-tag">${esc(c.map_context)}</span>` : ""}
        </div>
        <div class="composition-card__members">${(c.members || []).map((m) => `<span class="member-tag">${esc(m)}</span>`).join("") || `<span class="empty-hint">メンバー未記入</span>`}</div>
        ${renderRationaleBlock("成立理由", c.rationale, c.evidence_source)}
      </article>`).join("");
  }

  function renderTips(list) {
    const tips = (list || []).filter((t) => t.tip || t.rationale);
    if (tips.length === 0) {
      return `<p class="empty-msg">${TODO}</p>`;
    }
    return `<ul class="tips-list">${tips.map((t) => `
      <li class="tips-list__item">
        <p class="tips-list__tip">${display(t.tip)}</p>
        ${renderRationaleBlock("根拠", t.rationale, t.evidence_source, true)}
      </li>`).join("")}</ul>`;
  }

  function renderRationaleBlock(label, rationale, source, inline) {
    const cls = inline ? "rationale-block rationale-block--inline" : "rationale-block";
    return `
      <div class="${cls}">
        <span class="rationale-block__label">${label}</span>
        <p class="rationale-block__text">${display(rationale)}</p>
        ${renderEvidence(source)}
      </div>`;
  }

  function renderEvidence(source) {
    if (isEmpty(source)) {
      return `<span class="evidence-source evidence-source--empty">出典：未記入</span>`;
    }
    return `<span class="evidence-source">出典：${esc(source)}</span>`;
  }
})();
