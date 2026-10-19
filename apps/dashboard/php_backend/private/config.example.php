<?php
// Copy to /home/CPANEL_USER/truck-tracking-private/config.php, outside public_html.
// Generate separate random URL-safe secrets. No real credentials belong in Git.
return [
 'APP_BASE_PATH'=>'/truck-tracking',
 'PUBLIC_ORIGIN'=>'https://navionrobotics.com',
 'DATA_DIR'=>__DIR__.'/data',
 'PHONE_WRITE_KEY'=>'REPLACE_WITH_NEW_RANDOM_PHONE_KEY_32_CHARS',
 'PI_READER_KEY'=>'REPLACE_WITH_NEW_RANDOM_READER_KEY_32_CHARS',
 'PI_DEVICE_KEY'=>'REPLACE_WITH_NEW_RANDOM_DEVICE_KEY_32_CHARS',
 'BROWSER_PASSWORD'=>'REPLACE_WITH_NEW_RANDOM_PASSWORD_32_CHARS',
 'SESSION_SECRET'=>'REPLACE_WITH_NEW_RANDOM_SESSION_SECRET_32_CHARS',
];
