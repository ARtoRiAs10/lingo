"use client";
import { useEffect } from "react";
import { initAnalytics } from "@/lib/analytics";
export function AnalyticsInit() { useEffect(()=>{ initAnalytics().catch(()=>undefined); },[]); return null; }
