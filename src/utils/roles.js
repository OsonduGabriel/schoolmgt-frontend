export const ROLES = { SUPER_ADMIN: "super_admin", ADMIN: "admin", TEACHER: "teacher", STUDENT: "student" };

// Where each role lands after login. Confirm these paths with Sanni.
export const ROLE_HOME = {
  super_admin: "/super",
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
};

export const homeFor = (role) => ROLE_HOME[role] || "/login";
