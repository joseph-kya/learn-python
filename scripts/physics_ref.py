"""Independent recomputation of every physics twin's answers with SymPy (CPython).

Reads the TypeScript verifier's draws from stdin: [{id, seed, p, answers, options}], where answers[i] is a list of
numbers (number/vector parts), an expression string (expr parts), [index] (choice parts) or null (self-check).

Each twin is re-derived here once, symbolically, from its equations of motion (sympy.solve, diff, integrate,
numerical integration for the speed-dependent drag in twin 12) with its parameters as symbols, not from the TypeScript closed forms. The derived formulas are lambdified and
evaluated at every draw's parameters. Where an equation has several roots, all are derived and the physical one
(positive time, the landing after launch) is picked numerically per draw.
The Giancoli Practice sheets (g01-t01 … g05-t14) are re-derived the same way, each from its own equations.
Prints {"mismatches": [...], "checked": n, "twins": k}.
"""

import functools
import json
import math
import random
import re
import sys

import sympy as sp

G = sp.Rational(981, 100)
g_ = 9.81
t = sp.Symbol("t", positive=True)
tau_ = sp.Symbol("tau_", positive=True)


def S(names):
    return sp.symbols(names, positive=True)


def lam(args, expr):
    return sp.lambdify(args, expr, "math")


def roots_lam(args, eq, var):
    """All roots of eq = 0 in var, as lambdified functions of args."""
    return [sp.lambdify(args, r, "cmath") for r in sp.solve(eq, var)]


def first_positive(fns, *vals):
    out = []
    for f in fns:
        try:
            r = complex(f(*vals))
        except (ValueError, ZeroDivisionError):
            continue
        if abs(r.imag) < 1e-9 and r.real > 1e-9:
            out.append(r.real)
    return min(out)


def ang(y, x_):
    return math.degrees(math.atan2(y, x_))


# ---------------------------------------------------------------- derivations (once per twin)


@functools.cache
def d01():
    v0, a0 = S("v0 a0")
    xt = v0 * t - a0 * t**2 / 2
    vt = sp.diff(xt, t)
    t1 = sp.solve(sp.Eq(vt, 0), t)[0]
    xmax = sp.simplify(xt.subs(t, t1))
    t2 = [r for r in sp.solve(xt, t) if r != 0][0]
    v2 = sp.simplify(vt.subs(t, t2))
    return str(xmax), str(t1), str(t2), str(v2), lam((v0, a0), xmax)


def t01(p):
    xmax, t1, t2, v2, f = d01()
    return [xmax, t1, t2, v2, [f(p["v0"], p["a0"])]]


@functools.cache
def d02():
    L, vt, vc = S("L vt vc")
    tt = sp.solve(sp.Eq(vt * t, vc / sp.Rational(36, 10) * t + L), t)[0]  # the train's front gains L on the car
    return lam((L, vt, vc), tt), lam((L, vt, vc), vt * tt)


def t02(p):
    ft, fs = d02()
    a = (p["L"], p["vt"], p["vc"])
    return [[ft(*a)], [fs(*a)]]


def t03(p):
    k, vv, c = sp.nsimplify(p["k"]), sp.nsimplify(p["v"]), sp.nsimplify(p["c"])
    v1 = sp.diff(k * t**2, t)
    s2 = vv * t - c
    return [str(v1), [float(sp.diff(v1, t))], [float(sp.diff(s2, t))], [float(sp.diff(s2, t, 2))], None]


@functools.cache
def d04():
    vt = sp.integrate(G, (tau_, 0, t))
    dt = sp.integrate(vt.subs(t, tau_), (tau_, 0, t))
    return lam((t,), vt), lam((t,), dt)


def t04(p):
    fv, fd = d04()
    return [[fv(p["T"])], [fd(p["T"])], None]


@functools.cache
def d05():
    v0, H = S("v0 H")
    y = v0 * t - G * t**2 / 2
    ttop = sp.solve(sp.diff(y, t), t)[0]
    return lam((v0, H), y.subs(t, ttop)), roots_lam((v0, H), y + H, t)


def t05(p):
    fy, land = d05()
    ymax = fy(p["v0"], p["H"])
    return [[ymax], [first_positive(land, p["v0"], p["H"])], [2 * ymax + p["H"]]]


@functools.cache
def d06():
    hh, d = S("h d")
    a = sp.Symbol("a", real=True)
    v1sq = 2 * G * hh  # time-free law for the fall (axis down)
    return lam((hh, d), sp.solve(sp.Eq(0, v1sq + 2 * a * d), a)[0])


def t06(p):
    acc = d06()(p["h"], p["d"])
    return [[abs(acc)], has("upwards" if acc < 0 else "downwards")]


@functools.cache
def d07():
    D, ta, v, hh = S("D ta v h")
    v1 = sp.solve(sp.Eq(D, v * ta + G * ta**2 / 2), v)[0]
    return lam((D, ta), sp.solve(sp.Eq(v1**2, 2 * G * hh), hh)[0])


def t07(p):
    return [[d07()(p["D"], p["tau"] / 1000)]]


@functools.cache
def d08():
    H = sp.Symbol("H", positive=True)
    y = -G * t**2 / 2
    return roots_lam((H,), y + H, t), lam((t,), y), lam((t,), sp.diff(y, t))


def t08(p):
    land, fy, fv = d08()
    tf = first_positive(land, p["H"])
    return [[tf], [fy(s) for s in (1, 2, 3)], [abs(fv(tf))], [abs(fv(s)) for s in (1, 2, 3)], has("weightless")]


@functools.cache
def d09():
    x0, v = S("x0 v")
    xt = x0 - v * t
    vt = sp.diff(xt, t)
    return lam((x0, v), vt), lam((x0, v), sp.diff(vt, t)), lam((x0, v, t), xt), roots_lam((x0, v), xt, t)


def t09(p):
    fv, fa, fx, zero = d09()
    a = (p["x0"], p["v"])
    return [[fv(*a)], [fa(*a)], [fx(*a, 0)], [fx(*a, p["td"])], [first_positive(zero, *a)]]


@functools.cache
def d10():
    A, B, C = S("A B C")
    return lam((A, B, C, t), sp.diff(A + B * t - C * t**3, t))


def t10(p):
    return [[d10()(p["A"], p["B"], p["C"], p["T"])], has("changes continuously")]


@functools.cache
def d11():
    a, b, c, d, e, ff = S("a b c d e ff")
    X = a + b * t - c * t**2
    Y = d - e * t + ff * t**2
    args = (a, b, c, d, e, ff, t)
    return [(lam(args, sp.diff(X, t, k)), lam(args, sp.diff(Y, t, k))) for k in range(3)]


def t11(p):
    out = []
    for fx, fy in d11():
        a = (p["a"], p["b"], p["c"], p["d"], p["e"], p["ff"], p["T"])
        cx, cy = fx(*a), fy(*a)
        out.append([cx, cy, math.hypot(cx, cy), ang(cy, cx)])
    return out


@functools.cache
def d12():
    k, v = S("k v")
    vterm = sp.solve(sp.Eq(G * (1 - k * v**2), 0), v)[0]
    return lam((k, v), G * (1 - k * v**2)), lam((k,), vterm)


def t12(p):
    """v(T) by numerical integration of dv/dt = a(v) (RK4, dt = 1 ms): independent of the closed form tanh law."""
    acc, fterm = d12()
    k = p["k"] * 1e-4
    n = int(round(p["T"] / 1e-3))
    dt = p["T"] / n
    vv = 0.0
    for _ in range(n):
        k1 = acc(k, vv)
        k2 = acc(k, vv + dt * k1 / 2)
        k3 = acc(k, vv + dt * k2 / 2)
        k4 = acc(k, vv + dt * k3)
        vv += dt * (k1 + 2 * k2 + 2 * k3 + k4) / 6
    return [[vv], [fterm(k)]]


def t13(p):
    A, B, C, D = (sp.nsimplify(p[k]) for k in "ABCD")
    x21 = sp.expand((C + D * t**2) - (A + B * t))
    v21 = sp.diff(x21, t)
    over = min(float(r) for r in sp.solve(x21, t) if r.is_real and r > 0)
    return [str(x21), str(v21), [float(sp.diff(v21, t))], [over], has("overtakes")]


@functools.cache
def d14():
    v, th, vr = S("v th vr")
    # seen from the car the rain moves (-v, -vr); its angle with the horizontal is th
    return lam((v, th), sp.solve(sp.Eq(sp.tan(th), vr / v), vr)[0])


def t14(p):
    return [[0, -d14()(p["v"], math.radians(p["th"]))]]


@functools.cache
def d15():
    vpw, wy = S("vpw wy")
    px, py = sp.symbols("px py", real=True)
    sols = sp.solve([sp.Eq(py + wy, 0), sp.Eq(px**2 + py**2, vpw**2)], [px, py], dict=True)
    return [(lam((vpw, wy), s[px]), lam((vpw, wy), s[py])) for s in sols]


def t15(p):
    wx = p["vw"] * math.sin(math.radians(p["phi"]))
    wy = p["vw"] * math.cos(math.radians(p["phi"]))
    for fx, fy in d15():
        px, py = fx(p["vpw"], wy), fy(p["vpw"], wy)
        if px > 0:
            return [None, [px + wx], [math.degrees(math.atan2(-py, px))], has("magnitude of velocity")]
    raise ValueError("no eastward solution")


@functools.cache
def d16():
    v0, al = S("v0 al")
    vx, vy = v0 * sp.cos(al), v0 * sp.sin(al)
    y = vy * t - G * t**2 / 2
    ttop = sp.solve(sp.diff(y, t), t)[0]
    land = [r for r in sp.solve(y, t) if r != 0][0]
    vyt = sp.diff(y, t)
    args = (v0, al)
    return lam(args, y.subs(t, ttop)), lam(args, land), lam(args, vx * land), lam(args + (t,), sp.sqrt(vx**2 + vyt**2)), lam(args + (t,), sp.atan2(vyt, vx))


def t16(p):
    fh, ft, fr, fs, fphi = d16()
    a = (p["v0"], p["al"])
    return [[fh(*a)], [ft(*a)], [fr(*a)], [fs(*a, p["t1"]), fphi(*a, p["t1"])]]


@functools.cache
def d17():
    v0, alpha, g, x = S("v0 alpha g x")
    X = v0 * sp.cos(alpha) * t
    Y = v0 * sp.sin(alpha) * t - g * t**2 / 2
    path = sp.simplify(Y.subs(t, sp.solve(sp.Eq(X, x), t)[0]))
    theta = sp.atan(sp.diff(Y, t) / sp.diff(X, t))
    tf = [r for r in sp.solve(Y, t) if r != 0][0]
    rng = sp.simplify(X.subs(t, tf))
    best = [b for b in sp.solve(sp.diff(rng, alpha), alpha) if 0 < float(b) < float(sp.pi / 2)][0]
    return str(path), str(theta), str(rng), math.degrees(float(best)), lam((v0, alpha, g), rng)


def t17(p):
    path, theta, rng, best, f = d17()
    return [path, theta, rng, [best], [f(p["v0"], math.radians(p["a"]), g_)]]


TRIPLES = [(5, 12, 13), (8, 15, 17), (7, 24, 25), (20, 21, 29), (9, 40, 41)]


