# -*- coding: utf-8 -*-
"""
visualizer.py - 燃料配比优化可视化模块

功能：
  1. plot_blend_ratios()     - 配比柱状图（按供应商）
  2. plot_blend_radar()      - 混合指标雷达图（对比约束边界）
  3. plot_fuel_comparison()  - 燃料特征对比图（硫分/灰分/热值散点）
  4. plot_cost_breakdown()   - 成本构成饼图
  5. plot_robustness_band()  - 鲁棒性区间图（均值 ± 波动范围 vs 约束线）

依赖：matplotlib（需中文字体支持）
"""
import os
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.patches import FancyBboxPatch
from typing import Dict, List, Optional


# ============================================================
# 字体配置
# ============================================================
def _setup_font():
    """配置中文字体。"""
    font_candidates = [
        "C:/Windows/Fonts/simhei.ttf",
        "C:/Windows/Fonts/msyh.ttc",
        "C:/Windows/Fonts/simsun.ttc",
    ]
    for fp in font_candidates:
        if os.path.exists(fp):
            font_manager.fontManager.addfont(fp)
            prop = font_manager.FontProperties(fname=fp)
            plt.rcParams["font.family"] = prop.get_name()
            plt.rcParams["axes.unicode_minus"] = False
            return prop.get_name()
    plt.rcParams["axes.unicode_minus"] = False
    return None


