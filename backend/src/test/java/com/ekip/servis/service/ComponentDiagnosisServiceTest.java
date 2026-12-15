package com.ekip.servis.service;

import com.ekip.servis.model.*;
import com.ekip.servis.service.ComponentDiagnosisService.Change;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ComponentDiagnosisServiceTest {
    private final Change ram = new Change("RAM", "HIGH", " Test ", "REPAIR");

    @Test void validatesWholeSetBeforeWriting() {
        var ssd = new Change("SSD", "LOW", "Kontrol", "INSPECTION");
        var result = ComponentDiagnosisService.validate(5, 12, List.of(ram, ssd));
        assertEquals(2, result.size());
        assertEquals("Test", result.get(0).diagnosisNote());
        assertEquals(12, result.get(0).diagnosedBy());
        assertEquals(HardwareComponent.SSD, result.get(1).component());
    }

    @Test void rejectsDuplicateOrInvalidComponents() {
        for (var bad : List.of(ram, new Change("INVALID","HIGH","a","REPAIR"),
                new Change("CPU","INVALID","a","REPAIR"), new Change("CPU","LOW","a","INVALID"),
                new Change("CPU","LOW"," ","REPAIR"), new Change("CPU","LOW","a".repeat(1501),"REPAIR")))
            assertThrows(IllegalArgumentException.class,
                    () -> ComponentDiagnosisService.validate(5, 12, List.of(ram, bad)));
    }
}
