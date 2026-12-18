/* ============================================================
   mutations.js — demo data mutations (no backend)
   ============================================================ */
(function () {
  const App = window.App;
  const DB = window.DB;
  const M = App.mutations;

  function form(id) { return document.getElementById(id); }
  function fd(id) { var f = form(id); return f ? new FormData(f) : null; }
  function v(data, name) { return data ? String(data.get(name) || "").trim() : ""; }
  function n(data, name) { return parseFloat((data && data.get(name)) || 0) || 0; }
  function now() {
    var d = new Date();
    return "2026-12-18 10:" + String(20 + (DB.audit.length % 30)).padStart(2, "0");
  }
  function nextId(prefix, arr) {
    var max = 0;
    arr.forEach(function (x) {
      if (x.id && x.id.indexOf(prefix) === 0) {
        var k = parseInt(x.id.slice(prefix.length), 10);
        if (!isNaN(k) && k > max) max = k;
      }
    });
    return prefix + String(max + 1).padStart(3, "0");
  }
  function nextBatchId() {
    var used = {};
    DB.batches.forEach(function (b) { used[b.id] = 1; });
    DB.inbound.forEach(function (d) { used[d.batch] = 1; });
    var i = 1;
    while (used["B-20261218-" + String(i).padStart(3, "0")]) i++;
    return "B-20261218-" + String(i).padStart(3, "0");
  }
  function audit(doc, action, field, before, after, reason) {
    DB.audit.unshift({ id: "A-" + String(Date.now()).slice(-6), time: now(), doc: doc, action: action, operator: "李静", field: field, before: before, after: after, reason: reason || "" });
  }
  function addFlow(doc, type, material, batch, direction, qty, warehouse, balance) {
    DB.flows.unshift({
      id: nextId("F-20261218-", DB.flows), date: "2026-12-18", time: "10:" + String(20 + (DB.flows.length % 30)).padStart(2, "0"),
      doc: doc, type: type, material: material, batch: batch, direction: direction, qty: qty, balance: balance,
      warehouse: warehouse, operator: "李静", approver: "李静", reversed: false
    });
  }
  function closeAnd(route) {
    App.closeModal();
    if (route) {
      if (App.currentKey() === route) App.rerender();
      else App.navigate(route);
    } else {
      App.rerender();
    }
  }

  M.recalcInbound = function () {
    var gross = parseFloat((document.getElementById("inbound-gross") || {}).value) || 0;
    var tare = parseFloat((document.getElementById("inbound-tare") || {}).value) || 0;
    var mtA = parseFloat((document.getElementById("inbound-mt-actual") || {}).value) || 0;
    var mtB = parseFloat((document.getElementById("inbound-mt-base") || {}).value) || 0;
    var net = Math.max(0, gross - tare);
    var settled = mtA > mtB ? net * (1 - mtA / 100) / (1 - mtB / 100) : net;
    var box = document.getElementById("inbound-calc");
    if (box) {
      box.innerHTML = "净重 <strong>" + App.fmt(net, 2) + " t</strong> · 实际 Mt " + mtA + "% · 合同基准 " + mtB + "% · 结算重量预览 <strong>" + App.fmt(settled, 2) + " t</strong>" +
        App.dep("C02") + "<br><span class='muted'>库存仍按净重 " + App.fmt(net, 2) + " t 记账；水分只影响结算金额。" + App.dep("C11") + "</span>";
    }
  };

  M.updateOutboundAvailable = function () {
    var sel = document.getElementById("outbound-batch");
    var avail = sel && sel.options[sel.selectedIndex] ? parseFloat(sel.options[sel.selectedIndex].dataset.available || 0) : 0;
    var el = document.getElementById("outbound-available");
    if (el) el.value = App.fmt(avail);
    var box = document.getElementById("outbound-calc");
    if (box) box.innerHTML = "当前批次可用 <strong>" + App.fmt(avail) + " t</strong>；审核时再次校验，禁止负库存。" + App.dep("C19");
  };

  M.saveMaster = function (tab) {
    var data = fd("master-form");
    if (!data) return;
    var code = v(data, "code");
    var name = v(data, "name");
    if (!code || !name) { App.toast("编码与名称不能为空", "danger"); return; }
    if (tab === "materials") {
      DB.materials.push({ code: code, name: name, type: v(data, "type"), spec: v(data, "spec") || "待补充", unit: "吨", warehouse: v(data, "warehouse"), status: "启用", stock: 0, available: 0 });
    } else if (tab === "suppliers") {
      DB.suppliers.push({ code: code, name: name, type: v(data, "type"), contact: v(data, "contact"), phone: v(data, "phone"), status: "启用", materials: v(data, "materials") || "待补充" });
    } else if (tab === "customers") {
      DB.customers.push({ code: code, name: name, type: v(data, "type"), contact: v(data, "contact"), phone: v(data, "phone"), status: "启用" });
    } else if (tab === "warehouses") {
      DB.warehouses.push({ code: code, name: name, location: v(data, "location"), capacity: n(data, "capacity") || 5000, stock: 0, manager: v(data, "manager") || "待定", status: "启用" });
    } else if (tab === "contracts") {
      DB.contracts.push({ code: code, supplier: v(data, "supplier"), material: v(data, "material"), price: n(data, "price"), tax: n(data, "tax") || 13, start: v(data, "start"), end: v(data, "end"), status: "有效" });
    }
    audit(code, "新增主数据", "status", "—", "启用", tab);
    App.closeModal();
    App.rerender();
    App.toast("主数据已新增：" + code);
  };

  M.savePo = function () {
    var data = fd("po-form");
    if (!data) return;
    var qty = n(data, "qty"), price = n(data, "price");
    if (!qty || !price) { App.toast("订单量与单价必须大于 0", "danger"); return; }
    var id = nextId("PO-20261218-", DB.purchaseOrders);
    DB.purchaseOrders.unshift({ id: id, supplier: v(data, "supplier"), material: v(data, "material"), qty: qty, received: 0, price: price, tax: n(data, "tax") || 13, date: "2026-12-18", delivery: v(data, "delivery"), warehouse: v(data, "warehouse"), status: "执行中" });
    audit(id, "创建采购订单", "status", "—", "执行中", v(data, "note"));
    closeAnd("purchase-orders");
    App.toast("采购订单已创建：" + id);
  };

  M.saveSo = function () {
    var data = fd("so-form");
    if (!data) return;
    var qty = n(data, "qty"), price = n(data, "price");
    if (!qty || !price) { App.toast("订单量与单价必须大于 0", "danger"); return; }
    var id = nextId("SO-20261218-", DB.salesOrders);
    DB.salesOrders.unshift({ id: id, customer: v(data, "customer"), material: v(data, "material"), qty: qty, shipped: 0, price: price, tax: n(data, "tax") || 13, date: "2026-12-18", delivery: v(data, "delivery"), warehouse: v(data, "warehouse"), status: "待审核" });
    audit(id, "创建销售订单", "status", "—", "待审核", "");
    closeAnd("sales-orders");
    App.toast("销售订单已创建：" + id);
  };

  M.saveInbound = function () {
    var data = fd("inbound-form");
    if (!data) return;
    var gross = n(data, "gross"), tare = n(data, "tare");
    if (gross <= tare || gross <= 0) { App.toast("毛重必须大于皮重", "danger"); return; }
    var po = DB.purchaseOrders.find(function (p) { return p.id === v(data, "po"); });
    if (!po) { App.toast("采购订单不存在", "danger"); return; }
    var net = gross - tare;
    if (po.received + net > po.qty * 1.03) { App.toast("超出订单容差 3%：订单 " + App.fmt(po.qty) + " t，已入库 " + App.fmt(po.received) + " t", "danger"); return; }
    var id = nextId("IN-20261218-", DB.inbound);
    var batch = nextBatchId();
    DB.inbound.unshift({ id: id, po: po.id, supplier: po.supplier, material: po.material, batch: batch, warehouse: po.warehouse, date: "2026-12-18", gross: gross, tare: tare, net: net, quality: v(data, "quality"), lab: v(data, "lab") || "—", settlement: "暂估", status: "待审核" });
    audit(id, "创建入库单", "status", "—", "待审核", "批次 " + batch + " · 净重 " + App.fmt(net) + " t");
    closeAnd("purchase-inbound");
    App.toast("入库单已创建并提交：" + id + " · 批次 " + batch);
  };

  M.saveOutbound = function () {
    var data = fd("outbound-form");
    if (!data) return;
    var so = DB.salesOrders.find(function (s) { return s.id === v(data, "so"); });
    var batch = DB.batches.find(function (b) { return b.id === v(data, "batch"); });
    var qty = n(data, "qty");
    if (!so || !batch) { App.toast("订单或批次不存在", "danger"); return; }
    if (so.status === "待审核") { App.toast("销售订单尚未审核，不能出库", "danger"); return; }
    if (batch.quality !== "合格") { App.toast("批次质量状态为“" + batch.quality + "”，不可出库", "danger"); return; }
    if (qty <= 0) { App.toast("出库数量必须大于 0", "danger"); return; }
    if (qty > batch.available) { App.toast("可用量不足：当前可用 " + App.fmt(batch.available) + " t", "danger"); return; }
    if (qty > so.qty - so.shipped) { App.toast("超出订单剩余量 " + App.fmt(so.qty - so.shipped) + " t", "danger"); return; }
    var id = nextId("OUT-20261218-", DB.outbound);
    batch.out += qty;
    batch.available -= qty;
    so.shipped += qty;
    so.status = so.shipped >= so.qty ? "已完成" : "部分出库";
    DB.outbound.unshift({ id: id, so: so.id, customer: so.customer, material: so.material, batch: batch.id, warehouse: so.warehouse, date: "2026-12-18", qty: qty, price: so.price, type: "销售出库", status: "已完成" });
    addFlow(id, "销售出库", so.material, batch.id, "出", qty, so.warehouse, batch.available);
    DB.inventorySummary.outbound += qty;
    DB.inventorySummary.closing -= qty;
    DB.inventorySummary.available -= qty;
    audit(id, "审核出库", "status", "待审核", "已完成", so.material + " " + App.fmt(qty) + " t · 批次 " + batch.id);
    closeAnd("sales-outbound");
    App.toast("出库已审核：" + id + " · 扣减批次 " + batch.id);
  };

  M.saveAdjust = function () {
    var data = fd("adjust-form");
    if (!data) return;
    var qty = Math.abs(n(data, "qty"));
    if (!qty) { App.toast("调整数量必须大于 0", "danger"); return; }
    var type = v(data, "type");
    var signed = type === "盘亏" ? -qty : qty;
    var id = nextId("ADJ-20261218-", DB.adjustments);
    DB.adjustments.unshift({ id: id, type: type, source: "手工创建", warehouse: v(data, "warehouse"), material: v(data, "material"), batch: v(data, "batch"), qty: signed, reason: v(data, "reason"), date: "2026-12-18", status: "待审核", owner: "李静" });
    audit(id, "创建调整单", "qty", "—", (signed > 0 ? "+" : "") + App.fmt(signed) + " t", v(data, "reason"));
    closeAnd("inventory-adjustments");
    App.toast("调整单已创建，等待审批：" + id);
  };

  M.saveTransfer = function () {
    var data = fd("transfer-form");
    if (!data) return;
    if (v(data, "from") === v(data, "to")) { App.toast("调出与调入仓库不能相同", "danger"); return; }
    var batch = DB.batches.find(function (b) { return b.id === v(data, "batch"); });
    var qty = n(data, "qty");
    if (!batch || qty <= 0) { App.toast("请选择批次并填写数量", "danger"); return; }
    if (qty > batch.available) { App.toast("批次可用量不足：当前可用 " + App.fmt(batch.available) + " t", "danger"); return; }
    var id = nextId("TR-20261218-", DB.transfers);
    DB.transfers.unshift({ id: id, from: v(data, "from"), to: v(data, "to"), material: batch.material, batch: batch.id, qty: qty, date: "2026-12-18", status: "待审核", owner: "李静" });
    audit(id, "创建调拨单", "status", "—", "待审核", v(data, "from") + " → " + v(data, "to") + " · " + App.fmt(qty) + " t");
    closeAnd("inventory-adjustments");
    App.toast("调拨单已创建，等待审批：" + id);
  };

  M.saveCount = function () {
    var data = fd("count-form");
    if (!data) return;
    var c = DB.counts[0];
    c.lines.forEach(function (l) {
      var actual = parseFloat(data.get("actual_" + l.batch));
      if (!isNaN(actual)) l.actual = actual;
      var reason = data.get("reason_" + l.batch);
      if (reason != null) l.reason = String(reason).trim();
    });
    audit(c.id, "保存实盘数据", "actual", "—", "已更新", "差异合计 " + App.fmt(c.lines.reduce(function (s, l) { return s + (l.actual - l.book); }, 0)) + " t");
    App.closeModal();
    App.rerender();
    App.toast("实盘数据已保存，请提交审批");
  };

  M.saveCountLine = function (batch) {
    var data = fd("count-line-form");
    if (!data) return;
    var c = DB.counts[0];
    var l = c.lines.find(function (x) { return x.batch === batch; });
    if (!l) return;
    l.actual = n(data, "actual");
    l.reason = v(data, "reason");
    l.note = v(data, "note");
    audit(c.id, "录入实盘", "actual", String(l.book), String(l.actual), l.reason);
    App.closeModal();
    App.rerender();
    App.toast("实盘已更新：" + batch);
  };

  M.submitCount = function () {
    var c = DB.counts[0];
    if (c.status === "待审核") { App.toast("盘点单已提交，等待审批", "warning"); return; }
    c.status = "待审核";
    audit(c.id, "提交盘点审批", "status", "盘点中", "待审核", "差异合计 " + App.fmt(c.lines.reduce(function (s, l) { return s + (l.actual - l.book); }, 0)) + " t");
    App.rerender();
    App.toast("盘点单已提交审批");
  };

  M.confirmApprove = function (type, id) {
    App.closeModal();
    if (type === "inbound") M.approveInbound(id);
    else if (type === "adjust") M.approveAdjust(id);
    else if (type === "po") {
      var po = DB.purchaseOrders.find(function (x) { return x.id === id; });
      if (po) { po.status = "执行中"; audit(id, "审核采购订单", "status", "待审核", "执行中", ""); }
      App.rerender(); App.toast("采购订单已审核：" + id);
    } else if (type === "so") {
      var so = DB.salesOrders.find(function (x) { return x.id === id; });
      if (so) { so.status = "已审核"; audit(id, "审核销售订单", "status", "待审核", "已审核", ""); }
      App.rerender(); App.toast("销售订单已审核：" + id);
    } else if (type === "transfer") {
      var tr = DB.transfers.find(function (x) { return x.id === id; });
      if (tr) {
        tr.status = "已审核";
        var b = DB.batches.find(function (x) { return x.id === tr.batch; });
        if (b) {
          b.out += tr.qty;
          b.available -= tr.qty;
          addFlow(id, "调拨出库", b.material, b.id, "出", tr.qty, tr.from, b.available);
          var dest = {
            id: nextBatchId(), material: b.material, supplier: b.supplier, warehouse: tr.to, location: "待分配",
            arrival: "2026-12-18", vehicle: "厂内调拨", inbound: tr.id, lab: b.lab, quality: b.quality,
            qty: tr.qty, out: 0, frozen: 0, available: tr.qty, age: 0, status: "正常"
          };
          DB.batches.unshift(dest);
          addFlow(id, "内部调拨", b.material, dest.id, "入", tr.qty, tr.to, tr.qty);
        }
        audit(id, "审核调拨", "status", "待审核", "已审核", tr.from + " → " + tr.to);
      }
      App.rerender(); App.toast("调拨单已审核：" + id);
    }
  };

  M.approveInbound = function (id) {
    var d = DB.inbound.find(function (x) { return x.id === id; });
    if (!d || d.status !== "待审核") { App.toast("该入库单当前不可审核", "warning"); return; }
    d.status = "已审核";
    var po = DB.purchaseOrders.find(function (p) { return p.id === d.po; });
    if (po) {
      po.received += d.net;
      if (po.received >= po.qty) po.status = "已完成";
    }
    var b = DB.batches.find(function (x) { return x.id === d.batch; });
    if (!b) {
      b = { id: d.batch, material: d.material, supplier: d.supplier, warehouse: d.warehouse, location: "待分配", arrival: d.date, vehicle: "待补", inbound: d.id, lab: d.lab, quality: d.quality, qty: d.net, out: 0, frozen: 0, available: 0, age: 0, status: "正常" };
      DB.batches.unshift(b);
    }
    var isGood = d.quality === "合格";
    b.frozen = isGood ? 0 : d.net;
    b.available = isGood ? d.net : 0;
    b.status = isGood ? "正常" : "冻结";
    addFlow(d.id, "采购入库", d.material, d.batch, "入", d.net, d.warehouse, d.net);
    DB.inventorySummary.inbound += d.net;
    DB.inventorySummary.closing += d.net;
    if (isGood) DB.inventorySummary.available += d.net; else DB.inventorySummary.frozen += d.net;
    audit(d.id, "审核入库", "status", "待审核", "已审核", "入库 " + App.fmt(d.net) + " t · 质量 " + d.quality);
    App.rerender();
    App.toast("入库已审核：" + id + " · 库存流水 +" + App.fmt(d.net) + " t");
  };

  M.approveAdjust = function (id) {
    var a = DB.adjustments.find(function (x) { return x.id === id; });
    if (!a || a.status !== "待审核") { App.toast("该调整单当前不可审核", "warning"); return; }
    a.status = "已审核";
    var b = DB.batches.find(function (x) { return x.id === a.batch; });
    if (b) {
      b.qty += a.qty;
      b.available += a.qty;
      addFlow(a.id, "库存调整", b.material, b.id, a.qty >= 0 ? "入" : "出", Math.abs(a.qty), b.warehouse, b.available);
      DB.inventorySummary.adjust += a.qty;
      DB.inventorySummary.closing += a.qty;
      DB.inventorySummary.available += a.qty;
      if (b.available < 0) { b.available = 0; App.toast("调整后可用量为负，已阻断为 0", "danger"); }
    }
    audit(a.id, "审核调整", "status", "待审核", "已审核", a.reason + " · " + App.fmt(a.qty) + " t");
    App.rerender();
    App.toast("调整单已审核：" + id);
  };

  M.runCheck = function () {
    DB.monthClose.lastCheck = "2026-12-18 10:24";
    audit("MONTH-2026-12", "执行月结检查", "lastCheck", "—", DB.monthClose.lastCheck, "6 项检查");
    App.rerender();
    App.toast("月结检查完成：3 项异常待处理", "warning");
  };

  M.resolveChecks = function () {
    DB.monthClose.checks.forEach(function (c) { c.status = "pass"; c.count = 0; c.detail = "已处理"; });
    App.state.monthResolved = true;
    DB.monthClose.lastCheck = "2026-12-18 10:28";
    audit("MONTH-2026-12", "异常清零（演示）", "checks", "3 项异常", "全部通过", "演示操作");
    App.rerender();
    App.toast("演示：异常已清零，可以锁账");
  };

  M.lockClose = function () {
    var allPass = DB.monthClose.checks.every(function (c) { return c.status === "pass"; });
    if (!allPass) { App.toast("存在未通过检查，不能锁账", "danger"); return; }
    DB.monthClose.status = "已锁账";
    DB.monthClose.lockedAt = "2026-12-18 10:30";
    audit("MONTH-2026-12", "锁账", "status", "开放", "已锁账", "2026-12 会计期间");
    App.rerender();
    App.toast("2026-12 已锁账，历史数据不可修改");
  };

  M.unlockClose = function () {
    App.openModal({
      title: "确认反结账", sub: "反结账将重新开放 2026-12 期间",
      body: '<div class="confirm-box"><div class="confirm-icon danger"><svg class="icon"><use href="#i-alert"></use></svg></div><h4>反结账需双人审批</h4><p>反结账后历史单据可被修改，必须重新执行检查并留痕。</p><div class="summary">当前锁账时间：' + DB.monthClose.lockedAt + " · 操作人：李静</div></div>",
      foot: '<span class="spacer"></span><button class="btn secondary" data-action="close-modal">取消</button><button class="btn danger" data-action="confirm-unlock">确认反结账</button>'
    });
  };

  M.confirmUnlock = function () {
    DB.monthClose.status = "开放";
    DB.monthClose.lockedAt = "—";
    audit("MONTH-2026-12", "反结账", "status", "已锁账", "开放", "双人审批演示");
    App.closeModal();
    App.rerender();
    App.toast("已反结账，2026-12 重新开放", "warning");
  };

  M.toggleFreeze = function (id) {
    var b = DB.batches.find(function (x) { return x.id === id; });
    if (!b) return;
    if (b.frozen > 0) {
      if (b.quality !== "合格") { App.toast("质量状态为“" + b.quality + "”的批次不可解冻", "danger"); return; }
      b.available += b.frozen;
      b.frozen = 0;
      b.status = "正常";
      audit(b.id, "解冻批次", "frozen", String(b.frozen), "0", "人工解冻");
      App.toast("批次已解冻：" + id);
    } else {
      var amount = b.available;
      b.frozen = amount;
      b.available = 0;
      b.status = "冻结";
      audit(b.id, "冻结批次", "frozen", "0", String(amount), "人工冻结");
      App.toast("批次已冻结：" + id + " · " + App.fmt(amount) + " t");
    }
    App.closeDrawer();
    App.rerender();
  };
})();
