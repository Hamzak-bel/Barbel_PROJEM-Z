package com.ekip.servis.dao;

import com.ekip.servis.model.ComponentDiagnosis;
import com.ekip.servis.model.RequestStatus;
import java.io.IOException;
import java.sql.SQLException;
import java.util.List;

public interface ComponentDiagnosisDao {
    List<ComponentDiagnosis> find(long requestId) throws SQLException, IOException;
    List<ComponentDiagnosis> save(long requestId, long technician, RequestStatus expected,
                                  List<ComponentDiagnosis> changes) throws SQLException, IOException;
}
