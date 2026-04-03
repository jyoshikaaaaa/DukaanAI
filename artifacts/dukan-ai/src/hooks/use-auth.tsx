import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useLocation } from "wouter";

interface User {
  phone: string;
  ownerName: string;
  shopName: string;
}

interface AuthContextType {
  user: User | null;
  signIn: (phone: string, ownerName: string) => void;
  signUp: (phone: string, ownerName: string, shopName: string) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem("dukan_user");
    return stored ? JSON.parse(stored) : null;
  });
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (user) {
      localStorage.setItem("dukan_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("dukan_user");
    }
  }, [user]);

  const signIn = (phone: string, ownerName: string) => {
    const stored = localStorage.getItem("dukan_shop_name") || "My Shop";
    setUser({ phone, ownerName, shopName: stored });
    setLocation("/");
  };

  const signUp = (phone: string, ownerName: string, shopName: string) => {
    localStorage.setItem("dukan_shop_name", shopName);
    setUser({ phone, ownerName, shopName });
    setLocation("/");
  };

  const signOut = () => {
    setUser(null);
    setLocation("/auth");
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
