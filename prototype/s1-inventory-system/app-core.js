/* ============================================================
   app-core.js — shell, router, helpers, overlays
   ============================================================ */
(function () {
  const DB = window.DB;
  const CALIBERS = window.CALIBERS;
  function readDepsPref() {
    try { return localStorage.getItem("s1-deps"); } catch (e) { return null; }
  }

  const App = window.App = {
    DB,
    CALIBERS,
    state: {
      route: "",
      tab: { master: "materials", adjust: "adjust" },
      filters: {},
      page: {},
      sort: {},
      modal: null,
      drawer: null,
      deps: readDepsPref() !== "off",
      countDraft: null,
      monthResolved: false,
      timelineDoc: "IN-20261203-002"
    },
    views: {},
    drawerRenderers: {}
  };

  App.routeMeta = {
    master: { title: "主数据管理", code: "P01", group: "基础数据" },
    "purchase-orders": { title: "采购订单", code: "P02", group: "采购" },
    "purchase-inbound": { title: "采购入库", code: "P03", group: "采购" },
    "sales-orders": { title: "销售订单", code: "P04", group: "销售" },
    "sales-outbound": { title: "销售出库", code: "P05", group: "销售" },
    "inventory-ledger": { title: "库存台账", code: "P06", group: "库存" },
    "inventory-flows": { title: "库存流水", code: "P07", group: "库存" },
    "inventory-batches": { title: "批次库存", code: "P08", group: "库存" },
    "inventory-counts": { title: "盘点作业", code: "P09", group: "库存" },
    "inventory-adjustments": { title: "调整 / 调拨", code: "P10", group: "库存" },
    "inventory-close": { title: "月结锁账", code: "P11", group: "关账" },
    "audit-timeline": { title: "状态时间线", code: "P12", group: "审计" }
  };

  App.routeMap = {
    "master": "master",
    "purchase/orders": "purchase-orders",
    "purchase/inbound": "purchase-inbound",
    "sales/orders": "sales-orders",
    "sales/outbound": "sales-outbound",
    "inventory/ledger": "inventory-ledger",
    "inventory/flows": "inventory-flows",
    "inventory/batches": "inventory-batches",
    "inventory/counts": "inventory-counts",
    "inventory/adjustments": "inventory-adjustments",
    "inventory/close": "inventory-close",
    "audit/timeline": "audit-timeline"
  };

  App.currentKey = function () {
    const raw = (location.hash || "#/inventory/ledger").replace(/^#\//, "");
    return App.routeMap[raw] || "inventory-ledger";
  };

  App.esc = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  App.fmt = function (value, digits) {
    const n = Number(value);
    if (!isFinite(n)) return "—";
    return n.toLocaleString("zh-CN", {
      minimumFractionDigits: digits == null ? 0 : digits,
      maximumFractionDigits: digits == null ? 3 : digits
    });
  };

  App.money = function (value) {
    return "¥" + App.fmt(value, 0);
  };

  App.statusClass = function (text) {
    const map = {
      "已完成": "success", "已审核": "approved", "待审核": "pending",
      "盘点中": "processing", "部分出库": "warning", "执行中": "info",
      "已锁账": "locked", "开放": "open", "冻结": "warning", "正常": "success",
      "盘亏": "danger", "盘盈": "success", "启用": "success", "有效": "success",
      "不合格": "danger", "待检": "warning", "合格": "success",
      "草稿": "draft", "已作废": "neutral", "已冲销": "neutral"
    };
    return map[text] || "neutral";
  };

  App.chip = function (text, extra) {
    return '<span class="status ' + (extra || App.statusClass(text)) + '">' + App.esc(text) + "</span>";
  };

  App.qualityTag = function (text) {
    const cls = text === "合格" ? "good" : text === "不合格" ? "bad" : "wait";
    return '<span class="tag ' + cls + '">' + App.esc(text) + "</span>";
  };

  App.dep = function (code) {
    return '<button class="dep" data-dep="' + code + '" title="查看口径 ' + code + '">' + code + "</button>";
  };

  App.deps = function (codes, label) {
    return '<div class="dep-row"><span class="dep-row-label">' + (label || "依赖口径") + "</span>" +
      codes.map(function (c) { return App.dep(c); }).join("") + "</div>";
  };

  App.filterVal = function (key, name) {
    const f = App.state.filters[key] || {};
    return App.esc(f[name] || "");
  };

  App.pageData = function (key, rows) {
    const page = App.state.page[key] || 1;
    const size = 5;
    const pages = Math.max(1, Math.ceil(rows.length / size));
    const current = Math.min(page, pages);
    return { rows: rows.slice((current - 1) * size, current * size), total: rows.length, page: current, pages: pages, size: size };
  };

  App.pager = function (key, total, pages, page) {
    const prev = Math.max(1, page - 1);
    const next = Math.min(pages, page + 1);
    return '<div class="table-tools"><span class="count">共 ' + total + ' 条 · 每页 5 条</span><span class="spacer"></span>' +
      '<button class="btn xs" data-action="page" data-page-key="' + key + '" data-page="' + prev + '" ' + (page <= 1 ? "disabled" : "") + '>上一页</button>' +
      '<span class="count">' + page + " / " + pages + "</span>" +
      '<button class="btn xs" data-action="page" data-page-key="' + key + '" data-page="' + next + '" ' + (page >= pages ? "disabled" : "") + '>下一页</button></div>';
  };

  App.pageHead = function (opt) {
    return '<div class="page-head"><div class="page-head-main">' +
      '<div class="eyebrow">' + App.esc(opt.group || "") + " / " + App.esc(opt.code || "") + "</div>" +
      '<h1 class="page-title">' + App.esc(opt.title) + "</h1>" +
      '<p class="page-sub">' + opt.sub + "</p>" +
      (opt.deps && opt.deps.length ? App.deps(opt.deps) : "") +
      '</div><div class="page-actions">' + (opt.actions || "") + "</div></div>";
  };

  App.kpi = function (label, value, note, tone, bar) {
    return '<div class="kpi ' + (tone || "") + '"><div class="kpi-label">' + label + '</div><div class="kpi-value">' + value + "</div>" +
      (note ? '<div class="kpi-note">' + note + "</div>" : "") +
      (bar != null ? '<div class="kpi-bar"><i style="width:' + Math.max(2, Math.min(100, bar)) + '%"></i></div>' : "") + "</div>";
  };

  App.progress = function (value, total, tone) {
    const pct = total ? Math.round(value / total * 100) : 0;
    return '<div class="progress ' + (tone || "") + '"><div class="progress-track"><i style="width:' + Math.min(100, pct) + '%"></i></div><span>' + pct + "%</span></div>";
  };

  App.empty = function (colspan, text, small) {
    return '<tr><td colspan="' + colspan + '"><div class="empty-state"><svg class="icon"><use href="#i-search"></use></svg><p>' +
      (text || "没有匹配的数据") + "</p>" + (small ? "<small>" + small + "</small>" : "") + "</div></td></tr>";
  };

  App.tabs = function (group, items) {
    const active = App.state.tab[group];
    return '<div class="tabs">' + items.map(function (it) {
      return '<button class="tab ' + (it.key === active ? "active" : "") + '" data-action="tab" data-tab-group="' + group + '" data-tab="' + it.key + '">' +
        it.label + (it.count != null ? '<span class="count">' + it.count + "</span>" : "") + "</button>";
    }).join("") + "</div>";
  };

  App.filterBar = function (key, fields, extra) {
    return '<form class="toolbar" data-filter-form="' + key + '" onsubmit="return false">' +
      fields.map(function (f) {
        if (f.type === "select") {
          return '<div class="field"><label>' + f.label + '</label><select class="select" data-filter="' + f.name + '">' +
            (f.options || []).map(function (o) {
              return '<option value="' + App.esc(o.value) + '" ' + (App.filterVal(key, f.name) === String(o.value) ? "selected" : "") + ">" + App.esc(o.label) + "</option>";
            }).join("") + "</select></div>";
        }
        return '<div class="field"><label>' + f.label + '</label><input class="input" data-filter="' + f.name + '" value="' + App.filterVal(key, f.name) + '" placeholder="' + (f.placeholder || "输入关键词") + '"></div>';
      }).join("") +
      '<button class="btn secondary" type="button" data-action="apply-filter" data-key="' + key + '"><svg class="icon"><use href="#i-filter"></use></svg>查询</button>' +
      '<button class="btn ghost" type="button" data-action="reset-filter" data-key="' + key + '">重置</button>' +
      (extra || "") + "</form>";
  };

  App.modalRoot = function () { return document.getElementById("modal-root"); };
  App.appRoot = function () { return document.getElementById("app"); };

  App.renderRoute = function () {
    const key = App.currentKey();
    App.state.route = key;
    const meta = App.routeMeta[key] || App.routeMeta["inventory-ledger"];
    document.querySelectorAll(".nav-item").forEach(function (a) {
      a.classList.toggle("active", a.dataset.nav === key);
    });
    const crumb = document.getElementById("breadcrumb-current");
    if (crumb) crumb.textContent = meta.title;
    document.title = meta.title + " · 钢燃料库存中枢";
    const view = App.views[key] || App.views["inventory-ledger"];
    App.appRoot().innerHTML = view ? view() : "<div class='empty-state'>页面加载中</div>";
    document.body.classList.remove("nav-open");
    document.body.classList.toggle("deps-off", !App.state.deps);
    const toggle = document.getElementById("dep-toggle");
    if (toggle) toggle.setAttribute("aria-pressed", String(App.state.deps));
    App.closeSearch();
  };

  App.navigate = function (key) {
    const entry = Object.keys(App.routeMap).find(function (k) { return App.routeMap[k] === key; });
    const target = "#/" + (entry || "inventory/ledger");
    if (location.hash === target) {
      App.renderRoute();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      location.hash = target;
    }
  };

  App.rerender = function () {
    App.renderRoute();
  };

  App.toast = function (text, tone) {
    const root = document.getElementById("toast-root");
    const el = document.createElement("div");
    el.className = "toast " + (tone || "");
    const icon = tone === "danger" ? "i-alert" : tone === "warning" ? "i-alert" : "i-check";
    el.innerHTML = '<svg class="icon"><use href="#' + icon + '"></use></svg><span>' + App.esc(text) + "</span>";
    root.appendChild(el);
    setTimeout(function () {
      el.style.opacity = "0";
      el.style.transform = "translateY(6px)";
      setTimeout(function () { el.remove(); }, 180);
    }, 3200);
  };

  App.openModal = function (cfg) {
    App.state.modal = cfg;
    const root = App.modalRoot();
    root.innerHTML = '<div class="modal-backdrop" data-action="close-modal"><div class="modal ' + (cfg.wide ? "wide" : "") + ' ' + (cfg.className || "") + '" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><div class="modal-head-main"><div class="modal-title">' + cfg.title + "</div>" +
      (cfg.sub ? '<div class="modal-sub">' + cfg.sub + "</div>" : "") + '</div><button class="icon-btn" data-action="close-modal" aria-label="关闭"><svg class="icon"><use href="#i-x"></use></svg></button></div>' +
      '<div class="modal-body">' + cfg.body + "</div>" +
      (cfg.foot ? '<div class="modal-foot">' + cfg.foot + "</div>" : "") + "</div></div>";
  };

  App.closeModal = function () {
    App.state.modal = null;
    App.modalRoot().innerHTML = "";
  };

  App.openDrawer = function (type, id) {
    const renderer = App.drawerRenderers[type];
    if (!renderer) return;
    App.state.drawer = { type: type, id: id };
    const content = renderer(id);
    const root = App.modalRoot();
    root.innerHTML = '<div class="drawer-backdrop" data-action="close-drawer"><aside class="drawer" role="dialog" aria-modal="true">' +
      content + "</aside></div>";
  };

  App.closeDrawer = function () {
    App.state.drawer = null;
    App.modalRoot().innerHTML = "";
  };

  App.openCaliber = function (code) {
    const c = CALIBERS[code];
    if (!c) return;
    App.openModal({
      title: "业务口径 · " + code,
      sub: "按建议默认值呈现，最终以业务确认单签字为准",
      className: "caliber-modal",
      body: '<div class="caliber-title"><span class="caliber-code">' + code + '</span><strong>' + App.esc(c.title) + "</strong></div>" +
        '<div class="caliber-value"><label>建议默认值</label>' + App.esc(c.value) + "</div>" +
        '<div class="caliber-note">' + App.esc(c.note) + "</div>" +
        '<div class="caliber-note" style="color:var(--ink-faint)">该口径在页面中以 <span class="dep">' + code + "</span> 标注；点击任意标注可再次查看。</div>",
      foot: '<span class="spacer"></span><button class="btn primary" data-action="close-modal">知道了</button>'
    });
  };

  App.openAbout = function () {
    App.openModal({
      title: "S1 账实一致 · 高保真原型",
      sub: "基于《S1 库存账实一致与单据流程需求说明 v1.0》",
      wide: true,
      body: '<div class="detail-section"><h4>原型范围</h4><p class="page-sub">覆盖 12 个页面：主数据、采购订单/入库、销售订单/出库、库存台账/流水、批次库存、盘点、调整/调拨、月结、状态时间线。所有页面共享同一套示例数据。</p></div>' +
        '<div class="detail-section"><h4>口径标注</h4><p class="page-sub">页面中的 <span class="dep">C02</span> 标记表示该字段/流程依赖《S1 业务口径确认单 v1.0》的待确认口径。当前按建议默认值呈现，点击标记可查看默认值与说明。</p></div>' +
        '<div class="detail-section"><h4>演示提示</h4><p class="page-sub">可点击左侧导航浏览 12 个页面；点击表格行查看详情抽屉；页面右上角按钮可打开新建/审核/盘点/月结等交互。所有数据为演示数据，不连接后端。</p></div>',
      foot: '<span class="spacer"></span><button class="btn primary" data-action="close-modal">开始浏览</button>'
    });
  };

  App.globalSearch = function (q) {
    const query = q.trim().toLowerCase();
    const pop = document.getElementById("search-pop");
    if (!pop) return;
    if (!query) { pop.hidden = true; pop.innerHTML = ""; return; }
    const hits = [];
    DB.batches.forEach(function (b) {
      if ((b.id + " " + b.material + " " + b.supplier).toLowerCase().includes(query)) {
        hits.push({ route: "inventory-batches", id: b.id, title: b.id, sub: b.material + " · " + b.supplier, icon: "i-layers", type: "batch" });
      }
    });
    DB.inbound.forEach(function (d) {
      if ((d.id + " " + d.material + " " + d.supplier).toLowerCase().includes(query)) {
        hits.push({ route: "purchase-inbound", id: d.id, title: d.id, sub: d.material + " · " + d.supplier, icon: "i-inbound", type: "inbound" });
      }
    });
    DB.outbound.forEach(function (d) {
      if ((d.id + " " + d.material + " " + d.customer).toLowerCase().includes(query)) {
        hits.push({ route: "sales-outbound", id: d.id, title: d.id, sub: d.material + " · " + d.customer, icon: "i-outbound", type: "outbound" });
      }
    });
    DB.purchaseOrders.forEach(function (d) {
      if ((d.id + " " + d.material + " " + d.supplier).toLowerCase().includes(query)) {
        hits.push({ route: "purchase-orders", id: d.id, title: d.id, sub: d.material + " · " + d.supplier, icon: "i-cart", type: "po" });
      }
    });
    const list = hits.slice(0, 6);
    pop.innerHTML = list.length ? list.map(function (h) {
      return '<button class="search-hit" data-action="search-hit" data-route="' + h.route + '" data-id="' + h.id + '" data-type="' + h.type + '">' +
        '<svg class="icon"><use href="#' + h.icon + '"></use></svg><span><strong>' + App.esc(h.title) + "</strong><small>" + App.esc(h.sub) + "</small></span></button>";
    }).join("") : '<div class="search-empty">没有匹配的单号、批次或物料</div>';
    pop.hidden = false;
  };

  App.closeSearch = function () {
    const pop = document.getElementById("search-pop");
    if (pop) { pop.hidden = true; pop.innerHTML = ""; }
    const input = document.getElementById("global-search");
    if (input) input.value = "";
  };

  App.handleAction = function (action, el) {
    if (App.actions && App.actions[action]) {
      App.actions[action](el);
      return;
    }
  };

  /* ---------- global events ---------- */
  document.addEventListener("click", function (e) {
    const dep = e.target.closest("[data-dep]");
    if (dep) { e.preventDefault(); e.stopPropagation(); App.openCaliber(dep.dataset.dep); return; }

    const actionEl = e.target.closest("[data-action]");
    if (actionEl) {
      const action = actionEl.dataset.action;
      if ((actionEl.classList.contains("modal-backdrop") || actionEl.classList.contains("drawer-backdrop")) && e.target !== actionEl) {
        return;
      }
      e.preventDefault();
      App.handleAction(action, actionEl);
      return;
    }

    const row = e.target.closest("[data-row]");
    if (row && !e.target.closest("button, a, input, select, .dep")) {
      App.openDrawer(row.dataset.rowType, row.dataset.rowId);
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (App.state.modal) App.closeModal();
      else if (App.state.drawer) App.closeDrawer();
      else App.closeSearch();
    }
    if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) {
      e.preventDefault();
      const input = document.getElementById("global-search");
      if (input) input.focus();
    }
  });

  document.addEventListener("input", function (e) {
    if (e.target.id === "global-search") App.globalSearch(e.target.value);
    if (e.target.matches("[data-calc]") && App.actions && App.actions.recalcInbound) App.actions.recalcInbound();
  });

  window.addEventListener("hashchange", function () {
    App.renderRoute();
    App.appRoot().focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  document.addEventListener("DOMContentLoaded", function () {
    if (!location.hash) location.hash = "#/inventory/ledger";
    App.renderRoute();
  });
})();
