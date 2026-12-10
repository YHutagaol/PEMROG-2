<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

$configPath = __DIR__ . '/config.php';
if (!file_exists($configPath)) {
    http_response_code(500);
    echo json_encode(['error' => 'File config.php tidak ditemukan. Salin config.example.php menjadi config.php.']);
    exit;
}

$config = require $configPath;

function getRequestApiKey(): string {
    if (!empty($_SERVER['HTTP_X_API_KEY'])) {
        return trim((string)$_SERVER['HTTP_X_API_KEY']);
    }
    if (function_exists('getallheaders')) {
        foreach (getallheaders() as $name => $value) {
            if (strtolower((string)$name) === 'x-api-key') {
                return trim((string)$value);
            }
        }
    }
    return '';
}

function getPdo(array $config): PDO {
    $host = $config['db_host'] ?? '127.0.0.1';
    $port = $config['db_port'] ?? '3306';
    $name = $config['db_name'] ?? 'kelassync_db';
    $user = $config['db_user'] ?? 'root';
    $pass = $config['db_pass'] ?? '';

    $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";
    return new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
}

function decodeJsonField(?string $raw, $fallback) {
    if ($raw === null || $raw === '') {
        return $fallback;
    }
    $decoded = json_decode($raw, true);
    return json_last_error() === JSON_ERROR_NONE ? $decoded : $fallback;
}

