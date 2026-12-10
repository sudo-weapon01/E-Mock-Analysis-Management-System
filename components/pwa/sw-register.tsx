"use client";

import { useEffect } from "react";
import { toast } from "sonner";

/**
 * Registers the app-shell service worker (public/sw.js) once per session and
 * tells the user when a new build is ready. Skipped in development so hot
 * reloads never serve stale HTML.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    let registration: ServiceWorkerRegistration | undefined;

    const register = async () => {
      try {
        registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });

        registration.addEventListener("updatefound", () => {
          const installing = registration?.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              toast("A new version is ready", {
                description: "Reload to pick up the latest build.",
                action: {
                  label: "Reload",
                  onClick: () => {
                    installing.postMessage("SKIP_WAITING");
                    window.location.reload();
                  },
                },
                duration: 12000,
              });
            }
          });
        });
      } catch {
        // Offline support is an enhancement — never break the app for it.
      }
    };

    if (document.readyState === "complete") void register();
    else window.addEventListener("load", register, { once: true });

    return () => {
      window.removeEventListener("load", register);
    };
  }, []);

  return null;
}
