# S1 库存账实一致 · 高保真原型 v1.0（前端源码）

钢铁厂燃料进销存系统的 S1 阶段原型，覆盖采购入库、销售出库、库存台账/流水、批次库存、盘点、调整/调拨、月结、状态时间线共 12 个页面。纯前端实现，无构建、无外部 CDN、无后端依赖。

- 需求依据：`docs/S1_库存账实一致与单据流程需求说明_v1.0.md`
- 口径依据：`docs/S1_业务口径确认单_v1.0.md`（界面按“建议默认值”呈现）
- 技术栈：HTML + CSS + 原生 JavaScript（hash 路由 SPA）

---

## 1. 如何运行

### 方式 A：单文件版（推荐给预览面板 / 离线分发）

直接双击 `index-standalone.html`，或在浏览器地址栏打开该文件的绝对路径。CSS、JS、示例数据全部内联，不发起任何资源请求。

### 方式 B：多文件版（推荐给开发调试）

在本目录启动任意静态服务器，例如：

```bash
python3 -m http.server 8080
```

然后访问：

```
http://localhost:8080/index.html
```

> 注意：不要用“文件预览 / 代码预览”类面板直接打开 `index.html`，这类通道只渲染 HTML 文本、不会加载同目录的 `styles.css` 与 JS，会呈现为无样式的蓝色链接。用 HTTP 服务或单文件版即可。

支持 hash 直达，例如：

```
http://localhost:8080/index.html#/purchase/inbound
http://localhost:8080/index.html#/inventory/close
```

---

## 2. 目录结构

```
s1-inventory-system/
├── index.html               # 多文件版入口：App Shell（侧栏 12 项 + 顶栏）+ 内联 SVG 图标 sprite
├── index-standalone.html    # 单文件版入口：内联 CSS/JS/数据的构建产物
├── styles.css               # 设计令牌、布局、组件样式（表格/抽屉/模态/时间线等）
├── mock.js                  # 唯一数据源 window.DB + 口径字典 window.CALIBERS
├── app-core.js              # 路由、页面骨架组件、弹层、toast、全局搜索
├── views-a.js               # P01 主数据 / P02 采购订单 / P03 采购入库 / P04 销售订单
├── views-b.js               # P05 销售出库 / P06 库存台账 / P07 库存流水 / P08 批次库存
├── views-c.js               # P09 盘点 / P10 调整调拨 / P11 月结 / P12 状态时间线
├── drawers.js               # 单据/批次/流水详情抽屉渲染器
├── actions.js               # 交互入口：导航、筛选、分页、打开弹窗、保存转发
├── mutations.js             # 演示数据变更与业务校验（入库/出库/盘点/调整/月结等）
└── README.md                # 本文件
```

脚本加载顺序固定为：`mock.js → app-core.js → views-a.js → views-b.js → views-c.js → drawers.js → actions.js → mutations.js`。新增文件时必须插在 `app-core.js` 之后、`index.html` 末尾之前，并同步更新单文件版。

---

## 3. 页面与路由

| 编号 | 页面 | 路由 |
|---|---|---|
| P01 | 主数据管理 | `#/master` |
| P02 | 采购订单 | `#/purchase/orders` |
| P03 | 采购入库 | `#/purchase/inbound` |
| P04 | 销售订单 | `#/sales/orders` |
| P05 | 销售出库 | `#/sales/outbound` |
| P06 | 库存台账 | `#/inventory/ledger` |
| P07 | 库存流水 | `#/inventory/flows` |
| P08 | 批次库存 | `#/inventory/batches` |
| P09 | 盘点作业 | `#/inventory/counts` |
| P10 | 调整 / 调拨 | `#/inventory/adjustments` |
| P11 | 月结锁账 | `#/inventory/close` |
| P12 | 状态时间线 | `#/audit/timeline` |

路由表在 `app-core.js` 的 `App.routeMap` 与 `App.routeMeta` 中维护；视图函数注册在 `App.views`。

---

## 4. 架构约定

- **唯一数据源**：所有页面只读 `window.DB`（`mock.js`），不各自造数。刷新页面即恢复初始样例。
- **视图层**：`App.views[key]` 返回 HTML 字符串；页面骨架由 `App.pageHead`、`App.kpi`、`App.tabs`、`App.dep` 等公共片段拼装，保证 12 页导航与视觉一致。
- **交互层**：`actions.js` 中 `A["动作名"] = function () {}`，通过 `data-action` 事件委托触发；导航用 `data-nav` + `href="#/..."`。
- **变更层**：`mutations.js` 中 `M.xxx` 负责改数据、加流水、更新状态并弹 toast；所有业务校验（负库存、超订单容差、待检批次不可用、盘点冻结等）集中在此，视图层不写校验。
- **抽屉层**：`App.drawerRenderers[type]` 渲染详情，点击表格行（`tr[data-row]`）打开。
- **弹层**：`App.openModal / App.openDrawer`；点击遮罩关闭，点击内容不关闭（事件委托里判断 `e.target === actionEl`）。

库存口径保持恒等：期初 1960 + 入库 3600 − 出库 850 ± 调整 0 = 期末 4710；冻结 800、可用 3910；批次结存汇总必须等于台账期末数。修改样例数据时需同时满足该恒等式，否则 P06 的“恒等式校验通过”提示会失真。

---

## 5. 口径标注的维护方式

界面上的【Cxx】标注来自《S1 业务口径确认单 v1.0》，当前按建议默认值呈现，尚未签字确认。

1. **口径字典**：`mock.js` 的 `window.CALIBERS`，结构为 `{ C03: { title, default: "...", desc: "...", scope: "..." } }`。新增口径时在此追加条目。
2. **页面级标注**：视图的 `App.pageHead({ deps: ["C13","C14"] })`，会渲染在标题下方的“依赖口径”行。
3. **字段级标注**：在 HTML 片段中插入 `App.dep("C03")`，生成可点击的琥珀色 chip。
4. **点击行为**：chip 调用 `App.openCaliber(code)`，弹窗展示该口径的标题、建议默认值与说明；缺失 code 时回退为通用提示。
5. **全局开关**：顶栏“口径标注”按钮切换 `body.deps-off`，并写入 `localStorage` 的 `s1-deps`（`file://` 下读写已用 try/catch 兜底）。
6. **口径变更流程**：确认单签字后，先改 `CALIBERS` 的 `default/desc`，再调整对应页面上的标注位置与 `mutations.js` 中的校验值（如容差 0.5%、超订单 3%、水分扣重公式），最后同步更新需求说明中的依赖矩阵。

口径 chip 只是呈现层标记，不参与计算；真正的口径参数散落在 `mutations.js` 的校验逻辑中，二者需要人工保持一致。

---

## 6. 单文件版的生成方式

`index-standalone.html` 是构建产物，源码改动后需要重新生成：

1. 复制 `index.html`；
2. 把 `<link rel="stylesheet" href="styles.css">` 替换为 `<style>…styles.css 全文…</style>`；
3. 把 8 个 `<script src="…"></script>` 按原顺序替换为 `<script>…文件全文…</script>`；
4. 确认被内联的内容中不包含 `</script` 或 `</style` 字面量（当前源码均不含）。

---

## 7. 已知限制

- 纯前端演示：数据仅存于内存，刷新即还原；无接口、无鉴权、无持久化。
- 状态流转与校验为演示规则，不能替代后端事务与并发控制。
- 口径按建议默认值呈现，最终以业务确认单签字为准。
- 打印、导出、通知等按钮为占位交互，未接真实能力。
