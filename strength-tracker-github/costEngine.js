// Cost engine for the Strength Tracker app.
// Pure functions only — no React, no state.
// Calculates exercise/session intensity cost using:
//   Cost = volume_load × tier_multiplier × intensity_modifier
// Then provides status indicators and educational suggestions
// to help users understand the systemic impact of their choices.

import { TIER_INFO, findExerciseById } from './exerciseLibrary';

// ─── Intensity Modifier ──────────────────────────────────────────
// Reflects the disproportionate fatigue from heavy loads.
// Source: Prilepin's chart, NSCA Essentials of Strength Training.
export const getIntensityModifier = (percentage) => {
  if (percentage == null) return 1.0;
  if (percentage < 0.60) return 0.9;
  if (percentage < 0.75) return 1.0;
  if (percentage < 0.85) return 1.15;
  if (percentage < 0.92) return 1.35;
  return 1.6;
};

// ─── Single Exercise Cost ────────────────────────────────────────
// Inputs:
//   exercise: { id, tier, isBodyweight, ... }
//   sets, reps: numeric (reps may be a string like "6 each leg" — handled)
//   percentage: 0-1 (e.g. 0.75) or null for bodyweight
//   oneRM: number (kg) — relevant 1RM for the lift, or 0 for bodyweight
//   addedWeight: number (kg) — extra load on bodyweight exercises (e.g., weighted dips)
//   bodyweight: number (kg) — user's bodyweight, used for bodyweight exercises
//
// Returns a numeric cost score (higher = more systemic load).
export const calculateExerciseCost = ({ exercise, sets, reps, percentage, oneRM, addedWeight = 0 }, bodyweight = 70) => {
  if (!exercise) return 0;

  const tier = TIER_INFO[exercise.tier] || TIER_INFO[3];

  // Parse reps — handle "6 each leg" style strings
  let numericReps = reps;
  let perSideMultiplier = 1;
  if (typeof reps === 'string') {
    const eachLegMatch = reps.match(/(\d+)\s*each/i);
    if (eachLegMatch) {
      numericReps = parseInt(eachLegMatch[1], 10);
      perSideMultiplier = 2; // both legs
    } else {
      numericReps = parseInt(reps, 10) || 0;
    }
  }

  // Determine effective weight
  let effectiveWeight;
  if (exercise.isBodyweight) {
    effectiveWeight = bodyweight + (addedWeight || 0);
  } else {
    effectiveWeight = (oneRM || 0) * (percentage || 0);
  }

  const volumeLoad = sets * numericReps * perSideMultiplier * effectiveWeight;
  const intensityMod = exercise.isBodyweight ? 1.0 : getIntensityModifier(percentage);
  const tierMod = tier.multiplier;

  return Math.round(volumeLoad * tierMod * intensityMod);
};

// ─── Session Cost ────────────────────────────────────────────────
// Sums all exercises in a session.
export const calculateSessionCost = (exercises, oneRepMaxes, bodyweight = 70) => {
  if (!exercises || exercises.length === 0) return 0;
  return exercises.reduce((total, ex) => {
    const oneRM = ex.oneRMKey ? (oneRepMaxes[ex.oneRMKey] || 0) : 0;
    return total + calculateExerciseCost({
      exercise: ex.exercise,
      sets: ex.sets,
      reps: ex.reps,
      percentage: ex.percentage,
      oneRM,
      addedWeight: ex.addedWeight,
    }, bodyweight);
  }, 0);
};

// ─── Cost Status ─────────────────────────────────────────────────
// Compares current cost against baseline and returns a status object.
// Includes educational message explaining the why.
export const getCostStatus = (currentCost, baselineCost) => {
  if (baselineCost === 0) {
    return { status: 'green', deltaPercent: 0, message: 'No baseline to compare against.' };
  }
  const delta = (currentCost - baselineCost) / baselineCost;
  const deltaPercent = Math.round(delta * 100);

  if (delta <= 0.05) {
    return {
      status: 'green',
      deltaPercent,
      message: deltaPercent <= -5
        ? `${Math.abs(deltaPercent)}% below baseline. Lighter than prescribed — good for recovery.`
        : 'Within prescribed envelope. Your body is set up to recover from this.',
    };
  }
  if (delta <= 0.15) {
    return {
      status: 'yellow',
      deltaPercent,
      message: `+${deltaPercent}% above baseline. Manageable, but watch for fatigue carrying into your next session. Consider reducing one of your other gym days slightly.`,
    };
  }
  return {
    status: 'red',
    deltaPercent,
    message: `+${deltaPercent}% above baseline. This is significant systemic load. Heavy compounds and high intensity stack faster than they look — recovery may suffer for several days. The "more is better" instinct is wrong here.`,
  };
};

