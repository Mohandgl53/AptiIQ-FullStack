export const getDashboardPath = (role?: string) => {
  switch (role?.toUpperCase()) {
    case 'TEACHER': return '/teacher/dashboard';
    case 'ADMIN': return '/admin';
    default: return '/dashboard';
  }
};
