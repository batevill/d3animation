"""Deterministic Math Q&A Problem & Multiple-Choice Variant Generator (0..1000)."""
import random

try:
    from math_common import LETTERS, OP_SYMBOLS
except ImportError:
    from .math_common import LETTERS, OP_SYMBOLS

LEVEL_MAX = {
    "easy": 20,
    "medium": 100,
    "hard": 1000,
}

VISUAL_THEMES = ["apples", "stars", "blocks", "candies"]


def parse_ops(ops_arg):
    raw = str(ops_arg or "mixed").strip().lower()
    tokens = [t.strip() for t in raw.replace("+", ",").split(",") if t.strip()]
    alias = {
        "addition": "add",
        "plus": "add",
        "sub": "sub",
        "subtraction": "sub",
        "minus": "sub",
        "mul": "mul",
        "multiply": "mul",
        "multiplication": "mul",
        "times": "mul",
        "div": "div",
        "divide": "div",
        "division": "div",
        "multi": "multi",
        "mixed": "mixed",
        "all": "all",
    }
    expanded = []
    for tok in tokens:
        norm = alias.get(tok, tok)
        if norm == "mixed":
            expanded.extend(["add", "sub", "mul", "div"])
        elif norm == "all":
            expanded.extend(["add", "sub", "mul", "div", "multi"])
        elif norm in ("add", "sub", "mul", "div", "multi"):
            expanded.append(norm)
    deduped = []
    for op in expanded:
        if op not in deduped:
            deduped.append(op)
    return deduped or ["add", "sub", "mul", "div"]


def _safe_randint(rng, lo, hi):
    a = min(lo, hi)
    b = max(lo, hi)
    return rng.randint(a, b)


