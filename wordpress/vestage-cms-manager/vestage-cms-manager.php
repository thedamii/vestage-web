<?php
/**
 * Plugin Name: Vestage CMS Manager
 * Description: Organises existing Vestage fields into numbered sections in the page and campaign editors.
 * Version: 1.1.0
 * Author: Michael Balogun
 * Author URI: https://www.linkedin.com/in/thedamii/
 */
defined('ABSPATH') || exit;

add_action('acf/input/admin_enqueue_scripts', function () {
    if (!is_admin() || !function_exists('get_current_screen')) return;
    $screen = get_current_screen();
    if (!$screen || $screen->base !== 'post' || !in_array($screen->post_type, ['page','campaign','post'], true)) return;
    if (isset($_GET['vestage_original'])) return;

    $base = plugin_dir_url(__FILE__);
    wp_enqueue_style('vestage-editor', $base.'editor.css', [], '1.1.0');
    wp_enqueue_script('vestage-order', $base.'order.js', ['acf-input'], '1.1.0', true);
    wp_enqueue_script('vestage-editor', $base.'editor.js', ['vestage-order'], '1.1.0', true);

    // These layout-only tabs would otherwise hide controls after regrouping.
    add_filter('acf/prepare_field/type=tab', function ($field) {
        if ($field && preg_match('/^field_vestage_(portfolio_tab_|detail_tab_|highlight_[123]_tab$|acquisition_tab$|newsletter_tab$|footer_update_tab$)/', $field['key'])) return false;
        return $field;
    }, 30);
});

// Register on REST requests too. Keep the existing About group and its custom location intact.
add_action('acf/init', function () {
    $about = get_page_by_path('about', OBJECT, 'page');
    if (!$about) return;
    $groups = json_decode(file_get_contents(__DIR__ . '/about-hero.json'), true);
    foreach ($groups as $group) {
        if (acf_get_field_group($group['key'])) continue;
        $group['location'] = [[['param'=>'page', 'operator'=>'==', 'value'=>(string) $about->ID]]];
        acf_add_local_field_group($group);
    }
});
