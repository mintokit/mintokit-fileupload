package com.example.file;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.zip.ZipEntry;
import java.util.stream.Collectors;
import java.util.zip.ZipOutputStream;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

/**
 * <file-upload> 서버 예제 (Spring Boot 3).
 *
 * application.yml
 *   spring.servlet.multipart.max-file-size: 20MB
 *   spring.servlet.multipart.max-request-size: 20MB
 *   app.upload-dir: /data/uploads        # 웹 루트 밖
 *   app.blocked-ext: exe,bat,sh,jsp,php  # 업로드 금지 확장자 (콤마 구분, 점은 있어도 없어도 됨). 없으면 기본값
 *
 *   application.properties 라면
 *   app.blocked-ext=exe,bat,sh,jsp,php
 *
 * 파일 정보는 메모리(FILES)에 둡니다. 실제로는 DB 테이블 + Mapper/Repository 로 바꾸세요.
 * 권한 확인(이 사용자가 이 그룹의 파일을 볼 수 있는지)은 checkAccess() 자리에 넣으세요.
 */
@RestController
@RequestMapping("/api/files")
public class FileController {

    private static final long MAX_SIZE = 20L * 1024 * 1024;
    // app.blocked-ext 가 없을 때 쓰는 기본값
    private static final String DEFAULT_BLOCKED_EXT =
            "exe,bat,cmd,com,msi,sh,ps1,vbs,js,jar,jsp,jspx,php,asp,aspx,html,htm,svg";

    private final Path uploadDir;
    private final Set<String> blockedExt;
    private final Map<String, FileMeta> FILES = new ConcurrentHashMap<>(); // TODO: DB

