<?php
defined('ABSPATH') || exit;

function vestage_entries_table() {
    global $wpdb;
    return $wpdb->prefix . 'vestage_contact_entries';
}

// Also runs on upgrades where WordPress doesn't fire the activation hook.
add_action('init', function () {
    if (get_option('vestage_entries_schema') === '2') return;
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    $table = vestage_entries_table();
    dbDelta("CREATE TABLE $table (
        id bigint unsigned NOT NULL AUTO_INCREMENT,
        request_id char(36) NOT NULL,
        fingerprint char(64) NOT NULL,
        received datetime NOT NULL,
        first_name varchar(320) NOT NULL,
        last_name varchar(320) NOT NULL,
        email varchar(254) NOT NULL,
        phone varchar(40) NOT NULL,
        estate text NOT NULL,
        traffic_source varchar(160) NOT NULL DEFAULT '',
        marketing_campaign varchar(160) NOT NULL DEFAULT '',
        attribution text NULL,
        kind varchar(40) NOT NULL DEFAULT 'Property enquiry',
        message text NOT NULL,
        sync_status varchar(16) NOT NULL DEFAULT 'pending',
        attempted datetime DEFAULT NULL,
        PRIMARY KEY  (id),
        UNIQUE KEY request_id (request_id)
    ) " . $wpdb->get_charset_collate() . ";");
    if ($wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $wpdb->esc_like($table))) === $table) {
        update_option('vestage_entries_schema', '2', false);
    }
});

