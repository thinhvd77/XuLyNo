const reportPermissionService = require('./reportPermission.service');

function getUserPermissions(user) {
  const deptDefault = ['KH&XLRR', 'KH&QLRR'];
  const isAdmin = user.role === 'administrator';
  const isDirector = user.role === 'director' || user.role === 'deputy_director';
  const isManager = user.role === 'manager';
  const isDeputyManager = user.role === 'deputy_manager';
  const isEmployee = user.role === 'employee';
  const isKTGSNB = user.dept === 'KTGSNB';
  const isManagerKHDN = user.role === 'manager' && user.dept === 'KHDN';

  // KTGSNB has director-level access regardless of role
  const canAccessDirectorDashboard =
    isDirector || (isManager && user.dept === 'KHDN') || deptDefault.includes(user.dept) || user.dept === 'KTGSNB';
  const canAccessManagerDashboard = (isManager || isDeputyManager) && user.dept !== 'KTGSNB' && user.dept !== 'KH&QLRR' && !isManagerKHDN;
  // Admin does not need /my-cases
  let canAccessMyCases = (isEmployee || isManager || isDeputyManager) && user.dept !== 'KTGSNB' && user.dept !== 'KH&QLRR' && !isManagerKHDN;
  const canAccessAdminPages = isAdmin;
  // If user is allowlisted for export, grant KH&QLRR-like access to Import
  const canImport = deptDefault.includes(user.dept);
  //  || (user.dept !== 'KTGSNB' && (() => {
  //   const allowlist = reportPermissionService.getAllowedEmployees();
  //   return Array.isArray(allowlist) && allowlist.includes(user.employee_code);
  // })());

  // Report export permission per business rules: default or allowlist
  // KTGSNB must be allowlisted for export; they don't have default export rights
  const hasDefaultExport = deptDefault.includes(user.dept);
  let canExportReport = hasDefaultExport;
  if (!canExportReport) {
    const allowlist = reportPermissionService.getAllowedEmployees();
    canExportReport = Array.isArray(allowlist) ? allowlist.includes(user.employee_code) : false;
  }

  // If user is delegated to export reports, also allow access to My Cases page
  if (!canAccessMyCases && canExportReport && !isAdmin && !isKTGSNB && !deptDefault.includes(user.dept) && !isManagerKHDN) {
    canAccessMyCases = true;
  }

  return {
    canAccessDirectorDashboard,
    canAccessManagerDashboard,
    canAccessMyCases,
    canAccessAdminPages,
    canImport,
    canExportReport,
  };
}

module.exports = {
  getUserPermissions,
};


