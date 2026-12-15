package com.ekip.servis.model;

import java.time.Instant;
import java.util.Objects;

/** A registered device associated with its independently existing customer. */
public final class Device {
    private final Long id;
    private final Customer owner;
    private final String deviceType;
    private final String brand;
    private final String model;
    private final String serialNumber;
    private final Instant createdAt;

    public Device(Long id, Customer owner, String deviceType, String brand, String model,
                  String serialNumber, Instant createdAt) {
        if (id != null && id <= 0) throw new IllegalArgumentException("Cihaz kimliği geçersiz.");
        this.id = id;
        this.owner = Objects.requireNonNull(owner, "Cihaz sahibi gereklidir.");
        this.deviceType = User.required(deviceType, "Cihaz türü");
        this.brand = User.required(brand, "Marka");
        this.model = User.required(model, "Model");
        this.serialNumber = User.required(serialNumber, "Seri numarası");
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public Customer getOwner() { return owner; }
    public String getDeviceType() { return deviceType; }
    public String getBrand() { return brand; }
    public String getModel() { return model; }
    public String getSerialNumber() { return serialNumber; }
    public Instant getCreatedAt() { return createdAt; }
}
