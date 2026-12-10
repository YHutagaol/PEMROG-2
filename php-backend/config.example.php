<?php
// Salin file ini menjadi config.php dan sesuaikan dengan kredensial MySQL Anda.

return [
    'db_host' => '127.0.0.1',
    'db_port' => '3306',
    'db_name' => 'kelassync_db',
    'db_user' => 'root',
    'db_pass' => '',
    // Harus sama persis dengan PHP_API_KEY di .env.local / Vercel Environment Variables
    'api_key' => 'ganti-dengan-kunci-rahasia-panjang-acak',
];
