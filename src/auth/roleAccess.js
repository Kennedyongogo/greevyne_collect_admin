/** Greevyne Collect admin portal — only `admin` accounts sign in, and they can open every page. */

const ADMIN_PATHS = ["/home", "/forms", "/users", "/settings"];

export function homeForRole() {
  return "/home";
}

export function canOpenPath(role, pathname = "") {
  if (role !== "admin") return false;
  return ADMIN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}
