<?php
require __DIR__.'/common.php';method('GET');auth('pi');[$lock,$file,$state]=locked();flock($lock,LOCK_UN);fclose($lock);
if (!isset($state['fix']))respond(['schema_version'=>1,'status'=>'waiting','fix'=>null]);
respond(['schema_version'=>1,'stream_id'=>$state['stream_id'],'seq'=>$state['seq'],'fix'=>$state['fix'],'relay_received_at'=>$state['relay_received_at']]);
