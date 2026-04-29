import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  SafeAreaView,
  StatusBar,
  Modal,
  Pressable,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EXERCISE_LIBRARY, TIER_INFO, findExerciseById, customExerciseTemplate } from './exerciseLibrary';
import { calculateExerciseCost, calculateSessionCost, getCostStatus, suggestRebalance, applySuggestion } from './costEngine';

// ─── Running Phase Data ───────────────────────────────────────────────
const RUNNING_PHASES = {
  1: {
    name: 'Short Repeats',
    subtitle: 'Tissue Adaptation & Mechanical Efficiency',
    weeks: {
      1: { mainSet: '5 x 200m', pace: '3:50/km (46s per 200m)', recovery: '90s walk/easy jog', hardCeiling: '5 reps. No more.' },
      2: { mainSet: '6 x 200m', pace: '3:50/km (46s per 200m)', recovery: '90s walk/easy jog', hardCeiling: '6 reps. No more.' },
      3: { mainSet: '7 x 200m', pace: '3:47-3:50/km', recovery: '90s walk/easy jog', hardCeiling: '7 reps. No more.' },
      4: { mainSet: '6 x 200m', pace: '3:47/km (45s per 200m)', recovery: '75s walk/easy jog', hardCeiling: 'Slight volume pullback, slight density increase.' },
    },
    warmUp: '10 min easy jogging + 4 x 100m strides (smooth accelerations, not sprints, full walk-back recovery)',
    coolDown: '10 min easy jogging + fast-and-loose shakeout drills (shake arms, drop shoulders, stay relaxed)',
    feel: 'Controlled and crisp. Each rep is a practice, not an effort. You should be able to hold a conversation within 60 seconds of finishing each repeat.',
    tuesdayStrides: false,
    saturdayAlternation: false,
  },
  2: {
    name: 'Extended Repeats + Speed Gap',
    subtitle: 'Lactate Threshold & Neuromuscular Speed',
    weeks: {
      1: { mainSet: '4 x 400m @ 5K pace', pace: '3:50/km (1:32 per 400m)', recovery: '2 min easy jog', hardCeiling: '4 reps total. No faster reps yet.' },
      2: { mainSet: '4 x 400m @ 5K + 1 x 400m @ 3K', pace: '5K: 3:50/km, 3K: 3:38/km', recovery: '2 min easy jog', hardCeiling: '5 reps total. 1 fast rep.' },
      3: { mainSet: '4 x 400m @ 5K + 2 x 400m @ 3K', pace: '5K: 3:47/km, 3K: 3:38/km', recovery: '2 min easy jog', hardCeiling: '6 reps total. 2 fast reps.' },
      4: { mainSet: '5 x 400m @ 5K + 2 x 400m @ 3K', pace: '5K: 3:47/km, 3K: 3:35/km', recovery: '2 min easy jog', hardCeiling: '7 reps total. 2 fast reps.' },
    },
    warmUp: '10 min easy jogging + 4 x 100m strides',
    coolDown: '10 min easy jogging + fast-and-loose shakeout',
    feel: 'The 3K reps come at the end. They are not all-out sprints. They should feel brisk and purposeful but not desperate.',
    tuesdayStrides: true,
    saturdayAlternation: true,
    saturdayAlternationDetail: '3 cycles of: 3 min at 10K effort (4:10-4:15/km) / 3 min easy. Start after 15 min warm-up, finish with 10+ min easy.',
  },
  3: {
    name: 'Mixed Repeats + Gear Changes',
    subtitle: 'Race-Specific Endurance',
    weeks: {
      1: { mainSet: '2x400 @ 5K + 1x800 @ 5K + 1x400 @ 3K', pace: '5K: 3:47, 3K: 3:38', recovery: '2 min / 3 min', hardCeiling: 'First gear change after the 800m.' },
      2: { mainSet: '1x400 @ 5K + 1x800 @ 5K + 1x400 @ 3K + 1x800 @ 5K + 1x400 @ 3K', pace: '5K: 3:47, 3K: 3:35', recovery: '2 min / 3 min', hardCeiling: 'Two gear changes now.' },
      3: { mainSet: '1x400 @ 3K + 1x800 @ 5K + 1x400 @ 3K + 1x800 @ 5K + 1x400 @ 5K', pace: '5K: 3:47, 3K: 3:35', recovery: '2 min / 3 min', hardCeiling: 'Fast start, settle into pace.' },
      4: { mainSet: '1x400 @ 3K + 2x800 @ 5K + 1x400 @ 3K + 1x400 @ 5K', pace: '5K: 3:47, 3K: 3:35', recovery: '2 min / 3 min', hardCeiling: 'Confidence session.' },
    },
    warmUp: '10 min easy jogging + 4 x 100m strides',
    coolDown: '10 min easy jogging + fast-and-loose shakeout',
    feel: 'Practice gear changes — shifting between 5K and 3K effort within a session. After the 3K rep, 5K pace should feel like settling back into control.',
    tuesdayStrides: true,
    saturdayAlternation: true,
    saturdayAlternationDetail: '4 cycles of: 3 min at 10K effort (4:10/km) / 3 min easy. Total long run: 55-65 min.',
  },
  4: {
    name: 'Race Preparation',
    subtitle: 'Sharpening & Confidence',
    weeks: {
      1: { mainSet: '3 x 1000m @ 5K pace', pace: '3:47/km', recovery: '3 min easy jog', hardCeiling: '3 reps only. Controlled.' },
      2: { mainSet: '2 x 1000m @ 5K + 1 x 600m @ 3K', pace: '5K: 3:47, 3K: 3:35', recovery: '3 min easy jog', hardCeiling: 'Finish with a sharp 600m.' },
      3: { mainSet: '2 x 1200m @ 5K pace', pace: '3:47/km', recovery: '3 min easy jog', hardCeiling: 'Longest single reps. Race simulation.' },
      4: { mainSet: '4 x 400m (relaxed)', pace: '4:00/km', recovery: '2 min walk', hardCeiling: 'Shakeout only. Trust the work.' },
    },
    warmUp: '10 min easy jogging + 4 x 100m strides',
    coolDown: '10 min easy jogging',
    feel: 'Your 1000m reps should feel markedly different from how 200m reps felt in Phase 1. If they feel controlled and sustainable at 3:47/km, you are ready to race sub-19.',
    tuesdayStrides: true,
    saturdayAlternation: false,
    saturdayDetail: 'Plain easy long runs, 45-55 min. Reduce volume slightly. Race week Saturday: easy 30-min jog.',
  },
};

const IRON_RULES = [
  { number: 1, title: 'Pace is a ceiling, not a floor', text: 'If the session says 3:50/km, running 3:40/km is a failure. Hitting the prescribed pace exactly is the skill.' },
  { number: 2, title: 'Finish feeling like you could do 3 more reps', text: 'The session should end with you feeling strong, not destroyed.' },
  { number: 3, title: 'HR cap: do not exceed 90% max HR', text: 'If you hit 90%, slow down or end the session. You are building your speed systems, not testing them.' },
  { number: 4, title: 'Never add extra reps', text: 'The hard ceiling is absolute. Even if you feel incredible. Especially if you feel incredible.' },
  { number: 5, title: 'One speed session per week — Thursday only', text: 'No sneaking in a tempo on Saturday. No pushing Zone 2 runs faster. Easy means easy.' },
  { number: 6, title: 'Post-session check', text: 'Two hours after: do you have energy for other things? If yes, calibrated correctly. If no, too hard — adjust next week.' },
];

const WEDNESDAY_REMINDER = 'Keep it slightly lighter today — Thursday speed is the priority. Reduce by 1 set per exercise or drop 5% load.';