@functools.cache
def d18():
    v, s, c, m = S("v s c m")  # m = slope rise/run
    X = -v * s * t
    Y = v * c * t - G * t**2 / 2
    land = [r for r in sp.solve(Y - m * X, t) if r != 0][0]
    return lam((v, s, c, m), sp.sqrt(X.subs(t, land) ** 2 + Y.subs(t, land) ** 2))


def t18(p):
    ra, rb, rc = TRIPLES[int(p["tri"])]
    return [[d18()(p["v"], ra / rc, rb / rc, ra / rb)]]


@functools.cache
def d19():
    vA, T, th, xB, dB = S("vA T th xB dB")  # dB = depth of B below A
    sols = sp.solve([sp.Eq(vA * sp.cos(th) * T, xB), sp.Eq(vA * sp.sin(th) * T - G * T**2 / 2, -dB)], [vA, T], dict=True)
    vy = vA * sp.sin(th) - G * T
    speed = sp.sqrt((vA * sp.cos(th)) ** 2 + vy**2)
    return [(lam((th, xB, dB), s0[vA]), lam((th, xB, dB), s0[T]), lam((th, xB, dB), speed.subs(s0))) for s0 in sols]


def t19(p):
    ra, rb, rc = TRIPLES[int(p["tri"])]
    a = (math.radians(p["th"]), p["L"] * rb / rc, p["h"] + p["L"] * ra / rc)
    for fa, ft, fb in d19():
        if fa(*a) > 0 and ft(*a) > 0:  # the physical root: forward take-off, landing after launch
            return [[fa(*a)], [fb(*a)]]
    raise ValueError("no physical root")


def t20(p):
    vv = p["v"] / 3.6
    return [[vv**2 / (p["r"] * 1000) / g_]]  # compared with the value of the chosen option


@functools.cache
def d21():
    R, T = S("R T")
    return lam((R, T), (2 * sp.pi / T) ** 2 * R)


def t21(p):
    return [[d21()(p["R"] * 1000, p["T"] * 3600)]]


@functools.cache
def d22():
    R, vA, T = S("R vA T")
    at = sp.Symbol("at", real=True)
    # along the arc: s = vA T + at T^2/2 = pi R and 0 = vA + at T
    sol = sp.solve([sp.Eq(vA * T + at * T**2 / 2, sp.pi * R), sp.Eq(vA + at * T, 0)], [at, T], dict=True)[0]
    a = sp.Symbol("a")
    acc = sp.solve(sp.Eq(2 * R, a * sol[T] ** 2 / 2), a)[0]
    return lam((R, vA), sol[at]), lam((R, vA), sol[T]), lam((R, vA), acc)


def t22(p):
    a = (p["R"], p["vA"])
    return [[f(*a)] for f in d22()]


B_ANGLES = [(1, 2), (1, 1), (5, 4), (4, 3), (5, 3), (7, 4)]


@functools.cache
def d23():
    R, al, thB = S("R al thB")
    tAB = sp.solve(sp.Eq(al * t**2 / 2, thB), t)[0]
    wB = al * tAB
    a2 = sp.Symbol("a2")
    al2 = sp.solve(sp.Eq(0, wB**2 + 2 * a2 * (2 * sp.pi - thB)), a2)[0]
    args = (R, al, thB)
    return lam(args, tAB), lam(args, R * wB**2), lam(args, R * al2)


def t23(p):
    nn, dd = B_ANGLES[int(p["b"])]
    a = (p["R"], p["al"], math.pi * nn / dd)
    return [[f(*a)] for f in d23()]


@functools.cache
def d24():
    R, al1 = S("R al1")
    t1 = sp.solve(sp.Eq(al1 * t**2 / 2, sp.pi), t)[0]
    w1 = al1 * t1
    a2 = sp.Symbol("a2")
    al2 = sp.solve(sp.Eq(0, w1**2 + 2 * a2 * sp.pi), a2)[0]
    ttot = sp.simplify(t1 + w1 / -al2)
    return lam((R, al1), al2), lam((R, al1), ttot), lam((R, al1), R * (2 * sp.pi / ttot) ** 2)


def t24(p):
    return [[f(p["R"], p["al"])] for f in d24()]


@functools.cache
def d25():
    w, tup = S("w tup")
    al = w / tup
    phi = sp.integrate(sp.integrate(al, (tau_, 0, t)), (t, 0, tup))
    return lam((w, tup), al), lam((w, tup), phi / (2 * sp.pi))


def t25(p):
    fal, frev = d25()
    al = fal(p["w"], p["tup"])
    win = p["vs"] / (p["rin"] / 1000)
    wout = p["vs"] / (p["rout"] / 1000)
    return [[al], [frev(p["w"], p["tup"])], [(p["D"] / 2000) * al], [win], [wout * 60 / (2 * math.pi)], [(wout - win) / (p["tau"] * 60)]]


@functools.cache
def dE1():
    c, k = S("c k")
    X = c * t
    Y = X**2 / k
    return [lam((c, k, t), sp.diff(e, t, n)) for n in (1, 2) for e in (X, Y)]


def tE1(p):
    fvx, fvy, fax, fay = dE1()
    a = (p["c"], p["k"], p["T"])
    vx, vy, ax, ay = fvx(*a), fvy(*a), fax(*a), fay(*a)
    return [[math.hypot(vx, vy), ang(vy, vx)], [math.hypot(ax, ay), ang(ay, ax)]]


@functools.cache
def dE2():
    A, B, C = S("A B C")
    r = sp.Matrix([A * (t - sp.sin(t)), B * t**2 - C])
    vv = r.diff(t)
    aa = r.diff(t, 2)
    speed = sp.sqrt(vv.dot(vv))
    a_t = vv.dot(aa) / speed
    a_n = sp.Abs(vv[0] * aa[1] - vv[1] * aa[0]) / speed  # |v × a| / |v|: another route than sqrt(a² − a_t²)
    args = (A, B, C, t)
    return lam(args, speed), lam(args, a_t), lam(args, a_n)


def tE2(p):
    a = (p["A"], p["B"], p["C"], p["T"])
    return [[f(*a)] for f in dE2()]


# ---------------------------------------------------------------- Set 00 derivations

KG, M_U, S_U = sp.symbols("kg m s", positive=True)
SUP_MAP = str.maketrans("⁰¹²³⁴⁵⁶⁷⁸⁹⁻", "0123456789-")


@functools.cache
def parse_si_unit(src, base_only=False):
    """Parse an SI unit string like 'kg m^2 s^-2' or 'kg/(m*s^2)' into a SymPy monomial in kg, m, s."""
    s = src.strip().translate(SUP_MAP).replace("·", "*").replace("×", "*").replace("−", "-")
    # turn adjacent unicode-expanded exponents like m-2 into m^-2 and m2 into m^2
    s = re.sub(r"([A-Za-z])(-?\d+)", r"\1**(\2)", s)
    s = re.sub(r"\^\((-?\d+)\)", r"**(\1)", s)
    s = re.sub(r"\^(-?\d+)", r"**(\1)", s)
    # implicit multiplication between unit tokens separated by spaces: "kg m**2 s**(-2)" -> "kg*m**2*s**(-2)"
    s = re.sub(r"(?<=[\w\)])\s+(?=[A-Za-z\(])", "*", s)
    if base_only:
        syms = {"kg": KG, "m": M_U, "s": S_U}
    else:
        N_U = KG * M_U / S_U**2
        J_U = N_U * M_U
        W_U = J_U / S_U
        PA_U = N_U / M_U**2
        HZ_U = 1 / S_U
        syms = {"kg": KG, "m": M_U, "s": S_U, "N": N_U, "J": J_U, "W": W_U, "Pa": PA_U, "Hz": HZ_U}
    tokens = set(IDENT.findall(s))
    if not tokens.issubset(syms.keys()):
        raise ValueError(f"unexpected unit symbol(s) {tokens - set(syms.keys())} in {src!r}")
    return sp.simplify(sp.sympify(s, locals=syms))


# Defining formulas for Set 00 / 1 (a) and (b)
V_U = M_U / S_U
A_U = V_U / S_U
F_U = KG * A_U
E_U = F_U * M_U
P_U = E_U / S_U
MOM_U = KG * V_U
FREQ_U = 1 / S_U
TAU_U = F_U * M_U
K_U = F_U / M_U
RHO_U = KG / M_U**3
PA_U = F_U / M_U**2
I_U = KG * M_U**2
Q_U = V_U * M_U**2

P00_Q_A = [E_U, P_U, MOM_U, FREQ_U, TAU_U, K_U]
P00_Q_B = [E_U, P_U, F_U, RHO_U, MOM_U]
P00_DIM_FORMULAS = [MOM_U, PA_U, E_U, P_U, RHO_U, FREQ_U, TAU_U, K_U, E_U, I_U, Q_U, A_U]
P00_BODIES_G = [
    sp.Rational(372, 100),
    sp.Rational(370, 100),
    sp.Rational(180, 100),
    sp.Rational(143, 100),
    sp.Rational(135, 100),
    sp.Rational(131, 100),
    sp.Rational(62, 100),
]


def p00_t01(p):
    return [{"unit_choice": P00_Q_A[int(p["qA"])], "base_only": False}, {"unit_choice": P00_Q_B[int(p["qB"])], "base_only": True}]


def p00_t02(p):
    v = sp.nsimplify(p["v"])
    rho = sp.nsimplify(p["rho"])
    length = sp.nsimplify(p["len"])
    acc = sp.nsimplify(p["acc"])
    return [
        [float(v * sp.Rational(1000, 3600))],
        [float(rho * sp.Rational(1, 1000) / sp.Rational(1, 100) ** 3)],
        [float(length * sp.Rational(1, 1000))],
        [float(acc * sp.Rational(1000, 3600**2))],
    ]


def p00_t03(p):
    return [{"unit": P00_DIM_FORMULAS[int(p[f"f{k}"])]} for k in range(4)]


def p00_t04(p):
    m = sp.nsimplify(p["mG"]) * 10**6
    gb = P00_BODIES_G[int(p["body"])]
    return [[float(m)], [float(m * G)], [float(m * gb)], [float(100 * (1 - gb / G))]]


def p00_t05(p):
    s1 = sp.Matrix([p["x1"], p["y1"], p["z1"]])
    s2 = sp.Matrix([p["x2"], p["y2"], p["z2"]])
    s3 = s1 + s2
    s4 = s2 - s1
    m1 = float(s1.norm())
    m2 = float(s2.norm())
    dot12 = float(s1.dot(s2))
    ang12 = math.degrees(float(sp.acos(s1.dot(s2) / (s1.norm() * s2.norm()))))
    ang1x = math.degrees(float(sp.acos(s1.dot(sp.Matrix([1, 0, 0])) / s1.norm())))
    s6 = s2.cross(s1)
    vol = float(abs(s6.dot(s2.cross(s4))))
    return [
        [float(c) for c in s3],
        [float(c) for c in s4],
        [m1, m2],
        [dot12],
        [ang12, ang1x],
        [float(c) for c in s6],
        [vol],
    ]


def p00_t06(p):
    d = sp.Matrix([0, -p["d1"]]) + sp.Matrix([-p["d2"], 0])
    return [[float(d.norm()), ang(float(d[1]), float(d[0]))]]


def p00_t07(p):
    legs = [(p["L1"], p["th1"]), (p["L2mm"] / 1000, p["th2"]), (p["L3"], p["th3"])]
    rx = sum(L * math.cos(math.radians(th)) for L, th in legs)
    ry = sum(L * math.sin(math.radians(th)) for L, th in legs)
    return [[math.hypot(rx, ry), ang(ry, rx)]]


