package com.ekip.servis.dao.jdbc;

import com.ekip.servis.dao.ServiceRequestDao;
import com.ekip.servis.dao.UserDao;
import com.ekip.servis.model.Device;
import com.ekip.servis.model.Customer;
import com.ekip.servis.model.RequestStatus;
import com.ekip.servis.model.ServiceRequest;
import com.ekip.servis.model.Technician;
import com.ekip.servis.model.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;

import java.util.EnumMap;
import java.util.Map;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;

/** Optional, read-only check against the existing local demo database. */
@EnabledIfSystemProperty(named = "servis.db.integration", matches = "true")
class JdbcDaoReadIntegrationTest {
    private final UserDao users = new JdbcUserDao();
    private final JdbcDeviceDao devices = new JdbcDeviceDao();
    private final ServiceRequestDao requests = new JdbcServiceRequestDao();

    @Test
    void mapsExistingDemoRowsToTypedDomainObjectsWithoutWriting() throws Exception {
        UserDao.Credentials customerCredentials = users.findCredentialsByEmail("kullanici@servis.local").orElseThrow();
        User customer = customerCredentials.user();
        assertInstanceOf(Customer.class, customer);
        assertFalse(customerCredentials.passwordHash().isBlank());

        Technician technician = users.findFirstActiveTechnician().orElseThrow();
        assertEquals("TECHNICIAN", technician.getRole().name());

        var customerDevices = devices.findByOwnerId(customer.getId());
        long demoDeviceCount = customerDevices.stream().map(Device::getSerialNumber)
                .filter(serial -> serial.startsWith("DEMO-SM-2026-")).count();
        assertEquals(10, demoDeviceCount);
        assertTrue(customerDevices.stream().allMatch(device -> device.getOwner().getId().equals(customer.getId())));

        var customerRequests = requests.findByCustomerId(customer.getId());
        var demoRequests = customerRequests.stream()
                .filter(request -> request.getDevice().getSerialNumber().startsWith("DEMO-SM-2026-"))
                .toList();
        assertEquals(12, demoRequests.size());
        Map<RequestStatus, Long> counts = demoRequests.stream().collect(Collectors.groupingBy(
                ServiceRequest::getStatus, () -> new EnumMap<>(RequestStatus.class), Collectors.counting()));
        assertEquals(3L, counts.get(RequestStatus.ATANDI));
        assertEquals(3L, counts.get(RequestStatus.İNCELEMEDE));
        assertEquals(2L, counts.get(RequestStatus.ONARIMDA));
        assertEquals(3L, counts.get(RequestStatus.TAMAMLANDI));
        assertEquals(1L, counts.get(RequestStatus.ONARILAMADI));
        assertTrue(demoRequests.stream().allMatch(request -> request.getTechnician().getId().equals(technician.getId())));

        ServiceRequest sample = demoRequests.get(0);
        var app = new com.ekip.servis.service.ServiceApp(users, devices, requests);
        assertInstanceOf(Customer.class, users.findById(customer.getId()).orElseThrow());
        assertEquals(customerRequests.size(), app.requests(customer.getId(), customer.getRole()).size());
        assertEquals(sample.getStatus(), app.request(sample.getId(), technician.getId(), technician.getRole()).getStatus());
        assertThrows(SecurityException.class, () -> app.addRequest(customer.getId(), -1, "Test"));
        assertThrows(IllegalArgumentException.class, () -> app.updateWork(technician.getId(), sample.getId(),
                sample.getStatus().name(), null, null, "-1", null));
        assertEquals(sample.getId(), requests.findByIdForCustomer(sample.getId(), customer.getId()).orElseThrow().getId());
        assertEquals(sample.getId(), requests.findByIdForTechnician(sample.getId(), technician.getId()).orElseThrow().getId());
        assertTrue(requests.findByTechnicianId(technician.getId()).stream()
                .anyMatch(request -> request.getId().equals(sample.getId())));
    }
}
