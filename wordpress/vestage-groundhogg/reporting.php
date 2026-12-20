<?php
defined('ABSPATH') || exit;

function vestage_attribution($data){
    $raw=$data['attribution'] ?? '';
    $tags=is_string($raw) ? json_decode(substr($raw,0,3000),true) : array();
    $clean=array();
    foreach(array('source','utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','fbclid','msclkid','landing','referrer','page') as $key){
        if(!empty($tags[$key]) && is_string($tags[$key])){
            $clean[$key]=substr(sanitize_text_field(preg_split('/[?#]/',$tags[$key])[0]),0,150);
        }
    }
    return array('traffic_source'=>$clean['utm_source'] ?? $clean['source'] ?? 'direct',
        'marketing_campaign'=>$clean['utm_campaign'] ?? '', 'attribution'=>http_build_query($clean,'',"\n",PHP_QUERY_RFC3986));
}

add_action('admin_menu',function(){
    add_submenu_page('vestage-entries','Lead reporting','Lead reporting','manage_options','vestage-report',function(){
        global $wpdb;
        if(!current_user_can('manage_options')) wp_die('Access denied.');
        $days=absint($_GET['days'] ?? 30);
        if(!in_array($days,array(7,30,90,365),true)) $days=30;
        echo '<div class="wrap"><h1>Lead reporting</h1><p>Saved enquiries over the last ';
        foreach(array(7,30,90,365) as $n) echo '<a class="button" href="'.esc_url(add_query_arg('days',$n)).'">'.$n.' days</a> ';
        echo '</p>';
        $contact=vestage_entries_table();
        $sql="SELECT estate,kind,traffic_source,marketing_campaign,sync_status FROM $contact WHERE received >= UTC_TIMESTAMP() - INTERVAL $days DAY";
        if(function_exists('vestage_sync_campaign')){
            $campaign=vestage_leads_table();
            $sql.=" UNION ALL SELECT estate,'Campaign',traffic_source,campaign_slug,sync_status FROM $campaign WHERE created_at >= UTC_TIMESTAMP() - INTERVAL $days DAY";
        }
        echo '<h2>'.esc_html($days).' days · all saved submissions</h2><p>Sources are visitor-reported. Totals count enquiries, not unique customers or completed sales.</p>';
        foreach(array('estate'=>'Estate','kind'=>'Enquiry type','traffic_source'=>'Source','marketing_campaign'=>'Campaign','sync_status'=>'Groundhogg sync') as $key=>$label){
            $rows=$wpdb->get_results("SELECT $key AS label,COUNT(*) AS total FROM ($sql) leads GROUP BY $key ORDER BY total DESC");
            echo '<h2>'.esc_html($label).'</h2><table class="widefat striped"><thead><tr><th>Group</th><th>Enquiries</th></tr></thead><tbody>';
            foreach($rows as $row) echo '<tr><td>'.esc_html($row->label ?: 'Unassigned').'</td><td>'.(int)$row->total.'</td></tr>';
            echo '</tbody></table>';
        }
        echo '</div>';
    });
},20);
