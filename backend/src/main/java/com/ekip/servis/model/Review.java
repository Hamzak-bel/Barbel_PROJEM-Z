package com.ekip.servis.model;

/** Immutable review, with display data joined from the request. */
public record Review(long requestId, long technicianId, String technician, String device,
                     int rating, String comment, String createdAt, String updatedAt, boolean demo) {}
