package com.societyhub.servlet;

import com.societyhub.util.DBConnection;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.PrintWriter;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Timestamp;
import java.sql.Types;

@WebServlet("/api/maintenance")
public class MaintenanceServlet extends HttpServlet {

    @Override
    protected void doOptions(HttpServletRequest request,
                             HttpServletResponse response) {
        setCorsHeaders(response);
        response.setStatus(HttpServletResponse.SC_NO_CONTENT);
    }

    @Override
    protected void doGet(HttpServletRequest request,
                         HttpServletResponse response)
            throws ServletException, IOException {

        setCorsHeaders(response);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        String sql = "SELECT id, title, description, status, flat_no, created_at, "
                + "resident_name, flat_number, month, amount, payment_status, payment_date "
                + "FROM maintenance ORDER BY id DESC";

        PrintWriter out = response.getWriter();

        try (
            Connection connection = DBConnection.getConnection();
            PreparedStatement statement = connection.prepareStatement(sql);
            ResultSet resultSet = statement.executeQuery()
        ) {
            out.print("[");
            boolean first = true;

            while (resultSet.next()) {
                if (!first) {
                    out.print(",");
                }

                int id = resultSet.getInt("id");
                String title = nullToEmpty(resultSet.getString("title"));
                String description = nullToEmpty(resultSet.getString("description"));
                String status = nullToEmpty(resultSet.getString("status"));
                String flatNo = nullToEmpty(resultSet.getString("flat_no"));
                Timestamp createdAt = resultSet.getTimestamp("created_at");
                String createdAtStr = createdAt != null ? createdAt.toString() : "";

                String residentName = firstNonBlank(
                        resultSet.getString("resident_name"),
                        title
                );
                String flatNumber = firstNonBlank(
                        resultSet.getString("flat_number"),
                        flatNo
                );
                String month = firstNonBlank(
                        resultSet.getString("month"),
                        description
                );
                String paymentStatus = firstNonBlank(
                        resultSet.getString("payment_status"),
                        status,
                        "Pending"
                );

                BigDecimal amountVal = resultSet.getBigDecimal("amount");
                String amountJson = amountVal != null ? amountVal.toPlainString() : "null";

                Date paymentDateVal = resultSet.getDate("payment_date");
                String paymentDateStr = paymentDateVal != null ? paymentDateVal.toString() : "";

                out.print("{");
                out.print("\"id\":" + id + ",");
                out.print("\"title\":\"" + escapeJson(title) + "\",");
                out.print("\"residentName\":\"" + escapeJson(residentName) + "\",");
                out.print("\"description\":\"" + escapeJson(description) + "\",");
                out.print("\"month\":\"" + escapeJson(month) + "\",");
                out.print("\"status\":\"" + escapeJson(status) + "\",");
                out.print("\"paymentStatus\":\"" + escapeJson(paymentStatus) + "\",");
                out.print("\"flatNo\":\"" + escapeJson(flatNo) + "\",");
                out.print("\"flatNumber\":\"" + escapeJson(flatNumber) + "\",");
                out.print("\"amount\":" + amountJson + ",");
                out.print("\"paymentDate\":\"" + escapeJson(paymentDateStr) + "\",");
                out.print("\"createdAt\":\"" + escapeJson(createdAtStr) + "\"");
                out.print("}");

                first = false;
            }

            out.print("]");
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            out.print("{\"success\":false,\"message\":\"Failed to load maintenance data\"}");
        }

        out.flush();
    }

    @Override
    protected void doPost(HttpServletRequest request,
                          HttpServletResponse response)
            throws ServletException, IOException {

        setCorsHeaders(response);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        String body = readRequestBody(request);

        String residentName = firstNonBlank(
                extractJsonString(body, "residentName"),
                extractJsonString(body, "resident_name"),
                extractJsonString(body, "title")
        );
        String flatNumber = firstNonBlank(
                extractJsonString(body, "flatNumber"),
                extractJsonString(body, "flat_number"),
                extractJsonString(body, "flatNo"),
                extractJsonString(body, "flat_no")
        );
        String month = firstNonBlank(
                extractJsonString(body, "month"),
                extractJsonString(body, "description")
        );
        String paymentStatus = firstNonBlank(
                extractJsonString(body, "paymentStatus"),
                extractJsonString(body, "payment_status"),
                extractJsonString(body, "status"),
                "Pending"
        );
        BigDecimal amount = parseDecimalOrNull(extractJsonString(body, "amount"));
        Date paymentDate = parseSqlDateOrNull(
                firstNonBlank(
                        extractJsonString(body, "paymentDate"),
                        extractJsonString(body, "payment_date")
                )
        );

        PrintWriter out = response.getWriter();

        if (residentName.isBlank()) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            out.print("{\"success\":false,\"message\":\"residentName is required\"}");
            out.flush();
            return;
        }

        String sql = "INSERT INTO maintenance "
                + "(title, description, status, flat_no, resident_name, flat_number, month, amount, payment_status, payment_date) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