ROD_A_LEFT = [sp.Rational(-1, 1), sp.Rational(-1, 4), sp.Rational(-1, 3), sp.Rational(-3, 4), sp.Rational(-2, 3)]
ROD_B_LEFT = [sp.Rational(-3, 2), sp.Rational(-2, 1), sp.Rational(-5, 2), sp.Rational(-3, 1)]
ROD_C_LEFT = [sp.Rational(1, 2), sp.Rational(1, 1), sp.Rational(2, 1), sp.Rational(5, 2), sp.Rational(3, 1)]


@functools.cache
def rod_com_sym(left_frac):
    L, x = sp.symbols("L x", real=True)
    x1 = left_frac * L
    return str(sp.simplify(sp.integrate(x, (x, x1, x1 + L)) / sp.integrate(1, (x, x1, x1 + L))))


def p00_t08(p):
    return [rod_com_sym(ROD_A_LEFT[int(p["a"])]), rod_com_sym(ROD_B_LEFT[int(p["b"])]), rod_com_sym(ROD_C_LEFT[int(p["c"])]), "0"]


@functools.cache
def spheres_com_sym(m1, m2, m3):
    R, a, M = S("R a M")
    w1, w2, w3 = sp.nsimplify(m1) * M, sp.nsimplify(m2) * M, sp.nsimplify(m3) * M
    tot = w1 + w2 + w3
    xc = sp.simplify((w1 * R + w2 * (R + a) + w3 * (R + a / 2)) / tot)
    yc = sp.simplify((w1 * R + w2 * R + w3 * (R + sp.sqrt(3) * a / 2)) / tot)
    return str(xc), str(yc)


def p00_t09(p):
    xc, yc = spheres_com_sym(p["m1"], p["m2"], p["m3"])
    return [xc, yc]


@functools.cache
def d00_10():
    L1, L2, lam1, a, b = S("L1 L2 lam1 a b")
    x = sp.Symbol("x", real=True)
    xe = L1 + L2
    m1 = sp.integrate(lam1, (x, 0, L1))
    M1 = sp.integrate(x * lam1, (x, 0, L1))
    m2 = sp.integrate(a + b * x, (x, L1, xe))
    M2 = sp.integrate(x * (a + b * x), (x, L1, xe))
    args = (L1, L2, lam1, a, b)
    return lam(args, m1), lam(args, M1 / m1), lam(args, m2), lam(args, M2 / m2), lam(args, (M1 + M2) / (m1 + m2))


def p00_t10(p):
    fm1, fx1, fm2, fx2, fxcm = d00_10()
    a = (p["L1"], p["L2"], p["lam1"], p["a"], p["b"])
    return [[fm1(*a), fx1(*a), fm2(*a), fx2(*a)], [fxcm(*a)]]


@functools.cache
def d00_11():
    b, h, sig, y = S("b h sig y")
    A = sp.integrate(b * (1 - y / h), (y, 0, h))
    ybar = sp.simplify(sp.integrate(y * b * (1 - y / h), (y, 0, h)) / A)
    return str(ybar), lam((b, h, sig), sig * A), lam((b, h), ybar)


def p00_t11(p):
    ybar_s, fm, fy = d00_11()
    return [ybar_s, [fm(p["b"], p["h"], p["sig"]), fy(p["b"], p["h"])]]


@functools.cache
def d00_12():
    k, H, y = S("k H y")
    xy = k * y**2
    dL = sp.sqrt(1 + sp.diff(xy, y) ** 2)
    L = sp.integrate(dL, (y, 0, H))
    Ix = sp.integrate(xy * dL, (y, 0, H))
    Iy = sp.integrate(y * dL, (y, 0, H))
    return lam((k, H), Ix / L), lam((k, H), Iy / L)


def p00_t12(p):
    fx, fy = d00_12()
    return [[fx(p["k"], p["H"]), fy(p["k"], p["H"])]]



# ---------------------------------------------------------------- Set 02 (linear dynamics)
# Each twin: Newton's second law written per body as sympy equations and solved; kinematics by the time-free law.
# Force IDs describe the free-body model of each body ({"forces": [...]}); models and choices are checked by the meaning of
# the chosen option's text ({"text_has": ...}), decided here from the physics.


def F(*ids):
    return {"forces": sorted(ids)}


def has(sub):
    return {"text_has": sub}


def solve1(eq, var):
    return sp.solve(eq, var, dict=False)[0]


@functools.cache
def d02_01():
    m, F1, F2, F3, th = S("m F1 F2 F3 th")
    a = sp.Symbol("a", real=True)
    deg = sp.pi / 180
    cases = [F1, F1 - F2, F3 * sp.cos(th * deg) - F2]  # sum of x-components in each case
    return [lam((m, F1, F2, F3, th), solve1(sp.Eq(m * a, fx), a)) for fx in cases]


def p02_t01(p):
    a = (p["m"], p["F1"], p["F2"], p["F3"], p["th"])
    return [F("W", "N", "F2", "F3")] + [[fn(*a)] for fn in d02_01()]


@functools.cache
def d02_02():
    k, m, v, d, tt = S("k m v d tt")
    a = k * G
    v0 = v * sp.Rational(10, 36)
    return lam((k, m), m * a), lam((k, v), solve1(sp.Eq(0, v0**2 - 2 * a * d), d)), lam((k, v), solve1(sp.Eq(0, v0 - a * tt), tt))


def p02_t02(p):
    fF, fd, ft = d02_02()
    return [F("W", "N", "belt"), [fF(p["k"], p["m"])], [fd(p["k"], p["v"])], has("falls like"), [ft(p["k"], p["v"])], has("average speed")]


@functools.cache
def d02_03():
    m1, m2, T, a = S("m1 m2 T a")
    sol = sp.solve([sp.Eq(T, m1 * a), sp.Eq(m2 * G - T, m2 * a)], [a, T], dict=True)[0]
    return lam((m1, m2), sol[a]), lam((m1, m2), sol[T])


def p02_t03(p):
    fa, fT = d02_03()
    return [F("W1", "N1", "T"), F("T", "W2"), [fa(p["m1"], p["m2"])], [fT(p["m1"], p["m2"])]]


def p02_t04(p):
    deg = sp.pi / 180
    FA = sp.Matrix([p["FA"] * sp.cos(sp.nsimplify(p["aA"]) * deg), p["FA"] * sp.sin(sp.nsimplify(p["aA"]) * deg)])
    FC = sp.Matrix([p["FC"] * sp.cos(sp.nsimplify(p["aC"]) * deg), p["FC"] * sp.sin(sp.nsimplify(p["aC"]) * deg)])
    FB = -(FA + FC)  # equilibrium: FA + FB + FC = 0
    bx, by = float(FB[0]), float(FB[1])
    return [[math.hypot(bx, by), ang(by, bx) % 360], has("opposite to the old")]


def p02_t05(p):
    W, m, g = S("W m g")
    s = [sp.Rational(1, 4), sp.Rational(1, 3), sp.Rational(3, 5), sp.Rational(2, 3)][int(p["s"])]
    mlim = solve1(sp.Eq(2 * m * g * s, W), m)  # at the limit angle; nearly horizontal needs m above it
    c = sp.simplify(mlim * g / W)
    num, den = sp.fraction(c)
    text = f"m > {num}W{'' if den == 1 else den}g"
    return [has(text), has("decreases")]


@functools.cache
def d02_06():
    H, s_, m, v, a, Fl = S("H s_ m v a Fl")
    vv = sp.sqrt(2 * G * H)
    aa = solve1(sp.Eq(0, vv**2 - 2 * a * s_), a)
    FF = solve1(sp.Eq(Fl - m * G, m * aa), Fl)
    args = (H, s_, m)
    return lam(args, vv), lam(args, FF), lam(args, aa), lam(args, FF / (m * G))


def p02_t06(p):
    fv, fF, fa, fr = d02_06()
    a = (p["H"], p["s"], p["m"])
    return [F("W", "legs"), [fv(*a)], [fF(*a)], [fa(*a)], has("net force must point up"), [fr(*a)]]


@functools.cache
def d02_07():
    a, g, T, m = S("a g T m")
    th = sp.Symbol("th", positive=True)
    sol = sp.solve([sp.Eq(T * sp.sin(th), m * a), sp.Eq(T * sp.cos(th), m * g)], [T, th], dict=True)[0]
    return str(sol[th])


def p02_t07(p):
    a = p["v"] / p["t"]
    expr = d02_07()
    th = float(sp.sympify(expr).subs({"a": a, "g": 9.81}))
    return [F("W", "T"), expr, [a], [math.degrees(th)], has("Toward the windshield")]


@functools.cache
def d02_08():
    m, a, Fm, H, T, v = S("m a Fm H T v")
    Tb = solve1(sp.Eq(m * G - T - Fm, m * a), T)
    Tc = solve1(sp.Eq(m * G - T, 0), T)
    vd = solve1(sp.Eq(v**2, 2 * a * H / 2), v)
    args = (m, a, Fm, H)
    return lam(args, Tb), lam(args, Tc), lam(args, vd)


def p02_t08(p):
    fb, fc, fd = d02_08()
    a = (p["m"], p["a"], p["Fm"], p["H"])
    return [F("W", "T", "Fm"), [fb(*a)], [fc(*a)], [fd(*a)]]


@functools.cache
def d02_09():
    m, Fh, th, v, tt, Ff, N, F2, a = S("m Fh th v tt Ff N F2 a")
    r = th * sp.pi / 180
    ff = solve1(sp.Eq(Fh * sp.cos(r) - Ff, 0), Ff)
    nn = solve1(sp.Eq(N - m * G - Fh * sp.sin(r), 0), N)
    aa = v / tt
    f2 = solve1(sp.Eq(F2 * sp.cos(r) - ff, m * aa), F2)
    args = (m, Fh, th, v, tt)
    return lam(args, Fh * sp.cos(r)), lam(args, -Fh * sp.sin(r)), lam(args, ff), lam(args, nn), lam(args, f2), lam(args, ff / nn)


def p02_t09(p):
    fx, fy, ff, fn, f2, fmu = d02_09()
    a = (p["m"], p["F"], p["th"], p["v"], p["t"])
    return [F("W", "push", "N", "frb"), [fx(*a), fy(*a)], [ff(*a)], [fn(*a)], [f2(*a)], has("net force"), [fmu(*a)]]


@functools.cache
def d02_10():
    mA, mB, th, mAB, mBC, d, T, a, tt = S("mA mB th mAB mBC d T a tt")
    r = th * sp.pi / 180
    fAB = mAB * mA * G * sp.cos(r)
    fBC = mBC * (mA + mB) * G * sp.cos(r)
    sol = sp.solve([sp.Eq(T - mA * G * sp.sin(r) - fAB, mA * a), sp.Eq(mB * G * sp.sin(r) - T - fAB - fBC, mB * a)], [a, T], dict=True)[0]
    tt_ = sp.Symbol("tt_", real=True)
    args = (mA, mB, th, mAB, mBC, d)
    return lam(args, sol[a]), roots_lam(args, sp.Eq(d, (2 * sol[a]) * tt_**2 / 2).lhs - (2 * sol[a]) * tt_**2 / 2, tt_)


