import { NavLink, useNavigate } from "react-router-dom";
import {
  LogOut,
  GraduationCap,
  LayoutDashboard,
  Calendar,
  ClipboardList,
  Layers,
  Settings,
  BookOpen,
  CheckCircle2,
  Megaphone,
  Award,
  X,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";

const studentNav = [
  { path: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/student/courses", label: "Courses", icon: BookOpen },
  { path: "/student/attendance", label: "Attendance", icon: CheckCircle2 },
  { path: "/student/academics", label: "Academics & Exams", icon: Award },
  { path: "/student/announcements", label: "Announcements", icon: Megaphone },
  { path: "/student/assignments", label: "Assignments", icon: ClipboardList },
  { path: "/student/clubs", label: "Clubs", icon: Layers },
  { path: "/student/settings", label: "Settings", icon: Settings },
];

export function StudentSidebar({ isOpen = false, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-40 flex h-screen w-60 flex-col bg-sidebar text-white transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-amber-400/30 px-3 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="rounded bg-white px-1.5 py-1 shrink-0 shadow-sm">
              <img
                src="/nitte-logo.png"
                onError={(e) => {
                  e.currentTarget.src = "https://nitte.edu.in/img/nitte-logo.png";
                }}
                alt="Nitte Logo"
                className="h-7 w-auto object-contain"
              />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">Intelli Campus</p>
              <p className="text-[11px] text-amber-300">NMIT Student Portal</p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-3">
          {studentNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-white/15 text-white"
                      : "text-white/70 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="mb-2 px-2">
            <p className="truncate text-xs font-medium text-white/90">
              {user?.name || "Student"}
            </p>
            <p className="truncate text-[11px] text-white/50">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-white/80 hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}

export default StudentSidebar;