// ─── Educational Suggestions ─────────────────────────────────────
// Generates concrete, actionable suggestions to rebalance the rest of the week.
// Returns an array of suggestions: [{ id, targetSession, action, exerciseId, description, reasoning }]
//
// Inputs:
//   modifiedSessionKey: 'sessionA' | 'sessionB' | 'sessionC'
//   modifiedExercises: current modified exercise list for that session
//   baselineExercises: prescribed exercise list for that session
//   weekState: { sessionA: [...], sessionB: [...], sessionC: [...] } - other sessions current state
//   oneRepMaxes, bodyweight: for cost calc
//
// Heuristics:
//   - If user added/upgraded a Tier 1 → suggest reducing matching pattern in next session
//   - If volume jumped significantly → suggest dropping one set from highest-cost ex in next session
//   - If intensity went up → suggest reducing intensity on next session of similar pattern
export const suggestRebalance = ({
  modifiedSessionKey,
  modifiedExercises,
  baselineExercises,
  otherSessions, // { sessionA: [...], sessionB: [...], sessionC: [...] } excluding the modified one
  oneRepMaxes,
  bodyweight,
}) => {
  const suggestions = [];
  const baselineCost = calculateSessionCost(baselineExercises, oneRepMaxes, bodyweight);
  const currentCost = calculateSessionCost(modifiedExercises, oneRepMaxes, bodyweight);
  const delta = (currentCost - baselineCost) / Math.max(baselineCost, 1);

  if (delta <= 0.05) return []; // green zone — no suggestions needed

  // Detect what changed
  const baselineTierCounts = countByTier(baselineExercises);
  const currentTierCounts = countByTier(modifiedExercises);
  const tier1Added = (currentTierCounts[1] || 0) - (baselineTierCounts[1] || 0);
  const tier2Added = (currentTierCounts[2] || 0) - (baselineTierCounts[2] || 0);

  const sessionLabels = {
    sessionA: 'Monday Session A',
    sessionB: 'Wednesday Session B',
    sessionC: 'Friday Session C',
  };

  // Heuristic 1: Tier 1 added → suggest reducing or rotating Tier 1 in another session
  if (tier1Added > 0) {
    Object.keys(otherSessions || {}).forEach((sessionKey) => {
      const sessionExercises = otherSessions[sessionKey];
      if (!sessionExercises) return;
      const tier1InOther = sessionExercises.find(ex => ex.exercise && ex.exercise.tier === 1);
      if (tier1InOther) {
        suggestions.push({
          id: `t1_swap_${sessionKey}_${tier1InOther.exercise.id}`,
          targetSession: sessionKey,
          action: 'reduce_intensity',
          exerciseId: tier1InOther.exercise.id,
          description: `Reduce ${tier1InOther.exercise.name} on ${sessionLabels[sessionKey]} to a Tier 2 variant or drop %1RM by 5–10%`,
          reasoning: 'Multiple Tier 1 exposures per week compound CNS fatigue.',
        });
      }
    });
  }

  // Heuristic 2: Volume jumped significantly → suggest dropping a set from highest-cost ex elsewhere
  if (delta > 0.10) {
    Object.keys(otherSessions || {}).forEach((sessionKey) => {
      const sessionExercises = otherSessions[sessionKey];
      if (!sessionExercises || sessionExercises.length === 0) return;
      // Find highest-cost exercise in that session
      const exWithCosts = sessionExercises.map(ex => ({
        ex,
        cost: calculateExerciseCost({
          exercise: ex.exercise,
          sets: ex.sets,
          reps: ex.reps,
          percentage: ex.percentage,
          oneRM: ex.oneRMKey ? (oneRepMaxes[ex.oneRMKey] || 0) : 0,
          addedWeight: ex.addedWeight,
        }, bodyweight),
      }));
      const highest = exWithCosts.sort((a, b) => b.cost - a.cost)[0];
      if (highest && highest.ex.sets > 1) {
        suggestions.push({
          id: `set_drop_${sessionKey}_${highest.ex.exercise.id}`,
          targetSession: sessionKey,
          action: 'remove_set',
          exerciseId: highest.ex.exercise.id,
          description: `Drop 1 set from ${highest.ex.exercise.name} on ${sessionLabels[sessionKey]} (currently ${highest.ex.sets} sets → ${highest.ex.sets - 1})`,
          reasoning: 'Reducing volume on the heaviest exercise of the next session offsets the added load most efficiently.',
        });
      }
    });
  }

  // Heuristic 3: Red zone → suggest skipping an accessory altogether
  if (delta > 0.15) {
    Object.keys(otherSessions || {}).forEach((sessionKey) => {
      const sessionExercises = otherSessions[sessionKey];
      if (!sessionExercises) return;
      const accessory = sessionExercises.find(ex => ex.exercise && ex.exercise.tier >= 3 && ex.exercise.id !== 'dips' && ex.exercise.id !== 'pull_ups');
      if (accessory) {
        suggestions.push({
          id: `skip_${sessionKey}_${accessory.exercise.id}`,
          targetSession: sessionKey,
          action: 'skip_exercise',
          exerciseId: accessory.exercise.id,
          description: `Skip ${accessory.exercise.name} on ${sessionLabels[sessionKey]} this week`,
          reasoning: 'In red-zone weeks, dropping an accessory protects recovery without compromising the main lifts.',
        });
      }
    });
  }

  // Deduplicate by id
  const seen = new Set();
  return suggestions.filter(s => {
    if (seen.has(s.id)) return false;
    seen.add(s.id);
    return true;
  });
};

// ─── Helpers ──────────────────────────────────────────────────────
const countByTier = (exercises) => {
  const counts = {};
  (exercises || []).forEach(ex => {
    if (!ex.exercise) return;
    counts[ex.exercise.tier] = (counts[ex.exercise.tier] || 0) + 1;
  });
  return counts;
};

// Apply a suggestion to an exercise list, returning modified list
export const applySuggestion = (suggestion, sessionExercises) => {
  if (!sessionExercises) return sessionExercises;
  return sessionExercises.map(ex => {
    if (!ex.exercise || ex.exercise.id !== suggestion.exerciseId) return ex;

    if (suggestion.action === 'remove_set' && ex.sets > 1) {
      return { ...ex, sets: ex.sets - 1 };
    }
    if (suggestion.action === 'reduce_intensity' && ex.percentage) {
      return { ...ex, percentage: Math.max(0.5, ex.percentage - 0.075) };
    }
    if (suggestion.action === 'skip_exercise') {
      return null; // will be filtered out
    }
    return ex;
  }).filter(Boolean);
};
