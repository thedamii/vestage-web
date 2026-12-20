<?php
defined('ABSPATH') || exit;

const VESTAGE_NEWSLETTER_TAG = 'Vestage Newsletter';

function vestage_newsletter_allowed($contact) {
    return !$contact->exists() || in_array($contact->get_optin_status(), array(
        Groundhogg\Preferences::UNCONFIRMED, Groundhogg\Preferences::CONFIRMED,
        Groundhogg\Preferences::WEEKLY, Groundhogg\Preferences::MONTHLY,
    ), true);
}

function vestage_newsletter_request($request) {
    $input = $request->get_json_params();
    $name = is_string($input['name'] ?? null) ? sanitize_text_field($input['name']) : '';
    $email = is_string($input['email'] ?? null) ? strtolower(trim($input['email'])) : '';
    if (!$name || strlen($name) > 480 || !is_email($email) || strlen($email) > 254) {
        return new WP_Error('invalid', 'Check your name and email.', array('status'=>400));
    }
    if (!class_exists('Groundhogg\Contact')) {
        return new WP_Error('newsletter_crm_unavailable', 'Newsletter unavailable.', array('status'=>503));
    }

    // Keep responses identical for existing and suppressed contacts.
    $accepted = array('accepted'=>true);
    $rate = 'vestage_news_rate_' . hash('sha256', $email);
    if (get_transient($rate)) return $accepted;
    $contact = new Groundhogg\Contact($email);
    if (!vestage_newsletter_allowed($contact) ||
        ($contact->exists() && $contact->has_tag(VESTAGE_NEWSLETTER_TAG) &&
         $contact->get_optin_status() !== Groundhogg\Preferences::UNCONFIRMED)) return $accepted;

    $token = bin2hex(random_bytes(32));
    $key = 'vestage_news_' . hash('sha256', $token);
    if (!set_transient($key, compact('name','email'), DAY_IN_SECONDS)) {
        return new WP_Error('newsletter_storage_failed', 'Unable to save confirmation.', array('status'=>503));
    }
    $url = add_query_arg(array('action'=>'vestage_confirm_newsletter', 'token'=>$token), admin_url('admin-post.php'));
    $message = '<div style="max-width:520px;margin:auto;padding:28px;color:#0b2e26;font:16px/1.6 Arial,sans-serif;border-top:6px solid #0b2e26">
        <img src="' . esc_url(plugins_url('vestage-green.png', __FILE__)) . '" width="90" alt="Vestage Limited">
        <h1 style="font-size:24px">Confirm your newsletter subscription</h1>
        <p>Get updates about Vestage estates, available plots and tours. Open the link below and select Confirm subscription within 24 hours.</p>
        <p><a style="display:inline-block;background:#0b2e26;color:#f2eec0;padding:12px 20px;border-radius:28px" href="' . esc_url($url) . '">Review subscription</a></p>
        <p>If you did not request this, ignore this message.</p></div>';
    set_transient($rate, 1, 300);
    try {
        $sent = wp_mail($email, 'Confirm your Vestage newsletter subscription', $message, array('Content-Type: text/html; charset=UTF-8'));
    } catch (Throwable $error) {
        $sent = false;
    }
    if (!$sent) {
        delete_transient($key);
        delete_transient($rate);
        return new WP_Error('newsletter_mail_failed', 'Confirmation email unavailable.', array('status'=>503));
    }
    return $accepted;
}

function vestage_newsletter_subscribe($entry) {
    if (!class_exists('Groundhogg\Contact')) return false;
    $contact = new Groundhogg\Contact($entry['email']);
    // A contact may have opted out after the confirmation email was sent.
    if (!vestage_newsletter_allowed($contact)) return false;
    if (!$contact->exists()) {
        $names = preg_split('/\s+/', $entry['name'], 2);
        $contact->create(array('email'=>$entry['email'], 'first_name'=>$names[0], 'last_name'=>$names[1] ?? '',
            'optin_status'=>Groundhogg\Preferences::CONFIRMED));
        if (!$contact->exists()) return false;
    } elseif ($contact->get_optin_status() === Groundhogg\Preferences::UNCONFIRMED) {
        $contact->update(array('optin_status'=>Groundhogg\Preferences::CONFIRMED));
    }
    if (!vestage_newsletter_allowed($contact) || $contact->get_optin_status() === Groundhogg\Preferences::UNCONFIRMED) return false;
    if (!$contact->has_tag(VESTAGE_NEWSLETTER_TAG) && !$contact->apply_tag(VESTAGE_NEWSLETTER_TAG)) return false;
    $contact->update_meta('vestage_newsletter_confirmed_utc', current_time('mysql', true));
    return true;
}

add_action('admin_post_nopriv_vestage_confirm_newsletter', 'vestage_confirm_newsletter');
add_action('admin_post_vestage_confirm_newsletter', 'vestage_confirm_newsletter');

function vestage_confirm_newsletter() {
    nocache_headers();
    header('Referrer-Policy: no-referrer');
    $post = $_SERVER['REQUEST_METHOD'] === 'POST';
    $token = $post ? ($_POST['token'] ?? '') : ($_GET['token'] ?? '');
    $key = is_string($token) && preg_match('/^[a-f0-9]{64}$/D', $token) ? 'vestage_news_' . hash('sha256', $token) : '';
    $entry = $key ? get_transient($key) : false;
    $title = 'Vestage Limited';
    if (!$entry) wp_die('This link has expired or was already used. Request a new link on the Vestage homepage if needed.', $title, array('response'=>410));
    // A GET from a mailbox scanner must never subscribe a visitor.
    if (!$post) {
        wp_die('<h1>Vestage Limited</h1><p>Receive email updates on estates, plots and tours.</p>
            <form method="post" action="' . esc_url(admin_url('admin-post.php')) . '">
            <input type="hidden" name="action" value="vestage_confirm_newsletter">
            <input type="hidden" name="token" value="' . esc_attr($token) . '">
            <button style="background:#0b2e26;color:#f2eec0;border:none;border-radius:24px;padding:12px 20px;cursor:pointer">Confirm subscription</button></form>',
            $title, array('response'=>200));
    }
    if (!vestage_newsletter_subscribe($entry)) {
        wp_die('We could not confirm your subscription. Please contact Vestage for help.', $title, array('response'=>503));
    }
    delete_transient($key);
    wp_die('Thank you. Your Vestage newsletter subscription is confirmed.', $title, array('response'=>200));
}
