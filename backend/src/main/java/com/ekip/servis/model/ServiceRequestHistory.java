package com.ekip.servis.model;

public record ServiceRequestHistory(long id, RequestStatus previousStatus, RequestStatus newStatus,
                                    String note, String createdAt) {}
