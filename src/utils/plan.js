/**
 * Strategy coaching helpers. A plan's "pick" lists equations with use: true (needed),
 * false (not needed) or 'alt' (an optional second route, right either way).
 */
export const pickVerdict = (opt, picked) => opt.use === 'alt' || (opt.use === true) === picked.has(opt.eq)

export const picksAllRight = (plan, picked) => plan.pick.every((o) => pickVerdict(o, picked))
