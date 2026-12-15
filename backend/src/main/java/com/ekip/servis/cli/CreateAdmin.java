package com.ekip.servis.cli;

import com.ekip.servis.model.UserRole;

/** Local command that creates an administrator account. Windows: backend\scripts\create-admin.ps1 (see README). */
public final class CreateAdmin {
    private CreateAdmin() { }

    public static void main(String[] args) {
        StaffCommand.run(UserRole.ADMIN);
    }
}
