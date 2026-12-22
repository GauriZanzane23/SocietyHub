package com.societyhub.notice;

import com.societyhub.notice.NoticeRepository.CreateNoticeRequest;
import com.societyhub.notice.NoticeRepository.NoticeRecord;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@CrossOrigin(origins = "http://localhost:5173")
public class NoticeController {

    private final NoticeRepository repository;

    public NoticeController(NoticeRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "service", "notice-service");
    }

    @GetMapping("/api/notices")
    public List<NoticeRecord> getNotices() {
        return repository.findAll();
    }

    @PostMapping("/api/notices")
    public ResponseEntity<?> createNotice(@RequestBody CreateNoticeRequest request) {
        if (request == null || isBlank(request.title()) || isBlank(request.message())) {
            return ResponseEntity.badRequest().body(Map.of("error", "title and message are required"));
        }
        NoticeRecord created = repository.save(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}