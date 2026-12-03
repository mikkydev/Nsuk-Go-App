import { useState } from "react";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import NotificationsIcon from "@mui/icons-material/Notifications";
import LogoutIcon from "@mui/icons-material/Logout";
import "../../styles/token.css";
import "./dashboard.css";

// Wraps every role's dashboard.
// sections: [{ heading: "Academic operations", items: [{ id, label, icon, badge, soon }] }]
//   badge = small red text like "1 Clash", soon = true shows a disabled "Soon" item
// footerSections: same shape, shown at the bottom of the sidebar
export default function DashboardLayout({
  brand = "Nsuk Go",
  brandSub = "Timetable & Clash System",
  sections,
  footerSections = [],
  activeId,
  onNavigate,
  user,
  sessionLabel,
  unreadCount = 0,
  onLogout,
  children,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const initial = user.name ? user.name.charAt(0).toUpperCase() : "?";

  function chooseItem(id) {
    onNavigate(id);
    setDrawerOpen(false); // close the drawer on mobile after choosing
  }

  function renderSection(section) {
    return (
      <div className="nx-nav__group" key={section.heading}>
        <p className="nx-nav__heading">{section.heading}</p>
        {section.items.map((item) => (
          <button
            key={item.id}
            className={"nx-nav__item" + (item.id === activeId ? " nx-nav__item--active" : "")}
            onClick={() => chooseItem(item.id)}
            disabled={item.soon}
            aria-current={item.id === activeId ? "page" : undefined}
          >
            {item.icon}
            <span className="nx-nav__label">{item.label}</span>
            {item.badge && <span className="nx-nav__badge">{item.badge}</span>}
            {item.soon && <span className="nx-nav__soon">Soon</span>}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="nx-shell">
      {drawerOpen && <div className="nx-overlay" onClick={() => setDrawerOpen(false)} />}

      <aside className={"nx-sidebar" + (drawerOpen ? " nx-sidebar--open" : "")}>
        <div className="nx-sidebar__top">
          <div className="nx-brandrow">
            <div className="nx-logo">{brand.charAt(0)}</div>
            <div>
              <p className="nx-brand">{brand}</p>
              <p className="nx-brand__sub">{brandSub}</p>
            </div>
          </div>
          <button className="nx-icon-btn nx-sidebar__close" onClick={() => setDrawerOpen(false)} aria-label="Close menu">
            <CloseIcon />
          </button>
        </div>

        <nav className="nx-nav" aria-label="Dashboard">
          {sections.map(renderSection)}
        </nav>

        <div className="nx-sidebar__bottom">
          {footerSections.map(renderSection)}
          <button className="nx-nav__item" onClick={onLogout}>
            <LogoutIcon />
            <span className="nx-nav__label">Log out</span>
          </button>
        </div>
      </aside>

      <div className="nx-main">
        <header className="nx-topbar">
          <button className="nx-icon-btn nx-topbar__menu" onClick={() => setDrawerOpen(true)} aria-label="Open menu">
            <MenuIcon />
          </button>

          <div className="nx-topbar__spacer">
            {sessionLabel && <span className="nx-session">{sessionLabel}</span>}
          </div>

          <button
            className="nx-icon-btn"
            onClick={() => onNavigate("notifications")}
            aria-label={"Notifications, " + unreadCount + " unread"}
          >
            <NotificationsIcon />
            {unreadCount > 0 && <span className="nx-bell__count">{unreadCount}</span>}
          </button>

          <div className="nx-user">
            <div className="nx-user__text">
              <p className="nx-user__name">{user.name}</p>
              <p className="nx-user__detail">{user.detail}</p>
            </div>
            <div className="nx-user__avatar">{initial}</div>
          </div>
        </header>

        <main className="nx-content">{children}</main>
      </div>
    </div>
  );
}