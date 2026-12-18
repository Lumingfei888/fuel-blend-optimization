/* ============================================================
   mock.js — S1 原型统一示例数据（单一数据源）
   所有页面共享同一套物料、供应商、仓库、批次、单据与流水。
   ============================================================ */
window.DB = {
  meta: {
    company: "某钢铁厂 · 燃料管理中心",
    date: "2026-12-18",
    user: "李静",
    role: "库管员",
    warehouse: "燃料一库"
  },

  materials: [
    { code: "M-001", name: "主焦煤", type: "炼焦煤", spec: "Ad ≤ 10.5% · St,d ≤ 0.8%", unit: "吨", warehouse: "燃料一库", status: "启用", stock: 1200, available: 900 },
    { code: "M-002", name: "肥煤", type: "炼焦煤", spec: "G ≥ 85 · Y ≥ 25mm", unit: "吨", warehouse: "燃料一库", status: "启用", stock: 800, available: 600 },
    { code: "M-003", name: "瘦煤", type: "炼焦煤", spec: "Vdaf 10–16% · G ≥ 20", unit: "吨", warehouse: "燃料一库", status: "启用", stock: 700, available: 450 },
    { code: "M-004", name: "气煤", type: "炼焦煤", spec: "Vdaf 28–37% · G ≥ 50", unit: "吨", warehouse: "燃料一库", status: "启用", stock: 500, available: 500 },
    { code: "M-005", name: "喷吹无烟煤", type: "喷吹煤", spec: "Ad ≤ 11% · St,d ≤ 0.6%", unit: "吨", warehouse: "燃料一库", status: "启用", stock: 1500, available: 1200 },
    { code: "M-006", name: "喷吹烟煤", type: "喷吹煤", spec: "Vdaf 8–12% · Qnet,ar ≥ 24MJ", unit: "吨", warehouse: "喷吹煤仓", status: "启用", stock: 600, available: 0 },
    { code: "M-007", name: "焦炭", type: "焦炭", spec: "CSR ≥ 60% · Ad ≤ 12.5%", unit: "吨", warehouse: "燃料二库", status: "启用", stock: 260, available: 260 }
  ],

  suppliers: [
    { code: "S-001", name: "冀中能源峰峰分公司", type: "国有大型", contact: "王经理", phone: "138****2216", status: "启用", materials: "主焦煤 / 肥煤" },
    { code: "S-002", name: "武安市天尔工贸", type: "民营", contact: "赵经理", phone: "139****0873", status: "启用", materials: "肥煤 / 主焦煤" },
    { code: "S-003", name: "山东凯嘉能源科技", type: "民营", contact: "孙经理", phone: "137****4452", status: "启用", materials: "喷吹无烟煤" },
    { code: "S-004", name: "永锋集团（俄煤）", type: "进口", contact: "陈经理", phone: "136****7810", status: "启用", materials: "喷吹烟煤" },
    { code: "S-005", name: "安阳恒祥能源", type: "民营", contact: "刘经理", phone: "135****6621", status: "启用", materials: "瘦煤" },
    { code: "S-006", name: "山西潞安环保", type: "国有大型", contact: "李经理", phone: "133****9088", status: "启用", materials: "气煤" },
    { code: "S-007", name: "本厂焦化厂", type: "内部单位", contact: "周调度", phone: "8001", status: "启用", materials: "焦炭" }
  ],

  customers: [
    { code: "C-001", name: "华东钢贸有限公司", type: "贸易商", contact: "周经理", phone: "138****3120", status: "启用" },
    { code: "C-002", name: "本厂炼铁厂", type: "内部单位", contact: "高炉调度", phone: "8002", status: "启用" },
    { code: "C-003", name: "华中焦化有限公司", type: "焦化厂", contact: "郑经理", phone: "139****7765", status: "启用" },
    { code: "C-004", name: "鑫源建材有限公司", type: "建材", contact: "何经理", phone: "137****2201", status: "启用" }
  ],

  warehouses: [
    { code: "WH-A", name: "燃料一库", location: "厂区北侧", capacity: 12000, stock: 4700, manager: "李静", status: "启用" },
    { code: "WH-B", name: "燃料二库", location: "厂区东侧", capacity: 8000, stock: 600, manager: "王强", status: "启用" },
    { code: "WH-C", name: "喷吹煤仓", location: "高炉区域", capacity: 5000, stock: 260, manager: "赵磊", status: "启用" }
  ],

  contracts: [
    { code: "HT-2026-001", supplier: "冀中能源峰峰", material: "主焦煤", price: 1580, tax: 13, start: "2026-01-01", end: "2026-12-31", status: "有效" },
    { code: "HT-2026-002", supplier: "武安市天尔工贸", material: "肥煤", price: 1420, tax: 13, start: "2026-03-01", end: "2027-02-28", status: "有效" },
    { code: "HT-2026-003", supplier: "山东凯嘉能源", material: "喷吹无烟煤", price: 1180, tax: 13, start: "2026-01-01", end: "2026-12-31", status: "有效" },
    { code: "HT-2026-004", supplier: "永锋集团（俄煤）", material: "喷吹烟煤", price: 860, tax: 13, start: "2026-06-01", end: "2027-05-31", status: "有效" }
  ],

  purchaseOrders: [
    { id: "PO-20261201-001", supplier: "冀中能源峰峰", material: "主焦煤", qty: 1200, received: 1200, price: 1580, tax: 13, date: "2026-12-01", delivery: "2026-12-01", warehouse: "燃料一库", status: "已完成" },
    { id: "PO-20261203-002", supplier: "武安市天尔工贸", material: "肥煤", qty: 800, received: 800, price: 1420, tax: 13, date: "2026-12-03", delivery: "2026-12-03", warehouse: "燃料一库", status: "已完成" },
    { id: "PO-20261205-003", supplier: "山东凯嘉能源", material: "喷吹无烟煤", qty: 1000, received: 1000, price: 1180, tax: 13, date: "2026-12-05", delivery: "2026-12-05", warehouse: "燃料一库", status: "已完成" },
    { id: "PO-20261215-004", supplier: "永锋集团（俄煤）", material: "喷吹烟煤", qty: 600, received: 600, price: 860, tax: 13, date: "2026-12-15", delivery: "2026-12-15", warehouse: "喷吹煤仓", status: "已完成" },
    { id: "PO-20261218-005", supplier: "山西潞安环保", material: "气煤", qty: 500, received: 0, price: 920, tax: 13, date: "2026-12-18", delivery: "2026-12-22", warehouse: "燃料一库", status: "执行中" },
    { id: "PO-20261218-006", supplier: "安阳恒祥能源", material: "瘦煤", qty: 700, received: 0, price: 1360, tax: 13, date: "2026-12-18", delivery: "2026-12-21", warehouse: "燃料一库", status: "执行中" }
  ],

  inbound: [
    { id: "IN-20261201-001", po: "PO-20261201-001", supplier: "冀中能源峰峰", material: "主焦煤", batch: "B-20261201-001", warehouse: "燃料一库", date: "2026-12-01", gross: 1240, tare: 40, net: 1200, quality: "合格", lab: "LAB-20261201-018", settlement: "正式", status: "已完成" },
    { id: "IN-20261203-002", po: "PO-20261203-002", supplier: "武安市天尔工贸", material: "肥煤", batch: "B-20261203-002", warehouse: "燃料一库", date: "2026-12-03", gross: 835, tare: 35, net: 800, quality: "待检", lab: "LAB-20261203-021", settlement: "暂估", status: "已审核" },
    { id: "IN-20261205-003", po: "PO-20261205-003", supplier: "山东凯嘉能源", material: "喷吹无烟煤", batch: "B-20261205-003", warehouse: "燃料一库", date: "2026-12-05", gross: 1045, tare: 45, net: 1000, quality: "合格", lab: "LAB-20261205-024", settlement: "正式", status: "已完成" },
    { id: "IN-20261215-004", po: "PO-20261215-004", supplier: "永锋集团（俄煤）", material: "喷吹烟煤", batch: "B-20261215-004", warehouse: "喷吹煤仓", date: "2026-12-15", gross: 625, tare: 25, net: 600, quality: "不合格", lab: "LAB-20261215-031", settlement: "暂估", status: "已审核" },
    { id: "IN-20261218-005", po: "PO-20261218-005", supplier: "山西潞安环保", material: "气煤", batch: "B-20261218-005", warehouse: "燃料一库", date: "2026-12-18", gross: 520, tare: 20, net: 500, quality: "待检", lab: "—", settlement: "暂估", status: "待审核" },
    { id: "IN-20261218-006", po: "PO-20261218-006", supplier: "安阳恒祥能源", material: "瘦煤", batch: "B-20261218-006", warehouse: "燃料一库", date: "2026-12-18", gross: 730, tare: 30, net: 700, quality: "待检", lab: "—", settlement: "暂估", status: "待审核" }
  ],

  salesOrders: [
    { id: "SO-20261210-001", customer: "华东钢贸有限公司", material: "主焦煤", qty: 300, shipped: 300, price: 1750, tax: 13, date: "2026-12-10", delivery: "2026-12-12", warehouse: "燃料一库", status: "已完成" },
    { id: "SO-20261212-002", customer: "本厂炼铁厂", material: "喷吹无烟煤", qty: 500, shipped: 200, price: 1320, tax: 13, date: "2026-12-12", delivery: "2026-12-20", warehouse: "燃料一库", status: "部分出库" },
    { id: "SO-20261216-003", customer: "华中焦化有限公司", material: "瘦煤", qty: 250, shipped: 250, price: 1500, tax: 13, date: "2026-12-16", delivery: "2026-12-18", warehouse: "燃料一库", status: "已完成" },
    { id: "SO-20261218-004", customer: "鑫源建材有限公司", material: "焦炭", qty: 100, shipped: 0, price: 1980, tax: 13, date: "2026-12-18", delivery: "2026-12-24", warehouse: "燃料二库", status: "待审核" }
  ],

  outbound: [
    { id: "OUT-20261211-001", so: "SO-20261210-001", customer: "华东钢贸有限公司", material: "主焦煤", batch: "B-20261201-001", warehouse: "燃料一库", date: "2026-12-11", qty: 300, price: 1750, type: "销售出库", status: "已完成" },
    { id: "OUT-20261213-002", so: "SO-20261212-002", customer: "本厂炼铁厂", material: "喷吹无烟煤", batch: "B-20261205-003", warehouse: "燃料一库", date: "2026-12-13", qty: 200, price: 1320, type: "销售出库", status: "已完成" },
    { id: "OUT-20261217-003", so: "TR-20261217-001", customer: "燃料二库", material: "喷吹无烟煤", batch: "B-20261205-003", warehouse: "燃料一库", date: "2026-12-17", qty: 100, price: 0, type: "调拨出库", status: "已审核" },
    { id: "OUT-20261218-004", so: "SO-20261216-003", customer: "华中焦化有限公司", material: "瘦煤", batch: "B-20261128-006", warehouse: "燃料一库", date: "2026-12-18", qty: 250, price: 1500, type: "销售出库", status: "已完成" }
  ],

  batches: [
    { id: "B-20261201-001", material: "主焦煤", supplier: "冀中能源峰峰", warehouse: "燃料一库", location: "A-01", arrival: "2026-12-01", vehicle: "冀A·F2186", inbound: "IN-20261201-001", lab: "LAB-20261201-018", quality: "合格", qty: 1200, out: 300, frozen: 0, available: 900, age: 17, status: "正常" },
    { id: "B-20261203-002", material: "肥煤", supplier: "武安市天尔工贸", warehouse: "燃料一库", location: "A-03", arrival: "2026-12-03", vehicle: "冀D·K7712", inbound: "IN-20261203-002", lab: "LAB-20261203-021", quality: "待检", qty: 800, out: 0, frozen: 200, available: 600, age: 15, status: "冻结" },
    { id: "B-20261205-003", material: "喷吹无烟煤", supplier: "山东凯嘉能源", warehouse: "燃料一库", location: "B-02", arrival: "2026-12-05", vehicle: "鲁A·M9031", inbound: "IN-20261205-003", lab: "LAB-20261205-024", quality: "合格", qty: 1500, out: 300, frozen: 0, available: 1200, age: 13, status: "正常" },
    { id: "B-20261215-004", material: "喷吹烟煤", supplier: "永锋集团（俄煤）", warehouse: "喷吹煤仓", location: "P-01", arrival: "2026-12-15", vehicle: "鲁B·T5520", inbound: "IN-20261215-004", lab: "LAB-20261215-031", quality: "不合格", qty: 600, out: 0, frozen: 600, available: 0, age: 3, status: "冻结" },
    { id: "B-20261128-006", material: "瘦煤", supplier: "安阳恒祥能源", warehouse: "燃料一库", location: "A-05", arrival: "2026-11-28", vehicle: "豫E·A6618", inbound: "OPEN-20261130-006", lab: "LAB-20261128-012", quality: "合格", qty: 700, out: 250, frozen: 0, available: 450, age: 20, status: "正常" },
    { id: "B-20261212-005", material: "气煤", supplier: "山西潞安环保", warehouse: "燃料一库", location: "C-01", arrival: "2026-12-12", vehicle: "晋D·L2098", inbound: "IN-20261212-005", lab: "LAB-20261212-029", quality: "合格", qty: 500, out: 0, frozen: 0, available: 500, age: 6, status: "正常" },
    { id: "TR-20261214-001", material: "焦炭", supplier: "本厂焦化厂", warehouse: "燃料二库", location: "D-02", arrival: "2026-12-14", vehicle: "厂内转运", inbound: "TR-20261214-001", lab: "LAB-20261214-030", quality: "合格", qty: 260, out: 0, frozen: 0, available: 260, age: 4, status: "正常" }
  ],

  flows: [
    { id: "F-20261201-001", date: "2026-12-01", time: "09:12", doc: "IN-20261201-001", type: "采购入库", material: "主焦煤", batch: "B-20261201-001", direction: "入", qty: 1200, balance: 1200, warehouse: "燃料一库", operator: "王强", approver: "李静", reversed: false },
    { id: "F-20261203-002", date: "2026-12-03", time: "10:05", doc: "IN-20261203-002", type: "采购入库", material: "肥煤", batch: "B-20261203-002", direction: "入", qty: 800, balance: 800, warehouse: "燃料一库", operator: "王强", approver: "李静", reversed: false },
    { id: "F-20261205-003", date: "2026-12-05", time: "14:18", doc: "IN-20261205-003", type: "采购入库", material: "喷吹无烟煤", batch: "B-20261205-003", direction: "入", qty: 1000, balance: 1500, warehouse: "燃料一库", operator: "王强", approver: "李静", reversed: false },
    { id: "F-20261211-004", date: "2026-12-11", time: "08:42", doc: "OUT-20261211-001", type: "销售出库", material: "主焦煤", batch: "B-20261201-001", direction: "出", qty: 300, balance: 900, warehouse: "燃料一库", operator: "赵磊", approver: "李静", reversed: false },
    { id: "F-20261213-005", date: "2026-12-13", time: "11:26", doc: "OUT-20261213-002", type: "销售出库", material: "喷吹无烟煤", batch: "B-20261205-003", direction: "出", qty: 200, balance: 1300, warehouse: "燃料一库", operator: "赵磊", approver: "李静", reversed: false },
    { id: "F-20261214-006", date: "2026-12-14", time: "16:02", doc: "TR-20261214-001", type: "内部调拨", material: "焦炭", batch: "TR-20261214-001", direction: "入", qty: 260, balance: 260, warehouse: "燃料二库", operator: "周调度", approver: "李静", reversed: false },
    { id: "F-20261215-007", date: "2026-12-15", time: "09:36", doc: "IN-20261215-004", type: "采购入库", material: "喷吹烟煤", batch: "B-20261215-004", direction: "入", qty: 600, balance: 600, warehouse: "喷吹煤仓", operator: "王强", approver: "李静", reversed: false },
    { id: "F-20261217-008", date: "2026-12-17", time: "15:44", doc: "OUT-20261217-003", type: "调拨出库", material: "喷吹无烟煤", batch: "B-20261205-003", direction: "出", qty: 100, balance: 1200, warehouse: "燃料一库", operator: "赵磊", approver: "李静", reversed: false },
    { id: "F-20261218-009", date: "2026-12-18", time: "08:20", doc: "OUT-20261218-004", type: "销售出库", material: "瘦煤", batch: "B-20261128-006", direction: "出", qty: 250, balance: 450, warehouse: "燃料一库", operator: "赵磊", approver: "李静", reversed: false }
  ],

  inventorySummary: { opening: 1960, inbound: 3600, outbound: 850, adjust: 0, closing: 4710, frozen: 800, available: 3910 },

  counts: [
    {
      id: "COUNT-20261218-001",
      warehouse: "燃料一库",
      scope: "主焦煤 / 肥煤 / 瘦煤 / 喷吹无烟煤",
      date: "2026-12-18",
      owner: "李静",
      status: "盘点中",
      frozen: true,
      lines: [
        { batch: "B-20261201-001", material: "主焦煤", location: "A-01", book: 900, actual: 898, reason: "计量误差", note: "地磅复磅差异 0.2%" },
        { batch: "B-20261203-002", material: "肥煤", location: "A-03", book: 800, actual: 800, reason: "", note: "待检批次，数量一致" },
        { batch: "B-20261205-003", material: "喷吹无烟煤", location: "B-02", book: 1200, actual: 1200, reason: "", note: "账实一致" },
        { batch: "B-20261128-006", material: "瘦煤", location: "A-05", book: 450, actual: 451, reason: "收发错漏", note: "补录 1 吨" }
      ]
    }
  ],

  adjustments: [
    { id: "ADJ-20261218-001", type: "盘亏", source: "COUNT-20261218-001", warehouse: "燃料一库", material: "主焦煤", batch: "B-20261201-001", qty: -2, reason: "计量误差", date: "2026-12-18", status: "待审核", owner: "李静" },
    { id: "ADJ-20261218-002", type: "盘盈", source: "COUNT-20261218-001", warehouse: "燃料一库", material: "瘦煤", batch: "B-20261128-006", qty: 1, reason: "收发错漏", date: "2026-12-18", status: "待审核", owner: "李静" }
  ],

  transfers: [
    { id: "TR-20261217-001", from: "燃料一库", to: "燃料二库", material: "喷吹无烟煤", batch: "B-20261205-003", qty: 100, date: "2026-12-17", status: "已审核", owner: "赵磊" }
  ],

  monthClose: {
    period: "2026-12",
    status: "开放",
    lastCheck: "2026-12-18 09:42",
    lockedAt: "—",
    checks: [
      { key: "unapproved", label: "未审核单据", count: 5, status: "fail", detail: "IN-20261218-005/006、SO-20261218-004、ADJ-20261218-001/002" },
      { key: "pendingLab", label: "待检批次", count: 1, status: "fail", detail: "B-20261203-002 肥煤，待化验审核" },
      { key: "negative", label: "负库存", count: 0, status: "pass", detail: "未发现负结存" },
      { key: "ledgerDiff", label: "台账/流水差异", count: 0, status: "pass", detail: "重算差异为 0" },
      { key: "countOpen", label: "盘点未闭环", count: 1, status: "fail", detail: "COUNT-20261218-001 盘点中" },
      { key: "unposted", label: "未记账流水", count: 0, status: "pass", detail: "全部流水已记账" }
    ]
  },

  audit: [
    { id: "A-001", time: "2026-12-18 09:42", doc: "COUNT-20261218-001", action: "创建盘点", operator: "李静", field: "status", before: "—", after: "盘点中", reason: "月度抽盘" },
    { id: "A-002", time: "2026-12-18 09:38", doc: "ADJ-20261218-002", action: "创建调整单", operator: "李静", field: "qty", before: "—", after: "+1 吨", reason: "盘盈待审批" },
    { id: "A-003", time: "2026-12-18 09:36", doc: "ADJ-20261218-001", action: "创建调整单", operator: "李静", field: "qty", before: "—", after: "-2 吨", reason: "盘亏待审批" },
    { id: "A-004", time: "2026-12-18 08:20", doc: "OUT-20261218-004", action: "审核出库", operator: "李静", field: "status", before: "待审核", after: "已完成", reason: "瘦煤 250 吨，批次 B-20261128-006" },
    { id: "A-005", time: "2026-12-18 08:12", doc: "IN-20261218-006", action: "创建入库", operator: "王强", field: "status", before: "—", after: "待审核", reason: "瘦煤 700 吨，待化验" },
    { id: "A-006", time: "2026-12-18 08:04", doc: "IN-20261218-005", action: "创建入库", operator: "王强", field: "status", before: "—", after: "待审核", reason: "气煤 500 吨，待化验" },
    { id: "A-007", time: "2026-12-17 15:44", doc: "OUT-20261217-003", action: "审核调拨", operator: "李静", field: "status", before: "待审核", after: "已审核", reason: "燃料一库 → 燃料二库，100 吨" },
    { id: "A-008", time: "2026-12-15 10:18", doc: "IN-20261215-004", action: "化验关联", operator: "陈化验", field: "quality", before: "待检", after: "不合格", reason: "硫分 0.72%，超合同上限" },
    { id: "A-009", time: "2026-12-13 11:26", doc: "OUT-20261213-002", action: "审核出库", operator: "李静", field: "status", before: "待审核", after: "已完成", reason: "喷吹无烟煤 200 吨" },
    { id: "A-010", time: "2026-12-03 09:10", doc: "IN-20261203-002", action: "审核入库", operator: "李静", field: "status", before: "待审核", after: "已审核", reason: "肥煤 800 吨，批次待检" }
  ],

  timelines: {
    "IN-20261203-002": [
      { time: "2026-12-03 08:12", title: "创建入库单", desc: "王强 根据 PO-20261203-002 创建", meta: "状态：草稿 → 待审核", tone: "done" },
      { time: "2026-12-03 08:30", title: "提交审核", desc: "计量完成：毛重 835t / 皮重 35t / 净重 800t", meta: "批次 B-20261203-002 预生成", tone: "done" },
      { time: "2026-12-03 09:10", title: "审核通过并记账", desc: "李静 审核，库存流水 +800t", meta: "状态：待审核 → 已审核", tone: "done" },
      { time: "2026-12-03 10:05", title: "化验单关联，批次转待检", desc: "LAB-20261203-021；冻结 200t 可用量", meta: "质量状态：待检", tone: "warn" },
      { time: "2026-12-18 09:42", title: "仍待化验审核", desc: "已超过 15 天，月结检查标记为异常", meta: "待处理", tone: "danger" }
    ],
    "COUNT-20261218-001": [
      { time: "2026-12-18 09:42", title: "创建盘点单", desc: "李静 创建燃料一库月度抽盘", meta: "状态：盘点中", tone: "done" },
      { time: "2026-12-18 09:43", title: "冻结库存", desc: "主焦煤 / 肥煤 / 瘦煤 / 喷吹无烟煤", meta: "冻结期间出入库需审批", tone: "warn" },
      { time: "2026-12-18 09:58", title: "实盘录入", desc: "主焦煤 -2t，瘦煤 +1t，其余一致", meta: "差异合计 -1t", tone: "warn" }
    ],
    "ADJ-20261218-001": [
      { time: "2026-12-18 09:36", title: "由盘点差异生成", desc: "主焦煤 -2t，原因：计量误差", meta: "状态：待审核", tone: "warn" },
      { time: "2026-12-18 09:42", title: "等待财务审批", desc: "审批后生成库存调整流水", meta: "依赖 C15 / C17", tone: "warn" }
    ]
  }
};

