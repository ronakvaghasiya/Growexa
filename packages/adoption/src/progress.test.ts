import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyTourAdvance,
  applyTourBack,
  applyTourRestart,
  applyTourSkip,
  canResumeTour,
  defaultAdoptionProgress,
  nextTourIndex,
  shouldAutoStartTour,
  shouldShowWelcome,
} from "./progress.ts";

test("default progress shows welcome and not auto-tour", () => {
  const p = defaultAdoptionProgress({
    userId: "u1",
    organizationId: "o1",
    surface: "dashboard",
  });
  assert.equal(shouldShowWelcome(p), true);
  assert.equal(shouldAutoStartTour(p), false);
  assert.equal(canResumeTour(p), false);
});

test("tour advance completes on last step", () => {
  let p = defaultAdoptionProgress({
    userId: "u1",
    organizationId: "o1",
    surface: "dashboard",
  });
  p = { ...p, welcomeSeenAt: new Date().toISOString(), tourStatus: "in_progress", tourStepIndex: 2 };
  p = applyTourAdvance(p, 3);
  assert.equal(p.tourStatus, "completed");
  assert.ok(p.tourCompletedAt);
});

test("tour back and skip and restart", () => {
  let p = defaultAdoptionProgress({
    userId: "u1",
    organizationId: null,
    surface: "admin",
  });
  p = { ...p, tourStatus: "in_progress", tourStepIndex: 2 };
  p = applyTourBack(p);
  assert.equal(p.tourStepIndex, 1);
  p = applyTourSkip(p);
  assert.equal(p.tourStatus, "skipped");
  p = applyTourRestart(p);
  assert.equal(p.tourStatus, "in_progress");
  assert.equal(p.tourStepIndex, 0);
  assert.equal(p.tourSkippedAt, null);
});

test("nextTourIndex clamps", () => {
  assert.equal(nextTourIndex(0, 5, -1), 0);
  assert.equal(nextTourIndex(4, 5, 1), 4);
  assert.equal(nextTourIndex(2, 5, 1), 3);
});