def p02_t10(p):
    fa, ft = d02_10()
    a = (p["mA"], p["mB"], p["th"], p["muAB"], p["muBC"], p["d"])
    acc = fa(*a)
    return [F("W", "T", "N", "fdown"), F("W", "NC", "NA", "fA", "fC", "T"), [acc], [acc], has("moves up the slope, B down" if acc > 0 else "moves down the slope, B up"), [first_positive(ft, *a)]]


def p02_t11(p):
    m, th, P, mu, v = S("m th P mu v")
    r = sp.nsimplify(p["th"]) * sp.pi / 180
    W = p["m"] * G
    mus = solve1(sp.Eq(mu * W * sp.cos(r), W * sp.sin(r)), mu)
    vmax = solve1(sp.Eq(p["P"] * 1000, W * sp.sin(r) * v), v)
    return [[float(W)], [float(W * sp.sin(r))], [float(mus)], [float(vmax)]]


def p02_t12(p):
    x, mu, a = S("x mu a")
    m, k, Fp, muk = (sp.nsimplify(p[q]) for q in ("m", "k", "F", "mu"))
    return [[float(solve1(sp.Eq(Fp, k * x), x))], [float(solve1(sp.Eq(Fp, mu * m * G), mu))], [float(sp.solve(sp.Eq(Fp - muk * m * G, m * a), a)[0])]]


def p02_t13(p):
    v = sp.nsimplify(p["v"]) / sp.Rational(36, 10)
    need = float(p["m"] * v**2 / p["r"])
    dry = float(sp.nsimplify(p["muD"]) * p["m"] * G)
    icy = float(sp.nsimplify(p["muI"]) * p["m"] * G)
    word = lambda ok: "can follow the curve" if ok else "skids"  # noqa: E731
    return [F("W", "N", "fs"), [need], [dry, icy], has(word(need < dry)), has(word(need < icy)), has("only as large as needed, up to")]


@functools.cache
def d02_14():
    m, l, g, Fr, v = S("m l g Fr v")
    th = sp.Symbol("theta", positive=True)
    sol = sp.solve([sp.Eq(Fr * sp.cos(th), m * g), sp.Eq(Fr * sp.sin(th), m * v**2 / (l * sp.sin(th)))], [Fr, v], dict=True)
    sol = [s_ for s_ in sol if s_[v].subs({th: 0.5, g: 9.8, l: 1}).is_positive][0]
    w = sp.simplify(sol[v] / (l * sp.sin(th)))
    args = (m, l, th, g)
    return str(sol[v]), str(w), str(sol[Fr]), lam(args, sol[v]), lam(args, w), lam(args, sol[Fr])


def p02_t14(p):
    sv, sw, sF, fv, fw, fF = d02_14()
    a = (p["m"], p["l"], math.radians(p["th"]), g_)
    return [sv, sw, sF, [fv(*a), fw(*a), fF(*a)]]


@functools.cache
def d02_15():
    w, R, g, k, Gc, M, m, r, v = S("w R g k G M m r v")
    wexpr = solve1(sp.Eq(m * w**2 * R, m * k * g), w)
    vorb = solve1(sp.Eq(Gc * M * m / r**2, m * v**2 / r), v)
    return wexpr, str(vorb), (k, g, R)


def p02_t15(p):
    wexpr, vorb, (ks, gs, Rs) = d02_15()
    k = sp.nsimplify(p["k"])
    R = sp.nsimplify(p["D"]) * 1000 / 2
    wsym = wexpr.subs(ks, k)
    w = float(wexpr.subs({ks: k, gs: G, Rs: R}))
    RE = 6371000
    r = sp.symbols("r", positive=True)
    rr = float(solve1(sp.Eq(G * RE**2 / r**2, k * G), r))  # g(r) = g R_E^2 / r^2, since G M = g R_E^2
    vv = math.sqrt(float(k * G) * rr)
    return [F("N"), str(wsym), [w * 86400 / (2 * math.pi)], [w * float(R)], [w**2 * float(2 * R)], has("Divide it by"), vorb, [(rr - RE) / 1000], [vv / 1000], [2 * math.pi * rr / vv / 60]]


# ---------------------------------------------------------------- Set 04 (work, energy and momentum)
# Work as integrals of force along the path, energy and momentum balances written as sympy equations and solved.


def R_(x):
    return sp.nsimplify(x)


def p04_t01(p):
    m, s_, th, Fp = R_(p["m"]), R_(p["s"]), R_(p["th"]) * sp.pi / 180, sp.Symbol("Fp", positive=True)
    Fman = solve1(sp.Eq(Fp - m * G * sp.sin(th), 0), Fp)  # no acceleration along the incline
    x = sp.Symbol("x")
    Wman = sp.integrate(-Fman, (x, 0, s_))  # push up the incline, motion down
    Wg = sp.integrate(m * G * sp.sin(th), (x, 0, s_))
    return [[float(Fman)], [float(Wman)], [float(Wg)], [float(Wman + Wg)]]


def p04_t02(p):
    x = sp.Symbol("x", real=True)
    F1, F2, x1, w1, r1, w2, r3 = (R_(p[k]) for k in ("F1", "F2", "x1", "w1", "r1", "w2", "r3"))
    x2 = x1 + w1
    x3 = x2 + r1
    down = F1 - F1 / r1 * (x - x2)  # straight line through (x2, F1) and (x3, 0)
    x4 = sp.solve(sp.Eq(down, -F2), x)[0]
    x5 = x4 + w2
    X = x5 + r3
    pieces = [(F1 / x1 * x, 0, x1), (F1, x1, x2), (down, x2, x4), (-F2, x4, x5), (-F2 + F2 / r3 * (x - x5), x5, X)]

    def work(a, b):
        return sum(sp.integrate(f_, (x, sp.Max(lo, a), sp.Min(hi, b))) for f_, lo, hi in pieces if lo < b)

    return [[float(work(0, x3))], [float(work(0, X))]]


def p04_t03(p):
    v = sp.Symbol("v", positive=True)
    h1 = R_(p["h1"])
    out = []
    for hi in (0, R_(p["h3"]), R_(p["h4"])):
        out.append(float(solve1(sp.Eq(G * h1, v**2 / 2 + G * hi), v)))  # per unit mass
    return [out]


@functools.cache
def d04_04():
    m, g, k, d, D = S("m g k d D")
    dd = solve1(sp.Eq(k * d, m * g), d)
    DD = [r for r in sp.solve(sp.Eq(m * g * D, k * D**2 / 2), D) if r != 0][0]
    ratio = sp.simplify(DD / dd)
    return str(ratio * d), lam((m, k), dd.subs(g, G)), lam((m, k), DD.subs(g, G))


def p04_t04(p):
    sD, fd, fD = d04_04()
    return [sD, has("overshoots"), [fd(p["m"], p["k"]), fD(p["m"], p["k"])]]


def p04_t05(p):
    v = sp.Symbol("v", positive=True)
    kk = sp.Symbol("kk", positive=True)
    r, L, mu, m, xx = (R_(p[q]) for q in ("r", "L", "mu", "m", "x"))
    vB = solve1(sp.Eq(m * G * r, m * v**2 / 2), v)
    Q = mu * m * G * L
    vC = solve1(sp.Eq(m * v**2 / 2, m * vB**2 / 2 - Q), v)
    k = solve1(sp.Eq(m * vC**2 / 2, kk * xx**2 / 2), kk)
    return [[float(vB)], [float(Q)], [float(vC)], [float(k)]]


@functools.cache
def d04_06():
    m, g, r, h, v = S("m g r h v")
    vtop2 = solve1(sp.Eq(m * g, m * v**2 / r), v) ** 2  # at the top gravity alone is the centripetal force
    hmin = solve1(sp.Eq(m * g * h, m * g * 2 * r + m * vtop2 / 2), h)
    return hmin, (m, g, r)


def p04_t06(p):
    hmin, (m, g, r) = d04_06()
    k = R_(p["k"])
    H = k * hmin
    v_bot2 = 2 * g * H
    v_top2 = 2 * g * (H - 2 * r)
    N = sp.Symbol("N")
    Nb = solve1(sp.Eq(N - m * g, m * v_bot2 / r), N)
    Nt = solve1(sp.Eq(N + m * g, m * v_top2 / r), N)
    Nf = solve1(sp.Eq(N - m * g, 0), N)
    return [str(hmin), str(sp.simplify(Nb)), str(sp.simplify(Nt)), str(Nf)]


def p04_t07(p):
    m, v, L = R_(p["m"]), R_(p["v"]), R_(p["L"])
    c = sp.Symbol("c")
    cos_th = solve1(sp.Eq(m * v**2 / 2, m * G * L * (1 - c)), c)
    T = sp.Symbol("T")
    Tr = solve1(sp.Eq(T - m * G * cos_th, m * 0 / L), T)  # v = 0 at the turning point
    Tm = solve1(sp.Eq(T - m * G, m * v**2 / L), T)
    return [[math.degrees(math.acos(float(cos_th)))], [float(Tr)], [float(Tm)]]


def p04_t08(p):
    m, D, d = R_(p["m"]), R_(p["D"]), R_(p["d"])
    y = sp.Symbol("y")
    Wg = sp.integrate(-m * G, (y, D, d))  # force −mg ĵ along the drop from y = D to y = d
    U = lambda h: m * G * h  # noqa: E731
    return [[float(Wg)], [float(U(d) - U(D))], [float(U(D))], [float(U(d))]]


def p04_t09(p):
    m, v, a = R_(p["m"]), R_(p["v"]), R_(p["a"])
    h, d = S("h d")
    return [[float(solve1(sp.Eq(m * G * h, m * v**2 / 2), h))], [float(solve1(sp.Eq(0, v**2 - 2 * a * d), d))], [float(0 - m * v**2 / 2)]]


def p04_t10(p):
    l, F1, v0 = R_(p["l"]) / 100, R_(p["F"]), R_(p["v0"]) * sp.Rational(10, 36)
    x, h, mm = S("x h mm")
    k = F1 / l
    E = sp.integrate(k * x, (x, 0, l))
    return [[float(k)], [float(E)], [float(solve1(sp.Eq(v0**2 / 2, G * h), h))], [float(solve1(sp.Eq(E, mm * v0**2 / 2), mm))]]


def p04_t11(p):
    k, xx, m = R_(p["k"]), R_(p["x"]), R_(p["m"])
    v, h = S("v h")
    v2 = solve1(sp.Eq(k * xx**2 / 2, m * G * xx + m * v**2 / 2), v)
    hh = solve1(sp.Eq(k * xx**2 / 2, m * G * h), h)
    return [[float(v2)], [float(hh)]]


def p04_t12(p):
    v, th, s_ = R_(p["v"]), R_(p["th"]) * sp.pi / 180, R_(p["s"])
    mu = sp.Symbol("mu")
    return [[float(solve1(sp.Eq(v**2 / 2, G * s_ * sp.sin(th) + mu * G * sp.cos(th) * s_), mu))]]


@functools.cache
def d04_13():
    Fm, T, t0, m = S("Fm T t0 m")
    J = sp.integrate(Fm * sp.sin(sp.pi * (t - t0) / T) ** 2, (t, t0, t0 + T))
    return lam((Fm, T, t0), sp.simplify(J))


def p04_t13(p):
    J = d04_13()(p["Fm"], p["T"], p["t0"])
    return [[J], [J / p["m"]]]


