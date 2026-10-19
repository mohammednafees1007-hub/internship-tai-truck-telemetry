<?php
declare(strict_types=1);
define('PIGPS_INTERNAL', true);
require __DIR__ . '/config.php';
function respond(array $data, int $status = 200): void {
 http_response_code($status);header('Content-Type: application/json; charset=utf-8');header('Cache-Control: no-store, max-age=0');header('Pragma: no-cache');header('X-Content-Type-Options: nosniff');header('Referrer-Policy: no-referrer');echo json_encode($data, JSON_UNESCAPED_SLASHES);exit;
}
function method(string $expected): void {if (($_SERVER['REQUEST_METHOD'] ?? '') !== $expected) respond(['error'=>'method_not_allowed'],405);}
function auth(string $role): void {
 $token = $_SERVER['HTTP_X_GPS_KEY'] ?? '';
 if ($token === '') {$header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';if (str_starts_with($header,'Bearer ')) $token=substr($header,7);}
 $hash = $role==='phone' ? GPS_PHONE_HASH : GPS_PI_HASH;
 if (strlen($token)<32 || strlen($token)>128 || !hash_equals($hash,hash('sha256',$token))) respond(['error'=>'unauthorized'],401);
}
function body(): array {
 if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0)>4096)respond(['error'=>'body_too_large'],413);
 $raw=file_get_contents('php://input',false,null,0,4097);
 if ($raw===false || strlen($raw)>4096)respond(['error'=>'body_too_large'],413);
 try {$value=json_decode($raw,true,16,JSON_THROW_ON_ERROR);}catch(Throwable $e){respond(['error'=>'invalid_json'],400);}
 if (!is_array($value))respond(['error'=>'object_required'],422);return $value;
}
function storage(): string {
 $dir=dirname(__DIR__,2).'/'.GPS_STORAGE_NAME;
 if (!is_dir($dir) && !@mkdir($dir,0700,true))respond(['error'=>'private_storage_unavailable'],503);
 @chmod($dir,0700);return $dir;
}
function locked(): array {
 $dir=storage();$lock=fopen($dir.'/lock','c');if ($lock===false||!flock($lock,LOCK_EX))respond(['error'=>'storage_busy'],503);@chmod($dir.'/lock',0600);
 $file=$dir.'/latest.json';$state=[];
 if (is_file($file)){$decoded=json_decode((string)file_get_contents($file),true);if (is_array($decoded))$state=$decoded;}
 return [$lock,$file,$state];
}
function save_state(string $file,array $state): void {
 $tmp=tempnam(dirname($file),'gps-');if ($tmp===false)respond(['error'=>'storage_unavailable'],503);@chmod($tmp,0600);
 if (file_put_contents($tmp,json_encode($state,JSON_THROW_ON_ERROR))===false||!rename($tmp,$file)){@unlink($tmp);respond(['error'=>'storage_unavailable'],503);}
}
function ack_info(array $state): array {
 return ['pi_last_ack_seq'=>$state['pi_ack_seq']??null,'pi_last_ack_timestamp'=>$state['pi_ack_at']??null,'pi_ack_age_s'=>isset($state['pi_ack_unix_ms'])?max(0,round((microtime(true)*1000-$state['pi_ack_unix_ms'])/1000,3)):null];
}
function now_iso(): string {return (new DateTimeImmutable('now',new DateTimeZone('UTC')))->format('Y-m-d\TH:i:s.v\Z');}
