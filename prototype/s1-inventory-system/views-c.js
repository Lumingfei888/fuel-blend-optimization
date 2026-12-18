/* ============================================================
   views-c.js — P09 盘点 / P10 调整调拨 / P11 月结 / P12 时间线
   ============================================================ */
(function () {
  const App = window.App;
  const DB = window.DB;

  App.views["inventory-counts"] = function () {
    const count = DB.counts[0];
    const lines = count.lines;
    const bookTotal = lines.reduce(function (s, l) { return s + l.book; }, 0);
    const actualTotal = lines.reduce(function (s, l) { return s + l.actual; }, 0);
    const diff = actualTotal - bookTotal;
    const diffRate = bookTotal ? (diff / bookTotal * 100).toFixed(3) : "0.000";
    const body = lines.map(function (l) {
      const d = l.actual - l.book;
      const rate = l.book ? (d / l.book * 100).toFixed(3) : "0.000";
      return "<tr data-row data-row-type='count-line' data-row-id='" + l.batch + "'>" +
        "<td><span class='mono strong'>" + l.batch + "</span><span class='sub'>" + l.location + "</span></td>" +
        "<td>" + l.material + "</td><td class='num'>" + App.fmt(l.book) + "</td><td class='num strong'>" + App.fmt(l.actual) + "</td>" +
        "<td class='num' style='color:" + (d === 0 ? "var(--ink-sub)" : d > 0 ? "var(--success)" : "var(--danger)") + "'>" + (d > 0 ? "+" : "") + App.fmt(d) + "</td>" +
        "<td class='num'>" + rate + "%</td><td>" + (l.reason || "—") + "<span class='sub'>" + (l.note || "") + "</span></td>" +
        "<td class='actions'><button class='row-action' data-action='open-count-line' data-id='" + l.batch + "'>录入</button></td></tr>";
    }).join("");

    return App.pageHead({
      group: "库存 / COUNT", code: "P09", title: "盘点作业",
      sub: "按仓库/物料冻结、账面快照、实盘录入、差异原因与审批调整。盘点期间紧急出入库需审批并调整快照。",
      deps: ["C13", "C14", "C15", "C16", "C17", "C27"],
      actions: '<button class="btn primary" data-action="open-count"><svg class="icon"><use href="#i-clipboard"></use></svg>实盘录入</button>' +
        '<button class="btn secondary" data-action="submit-count"><svg class="icon"><use href="#i-check"></use></svg>提交审批</button>' +
        '<button class="btn secondary" data-action="print-soon"><svg class="icon"><use href="#i-printer"></use></svg>打印</button>'
    }) +
      '<div class="kpi-grid four">' +
      App.kpi("盘点单", "1 <small>张</small>", "COUNT-20261218-001", "", 20) +
      App.kpi("盘点差异", (diff > 0 ? "+" : "") + diff + " <small>t</small>", "差异率 " + diffRate + "%", diff === 0 ? "success" : "warn", 30) +
      App.kpi("账面 / 实盘", App.fmt(bookTotal) + " / " + App.fmt(actualTotal) + " <small>t</small>", "4 个批次", "", 62) +
      App.kpi("冻结状态", count.frozen ? "已冻结" : "未冻结", "紧急出入库需审批", "warn", 48) +
      "</div>" +
      '<div class="card" style="margin-bottom:14px"><div class="card-head"><div><h3>COUNT-20261218-001 · 燃料一库月度抽盘</h3><p>盘点日期 2026-12-18 · 盘点人 李静 · 范围：主焦煤 / 肥煤 / 瘦煤 / 喷吹无烟煤</p></div><span class="spacer"></span>' + App.chip(count.status) + '<span class="tag wait">库存已冻结</span></div>' +
      '<div class="card-body"><div class="calc-box">冻结期间：采购入库/销售出库/调拨需走紧急审批；盘点快照不随紧急出入库自动变化，审批后需重新计算差异。' + App.dep("C14") + '</div></div></div>' +
      '<div class="card"><div class="table-tools"><span class="count">差异原因必选；超阈值备注必填</span><span class="spacer"></span><span class="legend"><span class="dep"><i></i>C15 容差：≤0.5% 且 ≤¥5,000</span></span></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>批次 / 货位</th><th>物料</th><th class="num">账面(t)</th><th class="num">实盘(t)</th><th class="num">差异(t) ' + App.dep("C15") + '</th><th class="num">差异率</th><th>原因 / 备注</th><th></th></tr></thead>' +
      "<tbody>" + body + "</tbody></table></div>" +
      '<div class="table-tools"><span class="count">差异合计 <strong style="color:var(--warning)">' + (diff > 0 ? "+" : "") + diff + ' t</strong> · 待提交审批</span><span class="spacer"></span>' +
      '<button class="btn sm secondary" data-action="open-count">修改实盘</button><button class="btn sm primary" data-action="submit-count">提交审批</button></div></div>';
  };

  App.views["inventory-adjustments"] = function () {
    const tab = App.state.tab.adjust;
    const isAdjust = tab === "adjust";
    const rows = isAdjust ? DB.adjustments : DB.transfers;
    const body = isAdjust ? rows.map(function (a) {
      return "<tr data-row data-row-type='adjust' data-row-id='" + a.id + "'>" +
        "<td><span class='doc-link'>" + a.id + "</span><span class='sub'>" + a.date + "</span></td>" +
        "<td><span class='tag " + (a.type === "盘盈" ? "good" : "bad") + "'>" + a.type + "</span><span class='sub'>" + a.source + "</span></td>" +
        "<td>" + a.material + "<span class='sub mono'>" + a.batch + "</span></td>" +
        "<td class='num' style='color:" + (a.qty > 0 ? "var(--success)" : "var(--danger)") + "'>" + (a.qty > 0 ? "+" : "") + App.fmt(a.qty) + "</td>" +
        "<td>" + a.reason + "</td><td>" + App.chip(a.status) + "</td>" +
        "<td class='actions'>" + (a.status === "待审核" ? "<button class='row-action' data-action='approve-doc' data-type='adjust' data-id='" + a.id + "'>审核</button>" : "<button class='row-action' data-action='open-doc' data-type='adjust' data-id='" + a.id + "'>详情</button>") + "</td></tr>";
    }).join("") : rows.map(function (t) {
      return "<tr data-row data-row-type='transfer' data-row-id='" + t.id + "'>" +
        "<td><span class='doc-link'>" + t.id + "</span><span class='sub'>" + t.date + "</span></td>" +
        "<td>" + t.from + " → " + t.to + "</td><td>" + t.material + "<span class='sub mono'>" + t.batch + "</span></td>" +
        "<td class='num'>" + App.fmt(t.qty) + "</td><td>" + t.owner + "</td><td>" + App.chip(t.status) + "</td>" +
        "<td class='actions'><button class='row-action' data-action='open-doc' data-type='transfer' data-id='" + t.id + "'>详情</button></td></tr>";
    }).join("");

    return App.pageHead({
      group: "库存 / ADJUST", code: "P10", title: "库存调整 / 调拨",
      sub: "盘盈盘亏、其他调整与仓间调拨。调整必须说明原因并审批；调拨采用一步式，源仓出与目标仓入同时生效。",
      deps: ["C16", "C17", "C18", "C27", "C28"],
      actions: '<button class="btn primary" data-action="open-adjust"><svg class="icon"><use href="#i-plus"></use></svg>新建调整</button>' +
        '<button class="btn secondary" data-action="open-transfer"><svg class="icon"><use href="#i-truck"></use></svg>新建调拨</button>'
    }) +
      '<div class="kpi-grid four">' +
      App.kpi("待审核调整", "2 <small>张</small>", "盘亏 2t · 盘盈 1t", "warn", 28) +
      App.kpi("本月调整净额", "-1 <small>t</small>", "盘亏 2 - 盘盈 1", "warn", 20) +
      App.kpi("本月调拨", "100 <small>t</small>", "燃料一库 → 燃料二库", "success", 46) +
      App.kpi("差异闭环", "0 <small>张</small>", "审批后生成调整流水", "success", 8) +
      "</div>" +
      '<div class="card">' + App.tabs("adjust", [{ key: "adjust", label: "库存调整", count: DB.adjustments.length }, { key: "transfer", label: "仓间调拨", count: DB.transfers.length }]) +
      '<div class="table-tools"><span class="count">' + (isAdjust ? "盘盈/盘亏必须关联盘点单或说明原因" : "一步式调拨：源仓出、目标仓入同时记账") + '</span><span class="spacer"></span><span class="legend"><span class="dep"><i></i>' + (isAdjust ? "C17 差异处理" : "C28 调拨方式") + '</span></span></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr>' +
      (isAdjust ? "<th>调整单 / 日期</th><th>类型 / 来源</th><th>物料 / 批次</th><th class='num'>数量(t)</th><th>原因</th><th>状态</th><th></th>" : "<th>调拨单 / 日期</th><th>调出 → 调入</th><th>物料 / 批次</th><th class='num'>数量(t)</th><th>经办</th><th>状态</th><th></th>") +
      "</tr></thead><tbody>" + (body || App.empty(7, "没有匹配的单据")) + "</tbody></table></div></div>";
  };

  App.views["inventory-close"] = function () {
    const mc = DB.monthClose;
    const checks = mc.checks;
    const passCount = checks.filter(function (c) { return c.status === "pass"; }).length;
    const failChecks = checks.filter(function (c) { return c.status !== "pass"; });
    const locked = mc.status === "已锁账";
    const allPass = checks.every(function (c) { return c.status === "pass"; });
    const checkCards = checks.map(function (c) {
      const ok = c.status === "pass";
      return '<div class="check-item ' + (ok ? "" : "fail") + '"><span class="check-icon"><svg class="icon"><use href="#' + (ok ? "i-check" : "i-alert") + '"></use></svg></span><div><h5>' + c.label + '</h5><p>' + (ok ? "通过" : c.count + " 项待处理") + " · " + c.detail + "</p></div></div>";
    }).join("");
    const issues = failChecks.length ? failChecks.map(function (c) {
      const route = c.key === "countOpen" ? "inventory-counts" : c.key === "pendingLab" ? "inventory-batches" : c.key === "unapproved" ? "purchase-inbound" : "inventory-ledger";
      return '<div class="issue"><svg class="icon"><use href="#i-alert"></use></svg><span><strong>' + c.label + '</strong> · ' + c.detail + '</span><button class="doc-link" data-action="navigate" data-route="' + route + '">去处理</button></div>';
    }).join("") : '<div class="issue" style="border-color:#bcdccb;background:#f5fbf8"><svg class="icon" style="color:var(--success)"><use href="#i-check"></use></svg><span>全部检查通过，可以锁账。</span></div>';

    return App.pageHead({
      group: "关账 / CLOSE", code: "P11", title: "月结锁账",
      sub: "结账前检查未审核单据、待检批次、负库存、台账差异、盘点闭环与未记账流水。锁账后历史数据不可改。",
      deps: ["C20", "C21", "C36"],
      actions: '<button class="btn secondary" data-action="run-check"><svg class="icon"><use href="#i-play"></use></svg>执行检查</button>' +
        (locked ? '<button class="btn danger" data-action="unlock-close"><svg class="icon"><use href="#i-lock"></use></svg>反结账</button>' :
          '<button class="btn primary" data-action="lock-close" ' + (!allPass ? "disabled" : "") + '><svg class="icon"><use href="#i-lock"></use></svg>锁账</button>')
    }) +
      '<div class="kpi-grid four">' +
      App.kpi("会计期间", "2026-12", "自然月 · 2026-12-31 截止", "", 58) +
      App.kpi("关账状态", locked ? "已锁账" : "开放", locked ? "锁定于 " + mc.lockedAt : "上次检查 " + mc.lastCheck, locked ? "success" : "warn", locked ? 100 : 42) +
      App.kpi("检查通过", passCount + " / 6", failChecks.length ? failChecks.length + " 项待处理" : "全部通过", failChecks.length ? "warn" : "success", passCount / 6 * 100) +
      App.kpi("负库存 / 差异", "0 / 0", "红线指标", "success", 100) +
      "</div>" +
      '<div class="card" style="margin-bottom:14px"><div class="card-body">' +
      '<div class="lock-hero"><div class="lock-hero-main"><div class="lock-icon"><svg class="icon"><use href="#' + (locked ? "i-lock" : "i-lock") + '"></use></svg></div><div><h3>' + (locked ? "2026-12 已锁账" : "2026-12 等待锁账") + '</h3><p>' + (locked ? "锁账后禁止补单；如需修改历史数据，必须先反结账。" : "锁账前必须完成全部检查；锁账后历史单据不可修改。") + '</p></div></div>' +
      '<div style="display:flex;gap:7px;flex-wrap:wrap"><span class="tag ' + (allPass ? "good" : "wait") + '">' + (allPass ? "检查通过" : "存在异常") + '</span><span class="tag">上次检查 ' + mc.lastCheck + '</span></div></div>' +
      '<div class="divider"></div><div class="check-grid">' + checkCards + "</div>" +
      '<div class="divider"></div><div class="section-title">待处理异常<span class="line"></span><span class="muted" style="font-size:10px">点击“去处理”跳转对应页面</span></div><div class="issue-list" style="margin-top:8px">' + issues + "</div>" +
      '</div></div>' +
      '<div class="card"><div class="card-head"><div><h3>锁账规则</h3><p>锁账后只允许下期调整，不支持回写历史期间</p></div><span class="spacer"></span><span class="tag wait">' + App.dep("C20") + '</span></div><div class="card-body">' +
      '<div class="detail-grid"><div class="item"><label>库存记账日期</label><strong>审核日期 ' + App.dep("C36") + '</strong></div><div class="item"><label>报表切换</label><strong>业务日期 / 审核日期</strong></div><div class="item"><label>跨期处理</label><strong>下期调整 ' + App.dep("C21") + '</strong></div><div class="item"><label>反结账审批</label><strong>财务负责人 + 管理员</strong></div></div>' +
      '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn secondary" data-action="resolve-checks">演示：异常清零</button><span class="muted" style="font-size:10px;align-self:center">仅用于展示锁账成功状态，不写入真实数据</span></div>' +
      '</div></div>';
  };

  App.views["audit-timeline"] = function () {
    const selected = App.state.timelineDoc;
    const timeline = DB.timelines[selected] || [];
    const docs = [
      { id: "IN-20261203-002", label: "采购入库 IN-20261203-002" },
      { id: "COUNT-20261218-001", label: "盘点 COUNT-20261218-001" },
      { id: "ADJ-20261218-001", label: "调整 ADJ-20261218-001" }
    ];
    const timelineHtml = timeline.map(function (t) {
      return '<div class="tl-item ' + (t.tone || "") + '"><span class="tl-dot"></span><div class="tl-time">' + t.time + '</div><div class="tl-title">' + t.title + '</div><div class="tl-desc">' + t.desc + '</div><div class="tl-meta">' + t.meta + "</div></div>";
    }).join("");
    const auditRows = DB.audit.map(function (a) {
      return "<tr" + (a.doc === selected ? " style='background:#f5f9fa'" : "") + "><td class='mono'>" + a.time + "</td><td class='mono'>" + a.doc + "</td><td>" + a.action + "</td><td>" + a.operator + "</td><td>" + a.field + "</td><td class='before-after'><span>" + a.before + "</span> → <strong>" + a.after + "</strong></td><td>" + a.reason + "</td></tr>";
    }).join("");

    return App.pageHead({
      group: "审计 / AUDIT", code: "P12", title: "状态时间线 / 操作日志",
      sub: "单据全生命周期与关键字段前后值。审计日志只追加、不删除；敏感字段按权限脱敏。",
      deps: ["C27", "C35", "C39"],
      actions: '<button class="btn secondary" data-action="export-soon"><svg class="icon"><use href="#i-download"></use></svg>导出日志</button>'
    }) +
      '<div class="kpi-grid four">' +
      App.kpi("审计事件", App.fmt(DB.audit.length) + " <small>条</small>", "关键操作全覆盖", "", 62) +
      App.kpi("今日操作", "6 <small>条</small>", "创建/审核/冻结", "success", 48) +
      App.kpi("异常事件", "2 <small>条</small>", "待检超期 · 不合格批次", "danger", 18) +
      App.kpi("覆盖单据", "3 <small>类</small>", "入库 / 盘点 / 调整", "", 36) +
      "</div>" +
      '<div class="panel-grid"><div class="card"><div class="card-head"><div><h3>单据时间线</h3><p>选择单据查看状态流转</p></div><span class="spacer"></span>' +
      '<select class="select" id="timeline-select">' + docs.map(function (d) { return '<option value="' + d.id + '" ' + (d.id === selected ? "selected" : "") + ">" + d.label + "</option>"; }).join("") + "</select></div>" +
      '<div class="card-body"><div class="timeline">' + (timelineHtml || '<div class="empty-state"><p>该单据暂无时间线</p></div>') + "</div></div></div>" +
      '<div class="card"><div class="card-head"><div><h3>当前状态</h3><p>关键字段与口径依赖</p></div></div><div class="card-body">' +
      '<div class="detail-grid"><div class="item"><label>当前单据</label><strong class="mono">' + selected + '</strong></div><div class="item"><label>状态</label><strong>' + (selected.indexOf("IN") === 0 ? "已审核 · 待检" : selected.indexOf("COUNT") === 0 ? "盘点中" : "待审核") + "</strong></div>" +
      '<div class="item"><label>批次 / 对象</label><strong>' + (selected.indexOf("IN") === 0 ? "B-20261203-002" : selected.indexOf("COUNT") === 0 ? "燃料一库" : "B-20261201-001") + '</strong></div><div class="item"><label>质量状态</label><strong>' + (selected.indexOf("IN") === 0 ? "待检" : "—") + '</strong></div>' +
      '<div class="item"><label>依赖口径</label><strong>' + (selected.indexOf("IN") === 0 ? "C24 / C27" : selected.indexOf("COUNT") === 0 ? "C14 / C15 / C17" : "C15 / C17") + '</strong></div><div class="item"><label>审计保留</label><strong>永久在线 ' + App.dep("C39") + '</strong></div></div>' +
      '<div class="calc-box" style="margin-top:12px">审计日志只追加；已审核/已结账数据不可删除，冲销必须保留原记录。</div></div></div></div>' +
      '<div class="card" style="margin-top:14px"><div class="card-head"><div><h3>操作日志</h3><p>字段级前后值 · 选中单据高亮</p></div><span class="spacer"></span><span class="tag">只读</span></div>' +
      '<div class="table-scroll"><table class="audit-table"><thead><tr><th>时间</th><th>单据</th><th>动作</th><th>操作人</th><th>字段</th><th>前值 → 后值</th><th>原因 / 备注</th></tr></thead><tbody>' + auditRows + "</tbody></table></div></div>";
  };
})();
