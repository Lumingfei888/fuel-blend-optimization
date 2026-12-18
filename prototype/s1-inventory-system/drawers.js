/* ============================================================
   drawers.js — 单据/批次/流水详情抽屉
   ============================================================ */
(function () {
  const App = window.App;
  const DB = window.DB;

  function head(eyebrow, title, sub, status) {
    return '<div class="drawer-head"><div class="drawer-head-main"><div class="drawer-eyebrow">' + eyebrow + '</div><div class="drawer-title">' + title + '</div><div class="drawer-sub">' + sub + '</div></div>' +
      (status || "") + '<button class="icon-btn" data-action="close-drawer" aria-label="关闭"><svg class="icon"><use href="#i-x"></use></svg></button></div>';
  }

  function grid(items) {
    return '<div class="detail-grid">' + items.map(function (it) {
      return '<div class="item"><label>' + it[0] + '</label><strong>' + it[1] + "</strong></div>";
    }).join("") + "</div>";
  }

  function miniTable(headers, rows) {
    return '<table class="mini-table"><thead><tr>' + headers.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" + rows + "</tbody></table>";
  }

  function timeline(items) {
    return '<div class="timeline">' + items.map(function (t) {
      return '<div class="tl-item ' + (t.tone || "") + '"><span class="tl-dot"></span><div class="tl-time">' + t.time + '</div><div class="tl-title">' + t.title + '</div><div class="tl-desc">' + t.desc + '</div><div class="tl-meta">' + t.meta + "</div></div>";
    }).join("") + "</div>";
  }

  function foot(buttons) {
    return '<div class="drawer-foot"><span class="spacer"></span>' + buttons + "</div>";
  }

  App.drawerRenderers.po = function (id) {
    const o = DB.purchaseOrders.find(function (x) { return x.id === id; });
    if (!o) return "";
    return head("采购订单 / " + o.id, o.supplier, o.date + " · " + o.warehouse, App.chip(o.status)) +
      '<div class="drawer-body">' +
      '<div class="detail-section"><h4>订单信息<span class="line"></span></h4>' + grid([
        ["订单号", "<span class='mono'>" + o.id + "</span>"], ["供应商", o.supplier],
        ["物料", o.material], ["仓库", o.warehouse],
        ["订单量", App.fmt(o.qty) + " t"], ["已入库", App.fmt(o.received) + " t"],
        ["含税单价", App.money(o.price)], ["税率", o.tax + "%"],
        ["订单金额", App.money(o.qty * o.price)], ["状态", App.chip(o.status)]
      ]) + "</div>" +
      '<div class="detail-section"><h4>执行进度<span class="line"></span></h4>' + App.progress(o.received, o.qty) +
      '<div class="calc-box" style="margin-top:8px">已入库 ' + App.fmt(o.received) + " t / 订单 " + App.fmt(o.qty) + " t；入库单审核后才产生库存流水。" + App.dep("C10") + "</div></div>" +
      '<div class="detail-section"><h4>关联入库<span class="line"></span></h4>' + miniTable(["入库单", "日期", "净重", "状态"],
        DB.inbound.filter(function (d) { return d.po === o.id; }).map(function (d) {
          return "<tr><td class='mono'>" + d.id + "</td><td>" + d.date + "</td><td class='num'>" + App.fmt(d.net) + "</td><td>" + App.chip(d.status) + "</td></tr>";
        }).join("") || "<tr><td colspan='4' class='muted'>暂无入库单</td></tr>") + "</div>" +
      '<div class="detail-section"><h4>状态时间线<span class="line"></span></h4>' + timeline([
        { time: o.date + " 09:12", title: "创建采购订单", desc: "王强 创建 " + o.id, meta: "状态：草稿 → 待审核", tone: "done" },
        { time: o.date + " 09:40", title: "审核通过", desc: "李静 审核；等待到货", meta: "状态：待审核 → 已审核", tone: "done" },
        { time: o.delivery + " 10:05", title: "到货执行", desc: "已入库 " + App.fmt(o.received) + " t", meta: o.status, tone: o.status === "已完成" ? "done" : "warn" }
      ]) + "</div>" +
      "</div>" + foot('<button class="btn secondary" data-action="close-drawer">关闭</button><button class="btn primary" data-action="print-soon">打印订单</button>');
  };

  App.drawerRenderers.inbound = function (id) {
    const d = DB.inbound.find(function (x) { return x.id === id; });
    if (!d) return "";
    const b = DB.batches.find(function (x) { return x.id === d.batch; });
    return head("采购入库 / " + d.id, d.supplier, d.date + " · " + d.warehouse, App.chip(d.status)) +
      '<div class="drawer-body">' +
      '<div class="detail-section"><h4>计量与批次<span class="line"></span></h4>' + grid([
        ["入库单", "<span class='mono'>" + d.id + "</span>"], ["采购订单", "<span class='mono'>" + d.po + "</span>"],
        ["物料", d.material], ["批次", "<span class='mono'>" + d.batch + "</span>"],
        ["毛重", App.fmt(d.gross) + " t"], ["皮重", App.fmt(d.tare) + " t"],
        ["净重", "<strong>" + App.fmt(d.net) + " t</strong>"], ["质量状态", App.qualityTag(d.quality)],
        ["化验单", "<span class='mono'>" + d.lab + "</span>"], ["结算", d.settlement]
      ]) + "</div>" +
      '<div class="detail-section"><h4>水分与结算预览<span class="line"></span></h4>' +
      '<div class="calc-box">实际全水 8.5% · 合同基准 8.0% · 建议结算重量 <strong>' + App.fmt(d.net * (1 - 0.085) / (1 - 0.08), 2) + " t</strong>" + App.dep("C02") + '<br><span class="muted">结算重量仅影响金额，不回写库存数量 ' + App.dep("C11") + '</span></div></div>' +
      '<div class="detail-section"><h4>关联批次<span class="line"></span></h4>' + (b ? grid([
        ["批次号", "<span class='mono'>" + b.id + "</span>"], ["仓库 / 货位", b.warehouse + " / " + b.location],
        ["批次量", App.fmt(b.qty) + " t"], ["可用 / 冻结", App.fmt(b.available) + " / " + App.fmt(b.frozen) + " t"],
        ["质量状态", App.qualityTag(b.quality)], ["状态", App.chip(b.status)]
      ]) : '<div class="muted">审核后生成批次</div>') + "</div>" +
      '<div class="detail-section"><h4>状态时间线<span class="line"></span></h4>' + timeline([
        { time: d.date + " 08:12", title: "创建入库单", desc: "王强 根据 " + d.po + " 创建", meta: "状态：草稿 → 待审核", tone: "done" },
        { time: d.date + " 08:30", title: "计量完成", desc: "毛重 " + App.fmt(d.gross) + " / 皮重 " + App.fmt(d.tare) + " / 净重 " + App.fmt(d.net), meta: "批次 " + d.batch, tone: "done" },
        { time: d.date + " 09:10", title: d.status === "待审核" ? "等待审核" : "审核通过并记账", desc: d.status === "待审核" ? "尚未产生库存流水" : "李静 审核，库存流水 +" + App.fmt(d.net) + " t", meta: "状态：" + d.status, tone: d.status === "待审核" ? "warn" : "done" },
        { time: d.date + " 10:05", title: "化验单关联", desc: d.lab === "—" ? "化验单待关联" : d.lab + " · " + d.quality, meta: "质量状态：" + d.quality, tone: d.quality === "合格" ? "done" : d.quality === "不合格" ? "danger" : "warn" }
      ]) + "</div>" +
      "</div>" + foot(
        (d.status === "待审核" ? '<button class="btn primary" data-action="approve-doc" data-type="inbound" data-id="' + d.id + '">审核入库</button>' : '<button class="btn secondary" data-action="print-soon">打印入库单</button>') +
        '<button class="btn secondary" data-action="close-drawer">关闭</button>'
      );
  };

  App.drawerRenderers.so = function (id) {
    const o = DB.salesOrders.find(function (x) { return x.id === id; });
    if (!o) return "";
    return head("销售订单 / " + o.id, o.customer, o.date + " · " + o.warehouse, App.chip(o.status)) +
      '<div class="drawer-body">' +
      '<div class="detail-section"><h4>订单信息<span class="line"></span></h4>' + grid([
        ["订单号", "<span class='mono'>" + o.id + "</span>"], ["客户", o.customer],
        ["物料", o.material], ["仓库", o.warehouse],
        ["订单量", App.fmt(o.qty) + " t"], ["已出库", App.fmt(o.shipped) + " t"],
        ["含税单价", App.money(o.price)], ["税率", o.tax + "%"],
        ["订单金额", App.money(o.qty * o.price)], ["状态", App.chip(o.status)]
      ]) + "</div>" +
      '<div class="detail-section"><h4>执行进度<span class="line"></span></h4>' + App.progress(o.shipped, o.qty, o.status === "部分出库" ? "warn" : "") +
      '<div class="calc-box" style="margin-top:8px">订单阶段只提示可用量，不占用库存；出库审核时才扣减。' + App.dep("C19") + "</div></div>" +
      '<div class="detail-section"><h4>关联出库<span class="line"></span></h4>' + miniTable(["出库单", "日期", "数量", "状态"],
        DB.outbound.filter(function (d) { return d.so === o.id; }).map(function (d) {
          return "<tr><td class='mono'>" + d.id + "</td><td>" + d.date + "</td><td class='num'>" + App.fmt(d.qty) + "</td><td>" + App.chip(d.status) + "</td></tr>";
        }).join("") || "<tr><td colspan='4' class='muted'>暂无出库单</td></tr>") + "</div>" +
      "</div>" + foot('<button class="btn secondary" data-action="close-drawer">关闭</button><button class="btn primary" data-action="open-outbound">新建出库</button>');
  };

  App.drawerRenderers.outbound = function (id) {
    const d = DB.outbound.find(function (x) { return x.id === id; });
    if (!d) return "";
    const b = DB.batches.find(function (x) { return x.id === d.batch; });
    return head("销售出库 / " + d.id, d.customer, d.date + " · " + d.warehouse, App.chip(d.status)) +
      '<div class="drawer-body">' +
      '<div class="detail-section"><h4>出库信息<span class="line"></span></h4>' + grid([
        ["出库单", "<span class='mono'>" + d.id + "</span>"], ["销售订单", "<span class='mono'>" + d.so + "</span>"],
        ["客户", d.customer], ["物料", d.material],
        ["批次", "<span class='mono'>" + d.batch + "</span>"], ["数量", App.fmt(d.qty) + " t"],
        ["含税单价", App.money(d.price)], ["类型", d.type],
        ["仓库", d.warehouse], ["状态", App.chip(d.status)]
      ]) + "</div>" +
      '<div class="detail-section"><h4>批次可用量<span class="line"></span></h4>' + (b ? grid([
        ["批次", "<span class='mono'>" + b.id + "</span>"], ["质量", App.qualityTag(b.quality)],
        ["结存", App.fmt(b.qty - b.out) + " t"], ["可用", App.fmt(b.available) + " t"],
        ["冻结", App.fmt(b.frozen) + " t"], ["库龄", b.age + " 天"]
      ]) : '<div class="muted">批次不存在</div>') + "</div>" +
      '<div class="detail-section"><h4>库存流水<span class="line"></span></h4>' + miniTable(["流水", "方向", "数量", "结存"],
        DB.flows.filter(function (f) { return f.doc === d.id; }).map(function (f) {
          return "<tr><td class='mono'>" + f.id + "</td><td>" + f.direction + "</td><td class='num'>" + App.fmt(f.qty) + "</td><td class='num'>" + App.fmt(f.balance) + "</td></tr>";
        }).join("") || "<tr><td colspan='4' class='muted'>暂无流水</td></tr>") + "</div>" +
      "</div>" + foot('<button class="btn secondary" data-action="close-drawer">关闭</button><button class="btn secondary" data-action="print-soon">打印出库单</button>');
  };

  App.drawerRenderers.batch = function (id) {
    const b = DB.batches.find(function (x) { return x.id === id; });
    if (!b) return "";
    const flows = DB.flows.filter(function (f) { return f.batch === b.id; });
    return head("批次库存 / " + b.id, b.material + " · " + b.supplier, b.warehouse + " / " + b.location, App.chip(b.status)) +
      '<div class="drawer-body">' +
      '<div class="detail-section"><h4>批次信息<span class="line"></span></h4>' + grid([
        ["批次号", "<span class='mono'>" + b.id + "</span>"], ["物料", b.material],
        ["供应商", b.supplier], ["仓库 / 货位", b.warehouse + " / " + b.location],
        ["到货日期", b.arrival], ["车次", b.vehicle],
        ["入库单", "<span class='mono'>" + b.inbound + "</span>"], ["化验单", "<span class='mono'>" + b.lab + "</span>"],
        ["质量状态", App.qualityTag(b.quality)], ["库龄", b.age + " 天"]
      ]) + "</div>" +
      '<div class="detail-section"><h4>数量结构<span class="line"></span></h4>' + grid([
        ["批次量", App.fmt(b.qty) + " t"], ["已出库", App.fmt(b.out) + " t"],
        ["结存", App.fmt(b.qty - b.out) + " t"], ["冻结", App.fmt(b.frozen) + " t"],
        ["可用", "<strong>" + App.fmt(b.available) + " t</strong>"], ["可用公式", "结存 - 冻结 " + App.dep("C19")]
      ]) + "</div>" +
      '<div class="detail-section"><h4>批次流水<span class="line"></span></h4>' + miniTable(["日期", "单据", "方向", "数量", "结存"],
        flows.map(function (f) {
          return "<tr><td>" + f.date + "</td><td class='mono'>" + f.doc + "</td><td>" + f.direction + "</td><td class='num'>" + App.fmt(f.qty) + "</td><td class='num'>" + App.fmt(f.balance) + "</td></tr>";
        }).join("") || "<tr><td colspan='5' class='muted'>暂无流水</td></tr>") + "</div>" +
      '<div class="detail-section"><h4>追溯<span class="line"></span></h4><div class="calc-box">供应商 → 采购订单 → 入库单 → 批次 → 化验单（S2）→ 出库/配煤方案。当前批次 ' + App.dep("C23") + " " + App.dep("C24") + "</div></div>" +
      "</div>" + foot('<button class="btn secondary" data-action="toggle-freeze" data-id="' + b.id + '">' + (b.frozen > 0 ? "解冻批次" : "冻结批次") + '</button><button class="btn secondary" data-action="close-drawer">关闭</button>');
  };

  App.drawerRenderers.flow = function (id) {
    const f = DB.flows.find(function (x) { return x.id === id; });
    if (!f) return "";
    const b = DB.batches.find(function (x) { return x.id === f.batch; });
    return head("库存流水 / " + f.id, f.type, f.date + " " + f.time + " · " + f.warehouse, '<span class="tag ' + (f.direction === "入" ? "good" : "bad") + '">' + f.direction + "</span>") +
      '<div class="drawer-body">' +
      '<div class="detail-section"><h4>流水信息<span class="line"></span></h4>' + grid([
        ["流水号", "<span class='mono'>" + f.id + "</span>"], ["来源单据", "<span class='mono'>" + f.doc + "</span>"],
        ["单据类型", f.type], ["方向", f.direction],
        ["物料", f.material], ["批次", "<span class='mono'>" + f.batch + "</span>"],
        ["数量", App.fmt(f.qty) + " t"], ["结存", App.fmt(f.balance) + " t"],
        ["经办人", f.operator], ["审核人", f.approver]
      ]) + "</div>" +
      '<div class="detail-section"><h4>追溯链<span class="line"></span></h4><div class="timeline">' +
      '<div class="tl-item done"><span class="tl-dot"></span><div class="tl-time">' + f.date + " " + f.time + '</div><div class="tl-title">审核记账</div><div class="tl-desc">' + f.operator + " 经办 · " + f.approver + ' 审核</div><div class="tl-meta">来源 ' + f.doc + "</div></div>" +
      '<div class="tl-item"><span class="tl-dot"></span><div class="tl-time">' + f.date + '</div><div class="tl-title">批次 ' + f.batch + '</div><div class="tl-desc">' + (b ? b.material + " · " + b.supplier + " · " + b.warehouse : "批次不存在") + '</div><div class="tl-meta">批次结存 ' + (b ? App.fmt(b.qty - b.out) : "—") + " t</div></div>" +
      "</div></div>" +
      '<div class="detail-section"><h4>记账规则<span class="line"></span></h4><div class="calc-box">流水只追加、不修改；冲销生成反向流水并保留原记录。' + App.dep("C18") + " " + App.dep("C36") + "</div></div>" +
      "</div>" + foot('<button class="btn secondary" data-action="open-doc" data-type="' + (f.type === "采购入库" ? "inbound" : "outbound") + '" data-id="' + f.doc + '">查看来源单据</button><button class="btn secondary" data-action="close-drawer">关闭</button>');
  };

  App.drawerRenderers.adjust = function (id) {
    const a = DB.adjustments.find(function (x) { return x.id === id; });
    if (!a) return "";
    return head("库存调整 / " + a.id, a.type + " · " + a.material, a.date + " · " + a.warehouse, App.chip(a.status)) +
      '<div class="drawer-body"><div class="detail-section"><h4>调整信息<span class="line"></span></h4>' + grid([
        ["调整单", "<span class='mono'>" + a.id + "</span>"], ["类型", a.type],
        ["来源", "<span class='mono'>" + a.source + "</span>"], ["物料 / 批次", a.material + " / " + a.batch],
        ["数量", (a.qty > 0 ? "+" : "") + App.fmt(a.qty) + " t"], ["原因", a.reason],
        ["经办人", a.owner], ["状态", App.chip(a.status)]
      ]) + "</div>" +
      '<div class="detail-section"><h4>审批与记账<span class="line"></span></h4><div class="calc-box">审批通过后生成调整流水；盘亏减少结存，盘盈增加结存。禁止直接修改台账。' + App.dep("C17") + "</div></div></div>" +
      foot((a.status === "待审核" ? '<button class="btn primary" data-action="approve-doc" data-type="adjust" data-id="' + a.id + '">审核调整</button>' : "") + '<button class="btn secondary" data-action="close-drawer">关闭</button>');
  };

  App.drawerRenderers.transfer = function (id) {
    const t = DB.transfers.find(function (x) { return x.id === id; });
    if (!t) return "";
    return head("仓间调拨 / " + t.id, t.from + " → " + t.to, t.date + " · 一步式调拨", App.chip(t.status)) +
      '<div class="drawer-body"><div class="detail-section"><h4>调拨信息<span class="line"></span></h4>' + grid([
        ["调拨单", "<span class='mono'>" + t.id + "</span>"], ["调出 / 调入", t.from + " → " + t.to],
        ["物料", t.material], ["批次", "<span class='mono'>" + t.batch + "</span>"],
        ["数量", App.fmt(t.qty) + " t"], ["经办人", t.owner],
        ["状态", App.chip(t.status)], ["方式", "一步式"]
      ]) + "</div>" +
      '<div class="detail-section"><h4>库存影响<span class="line"></span></h4><div class="calc-box">源仓出库与目标仓入库同时生效，总量不变。' + App.dep("C28") + "</div></div></div>" +
      foot('<button class="btn secondary" data-action="close-drawer">关闭</button>');
  };

  App.drawerRenderers["count-line"] = function (batch) {
    const c = DB.counts[0];
    const l = c.lines.find(function (x) { return x.batch === batch; });
    if (!l) return "";
    return head("盘点明细 / " + l.batch, l.material, "账面 " + App.fmt(l.book) + " t · 实盘 " + App.fmt(l.actual) + " t", App.chip(c.status)) +
      '<div class="drawer-body"><div class="detail-section"><h4>盘点行<span class="line"></span></h4>' + grid([
        ["批次", "<span class='mono'>" + l.batch + "</span>"], ["物料", l.material],
        ["货位", l.location], ["账面数", App.fmt(l.book) + " t"],
        ["实盘数", App.fmt(l.actual) + " t"], ["差异", (l.actual - l.book > 0 ? "+" : "") + App.fmt(l.actual - l.book) + " t"],
        ["差异原因", l.reason || "—"], ["备注", l.note || "—"]
      ]) + "</div></div>" +
      foot('<button class="btn primary" data-action="open-count-line" data-id="' + l.batch + '">录入实盘</button><button class="btn secondary" data-action="close-drawer">关闭</button>');
  };
})();
