import { describe, expect, it, vi } from 'vitest';
import {
  AUTHORIZED_ADMIN_EMAIL,
  assignAdminClaim,
  type AdminAuthLike,
} from '../../scripts/setAdminClaim.mjs';

describe('scripts/setAdminClaim', () => {
  it('authorizes exclusively jmgc.9601@gmail.com and rejects missing or other emails', async () => {
    const authMock: AdminAuthLike = {
      getUserByEmail: vi.fn(),
      setCustomUserClaims: vi.fn(),
    };

    await expect(assignAdminClaim(undefined, authMock)).rejects.toThrow(
      'Debes indicar el correo electrónico como argumento.',
    );

    await expect(
      assignAdminClaim('otro@patagonix.tech', authMock),
    ).rejects.toThrow(
      `Este script solo permite asignar admin a ${AUTHORIZED_ADMIN_EMAIL}.`,
    );

    expect(authMock.getUserByEmail).not.toHaveBeenCalled();
    expect(authMock.setCustomUserClaims).not.toHaveBeenCalled();
  });

  it('verifies that the user exists in Firebase Authentication before assigning the claim', async () => {
    const authMock: AdminAuthLike = {
      getUserByEmail: vi
        .fn()
        .mockRejectedValue({ code: 'auth/user-not-found' }),
      setCustomUserClaims: vi.fn(),
    };

    await expect(
      assignAdminClaim('jmgc.9601@gmail.com', authMock),
    ).rejects.toThrow('no existe en Firebase Authentication');

    expect(authMock.setCustomUserClaims).not.toHaveBeenCalled();
  });

  it('assigns admin: true while preserving existing custom claims', async () => {
    const setCustomUserClaims = vi.fn().mockResolvedValue(undefined);
    const authMock: AdminAuthLike = {
      getUserByEmail: vi.fn().mockResolvedValue({
        uid: 'uid-admin-1',
        email: 'jmgc.9601@gmail.com',
        customClaims: {
          tier: 'founder',
          betaTester: true,
        },
      }),
      setCustomUserClaims,
    };

    const result = await assignAdminClaim('JMGC.9601@GMAIL.COM', authMock);

    expect(authMock.getUserByEmail).toHaveBeenCalledWith('jmgc.9601@gmail.com');
    expect(setCustomUserClaims).toHaveBeenCalledWith('uid-admin-1', {
      tier: 'founder',
      betaTester: true,
      admin: true,
    });
    expect(result).toEqual({
      uid: 'uid-admin-1',
      email: 'jmgc.9601@gmail.com',
      claimKeys: ['tier', 'betaTester', 'admin'],
      admin: true,
    });
  });
});
