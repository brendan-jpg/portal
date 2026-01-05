"use client";

import Image from "next/image";
import Link from "next/link";

type ToolbarProfileProps = {
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl?: string | null;
};

export function ToolbarProfile({
  firstName,
  lastName,
  email,
  avatarUrl,
}: ToolbarProfileProps) {
  return (
    <Link
      href="/profile"
      className="toolbar-profile"
      aria-label="Go to profile"
    >
      <div className="toolbar-profile__avatar">
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt={`${firstName} ${lastName}`}
            width={32}
            height={32}
          />
        ) : (
          <span className="toolbar-profile__initials">
            {firstName[0]}
            {lastName[0]}
          </span>
        )}
      </div>

      <div className="toolbar-profile__meta">
        <span className="toolbar-profile__name">
          {firstName} {lastName}
        </span>
        <span className="toolbar-profile__email">{email}</span>
      </div>
    </Link>
  );
}