@functools.cache
def d04_14():
    m1, m2, v, k, x, V = S("m1 m2 v k x V")
    Vc = solve1(sp.Eq(m1 * v, (m1 + m2) * V), V)
    xm = solve1(sp.Eq(m1 * v**2 / 2, (m1 + m2) * Vc**2 / 2 + k * x**2 / 2), x)
    a, b = sp.symbols("a b", real=True)
    sols = sp.solve([sp.Eq(m1 * v, m1 * a + m2 * b), sp.Eq(m1 * v**2, m1 * a**2 + m2 * b**2)], [a, b], dict=True)
    sol = [s_ for s_ in sols if sp.simplify(s_[b]) != 0][0]
    args = (m1, m2, v, k)
    return lam(args, xm), lam(args, sol[a]), lam(args, sol[b])


def p04_t14(p):
    fx, f1, f2 = d04_14()
    a = (p["m1"], p["m2"], p["v"], p["k"])
    return [[fx(*a)], [f1(*a), f2(*a)], has("Yes")]


def p04_t15(p):
    M, k, Rr = R_(p["M"]), R_(p["k"]), R_(p["R"])
    vex = sp.Symbol("vex")
    return [[float(solve1(sp.Eq(vex * Rr - M * G, M * k * G), vex))]]


def p04_t16(p):
    m, v = R_(p["m"]) / 1000, R_(p["v"])
    dp = sp.Matrix([0, m * v]) - sp.Matrix([m * v, 0])
    return [[float(dp[0]), float(dp[1])]]


def p04_t17(p):
    v = sp.Symbol("v", positive=True)
    a, b, c, pv, qv = (int(p[q]) for q in ("a", "b", "c", "pv", "qv"))
    x3, y3 = sp.symbols("x3 y3")
    sx = solve1(sp.Eq(0, a * pv * v + c * x3), x3)
    sy = solve1(sp.Eq(0, b * qv * v + c * y3), y3)
    return [str(sx), str(sy)]


@functools.cache
def d04_18(q):
    D, k, m = S("D k m")
    v1, v2 = S("v1 v2")
    sol = sp.solve([sp.Eq(m * v1, q * m * v2), sp.Eq(k * D**2 / 2, m * v1**2 / 2 + q * m * v2**2 / 2)], [v1, v2], dict=True)
    sol = [s_ for s_ in sol if s_[v1].subs({D: 1, k: 1, m: 1}).is_positive][0]
    return [str(sol[v1]), str(sol[v2])]


def p04_t18(p):
    return d04_18(int(p["q"]))


def p04_t19(p):
    m, v, d = R_(p["m"]), R_(p["v"]) * sp.Rational(10, 36), R_(p["d"]) / 100
    Fs, tt = S("Fs tt")
    W = 0 - m * v**2 / 2  # work-energy theorem
    Fm = solve1(sp.Eq(Fs * d, -W), Fs)
    T = solve1(sp.Eq(Fm * tt, m * v), tt)  # impulse = change of momentum
    return [[float(-W)], [float(Fm)], [float(T)]]


def p04_t20(p):
    m, phi, h, M = R_(p["m"]), R_(p["phi"]) * sp.pi / 180, R_(p["h"]), R_(p["M"])
    v, s_ = S("v s_")
    v0 = solve1(sp.Eq(m * G * h, m * v**2 / 2), v)
    a, b = sp.symbols("a b", real=True)
    sols = sp.solve([sp.Eq(m * v0, m * a + M * b), sp.Eq(m * v0**2, m * a**2 + M * b**2)], [a, b], dict=True)
    sol = [s_x for s_x in sols if s_x[b] != 0][0]
    dist = solve1(sp.Eq(m * sol[a] ** 2 / 2, m * G * s_ * sp.sin(phi)), s_)
    return [[float(sol[a]), float(sol[b])], [float(dist)]]


def p04_t21(p):
    mc, v1, mv, v2, v1r = (R_(p[q]) for q in ("mc", "v1", "mv", "v2", "v1r"))
    wx, wy = sp.symbols("wx wy")
    half = mc / 2
    sx = solve1(sp.Eq(mc * v1, half * v1r + (half + mv) * wx), wx)
    sy = solve1(sp.Eq(mv * v2, (half + mv) * wy), wy)
    Ki = mc * v1**2 / 2 + mv * v2**2 / 2
    Kf = half * v1r**2 / 2 + (half + mv) * (sx**2 + sy**2) / 2
    return [None, has("Inelastic: kinetic energy is not conserved"), [float(sp.sqrt(sx**2 + sy**2)), ang(float(sy), float(sx))], [float(Ki), float(Kf)], [float(Ki - Kf)]]


@functools.cache
def d04_22():
    M, m, g, l, v, V = S("M m g l v V")
    Vmin = solve1(sp.Eq((M + m) * V**2 / 2, (M + m) * g * 2 * l), V)  # a rod may reach the top at rest
    vmin = solve1(sp.Eq(m * v, (M + m) * Vmin), v)
    return str(vmin), lam((M, m, l), vmin.subs(g, G))


def p04_t22(p):
    s_, fn = d04_22()
    return [s_, [fn(p["M"], p["m"] / 1000, p["l"])]]

# ================================================================ Giancoli Practice G1–G5 (g01-t01 … g05-t14)
# Each problem is re-derived from its own equations (vector velocity sums, equations of motion, Newton's second law
# per body, work–energy and momentum balances, centre-of-mass sums) with SymPy, never from the TypeScript closed
# forms. Where an equation has several roots, the physical one is picked numerically per draw. Choice parts are
# checked by the meaning of the chosen option ({"text_has": ...}) or by the value it stands for ({"choice_value": x}).


def choice_value(x):
    return {"choice_value": float(x)}


def real_roots(fns, *vals):
    out = []
    for fn in fns:
        try:
            r = complex(fn(*vals))
        except (ValueError, ZeroDivisionError):
            continue
        if abs(r.imag) < 1e-9:
            out.append(r.real)
    return out


def mu_k(p, a, b):
    """Kinetic coefficient shown in the prompt: the static one minus the seeded gap, rounded to 2 decimals."""
    return round((p[a] - p[b]) * 100) / 100


# ---------------------------------------------------------------- G1 kinematics


@functools.cache
def dg01_01():
    D, vb, vc = S("D vb vc")
    th = sp.Symbol("th", real=True)
    vx = vc - vb * sp.sin(th)  # boat/water + water/ground, boat pointed th upstream of straight across
    vy = vb * sp.cos(th)
    t1 = D / vy.subs(th, 0)
    args = (D, vb, vc)
    return lam(args, t1), lam(args, vx.subs(th, 0) * t1), [sp.lambdify(args, s_, "cmath") for s_ in sp.solve(sp.Eq(vx, 0), th)], lam(args + (th,), D / vy)


def g01_t01(p):
    ft1, fx1, fths, ft2 = dg01_01()
    a = (p["D"], p["vb"], p["vc"])
    th = [r for r in real_roots(fths, *a) if 0 < r < math.pi / 2][0]
    return [[ft1(*a)], [fx1(*a)], [math.degrees(th)], [ft2(*a, th)]]


@functools.cache
def dg01_02():
    v0, al, H = S("v0 al H")
    x = v0 * sp.cos(al) * t
    y = v0 * sp.sin(al) * t - G * t**2 / 2
    args = (v0, al, H)
    return roots_lam(args, y + H, t), lam(args + (t,), x), lam(args + (t,), sp.diff(x, t)), lam(args + (t,), sp.diff(y, t))


def g01_t02(p):
    land, fx, fvx, fvy = dg01_02()
    a = (p["v0"], math.radians(p["al"]), p["H"])
    T = first_positive(land, *a)
    vx, vy = fvx(*a, T), fvy(*a, T)
    return [[T], [fx(*a, T)], [math.hypot(vx, vy)], [math.degrees(math.atan2(-vy, vx))]]


@functools.cache
def dg01_03():
    a1, t1, t2, a2 = S("a1 t1 t2 a2")
    v = sp.integrate(a1, (tau_, 0, t1))
    d1 = sp.integrate(a1 * tau_, (tau_, 0, t1))
    d2 = sp.integrate(v, (tau_, 0, t2))
    t3 = solve1(sp.Eq(v - a2 * tau_, 0), tau_)
    d3 = sp.integrate(v - a2 * tau_, (tau_, 0, t3))
    args = (a1, t1, t2, a2)
    D, T = d1 + d2 + d3, t1 + t2 + t3
    return lam(args, v), lam(args, D), lam(args, T), lam(args, D / T)


def g01_t03(p):
    a = (p["a1"], p["t1"], p["t2"], p["a2"])
    return [[fn(*a)] for fn in dg01_03()]


@functools.cache
def dg01_04():
    vk, a, td = S("vk a td")
    T = sp.Symbol("T", positive=True)
    xs = vk * sp.Rational(5, 18) * T  # speeder, km/h → m/s
    xp = a * (T - td) ** 2 / 2  # patrol car, starting after td
    args = (vk, a, td)
    return roots_lam(args, xs - xp, T), lam(args + (T,), xs), lam(args + (T,), sp.diff(xp, T))


def g01_t04(p):
    roots, fx, fv = dg01_04()
    a = (p["vk"], p["a"], p["td"])
    T = [r for r in real_roots(roots, *a) if r > p["td"]][0]
    return [[T], [fx(*a, T)], [fv(*a, T)]]


def g01_t05(p):
    v0, vA, vB, t1, w, r = (R_(p[q]) for q in ("v0", "vA", "vB", "t1", "w", "r"))
    x = sp.Symbol("x", real=True)
    knots = [(0, v0), (t1, vA), (t1 + w, vA), (t1 + w + r, vB)]
    segs = [(ta, tb, va + (vb_ - va) * (x - ta) / (tb - ta)) for (ta, va), (tb, vb_) in zip(knots, knots[1:])]
    disp = sum(sp.integrate(e, (x, ta, tb)) for ta, tb, e in segs)
    dist = 0
    for ta, tb, e in segs:
        cuts = [ta] + sorted(z for z in sp.solve(e, x) if ta < z < tb) + [tb]
        dist += sum(abs(sp.integrate(e, (x, c0, c1))) for c0, c1 in zip(cuts, cuts[1:]))
    return [[float(sp.diff(segs[0][2], x))], [float(sp.diff(segs[2][2], x))], [float(disp)], [float(dist)]]


@functools.cache
def dg01_06():
    v0, al, d, hw = S("v0 al d hw")
    v = sp.Symbol("v", positive=True)
    tw = solve1(sp.Eq(v0 * sp.cos(al) * t, d), t)
    yw = (v0 * sp.sin(al) * t - G * t**2 / 2).subs(t, tw)
    tv = d / (v * sp.cos(al))
    args = (v0, al, d, hw)
    vs = sp.solve(sp.Eq(v * sp.sin(al) * tv - G * tv**2 / 2, hw), v)  # the path through the top of the wall
    return lam(args, tw), lam(args, yw), lam(args, yw - hw), [sp.lambdify(args, s_, "cmath") for s_ in vs]


def g01_t06(p):
    ft, fy, fc, fv = dg01_06()
    a = (p["v0"], math.radians(p["al"]), p["d"], p["hw"])
    return [[ft(*a)], [fy(*a)], [fc(*a)], [first_positive(fv, *a)]]


@functools.cache
def dg01_07():
    R, at = S("R at")
    v = sp.integrate(at, (tau_, 0, t))
    ac = v**2 / R
    args = (R, at, t)
    return lam(args, v), lam(args, ac), lam(args, sp.sqrt(ac**2 + at**2)), lam(args, sp.atan2(ac, at) * 180 / sp.pi)


