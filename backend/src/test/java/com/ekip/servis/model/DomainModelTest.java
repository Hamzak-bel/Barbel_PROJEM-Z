package com.ekip.servis.model;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;

class DomainModelTest {
    @Test
    void allStatusPairsRespectTheOriginalWorkflow() {
        for (RequestStatus from : RequestStatus.values()) {
            for (RequestStatus to : RequestStatus.values()) {
                ServiceRequest request = new ServiceRequest(4L, device, technician, "Test", from,
                        null, null, null, null, null, null);
                boolean allowed = from == to || switch (from) {
                    case ATANDI -> to == RequestStatus.İNCELEMEDE;
                    case İNCELEMEDE -> to == RequestStatus.ONARIMDA || to == RequestStatus.ONARILAMADI;
                    case ONARIMDA -> to == RequestStatus.TAMAMLANDI || to == RequestStatus.ONARILAMADI;
                    default -> false;
                };
                if (allowed) {
                    request.updateWork(to, "", null, BigDecimal.ZERO, null);
                    assertEquals(to, request.getStatus());
                    assertEquals("", request.getDiagnosis());
                    assertNull(request.getRepairNotes());
                } else {
                    assertThrows(IllegalArgumentException.class, () -> request.updateWork(to, null, null, null, null));
                    assertEquals(from, request.getStatus());
                }
            }
        }
    }

    private final Customer customer = new Customer(1L, "Demo Kullanıcı", "kullanici@servis.local", true);
    private final Technician technician = new Technician(2L, "Demo Teknisyen", "teknisyen@servis.local", true);
    private final Device device = new Device(3L, customer, "Dizüstü bilgisayar", "Lenovo", "ThinkPad E14", "DEMO-001", Instant.EPOCH);

    @Test
    void roleFactoryBuildsMatchingSubtypesAndRoleEnum() {
        assertInstanceOf(Customer.class, User.fromRole(1L, "Müşteri", "m@example.test", true, UserRole.USER));
        assertInstanceOf(Technician.class, User.fromRole(2L, "Teknisyen", "t@example.test", true, UserRole.TECHNICIAN));
        assertEquals(UserRole.USER, customer.getRole());
        assertEquals(UserRole.TECHNICIAN, technician.getRole());
        assertEquals(UserRole.TECHNICIAN, UserRole.fromDatabase("TECHNICIAN"));
        assertThrows(IllegalArgumentException.class, () -> UserRole.fromDatabase("ROOT"));
        assertThrows(IllegalArgumentException.class, () -> UserRole.fromDatabase("GUEST"), "a visitor is not a stored role");
        User admin = User.fromRole(3L, "Yönetici", "y@example.test", true, UserRole.ADMIN);
        assertInstanceOf(Admin.class, admin);
        assertEquals(UserRole.ADMIN, admin.getRole());
        assertEquals("Yönetici hesabı", admin.getAccountLabel());
        // Polymorphism: each subclass names its own kind of account.
        assertNotEquals(customer.getAccountLabel(), technician.getAccountLabel());
    }

    @Test
    void constructorsKeepRequiredFieldsAndAssociationsValid() {
        assertEquals(customer, device.getOwner());
        assertThrows(IllegalArgumentException.class, () -> new Customer(1L, "  ", "x@example.test", true));
        assertThrows(NullPointerException.class, () -> new Device(4L, null, "Laptop", "A", "B", "S", null));
    }

    @Test
    void serviceRequestPreservesAllowedWorkflowAndRejectsInvalidChanges() {
        ServiceRequest request = new ServiceRequest(null, device, technician, "Açılmıyor", RequestStatus.ATANDI,
                null, null, null, null, null, null);
        request.updateWork(RequestStatus.İNCELEMEDE, "Güç bağlantısı inceleniyor", null, new BigDecimal("500.00"), null);
        assertEquals(RequestStatus.İNCELEMEDE, request.getStatus());
        request.updateWork(RequestStatus.ONARIMDA, "Güç bağlantısı inceleniyor", "Kart onarılıyor", new BigDecimal("500.00"), null);
        request.updateWork(RequestStatus.TAMAMLANDI, "Güç bağlantısı arızalı", "Bağlantı yenilendi", new BigDecimal("500.00"), new BigDecimal("450.00"));
        assertEquals(new BigDecimal("450.00"), request.getFinalCost());
        assertThrows(IllegalArgumentException.class, () -> request.updateWork(RequestStatus.ATANDI, null, null, null, null));
        assertEquals(RequestStatus.TAMAMLANDI, request.getStatus());
        assertThrows(IllegalArgumentException.class, () -> request.updateWork(RequestStatus.TAMAMLANDI, "Yeni teşhis", "Yeni not", null, new BigDecimal("-1")));
        assertEquals(RequestStatus.TAMAMLANDI, request.getStatus());
        assertEquals("Bağlantı yenilendi", request.getRepairNotes());
    }

    @Test
    void sameStatusUpdatesRemainAllowedLikeTheCurrentApplication() {
        ServiceRequest request = new ServiceRequest(null, device, technician, "Wi-Fi kesiliyor", RequestStatus.TAMAMLANDI,
                "Sürücü sorunu", "Sürücü güncellendi", new BigDecimal("300"), new BigDecimal("250"), null, null);
        request.updateWork(RequestStatus.TAMAMLANDI, "Sürücü sorunu", "Son test tamamlandı", new BigDecimal("300"), new BigDecimal("250"));
        assertEquals("Son test tamamlandı", request.getRepairNotes());
    }
}
