<?php
declare(strict_types=1);
// PHP 8.1+; framework-free equivalent of the laptop receiving API.
final class TruckError extends RuntimeException { public function __construct(public int $status,string $message='Invalid request'){parent::__construct($message);} }
function need(bool $ok,int $status=400,string $message='Invalid request'):void {if(!$ok)throw new TruckError($status,$message);}
function nowms():float {return microtime(true)*1000;}
function iso(?float $ms=null):string {$ms??=nowms();return gmdate('Y-m-d\TH:i:s',(int)floor($ms/1000)).sprintf('.%03dZ',((int)$ms)%1000);}
function finite_number(mixed $n):bool {return (is_int($n)||is_float($n))&&is_finite((float)$n);}
function stamp(mixed $s):float {
 need(is_string($s)&&preg_match('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/D',$s)===1);
 if(!str_ends_with($s,'Z')){need((int)substr($s,-5,2)<24&&(int)substr($s,-2)<60);}
 $y=(int)substr($s,0,4);$m=(int)substr($s,5,2);$d=(int)substr($s,8,2);
 need(checkdate($m,$d,$y)&&(int)substr($s,11,2)<24&&(int)substr($s,14,2)<60&&(int)substr($s,17,2)<60);
 try{$v=new DateTimeImmutable($s);}catch(Throwable $e){throw new TruckError(400);}
 return (float)$v->format('U.u')*1000;
}
function age(mixed $s,float $now):?float {if(!is_string($s))return null;try{return max(0,$now-stamp($s));}catch(TruckError $e){return null;}}
function exact(object $b,array $keys):void {$a=array_keys(get_object_vars($b));sort($a);sort($keys);need($a===$keys);}
function gps(object $b):void {exact($b,['latitude','longitude','accuracy_m','timestamp']);need(finite_number($b->latitude)&&abs($b->latitude)<=90&&finite_number($b->longitude)&&abs($b->longitude)<=180&&finite_number($b->accuracy_m)&&$b->accuracy_m>=0);need(stamp($b->timestamp)<=nowms()+5000,409,'Future source time');}
function validate_pi(object $p):void {
 need(($p->schema_version??null)===1&&is_string($p->bridge_boot_id??null)&&preg_match('/^[a-zA-Z0-9-]{8,80}$/D',$p->bridge_boot_id)===1&&is_int($p->bridge_seq??null)&&$p->bridge_seq>=1);
 if(isset($p->bridge_sent_at))stamp($p->bridge_sent_at);
 $s=$p->sensors??null;need(is_object($s)&&($s->schema_version??null)===1);
 foreach(['device_id','vehicle_id','boot_id'] as $k)need(is_string($s->$k??null)&&strlen($s->$k)>0&&strlen($s->$k)<=100);
 need(is_int($s->seq??null)&&$s->seq>=0&&stamp($s->timestamp??null)<=nowms()+5000);
 foreach(['imu','ultrasonic','rfid','gps'] as $k){$v=$s->$k??null;need(is_object($v)&&in_array($v->status??null,['ok','waiting','stale','disconnected','invalid','unconfigured'],true));$t=$k==='rfid'?($v->last_scan_timestamp??null):($v->received_at??null);if($t!==null)need(stamp($t)<=nowms()+5000);}
 $i=$s->imu;foreach(['lin_accel_x','lin_accel_y','lin_accel_z','gyro_x','gyro_y','gyro_z'] as $k)need(!isset($i->$k)||finite_number($i->$k));
 need(is_object($i->quaternion??null));foreach(['w','x','y','z'] as $k)need(!isset($i->quaternion->$k)||finite_number($i->quaternion->$k));
 foreach(['distance_mm','echo_us'] as $k)need(!isset($s->ultrasonic->$k)||finite_number($s->ultrasonic->$k)&&$s->ultrasonic->$k>0);
 $g=$s->gps;if(isset($g->latitude)){need(finite_number($g->latitude)&&abs($g->latitude)<=90&&finite_number($g->longitude??null)&&abs($g->longitude)<=180&&finite_number($g->accuracy_m??null)&&$g->accuracy_m>=0);stamp($g->timestamp??null);}
 need(!isset($s->rfid->card_id)||is_string($s->rfid->card_id)&&preg_match('/^(?:[0-9A-F]{2}){4,10}$/D',$s->rfid->card_id)===1);need(is_object($s->source??null));
 if(isset($p->camera)){$c=$p->camera;need(is_object($c)&&($c->schema_version??null)===1&&in_array($c->status??null,['ok','no_face','stale','unavailable'],true));if($c->status==='no_face')need(property_exists($c,'results')&&$c->results===null&&($c->face_detected??null)===false);if($c->status==='ok'){need(($c->face_detected??null)===true&&is_object($c->results??null));stamp($c->captured_at??null);}}
}
function euler_angles(?object $q):array {
 $empty=['roll'=>null,'pitch'=>null,'yaw'=>null];if(!$q)return $empty;
 foreach(['w','x','y','z'] as $k)if(!finite_number($q->$k??null))return $empty;
 $n=sqrt($q->w**2+$q->x**2+$q->y**2+$q->z**2);if($n<.8||$n>1.2)return $empty;
 [$w,$x,$y,$z]=[$q->w/$n,$q->x/$n,$q->y/$n,$q->z/$n];$d=180/M_PI;
 return ['roll'=>atan2(2*($w*$x+$y*$z),1-2*($x*$x+$y*$y))*$d,'pitch'=>asin(max(-1,min(1,2*($w*$y-$z*$x))))*$d,'yaw'=>atan2(2*($w*$z+$x*$y),1-2*($y*$y+$z*$z))*$d];
}
function adapt_pi(?object $p,?string $received,array $drivers,?float $now=null):?array {
 if(!$p)return null;$now??=nowms();$s=$p->sensors;$transportAge=age($received,$now)??INF;$online=$transportAge<3000;
 $reference=stamp($p->bridge_sent_at??$s->timestamp);
 $sourceAge=fn($t)=>$t!==null?age($t,$reference):null;
 $fresh=fn($section,$t,$limit)=>$online&&$section->status==='ok'&&($sourceAge($t)??INF)+$transportAge<$limit;
 $i=$s->imu;$u=$s->ultrasonic;$g=$s->gps;$io=$fresh($i,$i->received_at??null,2000);$uo=$fresh($u,$u->received_at??null,3000);$go=$fresh($g,$g->timestamp??null,10000);
 $q=euler_angles($i->quaternion);$raw=finite_number($u->distance_mm??null)?$u->distance_mm:(finite_number($u->echo_us??null)?$u->echo_us*.343/2:null);$distance=$uo&&$raw!==null?$raw/10:null;
 $driver=null;foreach($drivers as $d)if(strtoupper(preg_replace('/[^0-9a-f]/i','',$d->rfidUid??$d->rfidId??''))===($s->rfid->card_id??null)){$driver=$d;break;}
 $camera=$p->camera??(object)[];$co=$online&&in_array($camera->status??null,['ok','no_face'],true)&&($sourceAge($camera->captured_at??null)??INF)+$transportAge<2000;$c=$co&&($camera->face_detected??false)?$camera->results:null;
 $state=fn($v,$ok)=>$ok?'connected':(!$online||in_array($v->status,['disconnected','waiting'],true)?'disconnected':'stale');
 $health=isset($p->gateway_health)?json_decode(json_encode($p->gateway_health)):null;
 if($health){$health->source_rates_hz??=(object)[];foreach(['linear'=>$io,'gyro'=>$io,'rotation'=>$io,'ultrasonic'=>$uo,'gps'=>$go] as $k=>$ok)if(!$ok)$health->source_rates_hz->$k=null;}
 $imu=['accel_x'=>null,'accel_y'=>null,'accel_z'=>null];foreach(['lin_accel_x','lin_accel_y','lin_accel_z'] as $k)$imu[$k]=$io?($i->$k??null):null;foreach(['gyro_x','gyro_y','gyro_z'] as $k)$imu[$k]=$io&&finite_number($i->$k??null)?$i->$k*180/M_PI:null;foreach($q as $k=>$v)$imu[$k]=$io?$v:null;
 $imu+=['quaternion'=>$i->quaternion,'received_at'=>$i->received_at??null,'status'=>$state($i,$io),'unit_acceleration'=>'m/s^2','unit_angular_velocity'=>'deg/s'];
 $responseAges=array_map(fn($t)=>$t===null||!is_finite($transportAge)?null:$sourceAge($t)+$transportAge,['imu'=>$i->received_at??null,'ultrasonic'=>$u->received_at??null,'gps'=>$g->timestamp??null,'camera'=>$camera->captured_at??null]);
 return ['transport_age_at_response_ms'=>is_finite($transportAge)?$transportAge:null,'source_age_at_response_ms'=>$responseAges,'device_id'=>$s->device_id,'vehicle_id'=>$s->vehicle_id,'timestamp'=>$s->timestamp,'received_at'=>$received,'sequence_id'=>$p->bridge_seq,'is_simulated'=>false,'transport_status'=>$online?'connected':'disconnected','canonical'=>$s,'gateway_health'=>$health,'source_age_at_receipt_ms'=>['imu'=>$sourceAge($i->received_at??null),'ultrasonic'=>$sourceAge($u->received_at??null),'gps'=>$sourceAge($g->timestamp??null),'camera'=>$sourceAge($camera->captured_at??null)],'camera'=>$co?$camera:(object)array_merge((array)$camera,['status'=>'unavailable','results'=>null,'face_detected'=>false]),'gps_receipt'=>$p->gps_receipt??null,'imu'=>$imu,
 'fuel'=>['distance_cm'=>$distance,'raw_distance_cm'=>$distance,'echo_us'=>$u->echo_us??null,'level_percent'=>null,'volume_litres'=>null,'low_fuel_warning'=>false,'status'=>$state($u,$uo),'received_at'=>$u->received_at??null,'error_message'=>'Uncalibrated probe distance; sound speed assumed 343 m/s'],
 'rfid'=>array_merge((array)$s->rfid,['driver_name'=>$driver?->name,'driver_id'=>$driver?->id,'authenticated'=>$driver!==null,'identification_only'=>true]),
 'gps'=>array_merge((array)$g,['latitude'=>$go?$g->latitude:null,'longitude'=>$go?$g->longitude:null,'status'=>$go?'ok':'stale','speed_kmh'=>null,'heading'=>null,'satellites'=>null,'altitude_m'=>null]),
 'fatigue'=>['score'=>$c?->fatigue_score??null,'state'=>$c?->fatigue_state??'UNAVAILABLE','ear_left'=>$c?->ear_left??null,'ear_right'=>$c?->ear_right??null,'mar'=>$c?->mar??null,'blinks'=>$c?->total_blinks??null,'yawns'=>$c?->total_yawns??null],
 'events'=>['driving_state'=>'normal','latest_event'=>null,'detector_mode'=>'THRESHOLD_PROTOTYPE','orientation_calibrated'=>false]];
}
function initial_state():object {return (object)['relay'=>(object)['schema_version'=>1,'stream_id'=>bin2hex(random_bytes(16)),'seq'=>0,'fix'=>null,'relay_received_at'=>null,'pi_last_ack_seq'=>null,'pi_last_ack_timestamp'=>null],'pi'=>(object)['latest'=>null,'received_at'=>null,'boots'=>(object)[]],'drivers'=>[(object)['id'=>'ganash','name'=>'ganash','rfidId'=>'229D3000','rfidUid'=>'229D3000','phone'=>'','status'=>'Inactive','licenseNumber'=>'','experienceYears'=>null,'joinedDate'=>'','totalTrips'=>null,'safetyScore'=>null]],'settings'=>(object)[],'login_failures'=>(object)[],'image'=>null];}
function atomic_write(string $path,string $data):void {$tmp=$path.'.'.bin2hex(random_bytes(8)).'.tmp';need(file_put_contents($tmp,$data)!==false,500,'Storage unavailable');chmod($tmp,0600);if(!rename($tmp,$path)){@unlink($tmp);throw new TruckError(500,'Storage unavailable');}}
function transaction(string $dir,callable $operation):mixed {
 if(!is_dir($dir))need(mkdir($dir,0700,true),500,'Storage unavailable');$lock=fopen($dir.'/state.lock','c');need($lock!==false&&flock($lock,LOCK_EX),503,'Storage busy');
 try{$file=$dir.'/state.json';$state=is_file($file)?json_decode(file_get_contents($file),false,512,JSON_THROW_ON_ERROR):initial_state();$before=json_encode($state,JSON_THROW_ON_ERROR);$result=$operation($state);$after=json_encode($state,JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES);if($before!==json_encode($state,JSON_THROW_ON_ERROR)||!is_file($file))atomic_write($file,$after);return $result;}finally{flock($lock,LOCK_UN);fclose($lock);}
}
function relay_info(object $r):array {return ['pi_last_ack_seq'=>$r->pi_last_ack_seq,'pi_last_ack_timestamp'=>$r->pi_last_ack_timestamp,'pi_ack_age_s'=>$r->pi_last_ack_timestamp!==null?(age($r->pi_last_ack_timestamp,nowms())??0)/1000:null];}
function relay_latest(object $r):array {return $r->fix?['schema_version'=>1,'stream_id'=>$r->stream_id,'seq'=>$r->seq,'fix'=>$r->fix,'relay_received_at'=>$r->relay_received_at]:['schema_version'=>1,'status'=>'waiting','fix'=>null];}