    public FileController(@Value("${app.upload-dir:./uploads}") String dir,
                          @Value("${app.blocked-ext:" + DEFAULT_BLOCKED_EXT + "}") String blockedExt) throws IOException {
        this.uploadDir = Paths.get(dir).toAbsolutePath().normalize();
        Files.createDirectories(this.uploadDir);
        // "exe, .BAT ,sh" 처럼 적어도 되게: 공백·점 제거, 소문자
        this.blockedExt = Arrays.stream(blockedExt.split(","))
                .map(s -> s.trim().replaceFirst("^\\.", "").toLowerCase(Locale.ROOT))
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toSet());
    }

    public record FileMeta(String id, String groupId, String name, long size, String storedName, String contentType,
                           String category, String description, int sortOrder) {
        public Map<String, Object> toJson() {
            return Map.of("id", id, "groupId", groupId, "name", name, "size", size,
                    "category", category, "description", description, "sortOrder", sortOrder,
                    "downloadUrl", "/api/files/" + id + "/download");
        }

        FileMeta withMeta(String newCategory, String newDescription) {
            return new FileMeta(id, groupId, name, size, storedName, contentType, newCategory, newDescription, sortOrder);
        }

        FileMeta withSortOrder(int newSortOrder) {
            return new FileMeta(id, groupId, name, size, storedName, contentType, category, description, newSortOrder);
        }
    }

    /** 업로드: multipart file + groupId·category·description·sortOrder(선택). groupId 없으면 새로 발급 */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> upload(@RequestParam("file") MultipartFile file,
                                      @RequestParam(value = "groupId", required = false) String groupId,
                                      @RequestParam(value = "category", required = false) String category,
                                      @RequestParam(value = "description", required = false) String description,
                                      @RequestParam(value = "sortOrder", required = false) Integer sortOrder) throws IOException {
        String name = Paths.get(file.getOriginalFilename() == null ? "file" : file.getOriginalFilename())
                .getFileName().toString(); // 경로가 섞여 와도 파일명만
        if (file.isEmpty()) throw bad("빈 파일입니다.");
        if (file.getSize() > MAX_SIZE) throw bad("파일 용량이 너무 큽니다.");
        if (blockedExt.contains(ext(name))) throw bad("업로드할 수 없는 파일 형식입니다.");

        String gid = (groupId == null || groupId.isBlank()) ? UUID.randomUUID().toString() : groupId;
        // TODO: 기존 groupId면 현재 사용자가 그 그룹에 파일을 붙일 권한이 있는지 확인
        String id = UUID.randomUUID().toString();
        String stored = UUID.randomUUID().toString(); // 디스크엔 사용자 파일명을 쓰지 않음
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, uploadDir.resolve(stored), StandardCopyOption.REPLACE_EXISTING);
        }
        FileMeta meta = new FileMeta(id, gid, name, file.getSize(), stored, file.getContentType(),
                clip(category, 50), clip(description, 200), sortOrder == null ? 0 : sortOrder);
        FILES.put(id, meta);
        return meta.toJson();
    }

    /** 문서종류·설명 수정 (화면의 getChangedMeta() 를 저장할 때) */
    @PatchMapping("/{id}")
    public Map<String, Object> updateMeta(@PathVariable String id, @RequestBody Map<String, String> body) {
        FileMeta f = find(id);
        checkAccess(f.groupId());
        FileMeta updated = f.withMeta(
                body.containsKey("category") ? clip(body.get("category"), 50) : f.category(),
                body.containsKey("description") ? clip(body.get("description"), 200) : f.description());
        FILES.put(id, updated);
        return updated.toJson();
    }

    /** 순서 저장: { "ids": [13, 12, ...] } 순서대로 1, 2, 3 … (화면의 getOrder()) */
    @PutMapping("/order")
    public ResponseEntity<Void> saveOrder(@RequestBody Map<String, List<String>> body) {
        List<String> ids = body.getOrDefault("ids", List.of());
        for (int i = 0; i < ids.size(); i++) {
            FileMeta f = find(ids.get(i));
            checkAccess(f.groupId());
            FILES.put(f.id(), f.withSortOrder(i + 1));
        }
        return ResponseEntity.noContent().build();
    }

    /** 그룹의 파일 목록 (순서대로) → 화면에서 loadExisting() 에 그대로 */
    @GetMapping
    public List<Map<String, Object>> list(@RequestParam("groupId") String groupId) {
        checkAccess(groupId);
        return FILES.values().stream()
                .filter(f -> f.groupId().equals(groupId))
                .sorted(Comparator.comparingInt(FileMeta::sortOrder))
                .map(FileMeta::toJson).toList();
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable String id) {
        FileMeta f = find(id);
        checkAccess(f.groupId());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, attachment(f.name()))
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .contentLength(f.size())
                .body(new PathResource(uploadDir.resolve(f.storedName())));
    }

    /** 여러 개를 ZIP 하나로 (메모리에 다 올리지 않고 바로 흘려보냄) */
    @GetMapping("/zip")
    public ResponseEntity<StreamingResponseBody> zip(@RequestParam("ids") List<String> ids) {
        List<FileMeta> list = ids.stream().map(this::find).toList();
        list.forEach(f -> checkAccess(f.groupId()));

        StreamingResponseBody body = out -> {
            Set<String> used = new HashSet<>();
            try (ZipOutputStream zip = new ZipOutputStream(out, StandardCharsets.UTF_8)) {
                for (FileMeta f : list) {
                    zip.putNextEntry(new ZipEntry(uniqueName(f.name(), used)));
                    Files.copy(uploadDir.resolve(f.storedName()), zip);
                    zip.closeEntry();
                }
            }
        };
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, attachment("첨부파일.zip"))
                .contentType(MediaType.parseMediaType("application/zip"))
                .body(body);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        FileMeta f = find(id);
        checkAccess(f.groupId());
        FILES.remove(id);
        try {
            Files.deleteIfExists(uploadDir.resolve(f.storedName()));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return ResponseEntity.noContent().build();
    }

    // ---- 내부 ----

    private void checkAccess(String groupId) {
        // TODO: 로그인 사용자가 이 groupId(게시글·문서)를 볼 수 있는지 확인하고, 아니면 403
    }

    private FileMeta find(String id) {
        FileMeta f = FILES.get(id);
        if (f == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "파일이 없습니다.");
        return f;
    }

    /** 한글 파일명: filename*=UTF-8''... 로 내려감 (모든 최신 브라우저 지원) */
    private static String attachment(String name) {
        return ContentDisposition.attachment().filename(name, StandardCharsets.UTF_8).build().toString();
    }

    /** null 은 빈 문자열로, 너무 길면 자름 */
    private static String clip(String s, int max) {
        if (s == null) return "";
        String t = s.trim();
        return t.length() > max ? t.substring(0, max) : t;
    }

    private static String ext(String name) {
        int dot = name.lastIndexOf('.');
        return dot < 0 ? "" : name.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    /** ZIP 안에서 같은 이름이 겹치면 "이름 (2).pdf" */
    private static String uniqueName(String name, Set<String> used) {
        String candidate = name;
        int dot = name.lastIndexOf('.');
        String base = dot < 0 ? name : name.substring(0, dot);
        String ext = dot < 0 ? "" : name.substring(dot);
        for (int n = 2; !used.add(candidate); n++) candidate = base + " (" + n + ")" + ext;
        return candidate;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
