"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/store/auth";
import { isAdmin } from "@/lib/challenges/client";

const KEY = "forge:is-admin";

/** O dono do app? Enquanto o Palavra de Ferro está em teste, só ele vê. */
export function useIsAdmin(): boolean | null {
  const { user } = useAuth();
  const [admin, setAdmin] = useState<boolean | null>(() => {
    try {
      return localStorage.getItem(KEY) === "1" ? true : null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    if (!user) {
      setAdmin(false);
      return;
    }
    let alive = true;
    isAdmin()
      .then((ok) => {
        if (!alive) return;
        setAdmin(ok);
        try {
          if (ok) localStorage.setItem(KEY, "1");
          else localStorage.removeItem(KEY);
        } catch {}
      })
      .catch(() => alive && setAdmin(false));
    return () => {
      alive = false;
    };
  }, [user]);
  return admin;
}
