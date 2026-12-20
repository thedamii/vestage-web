<?php
namespace Groundhogg {
class Preferences {const UNCONFIRMED=1;}
class Contact {
 static $notes=[],$tags=[];
 function exists(){return true;}
 function has_tag($t){return in_array(is_array($t)?$t[0]:$t,self::$tags,true);}
 function apply_tag($t){self::$tags[]=is_array($t)?$t[0]:$t;return true;}
 function add_note($v){self::$notes[]=$v;return $this;}
 function get_id(){return 123;}
 function get_phone_number(){return '123';}
}
}
namespace {
define('ABSPATH','/'); define('ARRAY_A','ARRAY_A');define('OBJECT','OBJECT');
function add_action($name,$fn,...$args){global $actions;$actions[$name][]=$fn;}
function do_action($name,...$args){global $actions;foreach($actions[$name]??[] as $fn)$fn(...$args);}
function add_filter(...$args){}
function register_rest_route(...$args){}
function register_rest_field($type,$name,$opts){global $fields;$fields[$name]=$opts['get_callback'];}
function sanitize_text_field($s){return trim(strip_tags($s));}
function is_wp_error($value){return false;}
function is_email($s){return str_contains($s,'@');}
function wp_is_uuid(...$a){return true;}
function sanitize_textarea_field($s){return $s;}
function sanitize_title($value){return strtolower(str_replace(' ','-',trim($value)));}
function wp_unslash($value){return $value;}
function sanitize_email($s){return $s;}
function esc_html($s){return htmlspecialchars($s);}
function current_time(...$a){return '2026-12-16';}
function get_page_by_path($slug,...$args){
 if(str_contains($slug,'/'))return null;
 return (object)['post_title'=>'Test campaign','post_type'=>'campaign','post_status'=>'publish','ID'=>$slug==='first'?12:13,'post_name'=>$slug];
}
function get_post_meta($id,$key,...$args){global $meta;return $meta[$key]??'';}
function wp_strip_all_tags($v){return strip_tags($v);}
function wp_trim_words($v,...$args){return $v;}
function strip_shortcodes($v){return $v;}
function absint($v){return abs((int)$v);}
function get_posts($q){return [(object)['ID'=>2,'post_name'=>'amber-hills','post_title'=>'Sample','post_content'=>'<p>New details</p>']];}
class WP_REST_Response {function __construct(public $body, public $status){}}
class DB {
 public $last_error='', $history=[];
 function get_results($after,$format){return array_slice($this->history,$after,51);}
 public $prefix='wp_', $insert_id=0,$rows=[];
 function insert($table,$row){$this->rows[++$this->insert_id]=$row;return true;}
 function query($sql){return $this->rows[$sql]['sync_status']==='pending';}
 function prepare($sql,$id){return $id;}
 function get_row($id,...$args){return $this->rows[$id];}
 function update($table,$data,$cond){$this->rows[$cond['id']]['sync_status']=$data['sync_status'];}
}
class Request {
 function __construct(public $slug){}
 function get_json_params(){return ['slug'=>$this->slug,'requestId'=>'fake','name'=>'Example Sample','email'=>'test@example.org','phone'=>'','message'=>'Tour','attribution'=>'{"utm_source":"newsletter","landing":"/home?ignore=1"}'];}
}
function check($v,$msg){if(!$v)throw new Exception($msg);echo "PASS $msg\n";}
foreach(['vestage-groundhogg','vestage-estates','vestage-campaigns'] as $folder) {
    require dirname(__DIR__)."/wordpress/$folder/$folder.php";
}
$wpdb=new DB();
foreach(['first','copy'] as $slug){check(vestage_save_enquiry(new Request($slug))->status===201,'campaign '.$slug);}
vestage_sync_campaign(1);
check($wpdb->rows[1]['campaign_id']!==$wpdb->rows[2]['campaign_id'],'separate entries');
check($wpdb->rows[1]['traffic_source']==='newsletter'&&!str_contains($wpdb->rows[1]['attribution'],'ignore'),'attribution sanitisation');
check(count(Groundhogg\Contact::$notes)===2&&count(Groundhogg\Contact::$tags)===3,'CRM notes, tags and retry guard');
do_action('rest_api_init');
$meta=['detail_hero_image'=>8,'detail_price'=>'Test price','detail_sales_status'=>'sold-out'];
$list=$fields['vestage_listings'](['id'=>13]);
check($list[0]['summary']==='New details'&&$list[0]['image']===8&&$list[0]['price']==='Test price'&&$list[0]['availability']==='sold-out','estate card inheritance');
$meta['detail_visibility']='archived';
check($fields['vestage_listings'](['id'=>13])[0]['hidden']===true,'archive suppresses legacy slot');

$lead=['first_name'=>'Test','last_name'=>'Buyer','email'=>'buyer@example.org','estate'=>'Sample','phone'=>'','message'=>'Visit'];
check((bool)vestage_send_note($lead),'contact gets estate tag');
check((bool)vestage_send_note(['kind'=>'Brochure request']+$lead),'brochure gets estate tag');
check((bool)vestage_send_note(['estate'=>'General enquiry']+$lead),'general enquiry tagged');
check(array_slice(Groundhogg\Contact::$tags,3)===['Sample','General enquiry'],'tags reused');
check(vestage_interest_tag('Vestage Newsletter')==='' && vestage_interest_tag('123')==='','untrusted tag names rejected');
$wpdb->history=[['id'=>1,'estate'=>'The Grove']+$lead,['id'=>2,'estate'=>'Unknown']+$lead];
for($i=3;$i<=51;$i++)$wpdb->history[]=['id'=>$i]+$lead;
$batch=vestage_tag_batch(0);
check($batch===['cursor'=>50,'added'=>1,'existing'=>48,'skipped'=>[2],'failed'=>[]],'history handles 50 entries and skips unmatched');
check(vestage_tag_batch(50)['existing']===1 && vestage_tag_batch(0)['added']===0 && count(Groundhogg\Contact::$notes)===5,'backfill is repeatable without notes');
$_GET=['view'=>'messages'];
check(str_contains(vestage_entries_filter(),'TRIM(message)') && str_contains(vestage_entries_filter(),'Brochure request'),'message filter');
check(in_array('second_phone',vestage_company_keys()),'second phone setting');
}
