export const LARAVEL_MIGRATION_BLUEPRINT = `<?php
// database/migrations/2026_11_12_000001_create_kelassync_tables.php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration {
    public function up(): void
    {
        // 1. Tabel Anggota Kelas (Mahasiswa & Pengurus)
        Schema::create('class_members', function (Blueprint $table) {
            $table->id();
            $table->string('nim', 20)->unique();
            $table->string('name', 120);
            $table->enum('role', ['ketua_kelas', 'pengurus', 'anggota'])->default('anggota');
            $table->string('jabatan', 60)->default('Anggota Kelas');
            $table->string('telegram_username', 60)->nullable();
            $table->string('email', 120)->unique();
            $table->string('phone', 30)->nullable();
            $table->timestamps();
        });

        // 2. Tabel Dosen Pengampu
        Schema::create('lecturers', function (Blueprint $table) {
            $table->id();
            $table->string('nidn', 25)->unique();
            $table->string('name', 140);
            $table->string('email', 120);
            $table->string('phone', 30)->nullable();
            $table->string('office_room', 120);
            $table->string('consultation_hours', 120);
            $table->timestamps();
        });

        // 3. Tabel Jadwal Kuliah Mingguan
        Schema::create('course_schedules', function (Blueprint $table) {
            $table->id();
            $table->string('course_code', 20)->unique();
            $table->string('course_name', 140);
            $table->foreignId('lecturer_id')->constrained('lecturers')->cascadeOnDelete();
            $table->enum('day_of_week', ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']);
            $table->time('start_time');
            $table->time('end_time');
            $table->string('room', 80);
            $table->unsignedTinyInteger('sks')->default(3);
            $table->timestamps();
        });

        // 4. Tabel Tugas Mingguan (Dikelola Ketua Kelas / Pengurus)
        Schema::create('weekly_tasks', function (Blueprint $table) {
            $table->id();
            $table->unsignedTinyInteger('week_number');
            $table->foreignId('course_id')->constrained('course_schedules')->cascadeOnDelete();
            $table->string('title', 200);
            $table->text('description');
            $table->dateTime('due_date');
            $table->enum('priority', ['normal', 'penting', 'mendesak'])->default('normal');
            $table->foreignId('created_by')->constrained('class_members');
            $table->string('attachment_url')->nullable();
            $table->timestamp('last_telegram_reminder_at')->nullable();
            $table->timestamps();
        });

        // 5. Tabel Checklist Penyelesaian Tugas Mandiri oleh Anggota
        Schema::create('task_completions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('weekly_task_id')->constrained('weekly_tasks')->cascadeOnDelete();
            $table->foreignId('member_id')->constrained('class_members')->cascadeOnDelete();
            $table->text('note')->nullable();
            $table->string('reference_url')->nullable();
            $table->timestamp('completed_at');
            $table->unique(['weekly_task_id', 'member_id']);
        });

        // 6. Tabel Forum Diskusi & Share Tugas Selesai
        Schema::create('forum_posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('weekly_task_id')->constrained('weekly_tasks')->cascadeOnDelete();
            $table->foreignId('author_id')->constrained('class_members')->cascadeOnDelete();
            $table->enum('category', ['share_tugas', 'diskusi', 'referensi'])->default('share_tugas');
            $table->string('title', 200);
            $table->text('content');
            $table->string('reference_url')->nullable();
            $table->text('code_snippet')->nullable();
            $table->timestamps();
        });

        // 7. Tabel Broadcast Pengumuman Penting & Log Bot Telegram
        Schema::create('broadcast_messages', function (Blueprint $table) {
            $table->id();
            $table->string('title', 200);
            $table->text('content');
            $table->enum('category', ['info_penting', 'perubahan_jadwal', 'pengingat_tugas', 'info_ujian']);
            $table->foreignId('sender_id')->constrained('class_members');
            $table->boolean('sent_to_telegram')->default(false);
            $table->string('telegram_message_id')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('broadcast_messages');
        Schema::dropIfExists('forum_posts');
        Schema::dropIfExists('task_completions');
        Schema::dropIfExists('weekly_tasks');
        Schema::dropIfExists('course_schedules');
        Schema::dropIfExists('lecturers');
        Schema::dropIfExists('class_members');
    }
};`;

