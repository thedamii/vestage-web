<?php
defined('ABSPATH') || exit;

function vestage_company_keys() {
    return array('name','email','phone','second_phone','address','hours','branch','whatsapp','instagram','facebook','linkedin','seo_description','share_image','google_verification','ga4','gtm','ads','ads_label','pixel');
}
add_action('admin_menu', function () {
    add_menu_page('General Vestage Info','Vestage General','manage_options','vestage-company',function () {
        $values=get_option('vestage_company', array());
        echo '<div class="wrap"><h1>General Vestage Company Information</h1><p>These are public settings. Any changes will override individual page setting and will be reflected across the whole site. Leave blank to use page defaults. Enter WhatsApp as international digits or a wa.me link. For Google, use GTM or direct GA4 and Ads IDs.</p><form action="options.php" method="post">';
        settings_fields('vestage_company');
        foreach (vestage_company_keys() as $key) {
            echo '<p><label>'.esc_html(ucwords(str_replace('_',' ',$key))).'<br><input class="regular-text" name="vestage_company['.esc_attr($key).']" value="'.esc_attr($values[$key] ?? '').'"></label></p>';
        }
        submit_button();
        echo '</form></div>';
    }, 'dashicons-building', 26);
});
add_action('admin_init',function(){
    register_setting('vestage_company','vestage_company',array('sanitize_callback'=>function($data){
        $clean=array();
        foreach(vestage_company_keys() as $k){
            $value=sanitize_text_field($data[$k] ?? '');
            if ($k==='email') $value=sanitize_email($value);
            if (in_array($k,array('instagram','facebook','linkedin','share_image'),true)) $value=esc_url_raw($value,array('https'));
            if ($value!=='') $clean[$k]=$value;
        }
        return $clean;
    }));
});
add_action('acf/init',function(){
    foreach(json_decode(file_get_contents(__DIR__.'/seo.json'),true) as $g)
        if (!acf_get_field_group($g['key'])) acf_add_local_field_group($g);
});
add_action('rest_api_init',function(){
    register_rest_field('page','vestage_company',array('get_callback'=>function($p){
        return ($p['slug'] ?? '')==='home' ? get_option('vestage_company',array()) : null;
    }));
    register_rest_route('vestage/v1','/journal-index',array('methods'=>'GET','permission_callback'=>'__return_true','callback'=>function(){
        global $wpdb;
        $result=array();
        foreach (array('category','post_tag') as $type) {
            $terms=get_terms(array('taxonomy'=>$type,'hide_empty'=>true));
            $result[$type]=is_wp_error($terms)?array():array_map(function($t){
                return array('id'=>$t->term_id,'slug'=>$t->slug,'name'=>$t->name);
            },array_values($terms));
        }
        $result['months']=$wpdb->get_col("SELECT DISTINCT DATE_FORMAT(post_date,'%Y-%m') AS ym FROM $wpdb->posts WHERE post_type='post' AND post_status='publish' AND post_password='' AND post_name!='hello-world' ORDER BY ym DESC");
        return $result;
    }));
});
add_filter('rest_post_query',function($args,$request){
    if ($request->get_param('vestage')!=='1') return $args;
    $sample=get_page_by_path('hello-world',OBJECT,'post');
    if($sample) $args['post__not_in'][]=$sample->ID;
    $args['has_password']=false;
    $args['vestage_archive_search']=true;
    $month=$request->get_param('vestage_month');
    if (preg_match('/^\d{4}-(0[1-9]|1[0-2])$/D',(string)$month)) $args['m']=str_replace('-','',$month);
    return $args;
},10,2);

// Delay invalidation until ACF and the editor have saved all fields.
function vestage_refresh_site(){
    static $queued=false;
    if ($queued || !defined('VESTAGE_SITE_URL') || !defined('VESTAGE_REVALIDATE_KEY')) return;
    $queued=true;
    add_action('shutdown',function(){
        $url=trailingslashit(VESTAGE_SITE_URL).'api/revalidate';
        if(wp_parse_url($url,PHP_URL_SCHEME)!=='https') return;
        $response=wp_remote_post($url,array('timeout'=>5,'redirection'=>0,'headers'=>array('Authorization'=>'Bearer '.VESTAGE_REVALIDATE_KEY)));
        if(is_wp_error($response) || wp_remote_retrieve_response_code($response)!==200) error_log('Vestage cache refresh failed');
    });
}
foreach(array('save_post_page','save_post_post','save_post_campaign','deleted_post','update_option_vestage_company','add_option_vestage_company','edited_term','transition_comment_status') as $event) add_action($event,'vestage_refresh_site');

// Keep the archive's search-by-topic and search-by-author behaviour with WP pagination.
add_filter('posts_search',function($sql,$query){
    global $wpdb;
    if(!$query->get('vestage_archive_search') || !$query->get('s')) return $sql;
    $pattern='%'.$wpdb->esc_like($query->get('s')).'%';
    return $wpdb->prepare(" AND ($wpdb->posts.post_title LIKE %s OR $wpdb->posts.post_excerpt LIKE %s
        OR $wpdb->posts.post_content LIKE %s OR $wpdb->posts.post_author IN
        (SELECT ID FROM $wpdb->users WHERE display_name LIKE %s)
        OR $wpdb->posts.ID IN (SELECT r.object_id FROM $wpdb->term_relationships r
        JOIN $wpdb->term_taxonomy t ON t.term_taxonomy_id=r.term_taxonomy_id
        JOIN $wpdb->terms terms ON terms.term_id=t.term_id WHERE t.taxonomy IN ('post_tag','category') AND terms.name LIKE %s)) ",
        $pattern,$pattern,$pattern,$pattern,$pattern);
},10,2);