def g01_t07(p):
    a = (p["R"], p["at"], p["t"])
    return [[fn(*a)] for fn in dg01_07()]


# ---------------------------------------------------------------- G2 dynamics


@functools.cache
def dg02_01():
    mus, muk, m, d, be = S("mus muk m d be")
    th = sp.Symbol("th", real=True)
    a, F_ = sp.symbols("a F_")
    ths = sp.solve(sp.Eq(m * G * sp.sin(th), mus * m * G * sp.cos(th)), th)  # weight component = largest static friction
    acc = solve1(sp.Eq(m * a, m * G * sp.sin(th) - muk * m * G * sp.cos(th)), a)
    push = solve1(sp.Eq(F_ - m * G * sp.sin(be) - mus * m * G * sp.cos(be), 0), F_)
    return [sp.lambdify((mus, m), s_, "cmath") for s_ in ths], lam((muk, th), acc), lam((muk, th, d), sp.sqrt(2 * acc * d)), lam((mus, m, be), push)


def g02_t01(p):
    fths, fa, fv, fF = dg02_01()
    th = [r for r in real_roots(fths, p["mus"], p["m"]) if 0 < r < math.pi / 2][0]
    mk_ = mu_k(p, "mus", "dmu")
    return [[math.degrees(th)], [fa(mk_, th)], [fv(mk_, th, p["d"])], [fF(p["mus"], p["m"], math.radians(p["be"]))]]


@functools.cache
def dg02_02():
    m1, m2, h = S("m1 m2 h")
    a, T = sp.symbols("a T")
    sol = sp.solve([sp.Eq(m2 * G - T, m2 * a), sp.Eq(T - m1 * G, m1 * a)], [a, T], dict=True)[0]
    args = (m1, m2, h)
    return lam(args, sol[a]), lam(args, sol[T]), lam(args, sp.sqrt(2 * sol[a] * h))


def g02_t02(p):
    a = (p["m1"], p["m2"], p["h"])
    return [[fn(*a)] for fn in dg02_02()]


@functools.cache
def dg02_03():
    M, m, muk, d = S("M m muk d")
    a, T = sp.symbols("a T")
    sol = sp.solve([sp.Eq(T - muk * M * G, M * a), sp.Eq(m * G - T, m * a)], [a, T], dict=True)[0]
    args = (M, m, muk, d)
    return lam(args, sol[a]), lam(args, sol[T]), roots_lam(args, d - sol[a] * t**2 / 2, t)


def g02_t03(p):
    fa, fT, ft = dg02_03()
    a = (p["M"], p["m"], p["muk"], p["d"])
    return [[fa(*a)], [fT(*a)], [first_positive(ft, *a)]]


@functools.cache
def dg02_04():
    vk, R, m, R2 = S("vk R m R2")
    N, th, w = S("N th w")
    v = vk * sp.Rational(5, 18)
    Nth = solve1(sp.Eq(N * sp.cos(th), m * G), N)  # vertical balance
    ths = sp.solve(sp.Eq(Nth * sp.sin(th), m * v**2 / R), th)  # horizontal: centripetal
    w2 = solve1(sp.Eq(Nth * sp.sin(th), m * w**2 / R2), w)
    args = (vk, R, m, R2)
    return [sp.lambdify(args, s_, "cmath") for s_ in ths], lam((m, th), Nth), lam((R2, m, th), w2 * sp.Rational(18, 5))


def g02_t04(p):
    fths, fN, fv2 = dg02_04()
    th = [r for r in real_roots(fths, p["vk"], p["R"], p["m"], p["R2"]) if 0 < r < math.pi / 2][0]
    return [[math.degrees(th)], [fN(p["m"], th)], [fv2(p["R2"], p["m"], th)]]


@functools.cache
def dg02_05():
    R, th, mus, m = S("R th mus m")
    N, w = sp.symbols("N w")  # w = v²
    sols = []
    for sgn in (1, -1):  # friction down the slope at the top speed, up the slope at the lowest
        sols.append(sp.solve([sp.Eq(N * sp.cos(th) - sgn * mus * N * sp.sin(th), m * G), sp.Eq(N * sp.sin(th) + sgn * mus * N * sp.cos(th), m * w / R)], [N, w], dict=True)[0])
    args = (R, th, mus, m)
    return lam(args, sp.sqrt(sols[0][w])), lam(args, sp.sqrt(sols[1][w])), lam(args, mus * sols[0][N])


def g02_t05(p):
    a = (p["R"], math.radians(p["th"]), p["mus"], p["m"])
    return [[fn(*a)] for fn in dg02_05()]


@functools.cache
def dg02_06():
    L, th, m = S("L th m")
    T, v = S("T v")
    sols = sp.solve([sp.Eq(T * sp.cos(th), m * G), sp.Eq(T * sp.sin(th), m * v**2 / (L * sp.sin(th)))], [T, v], dict=True)
    args = (L, th, m)
    return [(lam(args, s_[T]), lam(args, s_[v]), lam(args, 2 * sp.pi * L * sp.sin(th) / s_[v])) for s_ in sols]


def g02_t06(p):
    a = (p["L"], math.radians(p["th"]), p["m"])
    fT, fv, fP = [fs for fs in dg02_06() if fs[1](*a) > 0][0]  # the root with a positive speed
    return [[fT(*a)], [fv(*a)], [fP(*a)]]


@functools.cache
def dg02_07():
    m, M, a1, a2 = S("m M a1 a2")
    N, T = sp.symbols("N T")
    args = (m, M, a1, a2)
    return (
        lam(args, solve1(sp.Eq(N - m * G, m * a1), N)),
        lam(args, solve1(sp.Eq(N - m * G, m * (-a2)), N)),  # moving up, slowing: acceleration down
        lam(args, solve1(sp.Eq(T - (M + m) * G, (M + m) * a1), T)),
    )


def g02_t07(p):
    a = (p["m"], p["M"], p["a1"], p["a2"])
    return [[fn(*a)] for fn in dg02_07()]


@functools.cache
def dg02_08():
    m, M, mus, muk, F2 = S("m M mus muk F2")
    a, F_ = sp.symbols("a F_")
    amax = solve1(sp.Eq(mus * m * G, m * a), a)  # largest static friction on the top block
    Fmax = solve1(sp.Eq(F_, (M + m) * amax), F_)
    atop = solve1(sp.Eq(muk * m * G, m * a), a)
    abot = solve1(sp.Eq(F2 - muk * m * G, M * a), a)
    args = (m, M, mus, muk, F2)
    return [lam(args, e) for e in (Fmax, amax, atop, abot)]


def g02_t08(p):
    a = (p["m"], p["M"], p["mus"], mu_k(p, "mus", "dk"), p["F2"])
    return [[fn(*a)] for fn in dg02_08()]


# ---------------------------------------------------------------- G3 work and energy


@functools.cache
def dg03_01():
    k, x, m, L, muk, th = S("k x m L muk th")
    v, h = S("v h")
    E1 = k * x**2 / 2 - muk * m * G * L
    hh = solve1(sp.Eq(m * G * h, E1), h)
    args = (k, x, m, L, muk, th)
    return [lam(args, e) for e in (solve1(sp.Eq(k * x**2 / 2, m * v**2 / 2), v), solve1(sp.Eq(m * v**2 / 2, E1), v), hh, hh / sp.sin(th))]


def g03_t01(p):
    a = (p["k"], p["x"], p["m"], p["L"], p["muk"], math.radians(p["th"]))
    return [[fn(*a)] for fn in dg03_01()]


@functools.cache
def dg03_02(kind):
    a, b, c, x1, x2, m, v1 = S("a b c x1 x2 m v1")
    x = sp.Symbol("x")
    v = sp.Symbol("v", positive=True)
    W = sp.integrate(a + b * x if kind == 0 else c * x**2, (x, x1, x2))
    args = (a, b, c, x1, x2, m, v1)
    return lam(args, W), lam(args, solve1(sp.Eq(m * v1**2 / 2 + W, m * v**2 / 2), v)), lam(args, W / (x2 - x1))


def g03_t02(p):
    a = tuple(p[q] for q in ("a", "b", "c", "x1", "x2", "m", "v1"))
    return [[fn(*a)] for fn in dg03_02(int(p["kind"]))]


@functools.cache
def dg03_03():
    m, th, muk, v = S("m th muk v")
    T = sp.Symbol("T")
    TT = solve1(sp.Eq(T - m * G * sp.sin(th) - muk * m * G * sp.cos(th), 0), T)  # no net force along the track
    U = m * G * (v * t) * sp.sin(th)  # height after time t
    args = (m, th, muk, v)
    return lam(args, TT), lam(args, TT * v), lam(args, sp.diff(U, t))


def g03_t03(p):
    a = (p["m"], math.radians(p["th"]), p["muk"], p["v"])
    return [[fn(*a)] for fn in dg03_03()]


@functools.cache
def dg03_04():
    R, h, m = S("R h m")
    v = sp.Symbol("v", positive=True)
    H, N = sp.symbols("H N")
    vmin2 = solve1(sp.Eq(m * G, m * v**2 / R), v) ** 2  # N = 0 at the top
    hmin = solve1(sp.Eq(m * G * H, m * G * 2 * R + m * vmin2 / 2), H)
    vtop = solve1(sp.Eq(m * G * h, m * G * 2 * R + m * v**2 / 2), v)
    Ntop = solve1(sp.Eq(N + m * G, m * vtop**2 / R), N)
    vb = solve1(sp.Eq(m * G * h, m * v**2 / 2), v)
    Nbot = solve1(sp.Eq(N - m * G, m * vb**2 / R), N)
    args = (R, h, m)
    return [lam(args, e) for e in (hmin, vtop, Ntop, Nbot)]


def g03_t04(p):
    a = (p["R"], p["h"], p["m"])
    return [[fn(*a)] for fn in dg03_04()]


def g03_t05(p):
    U0, Um, Ux, x1, wd, E, m = (R_(p[q]) for q in ("U0", "Um", "Ux", "x1", "wd", "E", "m"))
    x = sp.Symbol("x", real=True)
    v = sp.Symbol("v", positive=True)
    left = U0 + (Um - U0) * x / x1  # straight segment (0, U0) → (x1, Um)
    right = Um + (Ux - Um) * (x - x1) / wd  # (x1, Um) → (x1 + wd, Ux)
    vv = solve1(sp.Eq(E, m * v**2 / 2 + left.subs(x, x1)), v)
    xL = solve1(sp.Eq(left, E), x)
    xR = solve1(sp.Eq(right, E), x)
    Fx = -sp.diff(right, x).subs(x, x1 + wd / 2)
    Kesc = right.subs(x, x1 + wd) - left.subs(x, x1)
    return [[float(vv)], [float(xL), float(xR)], [float(Fx)], [float(Kesc)]]


@functools.cache
def dg03_06():
    m, h, vb, muk = S("m h vb muk")
    W, d = sp.symbols("W d")
    Wc = solve1(sp.Eq(W, (m * vb**2 / 2 - 0) + (0 - m * G * h)), W)  # W_nc = ΔK + ΔU on the slide
    dd = solve1(sp.Eq(-muk * m * G * d, 0 - m * vb**2 / 2), d)
    Wt = solve1(sp.Eq(W, (0 - 0) + (0 - m * G * h)), W)
    args = (m, h, vb, muk)
    return [lam(args, e) for e in (Wc, dd, Wt)]