/* 业务口径：界面标注与点击说明 */
window.CALIBERS = {
  C01: { title: "计量方式与复磅", value: "厂内地磅，毛重-皮重，磅单必传；两次称重差 >0.3% 复磅。", note: "采购入库、销售出库共用；磅单号唯一。" },
  C02: { title: "水分扣重", value: "收到基全水，超水扣重、低于基准不增重；库存数量不扣重。", note: "结算重量 = 净重 × (1 - 实际 Mt)/(1 - 合同基准 Mt)，仅实际 Mt > 基准时扣重。" },
  C03: { title: "库存数量口径", value: "库存按实物净重（湿基）记账；质量档案记录干基，配煤时换算。", note: "库存数量不随化验结果变动。" },
  C04: { title: "计量单位与精度", value: "吨 3 位、单价 2 位、金额 2 位、百分比 2 位；中间换算保留 6 位。", note: "禁止单位混用。" },
  C05: { title: "计量差异处理", value: "厂内地磅为准，超 0.3% 复磅，差异审批；未处理不结算。", note: "差异单需采购/销售、库管、财务审批。" },
  C06: { title: "多车/多批次", value: "主批次 + 子批次：主批次对应采购批次，子批次对应车次/磅单。", note: "化验按子批；库存可按主批次汇总。" },
  C07: { title: "价格口径", value: "价税分离，录入含税价 + 税率；成本与性价比用不含税价。", note: "采购/销售单据展示含税价。" },
  C08: { title: "到厂价构成", value: "煤价 + 运费 + 杂费 + 其他分项；支持一票制快速录入。", note: "分项用于成本与性价比分析。" },
  C09: { title: "质量加减价", value: "合同配置 Ad、St,d、Vdaf、Qnet,ar、Mt 的区间/线性/阶梯加减价。", note: "合同版本化；超拒收线转退货/索赔。" },
  C10: { title: "结算时点", value: "入库暂估 → 化验审核 → 正式结算；库存记账不等待化验。", note: "结算金额可调，差异在结算单留痕。" },
  C11: { title: "结算重量与库存关系", value: "结算重量不回写库存；库存数量 = 计量净重。", note: "结算重量只影响金额。" },
  C12: { title: "退货/折让/索赔", value: "红字入库/退货单 + 结算调整；必须关联原批次与化验单。", note: "库存与金额同时冲减，需审批。" },
  C13: { title: "盘点周期", value: "月度抽盘 + 季度全盘 + 年度全面盘点。", note: "关键煤种/仓库月度抽盘。" },
  C14: { title: "盘点冻结范围", value: "按仓库/物料冻结出入库；紧急出入库需审批。", note: "冻结期间账面数快照不变。" },
  C15: { title: "盘点差异容差", value: "数量差异率 ≤0.5% 且金额 ≤5000 元，库管 + 主管审批；超阈值升级财务/管理层。", note: "阈值可按煤种配置；盘盈盘亏同等对待。" },
  C16: { title: "差异原因", value: "固定字典 + 必填备注：计量误差、水分变化、自然损耗、收发错漏、被盗、其他。", note: "超阈值备注必填。" },
  C17: { title: "差异处理", value: "调整单计入当期；跨期只允许下期调整；禁止直接改台账。", note: "审批后生成调整单。" },
  C18: { title: "负库存", value: "禁止任何负库存；例外审批并标记“待处理”。", note: "审核时阻断负结存。" },
  C19: { title: "可用库存", value: "可用 = 结存 - 冻结（待检/盘点/已分配）。", note: "冻结类型可配置，可用量实时计算。" },
  C20: { title: "月结/锁账", value: "自然月最后一日；锁账后禁止补单，只能下期调整；反结账双人审批。", note: "锁账前执行检查。" },
  C21: { title: "跨期单据", value: "库存按审核日期记账；报表可切换业务日期/审核日期；跨期备注必填。", note: "跨期只允许下期调整。" },
  C22: { title: "期初建账", value: "上线前全面盘点，按仓库/物料/批次建账；财务、库管、管理层签字。", note: "差异台账留存。" },
  C23: { title: "批次号规则", value: "物料 + 供应商 + 到货日期 + 流水；系统生成、唯一、不可改。", note: "子批次追加 -01、-02。" },
  C24: { title: "批次与化验单关系", value: "主批次 + 子批次，按子批化验；未审核化验标记“待检”。", note: "主批次用于库存，子批次用于化验/追溯。" },
  C25: { title: "出库批次策略", value: "FIFO 默认，允许指定批次；指定批次需权限。", note: "配煤方案可锁定批次（S2）。" },
  C26: { title: "单据编号规则", value: "类型 + 日期 + 流水，如 IN-20261218-0001；系统生成、唯一索引。", note: "禁止前端生成。" },
  C27: { title: "审批与反审核", value: "按单据类型 + 金额/数量分级审批；反审核必须无下游、无流水、未结账。", note: "审批阈值按公司制度另行确认。" },
  C28: { title: "调拨方式", value: "S1 采用一步式：源仓出、目标仓入同时生效。", note: "两步式（在途）放 P1/S4。" },
  C29: { title: "配煤场景与指标", value: "高炉喷吹 + 焦化配煤；S1 只存批次质量状态与化验单关联，不计算配煤。", note: "S2 分场景配置。" },
  C30: { title: "约束基准", value: "硫/灰/挥发分按干基或空干基，热值按收到基；每个指标记录基准并统一换算。", note: "S2 化验与配煤使用。" },
  C31: { title: "硬约束阈值", value: "按场景/炉况配置；当前原型 S≤0.65、A≤12、V 8–28、Q≥24.05 仅作示例。", note: "不作为最终工艺标准。" },
  C32: { title: "鲁棒策略", value: "p90 / mean±σ 默认，k 值与分位数可配置；结果记录模型版本。", note: "S2 配煤使用。" },
  C33: { title: "配比与库存约束", value: "单煤 ≤60% 且 ≤ 可用库存；可选池 = 结存 - 冻结。", note: "在途是否计入待确认。" },
  C34: { title: "目标与无解", value: "成本 + 质量 + 碳多目标；无解时提示冲突约束，不返回伪可行方案。", note: "权重可配置，方案需审批。" },
  C35: { title: "角色与数据范围", value: "角色 + 仓库数据范围；价格/成本字段单独授权。", note: "库管/销售默认不可见成本；审计全局只读。" },
  C36: { title: "时间口径", value: "库存按审核日期记账；报表支持业务日期/审核日期切换；月结按会计期间。", note: "跨期备注必填。" },
  C37: { title: "舍入规则", value: "数量 3 位、单价 2 位、金额 2 位、百分比 2 位，四舍五入。", note: "尾差计入最后一行/结算单。" },
  C38: { title: "附件与影像", value: "入库/出库必须上传磅单，化验单必须关联；PDF/JPG/PNG。", note: "与单据、批次关联。" },
  C39: { title: "数据保留与归档", value: "永久在线 + 冷归档，至少满足财务/审计要求。", note: "归档后只读可查。" }
};