        try (
            Connection connection = DBConnection.getConnection();
            PreparedStatement statement = connection.prepareStatement(sql)
        ) {
            statement.setString(1, residentName);
            statement.setString(2, month);
            statement.setString(3, paymentStatus);
            statement.setString(4, flatNumber);
            statement.setString(5, residentName);
            statement.setString(6, flatNumber);
            statement.setString(7, month);
            if (amount != null) {
                statement.setBigDecimal(8, amount);
            } else {
                statement.setNull(8, Types.DECIMAL);
            }
            statement.setString(9, paymentStatus);
            if (paymentDate != null) {
                statement.setDate(10, paymentDate);
            } else {
                statement.setNull(10, Types.DATE);
            }

            int rows = statement.executeUpdate();
            if (rows > 0) {
                response.setStatus(HttpServletResponse.SC_CREATED);
                out.print("{\"success\":true,\"message\":\"Maintenance saved\"}");
            } else {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                out.print("{\"success\":false,\"message\":\"No row inserted\"}");
            }
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            out.print("{\"success\":false,\"message\":\"Failed to save maintenance data\"}");
        }

        out.flush();
    }

    @Override
    protected void doPut(HttpServletRequest request,
                         HttpServletResponse response)
            throws ServletException, IOException {

        setCorsHeaders(response);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        String body = readRequestBody(request);
        Integer id = parseIntOrNull(firstNonBlank(request.getParameter("id"), extractJsonString(body, "id")));

        PrintWriter out = response.getWriter();
        if (id == null) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            out.print("{\"success\":false,\"message\":\"Valid id is required\"}");
            out.flush();
            return;
        }

        String selectSql = "SELECT title, description, status, flat_no, "
                + "resident_name, flat_number, month, amount, payment_status, payment_date "
                + "FROM maintenance WHERE id = ?";

        String updateSql = "UPDATE maintenance SET "
                + "title = ?, description = ?, status = ?, flat_no = ?, "
                + "resident_name = ?, flat_number = ?, month = ?, amount = ?, payment_status = ?, payment_date = ? "
                + "WHERE id = ?";

        try (Connection connection = DBConnection.getConnection()) {
            String existingTitle = "";
            String existingDescription = "";
            String existingStatus = "Pending";
            String existingFlatNo = "";
            String existingResidentName = "";
            String existingFlatNumber = "";
            String existingMonth = "";
            BigDecimal existingAmount = null;
            String existingPaymentStatus = "Pending";
            Date existingPaymentDate = null;

            try (PreparedStatement selectStmt = connection.prepareStatement(selectSql)) {
                selectStmt.setInt(1, id);
                try (ResultSet rs = selectStmt.executeQuery()) {
                    if (!rs.next()) {
                        response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                        out.print("{\"success\":false,\"message\":\"Record not found\"}");
                        out.flush();
                        return;
                    }
                    existingTitle = nullToEmpty(rs.getString("title"));
                    existingDescription = nullToEmpty(rs.getString("description"));
                    existingStatus = firstNonBlank(rs.getString("status"), "Pending");
                    existingFlatNo = nullToEmpty(rs.getString("flat_no"));
                    existingResidentName = nullToEmpty(rs.getString("resident_name"));
                    existingFlatNumber = nullToEmpty(rs.getString("flat_number"));
                    existingMonth = nullToEmpty(rs.getString("month"));
                    existingAmount = rs.getBigDecimal("amount");
                    existingPaymentStatus = firstNonBlank(rs.getString("payment_status"), existingStatus, "Pending");
                    existingPaymentDate = rs.getDate("payment_date");
                }
            }

            String incomingResidentName = firstNonBlank(
                    extractJsonString(body, "residentName"),
                    extractJsonString(body, "resident_name")
            );
            String incomingTitle = extractJsonString(body, "title");

            String residentName = firstNonBlank(
                    incomingResidentName,
                    incomingTitle,
                    existingResidentName,
                    existingTitle
            );
            String title = firstNonBlank(
                    incomingTitle,
                    incomingResidentName,
                    existingTitle,
                    existingResidentName
            );

            String incomingFlatNumber = firstNonBlank(
                    extractJsonString(body, "flatNumber"),
                    extractJsonString(body, "flat_number")
            );
            String incomingFlatNo = firstNonBlank(
                    extractJsonString(body, "flatNo"),
                    extractJsonString(body, "flat_no")
            );

            String flatNumber = firstNonBlank(
                    incomingFlatNumber,
                    incomingFlatNo,
                    existingFlatNumber,
                    existingFlatNo
            );
            String flatNo = firstNonBlank(
                    incomingFlatNo,
                    incomingFlatNumber,
                    existingFlatNo,
                    existingFlatNumber
            );

            String incomingMonth = extractJsonString(body, "month");
            String incomingDescription = extractJsonString(body, "description");
            String month = firstNonBlank(incomingMonth, existingMonth, incomingDescription, existingDescription);
            String description = firstNonBlank(incomingDescription, existingDescription, incomingMonth, existingMonth);

            String incomingPaymentStatus = firstNonBlank(
                    extractJsonString(body, "paymentStatus"),
                    extractJsonString(body, "payment_status")
            );
            String incomingStatus = extractJsonString(body, "status");
            String paymentStatus = firstNonBlank(incomingPaymentStatus, incomingStatus, existingPaymentStatus);
            String status = firstNonBlank(incomingStatus, incomingPaymentStatus, existingStatus);

            String rawAmount = extractJsonString(body, "amount");
            BigDecimal amount = rawAmount.isBlank()
                    ? existingAmount
                    : parseDecimalOrNull(rawAmount);

            String rawPaymentDate = firstNonBlank(
                    extractJsonString(body, "paymentDate"),
                    extractJsonString(body, "payment_date")
            );
            Date paymentDate = rawPaymentDate.isBlank()
                    ? existingPaymentDate
                    : parseSqlDateOrNull(rawPaymentDate);

            try (PreparedStatement statement = connection.prepareStatement(updateSql)) {
                statement.setString(1, title);
                statement.setString(2, description);
                statement.setString(3, status);
                statement.setString(4, flatNo);
                statement.setString(5, residentName);
                statement.setString(6, flatNumber);
                statement.setString(7, month);
                if (amount != null) {
                    statement.setBigDecimal(8, amount);
                } else {
                    statement.setNull(8, Types.DECIMAL);
                }
                statement.setString(9, paymentStatus);
                if (paymentDate != null) {
                    statement.setDate(10, paymentDate);
                } else {
                    statement.setNull(10, Types.DATE);
                }
                statement.setInt(11, id);

                int rows = statement.executeUpdate();
                if (rows > 0) {
                    out.print("{\"success\":true,\"message\":\"Maintenance updated\"}");
                } else {
                    response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                    out.print("{\"success\":false,\"message\":\"Record not found\"}");
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            out.print("{\"success\":false,\"message\":\"Failed to update maintenance data\"}");
        }

        out.flush();
    }

    @Override
    protected void doDelete(HttpServletRequest request,
                            HttpServletResponse response)
            throws ServletException, IOException {

        setCorsHeaders(response);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        String body = readRequestBody(request);
        Integer id = parseIntOrNull(firstNonBlank(request.getParameter("id"), extractJsonString(body, "id")));

        PrintWriter out = response.getWriter();
        if (id == null) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            out.print("{\"success\":false,\"message\":\"Valid id is required\"}");
            out.flush();
            return;
        }

        String sql = "DELETE FROM maintenance WHERE id = ?";

        try (
            Connection connection = DBConnection.getConnection();
            PreparedStatement statement = connection.prepareStatement(sql)
        ) {
            statement.setInt(1, id);
            int rows = statement.executeUpdate();
            if (rows > 0) {
                out.print("{\"success\":true,\"message\":\"Maintenance deleted\"}");
            } else {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                out.print("{\"success\":false,\"message\":\"Record not found\"}");
            }
        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            out.print("{\"success\":false,\"message\":\"Failed to delete maintenance data\"}");
        }

        out.flush();
    }

    private String readRequestBody(HttpServletRequest request) throws IOException {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = request.getReader()) {
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
        }
        return sb.toString();
    }

    private Integer parseIntOrNull(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return Integer.parseInt(value.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private BigDecimal parseDecimalOrNull(String value) {
        if (value == null || value.isBlank() || "null".equalsIgnoreCase(value.trim())) {
            return null;
        }
        try {
            return new BigDecimal(value.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private Date parseSqlDateOrNull(String value) {
        if (value == null || value.isBlank() || "null".equalsIgnoreCase(value.trim())) {
            return null;
        }
        try {
            return Date.valueOf(value.trim());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private String nullToEmpty(String value) {
        return value == null ? "" : value;
    }

    private String firstNonBlank(String... values) {
        if (values == null) return "";
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value.trim();
            }
        }
        return "";
    }

    private void setCorsHeaders(HttpServletResponse response) {
        response.setHeader("Access-Control-Allow-Origin", "http://localhost:5173");
        response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }

    private String extractJsonString(String json, String key) {
        if (json == null || json.isEmpty()) return "";
        String pattern = "\"" + key + "\"";
        int keyIdx = json.indexOf(pattern);
        if (keyIdx == -1) return "";
        int colonIdx = json.indexOf(":", keyIdx + pattern.length());
        if (colonIdx == -1) return "";

        String afterColon = json.substring(colonIdx + 1).trim();
        if (afterColon.startsWith("null")) {
            return "";
        }
        if (afterColon.startsWith("\"")) {
            StringBuilder value = new StringBuilder();
            boolean escaped = false;
            for (int i = 1; i < afterColon.length(); i++) {
                char c = afterColon.charAt(i);
                if (escaped) {
                    value.append(c);
                    escaped = false;
                } else if (c == '\\') {
                    escaped = true;
                } else if (c == '"') {
                    return value.toString();
                } else {
                    value.append(c);
                }
            }
            return "";
        }
        int endIdx = afterColon.indexOf(",");
        if (endIdx == -1) {
            endIdx = afterColon.indexOf("}");
        }
        if (endIdx == -1) return "";
        return afterColon.substring(0, endIdx).trim();
    }

    private String escapeJson(String value) {
        if (value == null) return "";
        return value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r");
    }
}