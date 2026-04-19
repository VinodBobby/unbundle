import type { AnalyticsEvent } from "./events.js";

export interface AnalyticsProvider {
  track(event: AnalyticsEvent): void;
  identify(userId: string): void;
}

export class NoopAnalyticsProvider implements AnalyticsProvider {
  track(_event: AnalyticsEvent): void {}
  identify(_userId: string): void {}
}

export class ConsoleAnalyticsProvider implements AnalyticsProvider {
  track(event: AnalyticsEvent): void {
    console.log("[analytics]", event.type, event);
  }

  identify(userId: string): void {
    console.log("[analytics] identify", userId);
  }
}
