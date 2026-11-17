import { create } from 'zustand';

import { db } from '@/db/client';
import { settings as settingsTable } from '@/db/schema';
import type { ThemePreference } from '@/types/domain';

export type Settings = {
  theme: ThemePreference;
  /** Semestr pokazywany w aplikacji (null = jeszcze nie wybrano). */
  activeSemesterId: string | null;
  remindersEnabled: boolean;
  /** Godzina przypomnień „X dni przed” i „w dniu terminu” ("GG:MM"). */
  reminderTime: string;
};

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  activeSemesterId: null,
  remindersEnabled: true,
  reminderTime: '08:00',
};

type SettingsState = Settings & {
  loaded: boolean;
  load: () => Promise<void>;
  update: <K extends keyof Settings>(key: K, value: Settings[K]) => Promise<void>;
};

export const useSettings = create<SettingsState>((set) => ({
  ...DEFAULT_SETTINGS,
  loaded: false,

  load: async () => {
    const rows = await db.select().from(settingsTable);
    const stored: Partial<Settings> = {};
    for (const { key, value } of rows) {
      if (key in DEFAULT_SETTINGS) {
        try {
          (stored as Record<string, unknown>)[key] = JSON.parse(value);
        } catch {
          // Uszkodzona wartość – zostaje domyślna.
        }
      }
    }
    set({ ...DEFAULT_SETTINGS, ...stored, loaded: true });
  },

  update: async (key, value) => {
    set({ [key]: value } as Partial<SettingsState>);
    const json = JSON.stringify(value);
    await db
      .insert(settingsTable)
      .values({ key, value: json })
      .onConflictDoUpdate({ target: settingsTable.key, set: { value: json } });
  },
}));
