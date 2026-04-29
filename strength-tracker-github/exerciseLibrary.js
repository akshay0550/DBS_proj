// Curated exercise library for the Strength Tracker app.
// Each exercise has a tier (1-4) reflecting CNS/systemic cost,
// based on NSCA periodization literature (Stone, Plisk, Collins),
// conjugate/block periodization (Verkhoshansky, Issurin),
// and modern Stimulus-to-Fatigue Ratio frameworks.
//
// Tier 1 (1.5x multiplier): Heavy compound, full-body, high CNS demand
// Tier 2 (1.2x multiplier): Heavy compound, moderate CNS demand
// Tier 3 (1.0x multiplier): Accessory compound
// Tier 4 (0.7x multiplier): Isolation

export const EXERCISE_LIBRARY = [
  // ─── Tier 1 ────────────────────────────────────────────────────
  {
    id: 'deadlift',
    name: 'Deadlift',
    tier: 1,
    pattern: 'hinge',
    isBodyweight: false,
    defaultPercentage: 0.75,
    defaultSets: 5,
    defaultReps: 3,
    primaryMuscles: ['posterior chain', 'back', 'glutes'],
    notes: 'Heaviest systemic load. Limit to one Tier 1 per session.',
  },
  {
    id: 'back_squat',
    name: 'Back Squat',
    tier: 1,
    pattern: 'squat',
    isBodyweight: false,
    defaultPercentage: 0.75,
    defaultSets: 5,
    defaultReps: 3,
    primaryMuscles: ['quads', 'glutes', 'lower back'],
    notes: 'High CNS demand. Pairs poorly with deadlift in same session.',
  },

  // ─── Tier 2 ────────────────────────────────────────────────────
  {
    id: 'front_squat',
    name: 'Front Squat',
    tier: 2,
    pattern: 'squat',
    isBodyweight: false,
    defaultPercentage: 0.70,
    defaultSets: 4,
    defaultReps: 5,
    primaryMuscles: ['quads', 'core'],
    notes: 'Lower posterior chain stress than back squat.',
  },
  {
    id: 'bench_press',
    name: 'Bench Press',
    tier: 2,
    pattern: 'push_horizontal',
    isBodyweight: false,
    defaultPercentage: 0.70,
    defaultSets: 5,
    defaultReps: 5,
    primaryMuscles: ['chest', 'triceps', 'shoulders'],
  },
  {
    id: 'overhead_press',
    name: 'Overhead Press',
    tier: 2,
    pattern: 'push_vertical',
    isBodyweight: false,
    defaultPercentage: 0.70,
    defaultSets: 4,
    defaultReps: 3,
    primaryMuscles: ['shoulders', 'triceps', 'upper back'],
  },
  {
    id: 'trap_bar_dl',
    name: 'Trap Bar Deadlift',
    tier: 2,
    pattern: 'hinge',
    isBodyweight: false,
    defaultPercentage: 0.70,
    defaultSets: 4,
    defaultReps: 5,
    primaryMuscles: ['posterior chain', 'quads'],
    notes: 'More quad-dominant and lower-back-friendly than conventional DL.',
  },

  // ─── Tier 3 ────────────────────────────────────────────────────
  {
    id: 'pull_ups',
    name: 'Pull-ups',
    tier: 3,
    pattern: 'pull_vertical',
    isBodyweight: true,
    defaultSets: 4,
    defaultReps: 3,
    primaryMuscles: ['back', 'biceps'],
  },
  {
    id: 'dips',
    name: 'Dips',
    tier: 3,
    pattern: 'push_vertical',
    isBodyweight: true,
    defaultSets: 5,
    defaultReps: 3,
    primaryMuscles: ['chest', 'triceps', 'shoulders'],
  },
  {
    id: 'bent_row',
    name: 'Bent-over Row',
    tier: 3,
    pattern: 'pull_horizontal',
    isBodyweight: false,
    defaultPercentage: 0.65,
    defaultSets: 4,
    defaultReps: 8,
    primaryMuscles: ['back', 'biceps'],
  },
  {
    id: 'rdl',
    name: 'Romanian Deadlift',
    tier: 3,
    pattern: 'hinge',
    isBodyweight: false,
    defaultPercentage: 0.65,
    defaultSets: 3,
    defaultReps: 8,
    primaryMuscles: ['hamstrings', 'glutes', 'lower back'],
  },
  {
    id: 'split_squat',
    name: 'Split Squat',
    tier: 3,
    pattern: 'lunge',
    isBodyweight: false,
    defaultPercentage: 0.40,
    defaultSets: 3,
    defaultReps: 6,
    primaryMuscles: ['quads', 'glutes'],
    notes: '"X each leg" — counts both sides in volume.',
  },

  // ─── Tier 4 ────────────────────────────────────────────────────
  {
    id: 'bicep_curl',
    name: 'Bicep Curl',
    tier: 4,
    pattern: 'isolation',
    isBodyweight: false,
    defaultPercentage: 0.50,
    defaultSets: 3,
    defaultReps: 10,
    primaryMuscles: ['biceps'],
  },
  {
    id: 'tricep_extension',
    name: 'Tricep Extension',
    tier: 4,
    pattern: 'isolation',
    isBodyweight: false,
    defaultPercentage: 0.50,
    defaultSets: 3,
    defaultReps: 10,
    primaryMuscles: ['triceps'],
  },
  {
    id: 'lateral_raise',
    name: 'Lateral Raise',
    tier: 4,
    pattern: 'isolation',
    isBodyweight: false,
    defaultPercentage: 0.40,
    defaultSets: 3,
    defaultReps: 12,
    primaryMuscles: ['shoulders'],
  },
  {
    id: 'calf_raise',
    name: 'Calf Raise',
    tier: 4,
    pattern: 'isolation',
    isBodyweight: false,
    defaultPercentage: 0.50,
    defaultSets: 3,
    defaultReps: 12,
    primaryMuscles: ['calves'],
  },
];

// Tier metadata used for badges and multipliers
export const TIER_INFO = {
  1: { label: 'T1', color: '#c0392b', name: 'Heavy Compound', multiplier: 1.5,
    description: 'Highest CNS/systemic demand. Limit to one per session.' },
  2: { label: 'T2', color: '#e67e22', name: 'Compound', multiplier: 1.2,
    description: 'Significant systemic load. Avoid stacking two T2 lifts on same muscle group.' },
  3: { label: 'T3', color: '#3498db', name: 'Accessory', multiplier: 1.0,
    description: 'Moderate cost. Good for volume and movement variety.' },
  4: { label: 'T4', color: '#27ae60', name: 'Isolation', multiplier: 0.7,
    description: 'Low systemic cost. Targets specific muscles with minimal CNS impact.' },
};

// Helper to look up an exercise by id from the combined library + user additions
export const findExerciseById = (id, library, userAdditions = []) => {
  return [...library, ...userAdditions].find(ex => ex.id === id);
};

// Schema for user-added custom exercises
export const customExerciseTemplate = {
  id: '', // generated as 'custom_<timestamp>'
  name: '',
  tier: 3,
  pattern: 'other',
  isBodyweight: false,
  defaultPercentage: 0.65,
  defaultSets: 3,
  defaultReps: 8,
  primaryMuscles: [],
  isCustom: true,
};
