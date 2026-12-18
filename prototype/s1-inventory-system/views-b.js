/* ============================================================
   views-b.js — P05 销售出库 / P06 库存台账 / P07 库存流水 / P08 批次库存
   ============================================================ */
(function () {
  const App = window.App;
  const DB = window.DB;

  App.views["sales-outbound"] = function () {
    const f = App.state.filters.p05 || {};
    const kw = (f.kw || "").toLowerCase();
    const warehouse = f.warehouse || "";
    const rows = DB.outbound.filter(function (d) { return d.type === "销售出库"; }).filter(function (d) {
      return (!kw || (d.id + d.material + d.customer + d.batch).toLowerCase().includes(kw)) &&
        (!warehouse || d.warehouse === warehouse);
    }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    const page = App.pageData("p05", rows);
    const body = page.rows.map(function (d) {
      const batch = DB.batches.find(function (b) { return b.id === d.batch; });
      return "<tr data-row data-row-type='outbound' data-row-id='" + d.id + "'>" +
        "<td><span class='doc-link'>" + d.id + "</span><span class='sub'>" + d.so + "</span></td>" +
        "<td>" + d.customer + "<span class='sub'>" + d.warehouse + "</span></td>" +
        "<td>" + d.material + "<span class='sub mono'>" + d.batch + "</span></td>" +
        "<td class='mono'>" + d.date + "</td><td class='num strong'>" + App.fmt(d.qty) + "</td>" +
        "<td class='num'>" + App.money(d.price) + "</td>" +
        "<td><span class='tag'>" + d.type + "</span></td>" +
        "<td>" + App.chip(d.status) + "</td>" +
        "<td class='actions'>" + (batch ? "<button class='row-action' data-action='open-batch' data-id='" + batch.id + "'>批次</button>" : "") + "</td></tr>";
    }).join("");
    const whOptions = [{ value: "", label: "全部仓库" }].concat(DB.warehouses.map(function (w) { return { value: w.name, label: w.name }; }));

    return App.pageHead({
      group: "销售 / SALES", code: "P05", title: "销售出库",
      sub: "按批次出库，默认 FIFO，可用量不足或批次待检/不合格时阻断。审核后生成出库流水并扣减批次库存。",
      deps: ["C01", "C05", "C18", "C19", "C25", "C27", "C38"],
      actions: '<button class="btn primary" data-action="open-outbound"><svg class="icon"><use href="#i-plus"></use></svg>新建出库单</button>' +
        '<button class="btn secondary" data-action="export-soon"><svg class="icon"><use href="#i-download"></use></svg>导出</button>'
    }) +
      '<div class="kpi-grid four">' +
      App.kpi("本月销售出库", "750 <small>t</small>", "3 张出库单", "success", 58) +
      App.kpi("可用库存", "3,910 <small>t</small>", "结存 4,710 - 冻结 800", "", 78) +
      App.kpi("待出库", "300 <small>t</small>", "SO-20261212-002 剩余", "warn", 42) +
      App.kpi("冻结库存", "800 <small>t</small>", "待检 200 + 不合格 600", "warn", 20) +
      "</div>" +
      '<div class="card">' + App.filterBar("p05", [
        { name: "kw", label: "出库单 / 客户 / 批次", placeholder: "搜索出库单、客户或批次" },
        { name: "warehouse", label: "仓库", type: "select", options: whOptions }
      ]) +
      '<div class="table-tools"><span class="count">FIFO 推荐批次；指定批次需权限</span><span class="spacer"></span><span class="legend"><span class="dep"><i></i>可用量 = 结存 - 冻结</span></span></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>出库单 / 订单</th><th>客户 / 仓库</th><th>物料 / 批次</th><th>日期</th><th class="num">数量(t)</th><th class="num">含税单价</th><th>类型</th><th>状态</th><th></th></tr></thead>' +
      "<tbody>" + (body || App.empty(9, "没有匹配的销售出库单")) + "</tbody></table></div>" + App.pager("p05", page.total, page.pages, page.page) + "</div>";
  };

  App.views["inventory-ledger"] = function () {
    const f = App.state.filters.p06 || {};
    const period = f.period || "2026-12";
    const warehouse = f.warehouse || "";
    const material = f.material || "";
    const batchKw = (f.batch || "").toLowerCase();
    const openMap = {
      "B-20261201-001": { opening: 0, inbound: 1200 },
      "B-20261203-002": { opening: 0, inbound: 800 },
      "B-20261205-003": { opening: 500, inbound: 1000 },
      "B-20261215-004": { opening: 0, inbound: 600 },
      "B-20261128-006": { opening: 700, inbound: 0 },
      "B-20261212-005": { opening: 500, inbound: 0 },
      "TR-20261214-001": { opening: 260, inbound: 0 }
    };
    let rows = DB.batches.map(function (b) {
      const m = openMap[b.id] || { opening: 0, inbound: 0 };
      return {
        batch: b, opening: m.opening, inbound: m.inbound, outbound: b.out, adjust: 0,
        closing: b.available + b.frozen, frozen: b.frozen, available: b.available
      };
    }).filter(function (r) {
      return (!warehouse || r.batch.warehouse === warehouse) && (!material || r.batch.material === material) &&
        (!batchKw || (r.batch.id + r.batch.material).toLowerCase().includes(batchKw));
    });
    if (period !== "2026-12") rows = [];
    const page = App.pageData("p06", rows);
    const body = page.rows.map(function (r) {
      const b = r.batch;
      return "<tr data-row data-row-type='batch' data-row-id='" + b.id + "'>" +
        "<td><strong>" + b.material + "</strong><span class='sub mono'>" + b.id + "</span></td>" +
        "<td>" + b.warehouse + "<span class='sub'>" + b.location + "</span></td>" +
        "<td class='num'>" + App.fmt(r.opening) + "</td><td class='num'>" + App.fmt(r.inbound) + "</td>" +
        "<td class='num'>" + App.fmt(r.outbound) + "</td><td class='num'>" + App.fmt(r.adjust) + "</td>" +
        "<td class='num strong'>" + App.fmt(r.closing) + "</td><td class='num'>" + App.fmt(r.frozen) + "</td>" +
        "<td class='num'>" + App.fmt(r.available) + "</td><td>" + App.qualityTag(b.quality) + "</td>" +
        "<td class='actions'><button class='row-action' data-action='open-batch' data-id='" + b.id + "'>批次</button></td></tr>";
    }).join("");
    const whOptions = [{ value: "", label: "全部仓库" }].concat(DB.warehouses.map(function (w) { return { value: w.name, label: w.name }; }));
    const matOptions = [{ value: "", label: "全部物料" }].concat(DB.materials.map(function (m) { return { value: m.name, label: m.name }; }));
    const s = DB.inventorySummary;

    return App.pageHead({
      group: "库存 / INVENTORY", code: "P06", title: "库存台账",
      sub: "按物料 × 仓库 × 批次查看期初、入库、出库、调整、期末与可用量。台账是结果，流水是事实，可随时重算校验。",
      deps: ["C03", "C19", "C21", "C36"],
      actions: '<button class="btn secondary" data-action="recalc-ledger"><svg class="icon"><use href="#i-refresh"></use></svg>重算校验</button>' +
        '<button class="btn secondary" data-action="export-soon"><svg class="icon"><use href="#i-download"></use></svg>导出</button>'
    }) +
      '<div class="kpi-grid">' +
      App.kpi("期初结存", App.fmt(s.opening) + " <small>t</small>", "2026-12-01 00:00", "", 42) +
      App.kpi("本月入库", App.fmt(s.inbound) + " <small>t</small>", "4 张已审核入库单", "success", 72) +
      App.kpi("本月出库", App.fmt(s.outbound) + " <small>t</small>", "销售 750 + 调拨 100", "warn", 22) +
      App.kpi("期末结存", App.fmt(s.closing) + " <small>t</small>", "帐实平衡 · 差异 0", "success", 78) +
      App.kpi("冻结", App.fmt(s.frozen) + " <small>t</small>", "待检 200 + 不合格 600", "warn", 20) +
      App.kpi("可用", App.fmt(s.available) + " <small>t</small>", "期末 - 冻结", "success", 82) +
      "</div>" +
      '<div class="card" style="margin-bottom:14px"><div class="card-body" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">' +
      '<span class="status success">恒等式校验通过</span><span class="calc-box" style="flex:1;min-width:300px">期初 <strong>' + App.fmt(s.opening) + '</strong> + 入库 <strong>' + App.fmt(s.inbound) + '</strong> - 出库 <strong>' + App.fmt(s.outbound) + '</strong> + 调整 <strong>' + App.fmt(s.adjust) + '</strong> = 期末 <strong>' + App.fmt(s.closing) + '</strong> t</span>' +
      '<span class="muted" style="font-size:10px">批次汇总 = 仓库汇总 = 物料汇总</span></div></div>' +
      '<div class="card">' + App.filterBar("p06", [
        { name: "period", label: "期间", type: "select", options: [{ value: "2026-12", label: "2026-12" }, { value: "2026-11", label: "2026-11" }] },
        { name: "warehouse", label: "仓库", type: "select", options: whOptions },
        { name: "material", label: "物料", type: "select", options: matOptions },
        { name: "batch", label: "批次", placeholder: "批次号" }
      ]) +
      '<div class="table-tools"><span class="count">单位：吨 · 数量保留 3 位小数</span><span class="spacer"></span><span class="legend"><span class="dep"><i></i>C03 库存按净重</span></span></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>物料 / 批次</th><th>仓库 / 货位</th><th class="num">期初</th><th class="num">入库</th><th class="num">出库</th><th class="num">调整</th><th class="num">期末</th><th class="num">冻结</th><th class="num">可用</th><th>质量</th><th></th></tr></thead>' +
      "<tbody>" + (body || App.empty(11, "该期间没有匹配的库存数据", "切换期间或重置筛选条件")) + "</tbody></table></div>" + App.pager("p06", page.total, page.pages, page.page) + "</div>";
  };

  App.views["inventory-flows"] = function () {
    const f = App.state.filters.p07 || {};
    const kw = (f.kw || "").toLowerCase();
    const type = f.type || "";
    const direction = f.direction || "";
    const rows = DB.flows.filter(function (fl) {
      return (!kw || (fl.id + fl.doc + fl.material + fl.batch).toLowerCase().includes(kw)) &&
        (!type || fl.type === type) && (!direction || fl.direction === direction);
    }).sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time); });
    const page = App.pageData("p07", rows);
    const body = page.rows.map(function (fl) {
      return "<tr data-row data-row-type='flow' data-row-id='" + fl.id + "'>" +
        "<td class='mono'>" + fl.date + "<span class='sub'>" + fl.time + "</span></td>" +
        "<td><span class='doc-link'>" + fl.doc + "</span><span class='sub'>" + fl.type + "</span></td>" +
        "<td>" + fl.material + "<span class='sub mono'>" + fl.batch + "</span></td>" +
        "<td><span class='tag " + (fl.direction === "入" ? "good" : "bad") + "'>" + fl.direction + "</span></td>" +
        "<td class='num strong'>" + App.fmt(fl.qty) + "</td><td class='num'>" + App.fmt(fl.balance) + "</td>" +
        "<td>" + fl.warehouse + "</td><td>" + fl.operator + "<span class='sub'>审核 " + fl.approver + "</span></td>" +
        "<td class='actions'><button class='row-action' data-action='open-flow' data-id='" + fl.id + "'>追溯</button></td></tr>";
    }).join("");

    return App.pageHead({
      group: "库存 / INVENTORY", code: "P07", title: "库存流水",
      sub: "每一笔库存变化的事实记录。流水只追加、不修改；冲销生成反向流水并保留原记录。",
      deps: ["C18", "C21", "C36"],
      actions: '<button class="btn secondary" data-action="export-soon"><svg class="icon"><use href="#i-download"></use></svg>导出流水</button>'
    }) +
      '<div class="kpi-grid four">' +
      App.kpi("本月流水", App.fmt(DB.flows.length) + " <small>笔</small>", "全部已记账", "", 58) +
      App.kpi("入库流水", "3,600 <small>t</small>", "采购入库 4 笔", "success", 72) +
      App.kpi("出库流水", "850 <small>t</small>", "销售 750 + 调拨 100", "warn", 22) +
      App.kpi("冲销流水", "0 <small>笔</small>", "原流水保留可追溯", "success", 4) +
      "</div>" +
      '<div class="card">' + App.filterBar("p07", [
        { name: "kw", label: "单号 / 批次 / 物料", placeholder: "搜索单号、批次或物料" },
        { name: "type", label: "单据类型", type: "select", options: [{ value: "", label: "全部类型" }, { value: "采购入库", label: "采购入库" }, { value: "销售出库", label: "销售出库" }, { value: "调拨出库", label: "调拨出库" }, { value: "内部调拨", label: "内部调拨" }] },
        { name: "direction", label: "方向", type: "select", options: [{ value: "", label: "全部方向" }, { value: "入", label: "入库" }, { value: "出", label: "出库" }] }
      ]) +
      '<div class="table-tools"><span class="count">记账时间按审核日期；业务日期可切换</span><span class="spacer"></span><span class="legend"><span class="dep"><i></i>C36 时间口径</span></span></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>记账时间</th><th>来源单据 / 类型</th><th>物料 / 批次</th><th>方向</th><th class="num">数量(t)</th><th class="num">结存(t)</th><th>仓库</th><th>经办 / 审核</th><th></th></tr></thead>' +
      "<tbody>" + (body || App.empty(9, "没有匹配的库存流水")) + "</tbody></table></div>" + App.pager("p07", page.total, page.pages, page.page) + "</div>";
  };

  App.views["inventory-batches"] = function () {
    const f = App.state.filters.p08 || {};
    const kw = (f.kw || "").toLowerCase();
    const quality = f.quality || "";
    const warehouse = f.warehouse || "";
    const rows = DB.batches.filter(function (b) {
      return (!kw || (b.id + b.material + b.supplier).toLowerCase().includes(kw)) &&
        (!quality || b.quality === quality) && (!warehouse || b.warehouse === warehouse);
    }).sort(function (a, b) { return b.arrival.localeCompare(a.arrival); });
    const page = App.pageData("p08", rows);
    const body = page.rows.map(function (b) {
      return "<tr data-row data-row-type='batch' data-row-id='" + b.id + "'>" +
        "<td><span class='mono strong'>" + b.id + "</span><span class='sub'>" + b.vehicle + "</span></td>" +
        "<td>" + b.material + "<span class='sub'>" + b.supplier + "</span></td>" +
        "<td>" + b.warehouse + "<span class='sub'>" + b.location + "</span></td>" +
        "<td class='mono'>" + b.arrival + "<span class='sub'>库龄 " + b.age + " 天</span></td>" +
        "<td class='num'>" + App.fmt(b.qty) + "</td><td class='num'>" + App.fmt(b.frozen) + "</td><td class='num strong'>" + App.fmt(b.available) + "</td>" +
        "<td>" + App.qualityTag(b.quality) + "</td><td>" + App.chip(b.status) + "</td>" +
        "<td class='actions'><button class='row-action' data-action='toggle-freeze' data-id='" + b.id + "'>" + (b.frozen > 0 ? "解冻" : "冻结") + "</button></td></tr>";
    }).join("");
    const whOptions = [{ value: "", label: "全部仓库" }].concat(DB.warehouses.map(function (w) { return { value: w.name, label: w.name }; }));

    return App.pageHead({
      group: "库存 / INVENTORY", code: "P08", title: "批次库存",
      sub: "批次是化验、结算、配煤追溯的锚点。展示批次数量、冻结、可用、质量状态与库龄，支持批次冻结/解冻。",
      deps: ["C06", "C19", "C23", "C24", "C25"],
      actions: '<button class="btn secondary" data-action="export-soon"><svg class="icon"><use href="#i-download"></use></svg>导出批次</button>'
    }) +
      '<div class="kpi-grid four">' +
      App.kpi("批次数", "7", "7 个在库批次", "", 46) +
      App.kpi("可用库存", "3,910 <small>t</small>", "可按批次出库/配煤", "success", 82) +
      App.kpi("冻结", "800 <small>t</small>", "待检 200 + 不合格 600", "warn", 20) +
      App.kpi("异常批次", "2", "待检 1 · 不合格 1", "danger", 18) +
      "</div>" +
      '<div class="card">' + App.filterBar("p08", [
        { name: "kw", label: "批次 / 物料 / 供应商", placeholder: "搜索批次、物料或供应商" },
        { name: "quality", label: "质量状态", type: "select", options: [{ value: "", label: "全部质量状态" }, { value: "合格", label: "合格" }, { value: "待检", label: "待检" }, { value: "不合格", label: "不合格" }] },
        { name: "warehouse", label: "仓库", type: "select", options: whOptions }
      ]) +
      '<div class="table-tools"><span class="count">FIFO 按到货日期排序；待检/不合格批次默认不可出库</span><span class="spacer"></span><span class="legend"><span class="dep"><i></i>C24 批次与化验</span></span></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>批次 / 车次</th><th>物料 / 供应商</th><th>仓库 / 货位</th><th>到货 / 库龄</th><th class="num">批次量(t)</th><th class="num">冻结(t)</th><th class="num">可用(t)</th><th>质量</th><th>状态</th><th></th></tr></thead>' +
      "<tbody>" + (body || App.empty(10, "没有匹配的批次")) + "</tbody></table></div>" + App.pager("p08", page.total, page.pages, page.page) + "</div>";
  };
})();
