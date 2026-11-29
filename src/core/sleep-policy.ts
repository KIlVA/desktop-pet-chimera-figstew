const sleepAfterInactivityMs = 60_000;
const minimumSleepDurationMs = 5 * 60_000;

export const sleepPolicy = {
  canStart(now: number, lastUserInteractionAt: number): boolean {
    return now - lastUserInteractionAt >= sleepAfterInactivityMs;
  },
  canFinish(now: number, sleepStartedAt: number): boolean {
    return now - sleepStartedAt >= minimumSleepDurationMs;
  },
};
