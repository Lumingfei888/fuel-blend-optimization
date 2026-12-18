/* ============================================================
   views-a.js — P01 主数据 / P02 采购订单 / P03 采购入库 / P04 销售订单
   ============================================================ */
(function () {
  const App = window.App;
  const DB = window.DB;

  const supplierOptions = [{ value: "", label: "全部供应商" }].concat(DB.suppliers.map(function (s) { return { value: s.name, label: s.name }; }));
  const materialOptions = [{ value: "", label: "全部物料" }].concat(DB.materials.map(function (m) { return { value: m.name, label: m.name }; }));

  App.views.master = function () {
    const tab = App.state.tab.master;
    const kw = (App.state.filters.p01 && App.state.filters.p01.kw || "").toLowerCase();
    const status = App.state.filters.p01 && App.state.filters.p01.status || "";
    const tabs = [
      { key: "materials", label: "物料 / 煤种", count: DB.materials.length },
      { key: "suppliers", label: "供应商", count: DB.suppliers.length },
      { key: "customers", label: "客户", count: DB.customers.length },
      { key: "warehouses", label: "仓库 / 货位", count: DB.warehouses.length },
      { key: "units", label: "计量单位", count: 3 },
      { key: "contracts", label: "合同 / 价格", count: DB.contracts.length }
    ];
    let rows = [];
    if (tab === "materials") {
      rows = DB.materials.filter(function (m) {
        return (!kw || (m.code + m.name + m.type).toLowerCase().includes(kw)) && (!status || m.status === status);
      }).map(function (m) {
        return "<tr><td class='mono strong'>" + m.code + "</td><td><strong>" + m.name + "</strong><span class='sub'>" + m.type + "</span></td>" +
          "<td>" + m.spec + "</td><td>" + m.warehouse + "</td><td class='num'>" + App.fmt(m.stock) + "</td><td class='num'>" + App.fmt(m.available) + "</td>" +
          "<td>" + App.chip(m.status) + "</td><td class='actions'><button class='row-action' data-action='open-master' data-tab='materials' data-id='" + m.code + "'>编辑</button></td></tr>";
      }).join("");
    } else if (tab === "suppliers") {
      rows = DB.suppliers.filter(function (s) {
        return (!kw || (s.code + s.name + s.materials).toLowerCase().includes(kw)) && (!status || s.status === status);
      }).map(function (s) {
        return "<tr><td class='mono strong'>" + s.code + "</td><td><strong>" + s.name + "</strong><span class='sub'>" + s.type + "</span></td>" +
          "<td>" + s.contact + "</td><td class='mono'>" + s.phone + "</td><td>" + s.materials + "</td><td>" + App.chip(s.status) + "</td>" +
          "<td class='actions'><button class='row-action' data-action='open-master' data-tab='suppliers' data-id='" + s.code + "'>编辑</button></td></tr>";
      }).join("");
    } else if (tab === "customers") {
      rows = DB.customers.filter(function (c) { return !kw || (c.code + c.name).toLowerCase().includes(kw); }).map(function (c) {
        return "<tr><td class='mono strong'>" + c.code + "</td><td><strong>" + c.name + "</strong><span class='sub'>" + c.type + "</span></td>" +
          "<td>" + c.contact + "</td><td class='mono'>" + c.phone + "</td><td>" + App.chip(c.status) + "</td>" +
          "<td class='actions'><button class='row-action' data-action='open-master' data-tab='customers' data-id='" + c.code + "'>编辑</button></td></tr>";
      }).join("");
    } else if (tab === "warehouses") {
      rows = DB.warehouses.filter(function (w) { return !kw || (w.code + w.name + w.location).toLowerCase().includes(kw); }).map(function (w) {
        const pct = Math.round(w.stock / w.capacity * 100);
        return "<tr><td class='mono strong'>" + w.code + "</td><td><strong>" + w.name + "</strong></td><td>" + w.location + "</td>" +
          "<td class='num'>" + App.fmt(w.capacity) + " t</td><td style='min-width:150px'>" + App.progress(w.stock, w.capacity) + "</td>" +
          "<td>" + w.manager + "</td><td>" + App.chip(w.status) + "</td>" +
          "<td class='actions'><button class='row-action' data-action='open-master' data-tab='warehouses' data-id='" + w.code + "'>编辑</button></td></tr>";
      }).join("");
    } else if (tab === "units") {
      rows = [
        ["吨", "t", "库存 / 计量基准单位", "1 t = 1,000 kg", "启用"],
        ["千克", "kg", "辅助单位 / 化验样品", "1 kg = 0.001 t", "启用"],
        ["百分比", "%", "质量指标 / 水分 / 灰分", "保留 2 位小数", "启用"]
      ].map(function (u) {
        return "<tr><td class='mono strong'>" + u[0] + "</td><td class='mono'>" + u[1] + "</td><td>" + u[2] + "</td><td class='mono'>" + u[3] + "</td><td>" + App.chip(u[4]) + "</td><td class='actions'><button class='row-action' data-action='open-master' data-tab='units' data-id='" + u[0] + "'>查看</button></td></tr>";
      }).join("");
    } else {
      rows = DB.contracts.filter(function (c) { return !kw || (c.code + c.supplier + c.material).toLowerCase().includes(kw); }).map(function (c) {
        return "<tr><td class='mono strong'>" + c.code + "</td><td>" + c.supplier + "</td><td>" + c.material + "</td>" +
          "<td class='num'>" + App.money(c.price) + "</td><td class='num'>" + c.tax + "%</td><td class='mono'>" + c.start + " → " + c.end + "</td>" +
          "<td>" + App.chip(c.status) + "</td><td class='actions'><button class='row-action' data-action='open-master' data-tab='contracts' data-id='" + c.code + "'>查看</button></td></tr>";
      }).join("");
    }
    const headers = {
      materials: ["编码", "名称 / 类型", "质量规格", "默认仓库", "库存(t)", "可用(t)", "状态", "操作"],
      suppliers: ["编码", "供应商", "联系人", "电话", "供货范围", "状态", "操作"],
      customers: ["编码", "客户", "类型", "联系人", "电话", "状态", "操作"],
      warehouses: ["编码", "仓库", "位置", "容量", "负荷", "负责人", "状态", "操作"],
      units: ["单位", "符号", "用途", "换算 / 精度", "状态", "操作"],
      contracts: ["合同号", "供应商", "物料", "含税价", "税率", "有效期", "状态", "操作"]
    }[tab];
    const colCount = headers.length;

    return App.pageHead({
      group: "基础数据 / MASTER DATA", code: "P01", title: "主数据管理",
      sub: "物料、供应商、客户、仓库、计量单位与合同价格的主数据底座。主数据停用不删除，历史单据可追溯。",
      deps: ["C04", "C07", "C08", "C23", "C35"],
      actions: '<button class="btn primary" data-action="open-master" data-tab="' + tab + '"><svg class="icon"><use href="#i-plus"></use></svg>新增</button>' +
        '<button class="btn secondary" data-action="export-soon"><svg class="icon"><use href="#i-download"></use></svg>导出</button>'
    }) +
      '<div class="kpi-grid four">' +
      App.kpi("物料 / 煤种", "7", "炼焦煤 4 · 喷吹煤 2 · 焦炭 1", "", 70) +
      App.kpi("供应商", "7", "含 1 个内部单位", "", 58) +
      App.kpi("仓库 / 货位", "3", "总容量 25,000 t", "", 46) +
      App.kpi("有效合同", "4", "价格版本化 · 有效期校验", "success", 64) +
      "</div>" +
      '<div class="card">' + App.tabs("master", tabs) +
      App.filterBar("p01", [
        { name: "kw", label: "编码 / 名称", placeholder: "输入编码、名称或规格" },
        { name: "status", label: "状态", type: "select", options: [{ value: "", label: "全部状态" }, { value: "启用", label: "启用" }, { value: "停用", label: "停用" }] }
      ]) +
      '<div class="table-tools"><span class="count">主数据变更需留痕；被引用记录不可物理删除</span><span class="spacer"></span><span class="legend"><span class="dep"><i></i>口径标注可点击</span></span></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr>' + headers.map(function (h, i) {
        return "<th class='" + (i >= 4 && h !== "状态" && h !== "操作" ? "num" : "") + "'>" + h + "</th>";
      }).join("") + "</tr></thead><tbody>" + (rows || App.empty(colCount, "没有匹配的主数据")) + "</tbody></table></div></div>";
  };

  App.views["purchase-orders"] = function () {
    const f = App.state.filters.p02 || {};
    const kw = (f.kw || "").toLowerCase();
    const supplier = f.supplier || "";
    const status = f.status || "";
    const rows = DB.purchaseOrders.filter(function (o) {
      return (!kw || (o.id + o.material + o.supplier).toLowerCase().includes(kw)) &&
        (!supplier || o.supplier === supplier) && (!status || o.status === status);
    }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    const page = App.pageData("p02", rows);
    const body = page.rows.map(function (o) {
      const amount = o.qty * o.price;
      return "<tr data-row data-row-type='po' data-row-id='" + o.id + "'>" +
        "<td><span class='doc-link'>" + o.id + "</span><span class='sub'>" + o.date + "</span></td>" +
        "<td>" + o.supplier + "<span class='sub'>" + o.warehouse + "</span></td>" +
        "<td>" + o.material + "</td><td class='num'>" + App.fmt(o.qty) + "</td><td class='num'>" + App.fmt(o.received) + "</td>" +
        "<td style='min-width:130px'>" + App.progress(o.received, o.qty, o.status === "执行中" ? "warn" : "") + "</td>" +
        "<td class='num'>" + App.money(o.price) + "</td><td class='num'>" + App.money(amount) + "</td>" +
        "<td>" + App.chip(o.status) + "</td><td class='actions'><button class='row-action' data-action='open-doc' data-type='po' data-id='" + o.id + "'>详情</button></td></tr>";
    }).join("");

    return App.pageHead({
      group: "采购 / PURCHASE", code: "P02", title: "采购订单",
      sub: "采购订单是入库的上游依据，不直接产生库存。支持部分执行、关闭与超量容差控制。",
      deps: ["C07", "C08", "C09", "C10", "C27"],
      actions: '<button class="btn primary" data-action="open-po"><svg class="icon"><use href="#i-plus"></use></svg>新建采购订单</button>' +
        '<button class="btn secondary" data-action="export-soon"><svg class="icon"><use href="#i-download"></use></svg>导出</button>'
    }) +
      '<div class="kpi-grid four">' +
      App.kpi("本月采购订单", "6", "含税金额 " + App.money(DB.purchaseOrders.reduce(function (s, o) { return s + o.qty * o.price; }, 0)), "", 72) +
      App.kpi("执行中", "2", "气煤 500t · 瘦煤 700t", "warn", 34) +
      App.kpi("已完成", "4", "累计入库 3,600t", "success", 66) +
      App.kpi("到货及时率", "96.8%", "较上月 +1.2%", "success", 96) +
      "</div>" +
      '<div class="card">' + App.filterBar("p02", [
        { name: "kw", label: "单号 / 物料", placeholder: "搜索单号或物料" },
        { name: "supplier", label: "供应商", type: "select", options: supplierOptions },
        { name: "status", label: "状态", type: "select", options: [{ value: "", label: "全部状态" }, { value: "执行中", label: "执行中" }, { value: "已完成", label: "已完成" }] }
      ]) +
      '<div class="table-tools"><span class="count">采购订单不记账；入库单审核后才更新库存</span><span class="spacer"></span><span class="legend"><span class="warn"><i></i>执行中</span><span class="ok"><i></i>已完成</span></span></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>订单号 / 日期</th><th>供应商 / 仓库</th><th>物料</th><th class="num">订单量(t)</th><th class="num">已入库(t)</th><th>执行进度</th><th class="num">含税单价</th><th class="num">订单金额</th><th>状态</th><th></th></tr></thead>' +
      "<tbody>" + (body || App.empty(10, "没有匹配的采购订单")) + "</tbody></table></div>" + App.pager("p02", page.total, page.pages, page.page) + "</div>";
  };

  App.views["purchase-inbound"] = function () {
    const f = App.state.filters.p03 || {};
    const kw = (f.kw || "").toLowerCase();
    const quality = f.quality || "";
    const status = f.status || "";
    const rows = DB.inbound.filter(function (d) {
      return (!kw || (d.id + d.material + d.supplier + d.batch).toLowerCase().includes(kw)) &&
        (!quality || d.quality === quality) && (!status || d.status === status);
    }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    const page = App.pageData("p03", rows);
    const body = page.rows.map(function (d) {
      return "<tr data-row data-row-type='inbound' data-row-id='" + d.id + "'>" +
        "<td><span class='doc-link'>" + d.id + "</span><span class='sub'>" + d.po + "</span></td>" +
        "<td>" + d.supplier + "<span class='sub'>" + d.warehouse + "</span></td>" +
        "<td>" + d.material + "<span class='sub mono'>" + d.batch + "</span></td>" +
        "<td class='mono'>" + d.date + "</td>" +
        "<td class='num'>" + App.fmt(d.gross) + " / " + App.fmt(d.tare) + " / <strong>" + App.fmt(d.net) + "</strong></td>" +
        "<td>" + App.qualityTag(d.quality) + "</td>" +
        "<td><span class='tag " + (d.settlement === "正式" ? "good" : "wait") + "'>" + d.settlement + "</span></td>" +
        "<td>" + App.chip(d.status) + "</td>" +
        "<td class='actions'>" + (d.status === "待审核" ? "<button class='row-action' data-action='approve-doc' data-type='inbound' data-id='" + d.id + "'>审核</button>" : "<button class='row-action' data-action='open-doc' data-type='inbound' data-id='" + d.id + "'>详情</button>") + "</td></tr>";
    }).join("");

    return App.pageHead({
      group: "采购 / PURCHASE", code: "P03", title: "采购入库",
      sub: "到厂计量、批次生成、质量状态与入库记账。审核后产生库存流水；化验未出可暂估入库并冻结可用量。",
      deps: ["C01", "C02", "C03", "C05", "C10", "C11", "C23", "C24", "C38"],
      actions: '<button class="btn primary" data-action="open-inbound"><svg class="icon"><use href="#i-plus"></use></svg>新建入库单</button>' +
        '<button class="btn secondary" data-action="print-soon"><svg class="icon"><use href="#i-printer"></use></svg>打印</button>'
    }) +
      '<div class="kpi-grid">' +
      App.kpi("本月入库", "3,600 <small>t</small>", "4 张已审核入库单", "success", 72) +
      App.kpi("待审核", "2 <small>张</small>", "气煤 500t · 瘦煤 700t", "warn", 34) +
      App.kpi("待检批次", "1 <small>批</small>", "肥煤 800t · 冻结 200t", "warn", 22) +
      App.kpi("计量差异", "0 <small>笔</small>", "复磅阈值 0.3%", "success", 8) +
      App.kpi("超订单预警", "0 <small>笔</small>", "容差内入库", "success", 8) +
      "</div>" +
      '<div class="card">' + App.filterBar("p03", [
        { name: "kw", label: "单号 / 批次 / 供应商", placeholder: "搜索入库单、批次、供应商" },
        { name: "quality", label: "质量状态", type: "select", options: [{ value: "", label: "全部质量状态" }, { value: "合格", label: "合格" }, { value: "待检", label: "待检" }, { value: "不合格", label: "不合格" }] },
        { name: "status", label: "单据状态", type: "select", options: [{ value: "", label: "全部状态" }, { value: "待审核", label: "待审核" }, { value: "已审核", label: "已审核" }, { value: "已完成", label: "已完成" }] }
      ]) +
      '<div class="table-tools"><span class="count">毛重 / 皮重 / 净重（t） · 净重自动计算</span><span class="spacer"></span><span class="legend"><span class="dep"><i></i>C02 水分扣重仅影响结算，不回写库存</span></span></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>入库单 / 订单</th><th>供应商 / 仓库</th><th>物料 / 批次</th><th>到货日期</th><th class="num">毛重 / 皮重 / 净重</th><th>质量 ' + App.dep("C24") + '</th><th>结算 ' + App.dep("C10") + '</th><th>状态</th><th></th></tr></thead>' +
      "<tbody>" + (body || App.empty(9, "没有匹配的入库单")) + "</tbody></table></div>" + App.pager("p03", page.total, page.pages, page.page) + "</div>";
  };

  App.views["sales-orders"] = function () {
    const f = App.state.filters.p04 || {};
    const kw = (f.kw || "").toLowerCase();
    const customer = f.customer || "";
    const status = f.status || "";
    const rows = DB.salesOrders.filter(function (o) {
      return (!kw || (o.id + o.material + o.customer).toLowerCase().includes(kw)) &&
        (!customer || o.customer === customer) && (!status || o.status === status);
    }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    const page = App.pageData("p04", rows);
    const body = page.rows.map(function (o) {
      return "<tr data-row data-row-type='so' data-row-id='" + o.id + "'>" +
        "<td><span class='doc-link'>" + o.id + "</span><span class='sub'>" + o.date + "</span></td>" +
        "<td>" + o.customer + "<span class='sub'>" + o.warehouse + "</span></td>" +
        "<td>" + o.material + "</td><td class='num'>" + App.fmt(o.qty) + "</td><td class='num'>" + App.fmt(o.shipped) + "</td>" +
        "<td style='min-width:130px'>" + App.progress(o.shipped, o.qty, o.status === "部分出库" ? "warn" : "") + "</td>" +
        "<td class='num'>" + App.money(o.price) + "</td><td class='num'>" + App.money(o.qty * o.price) + "</td>" +
        "<td>" + App.chip(o.status) + "</td><td class='actions'><button class='row-action' data-action='open-doc' data-type='so' data-id='" + o.id + "'>详情</button></td></tr>";
    }).join("");
    const customerOptions = [{ value: "", label: "全部客户" }].concat(DB.customers.map(function (c) { return { value: c.name, label: c.name }; }));

    return App.pageHead({
      group: "销售 / SALES", code: "P04", title: "销售订单",
      sub: "销售订单不直接扣减库存；出库审核时才校验批次可用量并记账。支持部分出库与关闭。",
      deps: ["C07", "C08", "C09", "C19", "C27"],
      actions: '<button class="btn primary" data-action="open-so"><svg class="icon"><use href="#i-plus"></use></svg>新建销售订单</button>' +
        '<button class="btn secondary" data-action="export-soon"><svg class="icon"><use href="#i-download"></use></svg>导出</button>'
    }) +
      '<div class="kpi-grid four">' +
      App.kpi("本月销售订单", "4", "含税金额 " + App.money(DB.salesOrders.reduce(function (s, o) { return s + o.qty * o.price; }, 0)), "", 58) +
      App.kpi("待出库", "300 <small>t</small>", "SO-20261212-002 剩余", "warn", 42) +
      App.kpi("可用库存", "3,910 <small>t</small>", "已扣除冻结 800t", "success", 70) +
      App.kpi("待审核", "1 <small>张</small>", "焦炭 100t", "warn", 20) +
      "</div>" +
      '<div class="card">' + App.filterBar("p04", [
        { name: "kw", label: "单号 / 物料", placeholder: "搜索订单或物料" },
        { name: "customer", label: "客户", type: "select", options: customerOptions },
        { name: "status", label: "状态", type: "select", options: [{ value: "", label: "全部状态" }, { value: "待审核", label: "待审核" }, { value: "部分出库", label: "部分出库" }, { value: "已完成", label: "已完成" }] }
      ]) +
      '<div class="table-tools"><span class="count">订单阶段只做可用量提示，不占用库存</span><span class="spacer"></span><span class="legend"><span class="warn"><i></i>部分出库</span><span class="ok"><i></i>已完成</span></span></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>订单号 / 日期</th><th>客户 / 仓库</th><th>物料</th><th class="num">订单量(t)</th><th class="num">已出库(t)</th><th>执行进度</th><th class="num">含税单价</th><th class="num">订单金额</th><th>状态</th><th></th></tr></thead>' +
      "<tbody>" + (body || App.empty(10, "没有匹配的销售订单")) + "</tbody></table></div>" + App.pager("p04", page.total, page.pages, page.page) + "</div>";
  };
})();
