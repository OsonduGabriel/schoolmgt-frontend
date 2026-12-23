// Students do not use the platform yet, so the screens that create their logins are hidden.
// The server enforces this (STUDENT_ACCESS); set VITE_STUDENT_ACCESS=open with it to show them again.
export const STUDENT_ACCESS_OPEN = import.meta.env.VITE_STUDENT_ACCESS === "open";
