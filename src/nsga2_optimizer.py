# -*- coding: utf-8 -*-
"""
nsga2_optimizer.py - NSGA-II 双目标优化（纯NumPy实现）

目标：
  f1: 最小化混合燃料总成本（元/吨）
  f2: 最小化碳排放因子（kg CO2/吨）

约束（鲁棒）：
  硫分(p90) <= 0.65%, 灰分(mean+sigma) <= 12%, 挥发分 in [8%, 28%],
  有效热值(mean-sigma) >= 24.05 MJ/kg, sum(x)=1, 0<=xi<=0.6

说明：
  因目标机器CPU不支持X86_V2指令集，pymoo/scipy编译扩展触发Illegal Instruction，
  故使用纯NumPy实现NSGA-II全部算子（快速非支配排序、拥挤距离、SBX交叉、多项式变异）。

依赖：numpy < 2.0, matplotlib（可视化）
"""
import os
import sys
import json
import numpy as np

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


# ============================================================
# NSGA-II 核心算子（纯NumPy）
# ============================================================

def fast_non_dominated_sort(F):
    """快速非支配排序，返回分层索引列表"""
    n = len(F)
    S = [[] for _ in range(n)]  # 每个解支配的解集
    nd = np.zeros(n, dtype=int)  # 被支配计数
    fronts = [[]]

    for p in range(n):
        for q in range(n):
            if p == q:
                continue
            if dominates(F[p], F[q]):
                S[p].append(q)
            elif dominates(F[q], F[p]):
                nd[p] += 1
        if nd[p] == 0:
            fronts[0].append(p)

    i = 0
    while i < len(fronts) and fronts[i]:
        next_front = []
        for p in fronts[i]:
            for q in S[p]:
                nd[q] -= 1
                if nd[q] == 0:
                    next_front.append(q)
        i += 1
        if next_front:
            fronts.append(next_front)

    return fronts


def dominates(a, b):
    """a是否支配b（所有目标<=且至少一个<）"""
    return np.all(a <= b) and np.any(a < b)


def crowding_distance(F, indices):
    """计算拥挤距离"""
    n = len(indices)
    if n <= 2:
        return np.full(n, np.inf)

    dist = np.zeros(n)
    n_obj = F.shape[1]

    for m in range(n_obj):
        sorted_idx = np.argsort(F[indices, m])
        dist[sorted_idx[0]] = np.inf
        dist[sorted_idx[-1]] = np.inf
        f_range = F[indices[sorted_idx[-1]], m] - F[indices[sorted_idx[0]], m]
        if f_range == 0:
            continue
        for i in range(1, n - 1):
            dist[sorted_idx[i]] += (F[indices[sorted_idx[i + 1]], m] -
                                    F[indices[sorted_idx[i - 1]], m]) / f_range
    return dist


def tournament_selection(pop_F, pop_G, pop_size):
    """二元锦标赛选择（考虑约束支配）"""
    n = len(pop_F)
    selected = []
    for _ in range(pop_size):
        i, j = np.random.randint(0, n, 2)
        if constrained_dominates(pop_F[i], pop_G[i], pop_F[j], pop_G[j]):
            selected.append(i)
        else:
            selected.append(j)
    return np.array(selected)


def constrained_dominates(F_a, G_a, F_b, G_b):
    """约束支配：可行解优先，不可行解比较违反程度"""
    viol_a = max(0, np.sum(np.maximum(G_a, 0)))
    viol_b = max(0, np.sum(np.maximum(G_b, 0)))

    if viol_a == 0 and viol_b > 0:
        return True
    if viol_a > 0 and viol_b == 0:
        return False
    if viol_a > 0 and viol_b > 0:
        return viol_a < viol_b
    # 两者都可行，用普通支配
    return dominates(F_a, F_b)


def sbx_crossover(parent1, parent2, eta=15, prob=0.9):
    """SBX模拟二进制交叉"""
    child1 = parent1.copy()
    child2 = parent2.copy()

    for i in range(len(parent1)):
        if np.random.rand() < prob:
            if abs(parent1[i] - parent2[i]) > 1e-14:
                if parent1[i] < parent2[i]:
                    y1, y2 = parent1[i], parent2[i]
                else:
                    y1, y2 = parent2[i], parent1[i]

                u = np.random.rand()
                if u <= 0.5:
                    beta = (2 * u) ** (1.0 / (eta + 1))
                else:
                    beta = (1.0 / (2 * (1 - u))) ** (1.0 / (eta + 1))

                c1 = 0.5 * ((1 + beta) * y1 + (1 - beta) * y2)
                c2 = 0.5 * ((1 - beta) * y1 + (1 + beta) * y2)

                child1[i] = np.clip(c1, 0, 0.6)
                child2[i] = np.clip(c2, 0, 0.6)
    return child1, child2