def g03_t06(p):
    a = (p["m"], p["h"], p["vb"], p["muk"])
    return [[fn(*a)] for fn in dg03_06()]


@functools.cache
def dg03_07():
    L, th0, m, d = S("L th0 m d")
    v = sp.Symbol("v", positive=True)
    T, c = sp.symbols("T c")
    drop = L - L * sp.cos(th0)  # height of the release point above the lowest point
    vv = solve1(sp.Eq(m * G * drop, m * v**2 / 2), v)
    r = L - d
    T1 = solve1(sp.Eq(T - m * G, m * vv**2 / L), T)
    T2 = solve1(sp.Eq(T - m * G, m * vv**2 / r), T)
    cphi = solve1(sp.Eq(m * G * r * (1 - c), m * vv**2 / 2), c)  # rises on the radius r until v = 0
    args = (L, th0, m, d)
    return lam(args, vv), lam(args, T1), lam(args, T2), lam(args, sp.acos(cphi) * 180 / sp.pi)


def g03_t07(p):
    a = (p["L"], math.radians(p["th0"]), p["m"], p["d"])
    return [[fn(*a)] for fn in dg03_07()]


# ---------------------------------------------------------------- G4 momentum


@functools.cache
def dg04_01():
    mg, M, hc = S("mg M hc")
    V, v = S("V v")
    m, h = mg / 1000, hc / 100
    VV = solve1(sp.Eq((m + M) * V**2 / 2, (m + M) * G * h), V)  # swing: energy
    vv = solve1(sp.Eq(m * v, (m + M) * VV), v)  # impact: momentum
    lost = 100 * (1 - ((m + M) * VV**2 / 2) / (m * vv**2 / 2))
    args = (mg, M, hc)
    return lam(args, VV), lam(args, vv), lam(args, lost)


def g04_t01(p):
    a = (p["mg"], p["M"], p["hc"])
    return [[fn(*a)] for fn in dg04_01()]


@functools.cache
def dg04_02():
    m1, m2 = S("m1 m2")
    v1, v2, a, b = sp.symbols("v1 v2 a b", real=True)
    sols = sp.solve([sp.Eq(m1 * v1 + m2 * v2, m1 * a + m2 * b), sp.Eq(m1 * v1**2 + m2 * v2**2, m1 * a**2 + m2 * b**2)], [a, b], dict=True)
    sol = [s_ for s_ in sols if sp.simplify(s_[a] - v1) != 0][0]  # not the "no collision" root
    args = (m1, m2, v1, v2)
    return lam(args, sol[a]), lam(args, sol[b]), lam(args, (m1 * v1 + m2 * v2) / (m1 + m2))


def g04_t02(p):
    f1, f2, fc = dg04_02()
    a = (p["m1"], p["m2"], p["v1"], p["v2"])
    return [[f1(*a), f2(*a)], [fc(*a)]]


@functools.cache
def dg04_03():
    m1, m2, v1 = S("m1 m2 v1")
    v2, V = sp.symbols("v2 V", real=True)
    VV = solve1(sp.Eq(m1 * v1 + m2 * v2, (m1 + m2) * V), V)
    dK = m1 * v1**2 / 2 + m2 * v2**2 / 2 - (m1 + m2) * VV**2 / 2
    args = (m1, m2, v1, v2)
    return lam(args, VV), lam(args, dK), lam(args, m2 * VV - m2 * v2)


def g04_t03(p):
    a = (p["m1"], p["m2"], p["v1"], p["v2"])
    return [[fn(*a)] for fn in dg04_03()]


@functools.cache
def dg04_04():
    mA, vA, mB, vB = S("mA vA mB vB")
    vx, vy = sp.symbols("vx vy", real=True)
    sol = sp.solve([sp.Eq(mA * vA, (mA + mB) * vx), sp.Eq(mB * vB, (mA + mB) * vy)], [vx, vy], dict=True)[0]
    V = sp.sqrt(sol[vx] ** 2 + sol[vy] ** 2)
    args = (mA, vA, mB, vB)
    return lam(args, V), lam(args, sp.atan2(sol[vy], sol[vx]) * 180 / sp.pi), lam(args, mA * vA**2 / 2 + mB * vB**2 / 2 - (mA + mB) * V**2 / 2)


def g04_t04(p):
    fV, fth, fK = dg04_04()
    a = (p["mA"], p["vA"], p["mB"], p["vB"])
    return [[fV(*a), fth(*a)], [fK(*a)]]


@functools.cache
def dg04_05():
    m1, m2, E = S("m1 m2 E")
    v1, v2 = S("v1 v2")
    sol = sp.solve([sp.Eq(0, m1 * v1 - m2 * v2), sp.Eq(E, m1 * v1**2 / 2 + m2 * v2**2 / 2)], [v1, v2], dict=True)[0]
    args = (m1, m2, E)
    return lam(args, sol[v1]), lam(args, sol[v2]), lam(args, m1 * sol[v1] ** 2 / 2)


def g04_t05(p):
    a = (p["m1"], p["m2"], p["E"])
    return [[fn(*a)] for fn in dg04_05()]


def g04_t06(p):
    Fm, m, vi = R_(p["Fm"]), R_(p["m"]), R_(p["vi"])
    t1, t2, t3 = (R_(p[q]) / 1000 for q in ("t1", "t2", "t3"))
    x = sp.Symbol("x", real=True)
    v = sp.Symbol("v")
    knots = [(0, 0), (t1, Fm), (t1 + t2, Fm), (t1 + t2 + t3, 0)]
    J = sum(sp.integrate(fa + (fb - fa) * (x - ta) / (tb - ta), (x, ta, tb)) for (ta, fa), (tb, fb) in zip(knots, knots[1:]))
    vf = solve1(sp.Eq(m * v - m * (-vi), J), v)  # impulse = change of momentum, ball arrives along −x
    return [[float(J)], [float(J / (t1 + t2 + t3))], [float(vf)]]


def g04_t07(p):
    ms = [R_(p[q]) for q in ("m1", "m2", "m3")]
    xs = [R_(p[q]) for q in ("x1", "x2", "x3")]
    ys = [R_(p[q]) for q in ("y1", "y2", "y3")]
    m4 = R_(p["m4"])
    x4, y4 = sp.symbols("x4 y4")
    M = sum(ms)
    Sx = sum(mi * xi for mi, xi in zip(ms, xs))
    Sy = sum(mi * yi for mi, yi in zip(ms, ys))
    X4 = solve1(sp.Eq((Sx + m4 * x4) / (M + m4), 0), x4)
    Y4 = solve1(sp.Eq((Sy + m4 * y4) / (M + m4), 0), y4)
    return [[float(Sx / M), float(Sy / M)], [float(X4), float(Y4)]]


@functools.cache
def dg04_08():
    m, M, L, s0 = S("m M L s0")
    db = sp.Symbol("db")  # boat displacement, + towards the dock; the person moves L + db
    D = solve1(sp.Eq(m * (L + db) + M * db, 0), db)  # centre of mass stays put
    args = (m, M, L, s0)
    return lam(args, -D), lam(args, L + D), lam(args, s0 - D)


def g04_t08(p):
    a = (p["m"], p["M"], p["L"], p["s0"])
    return [[fn(*a)] for fn in dg04_08()]


# ---------------------------------------------------------------- G5 conceptual traps


def g05_t01(p):
    mT, mc = R_(p["mT"]), R_(p["mc"])
    Ftc, Fct, dt = sp.symbols("Ftc Fct dt")
    # no external horizontal force: the total momentum change Ftc·dt + Fct·dt vanishes
    Fct_ = solve1(sp.Eq(Ftc * dt + Fct * dt, 0), Fct)
    ratio_F = sp.simplify(sp.Abs(Fct_ / Ftc))
    ratio_a = sp.simplify((sp.Abs(Ftc) / mc) / (sp.Abs(Fct_) / mT))
    return [has("equal in size and opposite") if ratio_F == 1 else has("larger"), [float(ratio_a)]]


def g05_t02(p):
    v0 = R_(p["v0"])
    v = v0 - G * t
    ttop = solve1(sp.Eq(v, 0), t)
    acc = sp.diff(v, t).subs(t, ttop)
    return [has("v = 0 and a = 9.81 m/s² downward") if v.subs(t, ttop) == 0 and acc == -G else has("?"), [float(ttop)]]


def g05_t03(p):
    m, th, d = R_(p["m"]), R_(p["th"]) * sp.pi / 180, R_(p["d"])
    along = sp.Matrix([sp.cos(th), -sp.sin(th)])  # down the ramp
    Nvec = m * G * sp.cos(th) * sp.Matrix([sp.sin(th), sp.cos(th)])
    Wn = sp.simplify(Nvec.dot(d * along))
    Wg = (m * G * sp.Matrix([0, -1])).dot(d * along)
    return [has("Zero") if Wn == 0 else has("?"), [float(Wg)]]


def g05_t04(p):
    m1, m2, v1 = R_(p["m1"]), R_(p["m2"]), R_(p["v1"])
    a, b = sp.symbols("a b", real=True)
    K0 = m1 * v1**2 / 2
    if int(p["el"]) == 1:
        sols = sp.solve([sp.Eq(m1 * v1, m1 * a + m2 * b), sp.Eq(K0, m1 * a**2 / 2 + m2 * b**2 / 2)], [a, b], dict=True)
        s_ = [x_ for x_ in sols if x_[b] != 0][0]
    else:
        s_ = sp.solve([sp.Eq(m1 * v1, m1 * a + m2 * b), sp.Eq(a, b)], [a, b], dict=True)[0]
    K1 = m1 * s_[a] ** 2 / 2 + m2 * s_[b] ** 2 / 2
    text = "Both momentum and kinetic energy are conserved." if sp.simplify(K1 - K0) == 0 else "Momentum is conserved; kinetic energy is not."
    return [has(text), [float(K1)]]


def g05_t05(p):
    m = R_(p["mc"] if int(p["s"]) == 0 else p["mr"])
    a = R_(p["a"])
    fr = sp.Symbol("fr")
    f_ = solve1(sp.Eq(fr, m * a), fr)  # the only horizontal external force, + forwards
    return [has("Forwards") if f_ > 0 else has("Backwards"), [float(abs(f_))]]


def g05_t06(p):
    m, a = R_(p["m"]), R_(p["a"])
    s_ = int(p["s"])
    moving_up = s_ in (0, 2)
    speeding = s_ in (1, 2)
    ay_ = a if moving_up == speeding else -a  # speeding up: a along v; slowing down: against v
    N = sp.Symbol("N")
    NN = solve1(sp.Eq(N - m * G, m * ay_), N)
    return [has("Less than m g") if NN < m * G else has("More than m g"), [float(NN)]]


def g05_t07(p):
    H, v = R_(p["H"]), R_(p["v"])
    t_drop = solve1(sp.Eq(H, G * t**2 / 2), t)
    t_throw = solve1(sp.Eq(H - 0 * t, G * t**2 / 2), t)  # the horizontal throw adds no vertical velocity
    return [has("same time") if t_drop == t_throw else has("?"), [float(t_drop)], [float(v * t_throw)]]


