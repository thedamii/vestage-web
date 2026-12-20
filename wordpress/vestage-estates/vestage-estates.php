<?php
/**
 * Plugin Name: Vestage Estates Manager
 * Description: Manage listing pages from the Estates editor and expose published cards to Vestage.
 * Version: 1.8.0
 * Author: Michael Balogun
 * Author URI: https://www.linkedin.com/in/thedamii/
 */
defined('ABSPATH') || exit;
require_once __DIR__.'/site.php';

function vestage_portfolio_id() {
    static $id;
    if (!isset($id)) {
        $page = get_page_by_path('estates', OBJECT, 'page');
        $id = $page ? (int) $page->ID : 0;
    }
    return $id;
}

function vestage_listing_groups() {
    return json_decode(file_get_contents(__DIR__ . '/listing-fields.json'), true);
}

add_action('acf/init', function () {
    $parent = vestage_portfolio_id();
    if (!$parent) return;
    foreach (vestage_listing_groups() as $group) {
        $group['location'][0][0]['value'] = (string) $parent;
        // Respect the site's previously imported field definitions.
        if (!acf_get_field_group($group['key'])) acf_add_local_field_group($group);
    }
});

function vestage_legacy_estates($parent) {
    $presets = array('amber-hills'=>'Amber Hills Asoroko Extension', 'everstead-estate-ii'=>'Everstead Estate II',
        'palm-court'=>'Palm Court', 'arbour-walk'=>'Arbour Walk', 'the-grove'=>'The Grove');
    $slots = array();
    $number = 0;
    foreach ($presets as $slug => $title) {
        $prefix = 'estate_' . (++$number) . '_';
        $id = get_post_meta($parent, $prefix . 'slug', true) ?: $slug;
        $slots[$id] = get_post_meta($parent, $prefix . 'title', true) ?: $title;
    }
    return $slots;
}

add_action('add_meta_boxes_page', function ($post) {
    if ($post->ID === vestage_portfolio_id()) {
        add_meta_box('vestage-estate-manager', 'Estate pages', 'vestage_estate_editor', 'page', 'normal', 'high');
    }
});

function vestage_estate_editor($parent) {
    if (!function_exists('acf_add_local_field_group')) {
        echo '<p>Activate Advanced Custom Fields to edit estate details.</p>';
        return;
    }
    $slots = vestage_legacy_estates($parent->ID);
    $children = get_posts(array('post_type'=>'page', 'post_parent'=>$parent->ID, 'posts_per_page'=>-1,
        'post_status'=>array('publish','draft','pending','future','private'), 'orderby'=>'ID', 'order'=>'ASC'));
    echo '<p>Each listing opens in a new tab. Use the title for the estate name and paragraph blocks for its overview. Publish to show changes. Card fields override the original numbered fields.</p>';
    foreach ($children as $child) {
        unset($slots[$child->post_name]);
        if (!current_user_can('edit_post', $child->ID)) continue;
        echo '<p><a class="button" target="_blank" rel="noopener" href="' . esc_url(get_edit_post_link($child->ID, 'raw')) . '">Edit ' .
            esc_html($child->post_title ?: 'Untitled estate') . '</a> ' . esc_html($child->post_status) . '</p>';
    }
    if (!current_user_can('edit_pages')) return;
    foreach ($slots + array(''=>'Add new estate') as $slug => $title) {
        $url = add_query_arg(array('action'=>'vestage_new_listing','slot'=>$slug), admin_url('admin-post.php'));
        echo '<p><a target="_blank" rel="noopener" class="button ' . ($slug ? '' : 'button-primary') . '" href="' .
            esc_url(wp_nonce_url($url, 'vestage_new_listing_' . $slug)) . '">' .
            esc_html($slug ? 'Edit ' . $title : $title) . '</a></p>';
    }
}

