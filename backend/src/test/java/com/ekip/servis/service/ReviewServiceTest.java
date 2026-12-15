package com.ekip.servis.service;

import com.ekip.servis.dao.ReviewDao;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.NoSuchElementException;

import static com.ekip.servis.model.UserRole.*;
import static org.junit.jupiter.api.Assertions.*;

class ReviewServiceTest {
    private static final class MemoryDao implements ReviewDao {
        Request target = new Request(7, "TAMAMLANDI", false);
        Long technician;
        String saved;
        boolean changed = true;

        public Request request(long id) { return target; }
        public Report report(Long technician, Long id) {
            this.technician = technician;
            return new Report(List.of(), 1);
        }
        public boolean save(long id, long owner, int rating, String comment, boolean edit) {
            saved = comment;
            return changed;
        }
    }

    private final MemoryDao dao = new MemoryDao();
    private final ReviewService service = new ReviewService(dao);

    @Test void validatesInputBeforeWriting() {
        for (int score : new int[]{-1, 0, 6})
            assertThrows(IllegalArgumentException.class, () -> service.save(1, 7, USER, score, "", false));
        assertThrows(IllegalArgumentException.class, () -> service.save(1, 7, USER, 5, "a".repeat(1001), false));
        assertNull(dao.saved);
    }

    @Test void requiresOwnerAndCompletedStatus() {
        assertThrows(NoSuchElementException.class, () -> service.save(1, 8, USER, 3, "", false));
        assertThrows(SecurityException.class, () -> service.save(1, 7, TECHNICIAN, 3, "", false));
        dao.target = new ReviewDao.Request(7, "ONARILAMADI", false);
        assertThrows(ConflictException.class, () -> service.save(1, 7, USER, 3, "", false));
        assertNull(dao.saved);
    }

    @Test void separatesCreateFromEditAndHandlesConcurrentInsert() throws Exception {
        assertThrows(ConflictException.class, () -> service.save(1, 7, USER, 5, "", true));
        service.save(1, 7, USER, 1, null, false);
        assertEquals("", dao.saved);
        dao.changed = false;
        assertThrows(ConflictException.class, () -> service.save(1, 7, USER, 4, "", false));
        dao.changed = true;
        dao.target = new ReviewDao.Request(7, "TAMAMLANDI", true);
        assertThrows(ConflictException.class, () -> service.save(1, 7, USER, 5, "", false));
        service.save(1, 7, USER, 5, "  Teşekkürler  ", true);
        assertEquals("Teşekkürler", dao.saved);
    }

    @Test void reportScopeComesFromSession() throws Exception {
        assertThrows(SecurityException.class, () -> service.report(7, USER));
        service.report(9, TECHNICIAN);
        assertEquals(Long.valueOf(9), dao.technician);
        service.report(1, ADMIN);
        assertNull(dao.technician);
    }
}