def g05_t08(p):
    v0, al = R_(p["v0"]), R_(p["al"]) * sp.pi / 180
    vx = v0 * sp.cos(al)
    vy = v0 * sp.sin(al) - G * t
    ttop = solve1(sp.Eq(vy, 0), t)
    acc = sp.diff(vy, t)
    ok = sp.simplify(vy.subs(t, ttop)) == 0 and acc == -G and vx != 0
    return [has("Velocity horizontal, v₀ cos α; acceleration g") if ok else has("?"), [float(sp.sqrt(vx**2 + vy.subs(t, ttop) ** 2))]]


def g05_t09(p):
    F_ = R_(p["F"])
    T = sp.Symbol("T")
    return [choice_value(solve1(sp.Eq(T - F_, 0), T))]  # a piece of rope at rest: T − F = 0


def g05_t10(p):
    c, k, x, m = R_(p["c"]), R_(p["ks"]), R_(p["x"]) / 100, R_(p["m"])
    s_ = sp.Symbol("s_")
    U = lambda X: sp.integrate(k * s_, (s_, 0, X))  # noqa: E731
    v = sp.Symbol("v", positive=True)
    return [choice_value(sp.simplify(U(c * x) / U(x))), [float(solve1(sp.Eq(U(c * x), m * v**2 / 2), v))]]


def g05_t11(p):
    m, v, e = R_(p["m"]), R_(p["v"]), R_(p["e"])
    J_clay = m * 0 - m * (-v)
    J_rubber = m * (e * v) - m * (-v)
    return [has("The rubber ball") if J_rubber > J_clay else has("clay"), [float(J_rubber)]]


def g05_t12(p):
    v0, al, fr = R_(p["v0"]), R_(p["al"]) * sp.pi / 180, R_(p["fr"])
    tt = sp.Symbol("tt", positive=True)
    T = solve1(sp.Eq(v0 * sp.sin(al) * tt - G * tt**2 / 2, 0), tt)  # flight time of the unexploded shell
    R = v0 * sp.cos(al) * T
    xB = sp.Symbol("xB")
    sol = solve1(sp.Eq(fr * R / 2 + (1 - fr) * xB, R), xB)  # both land together; centre of mass at R
    return [has("original parabola"), [float(sol)]]


def g05_t13(p):
    c, v1, d1 = R_(p["c"]), R_(p["v1"]) * sp.Rational(5, 18), R_(p["d1"])
    Fb, mm = S("Fb mm")
    Fb_ = solve1(sp.Eq(-Fb * d1, 0 - mm * v1**2 / 2), Fb)
    dd = sp.Symbol("dd")
    d2 = solve1(sp.Eq(-Fb_ * dd, 0 - mm * (c * v1) ** 2 / 2), dd)
    return [choice_value(sp.simplify(d2 / d1)), [float(d2)]]


@functools.cache
def dg05_14():
    m, th, R = S("m th R")
    N, v = S("N v")
    sols = sp.solve([sp.Eq(N * sp.cos(th), m * G), sp.Eq(N * sp.sin(th), m * v**2 / R)], [N, v], dict=True)
    sol = [s_ for s_ in sols if s_[v].subs({th: 0.5, R: 100}).is_positive][0]
    args = (m, th, R)
    return lam(args, sol[N]), lam(args, sol[v])


def g05_t14(p):
    fN, fv = dg05_14()
    a = (p["m"], math.radians(p["th"]), p["R"])
    return [has("horizontal component of the normal force"), [fN(*a)], [fv(*a)]]


GIANCOLI_FUNCS = {fn.__name__.replace("_", "-"): fn for fn in (
    g01_t01, g01_t02, g01_t03, g01_t04, g01_t05, g01_t06, g01_t07,
    g02_t01, g02_t02, g02_t03, g02_t04, g02_t05, g02_t06, g02_t07, g02_t08,
    g03_t01, g03_t02, g03_t03, g03_t04, g03_t05, g03_t06, g03_t07,
    g04_t01, g04_t02, g04_t03, g04_t04, g04_t05, g04_t06, g04_t07, g04_t08,
    g05_t01, g05_t02, g05_t03, g05_t04, g05_t05, g05_t06, g05_t07, g05_t08, g05_t09, g05_t10, g05_t11, g05_t12, g05_t13, g05_t14,
)}
# angle fields compared modulo a full turn: (twin, part, field)
GIANCOLI_ANGLES = {("g01-t01", 2, 0), ("g01-t02", 3, 0), ("g01-t07", 3, 0), ("g02-t01", 0, 0), ("g02-t04", 0, 0), ("g03-t07", 3, 0), ("g04-t04", 0, 1)}


FUNCS = {
    **{
        f"p00-t{k:02d}": fn
        for k, fn in enumerate((p00_t01, p00_t02, p00_t03, p00_t04, p00_t05, p00_t06, p00_t07, p00_t08, p00_t09, p00_t10, p00_t11, p00_t12), start=1)
    },
    **{
        f"p01-{fn.__name__}": fn
        for fn in (t01, t02, t03, t04, t05, t06, t07, t08, t09, t10, t11, t12, t13, t14, t15, t16, t17, t18, t19, t20, t21, t22, t23, t24, t25, tE1, tE2)
    },
    **{f"p02-t{k:02d}": globals()[f"p02_t{k:02d}"] for k in range(1, 16)},
    **{f"p04-t{k:02d}": globals()[f"p04_t{k:02d}"] for k in range(1, 23)},
    **GIANCOLI_FUNCS,
}
IDENT = re.compile(r"[A-Za-z_][A-Za-z0-9_]*")
FUNC_NAMES = {"sqrt", "sin", "cos", "tan", "atan", "asin", "acos", "exp", "log", "ln", "pi", "abs"}

# ---------------------------------------------------------------- comparison


@functools.cache
def expr_equal(ts_src, py_src):
    """Symbolic equality, with a numeric fallback at random points (atan forms do not always simplify)."""
    names = sorted((set(IDENT.findall(ts_src)) | set(IDENT.findall(py_src))) - FUNC_NAMES)
    syms = {nm: sp.Symbol(nm, positive=True) for nm in names}
    a_ = sp.sympify(ts_src.replace("^", "**"), locals=syms)
    b_ = sp.sympify(py_src.replace("^", "**"), locals=syms)
    if sp.simplify(a_ - b_) == 0:
        return True
    rnd = random.Random(1)
    for _ in range(12):
        vals = {syms[nm]: rnd.uniform(0.3, 1.2) for nm in names}
        if abs(complex(sp.N((a_ - b_).subs(vals)))) > 1e-9 * max(1.0, abs(complex(sp.N(b_.subs(vals))))):
            return False
    return True


def close(got, want, rel=1e-6, absol=1e-9):
    return abs(got - want) <= max(absol, rel * abs(want))


def close_angle(got, want):
    d = abs((got - want + 180) % 360 - 180)
    return d < 1e-6 or close(got, want)


def is_angle(tid, j):
    return (tid in ("p02-t04", "p04-t21") and j == 1) or (tid == "p01-t11" and j == 3) or (tid == "p01-tE1" and j == 1) or (tid in ("p00-t06", "p00-t07") and j == 1)


def main():
    records = json.load(sys.stdin)
    mismatches = []
    checked = 0
    twins = set()
    for rec in records:
        tid = rec["id"]
        fn = FUNCS.get(tid)
        if fn is None:
            mismatches.append(f"{tid}: no SymPy reference")
            continue
        twins.add(tid)
        p = rec["p"]
        ref = fn(p)
        if len(ref) != len(rec["answers"]):
            mismatches.append(f"{tid}: {len(rec['answers'])} parts in TS, {len(ref)} in SymPy")
            continue
        for i, (ts, py) in enumerate(zip(rec["answers"], ref)):
            if py is None or ts is None:
                if (py is None) != (ts is None):
                    mismatches.append(f"{tid} part {i}: one side has no answer")
                continue
            if isinstance(py, dict) and "unit" in py:
                checked += 1
                if not isinstance(ts, dict) or "unit" not in ts:
                    mismatches.append(f"{tid} part {i}: expected unit answer, got {ts}")
                    continue
                try:
                    got = parse_si_unit(ts["unit"])
                except Exception as e:
                    mismatches.append(f"{tid} seed {rec['seed']} part {i}: could not parse unit {ts['unit']!r}: {e}")
                    continue
                if sp.simplify(got / py["unit"]) != 1:
                    mismatches.append(f"{tid} seed {rec['seed']} part {i}: unit {ts['unit']} ({got}) ≠ SymPy {py['unit']}")
                continue
            if isinstance(py, dict) and "forces" in py:
                checked += 1
                if not isinstance(ts, dict) or sorted(ts.get("forces", [])) != sorted(py["forces"]):
                    mismatches.append(f"{tid} seed {rec['seed']} part {i}: forces {ts} ≠ SymPy-side model {sorted(py['forces'])}")
                continue
            if isinstance(py, dict) and "text_has" in py:
                checked += 1
                text = re.sub(r"\s+", "", (rec.get("choiceTexts") or [None] * len(ref))[i] or "")
                if re.sub(r"\s+", "", py["text_has"]) not in text:
                    mismatches.append(f"{tid} seed {rec['seed']} part {i}: model answer {text!r} does not say {py['text_has']!r}")
                continue
            if isinstance(py, dict) and "unit_choice" in py:
                checked += 1
                text = (rec.get("choiceTexts") or [None] * len(ref))[i] or ""
                rhs = text.split("=", 1)[-1].strip()
                try:
                    got = parse_si_unit(rhs, base_only=py["base_only"])
                except Exception as e:
                    mismatches.append(f"{tid} seed {rec['seed']} part {i}: could not parse choice {text!r}: {e}")
                    continue
                if sp.simplify(got / py["unit_choice"]) != 1:
                    mismatches.append(f"{tid} seed {rec['seed']} part {i}: choice {text!r} ({got}) ≠ SymPy {py['unit_choice']}")
                continue
            if isinstance(py, dict) and "choice_value" in py:
                checked += 1
                values = (rec.get("options") or [None] * len(ref))[i]
                if values is None or values[int(ts[0])] is None:
                    mismatches.append(f"{tid} seed {rec['seed']} part {i}: choice has no option values")
                elif not close(values[int(ts[0])], py["choice_value"]):
                    mismatches.append(f"{tid} seed {rec['seed']} part {i}: chosen option {values[int(ts[0])]} ≠ SymPy {py['choice_value']}")
                continue
            if isinstance(ts, str):
                checked += 1
                if not expr_equal(ts, py):
                    mismatches.append(f"{tid} seed {rec['seed']} part {i}: TS {ts} ≠ SymPy {py}")
                continue
            if tid == "p01-t20":
                values = rec["options"][i]
                checked += 1
                if not close(values[int(ts[0])], py[0]):
                    mismatches.append(f"{tid} seed {rec['seed']}: chosen option {values[int(ts[0])]} ≠ SymPy {py[0]}")
                continue
            if len(ts) != len(py):
                mismatches.append(f"{tid} part {i}: {len(ts)} values in TS, {len(py)} in SymPy")
                continue
            for j, (u, w) in enumerate(zip(ts, py)):
                checked += 1
                ok = close_angle(u, w) if is_angle(tid, j) or (tid, i, j) in GIANCOLI_ANGLES else close(u, float(w))
                if not ok:
                    mismatches.append(f"{tid} seed {rec['seed']} part {i} field {j}: TS {u} ≠ SymPy {w} (p = {p})")
    print(json.dumps({"mismatches": mismatches, "checked": checked, "twins": len(twins)}))


if __name__ == "__main__":
    main()
