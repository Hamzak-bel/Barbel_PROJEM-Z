package com.ekip.servis.model;

public enum RequestStatus {
    ATANDI, İNCELEMEDE, ONARIMDA, TAMAMLANDI, ONARILAMADI;

    public boolean canTransitionTo(RequestStatus next) {
        return switch (this) {
            case ATANDI -> next == İNCELEMEDE;
            case İNCELEMEDE -> next == ONARIMDA || next == ONARILAMADI;
            case ONARIMDA -> next == TAMAMLANDI || next == ONARILAMADI;
            case TAMAMLANDI, ONARILAMADI -> false;
        };
    }
}
