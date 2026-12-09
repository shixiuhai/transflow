import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  hooks: {
    'build:manifestGenerated': (_wxt, manifest) => {
      if (manifest.options_ui) manifest.options_ui.open_in_tab = true;
    },
  },
  manifest: {
    default_locale: 'zh_CN',
    key: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAvNP3K5kje3ej2jKrjJ3ZKMfjG9oy53M1N9qrvh5exIdXo51d78095pIdURqFcMexQHKX3s79QS7LuxsJ7id13pNchTFF+aZU6hTs7+8N48OsNLbrmkKfWjNvX28U+dtEqKQOvR4dqvm6AGb0Y6gvptBj4BYBlYuZfUZc0r63nkI6Y11HjNqRA19YVYdyd7W0dL6rftaUDyjOM1Yw54re7Ujgoz7ILB6q5CFd0CMiExP7oiB6/VC2ho4NlLzvgGZZ5YtbULR892Rt75AXxk1kdLX2AOeo/0JfyLS8VDuqGmdk1Ifx0tD+ubgMcV1IHuXERHhuwAfb4Im27CGMjybFOQIDAQAB',
    options_ui: { open_in_tab: true },
    name: '__MSG_appName__',
    description: '__MSG_appDesc__',
    // `scripting` was declared but never called: every injection here is
    // declarative (content_scripts in the built manifest), so Chrome Web Store
    // rejected 1.21.0 on 2026-12-03 ("requested but unused: scripting").
    permissions: ['storage', 'activeTab', 'contextMenus', 'alarms'],
    host_permissions: ['<all_urls>'],
    optional_permissions: ['management'],
    commands: {
      'translate-selection': {
        suggested_key: { default: 'Alt+S' },
        description: '__MSG_commandSelection__',
      },
      'translate-page': {
        suggested_key: { default: 'Alt+A' },
        description: '__MSG_commandPage__',
      },
      'translate-input': {
        suggested_key: { default: 'Alt+D' },
        description: '__MSG_commandInput__',
      },
    },
  },
});
