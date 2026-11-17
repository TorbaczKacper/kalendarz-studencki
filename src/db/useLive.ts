import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useState } from 'react';

/**
 * Wynik zapytania odświeżany po każdej zmianie w podanych tabelach.
 * (useLiveQuery z drizzle śledzi tylko główną tabelę zapytania, a my często łączymy kilka.)
 */
export function useLive<T>(load: () => Promise<T>, tables: string[], deps: unknown[], initial: T): T {
  const [data, setData] = useState<T>(initial);

  useEffect(() => {
    let cancelled = false;
    const run = () => {
      load()
        .then((result) => {
          if (!cancelled) setData(result);
        })
        .catch((e: unknown) => console.warn('Błąd zapytania do bazy', e));
    };
    run();
    const sub = addDatabaseChangeListener(({ tableName }) => {
      if (tables.includes(tableName)) run();
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return data;
}
