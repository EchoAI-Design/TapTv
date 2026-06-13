"use client";

import { useEffect } from "react";

export function BodyScroll() {
  useEffect(() => {
    document.body.classList.add("scroll");
    return () => document.body.classList.remove("scroll");
  }, []);
  return null;
}
