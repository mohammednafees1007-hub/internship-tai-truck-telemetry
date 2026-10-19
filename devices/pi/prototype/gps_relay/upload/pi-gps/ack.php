<?php
require __DIR__.'/common.php';method('POST');auth('pi');$ack=body();
if (count($ack)!==2||!isset($ack['stream_id'],$ack['seq'])||!is_string($ack['stream_id'])||!is_int($ack['seq'])||$ack['seq']<1)respond(['error'=>'invalid_ack'],422);
[$lock,$file,$state]=locked();
if (($state['stream_id']??null)!==$ack['stream_id']||$ack['seq']>($state['seq']??0))respond(['error'=>'unknown_sequence'],409);
if ($ack['seq']>($state['pi_ack_seq']??0)){$state['pi_ack_seq']=$ack['seq'];$state['pi_ack_at']=now_iso();$state['pi_ack_unix_ms']=(int)round(microtime(true)*1000);save_state($file,$state);}
flock($lock,LOCK_UN);fclose($lock);respond(['acknowledged'=>true]+ack_info($state));
