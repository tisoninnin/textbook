/**
 * トップページ — data/brawlers/index.json からキャラカードを動的生成
 */
(function () {
  const grid = document.getElementById("brawler-grid");
  if (!grid) return;

  fetch("data/brawlers/index.json")
    .then((res) => res.json())
    .then((data) => {
      const cards = (data.brawlers || [])
        .map((b) => {
          const pick = b.pick_criteria?.is_first_pickable;
          const pickLabel =
            pick === true ? "👑 初手OK" : pick === false ? "⚠️ 初手NG" : "❓ 未評価";
          const buildCount = (b.build_options || []).filter(
            (o) => o.gadget || o.star_power || o.label
          ).length;
          const buildDesc =
            buildCount > 0 ? `ビルド ${buildCount} パターン` : "ビルド未記入";

          return `
        <a href="brawlers/index.html?id=${b.id}" class="card card--brawler">
          <div class="card-icon-wrap">
            <img src="${b.icon}" alt="${b.name}" class="card-brawler-img"
              onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
            <span class="card-icon card-icon--brawler" style="display:none">${b.name.charAt(0)}</span>
          </div>
          <div class="card-body">
            <h3 class="card-title">${b.name}</h3>
            <p class="card-meta">${pickLabel}</p>
            <p class="card-desc">${buildDesc}</p>
          </div>
          ${b.has_hypercharge ? '<span class="card-badge">HC</span>' : ""}
        </a>`;
        })
        .join("");

      grid.innerHTML = cards;
    })
    .catch(() => {
      /* file:// 等ではフォールバック HTML を維持 */
    });
})();
