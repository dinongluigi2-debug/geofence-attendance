<?php

return [
    // Use a durable private local volume or private S3-compatible disk in production.
    'cor_disk' => env('COR_STORAGE_DISK', 'local'),
];
