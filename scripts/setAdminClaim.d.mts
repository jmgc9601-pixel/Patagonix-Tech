export const AUTHORIZED_ADMIN_EMAIL: string;

export interface AdminClaimAssignmentResult {
  uid: string;
  email: string;
  claimKeys: string[];
  admin: true;
}

export interface AdminAuthLike {
  getUserByEmail(email: string): Promise<{
    uid: string;
    email?: string;
    customClaims?: Record<string, unknown>;
  }>;
  setCustomUserClaims(
    uid: string,
    claims: Record<string, unknown>,
  ): Promise<void>;
}

export function assignAdminClaim(
  rawEmail: string | undefined,
  authInstance?: AdminAuthLike,
): Promise<AdminClaimAssignmentResult>;
