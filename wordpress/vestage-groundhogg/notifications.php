<?php
defined('ABSPATH') || exit;

function vestage_mail_settings() {
    return array_merge(array(
        'enabled' => 0, 'primary' => 'info@vestagelimited.com', 'additional' => '',
        'subject' => 'New property enquiry', 'ack' => 0,
    ), (array) get_option('vestage_notifications', array()));
}

function vestage_validate_mail($input) {
    $primary = trim((string) ($input['primary'] ?? ''));
    $extra = preg_split('/[,;\s]+/', strtolower((string) ($input['additional'] ?? '')), -1, PREG_SPLIT_NO_EMPTY);
    $subject = sanitize_text_field($input['subject'] ?? '');
    if (!is_email($primary) || array_filter($extra, function ($email) { return !is_email($email); }) || !$subject) {
        add_settings_error('vestage_notifications', 'invalid', 'Enter valid recipient addresses and a subject. Previous settings retained.');
        return vestage_mail_settings();
    }
    return array(
        'enabled' => (int) !empty($input['enabled']),
        'primary' => $primary,
        'additional' => implode(', ', array_diff(array_unique($extra), array(strtolower($primary)))),
        'subject' => $subject,
        'ack' => (int) !empty($input['ack']),
    );
}

add_action('admin_init', function () {
    register_setting('vestage_mail', 'vestage_notifications', array(
        'type' => 'array', 'sanitize_callback' => 'vestage_validate_mail',
    ));
});

add_action('admin_menu', function () {
    add_submenu_page('vestage-entries', 'Email notifications', 'Email Notifications',
        'manage_options', 'vestage-mail', 'vestage_mail_screen');
}, 20);

function vestage_mail_screen() {
    if (!current_user_can('manage_options')) wp_die('Access denied.');
    $s = vestage_mail_settings();
    ?>
    <div class="wrap">
        <h1>Contact form email notifications</h1>
        <?php settings_errors(); ?>
        <p>These settings apply to new Contact Us enquiries. Form Entries and Groundhogg continue working when email is off.</p>
        <form method="post" action="options.php">
            <?php settings_fields('vestage_mail'); ?>
            <table class="form-table" role="presentation">
                <tr><th scope="row">Staff notifications</th><td>
                    <label><input type="checkbox" name="vestage_notifications[enabled]" value="1" <?php checked($s['enabled']); ?>> Send the full enquiry to staff</label>
                </td></tr>
                <tr><th scope="row"><label for="vestage-primary">Recipient email</label></th><td>
                    <input required type="email" class="regular-text" id="vestage-primary" name="vestage_notifications[primary]" value="<?php echo esc_attr($s['primary']); ?>">
                    <p class="description">This address also receives replies to visitor acknowledgements.</p>
                </td></tr>
                <tr><th scope="row"><label for="vestage-extra">Additional recipients</label></th><td>
                    <textarea rows="3" class="large-text" id="vestage-extra" name="vestage_notifications[additional]"><?php echo esc_textarea($s['additional']); ?></textarea>
                    <p class="description">Separate addresses with commas or line breaks. Each recipient receives a separate copy.</p>
                </td></tr>
                <tr><th scope="row"><label for="vestage-subject">Staff email subject</label></th><td>
                    <input required type="text" class="regular-text" id="vestage-subject" name="vestage_notifications[subject]" value="<?php echo esc_attr($s['subject']); ?>">
                </td></tr>
                <tr><th scope="row">Reply-To for staff</th><td>Visitor’s submitted email address</td></tr>
                <tr><th scope="row">Visitor acknowledgement</th><td>
                    <label><input type="checkbox" name="vestage_notifications[ack]" value="1" <?php checked($s['ack']); ?>> Send a separate receipt to the visitor</label>
                    <p class="description">The receipt includes a reference number and does not repeat the visitor’s personal details or message.</p>
                </td></tr>
            </table>
            <?php submit_button(); ?>
        </form>
    </div>
    <?php
}

function vestage_email_html($id, $heading, $content) {
    $logo = esc_url(plugins_url('vestage-green.png', __FILE__));
    return '<div style="background:#f4f6f5;padding:24px 10px;font:16px/1.6 Arial,sans-serif;color:#0b2e26">
        <div style="max-width:580px;margin:auto;background:white;border-top:6px solid #0b2e26;padding:28px">
        <img src="' . $logo . '" alt="Vestage Limited" width="90">
        <h1 style="font-size:24px;line-height:1.3">' . esc_html($heading) . '</h1>
        <p style="font-size:13px;background:#f2eec0;padding:8px 12px">Enquiry #' . (int) $id . '</p>'
        . $content . '<p style="border-top:1px solid #ddd;padding-top:16px;font-size:13px">Vestage Limited</p></div></div>';
}

function vestage_mail_copy($id, $to, $subject, $body, $reply) {
    try {
        $ok = wp_mail($to, $subject, $body, array('Content-Type: text/html; charset=UTF-8', 'Reply-To: ' . $reply));
    } catch (Throwable $error) {
        $ok = false;
    }
    if (!$ok) error_log('Vestage email handoff failed for enquiry #' . (int) $id);
}

function vestage_queue_notifications($id) {
    $s = vestage_mail_settings();
    if (!$s['enabled'] && !$s['ack']) return;
    // Keep personal details out of the cron option. Queue only on the original insert.
    $args = array($id, $s['enabled'], $s['ack']);
    try {
        if (!wp_schedule_single_event(time(), 'vestage_mail_entry', $args)) {
            vestage_mail_entry(...$args);
        }
    } catch (Throwable $error) {
        error_log('Vestage notification scheduling failed for enquiry #' . (int) $id);
    }
}

add_action('vestage_mail_entry', 'vestage_mail_entry', 10, 3);
function vestage_mail_entry($id, $staff, $ack) {
    global $wpdb;
    $s = vestage_mail_settings();
    $table = vestage_entries_table();
    $row = $wpdb->get_row($wpdb->prepare("SELECT * FROM $table WHERE id=%d", $id), ARRAY_A);
    if (!$row || !is_email($row['email'])) return;

    if ($staff && $s['enabled']) {
        $content = '';
        foreach (array(
            'Name' => $row['first_name'] . ' ' . $row['last_name'],
            'Email' => $row['email'], 'Phone' => $row['phone'], 'Estate' => $row['estate'], 'Enquiry type'=>$row['kind'] ?? 'Property enquiry',
            'Message' => $row['message'] !== '' ? $row['message'] : 'No message provided',
            'Received (UTC)' => $row['received'],
        ) as $label => $value) {
            $content .= '<p style="overflow-wrap:anywhere"><strong>' . esc_html($label) . '</strong><br>' . nl2br(esc_html($value)) . '</p>';
        }
        $body = vestage_email_html($id, 'New property enquiry', $content);
        $recipients = array_merge(array($s['primary']), array_filter(explode(', ', $s['additional'])));
        foreach ($recipients as $recipient) {
            vestage_mail_copy($id, $recipient, $s['subject'], $body, $row['email']);
        }
    }
    if ($ack && $s['ack']) {
        $body = vestage_email_html($id, 'Thank you for contacting Vestage',
            '<p>We’ve received your enquiry. Our property team will be in touch.</p>
            <p>To add a question or arrange an estate visit, reply to this email and include your reference number.</p>');
        vestage_mail_copy($id, $row['email'], 'Vestage Limited — We received your enquiry', $body, $s['primary']);
    }
}