function readClassState(PDO $pdo): array {
    $settings = $pdo->query('SELECT * FROM class_settings WHERE id = 1 LIMIT 1')->fetch();
    $defaultTelegram = [
        'botName' => 'KelasSync 07TPLP017 Bot',
        'botUsername' => '@Kelas07TPLP017_Bot',
        'chatId' => '',
        'hasCustomToken' => false,
        'autoRemindHMinus1' => true,
        'connectedGroupTitle' => 'Grup Kelas 07TPLP017',
        'webAppUrl' => '',
    ];

    $members = [];
    foreach ($pdo->query('SELECT * FROM members ORDER BY sort_order ASC') as $row) {
        $item = [
            'id' => (string)$row['id'],
            'nim' => (string)$row['nim'],
            'name' => (string)$row['name'],
            'role' => (string)$row['role'],
            'jabatan' => (string)$row['jabatan'],
            'telegramUsername' => (string)$row['telegram_username'],
            'email' => (string)$row['email'],
            'phone' => (string)$row['phone'],
            'avatarInitials' => (string)$row['avatar_initials'],
        ];
        if ($row['telegram_chat_id'] !== null && $row['telegram_chat_id'] !== '') {
            $item['telegramChatId'] = (string)$row['telegram_chat_id'];
        }
        if ($row['avatar_url'] !== null && $row['avatar_url'] !== '') {
            $item['avatarUrl'] = (string)$row['avatar_url'];
        }
        if ($row['password_hash'] !== null && $row['password_hash'] !== '') {
            $item['passwordHash'] = (string)$row['password_hash'];
        }
        $members[] = $item;
    }

    $lecturers = [];
    foreach ($pdo->query('SELECT * FROM lecturers ORDER BY sort_order ASC') as $row) {
        $lecturers[] = [
            'id' => (string)$row['id'],
            'nidn' => (string)$row['nidn'],
            'name' => (string)$row['name'],
            'courses' => decodeJsonField($row['courses'], []),
            'email' => (string)$row['email'],
            'phone' => (string)$row['phone'],
            'officeRoom' => (string)$row['office_room'],
            'consultationHours' => (string)$row['consultation_hours'],
        ];
    }

    $schedules = [];
    foreach ($pdo->query('SELECT * FROM schedules ORDER BY sort_order ASC') as $row) {
        $schedules[] = [
            'id' => (string)$row['id'],
            'courseCode' => (string)$row['course_code'],
            'courseName' => (string)$row['course_name'],
            'lecturerId' => (string)$row['lecturer_id'],
            'dayOfWeek' => (string)$row['day_of_week'],
            'startTime' => (string)$row['start_time'],
            'endTime' => (string)$row['end_time'],
            'room' => (string)$row['room'],
            'sks' => (int)$row['sks'],
            'semester' => (int)$row['semester'],
        ];
    }

    $tasks = [];
    foreach ($pdo->query('SELECT * FROM tasks ORDER BY sort_order ASC') as $row) {
        $item = [
            'id' => (string)$row['id'],
            'weekNumber' => (int)$row['week_number'],
            'courseId' => (string)$row['course_id'],
            'courseName' => (string)$row['course_name'],
            'lecturerName' => (string)$row['lecturer_name'],
            'title' => (string)$row['title'],
            'description' => (string)$row['description'],
            'dueDate' => (string)$row['due_date'],
            'priority' => (string)$row['priority'],
            'createdBy' => (string)$row['created_by'],
            'completions' => decodeJsonField($row['completions'], []),
        ];
        if ($row['attachment_url'] !== null && $row['attachment_url'] !== '') {
            $item['attachmentUrl'] = (string)$row['attachment_url'];
        }
        if ($row['last_telegram_reminder_at'] !== null && $row['last_telegram_reminder_at'] !== '') {
            $item['lastTelegramReminderAt'] = (string)$row['last_telegram_reminder_at'];
        }
        $tasks[] = $item;
    }

    $forumPosts = [];
    foreach ($pdo->query('SELECT * FROM forum_posts ORDER BY sort_order ASC') as $row) {
        $item = [
            'id' => (string)$row['id'],
            'taskId' => (string)$row['task_id'],
            'taskTitle' => (string)$row['task_title'],
            'courseName' => (string)$row['course_name'],
            'authorId' => (string)$row['author_id'],
            'authorName' => (string)$row['author_name'],
            'authorNim' => (string)$row['author_nim'],
            'authorRole' => (string)$row['author_role'],
            'category' => (string)$row['category'],
            'title' => (string)$row['title'],
            'content' => (string)$row['content'],
            'upvotedByIds' => decodeJsonField($row['upvoted_by_ids'], []),
            'createdAt' => (string)$row['created_at'],
            'replies' => decodeJsonField($row['replies'], []),
        ];
        if ($row['reference_url'] !== null && $row['reference_url'] !== '') {
            $item['referenceUrl'] = (string)$row['reference_url'];
        }
        if ($row['code_snippet'] !== null && $row['code_snippet'] !== '') {
            $item['codeSnippet'] = (string)$row['code_snippet'];
        }
        if ($row['attachments'] !== null && $row['attachments'] !== '') {
            $att = decodeJsonField($row['attachments'], []);
            if (!empty($att)) {
                $item['attachments'] = $att;
            }
        }
        $forumPosts[] = $item;
    }

    $broadcasts = [];
    foreach ($pdo->query('SELECT * FROM broadcasts ORDER BY sort_order ASC') as $row) {
        $broadcasts[] = [
            'id' => (string)$row['id'],
            'title' => (string)$row['title'],
            'content' => (string)$row['content'],
            'category' => (string)$row['category'],
            'senderId' => (string)$row['sender_id'],
            'senderName' => (string)$row['sender_name'],
            'senderRole' => (string)$row['sender_role'],
            'sentToTelegram' => (bool)$row['sent_to_telegram'],
            'telegramStatusText' => (string)$row['telegram_status_text'],
            'createdAt' => (string)$row['created_at'],
        ];
    }

    $attendanceSessions = [];
    foreach ($pdo->query('SELECT * FROM attendance_sessions ORDER BY sort_order ASC') as $row) {
        $attendanceSessions[] = [
            'id' => (string)$row['id'],
            'courseId' => (string)$row['course_id'],
            'courseName' => (string)$row['course_name'],
            'meetingNumber' => (int)$row['meeting_number'],
            'date' => (string)$row['date'],
            'topic' => (string)$row['topic'],
            'isOpen' => (bool)$row['is_open'],
            'records' => decodeJsonField($row['records'], []),
        ];
    }

    $savedGroups = [];
    foreach ($pdo->query('SELECT * FROM saved_groups ORDER BY sort_order ASC') as $row) {
        $savedGroups[] = [
            'id' => (string)$row['id'],
            'courseName' => (string)$row['course_name'],
            'title' => (string)$row['title'],
            'createdAt' => (string)$row['created_at'],
            'groups' => decodeJsonField($row['groups_data'], []),
        ];
    }

    $telegramLogs = [];
    foreach ($pdo->query('SELECT * FROM telegram_logs ORDER BY sort_order ASC') as $row) {
        $telegramLogs[] = [
            'id' => (string)$row['id'],
            'type' => (string)$row['type'],
            'senderTitle' => (string)$row['sender_title'],
            'text' => (string)$row['text'],
            'timestamp' => (string)$row['timestamp'],
            'deliveredViaRealApi' => (bool)$row['delivered_via_real_api'],
            'chatTarget' => (string)$row['chat_target'],
        ];
    }

    $directMessages = [];
    foreach ($pdo->query('SELECT * FROM direct_messages ORDER BY sort_order ASC') as $row) {
        $directMessages[] = [
            'id' => (string)$row['id'],
            'senderId' => (string)$row['sender_id'],
            'receiverId' => (string)$row['receiver_id'],
            'content' => (string)$row['content'],
            'createdAt' => (string)$row['created_at'],
            'read' => (bool)$row['is_read'],
        ];
    }

    return [
        'className' => $settings ? (string)$settings['class_name'] : '07TPLP017',
        'semesterLabel' => $settings ? (string)$settings['semester_label'] : 'Semester Berjalan',
        'universityName' => $settings ? (string)$settings['university_name'] : 'Universitas Pamulang',
        'programStudy' => $settings ? (string)$settings['program_study'] : 'Teknik Informatika',
        'members' => $members,
        'lecturers' => $lecturers,
        'schedules' => $schedules,
        'tasks' => $tasks,
        'forumPosts' => $forumPosts,
        'broadcasts' => $broadcasts,
        'attendanceSessions' => $attendanceSessions,
        'savedGroups' => $savedGroups,
        'telegramLogs' => $telegramLogs,
        'telegramConfig' => $settings
            ? decodeJsonField($settings['telegram_config'], $defaultTelegram)
            : $defaultTelegram,
        'directMessages' => $directMessages,
    ];
}

