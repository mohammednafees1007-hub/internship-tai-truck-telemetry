<?php
require __DIR__.'/common.php';method('POST');auth('phone');$fix=body();
$keys=array_keys($fix);sort($keys);if ($keys!==['accuracy_m','latitude','longitude','timestamp'])respond(['error'=>'expected_four_location_fields'],422);
foreach (['latitude'=>[-90,90],'longitude'=>[-180,180],'accuracy_m'=>[0,100000]] as $key=>$range){$v=$fix[$key];if ((!is_int($v)&&!is_float($v))||!is_finite((float)$v)||$v<$range[0]||$v>$range[1])respond(['error'=>'invalid_'.$key],422);}
if (!is_string($fix['timestamp'])||strlen($fix['timestamp'])>64||!preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/D',$fix['timestamp']))respond(['error'=>'timezone_required'],422);
try {$time=new DateTimeImmutable($fix['timestamp']);$errors=DateTimeImmutable::getLastErrors();if ($errors!==false && ($errors['warning_count']||$errors['error_count']))throw new Exception('invalid');}catch(Throwable $e){respond(['error'=>'invalid_timestamp'],422);}
if ((int)$time->format('Y')<2000)respond(['error'=>'invalid_timestamp'],422);
if ((float)$time->format('U.u')>microtime(true)+5)respond(['error'=>'phone_clock_ahead'],409);
$fix['timestamp']=$time->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d\TH:i:s.v\Z');
[$lock,$file,$state]=locked();$old=$state['fix']??null;
if ($old!==null && $fix['timestamp']<=$old['timestamp']){
 if ($fix['timestamp']===$old['timestamp'] && $fix['latitude']==$old['latitude'] && $fix['longitude']==$old['longitude'])respond(['accepted'=>false,'stored_by_relay'=>true,'seq'=>$state['seq']]+ack_info($state));
 respond(['error'=>'non_increasing_source_time'],409);
}
$state['schema_version']=1;$state['stream_id']=$state['stream_id']??bin2hex(random_bytes(16));$state['seq']=($state['seq']??0)+1;$state['fix']=$fix;$state['relay_received_at']=now_iso();save_state($file,$state);flock($lock,LOCK_UN);fclose($lock);
respond(['accepted'=>true,'stored_by_relay'=>true,'seq'=>$state['seq']]+ack_info($state));