def polynomial_mutation(x, eta=20, prob=None):
    """多项式变异"""
    if prob is None:
        prob = 1.0 / len(x)
    mutant = x.copy()
    for i in range(len(x)):
        if np.random.rand() < prob:
            u = np.random.rand()
            if u < 0.5:
                delta = (2 * u) ** (1.0 / (eta + 1)) - 1
            else:
                delta = 1 - (2 * (1 - u)) ** (1.0 / (eta + 1))
            # 边界 [0, 0.6]
            if delta >= 0:
                mutant[i] = x[i] + delta * (0.6 - x[i])
            else:
                mutant[i] = x[i] + delta * (x[i] - 0)
            mutant[i] = np.clip(mutant[i], 0, 0.6)
    return mutant


def repair_sum(x):
    """修复配比：确保 sum=1 且 0<=xi<=0.6（迭代投影法）"""
    n = len(x)
    x = np.clip(x, 0, 0.6)
    for _ in range(50):  # 迭代收敛
        s = np.sum(x)
        if abs(s - 1.0) < 1e-8:
            break
        if s < 1e-10:
            x = np.full(n, 1.0 / n)
            break
        # 按比例缩放，但尊重边界
        diff = 1.0 - s
        if diff > 0:
            # 需要增加，只增加未达上限的
            room = 0.6 - x
            total_room = np.sum(room)
            if total_room > 1e-10:
                x = x + diff * (room / total_room)
        else:
            # 需要减少，只减少大于0的
            total_val = np.sum(x)
            if total_val > 1e-10:
                x = x + diff * (x / total_val)
        x = np.clip(x, 0, 0.6)
    # 最终强制归一化
    s = np.sum(x)
    if s > 0:
        x = x / s
    return np.clip(x, 0, 0.6)


# ============================================================
# 问题评估
# ============================================================

class FuelBlendProblem:
    """双目标燃料配比问题"""

    def __init__(self, fuels, constraints, k_robust=1.0):
        self.n_var = len(fuels)
        self.fuels = fuels
        self.k = k_robust

        self.prices = np.array([f['price'] for f in fuels])
        self.efs = np.array([f['EF'] for f in fuels])
        self.s_p90 = np.array([f['S_p90'] for f in fuels])
        self.a_robust = np.array([f['A_mean'] + k_robust * f['A_std'] for f in fuels])
        self.v_p10 = np.array([f['V_p10'] for f in fuels])
        self.v_p90 = np.array([f['V_p90'] for f in fuels])
        self.q_robust = np.array([f['Q_eff_robust'] for f in fuels])

        self.c = constraints

    def evaluate(self, X):
        """评估种群，返回 F(n,2) 和 G(n,7)"""
        n = len(X)
        F = np.zeros((n, 2))
        G = np.zeros((n, 7))
        tol = 1e-4  # 浮点容差

        for i in range(n):
            x = X[i]
            F[i, 0] = np.dot(self.prices, x)
            F[i, 1] = np.dot(self.efs, x)

            G[i, 0] = np.dot(self.s_p90, x) - self.c['S_max'] - tol
            G[i, 1] = np.dot(self.a_robust, x) - self.c['A_max'] - tol
            G[i, 2] = self.c['V_min'] - np.dot(self.v_p10, x) - tol
            G[i, 3] = np.dot(self.v_p90, x) - self.c['V_max'] - tol
            G[i, 4] = self.c['Q_min_eff'] - np.dot(self.q_robust, x) - tol
            G[i, 5] = np.sum(x) - 1.0 - 0.02
            G[i, 6] = 1.0 - 0.02 - np.sum(x)

        return F, G


# ============================================================
# NSGA-II 主循环
# ============================================================

