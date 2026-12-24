package com.societyhub.dao;

import com.societyhub.model.Maintenance;
import com.societyhub.util.DBConnection;

import java.math.BigDecimal;
import java.sql.*;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class MaintenanceDAO {

    public List<Maintenance> getAllMaintenance() {
        List<Maintenance> list = new ArrayList<>();
        String sql = "SELECT * FROM maintenance ORDER BY id DESC";

        try (
            Connection conn = DBConnection.getConnection();
            PreparedStatement stmt = conn.prepareStatement(sql);
            ResultSet rs = stmt.executeQuery()
        ) {
            Set<String> columns = getColumnNames(rs);
            while (rs.next()) {
                list.add(mapRow(rs, columns));
            }
        } catch (SQLException e) {
            e.printStackTrace();
        }
        return list;
    }

    public Maintenance getMaintenanceById(int id) {
        String sql = "SELECT * FROM maintenance WHERE id = ?";

        try (
            Connection conn = DBConnection.getConnection();
            PreparedStatement stmt = conn.prepareStatement(sql)
        ) {
            stmt.setInt(1, id);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    Set<String> columns = getColumnNames(rs);
                    return mapRow(rs, columns);
                }
            }
        } catch (SQLException e) {
            e.printStackTrace();
        }
        return null;
    }

    public boolean updateMaintenancePartial(int id, Maintenance updates) {
        Maintenance existing = getMaintenanceById(id);
        if (existing == null) {
            return false;
        }

        String residentName = firstNonBlank(updates.getResidentName(), existing.getResidentName());
        String flatNumber   = firstNonBlank(updates.getFlatNumber(), existing.getFlatNumber());
        String month        = firstNonBlank(updates.getMonth(), existing.getMonth());
        BigDecimal amount   = updates.getAmount() != null ? updates.getAmount() : existing.getAmount();
        String status       = firstNonBlank(updates.getPaymentStatus(), existing.getPaymentStatus());
        Date paymentDate    = updates.getPaymentDate() != null ? updates.getPaymentDate() : existing.getPaymentDate();

        String sql = "UPDATE maintenance SET "
                   + "resident_name = ?, "
                   + "flat_number = ?, "
                   + "month = ?, "
                   + "amount = ?, "
                   + "payment_status = ?, "
                   + "payment_date = ? "
                   + "WHERE id = ?";

        try (
            Connection conn = DBConnection.getConnection();
            PreparedStatement stmt = conn.prepareStatement(sql)
        ) {
            stmt.setString(1, residentName);
            stmt.setString(2, flatNumber);
            stmt.setString(3, month);
            stmt.setBigDecimal(4, amount);
            stmt.setString(5, status);
            stmt.setDate(6, paymentDate);
            stmt.setInt(7, id);

            return stmt.executeUpdate() > 0;
        } catch (SQLException e) {
            e.printStackTrace();
            return false;
        }
    }

    public boolean deleteMaintenance(int id) {
        String sql = "DELETE FROM maintenance WHERE id = ?";

        try (
            Connection conn = DBConnection.getConnection();
            PreparedStatement stmt = conn.prepareStatement(sql)
        ) {
            stmt.setInt(1, id);
            return stmt.executeUpdate() > 0;
        } catch (SQLException e) {
            e.printStackTrace();
            return false;
        }
    }

    private Maintenance mapRow(ResultSet rs, Set<String> columns) throws SQLException {
        Maintenance m = new Maintenance();
        m.setId(rs.getInt("id"));

        String flatCol = columns.contains("flat_number") ? "flat_number" : "flat_no";
        String statusCol = columns.contains("payment_status") ? "payment_status" : "status";

        if (columns.contains("resident_name")) {
            m.setResidentName(rs.getString("resident_name"));
        }
        if (columns.contains(flatCol)) {
            m.setFlatNumber(rs.getString(flatCol));
        }
        if (columns.contains("month")) {
            m.setMonth(rs.getString("month"));
        }
        if (columns.contains("amount")) {
            m.setAmount(rs.getBigDecimal("amount"));
        }
        if (columns.contains(statusCol)) {
            m.setPaymentStatus(rs.getString(statusCol));
        }
        if (columns.contains("payment_date")) {
            m.setPaymentDate(rs.getDate("payment_date"));
        }
        return m;
    }

    private Set<String> getColumnNames(ResultSet rs) throws SQLException {
        ResultSetMetaData meta = rs.getMetaData();
        Set<String> cols = new HashSet<>();
        for (int i = 1; i <= meta.getColumnCount(); i++) {
            cols.add(meta.getColumnLabel(i).toLowerCase());
        }
        return cols;
    }

    private String firstNonBlank(String primary, String fallback) {
        return (primary != null && !primary.isBlank()) ? primary : fallback;
    }
}