import React, { createContext, useState, useEffect, useContext } from 'react';
import { userAPI } from '../services/api';

export interface User {
  id: number;
  employee_id: string;
  email: string;
  full_name: string;
  department: string;
  role: string;
}

interface LearnerState {
  user: User;
  setUser: (user: User) => void;
}

const LearnerContext = createContext<LearnerState | null>(null);

export function useLearner() {
  const context = useContext(LearnerContext);
  if (!context) throw new Error('Learner profile is unavailable');
  return context;
}

export const LocalLearnerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    userAPI.getCurrentUser()
      .then((learner: User) => {
        if (learner.role !== 'employee') throw new Error('Expected a learner profile');
        if (active) setUser(learner);
      })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);

  if (failed) return (
    <main className="min-h-screen grid place-content-center text-center gap-4" role="alert">
      <p>Could not load your local training profile.</p>
      <button className="font-semibold text-primary-dark" onClick={() => window.location.reload()}>Try again</button>
    </main>
  );
  if (!user) return <main className="min-h-screen grid place-content-center" role="status">Loading training…</main>;

  return (
    <LearnerContext.Provider value={{ user, setUser }}>
      {children}
    </LearnerContext.Provider>
  );
};