def solve_nsga2(fuels, constraints, k_robust=1.0,
                pop_size=200, n_gen=300, seed=42, verbose=True,
                lp_solution=None):
    """
    纯NumPy NSGA-II 求解（罚函数约束处理）

    参数：
      lp_solution: 可选，LP单目标最优解向量（用于初始化种子）

    返回：
      dict: pareto_F, pareto_X, knee_idx, knee_solution 等
    """
    np.random.seed(seed)
    problem = FuelBlendProblem(fuels, constraints, k_robust)
    n_var = problem.n_var

    # ---- 智能初始化 ----
    pop = np.zeros((pop_size, n_var))

    # 策略1：LP解及其扰动（40%）
    n_seed = int(pop_size * 0.4)
    if lp_solution is not None:
        lp_vec = np.array(lp_solution, dtype=float)
        lp_vec = repair_sum(lp_vec)
        pop[0] = lp_vec.copy()
        for i in range(1, n_seed):
            # 小幅扰动LP解
            noise = np.random.randn(n_var) * 0.05
            candidate = lp_vec + noise
            pop[i] = repair_sum(candidate)
    else:
        n_seed = 0

    # 策略2：偏向约束友好燃料的Dirichlet采样（40%）
    n_biased = int(pop_size * 0.4)
    score = np.zeros(n_var)
    for i in range(n_var):
        score[i] = max(0, constraints['S_max'] - fuels[i]['S_p90']) + \
                   max(0, constraints['A_max'] - (fuels[i]['A_mean'] + k_robust * fuels[i]['A_std'])) + \
                   max(0, fuels[i]['Q_eff_robust'] - constraints['Q_min_eff'])
    score = np.maximum(score, 0.01)
    prob_weights = score / score.sum()

    for i in range(n_seed, n_seed + n_biased):
        alpha = prob_weights * 3.0
        raw = np.random.dirichlet(alpha)
        pop[i] = repair_sum(raw)

    # 策略3：纯随机（20%）
    for i in range(n_seed + n_biased, pop_size):
        raw = np.random.rand(n_var)
        pop[i] = repair_sum(raw)

    F, G = problem.evaluate(pop)

    if verbose:
        print('\n  NSGA-II 进化中 (pop=%d, gen=%d)...' % (pop_size, n_gen))
        feas0 = np.sum(np.all(G <= 0, axis=1))
        print('    初始可行解: %d/%d' % (feas0, pop_size))

    # 罚函数系数
    PENALTY = 1000.0

    for gen in range(n_gen):
        # 计算罚函数后的目标（用于选择压力）
        viol = np.sum(np.maximum(G, 0), axis=1)
        F_pen = F.copy()
        F_pen[:, 0] += PENALTY * viol
        F_pen[:, 1] += PENALTY * viol

        # 选择（基于罚函数目标的锦标赛）
        sel_idx = np.zeros(pop_size, dtype=int)
        for k in range(pop_size):
            i, j = np.random.randint(0, pop_size, 2)
            # 约束支配：可行优先，否则比违反程度，再比目标
            if viol[i] == 0 and viol[j] > 0:
                sel_idx[k] = i
            elif viol[i] > 0 and viol[j] == 0:
                sel_idx[k] = j
            elif viol[i] > 0 and viol[j] > 0:
                sel_idx[k] = i if viol[i] < viol[j] else j
            else:
                # 都可行，用目标支配
                if dominates(F[i], F[j]):
                    sel_idx[k] = i
                elif dominates(F[j], F[i]):
                    sel_idx[k] = j
                else:
                    sel_idx[k] = i if np.random.rand() < 0.5 else j

        parents = pop[sel_idx]

        # 交叉 + 变异
        offspring = np.zeros_like(parents)
        for i in range(0, pop_size, 2):
            p1, p2 = parents[i], parents[min(i + 1, pop_size - 1)]
            c1, c2 = sbx_crossover(p1, p2, eta=10, prob=0.9)
            c1 = polynomial_mutation(c1, eta=15, prob=2.0/n_var)
            c2 = polynomial_mutation(c2, eta=15, prob=2.0/n_var)
            c1 = repair_sum(c1)
            c2 = repair_sum(c2)
            offspring[i] = c1
            offspring[min(i + 1, pop_size - 1)] = c2

        F_off, G_off = problem.evaluate(offspring)

        # 合并父代+子代
        combined_X = np.vstack([pop, offspring])
        combined_F = np.vstack([F, F_off])
        combined_G = np.vstack([G, G_off])
        combined_viol = np.sum(np.maximum(combined_G, 0), axis=1)

        # 环境选择：可行解优先 + 非支配排序 + 拥挤距离
        n_combined = len(combined_X)
        feas_mask = combined_viol == 0
        feas_idx = np.where(feas_mask)[0]
        infeas_idx = np.where(~feas_mask)[0]

        new_pop_idx = []

        if len(feas_idx) > 0:
            # 对可行解做非支配排序
            feas_F = combined_F[feas_idx]
            fronts = fast_non_dominated_sort(feas_F)
            for front in fronts:
                actual_idx = [feas_idx[f] for f in front]
                if len(new_pop_idx) + len(actual_idx) <= pop_size:
                    new_pop_idx.extend(actual_idx)
                else:
                    remaining = pop_size - len(new_pop_idx)
                    front_F = combined_F[actual_idx]
                    dist = crowding_distance(front_F, list(range(len(actual_idx))))
                    sorted_by_dist = np.argsort(-dist)
                    for di in sorted_by_dist[:remaining]:
                        new_pop_idx.append(actual_idx[di])
                    break

        # 如果可行解不够，用违反程度最小的不可行解补充
        if len(new_pop_idx) < pop_size and len(infeas_idx) > 0:
            remaining = pop_size - len(new_pop_idx)
            infeas_viol = combined_viol[infeas_idx]
            sorted_infeas = infeas_idx[np.argsort(infeas_viol)]
            for idx in sorted_infeas[:remaining]:
                new_pop_idx.append(idx)

        new_pop_idx = np.array(new_pop_idx[:pop_size])
        pop = combined_X[new_pop_idx]
        F = combined_F[new_pop_idx]
        G = combined_G[new_pop_idx]

        if verbose and (gen + 1) % 50 == 0:
            feasible = np.all(G <= 0, axis=1)
            n_feas = np.sum(feasible)
            if n_feas > 0:
                feas_F = F[feasible]
                print('    Gen %3d | 可行解: %d | 成本: %.1f~%.1f | 碳排放: %.0f~%.0f' % (
                    gen + 1, n_feas,
                    feas_F[:, 0].min(), feas_F[:, 0].max(),
                    feas_F[:, 1].min(), feas_F[:, 1].max()))
            else:
                min_viol = np.min(np.sum(np.maximum(G, 0), axis=1))
                print('    Gen %3d | 可行解: 0 | 最小违反: %.4f' % (gen + 1, min_viol))

    # 提取帕累托前沿（仅可行解）
    feasible = np.all(G <= 0, axis=1)
    if np.sum(feasible) == 0:
        if verbose:
            print('  [WARN] 未找到严格可行解，取违反最小的解')
        # 取违反程度最小的前N个
        viol_final = np.sum(np.maximum(G, 0), axis=1)
        top_idx = np.argsort(viol_final)[:20]
        feas_X = pop[top_idx]
        feas_F = F[top_idx]
    else:
        feas_X = pop[feasible]
        feas_F = F[feasible]

    # 从可行解中提取非支配集
    fronts_feas = fast_non_dominated_sort(feas_F)
    pareto_idx = fronts_feas[0]
    pareto_F = feas_F[pareto_idx]
    pareto_X = feas_X[pareto_idx]

    # 按成本排序
    sort_idx = np.argsort(pareto_F[:, 0])
    pareto_F = pareto_F[sort_idx]
    pareto_X = pareto_X[sort_idx]

    # 膝盖点（归一化后距理想点最近）
    f_min = pareto_F.min(axis=0)
    f_max = pareto_F.max(axis=0)
    f_range = f_max - f_min
    f_range[f_range == 0] = 1.0
    F_norm = (pareto_F - f_min) / f_range
    dist_to_ideal = np.sqrt(np.sum(F_norm ** 2, axis=1))
    knee_idx = int(np.argmin(dist_to_ideal))

    # 膝盖点配比
    knee_x = pareto_X[knee_idx]
    knee_solution = []
    for i, xi in enumerate(knee_x):
        if xi > 0.005:
            knee_solution.append({
                'name': fuels[i]['name'],
                'ratio': float(xi),
                'cost_contribution': float(fuels[i]['price'] * xi),
                'emission_contribution': float(fuels[i]['EF'] * xi),
            })

    if verbose:
        print('\n' + '=' * 70)
        print('  NSGA-II 双目标优化结果')
        print('=' * 70)
        print('  帕累托前沿解数量: %d' % len(pareto_F))
        print('  成本范围: %.1f ~ %.1f 元/吨' % (pareto_F[:, 0].min(), pareto_F[:, 0].max()))
        print('  碳排放范围: %.0f ~ %.0f kg CO2/吨' % (pareto_F[:, 1].min(), pareto_F[:, 1].max()))
        print('\n  膝盖点推荐方案（成本-碳排放最佳折中）:')
        print('    成本: %.1f 元/吨' % pareto_F[knee_idx, 0])
        print('    碳排放: %.0f kg CO2/吨' % pareto_F[knee_idx, 1])
        print('    配比:')
        for s in knee_solution:
            print('      %-14s %6.2f%%' % (s['name'], s['ratio'] * 100))

    return {
        'pareto_F': pareto_F.tolist(),
        'pareto_X': pareto_X.tolist(),
        'knee_idx': knee_idx,
        'knee_cost': float(pareto_F[knee_idx, 0]),
        'knee_emission': float(pareto_F[knee_idx, 1]),
        'knee_solution': knee_solution,
        'cost_range': [float(pareto_F[:, 0].min()), float(pareto_F[:, 0].max())],
        'emission_range': [float(pareto_F[:, 1].min()), float(pareto_F[:, 1].max())],
        'n_pareto': len(pareto_F),
        'n_feasible': int(np.sum(feasible)),
    }


