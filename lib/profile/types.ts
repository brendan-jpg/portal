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
  display_name: string | null;
  handle: string | null;
  
  // Role & Department
  role_id: string | null;
  role_name?: string | null;
  role_slug?: string | null;
  department_id: string | null;
  department_name?: string | null;
  
  // Compensation (stored as numeric in database)
  wage: number | null; // Contractors
  salary: number | null; // Employees
  rev_share: number | null; // Directors
  
  // Metadata
  created_at: string;
  updated_at: string;
};

export type ProfileUpdatePayload = {
  display_name?: string | null;
  handle?: string | null;
  role_id?: string | null;
  department_id?: string | null;
  wage?: number | null;
  salary?: number | null;
  rev_share?: number | null;
};

export type ProfilePageProps = {
  profile: UserProfile;
  currentUserRole: string;
  currentUserAuthId: string;
  departments: Department[];
  roles: Role[];
};