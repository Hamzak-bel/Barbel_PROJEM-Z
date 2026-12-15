package com.ekip.servis.model;

/**
 * One recorded status change of a service request: who changed it (name and role at read time),
 * the previous and the new status and when. The first entry of a request has no previous status.
 */
public record ServiceRequestHistory(long id, RequestStatus previousStatus, RequestStatus newStatus,
                                    String note, String createdAt, String actorName, UserRole actorRole) {}