import { useEffect } from 'react';

// Forms with changes that are not saved yet, by key. Navigation (logo, menu) asks before leaving them.
const dirty = new Set();

export function hasUnsavedChanges() {
  return dirty.size > 0;
}

export function forgetUnsavedChanges() {
  dirty.clear();
}

/** Marks the form {@code key} as changed while {@code changed} is true; a closed form is never "dirty". */
export function useUnsavedChanges(key, changed) {
  useEffect(() => {
    if (changed) dirty.add(key); else dirty.delete(key);
    return () => dirty.delete(key);
  }, [key, changed]);
}