// ─── Main App ─────────────────────────────────────────────────────────
export default function App() {
  // Strength state
  const [strengthWeek, setStrengthWeek] = useState(1);
  const [strengthDay, setStrengthDay] = useState(new Date().getDay() === 0 ? 6 : new Date().getDay() - 1); // Auto-select today (Mon=0...Sun=6)
  const [oneRepMaxes, setOneRepMaxes] = useState({
    deadlift: 85,
    frontSquat: 50,
    bench: 40,
    ohp: 20,
  });
  const [includeSunday, setIncludeSunday] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [barWeight, setBarWeight] = useState(20);
  const DEFAULT_PLATES = { '25': true, '20': true, '15': true, '10': true, '5': true, '2.5': true, '1.25': true };
  const [availablePlates, setAvailablePlates] = useState(DEFAULT_PLATES);
  const [userBodyweight, setUserBodyweight] = useState(70);

  // Custom exercise overrides:
  //   customExercisesPermanent: { sessionA, sessionB, sessionC } - applies every week if set
  //   customExercisesThisWeek: { weekNumber, sessionA, sessionB, sessionC } - only for current week
  //   customLibraryAdditions: array of user-added exercise definitions
  const [customExercisesPermanent, setCustomExercisesPermanent] = useState({ sessionA: null, sessionB: null, sessionC: null });
  const [customExercisesThisWeek, setCustomExercisesThisWeek] = useState({ weekNumber: null, sessionA: null, sessionB: null, sessionC: null });
  const [customLibraryAdditions, setCustomLibraryAdditions] = useState([]);

  // Running state
  const [runningPhase, setRunningPhase] = useState(1);
  const [runningWeek, setRunningWeek] = useState(1);

  // Auto-advance tracking
  const [strengthWeekSetDate, setStrengthWeekSetDate] = useState(null);
  const [runningWeekSetDate, setRunningWeekSetDate] = useState(null);
  const [phaseAdvancePromptShown, setPhaseAdvancePromptShown] = useState(false);

  // Info modal state
  const [showIronRules, setShowIronRules] = useState(false);
  const [showWednesdayInfo, setShowWednesdayInfo] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showNextWeekConfirm, setShowNextWeekConfirm] = useState(false);
  const [pendingAutoAdvance, setPendingAutoAdvance] = useState(null);
  const [plateCalcWeight, setPlateCalcWeight] = useState(null);

  // Edit workout modal state
  const [editSessionKey, setEditSessionKey] = useState(null); // 'sessionA' | 'sessionB' | 'sessionC' | null
  const [editingExercises, setEditingExercises] = useState([]); // working copy in modal
  const [editingExerciseIndex, setEditingExerciseIndex] = useState(null); // which row is being inline-edited
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [showCustomAdd, setShowCustomAdd] = useState(false);
  const [customAddDraft, setCustomAddDraft] = useState({ name: '', tier: 3, isBodyweight: false, defaultPercentage: 0.65 });
  const [showSaveSheet, setShowSaveSheet] = useState(false);
  const [saveScope, setSaveScope] = useState('this_week'); // 'this_week' | 'permanent'
  const [pendingSuggestions, setPendingSuggestions] = useState([]);
  const [acceptedSuggestions, setAcceptedSuggestions] = useState({}); // { suggestionId: true/false }

  // ─── Auto-select today on mount ──────────────────────────────────
  const getTodayIndex = () => {
    const jsDay = new Date().getDay(); // 0=Sun, 1=Mon...6=Sat
    return jsDay === 0 ? 6 : jsDay - 1; // Convert to Mon=0...Sun=6
  };

  // ─── Auto-advance logic ──────────────────────────────────────────
  const calculateWeeksElapsed = (setDateStr) => {
    if (!setDateStr) return 0;
    const setDate = new Date(setDateStr);
    const now = new Date();
    const diffMs = now - setDate;
    const diffWeeks = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000));
    return diffWeeks;
  };

  const autoAdvance = (savedState) => {
    let newStrengthWeek = savedState.strengthWeek || 1;
    let newRunningPhase = savedState.runningPhase || 1;
    let newRunningWeek = savedState.runningWeek || 1;
    let newOneRepMaxes = savedState.oneRepMaxes || { deadlift: 85, frontSquat: 50, bench: 40, ohp: 20 };

    // Auto-advance strength
    if (savedState.strengthWeekSetDate) {
      const elapsed = calculateWeeksElapsed(savedState.strengthWeekSetDate);
      if (elapsed > 0) {
        const oldWeek = newStrengthWeek;
        newStrengthWeek = newStrengthWeek + elapsed;

        // Check for 1RM bumps across the elapsed weeks
        for (let w = oldWeek + 1; w <= newStrengthWeek; w++) {
          if (w % 4 === 1 && w > 1) {
            newOneRepMaxes = {
              deadlift: newOneRepMaxes.deadlift + 2.5,
              frontSquat: newOneRepMaxes.frontSquat + 2.5,
              bench: newOneRepMaxes.bench + 2.5,
              ohp: newOneRepMaxes.ohp + 2.5,
            };
          }
        }
      }
    }

    // Auto-advance running
    if (savedState.runningWeekSetDate) {
      const elapsed = calculateWeeksElapsed(savedState.runningWeekSetDate);
      if (elapsed > 0) {
        newRunningWeek = Math.min((savedState.runningWeek || 1) + elapsed, 4);
      }
    }

    return { newStrengthWeek, newRunningPhase, newRunningWeek, newOneRepMaxes };
  };

  // ─── Load/Save ───────────────────────────────────────────────────
  useEffect(() => {
    loadState();
  }, []);

  useEffect(() => {
    saveState();
  }, [strengthWeek, strengthDay, oneRepMaxes, includeSunday, darkMode, barWeight, availablePlates,
      userBodyweight, customExercisesPermanent, customExercisesThisWeek, customLibraryAdditions,
      runningPhase, runningWeek, strengthWeekSetDate, runningWeekSetDate, phaseAdvancePromptShown]);

  const loadState = async () => {
    try {
      const savedState = await AsyncStorage.getItem('strengthTrainingState');
      if (savedState) {
        const parsed = JSON.parse(savedState);

        // Compute potential auto-advance but don't apply — ask the user first
        const advanced = autoAdvance(parsed);
        const savedStrength = parsed.strengthWeek || 1;
        const savedRunning = parsed.runningWeek || 1;
        const hasPendingAdvance =
          advanced.newStrengthWeek !== savedStrength ||
          advanced.newRunningWeek !== savedRunning;

        // Load saved (non-advanced) state
        setStrengthWeek(savedStrength);
        setOneRepMaxes(parsed.oneRepMaxes || { deadlift: 85, frontSquat: 50, bench: 40, ohp: 20 });
        setRunningPhase(parsed.runningPhase || 1);
        setRunningWeek(savedRunning);

        setIncludeSunday(parsed.includeSunday || false);
        setDarkMode(parsed.darkMode ?? true);
        setBarWeight(parsed.barWeight !== undefined ? parsed.barWeight : 20);
        setAvailablePlates(parsed.availablePlates || DEFAULT_PLATES);
        setUserBodyweight(parsed.userBodyweight !== undefined ? parsed.userBodyweight : 70);
        setCustomExercisesPermanent(parsed.customExercisesPermanent || { sessionA: null, sessionB: null, sessionC: null });
        setCustomExercisesThisWeek(parsed.customExercisesThisWeek || { weekNumber: null, sessionA: null, sessionB: null, sessionC: null });
        setCustomLibraryAdditions(parsed.customLibraryAdditions || []);
        setPhaseAdvancePromptShown(parsed.phaseAdvancePromptShown || false);

        const now = new Date().toISOString();
        setStrengthWeekSetDate(parsed.strengthWeekSetDate || now);
        setRunningWeekSetDate(parsed.runningWeekSetDate || now);

        if (hasPendingAdvance) {
          setPendingAutoAdvance(advanced);
        }
      } else {
        // First launch — set dates to now
        const now = new Date().toISOString();
        setStrengthWeekSetDate(now);
        setRunningWeekSetDate(now);
      }

      // Auto-select today
      setStrengthDay(getTodayIndex());
    } catch (error) {
      console.log('Error loading state:', error);
    }
  };

  const saveState = async () => {
    try {
      const state = {
        strengthWeek,
        strengthDay,
        oneRepMaxes,
        includeSunday,
        darkMode,
        barWeight,
        availablePlates,
        userBodyweight,
        customExercisesPermanent,
        customExercisesThisWeek,
        customLibraryAdditions,
        runningPhase,
        runningWeek,
        strengthWeekSetDate,
        runningWeekSetDate,
        phaseAdvancePromptShown,
      };
      await AsyncStorage.setItem('strengthTrainingState', JSON.stringify(state));
    } catch (error) {
      console.log('Error saving state:', error);
    }
  };

  // ─── Strength Helper Functions ───────────────────────────────────
  const roundTo25 = (weight) => Math.round(weight / 2.5) * 2.5;

  const calculateWeight = (oneRM, percentage, weekNumber) => {
    const weekInCycle = ((weekNumber - 1) % 4) + 1;
    let weight;

    if (weekInCycle === 1) {
      weight = oneRM * percentage;
    } else if (weekInCycle === 2) {
      weight = oneRM * percentage * 1.075;
    } else if (weekInCycle === 3) {
      weight = oneRM * percentage * 1.075;
    } else {
      weight = oneRM * percentage * 1.075 * 0.65;
    }

    return roundTo25(weight);
  };

  const getWeekType = (weekNumber) => {
    const weekInCycle = ((weekNumber - 1) % 4) + 1;
    switch (weekInCycle) {
      case 1: return 'MODERATE';
      case 2: return 'HARD';
      case 3: return 'MODERATE+';
      case 4: return 'DELOAD';
    }
  };

  const getDipPhaseInfo = (weekNumber) => {
    if (weekNumber <= 4) return { phase: 1, range: '1-4' };
    else if (weekNumber <= 10) return { phase: 2, range: '5-10' };
    else return { phase: 3, range: '10+' };
  };

  const getDipInfo = (weekNumber, session) => {
    const phase = getDipPhaseInfo(weekNumber).phase;

    if (session === 'B') {
      if (phase === 1) return { sets: 6, reps: 2 };
      else return { sets: 5, reps: 3 };
    } else if (session === 'C') {
      if (phase === 1) return { sets: 5, reps: 2 };
      else if (phase === 2) return { sets: 4, reps: 3 };
      else return { sets: 4, reps: 3, amrap: true };
    } else if (session === 'Sunday') {
      if (phase === 1) return { sets: '8-10', reps: '1-2' };
      else return { sets: '6-8', reps: 2 };
    }
  };

  const getPullUpInfo = (weekNumber) => {
    const weekInCycle = ((weekNumber - 1) % 4) + 1;
    if (weekInCycle === 4) return { sets: 4, reps: 2 };
    return { sets: 4, reps: 3 };
  };

  // ─── Exercise Resolution ─────────────────────────────────────────
  // Build the prescribed (baseline) exercise list for a session.
  // Each entry: { exercise, sets, reps, percentage, oneRMKey, addedWeight, label, rpe, rest, note }
  // oneRMKey is the key in oneRepMaxes (e.g. 'deadlift') so cost calc can look up actual weight.
  const getBaselineExercises = (sessionKey) => {
    const weekInCycle = ((strengthWeek - 1) % 4) + 1;
    const ex = (id) => findExerciseById(id, EXERCISE_LIBRARY, customLibraryAdditions);

    if (sessionKey === 'sessionA') {
      const pullUpInfo = getPullUpInfo(strengthWeek);
      let rpeA = '6.5-7'; if (weekInCycle === 2) rpeA = '7-7.5'; if (weekInCycle === 4) rpeA = '5-6';
      return [
        { exercise: ex('deadlift'), sets: 5, reps: 3, percentage: 0.75, oneRMKey: 'deadlift', label: 'Primary Lift', rpe: rpeA, rest: '4-5 min' },
        { exercise: ex('front_squat'), sets: 4, reps: 5, percentage: 0.70, oneRMKey: 'frontSquat', label: 'Accessory', rpe: weekInCycle === 4 ? '5-6' : '6-6.5', rest: '3 min' },
        { exercise: ex('pull_ups'), sets: pullUpInfo.sets, reps: pullUpInfo.reps, percentage: null, oneRMKey: null, label: 'Bodyweight', rpe: weekInCycle === 4 ? '5' : '6', rest: '2-3 min' },
      ];
    }
    if (sessionKey === 'sessionB') {
      const dipInfo = getDipInfo(strengthWeek, 'B');
      let benchRPE = '6.5-7', ohpRPE = '6', dipRPE = '5-6';
      if (weekInCycle === 2) { benchRPE = '7-7.5'; ohpRPE = '6.5-7'; }
      if (weekInCycle === 4) { benchRPE = '5-6'; ohpRPE = '5-6'; dipRPE = '5'; }
      return [
        { exercise: ex('bench_press'), sets: 5, reps: 5, percentage: 0.70, oneRMKey: 'bench', label: 'Primary Lift', rpe: benchRPE, rest: '3-4 min' },
        { exercise: ex('overhead_press'), sets: 4, reps: 3, percentage: 0.70, oneRMKey: 'ohp', label: 'Accessory', rpe: ohpRPE, rest: '3 min' },
        { exercise: ex('dips'), sets: dipInfo.sets, reps: dipInfo.reps, percentage: null, oneRMKey: null, label: 'Skill + Strength', rpe: dipRPE, rest: '2 min', note: 'Focus: Full ROM, perfect control. Training skill and neural efficiency, not fatigue.' },
      ];
    }
    if (sessionKey === 'sessionC') {
      const dipInfo = getDipInfo(strengthWeek, 'C');
      let rpeC = '6-6.5'; if (weekInCycle === 2) rpeC = '6.5-7'; if (weekInCycle === 4) rpeC = '5-6';
      return [
        { exercise: ex('deadlift'), sets: 4, reps: 5, percentage: 0.70, oneRMKey: 'deadlift', label: 'Volume / Practice', rpe: rpeC, rest: '3-4 min' },
        { exercise: ex('bench_press'), sets: 4, reps: 5, percentage: 0.65, oneRMKey: 'bench', label: 'Light', rpe: weekInCycle === 4 ? '5' : '6', rest: '3 min' },
        { exercise: ex('split_squat'), sets: 3, reps: '6 each leg', percentage: null, oneRMKey: null, label: 'Accessory', rpe: 'Control', rest: '2 min', note: 'Controlled tempo, no burn. Skill/control work.' },
        { exercise: ex('dips'), sets: dipInfo.sets, reps: dipInfo.reps, percentage: null, oneRMKey: null, label: 'Skill', rpe: weekInCycle === 4 ? '5' : '5-6', rest: '2 min', note: dipInfo.amrap ? 'After 4 sets of 3, do 1 AMRAP set. Stop at RPE 7 (not failure).' : null },
      ];
    }
    return [];
  };

  // Resolve to the active exercise list for a session, applying custom overrides.
  // Precedence: this-week override > permanent override > baseline.
  const resolveExercises = (sessionKey) => {
    if (customExercisesThisWeek && customExercisesThisWeek.weekNumber === strengthWeek && customExercisesThisWeek[sessionKey]) {
      return customExercisesThisWeek[sessionKey];
    }
    if (customExercisesPermanent && customExercisesPermanent[sessionKey]) {
      return customExercisesPermanent[sessionKey];
    }
    return getBaselineExercises(sessionKey);
  };

  // True if the session has a custom override active.
  const isSessionCustomized = (sessionKey) => {
    if (customExercisesThisWeek && customExercisesThisWeek.weekNumber === strengthWeek && customExercisesThisWeek[sessionKey]) return 'this_week';
    if (customExercisesPermanent && customExercisesPermanent[sessionKey]) return 'permanent';
    return false;
  };

  // ─── Edit Workout Helpers ────────────────────────────────────────
  const openEditWorkout = (sessionKey) => {
    setEditSessionKey(sessionKey);
    // Deep copy resolved exercises into editing state
    const current = resolveExercises(sessionKey).map(e => ({ ...e }));
    setEditingExercises(current);
    setEditingExerciseIndex(null);
    setShowSaveSheet(false);
  };

  const closeEditWorkout = () => {
    setEditSessionKey(null);
    setEditingExercises([]);
    setEditingExerciseIndex(null);
    setShowAddPicker(false);
    setShowCustomAdd(false);
    setShowSaveSheet(false);
    setPickerSearch('');
  };

  const updateEditingExercise = (index, patch) => {
    setEditingExercises(prev => prev.map((e, i) => i === index ? { ...e, ...patch } : e));
  };

  const removeEditingExercise = (index) => {
    setEditingExercises(prev => prev.filter((_, i) => i !== index));
  };

  const addExerciseFromLibrary = (libExercise) => {
    // Pick reasonable defaults from the library entry
    const newEntry = {
      exercise: libExercise,
      sets: libExercise.defaultSets || 3,
      reps: libExercise.defaultReps || 8,
      percentage: libExercise.isBodyweight ? null : (libExercise.defaultPercentage || 0.65),
      oneRMKey: null, // user-added accessories typically don't have a tracked 1RM
      label: TIER_INFO[libExercise.tier]?.name || '',
      rpe: '6-7',
      rest: '2-3 min',
    };
    setEditingExercises(prev => [...prev, newEntry]);
    setShowAddPicker(false);
    setPickerSearch('');
  };

  const addCustomExerciseFromDraft = () => {
    if (!customAddDraft.name.trim()) return;
    const id = `custom_${Date.now()}`;
    const newCustom = {
      id,
      name: customAddDraft.name.trim(),
      tier: customAddDraft.tier,
      pattern: 'other',
      isBodyweight: customAddDraft.isBodyweight,
      defaultPercentage: customAddDraft.isBodyweight ? null : customAddDraft.defaultPercentage,
      defaultSets: 3,
      defaultReps: 8,
      primaryMuscles: [],
      isCustom: true,
    };
    // Save to user's library additions
    setCustomLibraryAdditions(prev => [...prev, newCustom]);
    // And add it to current editing session
    addExerciseFromLibrary(newCustom);
    // Reset form
    setCustomAddDraft({ name: '', tier: 3, isBodyweight: false, defaultPercentage: 0.65 });
    setShowCustomAdd(false);
  };

  // Cost computations for the current edit session
  const editBaselineExercises = editSessionKey ? getBaselineExercises(editSessionKey) : [];
  const editBaselineCost = calculateSessionCost(editBaselineExercises, oneRepMaxes, userBodyweight);
  const editCurrentCost = calculateSessionCost(editingExercises, oneRepMaxes, userBodyweight);
  const editCostStatus = getCostStatus(editCurrentCost, editBaselineCost);

  // Open save sheet — compute suggestions if yellow/red
  const handleSavePress = () => {
    if (editCostStatus.status !== 'green') {
      // Build other-sessions state for suggestion engine using resolved (current active) exercises
      const otherKeys = ['sessionA', 'sessionB', 'sessionC'].filter(k => k !== editSessionKey);
      const otherSessions = {};
      otherKeys.forEach(k => { otherSessions[k] = resolveExercises(k); });
      const suggs = suggestRebalance({
        modifiedSessionKey: editSessionKey,
        modifiedExercises: editingExercises,
        baselineExercises: editBaselineExercises,
        otherSessions,
        oneRepMaxes,
        bodyweight: userBodyweight,
      });
      setPendingSuggestions(suggs);
      const accepted = {};
      suggs.forEach(s => { accepted[s.id] = false; });
      setAcceptedSuggestions(accepted);
    } else {
      setPendingSuggestions([]);
      setAcceptedSuggestions({});
    }
    setShowSaveSheet(true);
  };

  // Apply changes and selected suggestions, persist according to scope
  const commitSave = () => {
    const sessionKey = editSessionKey;
    const newExercises = editingExercises;

    // Apply accepted suggestions to other sessions
    const updatedOthers = {};
    pendingSuggestions.forEach(s => {
      if (!acceptedSuggestions[s.id]) return;
      const target = s.targetSession;
      const currentTarget = updatedOthers[target] || resolveExercises(target);
      updatedOthers[target] = applySuggestion(s, currentTarget);
    });

    if (saveScope === 'this_week') {
      setCustomExercisesThisWeek(prev => ({
        weekNumber: strengthWeek,
        sessionA: prev?.weekNumber === strengthWeek ? prev.sessionA : null,
        sessionB: prev?.weekNumber === strengthWeek ? prev.sessionB : null,
        sessionC: prev?.weekNumber === strengthWeek ? prev.sessionC : null,
        [sessionKey]: newExercises,
        ...Object.fromEntries(Object.entries(updatedOthers)),
      }));
    } else {
      setCustomExercisesPermanent(prev => ({
        ...prev,
        [sessionKey]: newExercises,
        ...updatedOthers,
      }));
    }

    closeEditWorkout();
  };

  // Reset a session to baseline (clears both this-week and permanent override for that session)
  const resetSession = (sessionKey) => {
    setCustomExercisesThisWeek(prev => prev?.weekNumber === strengthWeek ? { ...prev, [sessionKey]: null } : prev);
    setCustomExercisesPermanent(prev => ({ ...prev, [sessionKey]: null }));
  };

  // ─── Plate Calculator ────────────────────────────────────────────
  const calculatePlates = (targetWeight) => {
    if (targetWeight <= barWeight) {
      return { exact: true, perSide: [], actualWeight: barWeight, warning: targetWeight < barWeight ? `Target ${targetWeight}kg is lighter than the bar (${barWeight}kg).` : null };
    }

    const perSideTarget = (targetWeight - barWeight) / 2;
    const sortedPlates = Object.keys(availablePlates)
      .filter(p => availablePlates[p])
      .map(p => parseFloat(p))
      .sort((a, b) => b - a);

    const used = [];
    let remaining = perSideTarget;

    for (const plate of sortedPlates) {
      let count = 0;
      while (remaining >= plate - 0.001) {
        count++;
        remaining = Math.round((remaining - plate) * 1000) / 1000;
      }
      if (count > 0) used.push({ weight: plate, count });
    }

    const actualPerSide = perSideTarget - remaining;
    const actualWeight = barWeight + 2 * actualPerSide;
    const exact = Math.abs(remaining) < 0.01;

    return {
      exact,
      perSide: used,
      actualWeight: Math.round(actualWeight * 100) / 100,
      warning: !exact ? `Closest loadable: ${Math.round(actualWeight * 100) / 100} kg` : null,
    };
  };

  const parseWeightString = (weightStr) => {
    if (typeof weightStr !== 'string') return null;
    const match = weightStr.match(/([\d.]+)\s*kg/i);
    return match ? parseFloat(match[1]) : null;
  };

  // ─── Running Helper Functions ────────────────────────────────────
  const getRunningPhaseData = () => {
    return RUNNING_PHASES[runningPhase] || RUNNING_PHASES[1];
  };

  const getThursdaySession = () => {
    const phaseData = getRunningPhaseData();
    const weekData = phaseData.weeks[runningWeek] || phaseData.weeks[1];
    return { ...weekData, warmUp: phaseData.warmUp, coolDown: phaseData.coolDown, feel: phaseData.feel };
  };

  const getTuesdaySession = () => {
    const phaseData = getRunningPhaseData();
    return {
      type: 'Zone 2 Run',
      duration: '20-25 min',
      pace: 'Conversational — speak in full sentences',
      hr: 'Below 75% max HR (ideally 65-72%)',
      strides: phaseData.tuesdayStrides,
      stridesDetail: '4-6 x 20-second smooth accelerations. Build to ~90% sprint speed. Walk back to start. Full recovery.',
    };
  };

  const getSaturdaySession = () => {
    const phaseData = getRunningPhaseData();
    const isAlternationWeek = phaseData.saturdayAlternation && (runningWeek % 2 === 1);

    if (runningPhase === 4) {
      return {
        type: 'Easy Long Run',
        duration: runningWeek === 4 ? '30 min' : '45-55 min',
        pace: 'Easy conversational pace',
        alternation: false,
        note: runningWeek === 4 ? 'Race week. Easy 30-min jog. Nothing more.' : 'Plain easy long run. Reduce volume slightly.',
      };
    }

    if (isAlternationWeek) {
      return {
        type: 'Alternation Long Run',
        duration: runningPhase === 3 ? '55-65 min' : '50-60 min',
        pace: 'Easy pace with controlled 10K segments',
        alternation: true,
        alternationDetail: phaseData.saturdayAlternationDetail,
        note: 'The 10K segments should feel controlled and sustainable. Breathing harder but not gasping. This is not a tempo run.',
      };
    }

    return {
      type: 'Easy Long Run',
      duration: runningPhase === 1 ? '50-60 min' : '50-70 min',
      pace: 'Easy conversational pace throughout',
      alternation: false,
      note: 'No progression runs. Do not finish fast. Do not throw in surges. Pure aerobic volume.',
    };
  };

  // ─── Schedule ────────────────────────────────────────────────────
  const strengthSchedule = [
    { name: 'Monday', type: 'Session A', description: 'Lower Body Heavy', isGym: true, hasAmRun: true, amLabel: 'Zone 2', pmLabel: 'Session A' },
    { name: 'Tuesday', type: 'Run', description: 'Zone 2 + Strides', isRun: true, amLabel: 'Zone 2 + Strides' },
    { name: 'Wednesday', type: 'Session B', description: 'Upper Body Heavy', isGym: true, hasAmRun: true, amLabel: 'Zone 2', pmLabel: 'Session B' },
    { name: 'Thursday', type: 'Speed', description: 'Speed Session', isRun: true, isSpeed: true, amLabel: 'Speed Session' },
    { name: 'Friday', type: 'Session C', description: 'Full Body Medium', isGym: true, hasAmRun: true, amLabel: 'Zone 2', pmLabel: 'Session C' },
    { name: 'Saturday', type: 'Long Run', description: 'Long Run', isRun: true, amLabel: 'Long Run' },
    { name: 'Sunday', type: 'Rest', description: 'OFF' },
  ];

  // ─── Navigation Handlers ─────────────────────────────────────────
  const handleStrengthNextWeek = () => {
    const newWeek = strengthWeek + 1;
    setStrengthWeek(newWeek);
    setStrengthWeekSetDate(new Date().toISOString());

    if (newWeek % 4 === 1 && newWeek > 1) {
      setOneRepMaxes({
        deadlift: oneRepMaxes.deadlift + 2.5,
        frontSquat: oneRepMaxes.frontSquat + 2.5,
        bench: oneRepMaxes.bench + 2.5,
        ohp: oneRepMaxes.ohp + 2.5,
      });
    }
  };

  const handleRunningNextWeek = () => {
    if (runningWeek < 4) {
      setRunningWeek(runningWeek + 1);
      setRunningWeekSetDate(new Date().toISOString());
    } else if (runningPhase < 4) {
      setRunningPhase(runningPhase + 1);
      setRunningWeek(1);
      setRunningWeekSetDate(new Date().toISOString());
    }
  };

  const handleNextWeek = () => setShowNextWeekConfirm(true);

  const confirmNextWeek = () => {
    setShowNextWeekConfirm(false);
    handleStrengthNextWeek();
    handleRunningNextWeek();
  };

  const stayThisWeek = () => {
    setShowNextWeekConfirm(false);
    const now = new Date().toISOString();
    setStrengthWeekSetDate(now);
    setRunningWeekSetDate(now);
  };

  const confirmAutoAdvance = () => {
    const a = pendingAutoAdvance;
    if (!a) return;
    setStrengthWeek(a.newStrengthWeek);
    setOneRepMaxes(a.newOneRepMaxes);
    setRunningPhase(a.newRunningPhase);
    setRunningWeek(a.newRunningWeek);
    const now = new Date().toISOString();
    setStrengthWeekSetDate(now);
    setRunningWeekSetDate(now);
    setPendingAutoAdvance(null);
  };

  const declineAutoAdvance = () => {
    const now = new Date().toISOString();
    setStrengthWeekSetDate(now);
    setRunningWeekSetDate(now);
    setPendingAutoAdvance(null);
  };

  // ─── Theme ───────────────────────────────────────────────────────
  const strengthTheme = {
    primary: '#667eea',
    secondary: '#764ba2',
    headerBg: '#4c51bf',
  };

  const runningTheme = {
    primary: '#27ae60',
    secondary: '#2ecc71',
  };

  const currentTheme = strengthTheme;

  // ─── Dark Mode Colors ────────────────────────────────────────────
  const colors = darkMode ? {
    scrollBg: '#121212',
    cardBg: '#1e1e1e',
    innerBg: '#2a2a2a',
    textPrimary: '#f0f0f0',
    textSecondary: '#aaa',
    textTertiary: '#888',
    border: '#333',
    borderActive: '#555',
    modalBg: '#1e1e1e',
    btnSecondary: '#333',
    btnSecondaryText: '#f0f0f0',
    toggleTrack: '#333',
    inputBg: '#2a2a2a',
    dividerBorder: '#333',
  } : {
    scrollBg: 'white',
    cardBg: '#f8f9fa',
    innerBg: 'white',
    textPrimary: '#333',
    textSecondary: '#666',
    textTertiary: '#888',
    border: '#e0e0e0',
    borderActive: '#aaa',
    modalBg: 'white',
    btnSecondary: '#e0e0e0',
    btnSecondaryText: '#333',
    toggleTrack: '#ccc',
    inputBg: 'white',
    dividerBorder: '#e0e0e0',
  };

  // ─── Today indicator ─────────────────────────────────────────────
  const todayIndex = getTodayIndex();

  // ─── Render: Strength Exercise Card ──────────────────────────────
  const renderStrengthExercise = (name, label, sets, reps, weight, rpe, rest, note) => (
    <View style={[styles.exercise, { backgroundColor: colors.cardBg }]} key={name}>
      <View style={styles.exerciseHeader}>
        <Text style={[styles.exerciseName, { color: colors.textPrimary }]}>{name}</Text>
        <View style={[styles.exerciseLabel, { backgroundColor: strengthTheme.primary }]}>
          <Text style={styles.exerciseLabelText}>{label}</Text>
        </View>
      </View>
      <View style={styles.exerciseDetails}>
        <View style={[styles.detailBox, { backgroundColor: colors.innerBg }]}>
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Sets x Reps</Text>
          <Text style={[styles.detailValue, { color: strengthTheme.primary }]}>{sets} x {reps}</Text>
        </View>
        {parseWeightString(weight) !== null ? (
          <TouchableOpacity
            style={[
              styles.detailBox,
              styles.detailBoxTappable,
              { backgroundColor: colors.innerBg, borderColor: strengthTheme.primary },
            ]}
            onPress={() => {
              const w = parseWeightString(weight);
              if (w !== null) setPlateCalcWeight(w);
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Weight</Text>
            <Text style={[styles.detailValue, { color: strengthTheme.primary }]}>{weight}</Text>
            <View style={styles.plateHint}>
              <View style={[styles.miniBarbell]}>
                <View style={[styles.miniBarbellPlate, { backgroundColor: strengthTheme.primary }]} />
                <View style={[styles.miniBarbellBar, { backgroundColor: strengthTheme.primary }]} />
                <View style={[styles.miniBarbellPlate, { backgroundColor: strengthTheme.primary }]} />
              </View>
              <Text style={[styles.plateHintText, { color: strengthTheme.primary }]}>Tap for plates</Text>
            </View>
          </TouchableOpacity>
        ) : (
          <View style={[styles.detailBox, { backgroundColor: colors.innerBg }]}>
            <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Weight</Text>
            <Text style={[styles.detailValue, { color: strengthTheme.primary }]}>{weight}</Text>
          </View>
        )}
        <View style={[styles.detailBox, { backgroundColor: colors.innerBg }]}>
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>RPE Target</Text>
          <Text style={[styles.detailValue, { color: strengthTheme.primary }]}>{rpe}</Text>
        </View>
        <View style={[styles.detailBox, { backgroundColor: colors.innerBg }]}>
          <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Rest</Text>
          <Text style={[styles.detailValue, { color: strengthTheme.primary }]}>{rest}</Text>
        </View>
      </View>
      {note && <Text style={[styles.exerciseNote, { color: colors.textSecondary }]}>{note}</Text>}
    </View>
  );

  // ─── Render: Running Detail Card ─────────────────────────────────
  const renderRunningDetail = (label, value, color) => (
    <View style={[styles.runningDetailBox, { backgroundColor: colors.innerBg }]} key={label}>
      <Text style={[styles.runningDetailLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.runningDetailValue, { color: color || runningTheme.primary }]}>{value}</Text>
    </View>
  );

  // ─── Render: Info Button ─────────────────────────────────────────
  const renderInfoButton = (onPress) => (
    <TouchableOpacity style={styles.infoButton} onPress={onPress}>
      <Text style={styles.infoButtonText}>i</Text>
    </TouchableOpacity>
  );

  // ─── Render: Strength Sessions (data-driven) ─────────────────────
  // Renders an exercise from the resolved list — displays weight as "X kg" or "Bodyweight"
  const renderResolvedExercise = (entry, index) => {
    if (!entry || !entry.exercise) return null;
    const letter = String.fromCharCode(65 + index); // A, B, C, ...
    const name = `${letter}. ${entry.exercise.name}`;
    let weightStr;
    if (entry.exercise.isBodyweight) {
      weightStr = entry.addedWeight ? `BW + ${entry.addedWeight} kg` : 'Bodyweight';
    } else if (entry.percentage != null && entry.oneRMKey) {
      const weight = calculateWeight(oneRepMaxes[entry.oneRMKey], entry.percentage, strengthWeek);
      weightStr = `${weight} kg`;
    } else {
      weightStr = '—';
    }
    return renderStrengthExercise(
      name,
      entry.label || TIER_INFO[entry.exercise.tier]?.name || '',
      entry.sets,
      entry.reps,
      weightStr,
      entry.rpe || '',
      entry.rest || '',
      entry.note,
    );
  };

  const renderSessionFromKey = (sessionKey, extras) => {
    const exercises = resolveExercises(sessionKey);
    return (
      <>
        {extras}
        {exercises.map((entry, idx) => (
          <React.Fragment key={`${entry.exercise?.id || 'ex'}_${idx}`}>
            {renderResolvedExercise(entry, idx)}
          </React.Fragment>
        ))}
      </>
    );
  };

  const renderStrengthSessionA = () => renderSessionFromKey('sessionA');
  const renderStrengthSessionB = () => renderSessionFromKey('sessionB',
    <View style={styles.infoButtonRow}>
      {renderInfoButton(() => setShowWednesdayInfo(true))}
    </View>
  );
  const renderStrengthSessionC = () => renderSessionFromKey('sessionC');

  const renderStrengthSundaySession = () => {
    const dipInfo = getDipInfo(strengthWeek, 'Sunday');

    return (
      <>
        <View style={styles.restDay}>
          <Text style={styles.restDayTitle}>Optional Recovery Practice</Text>
          <Text style={[styles.restDayText, { color: colors.textSecondary }]}>Only proceed if you feel 100% fresh</Text>
        </View>
        {renderStrengthExercise('Grease-the-Groove: Dips', 'Neural Practice', dipInfo.sets, dipInfo.reps, 'Bodyweight', '≤5', 'Long, calm')}
        {renderStrengthExercise('Grease-the-Groove: Pull-ups', 'Neural Practice', '6-8', 2, 'Bodyweight', '≤5', 'Long, calm')}
        <Text style={styles.warning}>WARNING: If you feel anything but fresh → skip entirely</Text>
      </>
    );
  };

  // ─── Render: Running Sessions ────────────────────────────────────
  const renderTuesdayRun = () => {
    const session = getTuesdaySession();

    return (
      <View style={[styles.runningCard, { backgroundColor: colors.cardBg, borderLeftColor: runningTheme.primary }]}>
        <View style={styles.runningCardHeader}>
          <Text style={[styles.runningCardTitle, { color: runningTheme.primary }]}>Zone 2 Run</Text>
          <View style={[styles.exerciseLabel, { backgroundColor: runningTheme.primary }]}>
            <Text style={styles.exerciseLabelText}>Recovery</Text>
          </View>
        </View>
        <View style={styles.runningDetailsGrid}>
          {renderRunningDetail('Duration', session.duration)}
          {renderRunningDetail('Pace', session.pace)}
          {renderRunningDetail('Heart Rate', session.hr)}
        </View>
        <Text style={[styles.runningNote, { color: colors.textSecondary }]}>These should feel almost too easy. That is the point. You are maintaining your aerobic base and promoting blood flow for recovery.</Text>

        {session.strides && (
          <View style={[styles.stridesSection, { borderTopColor: colors.dividerBorder }]}>
            <Text style={[styles.stridesSectionTitle, { color: runningTheme.primary }]}>+ Strides (after run)</Text>
            <Text style={[styles.stridesDetail, { color: colors.textSecondary }]}>{session.stridesDetail}</Text>
            <Text style={[styles.runningNote, { color: colors.textSecondary }]}>Feel: Light, quick, relaxed. Think about how top sprinters look relaxed in the face at full speed. Relaxation is a skill.</Text>
          </View>
        )}
      </View>
    );
  };

  const renderThursdaySpeed = () => {
    const session = getThursdaySession();

    return (
      <>
        <View style={styles.infoButtonRow}>
          {renderInfoButton(() => setShowIronRules(true))}
          <Text style={styles.infoButtonLabel}>Iron Rules</Text>
        </View>

        <View style={[styles.runningCard, { backgroundColor: colors.cardBg, borderLeftColor: '#e74c3c' }]}>
          <View style={styles.runningCardHeader}>
            <Text style={[styles.runningCardTitle, { color: '#e74c3c' }]}>Speed Session</Text>
            <View style={[styles.exerciseLabel, { backgroundColor: '#e74c3c' }]}>
              <Text style={styles.exerciseLabelText}>Phase {runningPhase}</Text>
            </View>
          </View>

          {/* Warm-up */}
          <View style={styles.sessionBlock}>
            <Text style={[styles.sessionBlockTitle, { color: colors.textSecondary }]}>Warm-up</Text>
            <Text style={[styles.sessionBlockText, { color: colors.textPrimary }]}>{session.warmUp}</Text>
          </View>

          {/* Main Set */}
          <View style={[styles.sessionBlock, styles.mainSetBlock]}>
            <Text style={[styles.sessionBlockTitle, { color: '#e74c3c' }]}>Main Set</Text>
            <View style={styles.runningDetailsGrid}>
              {renderRunningDetail('Reps', session.mainSet, '#e74c3c')}
              {renderRunningDetail('Pace', session.pace, '#e74c3c')}
              {renderRunningDetail('Recovery', session.recovery, '#e74c3c')}
            </View>
            <View style={styles.hardCeilingBox}>
              <Text style={styles.hardCeilingLabel}>HARD CEILING</Text>
              <Text style={styles.hardCeilingText}>{session.hardCeiling}</Text>
            </View>
          </View>

          {/* Cool-down */}
          <View style={styles.sessionBlock}>
            <Text style={[styles.sessionBlockTitle, { color: colors.textSecondary }]}>Cool-down</Text>
            <Text style={[styles.sessionBlockText, { color: colors.textPrimary }]}>{session.coolDown}</Text>
          </View>

          {/* Feel */}
          <Text style={[styles.runningNote, { color: colors.textSecondary }]}>{session.feel}</Text>
        </View>
      </>
    );
  };

  const renderSaturdayLongRun = () => {
    const session = getSaturdaySession();

    return (
      <View style={[styles.runningCard, { backgroundColor: colors.cardBg, borderLeftColor: runningTheme.primary }]}>
        <View style={styles.runningCardHeader}>
          <Text style={[styles.runningCardTitle, { color: runningTheme.primary }]}>{session.type}</Text>
          <View style={[styles.exerciseLabel, { backgroundColor: session.alternation ? '#f39c12' : runningTheme.primary }]}>
            <Text style={styles.exerciseLabelText}>{session.alternation ? 'Alternation' : 'Easy'}</Text>
          </View>
        </View>
        <View style={styles.runningDetailsGrid}>
          {renderRunningDetail('Duration', session.duration)}
          {renderRunningDetail('Pace', session.pace)}
        </View>

        {session.alternation && session.alternationDetail && (
          <View style={[styles.alternationSection, { borderTopColor: colors.dividerBorder }]}>
            <Text style={[styles.stridesSectionTitle, { color: '#f39c12' }]}>10K Effort Segments</Text>
            <Text style={[styles.stridesDetail, { color: colors.textSecondary }]}>{session.alternationDetail}</Text>
          </View>
        )}

        <Text style={[styles.runningNote, { color: colors.textSecondary }]}>{session.note}</Text>
      </View>
    );
  };

  // ─── Render: Session Divider ─────────────────────────────────────
  const renderSessionDivider = (label, color) => (
    <View style={styles.sessionDivider}>
      <View style={[styles.sessionDividerBadge, { backgroundColor: color }]}>
        <Text style={styles.sessionDividerBadgeText}>{label}</Text>
      </View>
      <View style={[styles.sessionDividerLine, { backgroundColor: color }]} />
    </View>
  );

  // ─── Render: Workout Dispatcher ──────────────────────────────────
  const renderStrengthWorkout = () => {
    const currentDaySchedule = strengthSchedule[strengthDay];
    if (!currentDaySchedule) return null;

    // Running-only days
    if (strengthDay === 1) return renderTuesdayRun();
    if (strengthDay === 3) return renderThursdaySpeed();
    if (strengthDay === 5) return renderSaturdayLongRun();

    // Rest day
    if (currentDaySchedule.type === 'Rest' && !includeSunday) {
      return (
        <View style={styles.restDay}>
          <Text style={styles.restDayTitle}>Full Rest</Text>
          <Text style={[styles.restDayText, { color: colors.textSecondary }]}>Do nothing physical. Walk if you want.</Text>
        </View>
      );
    }

    // Sunday optional practice
    if (strengthDay === 6 && includeSunday) return renderStrengthSundaySession();

    // Gym days (Mon/Wed/Fri) — AM Zone 2 + PM gym
    const renderPmSession = () => {
      if (currentDaySchedule.type === 'Session A') return renderStrengthSessionA();
      if (currentDaySchedule.type === 'Session B') return renderStrengthSessionB();
      if (currentDaySchedule.type === 'Session C') return renderStrengthSessionC();
      return null;
    };

    if (currentDaySchedule.hasAmRun) {
      return (
        <>
          {renderSessionDivider('AM — MORNING RUN', runningTheme.primary)}
          {renderTuesdayRun()}
          {renderSessionDivider('PM — EVENING GYM', strengthTheme.primary)}
          {renderPmSession()}
        </>
      );
    }

    return renderPmSession();
  };

  // ─── Derived Values ──────────────────────────────────────────────
  const dipPhaseInfo = getDipPhaseInfo(strengthWeek);
  const runningPhaseData = getRunningPhaseData();
  // ─── Main Render ─────────────────────────────────────────────────
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.scrollBg }]}>
      <StatusBar barStyle="light-content" />

      <ScrollView style={[styles.scrollView, { backgroundColor: colors.scrollBg }]} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: currentTheme.headerBg }]}>
          <TouchableOpacity
            style={styles.settingsIconButton}
            onPress={() => setShowSettings(true)}
            activeOpacity={0.6}
          >
            {/* Mini barbell icon */}
            <View style={styles.barbell}>
              <View style={styles.barbellPlate} />
              <View style={styles.barbellInnerPlate} />
              <View style={styles.barbellBar} />
              <View style={styles.barbellInnerPlate} />
              <View style={styles.barbellPlate} />
            </View>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Training Tracker</Text>
          <View style={styles.weekInfo}>
            <Text style={styles.weekInfoText}>
              Week {strengthWeek} {'—'} {getWeekType(strengthWeek)}
            </Text>
            <Text style={styles.phaseIndicator}>
              Dip Phase: {dipPhaseInfo.phase} (Weeks {dipPhaseInfo.range})
            </Text>
            <View style={styles.headerDivider} />
            <Text style={[styles.weekInfoText, { color: '#a8e6cf' }]}>
              Speed: Phase {runningPhase} {'—'} Week {runningWeek}
            </Text>
            <Text style={[styles.phaseIndicator, { color: '#a8e6cf' }]}>
              {runningPhaseData.name}
            </Text>
          </View>
        </View>
        {/* Week Display - Day Cards */}
        <View style={styles.weekDisplay}>
          {strengthSchedule.map((day, index) => {
              if (index === 6 && !includeSunday && day.type === 'Rest') return null;

              const isToday = index === todayIndex;
              const isActive = strengthDay === index;
              const isRunDay = day.isRun;
              const activeColor = isRunDay ? runningTheme.primary : strengthTheme.primary;

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.dayCard,
                    { backgroundColor: colors.cardBg, borderColor: colors.border },
                    isActive && [styles.dayCardActive, { borderColor: activeColor, backgroundColor: activeColor }],
                    isToday && !isActive && { borderColor: colors.borderActive, borderWidth: 2 },
                  ]}
                  onPress={() => setStrengthDay(index)}
                >
                  <Text style={[styles.dayName, { color: colors.textPrimary }, isActive && styles.dayNameActive]}>
                    {day.name}
                  </Text>
                  {index === 6 && includeSunday ? (
                    <Text style={[styles.dayType, { color: colors.textSecondary }, isActive && styles.dayTypeActive]}>
                      Optional dip/pull practice
                    </Text>
                  ) : day.hasAmRun ? (
                    <>
                      <Text style={[styles.dayTypeSplit, { color: colors.textSecondary }, isActive && styles.dayTypeActive]}>
                        <Text style={[styles.dayTypeSlot, { color: colors.textTertiary }]}>AM: </Text>{day.amLabel}
                      </Text>
                      <Text style={[styles.dayTypeSplit, { color: colors.textSecondary }, isActive && styles.dayTypeActive]}>
                        <Text style={[styles.dayTypeSlot, { color: colors.textTertiary }]}>PM: </Text>{day.pmLabel}
                      </Text>
                    </>
                  ) : (
                    <Text style={[styles.dayType, { color: colors.textSecondary }, isActive && styles.dayTypeActive]}>
                      {day.amLabel || day.description}
                    </Text>
                  )}
                  {isToday && (
                    <View style={[styles.todayDot, { backgroundColor: isActive ? 'white' : activeColor }]} />
                  )}
                </TouchableOpacity>
              );
            })}
        </View>

        {/* Workout Display */}
        <View style={styles.workoutSection}>
          <View style={styles.workoutTitleRow}>
            <Text style={[styles.workoutTitle, { color: currentTheme.primary, textShadowColor: darkMode ? 'rgba(0,0,0,0.3)' : 'transparent' }]}>
              {(strengthSchedule[strengthDay]?.name || '') + ' — ' + (strengthSchedule[strengthDay]?.description || '')}
            </Text>
            {strengthSchedule[strengthDay]?.isGym && (() => {
              const sessionKey = strengthSchedule[strengthDay].type === 'Session A' ? 'sessionA' :
                                  strengthSchedule[strengthDay].type === 'Session B' ? 'sessionB' :
                                  strengthSchedule[strengthDay].type === 'Session C' ? 'sessionC' : null;
              if (!sessionKey) return null;
              return (
                <TouchableOpacity
                  style={[styles.editWorkoutBtn, { borderColor: strengthTheme.primary }]}
                  onPress={() => openEditWorkout(sessionKey)}
                >
                  <Text style={[styles.editWorkoutBtnText, { color: strengthTheme.primary }]}>{'✎'} Edit</Text>
                </TouchableOpacity>
              );
            })()}
          </View>

          {/* Customized badge + cost */}
          {strengthSchedule[strengthDay]?.isGym && (() => {
            const sessionKey = strengthSchedule[strengthDay].type === 'Session A' ? 'sessionA' :
                                strengthSchedule[strengthDay].type === 'Session B' ? 'sessionB' :
                                strengthSchedule[strengthDay].type === 'Session C' ? 'sessionC' : null;
            if (!sessionKey) return null;
            const customMode = isSessionCustomized(sessionKey);
            if (!customMode) return null;
            const baseline = calculateSessionCost(getBaselineExercises(sessionKey), oneRepMaxes, userBodyweight);
            const current = calculateSessionCost(resolveExercises(sessionKey), oneRepMaxes, userBodyweight);
            const stat = getCostStatus(current, baseline);
            const statColor = stat.status === 'red' ? '#c0392b' : stat.status === 'yellow' ? '#e67e22' : '#27ae60';
            return (
              <View style={[styles.customizedBanner, { backgroundColor: colors.cardBg, borderLeftColor: statColor }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.customizedBannerTitle, { color: colors.textPrimary }]}>
                    {'✎ Customized'} {customMode === 'this_week' ? '(this week only)' : '(permanent)'}
                  </Text>
                  <Text style={[styles.customizedBannerCost, { color: statColor }]}>
                    {stat.deltaPercent >= 0 ? '+' : ''}{stat.deltaPercent}% vs baseline
                  </Text>
                </View>
                <TouchableOpacity onPress={() => resetSession(sessionKey)} style={styles.customizedResetBtn}>
                  <Text style={[styles.customizedResetText, { color: colors.textSecondary }]}>Reset</Text>
                </TouchableOpacity>
              </View>
            );
          })()}

          {renderStrengthWorkout()}
        </View>

        {/* Navigation - Combined Week */}
        <View style={styles.navSection}>
          <Text style={styles.navSectionLabel}>Progression</Text>
          <View style={[styles.navWeekDisplay, { backgroundColor: colors.cardBg, marginBottom: 10 }]}>
            <Text style={[styles.navWeekText, { color: colors.textPrimary }]}>
              Strength Week {strengthWeek}
            </Text>
            <Text style={[styles.navWeekText, { color: runningTheme.primary, marginTop: 2 }]}>
              Running Phase {runningPhase} {'·'} Week {runningWeek}/4
            </Text>
          </View>
          <TouchableOpacity style={[styles.btnPrimary, { backgroundColor: strengthTheme.primary }]} onPress={handleNextWeek}>
            <Text style={styles.btnPrimaryText}>{'Next Week →'}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Iron Rules Modal */}
      <Modal
        visible={showIronRules}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowIronRules(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowIronRules(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.modalBg }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>The Iron Rules</Text>
              <TouchableOpacity onPress={() => setShowIronRules(false)} style={styles.modalClose}>
                <Text style={[styles.modalCloseText, { color: colors.textSecondary }]}>{'✕'}</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>Read before every Thursday session</Text>
            <ScrollView style={styles.modalScroll}>
              {IRON_RULES.map((rule) => (
                <View key={rule.number} style={styles.ruleItem}>
                  <View style={styles.ruleNumberBadge}>
                    <Text style={styles.ruleNumberText}>{rule.number}</Text>
                  </View>
                  <View style={styles.ruleContent}>
                    <Text style={styles.ruleTitle}>{rule.title}</Text>
                    <Text style={styles.ruleText}>{rule.text}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Settings Modal */}
      <Modal
        visible={showSettings}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowSettings(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowSettings(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.modalBg, maxHeight: '90%' }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Settings</Text>
              <TouchableOpacity onPress={() => setShowSettings(false)} style={styles.modalClose}>
                <Text style={[styles.modalCloseText, { color: colors.textSecondary }]}>{'✕'}</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 500 }}>
              <>
                  <Text style={styles.settingsSubtitle}>1 Rep Maxes</Text>
                  <View style={styles.rmGrid}>
                    <View style={styles.rmInput}>
                      <Text style={[styles.rmLabel, { color: colors.textSecondary }]}>Deadlift 1RM (kg)</Text>
                      <TextInput
                        style={[styles.textInput, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
                        keyboardType="numeric"
                        value={oneRepMaxes.deadlift.toString()}
                        onChangeText={(text) => setOneRepMaxes({ ...oneRepMaxes, deadlift: parseFloat(text) || 0 })}
                      />
                    </View>
                    <View style={styles.rmInput}>
                      <Text style={[styles.rmLabel, { color: colors.textSecondary }]}>Front Squat 1RM (kg)</Text>
                      <TextInput
                        style={[styles.textInput, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
                        keyboardType="numeric"
                        value={oneRepMaxes.frontSquat.toString()}
                        onChangeText={(text) => setOneRepMaxes({ ...oneRepMaxes, frontSquat: parseFloat(text) || 0 })}
                      />
                    </View>
                    <View style={styles.rmInput}>
                      <Text style={[styles.rmLabel, { color: colors.textSecondary }]}>Bench Press 1RM (kg)</Text>
                      <TextInput
                        style={[styles.textInput, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
                        keyboardType="numeric"
                        value={oneRepMaxes.bench.toString()}
                        onChangeText={(text) => setOneRepMaxes({ ...oneRepMaxes, bench: parseFloat(text) || 0 })}
                      />
                    </View>
                    <View style={styles.rmInput}>
                      <Text style={[styles.rmLabel, { color: colors.textSecondary }]}>OHP 1RM (kg)</Text>
                      <TextInput
                        style={[styles.textInput, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
                        keyboardType="numeric"
                        value={oneRepMaxes.ohp.toString()}
                        onChangeText={(text) => setOneRepMaxes({ ...oneRepMaxes, ohp: parseFloat(text) || 0 })}
                      />
                    </View>
                  </View>

                  <Text style={[styles.settingsSubtitle, { color: '#e67e22', marginTop: 25 }]}>Body</Text>
                  <View style={styles.rmGrid}>
                    <View style={styles.rmInput}>
                      <Text style={[styles.rmLabel, { color: colors.textSecondary }]}>Bodyweight (kg)</Text>
                      <TextInput
                        style={[styles.textInput, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
                        keyboardType="numeric"
                        value={userBodyweight.toString()}
                        onChangeText={(text) => setUserBodyweight(parseFloat(text) || 0)}
                      />
                    </View>
                  </View>

                  <Text style={[styles.settingsSubtitle, { color: '#e67e22', marginTop: 25 }]}>Equipment</Text>
                  <View style={styles.rmGrid}>
                    <View style={styles.rmInput}>
                      <Text style={[styles.rmLabel, { color: colors.textSecondary }]}>Bar Weight (kg)</Text>
                      <TextInput
                        style={[styles.textInput, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
                        keyboardType="numeric"
                        value={barWeight.toString()}
                        onChangeText={(text) => setBarWeight(parseFloat(text) || 0)}
                      />
                    </View>
                  </View>

                  <Text style={[styles.rmLabel, { color: colors.textSecondary, marginTop: 15, marginBottom: 10 }]}>Available Plates (kg, per pair)</Text>
                  <View style={styles.platesGrid}>
                    {['25', '20', '15', '10', '5', '2.5', '1.25'].map((plate) => {
                      const isChecked = !!availablePlates[plate];
                      return (
                        <TouchableOpacity
                          key={plate}
                          style={[
                            styles.plateChip,
                            { backgroundColor: colors.inputBg, borderColor: colors.border },
                            isChecked && { backgroundColor: '#e67e22', borderColor: '#e67e22' },
                          ]}
                          onPress={() => setAvailablePlates({ ...availablePlates, [plate]: !isChecked })}
                        >
                          <Text style={[
                            styles.plateChipText,
                            { color: colors.textPrimary },
                            isChecked && { color: 'white' },
                          ]}>
                            {plate}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={[styles.settingsSubtitle, { color: runningTheme.primary, marginTop: 25 }]}>Running Phase</Text>
                  <View style={styles.rmGrid}>
                    <View style={styles.rmInput}>
                      <Text style={[styles.rmLabel, { color: colors.textSecondary }]}>Current Phase (1-4)</Text>
                      <TextInput
                        style={[styles.textInput, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
                        keyboardType="numeric"
                        value={runningPhase.toString()}
                        onChangeText={(text) => {
                          const val = parseInt(text) || 1;
                          setRunningPhase(Math.min(Math.max(val, 1), 4));
                          setPhaseAdvancePromptShown(false);
                        }}
                      />
                    </View>
                    <View style={styles.rmInput}>
                      <Text style={[styles.rmLabel, { color: colors.textSecondary }]}>Week in Phase (1-4)</Text>
                      <TextInput
                        style={[styles.textInput, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
                        keyboardType="numeric"
                        value={runningWeek.toString()}
                        onChangeText={(text) => {
                          const val = parseInt(text) || 1;
                          setRunningWeek(Math.min(Math.max(val, 1), 4));
                          setRunningWeekSetDate(new Date().toISOString());
                        }}
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.toggleContainer}
                    onPress={() => setIncludeSunday(!includeSunday)}
                  >
                    <View style={[styles.toggleSwitch, { backgroundColor: colors.toggleTrack }, includeSunday && [styles.toggleSwitchActive, { backgroundColor: strengthTheme.primary }]]}>
                      <View style={[styles.toggleCircle, includeSunday && styles.toggleCircleActive]} />
                    </View>
                    <Text style={[styles.toggleLabel, { color: colors.textSecondary }]}>Include Optional Sunday Sessions</Text>
                  </TouchableOpacity>

                  <Text style={[styles.settingsSubtitle, { color: '#f39c12', marginTop: 25 }]}>Appearance</Text>
                  <TouchableOpacity
                    style={styles.toggleContainer}
                    onPress={() => setDarkMode(!darkMode)}
                  >
                    <View style={[styles.toggleSwitch, { backgroundColor: colors.toggleTrack }, darkMode && [styles.toggleSwitchActive, { backgroundColor: '#f39c12' }]]}>
                      <View style={[styles.toggleCircle, darkMode && styles.toggleCircleActive]} />
                    </View>
                    <Text style={[styles.toggleLabel, { color: colors.textSecondary }]}>Dark Mode</Text>
                  </TouchableOpacity>
                </>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Next Week Confirm Modal */}
      <Modal
        visible={showNextWeekConfirm}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowNextWeekConfirm(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowNextWeekConfirm(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.modalBg }]} onPress={(e) => e.stopPropagation()}>
            {(() => {
              const nextStrength = strengthWeek + 1;
              const newCycle = nextStrength % 4 === 1 && nextStrength > 1;
              let nextPhase = runningPhase;
              let nextRunWeek = runningWeek;
              if (runningWeek < 4) {
                nextRunWeek = runningWeek + 1;
              } else if (runningPhase < 4) {
                nextPhase = runningPhase + 1;
                nextRunWeek = 1;
              }
              const newPhase = nextPhase !== runningPhase;
              const runningDone = runningWeek === 4 && runningPhase === 4;
              return (
                <>
                  <Text style={[styles.modalTitle, { color: colors.textPrimary, textAlign: 'center', marginBottom: 10 }]}>Advance to Next Week?</Text>
                  <Text style={[styles.wedReminderText, { color: colors.textPrimary, textAlign: 'center' }]}>
                    Strength Week {strengthWeek} {'→'} {nextStrength}
                    {newCycle ? '  (new cycle — 1RMs +2.5kg)' : ''}
                    {'\n'}
                    {runningDone
                      ? 'Running plan complete (Phase 4 Week 4)'
                      : newPhase
                        ? `Running Phase ${runningPhase} → ${nextPhase} (${RUNNING_PHASES[nextPhase]?.name}), Week 1`
                        : `Running Phase ${runningPhase} Week ${runningWeek} → ${nextRunWeek}`}
                  </Text>
                  <View style={[styles.phaseAdvanceButtons, { marginTop: 15 }]}>
                    <TouchableOpacity style={[styles.btnSecondary, { flex: 1, backgroundColor: colors.btnSecondary }]} onPress={stayThisWeek}>
                      <Text style={[styles.btnSecondaryText, { color: colors.btnSecondaryText }]}>Stay</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.btnPrimary, { flex: 1, backgroundColor: strengthTheme.primary }]} onPress={confirmNextWeek}>
                      <Text style={styles.btnPrimaryText}>Advance</Text>
                    </TouchableOpacity>
                  </View>
                </>
              );
            })()}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Auto-Advance on Load Modal */}
      <Modal
        visible={!!pendingAutoAdvance}
        transparent={true}
        animationType="fade"
        onRequestClose={declineAutoAdvance}
      >
        <Pressable style={styles.modalOverlay} onPress={declineAutoAdvance}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.modalBg }]} onPress={(e) => e.stopPropagation()}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary, textAlign: 'center', marginBottom: 10 }]}>Welcome Back</Text>
            <Text style={[styles.wedReminderText, { color: colors.textPrimary, textAlign: 'center' }]}>
              {pendingAutoAdvance && (
                <>
                  Time has passed since your last session.{'\n\n'}
                  Strength: Week {strengthWeek} {'→'} {pendingAutoAdvance.newStrengthWeek}{'\n'}
                  Running: Phase {runningPhase} Week {runningWeek} {'→'} Phase {pendingAutoAdvance.newRunningPhase} Week {pendingAutoAdvance.newRunningWeek}
                </>
              )}
            </Text>
            <View style={[styles.phaseAdvanceButtons, { marginTop: 15 }]}>
              <TouchableOpacity style={[styles.btnSecondary, { flex: 1, backgroundColor: colors.btnSecondary }]} onPress={declineAutoAdvance}>
                <Text style={[styles.btnSecondaryText, { color: colors.btnSecondaryText }]}>Stay</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btnPrimary, { flex: 1, backgroundColor: strengthTheme.primary }]} onPress={confirmAutoAdvance}>
                <Text style={styles.btnPrimaryText}>Advance</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Edit Workout Modal */}
      <Modal
        visible={editSessionKey !== null}
        transparent={true}
        animationType="slide"
        onRequestClose={closeEditWorkout}
      >
        <Pressable style={styles.modalOverlay} onPress={closeEditWorkout}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.modalBg, maxHeight: '92%', maxWidth: 560 }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                Edit {editSessionKey === 'sessionA' ? 'Session A' : editSessionKey === 'sessionB' ? 'Session B' : 'Session C'}
              </Text>
              <TouchableOpacity onPress={closeEditWorkout} style={styles.modalClose}>
                <Text style={[styles.modalCloseText, { color: colors.textSecondary }]}>{'✕'}</Text>
              </TouchableOpacity>
            </View>

            {/* Cost indicator */}
            {editSessionKey && (() => {
              const stat = editCostStatus;
              const statColor = stat.status === 'red' ? '#c0392b' : stat.status === 'yellow' ? '#e67e22' : '#27ae60';
              return (
                <View style={[styles.editCostBox, { backgroundColor: colors.cardBg, borderLeftColor: statColor }]}>
                  <View style={styles.editCostRow}>
                    <Text style={[styles.editCostLabel, { color: colors.textSecondary }]}>SESSION COST</Text>
                    <Text style={[styles.editCostDelta, { color: statColor }]}>
                      {stat.deltaPercent >= 0 ? '+' : ''}{stat.deltaPercent}% vs baseline
                    </Text>
                  </View>
                  <Text style={[styles.editCostMessage, { color: colors.textPrimary }]}>{stat.message}</Text>
                </View>
              );
            })()}

            <ScrollView style={{ maxHeight: 400, marginVertical: 10 }}>
              {editingExercises.map((entry, idx) => {
                const tier = TIER_INFO[entry.exercise?.tier] || TIER_INFO[3];
                const isEditing = editingExerciseIndex === idx;
                return (
                  <View key={`${entry.exercise?.id || 'ex'}_${idx}`} style={[styles.editExerciseRow, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                    <View style={styles.editExerciseHeader}>
                      <View style={[styles.tierBadge, { backgroundColor: tier.color }]}>
                        <Text style={styles.tierBadgeText}>{tier.label}</Text>
                      </View>
                      <Text style={[styles.editExerciseName, { color: colors.textPrimary }]}>
                        {String.fromCharCode(65 + idx)}. {entry.exercise?.name || 'Unknown'}
                      </Text>
                      <TouchableOpacity onPress={() => setEditingExerciseIndex(isEditing ? null : idx)} style={styles.editExerciseAction}>
                        <Text style={[styles.editExerciseActionText, { color: strengthTheme.primary }]}>{isEditing ? 'Done' : 'Edit'}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => removeEditingExercise(idx)} style={styles.editExerciseAction}>
                        <Text style={[styles.editExerciseActionText, { color: '#c0392b' }]}>Remove</Text>
                      </TouchableOpacity>
                    </View>

                    {!isEditing ? (
                      <Text style={[styles.editExerciseSummary, { color: colors.textSecondary }]}>
                        {entry.sets} × {entry.reps}{entry.percentage != null ? ` @ ${Math.round(entry.percentage * 100)}%` : entry.exercise?.isBodyweight ? ' BW' : ''}
                      </Text>
                    ) : (
                      <View style={styles.editExerciseInputs}>
                        <View style={styles.editInputCol}>
                          <Text style={[styles.editInputLabel, { color: colors.textSecondary }]}>Sets</Text>
                          <TextInput
                            style={[styles.editInputSmall, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
                            keyboardType="numeric"
                            value={String(entry.sets)}
                            onChangeText={(t) => updateEditingExercise(idx, { sets: parseInt(t) || 0 })}
                          />
                        </View>
                        <View style={styles.editInputCol}>
                          <Text style={[styles.editInputLabel, { color: colors.textSecondary }]}>Reps</Text>
                          <TextInput
                            style={[styles.editInputSmall, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
                            value={String(entry.reps)}
                            onChangeText={(t) => updateEditingExercise(idx, { reps: t.match(/^\d+$/) ? parseInt(t) : t })}
                          />
                        </View>
                        {!entry.exercise?.isBodyweight && (
                          <View style={styles.editInputCol}>
                            <Text style={[styles.editInputLabel, { color: colors.textSecondary }]}>% 1RM</Text>
                            <TextInput
                              style={[styles.editInputSmall, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
                              keyboardType="numeric"
                              value={entry.percentage != null ? String(Math.round(entry.percentage * 100)) : ''}
                              onChangeText={(t) => updateEditingExercise(idx, { percentage: t ? Math.min(100, parseInt(t)) / 100 : null })}
                            />
                          </View>
                        )}
                      </View>
                    )}
                  </View>
                );
              })}

              <TouchableOpacity
                style={[styles.addExerciseBtn, { borderColor: strengthTheme.primary }]}
                onPress={() => setShowAddPicker(true)}
              >
                <Text style={[styles.addExerciseBtnText, { color: strengthTheme.primary }]}>+ Add Exercise</Text>
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.editFooter}>
              <TouchableOpacity
                style={[styles.btnSecondary, { backgroundColor: colors.btnSecondary, flex: 1 }]}
                onPress={() => { resetSession(editSessionKey); closeEditWorkout(); }}
              >
                <Text style={[styles.btnSecondaryText, { color: colors.btnSecondaryText }]}>Reset to default</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnPrimary, { backgroundColor: strengthTheme.primary, flex: 1 }]}
                onPress={handleSavePress}
              >
                <Text style={styles.btnPrimaryText}>Save changes</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Add Exercise Picker Modal */}
      <Modal
        visible={showAddPicker}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowAddPicker(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowAddPicker(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.modalBg, maxHeight: '85%' }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Add Exercise</Text>
              <TouchableOpacity onPress={() => setShowAddPicker(false)} style={styles.modalClose}>
                <Text style={[styles.modalCloseText, { color: colors.textSecondary }]}>{'✕'}</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.textInput, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border, marginBottom: 10 }]}
              placeholder="Search exercises..."
              placeholderTextColor={colors.textTertiary}
              value={pickerSearch}
              onChangeText={setPickerSearch}
            />
            <ScrollView style={{ maxHeight: 400 }}>
              {[...EXERCISE_LIBRARY, ...customLibraryAdditions]
                .filter(ex => ex.name.toLowerCase().includes(pickerSearch.toLowerCase()))
                .map((ex) => {
                  const tier = TIER_INFO[ex.tier];
                  return (
                    <TouchableOpacity
                      key={ex.id}
                      style={[styles.pickerRow, { backgroundColor: colors.cardBg }]}
                      onPress={() => addExerciseFromLibrary(ex)}
                    >
                      <View style={[styles.tierBadge, { backgroundColor: tier.color }]}>
                        <Text style={styles.tierBadgeText}>{tier.label}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.pickerRowName, { color: colors.textPrimary }]}>{ex.name}</Text>
                        {ex.isCustom && <Text style={[styles.pickerRowMeta, { color: colors.textTertiary }]}>Custom</Text>}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              <TouchableOpacity
                style={[styles.addExerciseBtn, { borderColor: '#e67e22', marginTop: 10 }]}
                onPress={() => { setShowAddPicker(false); setShowCustomAdd(true); }}
              >
                <Text style={[styles.addExerciseBtnText, { color: '#e67e22' }]}>+ Add Custom Exercise</Text>
              </TouchableOpacity>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Custom Add Modal */}
      <Modal
        visible={showCustomAdd}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowCustomAdd(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowCustomAdd(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.modalBg }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Add Custom Exercise</Text>
              <TouchableOpacity onPress={() => setShowCustomAdd(false)} style={styles.modalClose}>
                <Text style={[styles.modalCloseText, { color: colors.textSecondary }]}>{'✕'}</Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.rmLabel, { color: colors.textSecondary }]}>Name</Text>
            <TextInput
              style={[styles.textInput, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
              placeholder="e.g. Bulgarian Split Squat"
              placeholderTextColor={colors.textTertiary}
              value={customAddDraft.name}
              onChangeText={(t) => setCustomAddDraft({ ...customAddDraft, name: t })}
            />

            <Text style={[styles.rmLabel, { color: colors.textSecondary, marginTop: 15 }]}>Tier</Text>
            <View style={styles.tierPickerRow}>
              {[1, 2, 3, 4].map(t => (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.tierPickerOption,
                    { borderColor: TIER_INFO[t].color },
                    customAddDraft.tier === t && { backgroundColor: TIER_INFO[t].color },
                  ]}
                  onPress={() => setCustomAddDraft({ ...customAddDraft, tier: t })}
                >
                  <Text style={[styles.tierPickerLabel, { color: customAddDraft.tier === t ? 'white' : TIER_INFO[t].color }]}>
                    T{t}
                  </Text>
                  <Text style={[styles.tierPickerName, { color: customAddDraft.tier === t ? 'white' : colors.textSecondary }]}>
                    {TIER_INFO[t].name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[styles.tierHelpText, { color: colors.textTertiary }]}>
              {TIER_INFO[customAddDraft.tier].description}
            </Text>

            <TouchableOpacity
              style={styles.toggleContainer}
              onPress={() => setCustomAddDraft({ ...customAddDraft, isBodyweight: !customAddDraft.isBodyweight })}
            >
              <View style={[styles.toggleSwitch, { backgroundColor: colors.toggleTrack }, customAddDraft.isBodyweight && { backgroundColor: '#27ae60' }]}>
                <View style={[styles.toggleCircle, customAddDraft.isBodyweight && styles.toggleCircleActive]} />
              </View>
              <Text style={[styles.toggleLabel, { color: colors.textSecondary }]}>Bodyweight exercise</Text>
            </TouchableOpacity>

            <View style={[styles.editFooter, { marginTop: 20 }]}>
              <TouchableOpacity
                style={[styles.btnSecondary, { backgroundColor: colors.btnSecondary, flex: 1 }]}
                onPress={() => setShowCustomAdd(false)}
              >
                <Text style={[styles.btnSecondaryText, { color: colors.btnSecondaryText }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnPrimary, { backgroundColor: '#e67e22', flex: 1 }]}
                onPress={addCustomExerciseFromDraft}
              >
                <Text style={styles.btnPrimaryText}>Add</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Save Sheet Modal */}
      <Modal
        visible={showSaveSheet}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSaveSheet(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowSaveSheet(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.modalBg, maxHeight: '85%' }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Save Changes</Text>
              <TouchableOpacity onPress={() => setShowSaveSheet(false)} style={styles.modalClose}>
                <Text style={[styles.modalCloseText, { color: colors.textSecondary }]}>{'✕'}</Text>
              </TouchableOpacity>
            </View>

            {/* Status reminder */}
            {editCostStatus.status !== 'green' && (
              <View style={[styles.editCostBox, { backgroundColor: colors.cardBg, borderLeftColor: editCostStatus.status === 'red' ? '#c0392b' : '#e67e22', marginBottom: 15 }]}>
                <Text style={[styles.editCostMessage, { color: colors.textPrimary }]}>{editCostStatus.message}</Text>
              </View>
            )}

            {/* Scope picker */}
            <Text style={[styles.rmLabel, { color: colors.textSecondary }]}>Apply changes</Text>
            <View style={styles.scopePickerRow}>
              <TouchableOpacity
                style={[styles.scopeOption, { borderColor: colors.border, backgroundColor: colors.cardBg }, saveScope === 'this_week' && { borderColor: strengthTheme.primary, backgroundColor: strengthTheme.primary }]}
                onPress={() => setSaveScope('this_week')}
              >
                <Text style={[styles.scopeOptionLabel, { color: colors.textPrimary }, saveScope === 'this_week' && { color: 'white' }]}>This week only</Text>
                <Text style={[styles.scopeOptionDesc, { color: colors.textSecondary }, saveScope === 'this_week' && { color: 'rgba(255,255,255,0.85)' }]}>Reverts next week</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.scopeOption, { borderColor: colors.border, backgroundColor: colors.cardBg }, saveScope === 'permanent' && { borderColor: strengthTheme.primary, backgroundColor: strengthTheme.primary }]}
                onPress={() => setSaveScope('permanent')}
              >
                <Text style={[styles.scopeOptionLabel, { color: colors.textPrimary }, saveScope === 'permanent' && { color: 'white' }]}>Save permanently</Text>
                <Text style={[styles.scopeOptionDesc, { color: colors.textSecondary }, saveScope === 'permanent' && { color: 'rgba(255,255,255,0.85)' }]}>Applies every week</Text>
              </TouchableOpacity>
            </View>

            {/* Suggestions */}
            {pendingSuggestions.length > 0 && (
              <>
                <Text style={[styles.rmLabel, { color: colors.textSecondary, marginTop: 18 }]}>Suggestions to compensate</Text>
                <ScrollView style={{ maxHeight: 200 }}>
                  {pendingSuggestions.map(s => {
                    const checked = !!acceptedSuggestions[s.id];
                    return (
                      <TouchableOpacity
                        key={s.id}
                        style={[styles.suggestionRow, { backgroundColor: colors.cardBg }]}
                        onPress={() => setAcceptedSuggestions(prev => ({ ...prev, [s.id]: !prev[s.id] }))}
                      >
                        <View style={[styles.suggestionCheckbox, { borderColor: colors.border }, checked && { backgroundColor: strengthTheme.primary, borderColor: strengthTheme.primary }]}>
                          {checked && <Text style={styles.suggestionCheckMark}>✓</Text>}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.suggestionDesc, { color: colors.textPrimary }]}>{s.description}</Text>
                          <Text style={[styles.suggestionReason, { color: colors.textSecondary }]}>{s.reasoning}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </>
            )}

            <View style={[styles.editFooter, { marginTop: 20 }]}>
              <TouchableOpacity
                style={[styles.btnSecondary, { backgroundColor: colors.btnSecondary, flex: 1 }]}
                onPress={() => setShowSaveSheet(false)}
              >
                <Text style={[styles.btnSecondaryText, { color: colors.btnSecondaryText }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnPrimary, { backgroundColor: strengthTheme.primary, flex: 1 }]}
                onPress={commitSave}
              >
                <Text style={styles.btnPrimaryText}>Save</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Plate Calculator Modal */}
      <Modal
        visible={plateCalcWeight !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPlateCalcWeight(null)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setPlateCalcWeight(null)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.modalBg }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Plate Calculator</Text>
              <TouchableOpacity onPress={() => setPlateCalcWeight(null)} style={styles.modalClose}>
                <Text style={[styles.modalCloseText, { color: colors.textSecondary }]}>{'✕'}</Text>
              </TouchableOpacity>
            </View>

            {plateCalcWeight !== null && (() => {
              const calc = calculatePlates(plateCalcWeight);
              return (
                <>
                  <View style={styles.plateCalcSummary}>
                    <Text style={[styles.plateCalcTargetLabel, { color: colors.textSecondary }]}>Target</Text>
                    <Text style={[styles.plateCalcTarget, { color: '#e67e22' }]}>{plateCalcWeight} kg</Text>
                    <Text style={[styles.plateCalcBarInfo, { color: colors.textSecondary }]}>
                      Bar: {barWeight} kg
                    </Text>
                  </View>

                  {calc.warning && (
                    <View style={styles.plateCalcWarning}>
                      <Text style={styles.plateCalcWarningText}>⚠ {calc.warning}</Text>
                    </View>
                  )}

                  {calc.perSide.length > 0 ? (
                    <>
                      <Text style={[styles.plateCalcSideLabel, { color: colors.textPrimary }]}>Per side:</Text>
                      <View style={styles.plateCalcList}>
                        {calc.perSide.map((p) => (
                          <View key={p.weight} style={[styles.plateCalcItem, { backgroundColor: colors.innerBg }]}>
                            <Text style={[styles.plateCalcItemCount, { color: '#e67e22' }]}>{p.count}×</Text>
                            <Text style={[styles.plateCalcItemWeight, { color: colors.textPrimary }]}>{p.weight} kg</Text>
                          </View>
                        ))}
                      </View>
                      <Text style={[styles.plateCalcTotal, { color: colors.textSecondary }]}>
                        Total loaded: {calc.actualWeight} kg (bar + 2 × {((calc.actualWeight - barWeight) / 2).toFixed(2)} kg)
                      </Text>
                    </>
                  ) : (
                    <Text style={[styles.plateCalcTotal, { color: colors.textSecondary, textAlign: 'center', marginTop: 10 }]}>
                      Just the bar ({barWeight} kg). No plates needed.
                    </Text>
                  )}
                </>
              );
            })()}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Wednesday Info Modal */}
      <Modal
        visible={showWednesdayInfo}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowWednesdayInfo(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowWednesdayInfo(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.modalBg }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Wednesday Reminder</Text>
              <TouchableOpacity onPress={() => setShowWednesdayInfo(false)} style={styles.modalClose}>
                <Text style={[styles.modalCloseText, { color: colors.textSecondary }]}>{'✕'}</Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.wedReminderText, { color: colors.textPrimary }]}>{WEDNESDAY_REMINDER}</Text>
            <Text style={styles.wedReminderSubtext}>Thursday is the priority. Wednesday gym is practice, not performance.</Text>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 25,
    paddingTop: 20,
    alignItems: 'center',
    position: 'relative',
  },
  settingsIconButton: {
    position: 'absolute',
    top: 10,
    right: 18,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  // Mini barbell icon
  barbell: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  barbellPlate: {
    width: 4,
    height: 16,
    backgroundColor: 'white',
    borderRadius: 1,
  },
  barbellInnerPlate: {
    width: 3,
    height: 12,
    backgroundColor: 'white',
    borderRadius: 1,
    marginHorizontal: 1,
  },
  barbellBar: {
    width: 12,
    height: 2,
    backgroundColor: 'white',
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 12,
  },
  weekInfo: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    width: '100%',
  },
  weekInfoText: {
    color: 'white',
    fontSize: 17,
    fontWeight: '700',
  },
  phaseIndicator: {
    color: 'white',
    fontSize: 13,
    marginTop: 3,
    opacity: 0.9,
  },
  headerDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.3)',
    width: '80%',
    marginVertical: 8,
  },
  scrollView: {
    flex: 1,
    backgroundColor: 'white',
  },
  weekDisplay: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 15,
    gap: 10,
  },
  dayCard: {
    flex: 1,
    minWidth: 100,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    position: 'relative',
  },
  dayCardActive: {},
  dayCardToday: {
    borderColor: '#aaa',
    borderWidth: 2,
  },
  dayName: {
    fontWeight: '700',
    fontSize: 16,
    color: '#333',
    marginBottom: 5,
  },
  dayNameActive: {
    color: 'white',
  },
  dayType: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
  },
  dayTypeSplit: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
    marginTop: 2,
  },
  dayTypeSlot: {
    fontWeight: '700',
    color: '#888',
  },
  dayTypeActive: {
    color: 'white',
    opacity: 0.95,
  },
  todayDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    position: 'absolute',
    top: 6,
    right: 6,
  },
  workoutSection: {
    padding: 20,
  },
  sessionDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 5,
    gap: 10,
  },
  sessionDividerBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  sessionDividerBadgeText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  sessionDividerLine: {
    flex: 1,
    height: 2,
    opacity: 0.3,
    borderRadius: 1,
  },
  workoutTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
  },
  // Exercise cards (strength)
  exercise: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 10,
    marginBottom: 15,
    borderLeftWidth: 5,
    borderLeftColor: '#667eea',
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    flex: 1,
  },
  exerciseLabel: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  exerciseLabelText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  exerciseDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  detailBox: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    minWidth: '45%',
    alignItems: 'center',
  },
  detailBoxTappable: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    paddingBottom: 8,
  },
  plateHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(102, 126, 234, 0.2)',
    width: '100%',
    justifyContent: 'center',
  },
  plateHintText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  miniBarbell: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniBarbellPlate: {
    width: 3,
    height: 10,
    borderRadius: 1,
  },
  miniBarbellBar: {
    width: 8,
    height: 1.5,
  },
  detailLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  detailValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  exerciseNote: {
    marginTop: 10,
    color: '#666',
    fontSize: 13,
    fontStyle: 'italic',
  },
  // Running cards
  runningCard: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 10,
    marginBottom: 15,
    borderLeftWidth: 5,
  },
  runningCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  runningCardTitle: {
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
  },
  runningDetailsGrid: {
    gap: 10,
    marginBottom: 10,
  },
  runningDetailBox: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  runningDetailLabel: {
    fontSize: 13,
    color: '#666',
    fontWeight: '600',
  },
  runningDetailValue: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
    marginLeft: 10,
  },
  runningNote: {
    marginTop: 10,
    color: '#666',
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 19,
  },
  stridesSection: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  stridesSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  stridesDetail: {
    fontSize: 14,
    color: '#444',
    lineHeight: 20,
  },
  alternationSection: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  sessionBlock: {
    marginBottom: 12,
  },
  sessionBlockTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#555',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sessionBlockText: {
    fontSize: 14,
    color: '#444',
    lineHeight: 20,
  },
  mainSetBlock: {
    backgroundColor: 'rgba(231, 76, 60, 0.05)',
    padding: 15,
    borderRadius: 8,
    marginHorizontal: -5,
  },
  hardCeilingBox: {
    backgroundColor: 'rgba(231, 76, 60, 0.1)',
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(231, 76, 60, 0.2)',
  },
  hardCeilingLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#e74c3c',
    letterSpacing: 1,
    marginBottom: 4,
  },
  hardCeilingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#c0392b',
  },
  // Info button
  infoButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  infoButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f0f0f0',
    borderWidth: 1.5,
    borderColor: '#ccc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#888',
  },
  infoButtonLabel: {
    fontSize: 13,
    color: '#888',
    fontWeight: '500',
  },
  // Rest day
  restDay: {
    alignItems: 'center',
    padding: 40,
  },
  restDayTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#4CAF50',
    marginBottom: 10,
  },
  restDayText: {
    fontSize: 16,
    color: '#666',
  },
  warning: {
    marginTop: 15,
    color: '#e74c3c',
    fontWeight: '600',
    textAlign: 'center',
    fontSize: 14,
  },
  // Navigation
  navSection: {
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  navSectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#667eea',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  navigationButtons: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  navWeekDisplay: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  navWeekText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
  },
  btnPrimary: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnPrimaryText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '600',
  },
  btnSecondary: {
    flex: 1,
    backgroundColor: '#e0e0e0',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnSecondaryText: {
    color: '#333',
    fontSize: 15,
    fontWeight: '600',
  },
  // Edit Workout
  workoutTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  editWorkoutBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderRadius: 8,
  },
  editWorkoutBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  customizedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderLeftWidth: 4,
    marginBottom: 14,
  },
  customizedBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  customizedBannerCost: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  customizedResetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  customizedResetText: {
    fontSize: 12,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  editCostBox: {
    padding: 14,
    borderRadius: 10,
    borderLeftWidth: 5,
    marginBottom: 5,
  },
  editCostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  editCostLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  editCostDelta: {
    fontSize: 14,
    fontWeight: '800',
  },
  editCostMessage: {
    fontSize: 13,
    lineHeight: 18,
  },
  editExerciseRow: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
  },
  editExerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tierBadge: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    minWidth: 26,
    alignItems: 'center',
  },
  tierBadgeText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '800',
  },
  editExerciseName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  editExerciseAction: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  editExerciseActionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  editExerciseSummary: {
    marginTop: 6,
    fontSize: 13,
  },
  editExerciseInputs: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  editInputCol: {
    flex: 1,
  },
  editInputLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  editInputSmall: {
    padding: 8,
    borderWidth: 1.5,
    borderRadius: 6,
    fontSize: 14,
    textAlign: 'center',
  },
  addExerciseBtn: {
    padding: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 5,
  },
  addExerciseBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  editFooter: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
  },
  pickerRowName: {
    fontSize: 14,
    fontWeight: '600',
  },
  pickerRowMeta: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  tierPickerRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 5,
  },
  tierPickerOption: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
  },
  tierPickerLabel: {
    fontSize: 14,
    fontWeight: '800',
  },
  tierPickerName: {
    fontSize: 10,
    marginTop: 2,
    fontWeight: '600',
  },
  tierHelpText: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 8,
    lineHeight: 16,
  },
  scopePickerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 5,
  },
  scopeOption: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
  },
  scopeOptionLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  scopeOptionDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    gap: 10,
  },
  suggestionCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  suggestionCheckMark: {
    color: 'white',
    fontSize: 14,
    fontWeight: '800',
  },
  suggestionDesc: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  suggestionReason: {
    fontSize: 11,
    marginTop: 3,
    fontStyle: 'italic',
    lineHeight: 15,
  },
  // Plate calculator modal
  plateCalcSummary: {
    alignItems: 'center',
    marginBottom: 20,
    paddingVertical: 15,
  },
  plateCalcTargetLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 4,
  },
  plateCalcTarget: {
    fontSize: 36,
    fontWeight: '800',
  },
  plateCalcBarInfo: {
    fontSize: 13,
    marginTop: 6,
  },
  plateCalcWarning: {
    backgroundColor: 'rgba(231, 126, 34, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(231, 126, 34, 0.3)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  plateCalcWarningText: {
    color: '#e67e22',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  plateCalcSideLabel: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  plateCalcList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 15,
  },
  plateCalcItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
    minWidth: 90,
  },
  plateCalcItemCount: {
    fontSize: 16,
    fontWeight: '800',
  },
  plateCalcItemWeight: {
    fontSize: 15,
    fontWeight: '600',
  },
  plateCalcTotal: {
    fontSize: 13,
    fontStyle: 'italic',
    marginTop: 5,
  },
  // Plates grid
  platesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  plateChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    minWidth: 60,
    alignItems: 'center',
  },
  plateChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  // Settings button
  settingsButton: {
    marginHorizontal: 20,
    marginTop: 10,
    padding: 14,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
  },
  settingsButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  // Settings
  settingsSection: {
    backgroundColor: '#f8f9fa',
    padding: 25,
    borderRadius: 15,
    margin: 20,
  },
  settingsTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 20,
  },
  settingsSubtitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#667eea',
    marginBottom: 12,
  },
  rmGrid: {
    gap: 12,
  },
  rmInput: {
    marginBottom: 5,
  },
  rmLabel: {
    fontWeight: '600',
    marginBottom: 8,
    color: '#555',
    fontSize: 14,
  },
  textInput: {
    padding: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 8,
    fontSize: 16,
    backgroundColor: 'white',
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 15,
  },
  toggleSwitch: {
    width: 60,
    height: 30,
    backgroundColor: '#ccc',
    borderRadius: 15,
    padding: 3,
  },
  toggleSwitchActive: {},
  toggleCircle: {
    width: 24,
    height: 24,
    backgroundColor: 'white',
    borderRadius: 12,
  },
  toggleCircleActive: {
    marginLeft: 30,
  },
  toggleLabel: {
    fontSize: 14,
    color: '#555',
    flex: 1,
  },
  // Mode Toggle
  modeToggleContainerTop: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginVertical: 15,
    gap: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 5,
  },
  modeToggleButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  modeToggleButtonActive: {},
  modeToggleButtonInactive: {
    backgroundColor: 'transparent',
  },
  modeToggleText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  modeToggleTextActive: {
    color: 'white',
  },
  // TT Styles
  ttWorkoutContainer: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 10,
    borderLeftWidth: 5,
    borderLeftColor: '#4facfe',
  },
  ttSessionHeader: {
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  ttSessionType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  ttDrillsContainer: {
    marginTop: 10,
  },
  ttWorkoutLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#666',
    marginBottom: 15,
    letterSpacing: 1,
  },
  ttDrillItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    backgroundColor: 'white',
    borderRadius: 8,
    marginBottom: 8,
  },
  ttDrillName: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
    paddingRight: 10,
  },
  ttDrillTime: {
    fontSize: 14,
    fontWeight: '700',
    color: '#666',
  },
  ttModeNote: {
    marginTop: 15,
    padding: 10,
    backgroundColor: 'rgba(79, 172, 254, 0.1)',
    borderRadius: 8,
    fontSize: 13,
    color: '#4facfe',
    fontWeight: '600',
    textAlign: 'center',
  },
  ttSettingsNote: {
    marginTop: 10,
    fontSize: 13,
    color: '#666',
    fontStyle: 'italic',
  },
  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 25,
    width: '100%',
    maxWidth: 500,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#333',
  },
  modalClose: {
    padding: 5,
  },
  modalCloseText: {
    fontSize: 20,
    color: '#999',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#e74c3c',
    fontWeight: '600',
    marginBottom: 20,
  },
  modalScroll: {
    maxHeight: 400,
  },
  ruleItem: {
    flexDirection: 'row',
    marginBottom: 18,
    gap: 12,
  },
  ruleNumberBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#e74c3c',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  ruleNumberText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
  },
  ruleContent: {
    flex: 1,
  },
  ruleTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  ruleText: {
    fontSize: 13,
    color: '#555',
    lineHeight: 19,
  },
  phaseAdvanceButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  wedReminderText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    marginTop: 15,
    marginBottom: 15,
  },
  wedReminderSubtext: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
});
