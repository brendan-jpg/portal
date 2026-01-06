// lib/profile/types.ts

export type Department = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
};

export type Role = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
};

export type UserProfile = {
  id: string;
  auth_user_id: string;
  profile_id: string;
  
  // Personal info
  first_name: string | null;
  last_name: string | null;
  display_name: string | null;
  handle: string | null;
  
  // Role (no department - that's team-specific)
  role_id: string | null;
  role_name?: string | null;
  role_slug?: string | null;
  
  // Metadata
  created_at: string;
  updated_at: string;
};

export type ProfileUpdatePayload = {
  first_name?: string | null;
  last_name?: string | null;
  display_name?: string | null;
  handle?: string | null;
  role_id?: string | null;
};

export type ProfilePageProps = {
  profile: UserProfile;
  currentUserRole: string;
  currentUserAuthId: string;
  departments: Department[];
  roles: Role[];
};