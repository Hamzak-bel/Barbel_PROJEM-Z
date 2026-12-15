package com.ekip.servis.dao.jdbc;

import java.util.Locale;

/** Search text for SQL LIKE: the user's %, _ and \ are matched literally, never as wildcards. */
final class Like {
    private Like() { }

    static String contains(String query) {
        String text = query.strip();
        if (text.length() > 100) text = text.substring(0, 100);
        return "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }

    /** "SR-0012", "sr12" or "12" all mean request 12; anything else matches no request number. */
    static String requestNumber(String query) {
        String digits = query.strip().toUpperCase(Locale.ROOT).replaceFirst("^SR-?", "");
        return digits.matches("[0-9]{1,18}") ? String.valueOf(Long.parseLong(digits)) : "-1";
    }
}