# ============================================================
# 帕累托前沿可视化
# ============================================================

def plot_pareto_front(result, lp_point=None, output_path=None):
    """绘制帕累托前沿 + 膝盖点 + LP对比"""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib import font_manager

    font_candidates = [
        "C:/Windows/Fonts/simhei.ttf",
        "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc",
    ]
    for fp in font_candidates:
        if os.path.exists(fp):
            font_manager.fontManager.addfont(fp)
            prop = font_manager.FontProperties(fname=fp)
            plt.rcParams['font.sans-serif'] = [prop.get_name()]
            break
    plt.rcParams['axes.unicode_minus'] = False

    F = np.array(result['pareto_F'])
    knee_idx = result['knee_idx']

    fig, ax = plt.subplots(1, 1, figsize=(9, 6))

    ax.scatter(F[:, 0], F[:, 1], c='steelblue', s=35, alpha=0.7,
               label='Pareto Front (%d solutions)' % len(F), zorder=2)

    ax.scatter(F[knee_idx, 0], F[knee_idx, 1], c='red', s=200,
               marker='*', zorder=3, label='Knee Point')
    ax.annotate('Knee: %.0f yuan, %.0f CO2' % (F[knee_idx, 0], F[knee_idx, 1]),
                xy=(F[knee_idx, 0], F[knee_idx, 1]),
                xytext=(15, 15), textcoords='offset points',
                fontsize=9, color='red',
                arrowprops=dict(arrowstyle='->', color='red', lw=1.2))

    if lp_point:
        ax.scatter(lp_point[0], lp_point[1], c='green', s=130,
                   marker='D', zorder=3, label='LP Single-Obj (min cost)')
        ax.annotate('LP: %.0f yuan, %.0f CO2' % (lp_point[0], lp_point[1]),
                    xy=(lp_point[0], lp_point[1]),
                    xytext=(15, -20), textcoords='offset points',
                    fontsize=9, color='green',
                    arrowprops=dict(arrowstyle='->', color='green', lw=1.2))

    ax.set_xlabel('Total Cost (yuan/ton)', fontsize=11)
    ax.set_ylabel('Carbon Emission (kg CO2/ton)', fontsize=11)
    ax.set_title('NSGA-II Pareto Front: Cost vs Carbon Emission', fontsize=13)
    ax.legend(fontsize=10, loc='upper left')
    ax.grid(True, alpha=0.3)

    plt.tight_layout()
    if output_path:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        plt.savefig(output_path, dpi=150, bbox_inches='tight')
        print('  [OK] Pareto front: %s' % output_path)
    plt.close()


