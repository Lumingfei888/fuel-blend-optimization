/* ============================================================
   actions.js — UI actions, modal forms, filters
   ============================================================ */
(function () {
  const App = window.App;
  const DB = window.DB;
  const A = App.actions = App.actions || {};
  App.mutations = App.mutations || {};

  function options(items, valueKey, labelKey, selected) {
    return items.map(function (it) {
      const v = valueKey ? it[valueKey] : it;
      const l = labelKey ? it[labelKey] : it;
      return '<option value="' + App.esc(v) + '" ' + (String(v) === String(selected) ? "selected" : "") + ">" + App.esc(l) + "</option>";
    }).join("");
  }

  function field(label, name, value, opts) {
    opts = opts || {};
    return '<div class="form-field ' + (opts.full ? "full" : "") + '"><label>' + label + (opts.req ? ' <span class="req">*</span>' : "") + "</label>" +
      '<input class="input" name="' + name + '" id="' + (opts.id || name) + '" value="' + App.esc(value == null ? "" : value) + '" placeholder="' + (opts.placeholder || "") + '" ' + (opts.readonly ? "readonly" : "") + ">" +
      (opts.hint ? '<div class="form-hint">' + opts.hint + "</div>" : "") + "</div>";
  }

  function selectField(label, name, html, opts) {
    opts = opts || {};
    return '<div class="form-field ' + (opts.full ? "full" : "") + '"><label>' + label + (opts.req ? ' <span class="req">*</span>' : "") + "</label>" +
      '<select class="select" name="' + name + '" id="' + (opts.id || name) + '">' + html + "</select>" +
      (opts.hint ? '<div class="form-hint">' + opts.hint + "</div>" : "") + "</div>";
  }

  A["toggle-deps"] = function () {
    App.state.deps = !App.state.deps;
    try { localStorage.setItem("s1-deps", App.state.deps ? "on" : "off"); } catch (e) { /* file:// 或隐私模式下不持久化 */ }
    document.body.classList.toggle("deps-off", !App.state.deps);
    const t = document.getElementById("dep-toggle");
    if (t) t.setAttribute("aria-pressed", String(App.state.deps));
    App.toast(App.state.deps ? "已显示口径标注" : "已隐藏口径标注", "warning");
  };

  A["toggle-nav"] = function () { document.body.classList.toggle("nav-open"); };
  A["close-nav"] = function () { document.body.classList.remove("nav-open"); };
  A["close-drawer"] = function (el) {
    if (el.classList.contains("drawer-backdrop") && el !== document.querySelector(".drawer-backdrop")) return;
    App.closeDrawer();
  };
  A["close-modal"] = function (el) {
    if (el.classList.contains("modal-backdrop") && el !== document.querySelector(".modal-backdrop")) return;
    App.closeModal();
  };
  A.about = App.openAbout;
  A.notifications = function () {
    App.openModal({
      title: "待办提醒",
      sub: "3 条与 S1 账实一致相关",
      body: '<div class="issue-list">' +
        '<div class="issue"><svg class="icon"><use href="#i-alert"></use></svg><span><strong>待检超期</strong> · B-20261203-002 肥煤已待检 15 天</span><button class="doc-link" data-action="navigate" data-route="inventory-batches">查看批次</button></div>' +
        '<div class="issue"><svg class="icon"><use href="#i-alert"></use></svg><span><strong>盘点差异待审批</strong> · 主焦煤 -2t、瘦煤 +1t</span><button class="doc-link" data-action="navigate" data-route="inventory-counts">查看盘点</button></div>' +
        '<div class="issue"><svg class="icon"><use href="#i-alert"></use></svg><span><strong>月结检查异常</strong> · 4 张未审核单据、1 个盘点未闭环</span><button class="doc-link" data-action="navigate" data-route="inventory-close">查看月结</button></div>' +
        "</div>",
      foot: '<span class="spacer"></span><button class="btn primary" data-action="close-modal">知道了</button>'
    });
  };
  A["user-menu"] = function () {
    App.openModal({
      title: "当前用户",
      sub: "原型演示固定角色",
      body: '<div class="detail-grid"><div class="item"><label>姓名</label><strong>李静</strong></div><div class="item"><label>角色</label><strong>库管员</strong></div><div class="item"><label>数据范围</label><strong>燃料一库</strong></div><div class="item"><label>价格权限</label><strong>不可见</strong></div></div>' +
        '<div class="calc-box" style="margin-top:12px">S1 最小权限：角色 + 仓库范围 + 价格字段权限；完整 RBAC 与审批流配置在 S4。' + App.dep("C35") + "</div>",
      foot: '<span class="spacer"></span><button class="btn secondary" data-action="close-modal">关闭</button>'
    });
  };

  A["export-soon"] = function () { App.toast("批量导出在 S3 报表与 Excel 范围，本原型暂不导出文件", "warning"); };
  A["print-soon"] = function () { App.toast("已模拟打印预览；正式打印在 S1 P1 范围", "warning"); };
  A["recalc-ledger"] = function () { App.toast("恒等式重算通过：期初 + 入库 - 出库 + 调整 = 期末，差异 0"); };
  A.navigate = function (el) { App.navigate(el.dataset.route); };

  A.tab = function (el) {
    App.state.tab[el.dataset.tabGroup] = el.dataset.tab;
    App.rerender();
  };

  A.page = function (el) {
    App.state.page[el.dataset.pageKey] = Number(el.dataset.page);
    App.rerender();
  };

  A["apply-filter"] = function (el) {
    const key = el.dataset.key;
    const form = document.querySelector('[data-filter-form="' + key + '"]');
    const data = {};
    form.querySelectorAll("[data-filter]").forEach(function (i) { data[i.dataset.filter] = i.value; });
    App.state.filters[key] = data;
    App.state.page[key] = 1;
    App.rerender();
    App.toast("筛选已应用");
  };

  A["reset-filter"] = function (el) {
    delete App.state.filters[el.dataset.key];
    App.state.page[el.dataset.key] = 1;
    App.rerender();
    App.toast("筛选已重置");
  };

  A["search-hit"] = function (el) {
    const route = el.dataset.route;
    const type = el.dataset.type;
    const id = el.dataset.id;
    App.navigate(route);
    App.closeSearch();
    setTimeout(function () {
      if (type === "batch") App.openDrawer("batch", id);
      else if (type === "inbound") App.openDrawer("inbound", id);
      else if (type === "outbound") App.openDrawer("outbound", id);
      else if (type === "po") App.openDrawer("po", id);
    }, 80);
  };

  A["open-doc"] = function (el) {
    const type = el.dataset.type;
    const id = el.dataset.id;
    if (type === "po") App.openDrawer("po", id);
    else if (type === "inbound") App.openDrawer("inbound", id);
    else if (type === "so") App.openDrawer("so", id);
    else if (type === "outbound") App.openDrawer("outbound", id);
    else if (type === "adjust") App.openDrawer("adjust", id);
    else if (type === "transfer") App.openDrawer("transfer", id);
  };
  A["open-batch"] = function (el) { App.openDrawer("batch", el.dataset.id); };
  A["open-flow"] = function (el) { App.openDrawer("flow", el.dataset.id); };

  A["open-master"] = function (el) {
    const tab = el.dataset.tab || App.state.tab.master;
    if (tab === "units") {
      App.openModal({
        title: "计量单位与精度", sub: "所有库存统一以吨为基准单位",
        body: '<div class="detail-grid"><div class="item"><label>库存基准</label><strong>吨（t）· 3 位小数</strong></div><div class="item"><label>价格</label><strong>元 · 2 位小数</strong></div><div class="item"><label>金额</label><strong>元 · 2 位小数</strong></div><div class="item"><label>百分比</label><strong>% · 2 位小数</strong></div></div><div class="calc-box" style="margin-top:10px">中间换算保留 6 位，禁止单位混用。' + App.dep("C04") + "</div>",
        foot: '<span class="spacer"></span><button class="btn primary" data-action="close-modal">关闭</button>'
      });
      return;
    }
    let body = "";
    if (tab === "materials") {
      body = '<div class="form-grid">' + field("物料编码", "code", "", { req: true, placeholder: "如 M-008" }) + field("物料名称", "name", "", { req: true, placeholder: "如 1/3 焦煤" }) +
        selectField("类型", "type", options(["炼焦煤", "喷吹煤", "焦炭"], null, null, "炼焦煤")) + field("质量规格", "spec", "", { placeholder: "如 Ad ≤ 10.5% · St,d ≤ 0.8%" }) +
        selectField("默认仓库", "warehouse", options(DB.warehouses, "name", "name", "燃料一库")) + field("计量单位", "unit", "吨", { readonly: true }) + "</div>";
    } else if (tab === "suppliers") {
      body = '<div class="form-grid">' + field("供应商编码", "code", "", { req: true, placeholder: "如 S-008" }) + field("供应商名称", "name", "", { req: true }) +
        selectField("类型", "type", options(["国有大型", "民营", "进口", "内部单位"], null, null, "民营")) + field("联系人", "contact", "") +
        field("联系电话", "phone", "") + field("供货范围", "materials", "", { placeholder: "如 主焦煤 / 肥煤" }) + "</div>";
    } else if (tab === "customers") {
      body = '<div class="form-grid">' + field("客户编码", "code", "", { req: true, placeholder: "如 C-005" }) + field("客户名称", "name", "", { req: true }) +
        selectField("类型", "type", options(["贸易商", "内部单位", "焦化厂", "建材"], null, null, "贸易商")) + field("联系人", "contact", "") +
        field("联系电话", "phone", "") + "</div>";
    } else if (tab === "warehouses") {
      body = '<div class="form-grid">' + field("仓库编码", "code", "", { req: true, placeholder: "如 WH-D" }) + field("仓库名称", "name", "", { req: true }) +
        field("位置", "location", "") + field("容量(t)", "capacity", "5000", { placeholder: "5000" }) +
        field("负责人", "manager", "") + "</div>";
    } else if (tab === "contracts") {
      body = '<div class="form-grid">' + field("合同号", "code", "", { req: true, placeholder: "如 HT-2026-005" }) +
        selectField("供应商", "supplier", options(DB.suppliers, "name", "name", "冀中能源峰峰")) +
        selectField("物料", "material", options(DB.materials, "name", "name", "主焦煤")) +
        field("含税价", "price", "1580", { placeholder: "1580" }) + field("税率(%)", "tax", "13") +
        field("开始日期", "start", "2027-01-01") + field("结束日期", "end", "2027-12-31") + "</div>";
    }
    App.openModal({
      title: "新增" + ({ materials: "物料", suppliers: "供应商", customers: "客户", warehouses: "仓库", contracts: "合同" }[tab] || "主数据"),
      sub: "编码唯一、停用不删除；保存后记入审计日志",
      body: '<form id="master-form" class="form-grid">' + body + "</form>",
      foot: '<span class="spacer"></span><button class="btn secondary" data-action="close-modal">取消</button><button class="btn primary" data-action="save-master" data-tab="' + tab + '">保存</button>'
    });
  };

  A["open-po"] = function () {
    App.openModal({
      title: "新建采购订单", sub: "订单不产生库存；审核后可执行入库",
      wide: true,
      body: '<form id="po-form" class="form-grid">' +
        selectField("供应商", "supplier", options(DB.suppliers, "name", "name", "冀中能源峰峰"), { req: true }) +
        selectField("物料", "material", options(DB.materials, "name", "name", "主焦煤"), { req: true }) +
        field("订单量(t)", "qty", "500", { req: true, placeholder: "500" }) + field("含税单价", "price", "1580", { req: true }) +
        field("税率(%)", "tax", "13") + selectField("仓库", "warehouse", options(DB.warehouses, "name", "name", "燃料一库")) +
        field("交货日期", "delivery", "2026-12-25") + field("备注", "note", "", { full: true, placeholder: "合同号、运输方式等" }) +
        "</form>",
      foot: '<span class="spacer"></span><button class="btn secondary" data-action="close-modal">取消</button><button class="btn primary" data-action="save-po">保存订单</button>'
    });
  };

  A["open-so"] = function () {
    App.openModal({
      title: "新建销售订单", sub: "订单阶段只提示可用量，不占用库存",
      wide: true,
      body: '<form id="so-form" class="form-grid">' +
        selectField("客户", "customer", options(DB.customers, "name", "name", "华东钢贸有限公司"), { req: true }) +
        selectField("物料", "material", options(DB.materials, "name", "name", "主焦煤"), { req: true }) +
        field("订单量(t)", "qty", "200", { req: true }) + field("含税单价", "price", "1750", { req: true }) +
        field("税率(%)", "tax", "13") + selectField("仓库", "warehouse", options(DB.warehouses, "name", "name", "燃料一库")) +
        field("交货日期", "delivery", "2026-12-28") + "</form>",
      foot: '<span class="spacer"></span><button class="btn secondary" data-action="close-modal">取消</button><button class="btn primary" data-action="save-so">保存订单</button>'
    });
  };

  A["open-inbound"] = function () {
    const po = DB.purchaseOrders.find(function (p) { return p.status === "执行中"; }) || DB.purchaseOrders[0];
    App.openModal({
      title: "新建采购入库", sub: "计量、批次、质量状态与暂估结算",
      wide: true,
      body: '<form id="inbound-form" class="form-grid">' +
        selectField("采购订单", "po", options(DB.purchaseOrders, "id", "id", po.id), { full: true, req: true, id: "inbound-po" }) +
        field("供应商", "supplier", po.supplier, { readonly: true, id: "inbound-supplier" }) +
        field("物料", "material", po.material, { readonly: true, id: "inbound-material" }) +
        field("仓库", "warehouse", po.warehouse, { readonly: true, id: "inbound-warehouse" }) +
        field("批次预览", "batchPreview", "自动生成", { readonly: true }) +
        field("毛重(t)", "gross", "520", { req: true, id: "inbound-gross" }) + field("皮重(t)", "tare", "20", { req: true, id: "inbound-tare" }) +
        field("实际全水 Mt(%)", "mtActual", "8.5", { id: "inbound-mt-actual" }) + field("合同基准 Mt(%)", "mtBase", "8.0", { id: "inbound-mt-base" }) +
        selectField("质量状态", "quality", options(["待检", "合格", "不合格"], null, null, "待检")) +
        field("化验单号", "lab", "", { placeholder: "可选，S2 关联" }) +
        '<div class="form-section full"><span class="line"></span>计算预览<span class="line"></span></div>' +
        '<div class="calc-box full" id="inbound-calc"></div>' +
        "</form>",
      foot: '<span class="spacer"></span><button class="btn secondary" data-action="close-modal">取消</button><button class="btn primary" data-action="save-inbound">保存并提交</button>'
    });
    setTimeout(function () {
      if (App.mutations.recalcInbound) App.mutations.recalcInbound();
    }, 0);
  };

  A["open-outbound"] = function () {
    const so = DB.salesOrders.find(function (s) { return s.status === "部分出库"; }) || DB.salesOrders.find(function (s) { return s.status === "待审核"; }) || DB.salesOrders[0];
    const batches = DB.batches.filter(function (b) { return b.material === so.material && b.available > 0; });
    App.openModal({
      title: "新建销售出库", sub: "FIFO 推荐批次；可用量不足会阻断",
      wide: true,
      body: '<form id="outbound-form" class="form-grid">' +
        selectField("销售订单", "so", options(DB.salesOrders.filter(function (s) { return s.status !== "已完成"; }), "id", "id", so.id), { full: true, req: true, id: "outbound-so" }) +
        field("客户", "customer", so.customer, { readonly: true, id: "outbound-customer" }) +
        field("物料", "material", so.material, { readonly: true, id: "outbound-material" }) +
        selectField("批次", "batch", batches.map(function (b) {
          return '<option value="' + b.id + '" data-available="' + b.available + '">' + b.id + " · 可用 " + App.fmt(b.available) + " t · " + b.quality + "</option>";
        }).join(""), { req: true, id: "outbound-batch" }) +
        field("出库数量(t)", "qty", "100", { req: true, id: "outbound-qty" }) +
        field("可用量(t)", "available", batches.length ? App.fmt(batches[0].available) : "0", { readonly: true, id: "outbound-available" }) +
        '<div class="calc-box full" id="outbound-calc">选择批次后显示可用量；审核时再次校验，禁止负库存。' + App.dep("C19") + "</div>" +
        "</form>",
      foot: '<span class="spacer"></span><button class="btn secondary" data-action="close-modal">取消</button><button class="btn primary" data-action="save-outbound">保存并审核</button>'
    });
  };

  A["open-adjust"] = function () {
    App.openModal({
      title: "新建库存调整", sub: "盘盈/盘亏或其他调整；必须填写原因",
      wide: true,
      body: '<form id="adjust-form" class="form-grid">' +
        selectField("调整类型", "type", options(["盘亏", "盘盈", "其他调整"], null, null, "盘亏"), { req: true }) +
        selectField("仓库", "warehouse", options(DB.warehouses, "name", "name", "燃料一库")) +
        selectField("物料", "material", options(DB.materials, "name", "name", "主焦煤"), { req: true }) +
        selectField("批次", "batch", options(DB.batches, "id", "id", "B-20261201-001"), { req: true }) +
        field("数量(t)", "qty", "2", { req: true, hint: "填写正数；盘亏系统按负数记账" }) +
        field("原因", "reason", "计量误差", { req: true, full: true }) +
        "</form>",
      foot: '<span class="spacer"></span><button class="btn secondary" data-action="close-modal">取消</button><button class="btn primary" data-action="save-adjust">保存调整单</button>'
    });
  };

  A["open-transfer"] = function () {
    App.openModal({
      title: "新建仓间调拨", sub: "一步式调拨：源仓出、目标仓入同时生效",
      wide: true,
      body: '<form id="transfer-form" class="form-grid">' +
        selectField("调出仓库", "from", options(DB.warehouses, "name", "name", "燃料一库")) +
        selectField("调入仓库", "to", options(DB.warehouses, "name", "name", "燃料二库")) +
        selectField("物料", "material", options(DB.materials, "name", "name", "喷吹无烟煤")) +
        selectField("批次", "batch", options(DB.batches, "id", "id", "B-20261205-003")) +
        field("数量(t)", "qty", "50", { req: true }) +
        '<div class="calc-box full">调拨不改变总库存；源仓可用量不足时阻断。' + App.dep("C28") + "</div>" +
        "</form>",
      foot: '<span class="spacer"></span><button class="btn secondary" data-action="close-modal">取消</button><button class="btn primary" data-action="save-transfer">保存调拨单</button>'
    });
  };

  A["open-count"] = function () {
    const c = DB.counts[0];
    const lines = c.lines.map(function (l) {
      return '<div class="form-field full" style="display:grid;grid-template-columns:1fr 120px 120px 1fr;gap:8px;align-items:end">' +
        '<div><label>' + l.batch + " · " + l.material + '</label><div class="form-hint">账面 ' + App.fmt(l.book) + " t · " + l.location + '</div></div>' +
        '<div><label>实盘(t)</label><input class="input" name="actual_' + l.batch + '" value="' + l.actual + '"></div>' +
        '<div><label>差异(t)</label><input class="input" value="' + (l.actual - l.book > 0 ? "+" : "") + App.fmt(l.actual - l.book) + '" readonly></div>' +
        '<div><label>原因</label><input class="input" name="reason_' + l.batch + '" value="' + App.esc(l.reason || "") + '" placeholder="差异原因"></div></div>';
    }).join("");
    App.openModal({
      title: "盘点实盘录入", sub: "修改实盘数后差异自动计算；差异原因必选",
      wide: true,
      body: '<form id="count-form" class="form-grid"><div class="calc-box full">盘点单 COUNT-20261218-001 · 燃料一库 · 冻结中。' + App.dep("C14") + " " + App.dep("C15") + "</div>" + lines + "</form>",
      foot: '<span class="spacer"></span><button class="btn secondary" data-action="close-modal">取消</button><button class="btn primary" data-action="save-count">保存实盘</button>'
    });
  };

  A["open-count-line"] = function (el) {
    const id = el.dataset.id || (App.state.drawer && App.state.drawer.id);
    const c = DB.counts[0];
    const l = c.lines.find(function (x) { return x.batch === id; });
    if (!l) return;
    App.openModal({
      title: "录入实盘 · " + l.batch, sub: l.material + " · 账面 " + App.fmt(l.book) + " t",
      body: '<form id="count-line-form" class="form-grid">' +
        field("实盘数量(t)", "actual", l.actual, { req: true }) + field("差异原因", "reason", l.reason || "", { placeholder: "如：计量误差" }) +
        field("备注", "note", l.note || "", { full: true }) +
        '<div class="calc-box full">差异 = 实盘 - 账面；提交后进入盘点单，审批后生成调整单。' + App.dep("C16") + "</div></form>",
      foot: '<span class="spacer"></span><button class="btn secondary" data-action="close-modal">取消</button><button class="btn primary" data-action="save-count-line" data-id="' + l.batch + '">保存</button>'
    });
  };

  A["approve-doc"] = function (el) {
    const type = el.dataset.type;
    const id = el.dataset.id;
    const label = { inbound: "采购入库", adjust: "库存调整", so: "销售订单", po: "采购订单", transfer: "仓间调拨" }[type] || "单据";
    App.openModal({
      title: "确认审核" + label,
      sub: "审核后可能产生库存流水，反审核将受限",
      body: '<div class="confirm-box"><div class="confirm-icon"><svg class="icon"><use href="#i-check"></use></svg></div><h4>' + id + "</h4><p>请确认计量、批次、质量状态与数量无误。</p>" +
        '<div class="summary">审核动作将写入审计日志；若产生库存流水，后续只能冲销，不能直接删除。</div></div>',
      foot: '<span class="spacer"></span><button class="btn secondary" data-action="close-modal">取消</button><button class="btn primary" data-action="confirm-approve" data-type="' + type + '" data-id="' + id + '">确认审核</button>'
    });
  };

  A["run-check"] = function () { App.mutations.runCheck(); };
  A["resolve-checks"] = function () { App.mutations.resolveChecks(); };
  A["lock-close"] = function () { App.mutations.lockClose(); };
  A["unlock-close"] = function () { App.mutations.unlockClose(); };
  A["toggle-freeze"] = function (el) { App.mutations.toggleFreeze(el.dataset.id); };
  A["submit-count"] = function () { App.mutations.submitCount(); };

  A["save-master"] = function (el) { App.mutations.saveMaster(el.dataset.tab); };
  A["save-po"] = function () { App.mutations.savePo(); };
  A["save-so"] = function () { App.mutations.saveSo(); };
  A["save-inbound"] = function () { App.mutations.saveInbound(); };
  A["save-outbound"] = function () { App.mutations.saveOutbound(); };
  A["save-adjust"] = function () { App.mutations.saveAdjust(); };
  A["save-transfer"] = function () { App.mutations.saveTransfer(); };
  A["save-count"] = function () { App.mutations.saveCount(); };
  A["save-count-line"] = function (el) { App.mutations.saveCountLine(el.dataset.id); };
  A["confirm-approve"] = function (el) { App.mutations.confirmApprove(el.dataset.type, el.dataset.id); };
  A["confirm-unlock"] = function () { App.mutations.confirmUnlock(); };

  /* dynamic form behavior */
  document.addEventListener("change", function (e) {
    if (e.target.id === "inbound-po") {
      const po = DB.purchaseOrders.find(function (p) { return p.id === e.target.value; });
      if (!po) return;
      ["inbound-supplier", "inbound-material", "inbound-warehouse"].forEach(function (id, i) {
        const el = document.getElementById(id);
        if (el) el.value = [po.supplier, po.material, po.warehouse][i];
      });
      if (App.mutations.recalcInbound) App.mutations.recalcInbound();
    }
    if (e.target.id === "outbound-so") {
      const so = DB.salesOrders.find(function (s) { return s.id === e.target.value; });
      if (!so) return;
      const c = document.getElementById("outbound-customer");
      const m = document.getElementById("outbound-material");
      if (c) c.value = so.customer;
      if (m) m.value = so.material;
      const batches = DB.batches.filter(function (b) { return b.material === so.material && b.available > 0; });
      const bs = document.getElementById("outbound-batch");
      if (bs) {
        bs.innerHTML = batches.map(function (b) {
          return '<option value="' + b.id + '" data-available="' + b.available + '">' + b.id + " · 可用 " + App.fmt(b.available) + " t · " + b.quality + "</option>";
        }).join("");
        if (batches.length) App.mutations.updateOutboundAvailable();
      }
    }
    if (e.target.id === "outbound-batch" && App.mutations.updateOutboundAvailable) App.mutations.updateOutboundAvailable();
    if (e.target.id === "timeline-select") {
      App.state.timelineDoc = e.target.value;
      App.rerender();
    }
  });
})();
