package com.societyhub.dao;

import com.societyhub.model.Complaint;
import com.societyhub.util.DBConnection;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class ComplaintDAO {

    public List<Complaint> getAllComplaints() {
        List<Complaint> complaints = new ArrayList<>();
        String sql = "SELECT id, resident_name, subject, description, status FROM complaints ORDER BY id DESC";

        try (
            Connection connection = DBConnection.getConnection();
            PreparedStatement statement = connection.prepareStatement(sql);
            ResultSet resultSet = statement.executeQuery()
        ) {
            while (resultSet.next()) {
                complaints.add(mapRow(resultSet));
            }
        } catch (SQLException e) {
            e.printStackTrace();
        }

        return complaints;
    }

    public Complaint getComplaintById(int id) {
        String sql = "SELECT id, resident_name, subject, description, status FROM complaints WHERE id = ?";

        try (
            Connection connection = DBConnection.getConnection();
            PreparedStatement statement = connection.prepareStatement(sql)
        ) {
            statement.setInt(1, id);
            try (ResultSet resultSet = statement.executeQuery()) {
                if (resultSet.next()) {
                    return mapRow(resultSet);
                }
            }
        } catch (SQLException e) {
            e.printStackTrace();
        }

        return null;
    }

    public boolean addComplaint(Complaint complaint) {
        if (complaint == null) {
            return false;
        }

        String status = (complaint.getStatus() == null || complaint.getStatus().isBlank())
                ? "Pending"
                : complaint.getStatus().trim();

        String sql = "INSERT INTO complaints (resident_name, subject, description, status) VALUES (?, ?, ?, ?)";

        try (
            Connection connection = DBConnection.getConnection();
            PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)
        ) {
            statement.setString(1, complaint.getResidentName());
            statement.setString(2, complaint.getSubject());
            statement.setString(3, complaint.getDescription());
            statement.setString(4, status);

            int rows = statement.executeUpdate();
            if (rows > 0) {
                try (ResultSet keys = statement.getGeneratedKeys()) {
                    if (keys.next()) {
                        complaint.setId(keys.getInt(1));
                    }
                }
                return true;
            }
            return false;
        } catch (SQLException e) {
            e.printStackTrace();
            return false;
        }
    }

    public boolean updateStatus(int id, String status) {
        if (status == null || status.isBlank()) {
            return false;
        }

        String sql = "UPDATE complaints SET status = ? WHERE id = ?";

        try (
            Connection connection = DBConnection.getConnection();
            PreparedStatement statement = connection.prepareStatement(sql)
        ) {
            statement.setString(1, status.trim());
            statement.setInt(2, id);

            return statement.executeUpdate() > 0;
        } catch (SQLException e) {
            e.printStackTrace();
            return false;
        }
    }

    public boolean deleteComplaint(int id) {
        String sql = "DELETE FROM complaints WHERE id = ?";

        try (
            Connection connection = DBConnection.getConnection();
            PreparedStatement statement = connection.prepareStatement(sql)
        ) {
            statement.setInt(1, id);
            return statement.executeUpdate() > 0;
        } catch (SQLException e) {
            e.printStackTrace();
            return false;
        }
    }

    private Complaint mapRow(ResultSet resultSet) throws SQLException {
        return new Complaint(
            resultSet.getInt("id"),
            resultSet.getString("resident_name"),
            resultSet.getString("subject"),
            resultSet.getString("description"),
            resultSet.getString("status")
        );
    }
}