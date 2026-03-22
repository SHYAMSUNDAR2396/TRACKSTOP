import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlockPreference, TrackerHit } from '../types';

const BLOCK_PREFERENCES_KEY = 'block_preferences';

export default function useBlockPreferences() {
  const [preferences, setPreferences] = useState<BlockPreference[]>([]);

  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const raw = await AsyncStorage.getItem(BLOCK_PREFERENCES_KEY);
        if (!raw) {
          return;
        }

        const parsed = JSON.parse(raw) as BlockPreference[];
        setPreferences(parsed);
      } catch {
        setPreferences([]);
      }
    };

    loadPreferences().catch(() => undefined);
  }, []);

  const toggleCategory = async (appName: string, category: string): Promise<void> => {
    const nextPreferences = (() => {
      const existing = preferences.find((item) => item.appName === appName);

      if (!existing) {
        return [
          ...preferences,
          {
            appName,
            blockedCategories: [category],
          },
        ];
      }

      const hasCategory = existing.blockedCategories.includes(category);
      const updatedCategories = hasCategory
        ? existing.blockedCategories.filter((item) => item !== category)
        : [...existing.blockedCategories, category];

      return preferences.map((item) =>
        item.appName === appName
          ? {
              ...item,
              blockedCategories: updatedCategories,
            }
          : item,
      );
    })();

    setPreferences(nextPreferences);
    await AsyncStorage.setItem(
      BLOCK_PREFERENCES_KEY,
      JSON.stringify(nextPreferences),
    );
  };

  const isBlocked = (appName: string, category: string): boolean => {
    const appPreference = preferences.find((item) => item.appName === appName);
    if (!appPreference) {
      return false;
    }

    return appPreference.blockedCategories.includes(category);
  };

  const getBlockedDomains = (hits: TrackerHit[]): string[] => {
    const blocked = hits.filter((hit) => isBlocked(hit.appName, hit.category));
    return Array.from(new Set(blocked.map((hit) => hit.domain)));
  };

  return { preferences, toggleCategory, isBlocked, getBlockedDomains };
}
