package com.ekip.servis.cli;

import com.ekip.servis.model.UserRole;

/** Local command that creates a technician account. Windows: backend\scripts\create-technician.ps1 (see README). */
public final class CreateTechnician {
    private CreateTechnician() { }

    public static void main(String[] args) {
        StaffCommand.run(UserRole.TECHNICIAN);
    }
}
