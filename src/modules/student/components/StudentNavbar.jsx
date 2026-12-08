import { Link } from "react-router-dom";
import { Menu } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";

export function StudentNavbar({ title, onMenuClick }) {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card">
      <div className="flex h-14 items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {onMenuClick && (
            <button
              type="button"
              onClick={onMenuClick}
              className="rounded-md border border-line p-2 text-muted hover:bg-surface hover:text-ink lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <h1 className="text-base font-semibold text-ink">{title}</h1>
        </div>
        <div className="flex items-center gap-3">
          {user && (
            <Link
              to="/student/settings"
              title={`${user.name} (${user.studentId || "Student"})`}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              {user.name?.charAt(0)?.toUpperCase() || "S"}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export default StudentNavbar;
