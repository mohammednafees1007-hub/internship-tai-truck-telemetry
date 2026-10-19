<?php
require __DIR__.'/common.php';method('GET');auth('phone');[$lock,$file,$state]=locked();flock($lock,LOCK_UN);fclose($lock);respond(['stored_by_relay'=>true,'latest_seq'=>$state['seq']??null]+ack_info($state));
