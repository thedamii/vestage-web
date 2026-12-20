<?php
defined('ABSPATH') || exit;

function vestage_enquiry_contact($data) {
    $contact = new Groundhogg\Contact($data['email']);
    if (!$contact->exists()) {
        $contact->create(array(
            'email' => $data['email'], 'first_name' => $data['first_name'], 'last_name' => $data['last_name'],
            'optin_status' => Groundhogg\Preferences::UNCONFIRMED,
        ));
    }
    if (!$contact->exists()) {
        return false;
    }
    return $contact;
}

// Never pass arbitrary visitor input into Groundhogg. Tag names can trigger funnels.
function vestage_interest_tag($estate) {
    $estate = trim($estate);
    if ($estate === '' || strcasecmp($estate, 'General enquiry') === 0) return 'General enquiry';
    static $names = null;
    if ($names === null) {
        $names = [];
        $parent = get_page_by_path('estates', OBJECT, 'page');
        if ($parent) {
            $names = function_exists('vestage_legacy_estates') ? array_values(vestage_legacy_estates($parent->ID)) : [];
            foreach (get_posts(['post_type'=>'page', 'post_parent'=>$parent->ID, 'post_status'=>'publish',
                'posts_per_page'=>-1, 'has_password'=>false]) as $page) {
                $names[] = $page->post_title;
            }
        }
    }
    foreach ($names as $name) {
        $name = sanitize_text_field($name);
        if (strcasecmp($name, $estate) !== 0) continue;
        // Numeric strings can be interpreted as tag IDs. Never grant the newsletter tag here.
        $slug = sanitize_title($name);
        if (!$slug || is_numeric($name) || $slug === sanitize_title(VESTAGE_NEWSLETTER_TAG)) return '';
        return $name;
    }
    return '';
}

function vestage_apply_interest($contact, $tag) {
    // An array preserves commas within a single estate title.
    return $contact->has_tag([$tag]) || $contact->apply_tag([$tag]);
}

function vestage_entry_tabs($view) {
    $base = admin_url('admin.php?page=vestage-entries');
    echo '<nav class="ve-tabs" aria-label="Form entries">';
    foreach (['all'=>'All entries','messages'=>'Messages','tags'=>'Groundhogg tags'] as $key=>$label) {
        $url = $key === 'all' ? $base : add_query_arg('view',$key,$base);
        echo '<a href="'.esc_url($url).'"'.($key === $view ? ' aria-current="page"' : '').'>'.esc_html($label).'</a>';
    }
    echo '</nav>';
}

// Reconcile saved interests without replaying the original notes, notifications or sync hooks.
function vestage_tag_batch($cursor) {
    global $wpdb;
    $table = vestage_entries_table();
    $rows = $wpdb->get_results($wpdb->prepare("SELECT id,first_name,last_name,email,estate FROM $table
        WHERE id > %d ORDER BY id ASC LIMIT 51", $cursor), ARRAY_A);
    if (!is_array($rows) || $wpdb->last_error) wp_die('Could not read enquiries.');
    $result = ['cursor'=>0,'added'=>0,'existing'=>0,'skipped'=>[],'failed'=>[]];
    foreach (array_slice($rows,0,50) as $row) {
        $id = (int)$row['id'];
        try {
            $tag = vestage_interest_tag($row['estate']);
            if (!$tag || !is_email($row['email'])) {
                $result['skipped'][] = $id;
                continue;
            }
            $contact = vestage_enquiry_contact($row);
            if (!$contact) $result['failed'][] = $id;
            elseif ($contact->has_tag([$tag])) $result['existing']++;
            elseif ($contact->apply_tag([$tag])) $result['added']++;
            else $result['failed'][] = $id;
        } catch (Throwable $error) {
            $result['failed'][] = $id;
        }
    }
    if (count($rows)>50) $result['cursor']=(int)$rows[49]['id'];
    return $result;
}

function vestage_interest_screen($base) {
    $url = add_query_arg('view','tags',$base);
    $ready = class_exists('Groundhogg\Contact');
    $result = null;
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        if (!current_user_can('manage_options') || !$ready) wp_die('Tagging unavailable.');
        check_admin_referer('vestage_tag_entries');
        $result = vestage_tag_batch(absint($_POST['cursor'] ?? 0));
    }
    ?>
    <div class="wrap ve">
        <h1>Form Entries</h1>
        <?php vestage_entry_tabs('tags'); ?>
        <section class="ve-inbox ve-tag-panel">
            <h2>Groundhogg tags</h2>
            <p>New contact and brochure requests use the selected estate name. Unassigned enquiries use <strong>General enquiry</strong>. Confirmed newsletter subscribers keep <strong>Vestage Newsletter</strong>.</p>
            <p>Process up to 50 saved entries at a time. Missing contacts are created unconfirmed. This does not replay notes, send receipts or change subscription preferences.</p>
            <p><strong>Review your Groundhogg automations first.</strong> Adding a tag can trigger an existing funnel. Record any skipped or failed entry IDs before continuing.</p>
            <?php if ($result) : ?>
                <p role="status"><?php echo $result['cursor'] ? 'Batch processed.' : 'Last batch processed.'; ?>
                Added <?php echo (int)$result['added']; ?> · Already tagged <?php echo (int)$result['existing']; ?></p>
                <?php foreach (['skipped'=>'Check estate name or email','failed'=>'Check Groundhogg and run again'] as $key=>$hint) :
                    if ($result[$key]) echo '<p>'.esc_html($hint).' — entries '.esc_html(implode(', ',$result[$key])).'</p>';
                endforeach; ?>
            <?php endif; ?>
            <?php if ($ready) : ?>
                <form method="post" action="<?php echo esc_url($url); ?>">
                    <?php wp_nonce_field('vestage_tag_entries'); ?>
                    <input type="hidden" name="cursor" value="<?php echo (int)($result['cursor'] ?? 0); ?>">
                    <button class="ve-btn ve-primary"><?php echo !empty($result['cursor']) ? 'Process next 50' : 'Apply tags to saved entries'; ?></button>
                </form>
            <?php else : ?><p>Activate Groundhogg before processing entries.</p><?php endif; ?>
        </section>
    </div>
    <?php
}
