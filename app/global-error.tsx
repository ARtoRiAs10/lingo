"use client";
export default function GlobalError({ reset }: { reset: () => void }) { return (<html lang="en"><body><div style={{padding:24,textAlign:"center"}}><h1>Something went wrong</h1><button onClick={reset}>Retry</button></div></body></html>); }
