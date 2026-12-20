<?php
defined('ABSPATH') || exit;

// Resolve the file from the published estate. Never accept a visitor-supplied attachment.
function vestage_email_brochure($request) {
    global $wpdb;
    $input = $request->get_json_params();
    $invalid = new WP_Error('invalid', 'Check the brochure request.', array('status'=>400));
    foreach (array('slug','name','email') as $field) {
        if (!isset($input[$field]) || !is_string($input[$field])) return $invalid;
    }
    $slug = $input['slug'];
    $name = sanitize_text_field($input['name']);
    $email = trim($input['email']);
    if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $slug) || strlen($slug)>200 ||
        !$name || strlen($name)>320 || !is_email($email) || strlen($email)>254) return $invalid;

    $page = get_page_by_path('estates/'.$slug, OBJECT, 'page');
    $attachment = 0;
    if ($page) {
        if ($page->post_status !== 'publish' || $page->post_password !== '' ||
            get_post_meta($page->ID,'detail_visibility',true)==='archived' ||
            get_post_meta($page->ID,'listing_availability',true)==='archived') return $invalid;
        $title = sanitize_text_field($page->post_title);
        $attachment = absint(get_post_meta($page->ID,'detail_brochure',true));
    } else {
        // Older cards can be published on Estates before a child page exists.
        $parent = get_page_by_path('estates', OBJECT, 'page');
        if (!$parent || $parent->post_status !== 'publish' || $parent->post_password !== '' ||
            !function_exists('vestage_legacy_estates')) return $invalid;
        $managed = get_post_meta($parent->ID,'_vestage_managed',true);
        $slots = vestage_legacy_estates($parent->ID);
        if (isset($managed[$slug]) || !isset($slots[$slug])) return $invalid;
        $title = sanitize_text_field($slots[$slug]);
    }
    if (!$title) return $invalid;
    $pdf = $attachment && get_post_mime_type($attachment)==='application/pdf';
    $file = $pdf ? get_attached_file($attachment) : false;
    $url = $pdf ? wp_get_attachment_url($attachment) : false;
    $attach = $file && is_file($file) && is_readable($file) && filesize($file)<=8*1024*1024;
    $follow_up = !$attach && !$url;

    $rate = 'vestage_brochure_'.hash('sha256', strtolower($email).'|'.$slug);
    $limit = 'vestage_brochure_limit_'.hash('sha256', strtolower($email));
    $count = (int)get_transient($limit);
    if (get_transient($rate) || $count>=5) {
        return new WP_Error('wait','Please wait before retrying.',array('status'=>429));
    }
    set_transient($rate,1,60);
    set_transient($limit,$count+1,60);
    $parts = array_pad(preg_split('/\s+/u',$name,2),2,'');
    $request_id = wp_generate_uuid4();
    $table = vestage_entries_table();
    $stored = $wpdb->insert($table, vestage_attribution($input)+array(
        'kind'=>'Brochure request','request_id'=>$request_id,'fingerprint'=>hash('sha256',$request_id),
        'received'=>current_time('mysql',true),'first_name'=>$parts[0],'last_name'=>$parts[1],
        'email'=>$email,'phone'=>'','estate'=>$title,'message'=>$follow_up ? 'Brochure requested. No PDF available. Follow up with the visitor.' : 'Requested the estate brochure.',
    ));
    if (!$stored) {
        delete_transient($rate);
        return new WP_Error('storage','Unable to save request.',array('status'=>503));
    }
    $id = (int)$wpdb->insert_id;
    if ($follow_up) {
        vestage_sync_entry($id);
        vestage_queue_notifications($id);
        return new WP_REST_Response(array('sent'=>false,'followUp'=>true),201);
    }
    $body = "Hello $name,\n\nThank you for your interest in $title.\n\n";
    $body .= $attach ? 'Your estate brochure is attached.' : "Download your estate brochure here:\n$url";
    $body .= "\n\nFor pricing or a site visit, contact our team at info@vestagelimited.com.\n\nVestage Limited";
    try {
        $sent = wp_mail($email, "$title brochure | Vestage Limited", $body,
            array('Content-Type: text/plain; charset=UTF-8'), $attach ? array($file) : array());
    } catch (Throwable $e) {
        $sent = false;
    }
    $wpdb->update($table,array('message'=>$sent ? 'Brochure request accepted by WordPress mail.' :
        'Brochure email failed. Follow up with the visitor.'),array('id'=>$id));
    vestage_sync_entry($id);
    if (!$sent) {
        delete_transient($rate);
        return new WP_Error('mail','Unable to send brochure.',array('status'=>503));
    }
    return new WP_REST_Response(array('sent'=>true),201);
}