# ============================================================
# 独立运行入口
# ============================================================

if __name__ == '__main__':
    import argparse

    PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    DEFAULT_WORK_DIR = PROJECT_ROOT
    parser = argparse.ArgumentParser(description="NSGA-II 双目标燃料配比优化")
    parser.add_argument("--workdir", default=DEFAULT_WORK_DIR)
    parser.add_argument("--data", default=os.path.join(PROJECT_ROOT, "data", "fuel_profiles.json"))
    parser.add_argument("--pop", type=int, default=200, help="种群大小")
    parser.add_argument("--gen", type=int, default=300, help="迭代代数")
    parser.add_argument("--no-plot", action="store_true")
    args = parser.parse_args()

    # 加载数据
    with open(args.data, 'r', encoding='utf-8') as f:
        profiles = json.load(f)

    # 数据预处理（与 robust_optimizer.py 一致）
    KCAL_TO_MJ = 1.0 / 238.846
    fuels = []
    for p in profiles:
        lhv_mj = p['LHV_mean_kcal'] * KCAL_TO_MJ if p['LHV_mean_kcal'] else None
        lhv_std_mj = p['LHV_std_kcal'] * KCAL_TO_MJ if p['LHV_std_kcal'] else 0
        C_est = p['FC_mean'] + 0.6 * p['V_mean']
        if p['V_mean'] < 12:
            E_est = 0.90 - 0.002 * p['A_mean']
        elif p['V_mean'] < 20:
            E_est = 0.85 - 0.003 * p['A_mean']
        else:
            E_est = 0.78 - 0.003 * p['A_mean']
        E_est = max(0.60, min(0.95, E_est))
        Q_eff = lhv_mj * E_est if lhv_mj else 24.0
        EF = C_est / 100.0 * (44.0 / 12.0) * 1000.0
        if '俄' in p['type']:
            price_est = 950 + (p['LHV_mean_kcal'] - 6000) * 0.15 if p['LHV_mean_kcal'] else 950
        elif '烟煤' in p['type']:
            price_est = 850 + (p['LHV_mean_kcal'] - 5500) * 0.12 if p['LHV_mean_kcal'] else 850
        else:
            price_est = 1050 + (p['LHV_mean_kcal'] - 6500) * 0.15 if p['LHV_mean_kcal'] else 1050

        Q_eff_robust = (lhv_mj - 1.0 * lhv_std_mj) * E_est if (lhv_mj and lhv_std_mj > 0) else Q_eff

        fuels.append({
            'name': p['supplier'][:6] + '(' + p['type'][:4] + ')',
            'type': p['type'],
            'supplier': p['supplier'],
            'S_p90': p['S_p90'],
            'A_mean': p['A_mean'], 'A_std': p['A_std'],
            'V_p10': p['V_p10'], 'V_p90': p['V_p90'],
            'Q_eff_robust': Q_eff_robust,
            'EF': EF,
            'price': price_est,
        })

    constraints = {
        'S_max': 0.65,
        'A_max': 12.0,
        'V_min': 8.0,
        'V_max': 28.0,
        'Q_min_eff': 24.05,
    }

    print('=' * 70)
    print('  NSGA-II 双目标优化（成本 + 碳排放）- 纯NumPy实现')
    print('  燃料数: %d | 种群: %d | 代数: %d' % (len(fuels), args.pop, args.gen))
    print('=' * 70)

    # 加载LP解作为种子
    lp_solution = None
    lp_path = os.path.join(args.workdir, "results", "optimization_result.json")
    if os.path.exists(lp_path):
        with open(lp_path, 'r', encoding='utf-8') as f:
            lp_res = json.load(f)
        lp_ratios = lp_res.get('ratios', {})
        lp_solution = [0.0] * len(fuels)
        matched = set()
        for name, ratio in lp_ratios.items():
            for i, fuel in enumerate(fuels):
                if fuel['name'] == name and i not in matched:
                    lp_solution[i] = ratio
                    matched.add(i)
                    break
        print('  已加载LP种子解: %s' % {k: '%.2f%%' % (v*100) for k, v in lp_ratios.items()})

    result = solve_nsga2(fuels, constraints, pop_size=args.pop, n_gen=args.gen,
                         lp_solution=lp_solution)

    if result:
        # 保存结果
        results_dir = os.path.join(args.workdir, "results")
        os.makedirs(results_dir, exist_ok=True)
        out_path = os.path.join(results_dir, "nsga2_result.json")
        with open(out_path, 'w', encoding='utf-8') as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        print('\n  结果已保存: %s' % out_path)

        # 可视化
        if not args.no_plot:
            chart_path = os.path.join(args.workdir, "charts", "pareto_front.png")
            lp_point = None
            lp_res_path = os.path.join(results_dir, "optimization_result.json")
            if os.path.exists(lp_res_path):
                with open(lp_res_path, 'r', encoding='utf-8') as f:
                    lp_res = json.load(f)
                lp_point = (lp_res['total_cost'], lp_res['total_emission'])
            plot_pareto_front(result, lp_point=lp_point, output_path=chart_path)
    else:
        print('  优化失败，请检查约束是否过紧')
