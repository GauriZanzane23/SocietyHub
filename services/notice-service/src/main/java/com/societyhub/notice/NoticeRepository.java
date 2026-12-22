package com.societyhub.notice;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.Date;
import java.time.LocalDate;
import java.util.List;

@Repository
public class NoticeRepository {

    private final JdbcTemplate jdbcTemplate;

    private static final RowMapper<NoticeRecord> NOTICE_ROW_MAPPER = (rs, rowNum) -> {
        Date sqlDate = rs.getDate("notice_date");
        return new NoticeRecord(
            rs.getInt("id"),
            rs.getString("title"),
            rs.getString("message"),
            sqlDate != null ? sqlDate.toLocalDate() : null
        );
    };

    public NoticeRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<NoticeRecord> findAll() {
        String sql = "SELECT id, title, message, notice_date FROM notices ORDER BY notice_date DESC, id DESC";
        return jdbcTemplate.query(sql, NOTICE_ROW_MAPPER);
    }

    public NoticeRecord save(CreateNoticeRequest request) {
        LocalDate date = request.noticeDate() != null ? request.noticeDate() : LocalDate.now();
        String sql = "INSERT INTO notices (title, message, notice_date) VALUES (?, ?, ?)";
        jdbcTemplate.update(sql, request.title().trim(), request.message().trim(), Date.valueOf(date));

        Integer id = jdbcTemplate.queryForObject("SELECT LAST_INSERT_ID()", Integer.class);
        return new NoticeRecord(id != null ? id : 0, request.title().trim(), request.message().trim(), date);
    }

    public record NoticeRecord(int id, String title, String message, LocalDate noticeDate) {}

    public record CreateNoticeRequest(String title, String message, LocalDate noticeDate) {}
}