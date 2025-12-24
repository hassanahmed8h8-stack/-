import React, { useState, useEffect, useCallback } from 'react';

function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, React.Dispatch<React.SetStateAction<T>>] {
  // A function to read the value from localStorage, wrapped in useCallback
  // so it's not recreated on every render unless the key or initialValue changes.
  const readValue = useCallback(() => {
    // Prevent build errors during server-side rendering
    if (typeof window === 'undefined') {
      return initialValue;
    }
    try {
      const item = window.localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : initialValue;
    } catch (error) {
      console.warn(`Error reading localStorage key “${key}”:`, error);
      return initialValue;
    }
  }, [key, initialValue]);

  // The state that holds the current value, initialized lazily.
  const [storedValue, setStoredValue] = useState<T>(readValue);

  // A custom setter function that updates the state AND writes to localStorage.
  // This version uses a functional update to prevent race conditions and stale state.
  const setValue: React.Dispatch<React.SetStateAction<T>> = useCallback(
    (value) => {
      try {
        // Use a functional update to get the latest state value
        setStoredValue((currentStoredValue) => {
          const newValue = value instanceof Function ? value(currentStoredValue) : value;
          // Update localStorage
          window.localStorage.setItem(key, JSON.stringify(newValue));
          // Update the component's state
          return newValue;
        });
      } catch (error) {
        console.warn(`Error setting localStorage key “${key}”:`, error);
      }
    },
    [key] // No dependency on storedValue, preventing stale closures.
  );

  // This effect runs when the key changes (e.g., user logs in/out)
  // to ensure the state is synced with the correct localStorage item.
  useEffect(() => {
    setStoredValue(readValue());
  }, [key, readValue]);

  return [storedValue, setValue];
}

export default useLocalStorage;