# ============================================================
# 图1：配比柱状图
# ============================================================
def plot_blend_ratios(result: Dict, save_path: str = "blend_ratios.png"):
    """
    绘制最优配比柱状图。

    参数:
        result: 优化结果字典，包含 'ratios' 键
                ratios: [{name, ratio, type, cost_contribution}, ...]
        save_path: 保存路径
    """
    _setup_font()
    ratios = result.get("ratios", [])
    if not ratios:
        return None

    names = [r["name"] for r in ratios]
    values = [r["ratio"] * 100 for r in ratios]
    types = [r.get("type", "") for r in ratios]

    # 按煤种着色
    color_map = {"高炉喷吹无烟煤": "#2196F3", "高炉喷吹无烟煤 (俄)": "#FF9800", "炼铁喷吹用烟煤": "#4CAF50"}
    colors = [color_map.get(t, "#9E9E9E") for t in types]

    fig, ax = plt.subplots(figsize=(9, 5))
    bars = ax.bar(range(len(names)), values, color=colors, edgecolor="white", linewidth=0.8)

    for bar, val in zip(bars, values):
        ax.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 0.8,
                "%.1f%%" % val, ha="center", va="bottom", fontsize=11, fontweight="bold")

    ax.set_xticks(range(len(names)))
    ax.set_xticklabels(names, rotation=15, ha="right", fontsize=9)
    ax.set_ylabel("配比 (%)", fontsize=11)
    ax.set_title("最优燃料配比方案", fontsize=14, fontweight="bold")
    ax.set_ylim(0, max(values) * 1.25)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.grid(axis="y", alpha=0.3)

    # 图例
    from matplotlib.patches import Patch
    legend_items = [Patch(facecolor=c, label=t) for t, c in color_map.items() if t in types]
    if legend_items:
        ax.legend(handles=legend_items, loc="upper right", fontsize=9)

    plt.tight_layout()
    fig.savefig(save_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    return save_path


# ============================================================
# 图2：混合指标雷达图
# ============================================================
def plot_blend_radar(result: Dict, constraints: Dict, save_path: str = "blend_radar.png"):
    """
    绘制混合指标雷达图，对比混合值与约束边界。

    参数:
        result: 包含 'blend_properties' 键
        constraints: 约束参数字典
        save_path: 保存路径
    """
    _setup_font()
    props = result.get("blend_properties", {})
    if not props:
        return None

    # 指标定义：(键, 约束上限, 标签)
    indicators = [
        ("S", constraints.get("S_max", 0.65), "硫分"),
        ("A", constraints.get("A_max", 12.0), "灰分"),
        ("V", constraints.get("V_max", 28.0), "挥发分"),
        ("Q_eff", constraints.get("Q_min_eff", 24.0) * 1.2, "有效热值"),
        ("EF", 3500.0, "碳排放"),
    ]

    labels = [ind[2] for ind in indicators]
    values = [props.get(ind[0], 0) / ind[1] for ind in indicators]  # 归一化

    n = len(labels)
    angles = np.linspace(0, 2 * np.pi, n, endpoint=False).tolist()
    angles += angles[:1]
    values += values[:1]

    fig, ax = plt.subplots(figsize=(7, 7), subplot_kw=dict(polar=True))
    ax.plot(angles, values, "b-o", linewidth=2, markersize=7)
    ax.fill(angles, values, alpha=0.15, color="steelblue")
    ax.plot(angles, [1.0] * len(angles), "r--", linewidth=1.5, alpha=0.7, label="约束边界")

    ax.set_xticks(angles[:-1])
    ax.set_xticklabels(labels, fontsize=11)
    ax.set_ylim(0, max(max(values) * 1.3, 1.3))
    ax.set_title("混合燃料指标雷达图", fontsize=13, fontweight="bold", pad=20)
    ax.legend(loc="upper right", bbox_to_anchor=(1.25, 1.1), fontsize=10)

    plt.tight_layout()
    fig.savefig(save_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    return save_path


# ============================================================
# 图3：燃料特征对比散点图
# ============================================================
def plot_fuel_comparison(fuels: List[Dict], result: Dict = None, save_path: str = "fuel_comparison.png"):
    """
    绘制所有燃料的特征对比图（硫分 vs 灰分，气泡大小=热值，颜色=煤种）。

    参数:
        fuels: 燃料列表（来自 robust_optimizer）
        result: 优化结果（标注入选燃料）
        save_path: 保存路径
    """
    _setup_font()
    fig, ax = plt.subplots(figsize=(10, 7))

    color_map = {"高炉喷吹无烟煤": "#2196F3", "高炉喷吹无烟煤 (俄)": "#FF9800", "炼铁喷吹用烟煤": "#4CAF50"}
    selected_names = set()
    if result and "ratios" in result:
        selected_names = {r["name"] for r in result["ratios"]}

    for f in fuels:
        c = color_map.get(f["type"], "#9E9E9E")
        size = (f.get("LHV_mj") or 25) * 8
        marker = "o"
        edgecolor = "white"
        lw = 0.5
        if f["name"] in selected_names:
            marker = "*"
            edgecolor = "red"
            lw = 2
            size *= 1.5

        ax.scatter(f["S_mean"], f["A_mean"], s=size, c=c, marker=marker,
                   edgecolors=edgecolor, linewidths=lw, alpha=0.8, zorder=3)
        ax.annotate(f["name"][:6], (f["S_mean"], f["A_mean"]),
                    fontsize=7, ha="center", va="bottom", alpha=0.7)

    ax.set_xlabel("硫分 St,ad (%)", fontsize=11)
    ax.set_ylabel("灰分 Aad (%)", fontsize=11)
    ax.set_title("燃料特征对比（气泡大小 = 热值，红星 = 入选）", fontsize=13, fontweight="bold")
    ax.grid(alpha=0.3)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)

    from matplotlib.patches import Patch
    legend_items = [Patch(facecolor=c, label=t) for t, c in color_map.items()]
    ax.legend(handles=legend_items, loc="upper left", fontsize=9)

    plt.tight_layout()
    fig.savefig(save_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    return save_path


# ============================================================
# 图4：成本构成饼图
# ============================================================
def plot_cost_breakdown(result: Dict, save_path: str = "cost_breakdown.png"):
    """
    绘制成本构成饼图。

    参数:
        result: 包含 'ratios' 键（每项含 cost_contribution）
        save_path: 保存路径
    """
    _setup_font()
    ratios = result.get("ratios", [])
    if not ratios:
        return None

    labels = [r["name"] for r in ratios]
    costs = [r.get("cost_contribution", 0) for r in ratios]
    colors = plt.cm.Set3(np.linspace(0, 1, len(labels)))

    fig, ax = plt.subplots(figsize=(7, 7))
    wedges, texts, autotexts = ax.pie(
        costs, labels=labels, autopct="%.1f%%", colors=colors,
        startangle=90, textprops={"fontsize": 10}
    )
    for t in autotexts:
        t.set_fontsize(9)
        t.set_fontweight("bold")

    total = sum(costs)
    ax.set_title("配比成本构成（总计 %.1f 元/吨）" % total, fontsize=13, fontweight="bold")

    plt.tight_layout()
    fig.savefig(save_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    return save_path


# ============================================================
# 图5：鲁棒性区间图
# ============================================================
def plot_robustness_band(result: Dict, constraints: Dict, save_path: str = "robustness_band.png"):
    """
    绘制鲁棒性区间图：显示各指标的均值、波动范围和约束线。

    参数:
        result: 包含 'robustness' 键
        constraints: 约束参数
        save_path: 保存路径
    """
    _setup_font()
    robust = result.get("robustness", {})
    if not robust:
        return None

    fig, axes = plt.subplots(2, 3, figsize=(12, 8))
    axes = axes.flatten()

    metrics = [
        ("S", "硫分 (%)", constraints.get("S_max", 0.65), "upper"),
        ("A", "灰分 (%)", constraints.get("A_max", 12.0), "upper"),
        ("V", "挥发分 (%)", None, "range"),
        ("Q_eff", "有效热值 (MJ/kg)", constraints.get("Q_min_eff", 24.0), "lower"),
        ("EF", "碳排放 (kg CO2/t)", None, "info"),
    ]

    for idx, (key, label, limit, limit_type) in enumerate(metrics):
        ax = axes[idx]
        data = robust.get(key, {})
        mean_val = data.get("mean", 0)
        lo = data.get("robust_lo", mean_val)
        hi = data.get("robust_hi", mean_val)

        ax.barh(0, hi - lo, left=lo, height=0.4, color="steelblue", alpha=0.5, label="波动区间")
        ax.scatter([mean_val], [0], c="navy", s=100, zorder=5, label="均值")

        if limit is not None:
            color = "red" if limit_type == "upper" else "green"
            ax.axvline(x=limit, color=color, linestyle="--", linewidth=2, label="约束线")

        ax.set_yticks([])
        ax.set_title(label, fontsize=11, fontweight="bold")
        ax.legend(fontsize=8, loc="upper right")
        ax.spines["top"].set_visible(False)
        ax.spines["right"].set_visible(False)
        ax.spines["left"].set_visible(False)

    # 隐藏多余子图
    for idx in range(len(metrics), len(axes)):
        axes[idx].set_visible(False)

    fig.suptitle("鲁棒性区间分析（均值 ± 批次波动 vs 约束）", fontsize=14, fontweight="bold")
    plt.tight_layout()
    fig.savefig(save_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    return save_path


# ============================================================
# 一键生成全部图表
# ============================================================
def generate_all(result: Dict, fuels: List[Dict], constraints: Dict, output_dir: str = "."):
    """
    一键生成全部可视化图表。

    参数:
        result: 优化结果字典
        fuels: 燃料列表
        constraints: 约束参数
        output_dir: 输出目录

    返回:
        list - 生成的文件路径列表
    """
    os.makedirs(output_dir, exist_ok=True)
    generated = []

    p = plot_blend_ratios(result, os.path.join(output_dir, "blend_ratios.png"))
    if p: generated.append(p)

    p = plot_blend_radar(result, constraints, os.path.join(output_dir, "blend_radar.png"))
    if p: generated.append(p)

    p = plot_fuel_comparison(fuels, result, os.path.join(output_dir, "fuel_comparison.png"))
    if p: generated.append(p)

    p = plot_cost_breakdown(result, os.path.join(output_dir, "cost_breakdown.png"))
    if p: generated.append(p)

    p = plot_robustness_band(result, constraints, os.path.join(output_dir, "robustness_band.png"))
    if p: generated.append(p)

    return generated
