<?php
/**
 * Plugin Name: Vestage Campaign Enquiries
 * Description: Private campaign entries, CRM event and campaign draft duplication.
 * Version: 1.2.0
 * Author: Michael Balogun
 * Author URI: https://www.linkedin.com/in/thedamii/
 */
defined('ABSPATH') || exit;

function vestage_leads_table() {
    global $wpdb;
    return $wpdb->prefix . 'vestage_enquiries';
}
add_action('init', function () {
    if(get_option('vestage_campaign_schema')==='2') return;
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    $table = vestage_leads_table();
    $collation = $wpdb->get_charset_collate();
    dbDelta("CREATE TABLE $table (
        id bigint unsigned NOT NULL AUTO_INCREMENT,
        request_id char(36) NOT NULL,
        campaign_id bigint unsigned NOT NULL,
        campaign_slug varchar(200) NOT NULL,
        name varchar(120) NOT NULL,
        email varchar(254) NOT NULL,
        phone varchar(40) NOT NULL,
        traffic_source varchar(160) NOT NULL DEFAULT '',
        marketing_campaign varchar(160) NOT NULL DEFAULT '',
        attribution text NULL,
        estate varchar(200) NOT NULL DEFAULT '',
        sync_status varchar(16) NOT NULL DEFAULT 'legacy',
        attempted datetime DEFAULT NULL,
        message text NOT NULL,
        created_at datetime NOT NULL,
        PRIMARY KEY  (id),
        UNIQUE KEY request_id (request_id)
    ) $collation;");
    if($wpdb->get_var("SHOW COLUMNS FROM $table LIKE 'sync_status'")) update_option('vestage_campaign_schema','2',false);
});

add_action('rest_api_init', function () {
    register_rest_route('vestage/v1', '/enquiries', array(
        'methods' => 'POST',
        'permission_callback' => function ($request) {
            return defined('VESTAGE_LEAD_KEY') && strlen(VESTAGE_LEAD_KEY) >= 32 &&
                hash_equals('Bearer ' . VESTAGE_LEAD_KEY, (string) $request->get_header('authorization'));
        },
        'callback' => 'vestage_save_enquiry',
    ));
});

function vestage_save_enquiry($request) {
    global $wpdb;
    $data = $request->get_json_params();
    foreach (array('slug','name','email','phone','message','requestId') as $key) {
        if (!isset($data[$key]) || !is_string($data[$key])) {
            return new WP_Error('invalid', 'Invalid enquiry.', array('status' => 400));
        }
    }
    $campaign = get_page_by_path($data['slug'], OBJECT, 'campaign');
    if (!$campaign || $campaign->post_type !== 'campaign' || $campaign->post_status !== 'publish') {
        return new WP_Error('campaign', 'Campaign unavailable.', array('status' => 404));
    }
    $row = (function_exists('vestage_attribution')?vestage_attribution($data):array()) + array(
        'sync_status'=>'pending',
        'estate'=>sanitize_text_field(get_post_meta($campaign->ID,'campaign_estate_name',true) ?: $campaign->post_title),
        'request_id' => $data['requestId'], 'campaign_id' => $campaign->ID, 'campaign_slug' => $campaign->post_name,
        'name' => sanitize_text_field($data['name']), 'email' => sanitize_email($data['email']),
        'phone' => sanitize_text_field($data['phone']), 'message' => sanitize_textarea_field($data['message']),
        'created_at' => current_time('mysql', true),
    );
    if (!wp_is_uuid($row['request_id'], 4) || !$row['name'] || !is_email($row['email']) ||
        strlen($row['email']) > 254 || strlen($row['name']) > 480 || strlen($row['phone']) > 40 || strlen($row['message']) > 8000) {
        return new WP_Error('invalid', 'Invalid enquiry.', array('status' => 400));
    }
    $table = vestage_leads_table();
    if (!$wpdb->insert($table, $row)) {
        // A retry after a lost response may arrive after the original insert committed.
        $existing = $wpdb->get_row($wpdb->prepare("SELECT campaign_id,email FROM $table WHERE request_id=%s", $row['request_id']));
        if ($existing && (int) $existing->campaign_id === (int) $campaign->ID && $existing->email === $row['email']) {
            return array('saved' => true);
        }
        return new WP_Error('storage', 'Could not save enquiry.', array('status' => 503));
    }
    do_action('vestage_campaign_enquiry_created', (int) $wpdb->insert_id, $row);
    return new WP_REST_Response(array('saved' => true), 201);
}

