"use client";

import { useEffect, useState } from "react";

type ApiState = "checking" | "online" | "offline";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function ApiStatus() {
  const [state, setState] = useState<ApiState>("checking");

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_BASE_URL}/health`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error("FastAPI no respondió correctamente");
        }
        setState("online");
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        setState("offline");
      });

    return () => controller.abort();
  }, []);

  const labels: Record<ApiState, string> = {
    checking: "Comprobando API",
    online: "API disponible",
    offline: "API desconectada",
  };

  return (
    <span className={`api-status api-status--${state}`} role="status">
      <span className="status-dot" aria-hidden="true" />
      {labels[state]}
    </span>
  );
}