function vestage_sync_entry($id) {
    global $wpdb;
    $table = vestage_entries_table();
    // Claim once. Allow recovery of an interrupted worker after ten minutes.
    if (!$wpdb->query($wpdb->prepare("UPDATE $table SET sync_status='sending', attempted=UTC_TIMESTAMP()
        WHERE id=%d AND (sync_status IN ('pending','failed') OR
        (sync_status='sending' AND attempted < UTC_TIMESTAMP() - INTERVAL 10 MINUTE))", $id))) return;
    $entry = $wpdb->get_row($wpdb->prepare("SELECT * FROM $table WHERE id=%d", $id), ARRAY_A);
    try {
        $result = vestage_send_note($entry);
    } catch (Throwable $error) {
        $result = false;
    }
    $wpdb->update($table, array('sync_status' => $result ? 'synced' : 'failed'), array('id' => $id));
    if ($result) do_action('vestage_contact_received', $result[0], $result[1]);
}

add_action('admin_menu', function () {
    $screen = add_menu_page('Form Entries', 'Form Entries', 'manage_options', 'vestage-entries',
        'vestage_entries_screen', 'dashicons-feedback');
    add_action('admin_enqueue_scripts', function ($hook) use ($screen) {
        if ($hook === $screen) {
            wp_enqueue_style('vestage-entries', plugins_url('entries.css', __FILE__), array('dashicons'), '2.6.0');
        }
    });
});

function vestage_entries_filter() {
    global $wpdb;
    $where = '1=1';
    if (($_GET['view'] ?? '') === 'messages') {
        $where .= " AND kind <> 'Brochure request' AND TRIM(message) <> ''";
    }
    $search = sanitize_text_field(wp_unslash($_GET['s'] ?? ''));
    if ($search !== '') {
        $where .= $wpdb->prepare(" AND CONCAT_WS(' ', first_name,last_name,email,phone,estate,message,kind,traffic_source,marketing_campaign) LIKE %s",
            '%' . $wpdb->esc_like($search) . '%');
    }
    foreach (array('estate','sync_status') as $key) {
        $value = sanitize_text_field(wp_unslash($_GET[$key] ?? ''));
        if ($value !== '') $where .= $wpdb->prepare(" AND $key=%s", $value);
    }
    return $where;
}

add_action('admin_post_vestage_retry_entry', function () {
    if (!current_user_can('manage_options')) wp_die('Access denied.');
    $id = absint($_POST['entry'] ?? 0);
    check_admin_referer('vestage_retry_' . $id);
    vestage_sync_entry($id);
    wp_safe_redirect(wp_get_referer() ?: admin_url('admin.php?page=vestage-entries'));
    exit;
});

function vestage_csv_value($value) {
    return preg_match('/^[\s\x{FEFF}]*[=+@-]/u', $value) ? "'" . $value : $value;
}

add_action('admin_post_vestage_export_entries', function () {
    if (!current_user_can('manage_options')) wp_die('Access denied.');
    check_admin_referer('vestage_export_entries');
    global $wpdb;
    $table = vestage_entries_table();
    $where = vestage_entries_filter();
    nocache_headers();
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="vestage-enquiries-' . gmdate('Y-m-d') . '.csv"');
    $out = fopen('php://output', 'w');
    fputcsv($out, array('ID','Received (UTC)','First name','Last name','Email','Phone','Estate','Message','Groundhogg','Enquiry type','Source','Campaign','Attribution'), ',', '"', '');
    $before = '';
    do {
        $rows = $wpdb->get_results("SELECT id,received,first_name,last_name,email,phone,estate,message,sync_status,kind,traffic_source,marketing_campaign,attribution
            FROM $table WHERE $where $before ORDER BY id DESC LIMIT 250", ARRAY_A);
        foreach ($rows as $row) {
            fputcsv($out, array_map('vestage_csv_value', $row), ',', '"', '');
            $before = ' AND id < ' . (int) $row['id'];
        }
    } while (count($rows) === 250);
    fclose($out);
    exit;
});

function vestage_entries_screen() {
    if (!current_user_can('manage_options')) wp_die('Access denied.');
    global $wpdb;
    $table = vestage_entries_table();
    $view = in_array($_GET['view'] ?? '', ['messages','tags'], true) ? $_GET['view'] : 'all';
    $base = admin_url('admin.php?page=vestage-entries');
    if ($view === 'tags') {
        vestage_interest_screen($base);
        return;
    }
    $page = max(1, absint($_GET['paged'] ?? 1));
    $where = vestage_entries_filter();
    $totals = $wpdb->get_row("SELECT COUNT(*) AS total,
        SUM(sync_status='synced') AS synced, SUM(sync_status='failed') AS failed,
        SUM(sync_status IN ('pending','sending')) AS waiting
        FROM $table WHERE $where", ARRAY_A);
    if (!$totals) wp_die('Unable to load form entries. Check the Vestage database table.');
    $total = (int) $totals['total'];
    $pages = max(1, (int) ceil($total / 25));
    $page = min($page, $pages);
    $offset = 25 * ($page - 1);
    $rows = $wpdb->get_results("SELECT * FROM $table WHERE $where ORDER BY id DESC LIMIT 25 OFFSET $offset", ARRAY_A);
    $filters = array();
    foreach (array('s','estate','sync_status') as $key) {
        $filters[$key] = sanitize_text_field(wp_unslash($_GET[$key] ?? ''));
    }
    if ($view === 'messages') $filters['view'] = 'messages';
    $export = add_query_arg(array_map('rawurlencode', $filters), admin_url('admin-post.php?action=vestage_export_entries'));
    if ($view === 'messages') $base = add_query_arg('view','messages',$base);
    $estates = $wpdb->get_col("SELECT DISTINCT estate FROM $table ORDER BY estate");
    $stats = array('total'=>array('Enquiries','email-alt'), 'synced'=>array('Synced','yes-alt'),
        'waiting'=>array('In progress','clock'), 'failed'=>array('Failed syncs','warning'));
    ?>
    <div class="wrap ve">
        <header class="ve-heading">
            <div>
                <span class="ve-kicker">Vestage Limited &nbsp; / &nbsp; Contact Us</span>
                <h1>Form Entries</h1>
                <p>Review property enquiries and track Groundhogg syncs.</p>
            </div>
            <div class="ve-actions">
                <a class="ve-btn" href="<?php echo esc_url(admin_url('admin.php?page=vestage-report')); ?>">
                    <span class="dashicons dashicons-chart-bar" aria-hidden="true"></span>Lead reporting
                </a>
                <a class="ve-btn" href="<?php echo esc_url(admin_url('admin.php?page=vestage-mail')); ?>">
                    <span class="dashicons dashicons-admin-settings" aria-hidden="true"></span>Email settings
                </a>
                <a class="ve-btn ve-primary" href="<?php echo esc_url(wp_nonce_url($export, 'vestage_export_entries')); ?>">
                    <span class="dashicons dashicons-download" aria-hidden="true"></span>Export CSV
                </a>
            </div>
        </header>
        <?php vestage_entry_tabs($view); ?>
        <div class="ve-stats"  aria-label="Summary of matching enquiries">
            <?php foreach ($stats as $key => $stat) : ?>
                <div class="ve-stat ve-<?php echo esc_attr($key); ?>">
                    <span class="dashicons dashicons-<?php echo esc_attr($stat[1]); ?>" aria-hidden="true"></span>
                    <span><?php echo esc_html($stat[0]); ?></span>
                    <strong><?php echo esc_html(number_format_i18n((int) $totals[$key])); ?></strong>
                </div>
            <?php endforeach; ?>
        </div>
        <section class="ve-inbox" aria-label="Enquiries">
            <form method="get" class="ve-tools">
                <input type="hidden" name="page" value="vestage-entries">
                <?php if ($view === 'messages') : ?><input type="hidden" name="view" value="messages"><?php endif; ?>
                <label class="ve-search">
                    <span class="dashicons dashicons-search" aria-hidden="true"></span>
                    <input type="search" name="s" aria-label="Search enquiries" placeholder="Search name, email, phone or message" value="<?php echo esc_attr($filters['s']); ?>">
                </label>
                <?php foreach (array('estate'=>$estates, 'sync_status'=>array('pending','sending','failed','synced')) as $name=>$values) :
                    $label = $name === 'estate' ? 'All estates' : 'All sync statuses'; ?>
                    <select name="<?php echo esc_attr($name); ?>" aria-label="<?php echo esc_attr($label); ?>">
                        <option value=""><?php echo esc_html($label); ?></option>
                        <?php foreach ($values as $value) : ?>
                            <option value="<?php echo esc_attr($value); ?>" <?php selected($filters[$name], $value); ?>><?php echo esc_html(ucfirst($value)); ?></option>
                        <?php endforeach; ?>
                    </select>
                <?php endforeach; ?>
                <button class="ve-btn ve-primary">Filter</button>
                <?php if (array_filter(array_diff_key($filters,['view'=>true]), 'strlen')) : ?><a href="<?php echo esc_url($base); ?>">Clear</a><?php endif; ?>
            </form>
            <div class="ve-line ve-labels" aria-hidden="true">
                <span>Contact</span><span>Estate</span><span>Received (UTC)</span><span>Groundhogg</span><span></span>
            </div>
            <?php foreach ($rows as $row) :
                $id = (int) $row['id'];
                $name = trim($row['first_name'] . ' ' . $row['last_name']);
                $time = strtotime($row['received'] . ' UTC');
                $status = $row['sync_status'];
                $retry = $status !== 'synced' && ($status !== 'sending' || strtotime($row['attempted'].' UTC') < time()-600);
                ?>
                <details class="ve-entry" <?php echo $view === 'messages' ? 'open' : 'name="vestage-enquiries"'; ?>>
                    <summary class="ve-line">
                        <span class="ve-person">
                            <span class="ve-icon dashicons dashicons-admin-users" aria-hidden="true"></span>
                            <span><strong><?php echo esc_html($name); ?></strong><small><?php echo esc_html($row['email']); ?></small></span>
                        </span>
                        <span class="ve-estate"><?php echo esc_html($row['estate']); ?></span>
                        <time datetime="<?php echo esc_attr(gmdate('c', $time)); ?>"><?php echo esc_html(gmdate('j M Y', $time)); ?><small><?php echo esc_html(gmdate('H:i', $time)); ?> UTC</small></time>
                        <span class="ve-badge ve-<?php echo esc_attr($status); ?>"><?php echo esc_html(ucfirst($status)); ?></span>
                        <span class="dashicons dashicons-arrow-down-alt2" aria-hidden="true"></span>
                    </summary>
                    <div class="ve-detail">
                        <div>
                            <strong><?php echo esc_html($row['kind']); ?> &middot; #<?php echo $id; ?></strong>
                            <p><?php echo nl2br(esc_html($row['message'] !== '' ? $row['message'] : 'No message provided.')); ?></p>
                            <small><?php echo nl2br(esc_html(rawurldecode($row['attribution'] ?? ''))); ?></small>
                        </div>
                        <div class="ve-actions">
                            <a class="ve-btn" href="<?php echo esc_url('tel:'.preg_replace('/[^+0-9]/', '', $row['phone'])); ?>">
                                <span class="dashicons dashicons-phone" aria-hidden="true"></span><?php echo esc_html($row['phone']); ?>
                            </a>
                            <a class="ve-btn" href="<?php echo esc_url('mailto:'.$row['email']); ?>">Reply by email</a>
                            <?php if ($retry) : ?>
                                <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
                                    <?php wp_nonce_field('vestage_retry_' . $id); ?>
                                    <input type="hidden" name="action" value="vestage_retry_entry">
                                    <input type="hidden" name="entry" value="<?php echo $id; ?>">
                                    <button class="ve-btn ve-primary">Retry sync</button>
                                </form>
                            <?php endif; ?>
                        </div>
                    </div>
                </details>
            <?php endforeach; ?>
            <?php if (!$rows) : ?>
                <div class="ve-empty">
                    <span class="dashicons dashicons-email-alt" aria-hidden="true"></span>
                    <h2><?php echo $view === 'messages' ? 'No matching messages' : (array_filter($filters, 'strlen') ? 'No matching enquiries' : 'No enquiries yet'); ?></h2>
                    <p><?php echo array_filter($filters, 'strlen') ? 'Try a different search or clear the filters.' : 'New Contact Us submissions will appear here.'; ?></p>
                </div>
            <?php else : ?>
                <div class="ve-pagination">
                    <span><?php echo ($offset + 1) . '–' . ($offset + count($rows)) . ' of ' . $total; ?> enquiries</span>
                    <div class="ve-actions">
                        <?php if ($page > 1) : ?><a class="ve-btn" href="<?php echo esc_url(add_query_arg('paged', $page - 1)); ?>">← Newer</a><?php endif; ?>
                        <?php if ($page < $pages) : ?><a class="ve-btn" href="<?php echo esc_url(add_query_arg('paged', $page + 1)); ?>">Older →</a><?php endif; ?>
                    </div>
                </div>
            <?php endif; ?>
        </section>
    </div>
    <?php
}
