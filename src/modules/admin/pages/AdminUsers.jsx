import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Filter, Mail, MoreVertical } from "lucide-react";
import { PageHeader } from "../../../shared/components/PageHeader";
import { Table } from "../../../shared/components/Table";
import { adminService } from "../services/adminService";
import { Badge } from "../../../shared/components/Badge";
import { Button } from "../../../shared/components/Button";

export function AdminUsers({ role, title }) {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const enrichUserData = (data) => {
    return data.map((u) => {
      const isStudent = u.role === "student";
      const isTeacher = u.role === "teacher";
      const isAdmin = u.role === "admin";
      const deptLabel = u.departmentId?.name || u.departmentId?.code || (isAdmin ? "Administration" : "Unassigned");

      return {
        ...u,
        semester: isStudent && u.year ? `Year ${u.year}` : undefined,
        department: deptLabel,
        permissions: isAdmin ? "Full Access" : undefined,
      };
    });
  };

  useEffect(() => {
    setIsLoading(true);
    adminService
      .getUsers(role)
      .then(({ data }) => setUsers(enrichUserData(data)))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [role]);

  const departmentOptions = Array.from(
    new Set(users.map((u) => u.department).filter(Boolean))
  ).sort();

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.employeeId &&
        u.employeeId.toLowerCase().includes(search.toLowerCase())) ||
      (u.studentId && u.studentId.toLowerCase().includes(search.toLowerCase()));
    const matchesDept = !departmentFilter || u.department === departmentFilter;
    const matchesRole = !roleFilter || u.role === roleFilter;
    const matchesStatus =
      !statusFilter ||
      (statusFilter === "active" ? u.isActive : !u.isActive);
    return matchesSearch && matchesDept && matchesRole && matchesStatus;
  });

  const getColumns = () => {
    const baseColumns = [
      {
        key: "name",
        header: "User",
        render: (row) => (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-surface border border-line flex items-center justify-center text-sm font-medium text-muted shrink-0">
              {row.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-medium text-ink">{row.name}</p>
              <p className="text-xs text-muted flex items-center gap-1">
                <Mail className="w-3 h-3" /> {row.email}
              </p>
            </div>
          </div>
        ),
      },
    ];

    if (!role) {
      baseColumns.push({
        key: "role",
        header: "Role",
        render: (row) => (
          <Badge
            variant={
              row.role === "admin"
                ? "danger"
                : row.role === "teacher"
                  ? "primary"
                  : "neutral"
            }
          >
            {row.role
              ? row.role.charAt(0).toUpperCase() + row.role.slice(1)
              : "Unknown"}
          </Badge>
        ),
      });
      baseColumns.push({
        key: "department",
        header: "Department",
        render: (row) => (
          <span className="text-sm text-ink">{row.department || "—"}</span>
        ),
      });
    }

    if (role === "student") {
      baseColumns.push({
        key: "academic",
        header: "Academic Info",
        render: (row) => (
          <div>
            <p className="text-sm text-ink">{row.department}</p>
            <p className="text-xs text-muted">
              {row.semester || "Year 1"} • {row.studentId || "—"}
            </p>
          </div>
        ),
      });
    } else if (role === "teacher") {
      baseColumns.push({
        key: "department",
        header: "Department",
        render: (row) => (
          <span className="text-sm text-ink">{row.department}</span>
        ),
      });
      baseColumns.push({
        key: "employeeId",
        header: "Employee ID",
        render: (row) => (
          <span className="text-sm font-mono text-muted">
            {row.employeeId || "—"}
          </span>
        ),
      });
    } else if (role === "admin") {
      baseColumns.push({
        key: "permissions",
        header: "Permissions",
        render: (row) => (
          <span className="text-sm font-mono text-muted">
            {row.permissions}
          </span>
        ),
      });
    }

    baseColumns.push({
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge variant={row.isActive ? "success" : "danger"}>
          {row.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    });

    baseColumns.push({
      key: "actions",
      header: "",
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Link
            to={`/admin/users/${row._id}`}
            className="p-1.5 text-primary hover:bg-primary/10 rounded transition-colors"
            title="View Profile"
          >
            <Search className="w-4 h-4" />
          </Link>
          <button
            className="p-1.5 text-muted hover:text-ink hover:bg-surface rounded transition-colors"
            title="Quick Actions"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      ),
    });

    return baseColumns;
  };

  return (
    <div className="animate-in fade-in duration-500 pb-8 h-full">
      <PageHeader
        title={title}
        description={`Manage ${role || "all"} accounts and system access`}
      />

      <div className="bg-card border border-line rounded-lg shadow-sm mb-6 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input
              type="text"
              placeholder={`Search ${role || "user"}s by name, email, or ID...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-line rounded-md text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-shadow"
            />
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="px-3 py-2 border border-line rounded-md text-sm text-ink focus:outline-none focus:border-primary bg-card"
            >
              <option value="">All Departments</option>
              {departmentOptions.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant={showFilters ? "primary" : "secondary"}
              onClick={() => setShowFilters((v) => !v)}
              className="gap-2 shrink-0"
            >
              <Filter className="w-4 h-4" /> Filters
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3 text-sm">
            {!role && (
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-1.5 border border-line rounded-md text-xs text-ink bg-surface"
              >
                <option value="">All Roles</option>
                <option value="student">Students</option>
                <option value="teacher">Teachers</option>
                <option value="admin">Admins</option>
              </select>
            )}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 border border-line rounded-md text-xs text-ink bg-surface"
            >
              <option value="">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
            {(departmentFilter || roleFilter || statusFilter || search) && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setDepartmentFilter("");
                  setRoleFilter("");
                  setStatusFilter("");
                }}
                className="text-xs font-medium text-primary hover:underline"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}
      </div>

      <Table
        columns={getColumns()}
        data={filteredUsers}
        isLoading={isLoading}
        emptyMessage={`No ${role || "user"}s found matching your search.`}
      />
    </div>
  );
}

export function AdminTeachers() {
  return <AdminUsers role="teacher" title="Faculty Management" />;
}

export function AdminStudents() {
  return <AdminUsers role="student" title="Student Directory" />;
}
