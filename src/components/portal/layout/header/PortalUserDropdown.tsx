
/*
 * File Location: shivanyams/src/components/portal/layout/header/PortalUserDropdown.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.3 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: a3e802f7ba90b45a1d57fd180d9672e768de93fd
 * Both repositories are read-only references.
 *
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Corrected dropdown focus management,
 * keyboard navigation and hidden menu accessibility.
 * Existing authentication, UI and CSS preserved.
 * Browser verification pending.
 */
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Avatar,
  LoginIcon,
  LogoutIcon,
  MonitorIcon,
  SettingsIcon,
  UserCheckIcon,
  UserIcon,
  UserPlusIcon,
} from "shivanya-ui";

import Link from "next/link";
import { capitalizeWords } from "shivanya-core";
import { getPortalApiUrl } from "../../category/CategoryGrid";
import { authenticatedFetch } from "../../../../lib/authenticated-fetch";
import { useAuth } from "shivanya-auth";

type UserDropdownView =
  | "profile"
  | "sessions"
  | "settings";

interface PortalUserDropdownProps {
  onNavigate?: (view: UserDropdownView) => void;
  onLogin?: () => void;
  onRegister?: () => void;
}

export function PortalUserDropdown({
  onNavigate,
  onLogin,
  onRegister,
}: PortalUserDropdownProps) {
  const {
    user,
    loading,
    isAuthenticated,
    logout,
  } = useAuth();

  const [open, setOpen] = useState(false);
  const [staffAccessFor, setStaffAccessFor] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const isOpen = !loading && open;
  const authenticated = !loading && isAuthenticated;
  const accountId = user?.id == null ? null : String(user.id);
  const checkStaff = isOpen && authenticated && accountId !== null && user?.roles?.includes("admin") !== true;

  useEffect(() => {
    if (!checkStaff || accountId === null) return;
    const controller = new AbortController();
    void authenticatedFetch(getPortalApiUrl("staff/access/"), { signal: controller.signal })
      .then(async response => response.ok ? response.json() : null)
      .then(data => {
        if (!controller.signal.aborted) setStaffAccessFor(data?.available === true ? accountId : null);
      })
      .catch(() => { if (!controller.signal.aborted) setStaffAccessFor(null); });
    return () => controller.abort();
  }, [checkStaff, accountId]);

  const closeMenu = useCallback(() => {
    const focusedElement = document.activeElement;

    if (menuRef.current?.contains(focusedElement)) {
      const trigger = triggerRef.current;

      if (trigger && !trigger.disabled) {
        trigger.focus({ preventScroll: true });
      } else if (focusedElement instanceof HTMLElement) {
        focusedElement.blur();
      }
    }

    setOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        closeMenu();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        dropdownRef.current?.contains(document.activeElement)
      ) {
        event.preventDefault();
        closeMenu();
        triggerRef.current?.focus({ preventScroll: true });
      }
    }

    document.addEventListener(
      "mousedown",
      handleClickOutside,
    );

    document.addEventListener(
      "keydown",
      handleKeyDown,
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside,
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, [isOpen, closeMenu]);

  const firstName = capitalizeWords(
    user?.first_name ?? "",
  );

  const lastName = capitalizeWords(
    user?.last_name ?? "",
  );

  const fullName =
    `${firstName} ${lastName}`.trim() ||
    capitalizeWords(user?.username ?? "") ||
    user?.email?.trim() ||
    "User";

  const handleToggle = () => {
    if (loading) return;
    setStaffAccessFor(null);

    if (open) {
      closeMenu();
    } else {
      setOpen(true);
    }
  };

  const navigate = (view: UserDropdownView) => {
    closeMenu();
    onNavigate?.(view);
  };

  const handleLogin = () => {
    closeMenu();
    onLogin?.();
  };

  const handleRegister = () => {
    closeMenu();
    onRegister?.();
  };

  const handleLogout = async () => {
    closeMenu();
    await logout();
  };

  return (
    <div
      ref={dropdownRef}
      className="shivanya-user-dropdown"
      aria-busy={loading}
      onBlur={(event) => {
        if (
          isOpen &&
          event.relatedTarget &&
          !event.currentTarget.contains(
            event.relatedTarget as Node,
          )
        ) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`shivanya-user-dropdown-trigger ${
          isOpen
            ? "shivanya-user-dropdown-trigger-open"
            : ""
        }`}
        onClick={handleToggle}
        disabled={loading}
        aria-expanded={isOpen}
        aria-label={
          isOpen
            ? "Close account menu"
            : "Open account menu"
        }
      >
        {authenticated ? (
          <Avatar
            src={user?.avatar ?? undefined}
            name={fullName}
            size="sm"
          />
        ) : (
          <span className="shivanya-user-dropdown-trigger-guest">
            <UserIcon size="sm" />
          </span>
        )}
      </button>

      <div
        ref={menuRef}
        className={`shivanya-user-dropdown-menu ${
          isOpen
            ? "shivanya-user-dropdown-menu-open"
            : ""
        }`}
        inert={!isOpen}
      >
        <span
          className="shivanya-user-dropdown-arrow"
          aria-hidden="true"
        />

        {authenticated ? (
          <>
            <button
              type="button"
              className="shivanya-user-dropdown-profile"
              onClick={() => navigate("profile")}
            >
              <Avatar
                src={user?.avatar ?? undefined}
                name={fullName}
                size="md"
              />

              <span className="shivanya-user-dropdown-profile-info">
                <span className="shivanya-user-dropdown-profile-name">
                  {fullName}
                </span>

                {user?.email && (
                  <span className="shivanya-user-dropdown-profile-email">
                    {user.email}
                  </span>
                )}
              </span>
            </button>

            <div className="shivanya-user-dropdown-divider" />

            {checkStaff && staffAccessFor === accountId && (
              <Link href="/staff" className="shivanya-user-dropdown-item" onClick={closeMenu}>
                <span className="shivanya-user-dropdown-item-icon profile"><MonitorIcon size="sm" /></span>
                <span>Staff Dashboard</span>
              </Link>
            )}

            <button
              type="button"
              className="shivanya-user-dropdown-item"
              onClick={() => navigate("profile")}
            >
              <span className="shivanya-user-dropdown-item-icon profile">
                <UserCheckIcon size="sm" />
              </span>

              <span>Profile</span>
            </button>

            <button
              type="button"
              className="shivanya-user-dropdown-item"
              onClick={() => navigate("sessions")}
            >
              <span className="shivanya-user-dropdown-item-icon sessions">
                <MonitorIcon size="sm" />
              </span>

              <span>Sessions</span>
            </button>

            <div className="shivanya-user-dropdown-divider" />

            <button
              type="button"
              className="shivanya-user-dropdown-item"
              onClick={() => navigate("settings")}
            >
              <span className="shivanya-user-dropdown-item-icon settings">
                <SettingsIcon size="sm" />
              </span>

              <span>Account Settings</span>
            </button>

            <div className="shivanya-user-dropdown-divider" />

            <button
              type="button"
              className="shivanya-user-dropdown-item shivanya-user-dropdown-logout"
              onClick={handleLogout}
            >
              <span className="shivanya-user-dropdown-item-icon logout">
                <LogoutIcon size="sm" />
              </span>

              <span>Logout</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="shivanya-user-dropdown-item"
              onClick={handleLogin}
            >
              <span className="shivanya-user-dropdown-item-icon profile">
                <LoginIcon size="sm" />
              </span>

              <span>Login</span>
            </button>

            <button
              type="button"
              className="shivanya-user-dropdown-item"
              onClick={handleRegister}
            >
              <span className="shivanya-user-dropdown-item-icon settings">
                <UserPlusIcon size="sm" />
              </span>

              <span>Register</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
