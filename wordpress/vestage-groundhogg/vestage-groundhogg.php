<?php
/**
 * Plugin Name: Vestage Contact for Groundhogg
 * Description: Handles Vestage Contact Us enquiries and confirmed newsletter subscriptions.
 * Version: 2.6.0
 * Author: Michael Balogun
 * Author URI: https://www.linkedin.com/in/thedamii/
 */
defined('ABSPATH') || exit;
require_once __DIR__ . '/entries.php';
require_once __DIR__ . '/interest-tags.php';
require_once __DIR__ . '/reporting.php';
require_once __DIR__ . '/brochure.php';
require_once __DIR__ . '/notifications.php';

require_once __DIR__ . '/newsletter.php';

function vestage_lead_authorized($request) {
    return defined('VESTAGE_LEAD_KEY') && strlen(VESTAGE_LEAD_KEY) >= 32 &&
        hash_equals('Bearer ' . VESTAGE_LEAD_KEY, (string) $request->get_header('authorization'));
}

add_action('rest_api_init', function () {
    foreach (array('/brochure'=>'vestage_email_brochure', '/contact'=>'vestage_save_contact', '/newsletter'=>'vestage_newsletter_request') as $route => $callback) {
        register_rest_route('vestage/v1', $route, array(
            'methods' => 'POST',
            'permission_callback' => 'vestage_lead_authorized',
            'callback' => $callback,
        ));
    }
});

function vestage_save_contact($request) {
    global $wpdb;
    $input = $request->get_json_params();
    $invalid = new WP_Error('invalid', 'Invalid enquiry.', array('status' => 400));
    foreach (array('first'=>320, 'last'=>320, 'email'=>254, 'phone'=>40, 'estate'=>800, 'message'=>8000, 'requestId'=>36) as $name => $limit) {
        if (!isset($input[$name]) || !is_string($input[$name]) || strlen($input[$name]) > $limit) {
            return $invalid;
        }
        $data[$name] = $name === 'message' ? sanitize_textarea_field($input[$name]) : sanitize_text_field($input[$name]);
        if ($name !== 'message' && $data[$name] === '') {
            return $invalid;
        }
    }
    if (!is_email($data['email']) || !wp_is_uuid($data['requestId'], 4)) {
        return $invalid;
    }

    $table = vestage_entries_table();
    $fingerprint = hash('sha256', wp_json_encode($data));
    $prior = $wpdb->get_var($wpdb->prepare("SELECT fingerprint FROM $table WHERE request_id=%s", $data['requestId']));
    if ($prior) {
        return hash_equals($prior, $fingerprint) ? array('saved' => true) : $invalid;
    }
    $rate = 'vestage_rate_' . hash('sha256', strtolower($data['email']));
    if (get_transient($rate)) {
        return new WP_Error('wait', 'Please wait before retrying.', array('status' => 429));
    }

    $kind=$input['kind'] ?? 'Property enquiry';
    if(!in_array($kind,array('Property enquiry','General enquiry','Payment options','Site inspection'),true)) return $invalid;
    $stored = $wpdb->insert($table, vestage_attribution($input)+array(
        'kind'=>$kind,
        'request_id' => $data['requestId'], 'fingerprint' => $fingerprint,
        'received' => current_time('mysql', true), 'first_name' => $data['first'],
        'last_name' => $data['last'], 'email' => $data['email'], 'phone' => $data['phone'],
        'estate' => $data['estate'], 'message' => $data['message'],
    ));
    if (!$stored) {
        return new WP_Error('storage', 'Could not store enquiry.', array('status' => 503));
    }
    $id = (int) $wpdb->insert_id;
    set_transient($rate, 1, 30);
    vestage_queue_notifications($id);
    vestage_sync_entry($id);
    return new WP_REST_Response(array('saved' => true), 201);
}

function vestage_send_note($data) {
    if (!class_exists('Groundhogg\Contact')) {
        return false;
    }
    $contact = vestage_enquiry_contact($data);
    if (!$contact) return false;
    if (empty($data['campaign_slug'])) {
        $tag = vestage_interest_tag($data['estate']);
        if ($tag === '' || !vestage_apply_interest($contact, $tag)) return false;
    }
    if (!empty($data['phone']) && !$contact->get_phone_number()) {
        $contact->update_meta('primary_phone', $data['phone']);
    }
    $body = sprintf("Website enquiry — %s\n%s %s\n%s\n%s\n\n%s",
        $data['estate'], $data['first_name'], $data['last_name'], $data['email'], $data['phone'], $data['message']);
    $body.="\n".($data['kind'] ?? '')."\n".rawurldecode($data['attribution'] ?? '');
    if(!empty($data['campaign_slug'])){
        foreach(array('Campaign lead','Campaign: '.$data['campaign_slug']) as $tag){
            if(!$contact->has_tag($tag) && !$contact->apply_tag($tag)) return false;
        }
    }
    // Array input keeps visitor text out of Groundhogg's replacement-code parser.
    $note = $contact->add_note(array('content' => nl2br(esc_html($body)), 'context' => 'user', 'user_id' => 0));
    if (!$note || is_wp_error($note) || !$note->get_id()) {
        return false;
    }
    return array($contact, $note);
}
