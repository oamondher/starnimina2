import React, { createContext, useContext, useState, useCallback } from "react";
import { API_BASE } from "@/config";
import { isDemoCode, DEMO_LOOKUP_RESPONSE } from "@/demoMode";

export type StarData = {
  registrationCode: string;
  starName: string;
  dedicatedTo?: string;
  dedicationDate: string;
  occasion: string;
  packageType: string;
  certificateDesign?: string;
  registeredAt: string;
  star: {
    ra: number; dec: number; mag: number;
    constellation: string | null; properName: string | null;
    spect: string | null; dist: number | null;
    isBinary: boolean; hipId: number | null;
  };
};

interface StarCtx {
  data: StarData | null;
  loading: boolean;
  error: string;
  lookup: (code: string) => Promise<boolean>;
  logout: () => void;
}

const StarContext = createContext<StarCtx>({
  data: null,
  loading: false,
  error: "",
  lookup: async () => false,
  logout: () => {},
});

export function StarProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<StarData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const lookup = useCallback(async (code: string): Promise<boolean> => {
    setLoading(true);
    setError("");
    try {
      if (isDemoCode(code)) {
        setData(DEMO_LOOKUP_RESPONSE as any);
        setLoading(false);
        return true;
      }
      const res = await fetch(`${API_BASE}/api/lookup?code=${encodeURIComponent(code)}`);
      const json = await res.json();
      if (json.star) {
        setData(json);
        setLoading(false);
        return true;
      } else {
        setError(json.error ?? "Star not found");
        setLoading(false);
        return false;
      }
    } catch {
      setError("Connection error");
      setLoading(false);
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    setData(null);
    setError("");
  }, []);

  return (
    <StarContext.Provider value={{ data, loading, error, lookup, logout }}>
      {children}
    </StarContext.Provider>
  );
}

export function useStar() {
  return useContext(StarContext);
}