export const LARAVEL_CONTROLLER_BLUEPRINT = `<?php
// app/Http/Controllers/Api/ClassManagementController.php

namespace App\\Http\\Controllers\\Api;

use App\\Http\\Controllers\\Controller;
use App\\Models\\WeeklyTask;
use App\\Models\\TaskCompletion;
use App\\Models\\BroadcastMessage;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Http;

class ClassManagementController extends Controller
{
    /**
     * Anggota Kelas menandai sendiri bahwa tugas mingguan sudah selesai
     * dan otomatis terlihat oleh anggota kelas lainnya.
     */
    public function toggleTaskCompletion(Request $request, WeeklyTask $task)
    {
        $validated = $request->validate([
            'member_id'     => 'required|exists:class_members,id',
            'note'          => 'nullable|string|max:500',
            'reference_url' => 'nullable|url|max:255',
        ]);

        $existing = TaskCompletion::where('weekly_task_id', $task->id)
            ->where('member_id', $validated['member_id'])
            ->first();

        if ($existing) {
            $existing->delete();
            return response()->json(['status' => 'pending', 'message' => 'Status selesai dibatalkan']);
        }

        $completion = TaskCompletion::create([
            'weekly_task_id' => $task->id,
            'member_id'      => $validated['member_id'],
            'note'           => $validated['note'] ?? null,
            'reference_url'  => $validated['reference_url'] ?? null,
            'completed_at'   => now(),
        ]);

        return response()->json([
            'status'     => 'completed',
            'completion' => $completion->load('member:id,nim,name'),
        ], 201);
    }

    /**
     * Broadcast Info Penting & Pengingat Tugas ke Bot Telegram
     * Hanya diizinkan untuk Ketua Kelas & Pengurus Kelas.
     */
    public function sendBroadcastAndTelegram(Request $request)
    {
        $user = $request->user();
        if (!in_array($user->role, ['ketua_kelas', 'pengurus'])) {
            return response()->json([
                'error' => 'Akses ditolak. Hanya Ketua Kelas & Pengurus yang dapat mengirim broadcast.'
            ], 403);
        }

        $validated = $request->validate([
            'title'    => 'required|string|max:200',
            'content'  => 'required|string',
            'category' => 'required|in:info_penting,perubahan_jadwal,pengingat_tugas,info_ujian',
        ]);

        $botToken = config('services.telegram.bot_token');
        $chatId   = config('services.telegram.class_chat_id');

        $telegramText = "📢 *BROADCAST KELAS TI-4A*\\n"
            . "📌 *" . $validated['title'] . "*\\n\\n"
            . $validated['content'] . "\\n\\n"
            . "_Dikirim oleh: {$user->name} ({$user->jabatan})_";

        $telegramResponse = Http::post("https://api.telegram.org/bot{$botToken}/sendMessage", [
            'chat_id'    => $chatId,
            'text'       => $telegramText,
            'parse_mode' => 'Markdown',
        ]);

        $broadcast = BroadcastMessage::create([
            ...$validated,
            'sender_id'        => $user->id,
            'sent_to_telegram' => $telegramResponse->successful(),
        ]);

        return response()->json(['broadcast' => $broadcast], 201);
    }
}`;

export const MYSQL_SCHEMA_BLUEPRINT = `-- Skema Database Relasional (MySQL / MariaDB) — Proyek Akhir Pemrograman Web 2
-- Aplikasi: KelasSync (Sistem Informasi Manajemen Ketua Kelas & Bot Telegram)

CREATE DATABASE IF NOT EXISTS db_kelassync_web2 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_kelassync_web2;

CREATE TABLE class_members (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nim VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    role ENUM('ketua_kelas', 'pengurus', 'anggota') NOT NULL DEFAULT 'anggota',
    jabatan VARCHAR(60) NOT NULL DEFAULT 'Anggota Kelas',
    telegram_username VARCHAR(60) NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    phone VARCHAR(30) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE weekly_tasks (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    week_number TINYINT UNSIGNED NOT NULL,
    course_name VARCHAR(140) NOT NULL,
    lecturer_name VARCHAR(140) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    due_date DATETIME NOT NULL,
    priority ENUM('normal', 'penting', 'mendesak') NOT NULL DEFAULT 'normal',
    created_by BIGINT UNSIGNED NOT NULL,
    last_telegram_reminder_at DATETIME NULL,
    FOREIGN KEY (created_by) REFERENCES class_members(id)
);

CREATE TABLE task_completions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    task_id BIGINT UNSIGNED NOT NULL,
    member_id BIGINT UNSIGNED NOT NULL,
    note TEXT NULL,
    reference_url VARCHAR(255) NULL,
    completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_task_member (task_id, member_id),
    FOREIGN KEY (task_id) REFERENCES weekly_tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (member_id) REFERENCES class_members(id) ON DELETE CASCADE
);`;