add_action('admin_post_vestage_new_listing', function () {
    $parent = vestage_portfolio_id();
    $slug = sanitize_title(wp_unslash($_GET['slot'] ?? ''));
    check_admin_referer('vestage_new_listing_' . $slug);
    if (!$parent || !current_user_can('edit_pages') || !current_user_can('edit_post', $parent)) wp_die('Access denied.');
    $slots = vestage_legacy_estates($parent);
    if ($slug && !isset($slots[$slug])) wp_die('Unknown estate.');
    $existing = $slug ? get_page_by_path('estates/' . $slug, OBJECT, 'page') : null;
    $id = $existing ? $existing->ID : wp_insert_post(wp_slash(array(
        'post_type'=>'page', 'post_parent'=>$parent, 'post_status'=>'draft',
        'post_title'=>$slots[$slug] ?? '', 'post_name'=>$slug,
        'post_content'=>$slug ? '' : '<!-- wp:paragraph --><p></p><!-- /wp:paragraph -->',
    )), true);
    if (!$id || is_wp_error($id) || !current_user_can('edit_post', $id)) wp_die('Unable to open estate.');
    wp_safe_redirect(get_edit_post_link($id, 'raw'));
    exit;
});

// Only card data travels with the navigation. The selected page supplies the detail fields.
add_action('rest_api_init', function () {
    register_rest_field('page', 'vestage_listings', array('get_callback'=>function ($page) {
        $parent = vestage_portfolio_id();
        if (!$parent || (int) ($page['id'] ?? 0) !== $parent) return array();
        $fields = vestage_listing_groups()[0]['fields'];
        $listings = array();
        // A previously managed child must never reappear from a numbered fallback.
        $managed=get_post_meta($parent,'_vestage_managed',true);
        $managed=is_array($managed)?$managed:array();
        foreach (get_posts(array('post_type'=>'page', 'post_parent'=>$parent, 'post_status'=>'publish',
            'has_password'=>false, 'posts_per_page'=>-1, 'orderby'=>'ID', 'order'=>'ASC')) as $child) {
            if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $child->post_name)) continue;
            $card = array('slug'=>$child->post_name, 'title'=>$child->post_title);
            foreach ($fields as $field) {
                $value = get_post_meta($child->ID, $field['name'], true);
                $card[substr($field['name'], 8)] = $field['type'] === 'image' ? absint($value) : $value;
            }
            $managed[$child->post_name]=true;
            if (get_post_meta($child->ID,'detail_visibility',true)==='archived' || $card['availability']==='archived') continue;
            $status=get_post_meta($child->ID,'detail_sales_status',true);
            if ($status) { $card['availability']=$status; $card['status']=''; }
            if (!$card['summary']) {
                $overview=get_post_meta($child->ID,'detail_overview',true) ?: $child->post_content;
                $card['summary']=wp_trim_words(wp_strip_all_tags(strip_shortcodes($overview)),32);
            }
            if (!$card['image']) $card['image']=absint(get_post_meta($child->ID,'detail_hero_image',true)) ?: get_post_thumbnail_id($child);
            $card['price']=get_post_meta($child->ID,'detail_price',true);
            $listings[$child->post_name] = $card;
        }
        foreach (vestage_legacy_estates($parent) as $slug=>$title) {
            if (isset($listings[$slug])) continue;
            $existing=get_page_by_path('estates/'.$slug,OBJECT,'page');
            if ($existing || isset($managed[$slug])) $listings[$slug]=array('slug'=>$slug,'hidden'=>true);
        }
        return array_values($listings);
    }));
});

function vestage_mark_managed($id,$post){
    $parent=vestage_portfolio_id();
    if(!$parent || (int)$post->post_parent!==$parent || !$post->post_name) return;
    $managed=(array)(get_post_meta($parent,'_vestage_managed',true) ?: array());
    $managed[preg_replace('/__trashed$/','',$post->post_name)]=true;
    update_post_meta($parent,'_vestage_managed',$managed);
}
add_action('save_post_page','vestage_mark_managed',10,2);
add_action('before_delete_post','vestage_mark_managed',10,2);
add_action('post_updated',function($id,$after,$before){if($before->post_type==='page') vestage_mark_managed($id,$before);},10,3);
