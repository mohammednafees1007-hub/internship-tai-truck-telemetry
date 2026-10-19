<?php
require __DIR__.'/common.php';method('GET');$dir=storage();if(!is_writable($dir))respond(['error'=>'private_storage_not_writable'],503);respond(['service'=>'pi-gps-relay','schema_version'=>1,'status'=>'ready','storage'=>'outside_public_web_root','mode'=>'latest_fix_only']);
