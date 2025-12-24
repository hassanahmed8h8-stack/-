
import React from 'react';
import useLocalStorage from './useLocalStorage';
import { useAuth } from '../contexts/AuthContext';

function useUserLocalStorage<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
    const { currentUser } = useAuth();
    // Use a generic key if no user is logged in, or for non-user-specific data
    const userKey = currentUser ? `${key}-${currentUser.username}` : key;
    return useLocalStorage<T>(userKey, initialValue);
}

export default useUserLocalStorage;
