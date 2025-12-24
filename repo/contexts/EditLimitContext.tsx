
import React, { createContext, useContext, useEffect, useState } from 'react';
import type { EditLimitState } from '../types';
import useUserLocalStorage from '../hooks/useUserLocalStorage';

const MAX_EDITS = 3;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

interface EditLimitContextType {
  canEdit: boolean;
  daysRemaining: number;
  editsLeft: number;
  recordEdit: () => void;
  resetEdits: () => void;
}

const EditLimitContext = createContext<EditLimitContextType | undefined>(undefined);

export const EditLimitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [editLimit, setEditLimit] = useUserLocalStorage<EditLimitState>('edit-limit-state', {
    count: 0,
    lastResetTimestamp: null,
  });

  // Effect to automatically reset the counter after 30 days
  useEffect(() => {
    if (editLimit.lastResetTimestamp && Date.now() - editLimit.lastResetTimestamp > THIRTY_DAYS_MS) {
      setEditLimit({ count: 0, lastResetTimestamp: null });
    }
  }, []);

  const recordEdit = () => {
    setEditLimit(prev => ({
      count: prev.count + 1,
      lastResetTimestamp: prev.lastResetTimestamp ?? Date.now(),
    }));
  };

  const resetEdits = () => {
    setEditLimit({ count: 0, lastResetTimestamp: null });
  };

  const canEdit = editLimit.count < MAX_EDITS;
  
  let daysRemaining = 0;
  if (editLimit.lastResetTimestamp && !canEdit) {
      const timePassed = Date.now() - editLimit.lastResetTimestamp;
      const timeRemaining = THIRTY_DAYS_MS - timePassed;
      daysRemaining = Math.max(0, Math.ceil(timeRemaining / (1000 * 60 * 60 * 24)));
  }

  const editsLeft = MAX_EDITS - editLimit.count;

  return (
    <EditLimitContext.Provider value={{ canEdit, daysRemaining, editsLeft, recordEdit, resetEdits }}>
      {children}
    </EditLimitContext.Provider>
  );
};

export const useEditLimit = () => {
  const context = useContext(EditLimitContext);
  if (context === undefined) {
    throw new Error('useEditLimit must be used within an EditLimitProvider');
  }
  return context;
};