function saveClassState(PDO $pdo, array $state): void {
    $pdo->beginTransaction();
    try {
        // 1. Settings
        $stmtSettings = $pdo->prepare(
            'INSERT INTO class_settings (id, class_name, semester_label, university_name, program_study, telegram_config)
             VALUES (1, :class_name, :semester_label, :university_name, :program_study, :telegram_config)
             ON DUPLICATE KEY UPDATE
               class_name = VALUES(class_name),
               semester_label = VALUES(semester_label),
               university_name = VALUES(university_name),
               program_study = VALUES(program_study),
               telegram_config = VALUES(telegram_config)'
        );
        $stmtSettings->execute([
            ':class_name' => (string)($state['className'] ?? '07TPLP017'),
            ':semester_label' => (string)($state['semesterLabel'] ?? 'Semester Berjalan'),
            ':university_name' => (string)($state['universityName'] ?? 'Universitas Pamulang'),
            ':program_study' => (string)($state['programStudy'] ?? 'Teknik Informatika'),
            ':telegram_config' => json_encode($state['telegramConfig'] ?? [], JSON_UNESCAPED_UNICODE),
        ]);

        // 2. Members
        $pdo->exec('DELETE FROM members');
        $stmtMember = $pdo->prepare(
            'INSERT INTO members (id, nim, name, role, jabatan, telegram_username, telegram_chat_id, email, phone, avatar_initials, avatar_url, password_hash, sort_order)
             VALUES (:id, :nim, :name, :role, :jabatan, :telegram_username, :telegram_chat_id, :email, :phone, :avatar_initials, :avatar_url, :password_hash, :sort_order)'
        );
        foreach (($state['members'] ?? []) as $idx => $m) {
            $stmtMember->execute([
                ':id' => (string)$m['id'],
                ':nim' => (string)$m['nim'],
                ':name' => (string)$m['name'],
                ':role' => (string)($m['role'] ?? 'anggota'),
                ':jabatan' => (string)($m['jabatan'] ?? 'Anggota Kelas'),
                ':telegram_username' => (string)($m['telegramUsername'] ?? ''),
                ':telegram_chat_id' => $m['telegramChatId'] ?? null,
                ':email' => (string)($m['email'] ?? ''),
                ':phone' => (string)($m['phone'] ?? '-'),
                ':avatar_initials' => (string)($m['avatarInitials'] ?? 'A'),
                ':avatar_url' => $m['avatarUrl'] ?? null,
                ':password_hash' => $m['passwordHash'] ?? null,
                ':sort_order' => (int)$idx,
            ]);
        }

        // 3. Lecturers
        $pdo->exec('DELETE FROM lecturers');
        $stmtLec = $pdo->prepare(
            'INSERT INTO lecturers (id, nidn, name, courses, email, phone, office_room, consultation_hours, sort_order)
             VALUES (:id, :nidn, :name, :courses, :email, :phone, :office_room, :consultation_hours, :sort_order)'
        );
        foreach (($state['lecturers'] ?? []) as $idx => $l) {
            $stmtLec->execute([
                ':id' => (string)$l['id'],
                ':nidn' => (string)($l['nidn'] ?? ''),
                ':name' => (string)$l['name'],
                ':courses' => json_encode($l['courses'] ?? [], JSON_UNESCAPED_UNICODE),
                ':email' => (string)($l['email'] ?? ''),
                ':phone' => (string)($l['phone'] ?? '-'),
                ':office_room' => (string)($l['officeRoom'] ?? ''),
                ':consultation_hours' => (string)($l['consultationHours'] ?? ''),
                ':sort_order' => (int)$idx,
            ]);
        }

        // 4. Schedules
        $pdo->exec('DELETE FROM schedules');
        $stmtSch = $pdo->prepare(
            'INSERT INTO schedules (id, course_code, course_name, lecturer_id, day_of_week, start_time, end_time, room, sks, semester, sort_order)
             VALUES (:id, :course_code, :course_name, :lecturer_id, :day_of_week, :start_time, :end_time, :room, :sks, :semester, :sort_order)'
        );
        foreach (($state['schedules'] ?? []) as $idx => $s) {
            $stmtSch->execute([
                ':id' => (string)$s['id'],
                ':course_code' => (string)$s['courseCode'],
                ':course_name' => (string)$s['courseName'],
                ':lecturer_id' => (string)$s['lecturerId'],
                ':day_of_week' => (string)$s['dayOfWeek'],
                ':start_time' => (string)$s['startTime'],
                ':end_time' => (string)$s['endTime'],
                ':room' => (string)$s['room'],
                ':sks' => (int)($s['sks'] ?? 2),
                ':semester' => (int)($s['semester'] ?? 7),
                ':sort_order' => (int)$idx,
            ]);
        }

        // 5. Tasks
        $pdo->exec('DELETE FROM tasks');
        $stmtTask = $pdo->prepare(
            'INSERT INTO tasks (id, week_number, course_id, course_name, lecturer_name, title, description, due_date, priority, created_by, attachment_url, completions, last_telegram_reminder_at, sort_order)
             VALUES (:id, :week_number, :course_id, :course_name, :lecturer_name, :title, :description, :due_date, :priority, :created_by, :attachment_url, :completions, :last_telegram_reminder_at, :sort_order)'
        );
        foreach (($state['tasks'] ?? []) as $idx => $t) {
            $stmtTask->execute([
                ':id' => (string)$t['id'],
                ':week_number' => (int)($t['weekNumber'] ?? 1),
                ':course_id' => (string)($t['courseId'] ?? 'umum'),
                ':course_name' => (string)$t['courseName'],
                ':lecturer_name' => (string)($t['lecturerName'] ?? ''),
                ':title' => (string)$t['title'],
                ':description' => (string)($t['description'] ?? ''),
                ':due_date' => (string)$t['dueDate'],
                ':priority' => (string)($t['priority'] ?? 'normal'),
                ':created_by' => (string)$t['createdBy'],
                ':attachment_url' => $t['attachmentUrl'] ?? null,
                ':completions' => json_encode($t['completions'] ?? [], JSON_UNESCAPED_UNICODE),
                ':last_telegram_reminder_at' => $t['lastTelegramReminderAt'] ?? null,
                ':sort_order' => (int)$idx,
            ]);
        }

        // 6. Forum Posts
        $pdo->exec('DELETE FROM forum_posts');
        $stmtForum = $pdo->prepare(
            'INSERT INTO forum_posts (id, task_id, task_title, course_name, author_id, author_name, author_nim, author_role, category, title, content, reference_url, code_snippet, attachments, upvoted_by_ids, created_at, replies, sort_order)
             VALUES (:id, :task_id, :task_title, :course_name, :author_id, :author_name, :author_nim, :author_role, :category, :title, :content, :reference_url, :code_snippet, :attachments, :upvoted_by_ids, :created_at, :replies, :sort_order)'
        );
        foreach (($state['forumPosts'] ?? []) as $idx => $p) {
            $stmtForum->execute([
                ':id' => (string)$p['id'],
                ':task_id' => (string)$p['taskId'],
                ':task_title' => (string)$p['taskTitle'],
                ':course_name' => (string)$p['courseName'],
                ':author_id' => (string)$p['authorId'],
                ':author_name' => (string)$p['authorName'],
                ':author_nim' => (string)$p['authorNim'],
                ':author_role' => (string)($p['authorRole'] ?? 'anggota'),
                ':category' => (string)($p['category'] ?? 'diskusi'),
                ':title' => (string)$p['title'],
                ':content' => (string)($p['content'] ?? ''),
                ':reference_url' => $p['referenceUrl'] ?? null,
                ':code_snippet' => $p['codeSnippet'] ?? null,
                ':attachments' => isset($p['attachments'])
                    ? json_encode($p['attachments'], JSON_UNESCAPED_UNICODE)
                    : null,
                ':upvoted_by_ids' => json_encode($p['upvotedByIds'] ?? [], JSON_UNESCAPED_UNICODE),
                ':created_at' => (string)$p['createdAt'],
                ':replies' => json_encode($p['replies'] ?? [], JSON_UNESCAPED_UNICODE),
                ':sort_order' => (int)$idx,
            ]);
        }

        // 7. Broadcasts
        $pdo->exec('DELETE FROM broadcasts');
        $stmtBc = $pdo->prepare(
            'INSERT INTO broadcasts (id, title, content, category, sender_id, sender_name, sender_role, sent_to_telegram, telegram_status_text, created_at, sort_order)
             VALUES (:id, :title, :content, :category, :sender_id, :sender_name, :sender_role, :sent_to_telegram, :telegram_status_text, :created_at, :sort_order)'
        );
        foreach (($state['broadcasts'] ?? []) as $idx => $b) {
            $stmtBc->execute([
                ':id' => (string)$b['id'],
                ':title' => (string)$b['title'],
                ':content' => (string)$b['content'],
                ':category' => (string)$b['category'],
                ':sender_id' => (string)$b['senderId'],
                ':sender_name' => (string)$b['senderName'],
                ':sender_role' => (string)($b['senderRole'] ?? 'pengurus'),
                ':sent_to_telegram' => !empty($b['sentToTelegram']) ? 1 : 0,
                ':telegram_status_text' => (string)($b['telegramStatusText'] ?? ''),
                ':created_at' => (string)$b['createdAt'],
                ':sort_order' => (int)$idx,
            ]);
        }

        // 8. Attendance Sessions
        $pdo->exec('DELETE FROM attendance_sessions');
        $stmtAtt = $pdo->prepare(
            'INSERT INTO attendance_sessions (id, course_id, course_name, meeting_number, date, topic, is_open, records, sort_order)
             VALUES (:id, :course_id, :course_name, :meeting_number, :date, :topic, :is_open, :records, :sort_order)'
        );
        foreach (($state['attendanceSessions'] ?? []) as $idx => $a) {
            $stmtAtt->execute([
                ':id' => (string)$a['id'],
                ':course_id' => (string)$a['courseId'],
                ':course_name' => (string)$a['courseName'],
                ':meeting_number' => (int)($a['meetingNumber'] ?? 1),
                ':date' => (string)$a['date'],
                ':topic' => (string)$a['topic'],
                ':is_open' => !empty($a['isOpen']) ? 1 : 0,
                ':records' => json_encode($a['records'] ?? [], JSON_UNESCAPED_UNICODE),
                ':sort_order' => (int)$idx,
            ]);
        }

        // 9. Saved Groups
        $pdo->exec('DELETE FROM saved_groups');
        $stmtGrp = $pdo->prepare(
            'INSERT INTO saved_groups (id, course_name, title, created_at, groups_data, sort_order)
             VALUES (:id, :course_name, :title, :created_at, :groups_data, :sort_order)'
        );
        foreach (($state['savedGroups'] ?? []) as $idx => $g) {
            $stmtGrp->execute([
                ':id' => (string)$g['id'],
                ':course_name' => (string)$g['courseName'],
                ':title' => (string)$g['title'],
                ':created_at' => (string)$g['createdAt'],
                ':groups_data' => json_encode($g['groups'] ?? [], JSON_UNESCAPED_UNICODE),
                ':sort_order' => (int)$idx,
            ]);
        }

        // 10. Telegram Logs
        $pdo->exec('DELETE FROM telegram_logs');
        $stmtLog = $pdo->prepare(
            'INSERT INTO telegram_logs (id, type, sender_title, text, timestamp, delivered_via_real_api, chat_target, sort_order)
             VALUES (:id, :type, :sender_title, :text, :timestamp, :delivered_via_real_api, :chat_target, :sort_order)'
        );
        foreach (($state['telegramLogs'] ?? []) as $idx => $tl) {
            $stmtLog->execute([
                ':id' => (string)$tl['id'],
                ':type' => (string)$tl['type'],
                ':sender_title' => (string)$tl['senderTitle'],
                ':text' => (string)$tl['text'],
                ':timestamp' => (string)$tl['timestamp'],
                ':delivered_via_real_api' => !empty($tl['deliveredViaRealApi']) ? 1 : 0,
                ':chat_target' => (string)($tl['chatTarget'] ?? ''),
                ':sort_order' => (int)$idx,
            ]);
        }

        // 11. Direct Messages
        $pdo->exec('DELETE FROM direct_messages');
        $stmtDm = $pdo->prepare(
            'INSERT INTO direct_messages (id, sender_id, receiver_id, content, created_at, is_read, sort_order)
             VALUES (:id, :sender_id, :receiver_id, :content, :created_at, :is_read, :sort_order)'
        );
        foreach (($state['directMessages'] ?? []) as $idx => $dm) {
            $stmtDm->execute([
                ':id' => (string)$dm['id'],
                ':sender_id' => (string)$dm['senderId'],
                ':receiver_id' => (string)$dm['receiverId'],
                ':content' => (string)$dm['content'],
                ':created_at' => (string)$dm['createdAt'],
                ':is_read' => !empty($dm['read']) ? 1 : 0,
                ':sort_order' => (int)$idx,
            ]);
        }

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = $_GET['action'] ?? '';

if ($method === 'GET' && $action === 'health') {
    try {
        $pdo = getPdo($config);
        $count = (int)$pdo->query('SELECT COUNT(*) FROM members')->fetchColumn();
        echo json_encode([
            'ok' => true,
            'database' => $config['db_name'],
            'membersCount' => $count,
        ]);
    } catch (Throwable $e) {
        http_response_code(500);
        echo json_encode([
            'ok' => false,
            'error' => $e->getMessage(),
        ]);
    }
    exit;
}

$expectedKey = (string)($config['api_key'] ?? '');
$providedKey = getRequestApiKey();
if ($expectedKey === '' || !hash_equals($expectedKey, $providedKey)) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized: API key tidak valid.']);
    exit;
}

try {
    $pdo = getPdo($config);

    if ($method === 'GET') {
        echo json_encode(readClassState($pdo), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($method === 'POST') {
        $rawBody = file_get_contents('php://input');
        $payload = json_decode($rawBody ?: '', true);
        if (!is_array($payload)) {
            http_response_code(400);
            echo json_encode(['error' => 'Payload JSON tidak valid.']);
            exit;
        }
        saveClassState($pdo, $payload);
        echo json_encode(['ok' => true]);
        exit;
    }

    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed.']);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}
