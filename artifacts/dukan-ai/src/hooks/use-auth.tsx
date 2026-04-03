import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useLocation } from "wouter";

interface User {
  userId: string;
  ownerName: string;
  shopName: string;
  whatsapp: string;
}

interface AuthContextType {
  user: User | null;
  signIn: (userId: string, password: string) => { success: boolean; error?: string };
  signUp: (userId: string, password: string, ownerName: string, shopName: string, whatsapp: string) => { success: boolean; error?: string };
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ACCOUNTS_KEY = "dukan_accounts";
const SESSION_KEY = "dukan_session";

function getAccounts(): Record<string, { password: string; ownerName: string; shopName: string; whatsapp: string }> {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "{}");
  } catch {
    return {};
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const session = localStorage.getItem(SESSION_KEY);
      return session ? JSON.parse(session) : null;
    } catch {
      return null;
    }
  });
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, [user]);

  const signIn = (userId: string, password: string): { success: boolean; error?: string } => {
    const accounts = getAccounts();
    const account = accounts[userId.toLowerCase()];
    if (!account) {
      return { success: false, error: "User ID not found. Please create an account first." };
    }
    if (account.password !== password) {
      return { success: false, error: "Incorrect password. Please try again." };
    }
    setUser({ userId: userId.toLowerCase(), ownerName: account.ownerName, shopName: account.shopName, whatsapp: account.whatsapp });
    setLocation("/");
    return { success: true };
  };

  const signUp = (userId: string, password: string, ownerName: string, shopName: string, whatsapp: string): { success: boolean; error?: string } => {
    const accounts = getAccounts();
    const key = userId.toLowerCase();
    if (accounts[key]) {
      return { success: false, error: "This User ID is already taken. Please choose another." };
    }
    accounts[key] = { password, ownerName, shopName, whatsapp };
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    setUser({ userId: key, ownerName, shopName, whatsapp });
    setLocation("/");
    return { success: true };
  };

  const signOut = () => {
    setUser(null);
    setLocation("/");
  };

  return (
    <AuthContext.Provider value={{ user, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