add_action('admin_menu', function () {
    add_submenu_page('edit.php?post_type=campaign', 'Campaign enquiries', 'Enquiries', 'manage_options', 'vestage-enquiries', 'vestage_enquiries_screen');
});
function vestage_enquiries_screen() {
    global $wpdb;
    if (!current_user_can('manage_options')) { wp_die('Access denied.'); }
    $page = max(1, absint($_GET['paged'] ?? 1));
    $table = vestage_leads_table();
    $id=absint($_GET['campaign_id'] ?? 0);
    $where=$id ? $wpdb->prepare('WHERE campaign_id=%d',$id) : '';
    $rows = $wpdb->get_results($wpdb->prepare("SELECT * FROM $table $where ORDER BY id DESC LIMIT 26 OFFSET %d", ($page - 1) * 25));
    echo '<p><a href="'.esc_url(remove_query_arg(array('campaign_id','paged'))).'">All campaigns</a> · Select a campaign to filter its enquiries.</p>';
    echo '<div class="wrap"><h1>Campaign enquiries</h1><table class="widefat striped"><thead><tr>';
    foreach (array('Received (UTC)','Campaign','Name','Email','Phone','Message','Attribution','Groundhogg') as $label) { echo '<th>' . esc_html($label) . '</th>'; }
    echo '</tr></thead><tbody>';
    foreach (array_slice($rows, 0, 25) as $row) {
        echo '<tr>';
        foreach (array('created_at','campaign_slug','name','email','phone','message') as $key) { echo '<td>'.($key==='campaign_slug'?'<a href="'.esc_url(add_query_arg(array('campaign_id'=>$row->campaign_id,'paged'=>1))).'">'.esc_html($row->$key).'</a>':nl2br(esc_html($row->$key))).'</td>'; }
        echo '<td>'.nl2br(esc_html(rawurldecode($row->attribution ?? ''))).'</td><td>'.esc_html($row->sync_status);
        if(in_array($row->sync_status,array('pending','failed','sending'),true)){
            echo '<form action="'.esc_url(admin_url('admin-post.php')).'" method="post">';
            wp_nonce_field('vestage_campaign_retry_'.$row->id);
            echo '<input type="hidden" name="action" value="vestage_campaign_retry"><input type="hidden" name="entry" value="'.(int)$row->id.'"><button class="button">Retry sync</button></form>';
        }
        echo '</td></tr>';
    }
    if (!$rows) { echo '<tr><td colspan="8">No enquiries received.</td></tr>'; }
    echo '</tbody></table>';
    if ($page > 1) { echo '<a href="' . esc_url(add_query_arg('paged', $page - 1)) . '">Newer entries</a> '; }
    if (count($rows) > 25) { echo '<a href="' . esc_url(add_query_arg('paged', $page + 1)) . '">Older entries</a>'; }
    echo '</div>';
}

function vestage_can_duplicate($id) {
    $type = get_post_type_object('campaign');
    return $type && get_post_type($id) === 'campaign' && current_user_can('edit_post', $id) && current_user_can($type->cap->create_posts);
}
add_filter('post_row_actions', function ($actions, $post) {
    if (vestage_can_duplicate($post->ID)) {
        $url = wp_nonce_url(admin_url('admin-post.php?action=vestage_copy_campaign&post=' . $post->ID), 'vestage_copy_' . $post->ID);
        $actions['vestage_copy'] = '<a href="' . esc_url($url) . '">Duplicate as draft</a>';
    }
    return $actions;
}, 10, 2);
add_action('admin_post_vestage_copy_campaign', function () {
    $id = absint($_GET['post'] ?? 0);
    check_admin_referer('vestage_copy_' . $id);
    if (!vestage_can_duplicate($id)) { wp_die('Access denied.'); }
    $source = get_post($id);
    $draft = wp_insert_post(wp_slash(array('post_type' => 'campaign', 'post_status' => 'draft',
        'post_title' => $source->post_title . ' (copy)', 'post_content' => $source->post_content,
        'post_excerpt' => $source->post_excerpt)), true);
    if (is_wp_error($draft)) { wp_die(esc_html($draft->get_error_message())); }
    foreach (get_post_meta($id) as $key => $values) {
        if (!preg_match('/^_?(hero_|campaign_)/', $key)) { continue; }
        foreach ($values as $value) { add_post_meta($draft, $key, wp_slash(maybe_unserialize($value))); }
    }
    wp_safe_redirect(admin_url('post.php?action=edit&post=' . $draft));
    exit;
});

add_action('vestage_campaign_enquiry_created','vestage_sync_campaign');
function vestage_sync_campaign($id){
    global $wpdb;
    $table=vestage_leads_table();
    if(!$wpdb->query($wpdb->prepare("UPDATE $table SET sync_status='sending',attempted=UTC_TIMESTAMP() WHERE id=%d AND (sync_status IN ('pending','failed') OR (sync_status='sending' AND attempted<UTC_TIMESTAMP()-INTERVAL 10 MINUTE))",$id))) return;
    $entry=$wpdb->get_row($wpdb->prepare("SELECT * FROM $table WHERE id=%d",$id),ARRAY_A);
    $names=preg_split('/\s+/',$entry['name'],2);
    $entry['first_name']=$names[0];
    $entry['last_name']=$names[1] ?? '';
    $entry['kind']='Campaign: '.$entry['campaign_slug'];
    try{
        $ok=function_exists('vestage_send_note') && vestage_send_note($entry);
    } catch(Throwable $e){$ok=false;}
    $wpdb->update($table,array('sync_status'=>$ok?'synced':'failed'),array('id'=>$id));
}
add_action('admin_post_vestage_campaign_retry',function(){
    if(!current_user_can('manage_options')) wp_die('Access denied.');
    $id=absint($_POST['entry'] ?? 0);
    check_admin_referer('vestage_campaign_retry_'.$id);
    vestage_sync_campaign($id);
    wp_safe_redirect(admin_url('edit.php?post_type=campaign&page=vestage-enquiries'));
    exit;
});
