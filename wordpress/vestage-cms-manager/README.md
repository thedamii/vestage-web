# Vestage CMS Manager 1.1.0

Install vestage-cms-manager.zip from Plugins → Add Plugin → Upload Plugin. Activate alongside ACF and the existing Vestage plugins. Keep the current field groups installed. No import, migrations or frontend build are needed.

Open Pages → Home → Edit. Find Vestage page content and expand a numbered section or select Expand all. The plugin uses the fields already assigned to that editor. Review shared navigation, service cards and team profiles on Home. Edit estate cards on individual child pages of Estates. Use Vestage Company for company-wide details. Articles still use the native Posts editor.

## Preview check

On a staging copy, compare the original and organised views. In a draft campaign change a button label and image, save, then reopen and check both values. Verify the portfolio, a published estate and the homepage without changing published content. Check any personalised Screen Options if panels are hidden.

To inspect the original view append `&vestage_original=1` to the edit URL and reload. Save any work before reloading. Deactivate CMS Manager to restore the normal view for everyone. The plugin writes no options and changes no database field definitions.

## Maintenance

order.js maps field names to ordered sections. Keep it aligned with the Next.js templates and run `node tests/cms-manager.mjs` from the repository root when layouts or ACF definitions change. The tests compare representative section landmarks and check field coverage. Update both files for new sections. Bump asset versions and rebuild the plugin ZIP before release.

Only matching Vestage groups in the same editor area are combined. Hidden groups, groups with unrecognised controls and third-party fields retain their separate boxes. The editor does not parse the public website. Additional groups loaded by a changed page template may need a save and reload. Original ACF tab separators in the supplied groups are replaced in the organised view. There is no automatic deletion of retired field values.

## About hero

Version 1.1.0 registers the additional About hero controls for the page with slug about. No JSON import is needed. In About hero, edit the description and choose heading and paragraph sizes separately. Automatic heading size uses Large through 30 characters, Standard through 55 and Compact above 55. Blank descriptions retain the original paragraph or excerpt. Deactivating this plugin also removes these additional controls from the editor and API until reactivation.