def _gen_single_op(op, level, min_val, max_val, rng):
    lo = max(0, min(1000, min_val))
    hi = max(lo, min(1000, max_val))

    if op == "add":
        if hi <= 20 and lo <= 10:
            a_lo = max(1, lo) if hi >= 2 else lo
            a_hi = min(10, hi)
            a = _safe_randint(rng, min(a_lo, a_hi), a_hi)
            b_max = max(0, hi - a)
            b_lo = 1 if (b_max >= 1 and rng.random() < 0.92) else 0
            b = _safe_randint(rng, min(b_lo, b_max), b_max)
        else:
            min_op = lo if lo * 2 <= hi else (1 if hi >= 2 else 0)
            a_hi = max(min_op, hi - min_op)
            a = _safe_randint(rng, min_op, a_hi)
            b_max = max(0, hi - a)
            b_lo = min(min_op, b_max)
            b = _safe_randint(rng, b_lo, b_max)
        ans = a + b
        return {"operands": [a, b], "ops": ["add"], "answer": ans}

    if op == "sub":
        min_a = min(hi, max(lo + 1, 2 if hi >= 4 else lo))
        a = _safe_randint(rng, min_a, hi)
        b_lo = 1 if (a >= 2 and rng.random() < 0.92) else 0
        b_hi = a if rng.random() < 0.08 else max(b_lo, a - 1)
        b = _safe_randint(rng, min(b_lo, b_hi), min(a, b_hi))
        ans = a - b
        return {"operands": [a, b], "ops": ["sub"], "answer": ans}

    if op == "mul":
        if hi <= 20:
            f_max = max(1, min(5, hi))
        elif hi <= 100:
            f_max = 10
        else:
            f_max = 35
        a_lo = 2 if (f_max >= 2 and rng.random() < 0.90) else min(lo, f_max)
        a = _safe_randint(rng, min(a_lo, f_max), f_max)
        b_cap = hi if a == 0 else min(f_max, hi // max(1, a))
        b_lo = 2 if (b_cap >= 2 and rng.random() < 0.88) else (1 if b_cap >= 1 else 0)
        b = _safe_randint(rng, min(b_lo, b_cap), max(0, b_cap))
        ans = a * b
        return {"operands": [a, b], "ops": ["mul"], "answer": ans}

    if op == "div":
        if hi <= 20:
            b_max, ans_max = max(1, min(5, hi)), 6
        elif hi <= 100:
            b_max, ans_max = 10, 10
        else:
            b_max, ans_max = 25, 45
        b_lo = 2 if (b_max >= 2 and hi >= 2) else 1
        b = _safe_randint(rng, b_lo, max(b_lo, b_max))
        max_q = max(1, min(ans_max, max(1, hi // max(1, b))))
        q_lo = 2 if (max_q >= 2 and rng.random() < 0.85) else 1
        ans = _safe_randint(rng, min(q_lo, max_q), max_q)
        a = b * ans
        return {"operands": [a, b], "ops": ["div"], "answer": ans}

    raise ValueError(f"Unsupported single op: {op}")


def _gen_multi_op(level, min_val, max_val, rng):
    hi = max(4, min(1000, max_val))
    pattern = rng.choice(["add_sub", "sub_add", "mul_add", "mul_sub"])

    if pattern == "add_sub":
        a_cap = max(2, hi // 2)
        a = rng.randint(1, a_cap)
        b = rng.randint(1, max(1, hi - a))
        mid = a + b
        c = rng.randint(1, max(1, mid))
        return {"operands": [a, b, c], "ops": ["add", "sub"], "answer": mid - c}

    if pattern == "sub_add":
        a = rng.randint(2, max(2, int(hi * 0.75)))
        b = rng.randint(1, a)
        mid = a - b
        c = rng.randint(1, max(1, hi - mid))
        return {"operands": [a, b, c], "ops": ["sub", "add"], "answer": mid + c}

    if pattern == "mul_add":
        f_cap = 5 if hi <= 25 else (9 if hi <= 100 else 20)
        a = rng.randint(2, f_cap)
        b_cap = max(2, min(f_cap, max(2, (hi - 1) // max(1, a))))
        b = rng.randint(1, b_cap)
        mid = a * b
        rem = max(0, hi - mid)
        c = rng.randint(1 if rem >= 1 else 0, max(0, min(rem, 50 if hi <= 100 else 250)))
        return {"operands": [a, b, c], "ops": ["mul", "add"], "answer": mid + c}

    # mul_sub
    f_cap = 5 if hi <= 25 else (10 if hi <= 100 else 22)
    a = rng.randint(2, f_cap)
    b_cap = max(2, min(f_cap, max(2, hi // max(1, a))))
    b = rng.randint(2 if b_cap >= 2 else 1, b_cap)
    mid = a * b
    c = rng.randint(1, max(1, min(mid, 30 if hi <= 100 else 200)))
    return {"operands": [a, b, c], "ops": ["mul", "sub"], "answer": mid - c}


def generate_distractors(problem, choices_count, rng):
    ans = problem["answer"]
    operands = problem["operands"]
    ops = problem["ops"]
    candidates = []

    if len(ops) == 1:
        a, b = operands
        op = ops[0]
        if op == "add":
            if a >= b:
                candidates.append(a - b)
            candidates.extend([ans + 1, ans - 1, ans + 2, ans - 2, ans + 10, ans - 10])
        elif op == "sub":
            candidates.append(a + b)
            candidates.extend([ans + 1, ans - 1, ans + 2, ans - 2, ans + 10, ans - 10])
        elif op == "mul":
            candidates.extend([a + b, (a + 1) * b, max(0, a - 1) * b, a * (b + 1), a * max(0, b - 1)])
            candidates.extend([ans + b, ans - b, ans + 2, ans - 2, ans + 10, ans - 10])
        elif op == "div":
            candidates.extend([ans + 1, ans - 1, ans + 2, ans - 2, b, a - b])
            if b * 2 <= 1000:
                candidates.append(ans + b)
    else:
        candidates.extend([ans + 1, ans - 1, ans + 2, ans - 2, ans + 5, ans - 5, ans + 10, ans - 10])
        if ops[0] == "mul":
            candidates.extend([operands[0] + operands[1] + operands[2], operands[0] * operands[1]])

    if 10 <= ans <= 99:
        t, o = divmod(ans, 10)
        if t != o:
            candidates.append(o * 10 + t)

    if ans > 100:
        candidates.extend([ans + 100, ans - 100, ans + 20, ans - 20, ans + 10, ans - 10])

    # Keep valid unique distractors in 0..1000 != ans
    pool = []
    seen = {ans}
    for val in candidates:
        if isinstance(val, int) and 0 <= val <= 1000 and val not in seen:
            seen.add(val)
            pool.append(val)

    rng.shuffle(pool)
    needed = max(2, min(4, choices_count)) - 1
    chosen = pool[:needed]

    # Fallback nearby offsets if pool wasn't enough
    spread = 4 if ans <= 20 else (15 if ans <= 100 else 50)
    attempts = 0
    while len(chosen) < needed:
        attempts += 1
        step = rng.randint(1, spread + attempts // 4)
        cand = ans + rng.choice([-1, 1]) * step
        if 0 <= cand <= 1000 and cand not in seen:
            seen.add(cand)
            chosen.append(cand)

    return chosen


def can_use_visual_aid(problem, visual_mode="auto"):
    mode = str(visual_mode or "auto").lower()
    if mode == "off":
        return False
    ops = problem["ops"]
    operands = problem["operands"]
    ans = problem["answer"]
    if len(ops) != 1:
        return False
    a, b = operands
    op = ops[0]
    if op == "add":
        ok = a <= 12 and b <= 12 and ans <= 20
    elif op == "sub":
        ok = 1 <= a <= 20 and b <= a
    elif op == "mul":
        ok = 1 <= a <= 6 and 1 <= b <= 6 and ans <= 25
    elif op == "div":
        ok = 2 <= a <= 20 and 2 <= b <= 6 and ans <= 10
    else:
        ok = False
    return ok


def format_expression(operands, ops):
    parts = [str(operands[0])]
    for i, op in enumerate(ops):
        parts.append(OP_SYMBOLS[op])
        parts.append(str(operands[i + 1]))
    return " ".join(parts)


def generate_problems(
    count=1,
    ops_arg="mixed",
    level="medium",
    min_val=None,
    max_val=None,
    choices_count=3,
    visual_aid="auto",
    seed=None,
):
    actual_seed = seed if seed is not None else random.SystemRandom().randint(10000, 99999)
    rng = random.Random(actual_seed)

    norm_level = level if level in LEVEL_MAX else "medium"
    hi_default = LEVEL_MAX[norm_level]
    lo = 0 if min_val is None else max(0, min(1000, int(min_val)))
    hi = hi_default if max_val is None else max(lo, min(1000, int(max_val)))
    safe_choices = 4 if int(choices_count) >= 4 else 3

    op_list = parse_ops(ops_arg)
    # Balanced letter schedule so correct letter A/B/C(/D) rotates evenly
    letters = LETTERS[:safe_choices]
    letter_bag = []

    problems = []
    seen_sigs = set()

    for idx in range(max(1, int(count))):
        if not letter_bag:
            letter_bag = list(letters)
            rng.shuffle(letter_bag)
        correct_letter = letter_bag.pop()

        # Cycle ops smoothly when mixed so all ops appear evenly
        target_op = op_list[idx % len(op_list)] if len(op_list) > 1 else op_list[0]

        chosen_prob = None
        for attempt in range(80):
            op_pick = target_op if attempt < 45 else rng.choice(op_list)
            raw = (
                _gen_multi_op(norm_level, lo, hi, rng)
                if op_pick == "multi"
                else _gen_single_op(op_pick, norm_level, lo, hi, rng)
            )
            sig = (tuple(raw["operands"]), tuple(raw["ops"]))
            if sig not in seen_sigs or attempt >= 75:
                seen_sigs.add(sig)
                chosen_prob = raw
                break

        distractors = generate_distractors(chosen_prob, safe_choices, rng)
        correct_idx = letters.index(correct_letter)
        option_vals = []
        d_iter = iter(distractors)
        for j in range(safe_choices):
            option_vals.append(chosen_prob["answer"] if j == correct_idx else next(d_iter))

        options = [
            {"letter": letters[j], "value": option_vals[j], "isCorrect": j == correct_idx}
            for j in range(safe_choices)
        ]

        expr = format_expression(chosen_prob["operands"], chosen_prob["ops"])
        use_visual = can_use_visual_aid(chosen_prob, visual_aid)
        visual_theme = VISUAL_THEMES[(idx + actual_seed) % len(VISUAL_THEMES)]

        problems.append({
            "index": idx,
            "operands": chosen_prob["operands"],
            "ops": chosen_prob["ops"],
            "primaryOp": chosen_prob["ops"][0] if len(chosen_prob["ops"]) == 1 else "multi",
            "answer": chosen_prob["answer"],
            "expression": expr,
            "questionText": f"{expr} = ?",
            "solvedText": f"{expr} = {chosen_prob['answer']}",
            "options": options,
            "correctLetter": correct_letter,
            "correctIndex": correct_idx,
            "visualAid": use_visual,
            "visualTheme": visual_theme,
        })

    return actual_seed, problems
