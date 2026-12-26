import {
  CalendarDays,
  Compass,
  IdCard,
  Lightbulb,
  TicketCheck,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import "./bottom-nav.css";
import "./bottom-nav-christmas.css";

export default function BottomNav({ user }) {
  const location = useLocation();
  const portalPath = user
    ? user.role === "admin"
      ? "/admin"
      : "/dashboard"
    : "/login";
  const portalLabel =
    user?.role === "admin" ? "Admin" : user ? "Dashboard" : "Sign in";
  const portalActive = [
    "/login",
    "/admin/login",
    "/dashboard",
    "/admin",
    "/scanner",
  ].includes(location.pathname);
  const items = [
    {
      label: "Home",
      to: "/",
      icon: Compass,
      active: location.pathname === "/" && !location.hash,
    },
    {
      label: "Explore",
      to: "/#event-details",
      icon: Lightbulb,
      active: location.hash === "#event-details",
    },
    {
      label: "Schedule",
      to: "/#schedule",
      icon: CalendarDays,
      active: location.hash === "#schedule",
    },
    {
      label: portalLabel,
      to: portalPath,
      icon: IdCard,
      active: portalActive,
    },
  ];

  return (
    <nav className="bottom-dock" aria-label="Main navigation">
      {items.map(({ label, to, icon: Icon, active }) => (
        <Link
          key={label}
          className={`bottom-dock-item${active ? " is-active" : ""}`}
          to={to}
          aria-label={label}
          aria-current={active ? "page" : undefined}
          title={label}
        >
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
      {user?.role === "admin" && (
        <Link
          className={`bottom-dock-register${location.pathname === "/register" ? " is-active" : ""}`}
          to="/register"
          aria-current={location.pathname === "/register" ? "page" : undefined}
        >
          <TicketCheck aria-hidden="true" />
          <span>Register team</span>
        </Link>
      )}
    </nav>
  );
}
